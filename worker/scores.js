// Scores ("assessments" in the database): one per plant and growth stage.
import { first, parseColumns, write } from "./db.js";
import { clean, idOf, newId, problem } from "./http.js";
import { criteria, stages, validDate } from "./model.js";

// Staff do not receive who scored or the scoring scale, only what they need on screen.
export const scoreColumns = (viewer) =>
  viewer.role === "admin"
    ? "a.*, p.experiment_id"
    : "a.id, a.plant_id, a.stage, a.observed, a.scores, a.notes, a.recorded, p.experiment_id";

// One saved score, shaped like the rows in GET /api/records, so the screen can update in place.
async function scoreRow(db, viewer, scoreId) {
  const row = await first(
    db,
    "SELECT " +
      scoreColumns(viewer) +
      " FROM assessments a JOIN plants p ON p.id = a.plant_id WHERE a.id = ?",
    scoreId,
  );
  return parseColumns([row], ["scores"])[0];
}

// A plant with its experiment's dates and the crop's weights, for checking a score.
const plantForScoring = (db, plantId) =>
  first(
    db,
    `SELECT p.id, e.start, e.end, r.weights
     FROM plants p
     JOIN experiments e ON e.id = p.experiment_id
     JOIN rules r ON r.id = e.rule_id
     WHERE p.id = ?`,
    plantId,
  );

function checkScore(body, plant) {
  if (!validDate(body.observed) || body.observed < plant.start || body.observed > plant.end) {
    problem("date_window", "The assessment date must fall within the experiment window.");
  }
  // A form cached from the old ten-point scale could otherwise submit valid but wrong scores.
  if (body.scoreScale !== 100) {
    problem(
      "scale_reload",
      "Reload DBamboo Kamp Experiment before scoring on the new 100-point scale.",
    );
  }
  const scores = body.scores;
  if (
    !Array.isArray(scores) ||
    scores.length !== criteria.length ||
    scores.some((score) => score !== null && (!Number.isInteger(score) || score < 0 || score > 100))
  ) {
    problem("score_range", "Enter a whole number from 0 to 100 or select N/A for each criterion.");
  }
  if (!JSON.parse(plant.weights).some((weight, index) => weight > 0 && scores[index] !== null)) {
    problem("score_required", "Enter a score for at least one criterion with a positive weight.");
  }
  return clean(body.notes ?? "", "Observations", 1500, false, "notes");
}

// Staff may correct or remove only the scores they entered.
async function ownScore(db, body, viewer) {
  const row = await first(
    db,
    "SELECT id, author, plant_id FROM assessments WHERE id = ?",
    idOf(body.id),
  );
  if (!row || (viewer.role !== "admin" && row.author !== viewer.email)) {
    problem("assessment_invalid", "Choose an assessment you can change.", 404);
  }
  return row;
}

// POST /api/assessments
export async function addScore({ db, body, viewer }) {
  const plant = await plantForScoring(db, idOf(body.plantId));
  if (!plant) problem("plant_invalid", "Choose a plant.");
  if (!stages.includes(body.stage)) problem("stage_invalid", "Choose a growth stage.");
  const notes = checkScore(body, plant);
  const scoreId = newId();
  await write(
    db,
    `INSERT INTO assessments (id, plant_id, stage, observed, scores, notes, author, recorded, score_scale)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 100)`,
    scoreId,
    plant.id,
    body.stage,
    body.observed,
    JSON.stringify(body.scores),
    notes,
    viewer.email,
    new Date().toISOString(),
  ).run();
  return { assessment: await scoreRow(db, viewer, scoreId) };
}

// POST /api/assessments/update
export async function updateScore({ db, body, viewer }) {
  const row = await ownScore(db, body, viewer);
  const plant = await plantForScoring(db, row.plant_id);
  const notes = checkScore(body, plant);
  await write(
    db,
    "UPDATE assessments SET observed = ?, scores = ?, notes = ? WHERE id = ?",
    body.observed,
    JSON.stringify(body.scores),
    notes,
    row.id,
  ).run();
  return { assessment: await scoreRow(db, viewer, row.id) };
}

// POST /api/assessments/delete
export async function deleteScore({ db, body, viewer }) {
  const row = await ownScore(db, body, viewer);
  await write(db, "DELETE FROM assessments WHERE id = ?", row.id).run();
  return { deleted: row.id };
}
