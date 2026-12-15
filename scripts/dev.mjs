import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import "../scripts/build.mjs";
const { default: worker } = await import("../dist/server/index.js");

export function localDatabase(db = new DatabaseSync(":memory:")) {
  const prepare = (sql) => ({
    bind: (...args) => ({
      first: async () => db.prepare(sql).get(...args),
      all: async () => ({ results: db.prepare(sql).all(...args) }),
      run: async () => db.prepare(sql).run(...args),
    }),
  });
  return {
    prepare,
    async batch(statements) {
      db.exec("BEGIN");
      try {
        for (const statement of statements) await statement.run();
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

const db = new DatabaseSync(process.env.FIELD_LEDGER_DEV_DB || ":memory:");
db.exec("PRAGMA foreign_keys = ON");
// PRAGMA user_version counts applied migrations. Preview databases created before
// this tracking existed have the 0000 tables but user_version 0.
const journal = JSON.parse(
  await readFile(new URL("../drizzle/meta/_journal.json", import.meta.url), "utf8"),
);
let applied = db.prepare("PRAGMA user_version").get().user_version;
if (
  !applied &&
  db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'members'").get()
)
  applied = 1;
for (const { idx, tag } of journal.entries.slice(applied)) {
  db.exec("BEGIN");
  try {
    db.exec(await readFile(new URL("../drizzle/" + tag + ".sql", import.meta.url), "utf8"));
    db.exec("PRAGMA user_version = " + (idx + 1));
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
// The preview signs everyone in as FIELD_LEDGER_DEV_EMAIL (default: the owner) so the
// staff view can be checked with, for example, FIELD_LEDGER_DEV_EMAIL=staff@local.test.
const previewEmail = (process.env.FIELD_LEDGER_DEV_EMAIL || "owner@local.test").toLowerCase();
const env = {
  DB: localDatabase(db),
  ADMIN_EMAILS: "owner@local.test",
  localIdentity: () => previewEmail,
};
const port = Number(process.env.PORT || 3000);
createServer(async (incoming, outgoing) => {
  const chunks = [];
  for await (const chunk of incoming) chunks.push(chunk);
  const headers = new Headers(incoming.headers);
  const url = new URL(incoming.url, headers.get("origin") || "http://" + incoming.headers.host);
  const response = await worker.fetch(
    new Request(url, {
      headers,
      method: incoming.method,
      body: chunks.length ? Buffer.concat(chunks) : undefined,
    }),
    env,
  );
  outgoing.writeHead(response.status, Object.fromEntries(response.headers));
  outgoing.end(Buffer.from(await response.arrayBuffer()));
}).listen(port, "127.0.0.1", () =>
  console.log("DBamboo Kamp Experiment preview at http://localhost:" + port),
);
