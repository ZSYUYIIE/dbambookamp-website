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
