// Experiments: a treatment tried on a set of plants between two dates.
import { checkScoresShown, first, write } from "./db.js";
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

const groupName = (value) =>
  clean(value, "Comparison group", 100, false, "comparisonGroup").replace(/\s+/g, " ");

// Sets or clears an experiment's comparison group. With `afterUpdate`, it runs only if the
// statement before it in the batch changed a row.
function groupAssignment(db, experimentId, name, afterUpdate = false) {
  const guard = afterUpdate ? " AND changes() > 0" : "";
  return name
    ? write(
        db,
        `INSERT INTO experiment_comparison_groups (experiment_id, name)
         SELECT ?, ? WHERE 1 = 1${guard}
         ON CONFLICT(experiment_id) DO UPDATE SET name = excluded.name`,
        experimentId,
        name,
      )
    : write(
        db,
        "DELETE FROM experiment_comparison_groups WHERE experiment_id = ?" + guard,
        experimentId,
      );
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
      : [groupAssignment(db, experimentId, groupName(body.comparisonGroup))]),
  ]);
  return { id: experimentId };
}

const editable = ["name", "treatment", "site", "start", "end", "comparisonGroup"];

const savedDetails = (db, experimentId) =>
  first(
    db,
    `SELECT e.id, e.name, e.treatment, COALESCE(e.site, '') AS site, e.start, e."end",
            COALESCE(g.name, '') AS comparisonGroup
     FROM experiments e LEFT JOIN experiment_comparison_groups g ON g.experiment_id = e.id
     WHERE e.id = ?`,
    experimentId,
  );

function experimentChanged(conflicts = []) {
  problem(
    "experiment_changed",
    "Someone else changed this experiment. Review the saved values and save again.",
    409,
    { conflicts },
  );
}

// Merges an edit with the saved record. `base` holds the values the editor started from: a
// field they left alone keeps its saved value, so two people editing different fields do not
// undo each other. A field both changed to different values is a conflict for them to review.
function mergeEdit(saved, pending, base) {
  const merged = {};
  const conflicts = [];
  for (const field of editable) {
    const from = base && Object.hasOwn(base, field) ? base[field] : undefined;
    if (from === pending[field]) {
      merged[field] = saved[field]; // left alone by this editor
    } else if (from === undefined || from === saved[field] || saved[field] === pending[field]) {
      merged[field] = pending[field]; // changed only here, or to the same value elsewhere
    } else {
      conflicts.push({ field, saved: saved[field], pending: pending[field] });
    }
  }
  if (conflicts.length) experimentChanged(conflicts);
  return merged;
}

// POST /api/experiments/update: details, dates and comparison group. Every saved score must
// still fall between the start and end dates.
export async function updateExperiment({ db, body }) {
  const saved = await savedDetails(db, idOf(body.id));
  if (!saved) problem("experiment_invalid", "Choose a registered experiment.");
  const pending = {
    ...details(body),
    // A screen opened before a field existed sends nothing for it.
    start: body.start ?? saved.start,
    end: body.end ?? saved.end,
    comparisonGroup:
      body.comparisonGroup === undefined ? saved.comparisonGroup : groupName(body.comparisonGroup),
  };
  const base = body.base && typeof body.base === "object" ? body.base : null;
  const next = mergeEdit(saved, pending, base);

  const dateError = experimentDateError(next.start, next.end);
  if (dateError) {
    problem(
      validDate(next.start) && validDate(next.end) ? "dates_order" : "dates_invalid",
      dateError,
    );
  }
  const scored = await first(
    db,
    `SELECT MIN(a.observed) AS earliest, MAX(a.observed) AS latest
     FROM assessments a JOIN plants p ON p.id = a.plant_id
     WHERE p.experiment_id = ?`,
    saved.id,
  );
  if (scored?.earliest && next.start > scored.earliest) {
    problem(
      "start_after_assessment",
      `The start date cannot be after the earliest score on ${scored.earliest}.`,
      400,
      { date: scored.earliest },
    );
  }
  if (scored?.latest && next.end < scored.latest) {
    problem(
      "end_before_assessment",
      `The end date cannot be before the latest assessment on ${scored.latest}.`,
      400,
      { date: scored.latest },
    );
  }

  // Written only if nobody saved in between; otherwise the editor reviews the new values.
  const update = write(
    db,
    `UPDATE experiments SET name = ?, treatment = ?, site = ?, start = ?, "end" = ?
     WHERE id = ? AND name = ? AND treatment = ? AND COALESCE(site, '') = ? AND start = ?
       AND "end" = ?
       AND COALESCE((SELECT name FROM experiment_comparison_groups WHERE experiment_id = ?), '') = ?`,
    next.name,
    next.treatment,
    next.site,
    next.start,
    next.end,
    saved.id,
    saved.name,
    saved.treatment,
    saved.site,
    saved.start,
    saved.end,
    saved.id,
    saved.comparisonGroup,
  );
  const regroup = next.comparisonGroup !== saved.comparisonGroup;
  await db.batch(
    regroup ? [update, groupAssignment(db, saved.id, next.comparisonGroup, true)] : [update],
  );
  const now = await savedDetails(db, saved.id);
  if (editable.some((field) => now[field] !== next[field])) experimentChanged();
}

// POST /api/experiments/delete: removes its plants and their scores too.
export async function deleteExperiment({ db, body }) {
  const experimentId = idOf(body.id);
  if (!(await first(db, "SELECT id FROM experiments WHERE id = ?", experimentId))) {
    problem("experiment_invalid", "Choose a registered experiment.");
  }
  await checkScoresShown(db, body, "p.experiment_id = ?", experimentId);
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
