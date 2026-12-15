// Who may use the app: sign-in, registered members, administrators and rate limits.
import { first, query, write } from "./db.js";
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

// The email of the person signed in to this browser, after their rate limit. Every
// request is counted before the database is read, so a script cannot use up the day's reads.
async function signedInEmail(request, env) {
  // Only the local preview passes a function; Worker variables can never be one.
  const local = typeof env.localIdentity === "function";
  const session = local ? { email: env.localIdentity(request) } : await readSession(request, env);
  const email = session?.email;
  if (!email) problem("sign_in", "Sign in to open DBamboo Kamp Experiment.", 401);
  if (!(await allowed(env.PERSON_LIMIT, email))) {
    problem("rate_limited", "Too many requests. Wait a minute and try again.", 429);
  }
  return { email, local, renew: Boolean(session.renew) };
}

// Requests older than this are forgotten, so an email nobody acted on is not kept.
const requestDays = 30;
// No more than this many people can wait at once, so strangers cannot fill the list.
const maxRequests = 50;
const requestCutoff = () => new Date(Date.now() - requestDays * 86_400_000).toISOString();

// Access requests still waiting for an administrator, oldest first. Expired ones are
// deleted here, which writes to the database only when there is one to delete.
export async function pendingRequests(db) {
  const rows = await query(
    db,
    "SELECT email, requested_at FROM access_requests ORDER BY requested_at",
  );
  const cutoff = requestCutoff();
  if (rows.some((row) => row.requested_at < cutoff)) {
    await write(db, "DELETE FROM access_requests WHERE requested_at < ?", cutoff).run();
  }
  return rows.filter((row) => row.requested_at >= cutoff);
}

// The signed-in person making this request, or an error if they may not use the app.
export async function membership(request, env) {
  const db = env.DB;
  const { email, local, renew } = await signedInEmail(request, env);

  // ADMIN_EMAILS alone decides who is an administrator. Taking an email out of the
  // secret makes that person staff on their next request.
  const existing = await first(db, "SELECT role FROM members WHERE email = ?", email);
  const fixed = fixedAdmins(env).includes(email);
  const role = fixed ? "admin" : "staff";
  if (!existing && !fixed) {
    // The sign-in screen shows whether they have already asked for access.
    const asked = await first(
      db,
      "SELECT 1 FROM access_requests WHERE email = ? AND requested_at >= ?",
      email,
      requestCutoff(),
    );
    problem("not_registered", "Ask your workspace administrator to register your email.", 403, {
      email,
      requested: Boolean(asked),
    });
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
  return { viewer: { email, role, signOut: !local }, renew };
}

// POST /api/access-requests: someone signed in but not registered asks to be let in.
// Anyone with a Google account can reach this, so it only ever stores their own email.
export async function requestAccess(request, env) {
  const db = env.DB;
  const { email } = await signedInEmail(request, env);
  const member = await first(db, "SELECT 1 FROM members WHERE email = ?", email);
  if (member || fixedAdmins(env).includes(email)) return { registered: true };

  const waiting = await pendingRequests(db);
  if (waiting.some((row) => row.email === email)) return { requested: true };
  if (waiting.length >= maxRequests) {
    problem(
      "requests_full",
      "Too many people are waiting for access. Ask the farm owner directly.",
      409,
    );
  }
  await write(
    db,
    "INSERT INTO access_requests (email, requested_at) VALUES (?, ?) ON CONFLICT(email) DO NOTHING",
    email,
    new Date().toISOString(),
  ).run();
  return { requested: true };
}
