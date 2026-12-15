// Staff access and owner data copies.
import { fixedAdmins, pendingRequests } from "./access.js";
import { write } from "./db.js";
import { clean, problem } from "./http.js";

// POST /api/members: lets an email sign in as staff.
export async function addMember({ db, body }) {
  const email = clean(body.email, "Email", 254, true, "email").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    problem("email_invalid", "Enter a valid email address.");
  }
  await register(db, email);
}

// Adds a staff member and drops any request they made, in one step.
const register = (db, email) =>
  db.batch([
    write(db, "INSERT INTO members VALUES (?, 'staff') ON CONFLICT(email) DO NOTHING", email),
    write(db, "DELETE FROM access_requests WHERE email = ?", email),
  ]);

// The email of a waiting request, or an error when it has gone (approved elsewhere,
// declined or older than 30 days).
async function waitingRequest(db, body) {
  const email = clean(body.email, "Email", 254, true, "email").toLowerCase();
  if (!(await pendingRequests(db)).some((row) => row.email === email)) {
    problem("request_missing", "This request is no longer waiting.", 404);
  }
  return email;
}

// POST /api/access-requests/approve: the person can sign in as staff.
export async function approveRequest({ db, body }) {
  await register(db, await waitingRequest(db, body));
}

// POST /api/access-requests/decline: the request is removed. They may ask again later.
export async function declineRequest({ db, body }) {
  const email = await waitingRequest(db, body);
  await write(db, "DELETE FROM access_requests WHERE email = ?", email).run();
}

// POST /api/members/delete
export async function deleteMember({ db, body, viewer, env }) {
  const email = clean(body.email, "Email", 254, true, "email").toLowerCase();
  if (email === viewer.email) problem("member_self", "You cannot remove your own access.");
  if (fixedAdmins(env).includes(email)) {
    problem(
      "member_fixed",
      "This administrator is set in the hosting settings and cannot be removed here.",
    );
  }
  await write(db, "DELETE FROM members WHERE email = ?", email).run();
}

// POST /api/backups: remembers when and by whom the last full copy was downloaded.
export async function recordBackup({ db, viewer, body }) {
  // Older clients also called this endpoint after CSV downloads.
  if (body.kind !== "full")
    problem("full_backup_required", "Export a full JSON backup to reset the reminder.");
  const value = JSON.stringify({ at: new Date().toISOString(), by: viewer.email });
  await write(
    db,
    `INSERT INTO settings (key, value) VALUES ('last_full_backup', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    value,
  ).run();
}
