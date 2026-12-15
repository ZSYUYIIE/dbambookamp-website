import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
// The Worker imports the built assets, so this runs after `npm run build`.
import worker from "../dist/server/index.js";
import { sessionCookie } from "../dist/server/session.js";

const origin = "https://dbamboo-kamp.example.workers.dev";

function workspace(adminEmails = "owner@x.test", bindings = {}) {
  const db = new DatabaseSync(":memory:");
  const dir = new URL("../drizzle/", import.meta.url);
  const migrations = readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of migrations) db.exec(readFileSync(new URL(file, dir), "utf8"));
  db.exec(`INSERT INTO members VALUES ('ana@x.test','staff'), ('former@x.test','admin');
    INSERT INTO plant_types VALUES ('t','Banana');
    INSERT INTO rules (id,type_id,version,weights,rubrics,tolerance,labels) VALUES ('r','t',1,'[50,20,30]','[]',5,'["","",""]');
    INSERT INTO experiments VALUES ('e','r','E','T','S','2026-11-01','2027-09-01');
    INSERT INTO plants VALUES ('p1','e','A-1');`);
  // A small D1 stand-in: bind() checks values the way D1 does and refuses objects.
  let reads = 0;
  const prepare = (sql) => (
    reads++,
    {
      bind: (...values) => {
        if (values.some((v) => v !== null && typeof v === "object")) {
          throw new TypeError("D1_TYPE_ERROR: Type 'object' not supported");
        }
        return {
          first: async () => db.prepare(sql).get(...values) ?? null,
          all: async () => ({ results: db.prepare(sql).all(...values) }),
          run: async () => db.prepare(sql).run(...values),
        };
      },
    }
  );
  const env = {
    DB: {
      prepare,
      batch: async (statements) => {
        for (const s of statements) await s.run();
      },
    },
    ADMIN_EMAILS: adminEmails,
    GOOGLE_CLIENT_ID: "c",
    GOOGLE_CLIENT_SECRET: "s",
    SESSION_SECRET: "k".repeat(40),
    ...bindings,
  };
  const call = async (path, { as, body, method, headers = {} } = {}) => {
    const cookie = as ? (await sessionCookie(as, env)).split(";")[0] : null;
    const response = await worker.fetch(
      new Request(origin + path, {
        method: method || (body === undefined ? "GET" : "POST"),
        headers: {
          ...(cookie && { Cookie: cookie }),
          ...(body !== undefined && { "Content-Type": "application/json" }),
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      env,
    );
    return {
      status: response.status,
      body: await response.json().catch(() => null),
      headers: response.headers,
    };
  };
  return { db, call, reads: () => reads };
}

test("another site cannot sign people out", async () => {
  const { call } = workspace();
  const forged = await call("/auth/signout", {
    method: "POST",
    headers: { Origin: "https://evil.test" },
  });
  assert.equal(forged.status, 403);
  assert.equal(forged.headers.get("Set-Cookie"), null);
  const own = await call("/auth/signout", { method: "POST", headers: { Origin: origin } });
  assert.equal(own.status, 204);
  assert.match(own.headers.get("Set-Cookie"), /^__Host-fl_session=; Max-Age=0/);
});

test("ADMIN_EMAILS is the only source of administrator rights", async () => {
  const { db, call } = workspace();
  const former = await call("/api/records?all=1", { as: "former@x.test" });
  assert.equal(former.status, 403, "an admin taken out of ADMIN_EMAILS is staff");
  assert.equal(
    db.prepare("SELECT role FROM members WHERE email = 'former@x.test'").get().role,
    "staff",
  );
  const owner = await call("/api/state", { as: "owner@x.test" });
  assert.equal(owner.body.viewer.role, "admin");
  const roles = Object.fromEntries(owner.body.members.map((m) => [m.email, [m.role, m.fixed]]));
  assert.deepEqual(roles, {
    "ana@x.test": ["staff", false],
    "former@x.test": ["staff", false],
    "owner@x.test": ["admin", true],
  });
  const { call: again } = workspace("owner@x.test, ana@x.test");
  assert.equal(
    (await again("/api/state", { as: "ana@x.test" })).body.viewer.role,
    "admin",
    "adding an email makes them admin",
  );
});

test("wrongly typed fields are bad requests, not server errors", async () => {
  const { db, call } = workspace();
  const score = { stage: "Baseline", observed: "2026-12-01", scoreScale: 100, scores: [1, 1, 1] };
  for (const plantId of [{ x: 1 }, ["p1"], 7]) {
    const result = await call("/api/assessments", {
      as: "ana@x.test",
      body: { ...score, plantId },
    });
    assert.ok([400].includes(result.status), JSON.stringify(plantId) + " gave " + result.status);
  }
  const guide = { method: "Look.", 0: "a", 50: "b", 100: "c" };
  const crop = await call("/api/rules", {
    as: "owner@x.test",
    body: {
      typeId: { x: 1 },
      weights: [50, 20, 30],
      rubrics: [guide, guide, guide],
      labels: ["", "", ""],
      tolerance: 5,
    },
  });
  assert.equal(crop.status, 400);
  assert.equal(crop.body.code, "type_invalid");
  const experiment = await call("/api/experiments", {
    as: "owner@x.test",
    body: {
      ruleId: ["r"],
      name: "N",
      treatment: "T",
      start: "2026-11-01",
      end: "2027-09-01",
      labels: ["A-1"],
    },
  });
  assert.equal(experiment.status, 400);
  const rename = await call("/api/plants/update", {
    as: "ana@x.test",
    body: { id: "p1", label: { x: 1 } },
  });
  assert.equal(rename.status, 400);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM assessments").get().n, 0);
});

test(".dev.vars stays out of git", () => {
  const ignored = readFileSync(new URL("../.gitignore", import.meta.url), "utf8").split(/\r?\n/);
  assert.ok(ignored.includes(".dev.vars"));
});

// Stands in for a Cloudflare rate-limit binding: allows `limit` calls per key.
const limiter = (limit) => {
  const counts = new Map();
  return {
    limit: async ({ key }) => ({
      success: counts.set(key, (counts.get(key) || 0) + 1).get(key) <= limit,
    }),
  };
};

test("each signed-in person is limited before the database is read", async () => {
  const { call, reads } = workspace("owner@x.test", { PERSON_LIMIT: limiter(2) });
  assert.equal((await call("/api/state", { as: "ana@x.test" })).status, 200);
  assert.equal((await call("/api/state", { as: "ana@x.test" })).status, 200);
  const before = reads();
  const limited = await call("/api/state", { as: "ana@x.test" });
  assert.equal(limited.status, 429);
  assert.equal(limited.body.code, "rate_limited");
  assert.equal(limited.headers.get("Retry-After"), "60");
  assert.equal(reads(), before, "no database read for a limited request");
  assert.equal(
    (await call("/api/state", { as: "owner@x.test" })).status,
    200,
    "other people are not affected",
  );
  assert.equal((await call("/api/state")).status, 401, "no sign-in is refused before the limiter");
});

test("Google sign-in is limited per network", async () => {
  const { call } = workspace("owner@x.test", { SIGNIN_LIMIT: limiter(1) });
  const from = (ip) => ({ headers: { "CF-Connecting-IP": ip } });
  assert.equal((await call("/auth/google", from("203.0.113.5"))).status, 302);
  const limited = await call("/auth/callback?state=x&code=y", from("203.0.113.5"));
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("Retry-After"), "60");
  assert.equal(
    (await call("/auth/google", from("198.51.100.7"))).status,
    302,
    "another network can still sign in",
  );
  assert.equal(
    (await call("/about", from("203.0.113.5"))).status,
    200,
    "public pages are not limited",
  );
});

test("a failing limiter lets requests through", async () => {
  const broken = {
    limit: async () => {
      throw new Error("unavailable");
    },
  };
  const { call } = workspace("owner@x.test", { PERSON_LIMIT: broken, SIGNIN_LIMIT: broken });
  assert.equal((await call("/api/state", { as: "ana@x.test" })).status, 200);
  assert.equal((await call("/auth/google")).status, 302);
});
