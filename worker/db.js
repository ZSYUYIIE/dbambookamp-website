// Reading and writing the D1 (SQLite) database.
import { problem } from "./http.js";

// Values reach the database only as text, numbers or null. Anything else in a request
// (an object or list where an ID belongs) is a bad request, not a server error.
function plain(bindings) {
  const allowed = ["string", "number", "boolean"];
  if (bindings.some((value) => value !== null && !allowed.includes(typeof value))) {
    problem("bad_request", "Invalid request.");
  }
  return bindings;
}

// A prepared statement with its values checked.
const statement = (db, sql, bindings) => db.prepare(sql).bind(...plain(bindings));

// All matching rows.
export const query = async (db, sql, ...bindings) =>
  (await statement(db, sql, bindings).all()).results;

// The first matching row, or null.
export const first = (db, sql, ...bindings) => statement(db, sql, bindings).first();

// A change, run with `.run()` or together with others in `db.batch([...])`.
export const write = (db, sql, ...bindings) => statement(db, sql, bindings);

// Some columns hold JSON lists (weights, scores and so on). This turns them back into lists.
export function parseColumns(rows, columns) {
  for (const row of rows) {
    for (const column of columns) row[column] = JSON.parse(row[column]);
  }
  return rows;
}

// Every successful change bumps this number. Screens keep the records they have loaded
// while it is unchanged, and the counts in load.js are reused until it moves.
export async function readVersion(db) {
  const row = await first(db, "SELECT value FROM settings WHERE key = 'version'");
  return Number(row?.value || 0);
}

export async function bumpVersion(db) {
  const row = await first(
    db,
    `INSERT INTO settings (key, value) VALUES ('version', '1')
     ON CONFLICT(key) DO UPDATE SET value = CAST(value AS INTEGER) + 1
     RETURNING value`,
  );
  return Number(row.value);
}

// Refuses a delete when more scores exist than the person was shown, so a teammate's scores
// entered after the confirmation opened are never removed unseen.
export async function checkScoresShown(db, body, where, id) {
  if (body.scores === undefined) return; // a screen from before this check
  const { count } = await first(
    db,
    `SELECT COUNT(*) AS count FROM assessments a JOIN plants p ON p.id = a.plant_id WHERE ${where}`,
    id,
  );
  if (!Number.isInteger(body.scores) || count > body.scores) {
    problem(
      "scores_changed",
      `Scores were added since this opened: there are now ${count}. Check them before deleting.`,
      409,
      { count },
    );
  }
}
