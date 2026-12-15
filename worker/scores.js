// Scores ("assessments" in the database): one per plant and growth stage.
import { first, parseColumns } from "./db.js";
import { clean, idOf, newId, problem } from "./http.js";
import { criteria, dateToday, scoreSnapshot, stages, validDate } from "./model.js";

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

// `kept` is a date already saved on the score being corrected, which may stay as it is.
function checkScore(body, plant, kept) {
  if (!validDate(body.observed) || body.observed < plant.start || body.observed > plant.end) {
    problem("date_window", "The assessment date must fall within the experiment window.");
  }
  // The farm's today, so a score is never dated on a day nobody has seen yet.
  if (body.observed > dateToday() && body.observed !== kept) {
    problem("date_future", "The assessment date cannot be after today.");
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
    "SELECT id, author, plant_id, stage, observed, scores, notes FROM assessments WHERE id = ?",
    idOf(body.id),
  );
  if (!row || (viewer.role !== "admin" && row.author !== viewer.email)) {
    problem("assessment_invalid", "Choose an assessment you can change.", 404);
  }
  return row;
}

function scoreChanged() {
  problem(
    "assessment_changed",
    "This assessment changed. Review the latest saved score before submitting again.",
    409,
  );
}

function requireStage(body, row, destination) {
  if (!stages.includes(body.expectedStage)) {
    problem("assessment_reload", "Reload the website before changing a saved score.", 409);
  }
  if (body.expectedStage !== row.stage && destination !== row.stage) {
    problem(
      "assessment_stage_changed",
      `This score is now at ${row.stage}. Open that stage to review it before making changes.`,
      409,
      { stage: row.stage },
    );
  }
}

async function rejectChangedScore(db, body, viewer) {
  requireStage(body, await ownScore(db, body, viewer));
  scoreChanged();
}

function requireSnapshot(body, row) {
  const saved = { ...row, scores: JSON.parse(row.scores) };
  if (body.expected !== scoreSnapshot(saved)) scoreChanged();
}

const matches = (row, observed, scores, notes) =>
  row?.observed === observed && row.scores === scores && row.notes === notes;

// POST /api/assessments
export async function addScore({ db, body, viewer }) {
  const plant = await plantForScoring(db, idOf(body.plantId));
  if (!plant) problem("plant_invalid", "Choose a plant.");
  if (!stages.includes(body.stage)) problem("stage_invalid", "Choose a growth stage.");
  const notes = checkScore(body, plant);
  const scoreId = newId();
  const scores = JSON.stringify(body.scores);
  const inserted = await first(
    db,
    `INSERT INTO assessments (id, plant_id, stage, observed, scores, notes, author, recorded, score_scale)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 100)
     ON CONFLICT(plant_id, stage) DO NOTHING RETURNING id`,
    scoreId,
    plant.id,
    body.stage,
    body.observed,
    scores,
    notes,
    viewer.email,
    new Date().toISOString(),
  );
  if (inserted) return { assessment: await scoreRow(db, viewer, scoreId) };

  // A retry after a lost response can confirm the same author's submitted values.
  const existing = await first(
    db,
    "SELECT id, author, observed, scores, notes FROM assessments WHERE plant_id = ? AND stage = ?",
    plant.id,
    body.stage,
  );
  if (existing?.author === viewer.email && matches(existing, body.observed, scores, notes)) {
    return { assessment: await scoreRow(db, viewer, existing.id), replayed: true };
  }
  problem("assessment_exists", "This plant already has an assessment for that growth stage.", 409);
}

// POST /api/assessments/update
export async function updateScore({ db, body, viewer }) {
  const row = await ownScore(db, body, viewer);
  requireStage(body, row);
  const plant = await plantForScoring(db, row.plant_id);
  const notes = checkScore(body, plant, row.observed);
  const scores = JSON.stringify(body.scores);
  if (matches(row, body.observed, scores, notes)) {
    return { assessment: await scoreRow(db, viewer, row.id), replayed: true };
  }
  requireSnapshot(body, row);
  const updated = await first(
    db,
    `UPDATE assessments SET observed = ?, scores = ?, notes = ?
     WHERE id = ? AND stage = ? AND observed = ? AND scores = ? AND notes = ? RETURNING id`,
    body.observed,
    scores,
    notes,
    row.id,
    row.stage,
    row.observed,
    row.scores,
    row.notes,
  );
  if (!updated) await rejectChangedScore(db, body, viewer);
  return { assessment: await scoreRow(db, viewer, row.id) };
}

// POST /api/assessments/move: the same score, date, notes and author under another growth
// stage, for a score entered in the wrong round. A score already at that stage stays as it is.
export async function moveScore({ db, body, viewer }) {
  const row = await ownScore(db, body, viewer);
  if (!stages.includes(body.stage)) problem("stage_invalid", "Choose a growth stage.");
  requireStage(body, row, body.stage);
  requireSnapshot(body, row);
  // A retry after a lost response finds the score already moved.
  if (row.stage === body.stage) {
    return { assessment: await scoreRow(db, viewer, row.id), replayed: true };
  }
  const moved = await first(
    db,
    `UPDATE assessments SET stage = ?
     WHERE id = ? AND stage = ? AND observed = ? AND scores = ? AND notes = ?
       AND NOT EXISTS (SELECT 1 FROM assessments WHERE plant_id = ? AND stage = ?)
     RETURNING id`,
    body.stage,
    row.id,
    row.stage,
    row.observed,
    row.scores,
    row.notes,
    row.plant_id,
    body.stage,
  );
  if (!moved) {
    const latest = await ownScore(db, body, viewer);
    requireStage(body, latest, body.stage);
    requireSnapshot(body, latest);
    if (latest.stage === body.stage) {
      return { assessment: await scoreRow(db, viewer, row.id), replayed: true };
    }
    const taken = await first(
      db,
      "SELECT id FROM assessments WHERE plant_id = ? AND stage = ?",
      row.plant_id,
      body.stage,
    );
    if (taken) {
      problem(
        "stage_taken",
        "This plant already has a score at that stage. Correct or remove that score first.",
        409,
      );
    }
    scoreChanged();
  }
  return { assessment: await scoreRow(db, viewer, row.id) };
}

// POST /api/assessments/delete
export async function deleteScore({ db, body, viewer }) {
  const row = await ownScore(db, body, viewer);
  requireStage(body, row);
  requireSnapshot(body, row);
  const deleted = await first(
    db,
    "DELETE FROM assessments WHERE id = ? AND stage = ? AND observed = ? AND scores = ? AND notes = ? RETURNING id",
    row.id,
    row.stage,
    row.observed,
    row.scores,
    row.notes,
  );
  if (!deleted) await rejectChangedScore(db, body, viewer);
  return { deleted: row.id };
}
