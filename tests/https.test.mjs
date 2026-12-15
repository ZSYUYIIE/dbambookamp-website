import { test } from "node:test";
import assert from "node:assert/strict";
// The Worker imports the built assets, so this runs after `npm run build`.
import worker from "../dist/server/index.js";

const env = {
  GOOGLE_CLIENT_ID: "client-123.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "secret",
  SESSION_SECRET: "x".repeat(40),
};
const call = (url, init) => worker.fetch(new Request(url, init), env);

test("plain http is sent to https, keeping the path and query", async () => {
  const response = await call("http://dbamboo-kamp.example.workers.dev/about?x=1");
  assert.equal(response.status, 308);
  assert.equal(
    response.headers.get("Location"),
    "https://dbamboo-kamp.example.workers.dev/about?x=1",
  );
  const post = await call("http://dbamboo-kamp.example.workers.dev/auth/signout", {
    method: "POST",
  });
  assert.equal(post.status, 308, "other methods are redirected too, without being acted on");
  assert.equal(post.headers.get("Set-Cookie"), null);
});

test("the local preview on http://localhost is not redirected", async () => {
  for (const host of ["localhost:3001", "127.0.0.1:3001", "field.localhost"]) {
    const response = await call(`http://${host}/about`);
    assert.equal(response.status, 200, host);
    assert.equal(response.headers.get("Strict-Transport-Security"), null, host);
  }
});

test("https responses forbid framing and pin HTTPS", async () => {
  const page = await call("https://dbamboo-kamp.example.workers.dev/");
  assert.equal(page.status, 200);
  assert.equal(page.headers.get("X-Frame-Options"), "DENY");
  assert.equal(page.headers.get("Strict-Transport-Security"), "max-age=31536000");
  assert.match(page.headers.get("Content-Security-Policy"), /frame-ancestors 'none'/);
  const api = await call("https://dbamboo-kamp.example.workers.dev/api/state");
  assert.equal(api.status, 401);
  assert.equal(api.headers.get("X-Frame-Options"), "DENY");
  assert.equal(api.headers.get("X-Content-Type-Options"), "nosniff");
});

test("sign-in cookies and redirects pass through unchanged", async () => {
  const start = await call("https://dbamboo-kamp.example.workers.dev/auth/google");
  assert.equal(start.status, 302);
  assert.match(start.headers.get("Location"), /^https:\/\/accounts\.google\.com\//);
  assert.match(
    start.headers.getSetCookie()[0],
    /^__Host-fl_signin=.+; Max-Age=600; Path=\/; HttpOnly; Secure; SameSite=Lax$/,
  );
  const failed = await call(
    "https://dbamboo-kamp.example.workers.dev/auth/callback?state=x&code=y",
  );
  assert.equal(failed.headers.get("Location"), "/?signin=failed");
  const out = await call("https://dbamboo-kamp.example.workers.dev/auth/signout", {
    method: "POST",
  });
  assert.equal(out.status, 204);
  assert.match(out.headers.getSetCookie()[0], /^__Host-fl_session=; Max-Age=0/);
});
