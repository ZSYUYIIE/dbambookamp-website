import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { migrateRecoveryDatabase, restoreSql } from "../scripts/restore-backup.mjs";
import { fullBackup } from "../web/export.js";
import { defaultRubrics } from "../web/model.js";

const scoreNote = "Pisang O'Brien\nSkor \u0000 🌱";
const data = {
  viewer: { email: "owner@local.test" },
  types: [{ id: "crop", name: "Pisang" }],
  rules: [1, 2].map((version) => ({
    id: `r${version}`,
    type_id: "crop",
    version,
    weights: version === 1 ? [50, 25, 25] : [20, 60, 20],
    rubrics: defaultRubrics,
    tolerance: 10,
    labels: version === 1 ? null : ["Fruit", "Stem", "Leaf"],
  })),
  experiments: [
    {
      id: "e",
      rule_id: "r1",
      name: "Compost",
      treatment: "5 kg",
      site: "North",
      start: "2026-01-01",
      end: "2026-12-31",
      comparison_group: "North season",
    },
  ],
  plants: [{ id: "p", experiment_id: "e", label: "P-01" }],
  assessments: [
    {
      id: "s",
      plant_id: "p",
      experiment_id: "e",
      stage: "Harvest",
      observed: "2026-11-01",
      scores: [80.5, null, 0],
      notes: scoreNote,
      author: "staff@local.test",
      recorded: "2026-11-01T07:00:00.000Z",
      score_scale: 100,
    },
  ],
  members: [{ email: "staff@local.test", role: "staff", fixed: false }],
};
const backup = () => JSON.parse(fullBackup(data));

test("an owner export restores relationships, old rule versions, and score precision", () => {
  const db = new DatabaseSync(":memory:");
  try {
    migrateRecoveryDatabase(db);
    const sql = restoreSql(backup());
    db.exec(sql);
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
    const restored = db
      .prepare(
        `
      SELECT p.label, a.scores, hex(a.notes) AS note_hex, r.version, g.name, m.role
      FROM assessments a JOIN plants p ON p.id = a.plant_id
      JOIN experiments e ON e.id = p.experiment_id JOIN rules r ON r.id = e.rule_id
      JOIN experiment_comparison_groups g ON g.experiment_id = e.id
      JOIN members m ON m.email = a.author
    `,
      )
      .get();
    assert.equal(restored.label, "P-01");
    assert.deepEqual(JSON.parse(restored.scores), [80.5, null, 0]);
    assert.equal(restored.note_hex, Buffer.from(scoreNote).toString("hex").toUpperCase());
    assert.equal(restored.version, 1);
    assert.equal(restored.name, "North season");
    assert.equal(restored.role, "staff");
    assert.equal(db.prepare("SELECT count(*) AS n FROM rules").get().n, 2);
    assert.throws(() => db.exec(sql), /NOT NULL constraint failed/);
    assert.equal(db.prepare("SELECT count(*) AS n FROM assessments").get().n, 1);
  } finally {
    db.close();
  }
});

test("an older backup restores as ungrouped and incomplete or invalid backups are rejected", () => {
  const old = backup();
  delete old.tables.experiment_comparison_groups;
  const db = new DatabaseSync(":memory:");
  try {
    migrateRecoveryDatabase(db);
    db.exec(restoreSql(old));
    assert.equal(db.prepare("SELECT count(*) AS n FROM experiments").get().n, 1);
    assert.equal(db.prepare("SELECT count(*) AS n FROM experiment_comparison_groups").get().n, 0);
  } finally {
    db.close();
  }
  const incomplete = backup();
  delete incomplete.tables.plants;
  assert.throws(() => restoreSql(incomplete), /table plants must be a list/);
  const invalid = backup();
  invalid.tables.assessments[0].plant_id = "unregistered";
  assert.throws(() => restoreSql(invalid), /FOREIGN KEY constraint failed/);
});
