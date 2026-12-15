import { test } from "node:test";
import assert from "node:assert/strict";
import { fullBackup, scoresCsv } from "../web/export.js";
import { setLang } from "../web/i18n.js";

test("the full backup includes group assignments with the database column names", () => {
  const result = JSON.parse(
    fullBackup({
      viewer: { email: "admin@example.com" },
      experiments: [
        { id: "e", name: "Compost", comparison_group: "North field" },
        { id: "other", name: "Old trial", comparison_group: "" },
      ],
    }),
  );
  assert.deepEqual(result.tables.experiments, [
    { id: "e", name: "Compost" },
    { id: "other", name: "Old trial" },
  ]);
  assert.deepEqual(result.tables.experiment_comparison_groups, [
    { experiment_id: "e", name: "North field" },
  ]);
});

test("CSV includes the same unrounded grades, preserves zero and leaves N/A ungraded", () => {
  const data = {
    types: [{ id: "t", name: "Trial" }],
    rules: [{ id: "r", type_id: "t", version: 1, weights: [20, 60, 20] }],
    experiments: [{ id: "e", rule_id: "r", name: "Compost", comparison_group: "North field" }],
    plants: [{ id: "p", experiment_id: "e", label: "P1" }],
    assessments: [
      {
        plant_id: "p",
        stage: "Baseline",
        observed: "2026-12-15",
        scores: [0, null, 100],
        notes: "",
        author: "a",
      },
    ],
  };
  setLang("en");
  const csv = scoresCsv(data);
  assert.match(csv, /Overall grade,Production grade,Trunk grade,Leaf grade/);
  assert.ok(csv.trimEnd().endsWith(",B,F,,A+,North field"));
  data.assessments[0].scores = [79.96, 79.96, 79.96];
  const nearCutoff = scoresCsv(data).trimEnd();
  assert.ok(nearCutoff.endsWith(",A-,A-,A-,A-,North field"));
  assert.match(nearCutoff, /,79\.9,/, "the number stays below 80, where A begins");
  assert.doesNotMatch(nearCutoff, /,80,/);
  setLang("id");
  assert.match(scoresCsv(data), /Nilai huruf keseluruhan/);
});

test("CSV lists each plant's stages in growth order, not by their names", () => {
  setLang("id");
  const score = (plant_id, stage) => ({
    plant_id,
    stage,
    observed: "2026-12-01",
    scores: [50, 50, 50],
    notes: "",
    author: "a",
  });
  const csv = scoresCsv({
    types: [{ id: "t", name: "Durian" }],
    rules: [{ id: "r", type_id: "t", version: 1, weights: [60, 25, 15] }],
    experiments: [{ id: "e", rule_id: "r", name: "Kompos" }],
    plants: [
      { id: "p2", experiment_id: "e", label: "D-2" },
      { id: "p1", experiment_id: "e", label: "D-1" },
    ],
    assessments: ["Harvest", "Baseline", "Flowering", "Vegetative"].flatMap((stage) => [
      score("p2", stage),
      score("p1", stage),
    ]),
  });
  const rows = csv
    .trim()
    .split("\r\n")
    .slice(1)
    .map((line) => line.split(",").slice(7, 9).join(" "));
  assert.deepEqual(rows, [
    "D-1 Awal",
    "D-1 Vegetatif",
    "D-1 Berbunga",
    "D-1 Panen",
    "D-2 Awal",
    "D-2 Vegetatif",
    "D-2 Berbunga",
    "D-2 Panen",
  ]);
  setLang("en");
});
