import { test } from "node:test";
import assert from "node:assert/strict";
import { balanceWeights, plantRange, splitLabels } from "../web/model.js";
import { href, legacyRedirect, parseRoute } from "../web/route.js";

test("moving one weight spreads the rest in proportion and keeps 100", () => {
  assert.deepEqual(balanceWeights([50, 25, 25], 0, 55), [55, 22.5, 22.5]);
  assert.deepEqual(balanceWeights([100, 0, 0], 0, 90), [90, 5, 5]);
  assert.deepEqual(balanceWeights([50, 20, 30], 0, 60), [60, 16, 24]);
  for (const value of [0, 33.33, 71, 100]) {
    const total = balanceWeights([33.33, 33.33, 33.34], 1, value).reduce((sum, w) => sum + Math.round(w * 100), 0);
    assert.equal(total, 10000);
  }
});

test("plant IDs come from a numbered range or a pasted list", () => {
  assert.deepEqual(plantRange("B", 9, 12), ["B-09", "B-10", "B-11", "B-12"]);
  assert.deepEqual(plantRange("A-", 1, 2), ["A-01", "A-02"]);
  assert.deepEqual(plantRange("", 98, 100), ["098", "099", "100"]);
  assert.deepEqual(plantRange("X", 1, 151), []);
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
  assert.deepEqual(parseRoute("#crops/t1/scoring?x=1"), { section: "crops", id: "t1", sub: "scoring", params: { x: "1" } });
  assert.equal(href("score", null, { experiment: "e1", stage: "Final review", plant: "" }), "#score?experiment=e1&stage=Final+review");
});

test("the copy reminder appears without a copy or after 30 days", async () => {
  const { backupDue } = await import("../web/export.js");
  const now = Date.parse("2026-12-14T00:00:00Z");
  const data = (backup, assessments = [{}]) => ({ viewer: { role: "admin" }, assessments, backup });
  assert.equal(backupDue(data(null), now), true);
  assert.equal(backupDue(data(null, []), now), false);
  assert.equal(backupDue(data({ at: "2026-11-20T00:00:00Z" }), now), false);
  assert.equal(backupDue(data({ at: "2026-11-13T00:00:00Z" }), now), true);
  assert.equal(backupDue({ ...data(null), viewer: { role: "staff" } }, now), false);
});
