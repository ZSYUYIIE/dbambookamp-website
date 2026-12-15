// Crops ("plant_types" in the database) and their scoring versions ("rules").
import { first, write } from "./db.js";
import { clean, newId, problem } from "./http.js";
import { criteria, guideKeys, maxMeasureName } from "./model.js";

const isCents = (value) => Math.abs(value * 100 - Math.round(value * 100)) <= 1e-7;

// The weights, guides, measure names and margin of a scoring version, checked.
function scoringFrom(body) {
  const weights = body.weights;
  if (
    !Array.isArray(weights) ||
    weights.length !== criteria.length ||
    weights.some(
      (value) => !Number.isFinite(value) || value < 0 || value > 100 || !isCents(value),
    ) ||
    weights.reduce((sum, value) => sum + Math.round(value * 100), 0) !== 10000
  ) {
    problem("weights_total", "Weights must total 100%, with up to two decimal places each.");
  }

  if (!Array.isArray(body.rubrics) || body.rubrics.length !== criteria.length) {
    problem("rubric_count", "Add a rubric for each criterion.");
  }
  const rubrics = body.rubrics.map((guide, index) => {
    if (
      !guide ||
      typeof guide !== "object" ||
      Array.isArray(guide) ||
      Object.keys(guide).length !== guideKeys.length
    ) {
      problem("guide_incomplete", "Each guide needs a method and descriptions for 0, 50 and 100.");
    }
    return Object.fromEntries(
      guideKeys.map((key) => [
        key,
        clean(guide[key], "Measure " + (index + 1) + " " + key, 400, true, "guide"),
      ]),
    );
  });

  const labels = body.labels;
  if (
    !Array.isArray(labels) ||
    labels.length !== criteria.length ||
    labels.some((label) => typeof label !== "string" || label.trim().length > maxMeasureName)
  ) {
    problem(
      "measure_names",
      `Keep what staff check to ${maxMeasureName} characters or fewer for each measure.`,
      400,
      { max: maxMeasureName },
    );
  }

  if (!Number.isFinite(body.tolerance) || body.tolerance < 0 || body.tolerance > 100) {
    problem("tolerance_range", "Tolerance must be between 0 and 100 points.");
  }

  return [
    JSON.stringify(weights),
    JSON.stringify(rubrics),
    body.tolerance,
    JSON.stringify(labels.map((label) => label.trim())),
  ];
}

// POST /api/rules: a new crop with its first scoring version, or a change to a crop's scoring.
export async function saveCrop({ db, body }) {
  const scoring = scoringFrom(body);
  if (body.typeId !== undefined && typeof body.typeId !== "string") {
    problem("type_invalid", "Choose a valid plant type.");
  }
  const typeId = body.typeId || newId();
  const ruleId = newId();
  const addVersion = write(
    db,
    `INSERT INTO rules (id, type_id, version, weights, rubrics, tolerance, labels)
     SELECT ?, ?, COALESCE(MAX(version), 0) + 1, ?, ?, ?, ? FROM rules WHERE type_id = ?`,
    ruleId,
    typeId,
    ...scoring,
    typeId,
  );

  if (!body.typeId) {
    const name = clean(body.name, "Plant type", 100, true, "plantType");
    await db.batch([write(db, "INSERT INTO plant_types VALUES (?, ?)", typeId, name), addVersion]);
    return { typeId, ruleId, updated: false };
  }

  if (!(await first(db, "SELECT id FROM plant_types WHERE id = ?", typeId))) {
    problem("type_invalid", "Choose a valid plant type.");
  }
  const statements = [];
  if (body.name !== undefined) {
    const name = clean(body.name, "Plant type", 100, true, "plantType");
    statements.push(write(db, "UPDATE plant_types SET name = ? WHERE id = ?", name, typeId));
  }

  // Experiments keep the scoring they started with, so only a version no experiment uses
  // yet is edited in place. Otherwise the change becomes a new version.
  const latest = await first(
    db,
    `SELECT r.id, EXISTS (SELECT 1 FROM experiments e WHERE e.rule_id = r.id) AS used
     FROM rules r WHERE r.type_id = ? ORDER BY r.version DESC LIMIT 1`,
    typeId,
  );
  const updated = latest && !latest.used;
  statements.push(
    updated
      ? write(
          db,
          "UPDATE rules SET weights = ?, rubrics = ?, tolerance = ?, labels = ? WHERE id = ?",
          ...scoring,
          latest.id,
        )
      : addVersion,
  );
  await db.batch(statements);
  return { typeId, ruleId: updated ? latest.id : ruleId, updated };
}

// POST /api/rules/delete: a crop goes only when no experiment uses it.
export async function deleteCrop({ db, body }) {
  const typeId = typeof body.typeId === "string" ? body.typeId : "";
  if (!(await first(db, "SELECT id FROM plant_types WHERE id = ?", typeId))) {
    problem("type_invalid", "Choose a valid plant type.");
  }
  const used = await first(
    db,
    "SELECT e.id FROM experiments e JOIN rules r ON r.id = e.rule_id WHERE r.type_id = ? LIMIT 1",
    typeId,
  );
  if (used) problem("crop_in_use", "Delete this crop's experiments first.", 409);
  await db.batch([
    write(db, "DELETE FROM rules WHERE type_id = ?", typeId),
    write(db, "DELETE FROM plant_types WHERE id = ?", typeId),
  ]);
}
