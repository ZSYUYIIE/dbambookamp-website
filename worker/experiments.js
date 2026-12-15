// Experiments: a treatment tried on a set of plants between two dates.
import { first, write } from "./db.js";
import { clean, idOf, newId, problem } from "./http.js";
import { experimentDateError, validDate } from "./model.js";
import { plantLabels } from "./plants.js";

function details(body) {
  return {
    name: clean(body.name, "Experiment name", 100, true, "experimentName"),
    treatment: clean(body.treatment, "Treatment", 100, true, "treatment"),
    site: clean(body.site ?? "", "Site", 100, false, "site"),
  };
}

function groupAssignment(db, experimentId, value) {
  const name = clean(value, "Comparison group", 100, false, "comparisonGroup").replace(/\s+/g, " ");
  return name
    ? write(
        db,
        `INSERT INTO experiment_comparison_groups (experiment_id, name) VALUES (?, ?)
                 ON CONFLICT(experiment_id) DO UPDATE SET name = excluded.name`,
        experimentId,
        name,
      )
    : write(db, "DELETE FROM experiment_comparison_groups WHERE experiment_id = ?", experimentId);
}

// POST /api/experiments: a new experiment with its plants.
export async function saveExperiment({ db, body }) {
  const { name, treatment, site } = details(body);
  const dateError = experimentDateError(body.start, body.end);
  if (dateError) {
    problem(
      validDate(body.start) && validDate(body.end) ? "dates_order" : "dates_invalid",
      dateError,
    );
  }
  const labels = plantLabels(body.labels);
  if (!(await first(db, "SELECT id FROM rules WHERE id = ?", idOf(body.ruleId)))) {
    problem("rule_invalid", "Choose a scoring rule.");
  }

  const experimentId = newId();
  const plants = JSON.stringify(labels.map((label) => ({ id: newId(), label })));
  await db.batch([
    write(
      db,
      "INSERT INTO experiments VALUES (?, ?, ?, ?, ?, ?, ?)",
      experimentId,
      body.ruleId,
      name,
      treatment,
      site,
      body.start,
      body.end,
    ),
    write(
      db,
      `INSERT INTO plants
       SELECT json_extract(value, '$.id'), ?, json_extract(value, '$.label') FROM json_each(?)`,
      experimentId,
      plants,
    ),
    ...(body.comparisonGroup === undefined
      ? []
      : [groupAssignment(db, experimentId, body.comparisonGroup)]),
  ]);
  return { id: experimentId };
}

// POST /api/experiments/update: details and dates. Every saved score must still fall
// between the start and end dates.
export async function updateExperiment({ db, body }) {
  const experiment = await first(
    db,
    "SELECT id, start FROM experiments WHERE id = ?",
    idOf(body.id),
  );
  if (!experiment) problem("experiment_invalid", "Choose a registered experiment.");
  const { name, treatment, site } = details(body);
  // A screen opened before the start date could be changed sends no start.
  const start = body.start ?? experiment.start;
  const dateError = experimentDateError(start, body.end);
  if (dateError) {
    problem(validDate(start) && validDate(body.end) ? "dates_order" : "dates_invalid", dateError);
  }

  const scored = await first(
    db,
    `SELECT MIN(a.observed) AS earliest, MAX(a.observed) AS latest
     FROM assessments a JOIN plants p ON p.id = a.plant_id
     WHERE p.experiment_id = ?`,
    experiment.id,
  );
  if (scored?.earliest && start > scored.earliest) {
    problem(
      "start_after_assessment",
      `The start date cannot be after the earliest score on ${scored.earliest}.`,
      400,
      { date: scored.earliest },
    );
  }
  if (scored?.latest && body.end < scored.latest) {
    problem(
      "end_before_assessment",
      `The end date cannot be before the latest assessment on ${scored.latest}.`,
      400,
      { date: scored.latest },
    );
  }

  const update = write(
    db,
    'UPDATE experiments SET name = ?, treatment = ?, site = ?, start = ?, "end" = ? WHERE id = ?',
    name,
    treatment,
    site,
    start,
    body.end,
    experiment.id,
  );
  if (body.comparisonGroup === undefined) await update.run();
  else await db.batch([update, groupAssignment(db, experiment.id, body.comparisonGroup)]);
}

// POST /api/experiments/delete: removes its plants and their scores too.
export async function deleteExperiment({ db, body }) {
  const experimentId = idOf(body.id);
  if (!(await first(db, "SELECT id FROM experiments WHERE id = ?", experimentId))) {
    problem("experiment_invalid", "Choose a registered experiment.");
  }
  await db.batch([
    write(
      db,
      "DELETE FROM assessments WHERE plant_id IN (SELECT id FROM plants WHERE experiment_id = ?)",
      experimentId,
    ),
    write(db, "DELETE FROM plants WHERE experiment_id = ?", experimentId),
    write(db, "DELETE FROM experiment_comparison_groups WHERE experiment_id = ?", experimentId),
    write(db, "DELETE FROM experiments WHERE id = ?", experimentId),
  ]);
}
