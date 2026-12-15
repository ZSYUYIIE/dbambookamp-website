// Who may use the app: sign-in, registered members, administrators and rate limits.
import { first, write } from "./db.js";
import { problem } from "./http.js";
import { readSession } from "./session.js";

// Cloudflare's free rate limiter (wrangler.jsonc "ratelimits"). It is missing in the local
// preview and tests, and if it ever fails the request goes ahead: a broken limiter must
// not lock the farm out of its own records.
async function allowed(limiter, key) {
  if (!limiter) return true;
  try {
    return (await limiter.limit({ key })).success;
  } catch (error) {
    console.warn("Rate limiter unavailable", error);
    return true;
  }
}

// Google sign-ins are counted per network (IP address), since nobody is signed in yet.
export const signInAllowed = (request, env) =>
  allowed(env.SIGNIN_LIMIT, request.headers.get("CF-Connecting-IP") || "unknown");

// ADMIN_EMAILS (a Worker secret, comma separated) are always administrators, so the
// farm owner cannot be locked out and nobody else can claim an empty workspace.
export const fixedAdmins = (env) =>
  (env.ADMIN_EMAILS || "")
    .split(/[\s,;]+/)
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

// The signed-in person making this request, or an error if they may not use the app.
export async function membership(request, env) {
  const db = env.DB;
  // Only the local preview passes a function; Worker variables can never be one.
  const local = typeof env.localIdentity === "function";
  const session = local ? { email: env.localIdentity(request) } : await readSession(request, env);
  const email = session?.email;
  if (!email) problem("sign_in", "Sign in to open DBamboo Kamp Experiment.", 401);

  // Checked before the database is touched, so a script cannot use up the day's reads.
  if (!(await allowed(env.PERSON_LIMIT, email))) {
    problem("rate_limited", "Too many requests. Wait a minute and try again.", 429);
  }

  // ADMIN_EMAILS alone decides who is an administrator. Taking an email out of the
  // secret makes that person staff on their next request.
  const existing = await first(db, "SELECT role FROM members WHERE email = ?", email);
  const fixed = fixedAdmins(env).includes(email);
  const role = fixed ? "admin" : "staff";
  if (!existing && !fixed) {
    problem("not_registered", "Ask your workspace administrator to register your email.", 403);
  }
  if (existing?.role !== role) {
    await write(
      db,
      `INSERT INTO members (email, role) VALUES (?, ?)
       ON CONFLICT(email) DO UPDATE SET role = excluded.role`,
      email,
      role,
    ).run();
  }
  return { viewer: { email, role, signOut: !local }, renew: Boolean(session.renew) };
}
