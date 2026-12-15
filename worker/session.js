// Sign in with Google (OpenID Connect authorization code flow) and a signed session cookie.
// The app's own staff list still decides who may open it; Google only proves the email.

const SESSION = "__Host-fl_session";
const PENDING = "__Host-fl_signin";
const DAY = 86_400;
export const sessionDays = 30;
const issuers = ["https://accounts.google.com", "accounts.google.com"];
const encoder = new TextEncoder();

const toBase64 = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const fromBase64 = (text) =>
  Uint8Array.from(
    atob(text.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((text.length + 3) % 4)),
    (c) => c.charCodeAt(0),
  );
const random = () => toBase64(crypto.getRandomValues(new Uint8Array(24)));
const now = () => Math.floor(Date.now() / 1000);

export const signInReady = (env) =>
  Boolean(
    env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && (env.SESSION_SECRET || "").length >= 32,
  );

async function key(env) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(env.SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function seal(value, env) {
  const body = toBase64(encoder.encode(JSON.stringify(value)));
  return (
    body + "." + toBase64(await crypto.subtle.sign("HMAC", await key(env), encoder.encode(body)))
  );
}

// Returns the sealed value, or null if it was altered, expired or sealed with another secret.
export async function unseal(token, env) {
  if (!token || (env.SESSION_SECRET || "").length < 32) return null;
  const [body, signature, extra] = token.split(".");
  if (!signature || extra !== undefined) return null;
  try {
    if (
      !(await crypto.subtle.verify(
        "HMAC",
        await key(env),
        fromBase64(signature),
        encoder.encode(body),
      ))
    )
      return null;
    const value = JSON.parse(new TextDecoder().decode(fromBase64(body)));
    return value.exp > now() ? value : null;
  } catch {
    return null;
  }
}

const readCookie = (request, name) => {
  for (const part of (request.headers.get("Cookie") || "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
};
const cookie = (name, value, maxAge) =>
  `${name}=${value}; Max-Age=${maxAge}; Path=/; HttpOnly; Secure; SameSite=Lax`;
const redirect = (location, cookies = []) => {
  const headers = new Headers({ Location: location, "Cache-Control": "no-store" });
  for (const value of cookies) headers.append("Set-Cookie", value);
  return new Response(null, { status: 302, headers });
};

export async function sessionCookie(email, env) {
  return cookie(
    SESSION,
    await seal({ email, exp: now() + sessionDays * DAY }, env),
    sessionDays * DAY,
  );
}

// The signed-in email, and whether the cookie should be renewed (less than half its life left).
export async function readSession(request, env) {
  const session = await unseal(readCookie(request, SESSION), env);
  if (!session || typeof session.email !== "string") return null;
  return { email: session.email, renew: session.exp - now() < (sessionDays / 2) * DAY };
}

export const signOutCookie = () => cookie(SESSION, "", 0);

const callbackUrl = (request) => new URL("/auth/callback", request.url).href;

export async function startSignIn(request, env) {
  if (!signInReady(env)) {
    return new Response("Google sign-in is not set up yet. See docs/hosting.md.", { status: 503 });
  }
  const state = random();
  const nonce = random();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: callbackUrl(request),
    response_type: "code",
    scope: "openid email",
    state,
    nonce,
    prompt: "select_account",
  });
  return redirect(url.href, [
    cookie(PENDING, await seal({ state, nonce, exp: now() + 600 }, env), 600),
  ]);
}

// Exchanges Google's code for the verified email and starts a session.
// Any failure returns to the sign-in screen with ?signin=failed.
export async function finishSignIn(request, env) {
  const failed = (reason) => {
    console.warn("Google sign-in failed:", reason);
    return redirect("/?signin=failed", [cookie(PENDING, "", 0)]);
  };
  if (!signInReady(env)) return failed("not configured");
  const params = new URL(request.url).searchParams;
  const pending = await unseal(readCookie(request, PENDING), env);
  if (!pending || !params.get("state") || params.get("state") !== pending.state) {
    return failed("state");
  }
  if (params.get("error") || !params.get("code")) return failed(params.get("error") || "no code");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: params.get("code"),
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: callbackUrl(request),
      grant_type: "authorization_code",
    }),
  });
  if (!response.ok) return failed("token " + response.status);
  let claims;
  try {
    // The ID token came straight from Google over TLS, so its claims are checked
    // rather than its signature (OpenID Connect Core 3.1.3.7).
    claims = JSON.parse(
      new TextDecoder().decode(fromBase64((await response.json()).id_token.split(".")[1])),
    );
  } catch {
    return failed("id token");
  }
  const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (
    !issuers.includes(claims.iss) ||
    !audiences.includes(env.GOOGLE_CLIENT_ID) ||
    !(claims.exp > now())
  )
    return failed("claims");
  if (claims.nonce !== pending.nonce) return failed("nonce");
  if (claims.email_verified !== true || typeof claims.email !== "string" || !claims.email) {
    return failed("email");
  }
  return redirect("/", [
    cookie(PENDING, "", 0),
    await sessionCookie(claims.email.trim().toLowerCase(), env),
  ]);
}
