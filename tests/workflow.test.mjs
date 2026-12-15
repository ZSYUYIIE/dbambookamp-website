import { test } from "node:test";
import assert from "node:assert/strict";
import {
  balanceWeights,
  grade,
  maxPlants,
  plantRange,
  shownScore,
  splitLabels,
  weighted,
} from "../web/model.js";
import { href, legacyRedirect, parseRoute } from "../web/route.js";

test("moving one weight spreads the rest in proportion and keeps 100", () => {
  assert.deepEqual(balanceWeights([50, 25, 25], 0, 55), [55, 22.5, 22.5]);
  assert.deepEqual(balanceWeights([100, 0, 0], 0, 90), [90, 5, 5]);
  assert.deepEqual(balanceWeights([50, 20, 30], 0, 60), [60, 16, 24]);
  for (const value of [0, 33.33, 71, 100]) {
    const total = balanceWeights([33.33, 33.33, 33.34], 1, value).reduce(
      (sum, w) => sum + Math.round(w * 100),
      0,
    );
    assert.equal(total, 10000);
  }
});

test("plant IDs come from a numbered range or a pasted list", () => {
  assert.deepEqual(plantRange("B", 9, 12), ["B-09", "B-10", "B-11", "B-12"]);
  assert.deepEqual(plantRange("A-", 1, 2), ["A-01", "A-02"]);
  assert.deepEqual(plantRange("", 98, 100), ["098", "099", "100"]);
  assert.equal(plantRange("X", 1, maxPlants).length, maxPlants);
  assert.deepEqual(plantRange("X", 1, maxPlants + 1), []);
  assert.deepEqual(plantRange("X", 5, 2), []);
  assert.deepEqual(splitLabels("A1, A2\nA3;; \n"), ["A1", "A2", "A3"]);
});

test("old links open the matching screen", () => {
  const go = (hash) => legacyRedirect(parseRoute(hash));
  assert.equal(go("#analysis"), "#results");
  assert.equal(go("#assessment"), "#score");
  assert.equal(go("#types?template=banana"), "#crops/new?template=banana");
  assert.equal(go("#templates"), "#crops/new");
  assert.equal(go("#experiments"), "#crops");
  assert.equal(go("#experiments/abc"), null);
  assert.deepEqual(parseRoute("#crops/t1/scoring?x=1"), {
    section: "crops",
    id: "t1",
    sub: "scoring",
    params: { x: "1" },
  });
  assert.equal(
    href("score", null, { experiment: "e1", stage: "Final review", plant: "" }),
    "#score?experiment=e1&stage=Final+review",
  );
});

test("the copy reminder appears without a copy or after 30 days", async () => {
  const { backupDue } = await import("../web/export.js");
  const now = Date.parse("2026-12-14T00:00:00Z");
  const data = (backup, hasScores = true) => ({ viewer: { role: "admin" }, hasScores, backup });
  assert.equal(backupDue(data(null), now), true);
  assert.equal(backupDue(data(null, false), now), false);
  assert.equal(backupDue({ ...data(null, false), experiments: [{ id: "e" }] }, now), true);
  assert.equal(backupDue(data({ at: "bad date" }), now), true);
  assert.equal(backupDue(data({ at: "2026-11-14T00:00:00Z" }), now), true);
  assert.equal(backupDue(data({ at: "2026-11-20T00:00:00Z" }), now), false);
  assert.equal(backupDue(data({ at: "2026-11-13T00:00:00Z" }), now), true);
  assert.equal(backupDue({ ...data(null), viewer: { role: "staff" } }, now), false);
});

test("switching identity or role drops records even when the data version is unchanged", async () => {
  const { withSummary } = await import("../web/data.js");
  const viewer = { email: "owner@local.test", role: "admin" };
  const cached = {
    version: 4,
    viewer,
    plants: [{ id: "p1" }],
    assessments: [{ id: "a1" }],
    scoredElsewhere: [{ plant_id: "p2" }],
    loaded: { e1: true },
  };
  assert.deepEqual(withSummary(cached, { version: 4, viewer }).assessments, cached.assessments);
  for (const changed of [
    { ...viewer, role: "staff" },
    { ...viewer, email: "other@local.test" },
  ]) {
    const result = withSummary(cached, { version: 4, viewer: changed });
    assert.deepEqual(result.assessments, []);
    assert.deepEqual(result.scoredElsewhere, []);
    assert.deepEqual(result.loaded, {});
  }
});

test("records load per experiment and scores update in place", async () => {
  const { applyScore, isLoaded, mergeRecords, stageProgress, withSummary } =
    await import("../web/data.js");
  const summary = {
    version: 4,
    progress: { e1: { Baseline: 1 } },
    plantCounts: { e1: 2, e2: 1 },
    hasScores: true,
  };
  let data = withSummary(null, summary);
  assert.equal(isLoaded(data, "e1"), false);
  data = mergeRecords(data, ["e1"], null, {
    plants: [
      { id: "p1", experiment_id: "e1" },
      { id: "p2", experiment_id: "e1" },
    ],
    assessments: [
      { id: "a1", plant_id: "p1", experiment_id: "e1", stage: "Baseline", scores: [50, 50, 50] },
    ],
  });
  data = mergeRecords(data, ["e2"], "Harvest", {
    plants: [{ id: "p3", experiment_id: "e2" }],
    assessments: [],
  });
  assert.equal(isLoaded(data, "e1"), true);
  assert.equal(isLoaded(data, "e1", "Harvest"), true, "a full load covers every stage");
  assert.equal(isLoaded(data, "e2", "Harvest"), true);
  assert.equal(isLoaded(data, "e2", "Baseline"), false);
  assert.equal(data.plants.length, 3);

  // Own save: the version moves by one, so loaded records stay.
  data = applyScore(data, {
    version: 5,
    assessment: {
      id: "a2",
      plant_id: "p2",
      experiment_id: "e1",
      stage: "Baseline",
      scores: [70, 70, 70],
    },
  });
  assert.deepEqual(stageProgress(data, "e1")[0], { stage: "Baseline", done: 2, total: 2 });
  data = applyScore(data, {
    version: 6,
    assessment: {
      id: "a2",
      plant_id: "p2",
      experiment_id: "e1",
      stage: "Baseline",
      scores: [80, 80, 80],
    },
  });
  assert.equal(stageProgress(data, "e1")[0].done, 2, "a correction does not add to progress");
  assert.deepEqual(data.assessments.find((row) => row.id === "a2").scores, [80, 80, 80]);
  data = applyScore(data, { version: 7, deleted: "a1" });
  assert.equal(stageProgress(data, "e1")[0].done, 1);
  assert.equal(data.version, 7);
  assert.equal(
    withSummary(data, { ...summary, version: 7 }).assessments.length,
    1,
    "same version keeps records",
  );

  // Someone else saved in between: keep the old version so the next summary reloads.
  const raced = applyScore(data, { version: 9, deleted: "a2" });
  assert.equal(raced.version, 7);
  const fresh = withSummary(raced, { ...summary, version: 9 });
  assert.deepEqual(
    [fresh.plants.length, fresh.assessments.length, isLoaded(fresh, "e1")],
    [0, 0, false],
  );
});

test("a comparison never accepts partial batches from different workspace revisions", async () => {
  const { recordsAtVersion } = await import("../web/data.js");
  const data = { version: 4, loaded: { saved: true } };
  const ids = ["saved", ...Array.from({ length: 51 }, (_, index) => `e${index}`)];
  const requests = [];
  const read = (version) => async (path) => {
    const query = new URLSearchParams(path.split("?")[1]);
    assert.equal(query.get("stage"), "Harvest");
    requests.push(query.getAll("experiment").length);
    return { version: version === 4 && requests.length === 2 ? 5 : version };
  };
  assert.equal(await recordsAtVersion(data, ids, "Harvest", read(4)), null);
  assert.deepEqual(requests, [50, 1]);
  assert.equal((await recordsAtVersion(data, ids, "Harvest", read(4))).length, 2);
});

test("a score exactly on a cut-off keeps its grade, and shown scores never cross one", () => {
  // These weights used to make 30 on every measure 29.999999999999996, a D.
  assert.equal(weighted([30, 30, 30], [0, 0.03, 0.97]), 30);
  assert.equal(grade(weighted([30, 30, 30], [0, 0.03, 0.97])), "C");
  assert.equal(shownScore(79.96), 79.9);
  assert.equal(shownScore(80), 80);
  assert.equal(shownScore(80.04), 80);
  assert.equal(shownScore(70.05), 70.1);
  assert.equal(shownScore(null), null);
  for (let score = 0; score <= 100; score += 0.01) {
    assert.equal(grade(shownScore(score)), grade(score), String(score));
  }
});

test("a saved moment is shown on the farm's calendar day", async () => {
  const { farmDate } = await import("../web/model.js");
  // 00:15 on 16 December in Jakarta is still 15 December in UTC.
  assert.equal(farmDate("2026-12-15T17:15:00.000Z"), "2026-12-16");
  assert.equal(farmDate("2026-12-15T16:59:00.000Z"), "2026-12-15");
});
