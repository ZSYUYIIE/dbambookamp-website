import { test } from "node:test";
import assert from "node:assert/strict";
import { grade, summarize, compareTop, tCritical } from "../web/model.js";
import { compareTreatments, comparisonGroupKey, comparisonGroups } from "../web/analysis.js";

test("different trials and scoring versions cannot enter the same comparison", () => {
  const rule = { id: "r1", weights: [50, 25, 25] };
  const experiments = [
    ["a", "Compost", "r1", "North wet season", 80],
    ["b", "Control", "r1", " North WET   Season ", 60],
    ["c", "Later trial", "r1", "South dry season", 95],
    ["d", "New rules", "r2", "North wet season", 100],
    ["e", "Legacy Z", "r1", "", 99],
    ["f", "Legacy A", "r1", undefined, 20],
  ];
  const data = {
    experiments: experiments.map(([id, name, rule_id, comparison_group]) => ({
      id,
      name,
      rule_id,
      comparison_group,
    })),
    plants: experiments.map(([id]) => ({ id, experiment_id: id })),
    assessments: experiments.map(([id, , , , score]) => ({
      plant_id: id,
      stage: "Harvest",
      scores: [score, score, score],
    })),
  };
  const north = comparisonGroupKey("North wet season");
  assert.deepEqual(
    compareTreatments(data, rule, "Harvest", -1, north).map((row) => row.id),
    ["a", "b"],
  );
  assert.deepEqual(
    compareTreatments(data, rule, "Harvest").map((row) => row.id),
    ["f", "e"],
  );
  assert.equal(
    comparisonGroups(data.experiments.filter((e) => e.rule_id === rule.id)).find(
      (group) => group.key === north,
    ).count,
    2,
  );
});
import { treatmentVerdict } from "../web/analysis.js";

test("a comparison stays provisional until every treatment has assessments", () => {
  const row = (mean) => ({ n: 2, mean, sd: 1, total: 2, assessed: 2 });
  const rows = [row(85), row(50)];
  assert.equal(treatmentVerdict(rows).reason, "winner");
  assert.equal(treatmentVerdict([{ ...rows[0], total: 3 }, rows[1]]).reason, "incomplete");
  assert.equal(
    treatmentVerdict([...rows, { n: 0, mean: null, total: 2, assessed: 0 }]).reason,
    "incomplete",
  );
  assert.equal(
    treatmentVerdict([...rows, { n: 0, mean: null, total: 2, assessed: 2 }]).reason,
    "incomplete",
  );
});

test("grades use unrounded scores, including every band edge and missing values", () => {
  const bands = [
    [0, "F"],
    [20, "D"],
    [30, "C"],
    [40, "B-"],
    [50, "B"],
    [60, "B+"],
    [70, "A-"],
    [80, "A"],
    [90, "A+"],
  ];
  for (let i = 0; i < bands.length; i++) {
    assert.equal(grade(bands[i][0]), bands[i][1]);
    if (i) assert.equal(grade(bands[i][0] - 0.001), bands[i - 1][1]);
  }
  assert.equal(grade(79.96), "A-");
  assert.equal(grade(19.99), "F");
  assert.equal(grade(100), "A+");
  for (const value of [null, undefined, NaN, Infinity, -1, 101]) assert.equal(grade(value), null);
});

test("Welch comparison requires sample coverage, practical size and statistical support", () => {
  const compare = (a, b) => compareTop(summarize(a), summarize(b));
  assert.equal(compareTop(undefined, undefined).reason, "needTreatments");
  assert.equal(compare([90], [50, 60]).reason, "needPlants");
  assert.equal(compare([80, 81, 82, 79], [65, 66, 67, 68]).reason, "winner");
  assert.equal(compare([82, 83, 84], [79, 80, 81]).reason, "smallGap");
  assert.equal(compare([60, 100], [45, 85]).reason, "uncertain");
  assert.equal(compare([80, 80], [70, 70]).reason, "winner", "exact 10-point gap qualifies");
  assert.equal(compare([80, 80], [70.001, 70.001]).reason, "smallGap");
  assert.equal(compare([50, 50], [50, 50]).reason, "smallGap");
  const unequal = compareTop({ n: 10, mean: 80, sd: 10 }, { n: 20, mean: 60, sd: 20 });
  // Welch df ≈ 27.98 (rounded down to 27), SE = sqrt(30), t(.975,27) = 2.052.
  assert.ok(Math.abs(unequal.interval[0] - (20 - 2.052 * Math.sqrt(30))) < 1e-9);
  assert.equal(tCritical(2.9), 4.303);
  assert.equal(tCritical(1), 12.706);
  assert.equal(tCritical(0), null);
});

test("analysis keeps rule versions and stages separate, with N/A, zero and unscored treatments", () => {
  const rule = { id: "r", weights: [50, 25, 25] };
  const data = {
    experiments: [
      { id: "a", rule_id: "r", name: "A" },
      { id: "b", rule_id: "r", name: "B" },
      { id: "c", rule_id: "other", name: "C" },
    ],
    plants: ["p", "q", "s"].map((id) => ({ id, experiment_id: "a" })),
    assessments: [
      { plant_id: "p", stage: "Harvest", scores: [80, 60, 60] },
      { plant_id: "q", stage: "Harvest", scores: [null, 80, 60] },
      { plant_id: "p", stage: "Baseline", scores: [0, 0, 0] },
    ],
  };
  const weighted = compareTreatments(data, rule, "Harvest");
  assert.equal(weighted.length, 2);
  assert.equal(weighted[0].mean, 70);
  assert.equal(weighted[0].n, 2);
  assert.equal(weighted[0].total, 3);
  assert.equal(weighted[1].mean, null);
  assert.equal(grade(weighted[1].mean), null);
  const production = compareTreatments(data, rule, "Harvest", 0)[0];
  assert.equal(production.mean, 80);
  assert.equal(production.n, 1);
  assert.equal(production.assessed, 2);
  assert.equal(production.interval, null);
  data.assessments[1].scores[0] = 0;
  assert.equal(compareTreatments(data, rule, "Harvest", 0)[0].mean, 40);
  for (const row of data.assessments) row.scores = [null, null, null];
  assert.equal(compareTreatments(data, rule, "Harvest")[0].mean, null);
});
