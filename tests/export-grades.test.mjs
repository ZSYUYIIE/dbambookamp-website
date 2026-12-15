import { test } from "node:test";
import assert from "node:assert/strict";
import { scoresCsv } from "../web/export.js";
import { setLang } from "../web/i18n.js";

test("CSV includes the same unrounded grades, preserves zero and leaves N/A ungraded", () => {
  const data = {
    types: [{ id: "t", name: "Trial" }],
    rules: [{ id: "r", type_id: "t", version: 1, weights: [20, 60, 20] }],
    experiments: [{ id: "e", rule_id: "r", name: "Compost" }],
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
  assert.ok(csv.trimEnd().endsWith(",B,F,,A+"));
  data.assessments[0].scores = [79.96, 79.96, 79.96];
  assert.ok(scoresCsv(data).trimEnd().endsWith(",A-,A-,A-,A-"));
  setLang("id");
  assert.match(scoresCsv(data), /Nilai huruf keseluruhan/);
});
