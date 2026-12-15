import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { defaultRubrics, guideKeys, readGuide, weighted } from "../web/model.js";
import { cropTemplates } from "../web/templates.js";

test("all editable guides have the required method and anchors", () => {
  for (const guide of [...defaultRubrics, ...cropTemplates.flatMap((c) => c.rubrics)]) {
    for (const key of guideKeys) assert.ok(guide[key].trim());
  }
  assert.deepEqual(readGuide("Inspect fruit. 0 = none · 5 = target · 10 = excellent"), {
    method: "Inspect fruit.",
    0: "none",
    50: "target",
    100: "excellent",
  });
  assert.equal(readGuide("0 = none · 5 = target · 10 = excellent")[50], "target");
  assert.deepEqual(readGuide("Custom instruction"), {
    method: "Custom instruction",
    legacy: true,
  });
});

test("historical scores convert once, preserving missingness, precision and weighted means", () => {
  const db = new DatabaseSync(":memory:");
  const sql = (file) => readFileSync(new URL("../drizzle/" + file, import.meta.url), "utf8");
  const journal = JSON.parse(sql("meta/_journal.json"));
  function migrate(to) {
    for (const { idx, tag } of journal.entries.slice(
      db.prepare("PRAGMA user_version").get().user_version,
      to,
    )) {
      db.exec(sql(tag + ".sql"));
      db.exec("PRAGMA user_version = " + (idx + 1));
    }
  }
  migrate(2);
  db.exec(`INSERT INTO plant_types VALUES ('t','Mango');
    INSERT INTO rules VALUES ('r','t',1,'[50,25,25]','[]',10,NULL);
    INSERT INTO experiments VALUES ('e','r','Trial','Control','','2026-01-01','2027-01-01');
    INSERT INTO plants VALUES ('p','e','P1');
    INSERT INTO assessments VALUES ('a','p','Harvest','2026-05-01','[8,null,7.5]','','owner','2026-05-01');
    INSERT INTO assessments VALUES ('b','p','Baseline','2026-01-01','[0,8.25,6]','','owner','2026-01-01');`);
  migrate(3);
  migrate(3);
  const rows = db
    .prepare("SELECT scores FROM assessments ORDER BY id")
    .all()
    .map((r) => JSON.parse(r.scores));
  assert.deepEqual(rows, [
    [80, null, 75],
    [0, 82.5, 60],
  ]);
  // Weighted scores are settled to nine decimals, far below anything shown.
  assert.ok(Math.abs(weighted(rows[0], [50, 25, 25]) - (80 * 50 + 75 * 25) / 75) < 1e-9);
  assert.equal(weighted([null, 80, 60], [50, 25, 25]), 70);
  assert.equal(weighted([0, 80, 60], [50, 25, 25]), 35);
  db.close();
});
