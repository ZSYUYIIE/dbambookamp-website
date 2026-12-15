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
  ]);
  return { id: experimentId };
}

// POST /api/experiments/update: the start date stays, since scores were dated against it.
export async function updateExperiment({ db, body }) {
  const experiment = await first(
    db,
    "SELECT id, start FROM experiments WHERE id = ?",
    idOf(body.id),
  );
  if (!experiment) problem("experiment_invalid", "Choose a registered experiment.");
  const { name, treatment, site } = details(body);
  const dateError = experimentDateError(experiment.start, body.end);
  if (dateError) problem(validDate(body.end) ? "dates_order" : "dates_invalid", dateError);

  const latest = await first(
    db,
    `SELECT MAX(a.observed) AS observed
     FROM assessments a JOIN plants p ON p.id = a.plant_id
     WHERE p.experiment_id = ?`,
    experiment.id,
  );
  if (latest?.observed && body.end < latest.observed) {
    problem(
      "end_before_assessment",
      `The end date cannot be before the latest assessment on ${latest.observed}.`,
      400,
      { date: latest.observed },
    );
  }

  await write(
    db,
    'UPDATE experiments SET name = ?, treatment = ?, site = ?, "end" = ? WHERE id = ?',
    name,
    treatment,
    site,
    body.end,
    experiment.id,
  ).run();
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
    write(db, "DELETE FROM experiments WHERE id = ?", experimentId),
  ]);
}
