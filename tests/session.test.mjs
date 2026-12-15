import { test } from "node:test";
import assert from "node:assert/strict";
import {
  finishSignIn,
  readSession,
  seal,
  sessionCookie,
  startSignIn,
  unseal,
} from "../worker/session.js";

const env = {
  GOOGLE_CLIENT_ID: "client-123.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "client-secret",
  SESSION_SECRET: "x".repeat(40),
};
const origin = "https://dbamboo-kamp.example.workers.dev";
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const cookieValue = (setCookie, name) =>
  setCookie
    .find((c) => c.startsWith(name + "="))
    ?.split(";")[0]
    .slice(name.length + 1);
const now = () => Math.floor(Date.now() / 1000);

let tokenRequests = [];
function google(claims, status = 200) {
  tokenRequests = [];
  globalThis.fetch = async (url, init) => {
    tokenRequests.push({ url, body: new URLSearchParams(init.body) });
    const idToken = encode({ alg: "RS256" }) + "." + encode(claims) + ".signature";
    return Response.json(status === 200 ? { id_token: idToken } : { error: "invalid_grant" }, {
      status,
    });
  };
}

async function begin() {
  const response = await startSignIn(new Request(origin + "/auth/google"), env);
  assert.equal(response.status, 302);
  const location = new URL(response.headers.get("Location"));
  const pending = cookieValue(response.headers.getSetCookie(), "__Host-fl_signin");
  return {
    location,
    pending,
    state: location.searchParams.get("state"),
    nonce: location.searchParams.get("nonce"),
  };
}

const callback = (pending, query) =>
  finishSignIn(
    new Request(origin + "/auth/callback?" + new URLSearchParams(query), {
      headers: { Cookie: "__Host-fl_signin=" + pending },
    }),
    env,
  );

const goodClaims = (nonce, extra = {}) => ({
  iss: "https://accounts.google.com",
  aud: env.GOOGLE_CLIENT_ID,
  exp: now() + 300,
  email: "Staff@Gmail.com",
  email_verified: true,
  nonce,
  ...extra,
});

test("sign-in sends people to Google with state and nonce", async () => {
  const { location, pending, state, nonce } = await begin();
  assert.equal(location.origin + location.pathname, "https://accounts.google.com/o/oauth2/v2/auth");
  assert.equal(location.searchParams.get("redirect_uri"), origin + "/auth/callback");
  assert.equal(location.searchParams.get("scope"), "openid email");
  assert.ok(state && nonce && pending);
  assert.deepEqual(Object.keys(await unseal(pending, env)).sort(), ["exp", "nonce", "state"]);
});

test("a verified Google email starts a 30-day session", async () => {
  const { pending, state, nonce } = await begin();
  google(goodClaims(nonce));
  const response = await callback(pending, { state, code: "auth-code" });
  assert.equal(response.status, 302);
  assert.equal(response.headers.get("Location"), "/");
  assert.equal(tokenRequests[0].body.get("code"), "auth-code");
  assert.equal(tokenRequests[0].body.get("client_secret"), env.GOOGLE_CLIENT_SECRET);
  const session = cookieValue(response.headers.getSetCookie(), "__Host-fl_session");
  assert.match(
    response.headers.getSetCookie().join("\n"),
    /__Host-fl_session=[^;]+; Max-Age=2592000; Path=\/; HttpOnly; Secure; SameSite=Lax/,
  );
  const read = await readSession(
    new Request(origin + "/api/state", {
      headers: { Cookie: "a=b; __Host-fl_session=" + session },
    }),
    env,
  );
  assert.deepEqual(read, { email: "staff@gmail.com", renew: false });
});

test("sign-in fails safely", async () => {
  const cases = [
    ["wrong state", (s) => ({ query: { state: "other", code: "c" }, claims: goodClaims(s.nonce) })],
    [
      "cancelled at Google",
      (s) => ({ query: { state: s.state, error: "access_denied" }, claims: goodClaims(s.nonce) }),
    ],
    [
      "another app's token",
      (s) => ({
        query: { state: s.state, code: "c" },
        claims: goodClaims(s.nonce, { aud: "someone-else" }),
      }),
    ],
    [
      "unverified email",
      (s) => ({
        query: { state: s.state, code: "c" },
        claims: goodClaims(s.nonce, { email_verified: false }),
      }),
    ],
    [
      "replayed token",
      (s) => ({ query: { state: s.state, code: "c" }, claims: goodClaims("old-nonce") }),
    ],
    [
      "wrong issuer",
      (s) => ({
        query: { state: s.state, code: "c" },
        claims: goodClaims(s.nonce, { iss: "https://evil.test" }),
      }),
    ],
    [
      "expired token",
      (s) => ({
        query: { state: s.state, code: "c" },
        claims: goodClaims(s.nonce, { exp: now() - 1 }),
      }),
    ],
  ];
  const warn = console.warn;
  console.warn = () => {};
  try {
    for (const [name, make] of cases) {
      const started = await begin();
      const { query, claims } = make(started);
      google(claims);
      const response = await callback(started.pending, query);
      assert.equal(response.headers.get("Location"), "/?signin=failed", name);
      assert.ok(
        !response.headers.getSetCookie().some((c) => c.startsWith("__Host-fl_session=")),
        name,
      );
    }
    const started = await begin();
    google(goodClaims(started.nonce), 400);
    assert.equal(
      (await callback(started.pending, { state: started.state, code: "c" })).headers.get(
        "Location",
      ),
      "/?signin=failed",
    );
    const unset = await startSignIn(new Request(origin + "/auth/google"), {
      ...env,
      SESSION_SECRET: "short",
    });
    assert.equal(unset.status, 503);
  } finally {
    console.warn = warn;
  }
});

test("altered, expired or foreign session cookies are refused", async () => {
  const token = await seal({ email: "owner@gmail.com", exp: now() + 100 }, env);
  assert.equal((await unseal(token, env)).email, "owner@gmail.com");
  const [body, signature] = token.split(".");
  assert.equal(
    await unseal(encode({ email: "boss@gmail.com", exp: now() + 100 }) + "." + signature, env),
    null,
  );
  assert.equal(await unseal(body + "." + signature, { SESSION_SECRET: "y".repeat(40) }), null);
  assert.equal(await unseal(await seal({ email: "a@b.c", exp: now() - 1 }, env), env), null);
  assert.equal(await unseal("garbage", env), null);
  const old = await seal({ email: "owner@gmail.com", exp: now() + 5 * 86400 }, env);
  const read = await readSession(
    new Request(origin, { headers: { Cookie: "__Host-fl_session=" + old } }),
    env,
  );
  assert.deepEqual(read, { email: "owner@gmail.com", renew: true });
  assert.match(await sessionCookie("owner@gmail.com", env), /^__Host-fl_session=/);
});
