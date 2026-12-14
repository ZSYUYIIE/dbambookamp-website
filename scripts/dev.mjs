import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import '../scripts/build.mjs';
const { default: worker } = await import('../dist/server/index.js');

export function localDatabase(db = new DatabaseSync(':memory:')) {
  const prepare = sql => ({
    bind: (...args) => ({
      first: async () => db.prepare(sql).get(...args),
      all: async () => ({ results: db.prepare(sql).all(...args) }),
      run: async () => db.prepare(sql).run(...args),
    }),
  });
  return {
    prepare,
    async batch(statements) {
      db.exec('BEGIN');
      try {
        for (const statement of statements) await statement.run();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

const db = new DatabaseSync(process.env.FIELD_LEDGER_DEV_DB || ':memory:');
db.exec('PRAGMA foreign_keys = ON');
if (!db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'members'").get()) {
  db.exec(await readFile(new URL('../drizzle/0000_field_ledger.sql', import.meta.url), 'utf8'));
}
const env = { DB: localDatabase(db) };
const port = Number(process.env.PORT || 3000);
createServer(async (incoming, outgoing) => {
  const chunks = [];
  for await (const chunk of incoming) chunks.push(chunk);
  const headers = new Headers(incoming.headers);
  headers.set('oai-authenticated-user-id', 'local-preview-owner');
  headers.set('oai-authenticated-user-email', 'owner@local.test');
  const url = new URL(incoming.url, headers.get('origin') || 'http://' + incoming.headers.host);
  const response = await worker.fetch(new Request(url, {
    headers,
    method: incoming.method,
    body: chunks.length ? Buffer.concat(chunks) : undefined,
  }), env);
  outgoing.writeHead(response.status, Object.fromEntries(response.headers));
  outgoing.end(Buffer.from(await response.arrayBuffer()));
}).listen(port, '127.0.0.1', () => console.log('Field Ledger preview at http://localhost:' + port));
