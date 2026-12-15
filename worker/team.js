// Staff access and owner data copies.
import { fixedAdmins } from "./access.js";
import { write } from "./db.js";
import { clean, problem } from "./http.js";

// POST /api/members: lets an email sign in as staff.
export async function addMember({ db, body }) {
  const email = clean(body.email, "Email", 254, true, "email").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    problem("email_invalid", "Enter a valid email address.");
  }
  await write(
    db,
    "INSERT INTO members VALUES (?, 'staff') ON CONFLICT(email) DO NOTHING",
    email,
  ).run();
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
export async function recordBackup({ db, viewer }) {
  const value = JSON.stringify({ at: new Date().toISOString(), by: viewer.email });
  await write(
    db,
    `INSERT INTO settings (key, value) VALUES ('last_backup', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    value,
  ).run();
}
