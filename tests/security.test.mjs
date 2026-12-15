import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
// The Worker imports the built assets, so this runs after `npm run build`.
import worker from "../dist/server/index.js";
import { sessionCookie } from "../dist/server/session.js";
import { dateToday, scoreSnapshot } from "../web/model.js";

const origin = "https://dbamboo-kamp.example.workers.dev";

function workspace(adminEmails = "owner@x.test", bindings = {}, beforeStatement = () => {}) {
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
          first: async () => {
            beforeStatement(db, sql);
            return db.prepare(sql).get(...values) ?? null;
          },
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

test("an old or CSV export cannot satisfy the full backup reminder", async () => {
  const { call, db } = workspace();
  const as = "owner@x.test";
  db.prepare("INSERT INTO settings (key,value) VALUES (?,?)").run(
    "last_backup",
    '{"at":"2026-12-15T00:00:00Z","by":"owner@x.test"}',
  );
  const state = () => call("/api/state", { as });
  assert.equal((await state()).body.backup, null);
  for (const body of [{}, { kind: "csv" }]) {
    assert.equal((await call("/api/backups", { as, body })).status, 400);
    assert.equal((await state()).body.backup, null);
  }
  assert.equal(
    (await call("/api/backups", { as: "ana@x.test", body: { kind: "full" } })).status,
    403,
  );
  assert.equal((await call("/api/backups", { as, body: { kind: "full" } })).status, 201);
  const full = (await state()).body.backup;
  assert.equal(full.by, as);
  assert.ok(Number.isFinite(Date.parse(full.at)));
  await call("/api/backups", { as, body: { kind: "csv" } });
  assert.deepEqual((await state()).body.backup, full);
});

test("comparison group assignment survives edits and can be cleared from older experiments", async () => {
  const { call } = workspace();
  const as = "owner@x.test";
  const state = async () => (await call("/api/state", { as })).body.experiments;
  const details = { name: "E", treatment: "T", site: "S", start: "2026-11-01", end: "2027-09-01" };
  const save = (body) =>
    call("/api/experiments/update", { as, body: { id: "e", ...details, ...body } });
  assert.equal((await state())[0].comparison_group, "");
  assert.equal((await save({ comparisonGroup: "  North   wet season  " })).status, 201);
  assert.equal((await save({ name: "Renamed" })).status, 201);
  assert.equal((await state())[0].comparison_group, "North wet season");
  const created = await call("/api/experiments", {
    as,
    body: {
      ...details,
      name: "Compost",
      ruleId: "r",
      labels: ["P1"],
      comparisonGroup: "North wet season",
    },
  });
  assert.equal(created.status, 201);
  assert.equal(
    (await state()).find((row) => row.id === created.body.id).comparison_group,
    "North wet season",
  );
  assert.equal((await save({ comparisonGroup: null })).status, 400);
  assert.equal((await save({ comparisonGroup: "" })).status, 201);
  assert.equal((await state()).find((row) => row.id === "e").comparison_group, "");
});

test("a retry confirms an already submitted score without recording it twice", async () => {
  const { call, db } = workspace();
  const body = {
    plantId: "p1",
    stage: "Baseline",
    observed: "2026-12-01",
    scoreScale: 100,
    scores: [0, null, 80],
    notes: "  Rain  ",
  };
  const submit = (as, fields = body) => call("/api/assessments", { as, body: fields });
  const original = await submit("ana@x.test");
  assert.equal(original.status, 201);
  const replay = await submit("ana@x.test");
  assert.equal(replay.status, 201);
  assert.equal(replay.body.assessment.id, original.body.assessment.id);
  assert.equal(replay.body.version, original.body.version);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM assessments").get().count, 1);
  const changed = await submit("ana@x.test", { ...body, scores: [1, null, 80] });
  assert.equal(changed.status, 409);
  const other = await submit("former@x.test");
  assert.equal(other.status, 409);
  assert.equal(other.body.assessment, undefined);
  const records = await call("/api/records?experiment=e&stage=Baseline", { as: "former@x.test" });
  assert.deepEqual(records.body.assessments, []);
  assert.deepEqual(records.body.scoredElsewhere, [
    { plant_id: "p1", stage: "Baseline", experiment_id: "e" },
  ]);
  const own = await call("/api/records?experiment=e&stage=Baseline", { as: "ana@x.test" });
  assert.deepEqual(own.body.scoredElsewhere, []);
  assert.equal(own.body.assessments[0].notes, "Rain");
});

test("two corrections based on the same score cannot both win", async () => {
  const { call, db } = workspace();
  const as = "ana@x.test";
  const body = {
    plantId: "p1",
    stage: "Baseline",
    observed: "2026-12-01",
    scoreScale: 100,
    scores: [50, 50, 50],
    notes: "",
  };
  const created = await call("/api/assessments", { as, body });
  const { id } = created.body.assessment;
  const expected = scoreSnapshot(created.body.assessment);
  const update = (value, snapshot = expected) =>
    call("/api/assessments/update", {
      as,
      body: { ...body, id, expectedStage: body.stage, expected: snapshot, scores: [value, 50, 50] },
    });
  const results = await Promise.all([update(55), update(65)]);
  assert.deepEqual(results.map((result) => result.status).sort(), [201, 409]);
  const winner = results.find((result) => result.status === 201).body.assessment;
  const loser = results.find((result) => result.status === 409);
  assert.equal(loser.body.code, "assessment_changed");
  const replay = await update(winner.scores[0]);
  assert.equal(replay.status, 201);
  assert.equal(replay.body.replayed, true);
  const remove = (snapshot) =>
    call("/api/assessments/delete", {
      as,
      body: { id, expectedStage: body.stage, expected: snapshot },
    });
  assert.equal((await remove(expected)).status, 409);
  assert.deepEqual(
    JSON.parse(db.prepare("SELECT scores FROM assessments WHERE id = ?").get(id).scores),
    winner.scores,
  );
  assert.equal((await remove(scoreSnapshot(winner))).status, 201);
});

test("new crops save without tolerance and keep the compatibility value at 10", async () => {
  const { db, call } = workspace();
  const guide = { method: "Observe.", 0: "Poor", 50: "Target", 100: "Excellent" };
  const result = await call("/api/rules", {
    as: "owner@x.test",
    body: {
      name: "Grade test",
      weights: [20, 60, 20],
      labels: ["", "", ""],
      rubrics: [guide, guide, guide],
    },
  });
  assert.equal(result.status, 201);
  const rule = db
    .prepare("SELECT tolerance, weights FROM rules WHERE id = ?")
    .get(result.body.ruleId);
  assert.equal(rule.tolerance, 10);
  assert.deepEqual(JSON.parse(rule.weights), [20, 60, 20]);
});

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

test("an unregistered person can ask for access and an administrator approves it", async () => {
  const { db, call } = workspace();
  const before = await call("/api/state", { as: "new@x.test" });
  assert.equal(before.status, 403);
  assert.equal(before.body.code, "not_registered");
  assert.equal(before.body.email, "new@x.test");
  assert.equal(before.body.requested, false);

  const asked = await call("/api/access-requests", { as: "new@x.test", body: {} });
  assert.equal(asked.status, 201);
  assert.equal(asked.body.requested, true);
  const again = await call("/api/access-requests", { as: "new@x.test", body: {} });
  assert.equal(again.body.requested, true, "asking twice is harmless");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM access_requests").get().n, 1);
  assert.equal((await call("/api/state", { as: "new@x.test" })).body.requested, true);
  assert.equal(
    (await call("/api/state", { as: "new@x.test" })).status,
    403,
    "asking does not let them in",
  );

  const owner = await call("/api/state", { as: "owner@x.test" });
  assert.deepEqual(
    owner.body.requests.map((r) => r.email),
    ["new@x.test"],
  );
  assert.deepEqual(
    (await call("/api/state", { as: "ana@x.test" })).body.requests,
    [],
    "staff do not see requests",
  );

  const byStaff = await call("/api/access-requests/approve", {
    as: "ana@x.test",
    body: { email: "new@x.test" },
  });
  assert.equal(byStaff.status, 403);
  assert.equal(byStaff.body.code, "admin_only");

  const approved = await call("/api/access-requests/approve", {
    as: "owner@x.test",
    body: { email: "NEW@x.test" },
  });
  assert.equal(approved.status, 201);
  const now = await call("/api/state", { as: "new@x.test" });
  assert.equal(now.status, 200);
  assert.equal(now.body.viewer.role, "staff", "a request never makes an administrator");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM access_requests").get().n, 0);
});

test("declined, expired and hand-registered requests leave the list", async () => {
  const { db, call } = workspace();
  await call("/api/access-requests", { as: "a@x.test", body: {} });
  await call("/api/access-requests", { as: "b@x.test", body: {} });
  const old = new Date(Date.now() - 31 * 86_400_000).toISOString();
  db.prepare("INSERT INTO access_requests VALUES ('old@x.test', ?)").run(old);

  const declined = await call("/api/access-requests/decline", {
    as: "owner@x.test",
    body: { email: "a@x.test" },
  });
  assert.equal(declined.status, 201);
  const twice = await call("/api/access-requests/decline", {
    as: "owner@x.test",
    body: { email: "a@x.test" },
  });
  assert.equal(twice.status, 404);
  assert.equal(twice.body.code, "request_missing");
  assert.equal((await call("/api/state", { as: "a@x.test" })).body.requested, false);

  assert.equal((await call("/api/state", { as: "old@x.test" })).body.requested, false);
  const expired = await call("/api/access-requests/approve", {
    as: "owner@x.test",
    body: { email: "old@x.test" },
  });
  assert.equal(expired.status, 404, "an expired request cannot be approved");

  await call("/api/members", { as: "owner@x.test", body: { email: "b@x.test" } });
  const owner = await call("/api/state", { as: "owner@x.test" });
  assert.deepEqual(owner.body.requests, []);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM access_requests").get().n, 0);
});

test("access requests are capped and only come from the app", async () => {
  const { db, call } = workspace();
  const registered = await call("/api/access-requests", { as: "ana@x.test", body: {} });
  assert.equal(registered.body.registered, true);

  const forged = await call("/api/access-requests", {
    as: "c@x.test",
    body: {},
    headers: { Origin: "https://evil.test" },
  });
  assert.equal(forged.status, 403);
  assert.equal(forged.body.code, "origin");
  assert.equal((await call("/api/access-requests", { body: {} })).status, 401);

  const now = new Date().toISOString();
  const insert = db.prepare("INSERT INTO access_requests VALUES (?, ?)");
  for (let i = 0; i < 50; i++) insert.run("p" + i + "@x.test", now);
  const full = await call("/api/access-requests", { as: "late@x.test", body: {} });
  assert.equal(full.status, 409);
  assert.equal(full.body.code, "requests_full");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM access_requests").get().n, 50);
});

test("the start date can move as long as every score stays inside the dates", async () => {
  const { db, call } = workspace();
  const score = {
    stage: "Baseline",
    observed: "2026-12-01",
    scoreScale: 100,
    scores: [50, 50, 50],
  };
  assert.equal(
    (await call("/api/assessments", { as: "ana@x.test", body: { ...score, plantId: "p1" } }))
      .status,
    201,
  );
  const edit = (start, end = "2027-09-01") =>
    call("/api/experiments/update", {
      as: "owner@x.test",
      body: { id: "e", name: "E", treatment: "T", site: "S", start, end },
    });

  const earlier = await edit("2026-10-15");
  assert.equal(earlier.status, 201);
  assert.equal(
    db.prepare("SELECT start FROM experiments WHERE id = 'e'").get().start,
    "2026-10-15",
  );

  const later = await edit("2026-12-02");
  assert.equal(later.status, 400);
  assert.equal(later.body.code, "start_after_assessment");
  assert.equal(later.body.date, "2026-12-01");
  assert.equal((await edit("2026-12-01")).status, 201, "the day of the first score is allowed");

  assert.equal((await edit("2027-10-01")).body.code, "dates_order");
  assert.equal((await edit("not a date")).body.code, "dates_invalid");

  const old = await call("/api/experiments/update", {
    as: "owner@x.test",
    body: { id: "e", name: "E2", treatment: "T", site: "S", end: "2027-09-01" },
  });
  assert.equal(old.status, 201, "a screen that sends no start keeps the start");
  assert.equal(
    db.prepare("SELECT start, name FROM experiments WHERE id = 'e'").get().start,
    "2026-12-01",
  );
});

test("an experiment can hold up to 1000 plants", async () => {
  const { db, call } = workspace();
  const labels = Array.from({ length: 999 }, (_, i) => "Z-" + (i + 1));
  const added = await call("/api/plants", {
    as: "owner@x.test",
    body: { experimentId: "e", labels },
  });
  assert.equal(added.status, 201);
  assert.equal(
    db.prepare("SELECT COUNT(*) AS n FROM plants WHERE experiment_id = 'e'").get().n,
    1000,
  );
  const full = await call("/api/plants", {
    as: "owner@x.test",
    body: { experimentId: "e", label: "Z-1000" },
  });
  assert.equal(full.status, 409);
  assert.equal(full.body.code, "plant_limit");
  assert.equal(full.body.max, 1000);
  const tooMany = await call("/api/experiments", {
    as: "owner@x.test",
    body: {
      ruleId: "r",
      name: "Big",
      treatment: "T",
      start: "2026-12-01",
      end: "2027-10-01",
      labels: Array.from({ length: 1001 }, (_, i) => "Y-" + i),
    },
  });
  assert.equal(tooMany.status, 400);
  assert.equal(tooMany.body.code, "plant_count");
});

test("editors changing different experiment details keep each other's changes", async () => {
  const { db, call } = workspace();
  const as = "owner@x.test";
  const opened = {
    name: "E",
    treatment: "T",
    site: "S",
    start: "2026-11-01",
    end: "2027-09-01",
    comparisonGroup: "",
  };
  const save = (changes, base = opened) =>
    call("/api/experiments/update", { as, body: { id: "e", ...opened, ...changes, base } });
  const saved = () =>
    db
      .prepare(
        `SELECT e.site, e."end", COALESCE(g.name, '') AS grp FROM experiments e
         LEFT JOIN experiment_comparison_groups g ON g.experiment_id = e.id WHERE e.id = 'e'`,
      )
      .get();

  // Two tabs opened the same details. One moves the experiment to a group, the other the site.
  assert.equal((await save({ comparisonGroup: "North" })).status, 201);
  assert.equal((await save({ site: "South block" })).status, 201);
  assert.deepEqual({ ...saved() }, { site: "South block", end: "2027-09-01", grp: "North" });

  // Both change the end date: the second sees both values and nothing is overwritten.
  assert.equal((await save({ end: "2027-08-01" })).status, 201);
  const clash = await save({ end: "2027-07-01" });
  assert.equal(clash.status, 409);
  assert.equal(clash.body.code, "experiment_changed");
  assert.deepEqual(clash.body.conflicts, [
    { field: "end", saved: "2027-08-01", pending: "2027-07-01" },
  ]);
  assert.equal(saved().end, "2027-08-01");

  // Having seen the saved date, the editor keeps theirs; the group and site still stand.
  const retry = await save({ end: "2027-07-01" }, { ...opened, end: "2027-08-01" });
  assert.equal(retry.status, 201);
  assert.deepEqual({ ...saved() }, { site: "South block", end: "2027-07-01", grp: "North" });

  // The same change made in both tabs is not a conflict.
  assert.equal((await save({ end: "2027-07-01" })).status, 201);
});

test("Scoring counts the whole team's progress and Results counts staff's own", async () => {
  const { call } = workspace();
  const score = {
    stage: "Baseline",
    observed: "2026-12-01",
    scoreScale: 100,
    scores: [50, 50, 50],
  };
  const body = { ...score, plantId: "p1" };
  assert.equal((await call("/api/assessments", { as: "owner@x.test", body })).status, 201);

  const staff = (await call("/api/state", { as: "ana@x.test" })).body;
  assert.deepEqual(staff.progress, { e: { Baseline: 1 } });
  assert.deepEqual(staff.ownProgress, {});
  const admin = (await call("/api/state", { as: "owner@x.test" })).body;
  assert.deepEqual(admin.progress, { e: { Baseline: 1 } });
  assert.equal(admin.ownProgress, undefined);
});

test("a score cannot be dated after today, but a saved date stays correctable", async () => {
  const { db, call } = workspace();
  const day = (offset) =>
    new Date(Date.parse(dateToday()) + offset * 86_400_000).toISOString().slice(0, 10);
  db.prepare("UPDATE experiments SET start = ?, \"end\" = ? WHERE id = 'e'").run(day(-30), day(30));
  const as = "ana@x.test";
  const score = { plantId: "p1", stage: "Baseline", scoreScale: 100, scores: [50, 50, 50] };

  const future = await call("/api/assessments", { as, body: { ...score, observed: day(1) } });
  assert.equal(future.status, 400);
  assert.equal(future.body.code, "date_future");
  assert.equal(
    (await call("/api/assessments", { as, body: { ...score, observed: dateToday() } })).status,
    201,
  );

  // A score saved before this check, dated next week, can still be corrected as it is.
  db.prepare(
    `INSERT INTO assessments (id, plant_id, stage, observed, scores, notes, author, recorded, score_scale)
     VALUES ('old', 'p1', 'Harvest', ?, '[40,40,40]', '', ?, '2026-12-01', 100)`,
  ).run(day(7), as);
  const old = { observed: day(7), scores: [40, 40, 40], notes: "" };
  const correct = (changes) =>
    call("/api/assessments/update", {
      as,
      body: {
        id: "old",
        expectedStage: "Harvest",
        expected: scoreSnapshot(old),
        scoreScale: 100,
        ...old,
        ...changes,
      },
    });
  assert.equal((await correct({ notes: "rechecked" })).status, 201);
  old.notes = "rechecked";
  assert.equal((await correct({ observed: day(8) })).body.code, "date_future");
  assert.equal((await correct({ observed: day(-1) })).status, 201);
});

test("a score entered in the wrong round moves to the right stage unchanged", async () => {
  const { db, call } = workspace();
  const body = {
    plantId: "p1",
    stage: "Vegetative",
    observed: "2026-12-01",
    scoreScale: 100,
    scores: [70, 60, 50],
    notes: "yellow leaves",
  };
  const added = await call("/api/assessments", { as: "ana@x.test", body });
  const row = added.body.assessment;
  const move = (stage, as = "ana@x.test", record = row) =>
    call("/api/assessments/move", {
      as,
      body: { id: row.id, stage, expectedStage: record.stage, expected: scoreSnapshot(record) },
    });

  assert.equal((await move("Harvest", "former@x.test")).status, 404, "not someone else's");
  const moved = await move("Harvest");
  assert.equal(moved.status, 201);
  const after = db.prepare("SELECT * FROM assessments WHERE id = ?").get(row.id);
  assert.equal(after.stage, "Harvest");
  assert.equal(after.observed, "2026-12-01");
  assert.equal(after.scores, "[70,60,50]");
  assert.equal(after.notes, "yellow leaves");
  assert.equal(after.author, "ana@x.test");
  assert.equal((await move("Harvest")).body.replayed, true, "a retry finds it already moved");

  // A score already at the destination stays, and so does the one being moved.
  await call("/api/assessments", { as: "ana@x.test", body: { ...body, stage: "Baseline" } });
  const taken = await move("Baseline", "ana@x.test", moved.body.assessment);
  assert.equal(taken.status, 409);
  assert.equal(taken.body.code, "stage_taken");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM assessments").get().n, 2);
  assert.equal(
    db.prepare("SELECT stage FROM assessments WHERE id = ?").get(row.id).stage,
    "Harvest",
  );

  const stale = await move("Flowering", "ana@x.test", {
    ...moved.body.assessment,
    notes: "old notes",
  });
  assert.equal(stale.body.code, "assessment_changed");
  assert.equal((await move("Someday")).body.code, "stage_invalid");
});

test("a stale action cannot move, delete or correct a score at its new stage", async () => {
  const { db, call } = workspace();
  const as = "ana@x.test";
  const values = {
    observed: "2026-12-01",
    scoreScale: 100,
    scores: [70, 60, 50],
    notes: "red leaves",
  };
  const added = await call("/api/assessments", {
    as,
    body: { ...values, plantId: "p1", stage: "Harvest" },
  });
  const original = added.body.assessment;
  const seen = {
    id: original.id,
    expectedStage: original.stage,
    expected: scoreSnapshot(original),
  };
  const action = (name, body) => call(`/api/assessments/${name}`, { as, body });

  const moved = await action("move", { ...seen, stage: "Vegetative" });
  assert.equal(moved.status, 201);
  for (const [name, body] of [
    ["move", { stage: "Flowering" }],
    ["update", { ...values, notes: "stale correction" }],
    ["delete", {}],
  ]) {
    const stale = await action(name, { ...seen, ...body });
    assert.equal(stale.status, 409, name);
    assert.equal(stale.body.code, "assessment_stage_changed", name);
    assert.equal(stale.body.stage, "Vegetative", name);
  }
  const oldClient = { id: original.id, expected: seen.expected };
  for (const [name, body] of [
    ["move", { stage: "Flowering" }],
    ["update", values],
    ["delete", {}],
  ]) {
    const stale = await action(name, { ...oldClient, ...body });
    assert.equal(stale.status, 409, name);
    assert.equal(stale.body.code, "assessment_reload", name);
  }
  assert.deepEqual(
    { ...db.prepare("SELECT stage, notes FROM assessments WHERE id = ?").get(original.id) },
    { stage: "Vegetative", notes: values.notes },
  );
  const retry = await action("move", { ...seen, stage: "Vegetative" });
  assert.equal(retry.body.replayed, true);
  assert.equal(retry.body.version, moved.body.version);
  assert.equal((await action("delete", { ...seen, expectedStage: "Vegetative" })).status, 201);
});

test("moving a score between the initial check and the delete protects the moved record", async () => {
  const { call, db } = workspace("owner@x.test", {}, (db, sql) => {
    if (sql.startsWith("DELETE FROM assessments WHERE id = ?")) {
      db.exec("UPDATE assessments SET stage = 'Vegetative' WHERE stage = 'Harvest'");
    }
  });
  const as = "ana@x.test";
  const { body } = await call("/api/assessments", {
    as,
    body: {
      plantId: "p1",
      stage: "Harvest",
      observed: "2026-12-01",
      scoreScale: 100,
      scores: [50, 50, 50],
    },
  });
  const row = body.assessment;
  const result = await call("/api/assessments/delete", {
    as,
    body: { id: row.id, expectedStage: row.stage, expected: scoreSnapshot(row) },
  });
  assert.equal(result.status, 409);
  assert.equal(result.body.code, "assessment_stage_changed");
  assert.equal(
    db.prepare("SELECT stage FROM assessments WHERE id = ?").get(row.id).stage,
    "Vegetative",
  );
});

test("a delete is refused when scores were added after the confirmation opened", async () => {
  const { db, call } = workspace();
  const as = "owner@x.test";
  const score = { plantId: "p1", stage: "Baseline", observed: "2026-12-01", scoreScale: 100 };
  await call("/api/assessments", { as: "ana@x.test", body: { ...score, scores: [50, 50, 50] } });

  const plant = await call("/api/plants/delete", { as, body: { id: "p1", scores: 0 } });
  assert.equal(plant.status, 409);
  assert.equal(plant.body.code, "scores_changed");
  assert.equal(plant.body.count, 1);
  const experiment = await call("/api/experiments/delete", { as, body: { id: "e", scores: 0 } });
  assert.equal(experiment.body.code, "scores_changed");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM assessments").get().n, 1, "nothing removed");

  assert.equal(
    (await call("/api/experiments/delete", { as, body: { id: "e", scores: 1 } })).status,
    201,
  );
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM experiments").get().n, 0);
});

test("a crop scoring edit made from outdated settings is refused with what changed", async () => {
  const { db, call } = workspace();
  const as = "owner@x.test";
  const guide = { method: "Look", 0: "poor", 50: "fair", 100: "good" };
  const opened = { name: "Banana", weights: [50, 20, 30], labels: ["", "", ""], rubrics: [] };
  const edit = (changes, base = opened) =>
    call("/api/rules", {
      as,
      body: {
        typeId: "t",
        name: "Banana",
        weights: [50, 20, 30],
        labels: ["", "", ""],
        rubrics: [guide, guide, guide],
        ...changes,
        base,
      },
    });

  // The first editor saves new weights; the second, still on the old settings, saves names.
  const first = await edit({ weights: [40, 30, 30] });
  assert.equal(first.status, 201);
  const stale = await edit({ labels: ["Bunch weight", "", ""] });
  assert.equal(stale.status, 409);
  assert.equal(stale.body.code, "crop_changed");
  assert.deepEqual(stale.body.fields, ["weights", "rubrics"]);
  assert.deepEqual(stale.body.saved.weights, [40, 30, 30]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM rules").get().n, 2, "nothing saved");

  // Saving again from what is saved now goes through.
  const retry = await edit({ labels: ["Bunch weight", "", ""] }, stale.body.saved);
  assert.equal(retry.status, 201);
  assert.equal((await edit({}, null)).status, 201, "a screen without the check still saves");
});

test("plant IDs that differ only in capitals are refused by the database too", () => {
  const { db } = workspace();
  assert.throws(
    () => db.prepare("INSERT INTO plants VALUES ('p2', 'e', 'a-1')").run(),
    /UNIQUE constraint failed: plants/,
  );
});

test("open screens can ask for the version alone", async () => {
  const { call } = workspace();
  const before = await call("/api/version", { as: "ana@x.test" });
  assert.equal(before.status, 200);
  const score = { plantId: "p1", stage: "Baseline", observed: "2026-12-01", scoreScale: 100 };
  await call("/api/assessments", { as: "ana@x.test", body: { ...score, scores: [50, 50, 50] } });
  assert.equal(
    (await call("/api/version", { as: "ana@x.test" })).body.version,
    before.body.version + 1,
  );
  assert.equal((await call("/api/version")).status, 401);
});
