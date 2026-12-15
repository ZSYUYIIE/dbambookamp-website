// Plants in an experiment, each with an ID (its "label") that staff read off the field tag.
import { checkScoresShown, first, query, write } from "./db.js";
import { clean, idOf, newId, problem } from "./http.js";
import { maxPlants } from "./model.js";

// Plant IDs typed for a new experiment or a batch: 1 to maxPlants, unique ignoring case.
export function plantLabels(labels) {
  if (!Array.isArray(labels) || !labels.length || labels.length > maxPlants) {
    problem("plant_count", `Enter 1–${maxPlants} plant IDs.`, 400, { max: maxPlants });
  }
  const cleaned = labels.map((label) => clean(label, "Plant ID", 40, true, "plantId"));
  if (new Set(cleaned.map((label) => label.toLowerCase())).size !== cleaned.length) {
    problem("plant_unique", "Plant IDs must be unique within an experiment.");
  }
  return cleaned;
}

async function existingLabels(db, experimentId) {
  const existing = await query(
    db,
    "SELECT label FROM plants WHERE experiment_id = ?",
    experimentId,
  );
  if (!existing.length) problem("experiment_invalid", "Choose a registered experiment.");
  return existing.map((row) => row.label.toLowerCase());
}

// POST /api/plants with a list of labels: several plants at once.
async function addSeveral(db, body) {
  const experimentId = clean(body.experimentId, "Experiment", 100, true, "experiment");
  const labels = plantLabels(body.labels);
  const existing = await existingLabels(db, experimentId);
  const taken = new Set(existing);
  const repeated = labels.find((label) => taken.has(label.toLowerCase()));
  if (repeated) {
    problem("plant_exists_named", repeated + " is already registered in the experiment.", 409, {
      label: repeated,
    });
  }
  if (existing.length + labels.length > maxPlants) {
    problem("plant_total", `An experiment can have up to ${maxPlants} plants.`, 409, {
      max: maxPlants,
      room: maxPlants - existing.length,
    });
  }
  const rows = labels.map((label) => ({ id: newId(), experiment_id: experimentId, label }));
  // The insert checks the limit again, in case someone else added plants a moment ago. A clash
  // on a plant ID is refused by the database.
  const added = await query(
    db,
    `INSERT INTO plants
     SELECT json_extract(value, '$.id'), ?, json_extract(value, '$.label') FROM json_each(?)
     WHERE (SELECT COUNT(*) FROM plants WHERE experiment_id = ?) + ? <= ?
     RETURNING id`,
    experimentId,
    JSON.stringify(rows),
    experimentId,
    rows.length,
    maxPlants,
  );
  if (added.length !== rows.length) {
    const { count } = await first(
      db,
      "SELECT COUNT(*) AS count FROM plants WHERE experiment_id = ?",
      experimentId,
    );
    problem("plant_total", `An experiment can have up to ${maxPlants} plants.`, 409, {
      max: maxPlants,
      room: maxPlants - count,
    });
  }
  return rows;
}

// POST /api/plants with one label.
async function addOne(db, body) {
  const experimentId = clean(body.experimentId, "Experiment", 100, true, "experiment");
  const label = clean(body.label, "Plant ID", 40, true, "plantId");
  const taken = await existingLabels(db, experimentId);
  if (taken.includes(label.toLowerCase())) {
    problem("plant_exists", "This plant ID is already registered in the experiment.", 409);
  }
  // The insert checks the limit and duplicates again, in case two people add at once.
  const plant = await first(
    db,
    `INSERT INTO plants (id, experiment_id, label)
     SELECT ?, ?, ?
     WHERE (SELECT count(*) FROM plants WHERE experiment_id = ?) < ?
       AND NOT EXISTS (SELECT 1 FROM plants WHERE experiment_id = ? AND label = ? COLLATE NOCASE)
     RETURNING id, experiment_id, label`,
    newId(),
    experimentId,
    label,
    experimentId,
    maxPlants,
    experimentId,
    label,
  );
  if (!plant) {
    problem(
      "plant_limit",
      `Plant ID already exists or the experiment has reached ${maxPlants} plants.`,
      409,
      { max: maxPlants },
    );
  }
  return plant;
}

export const addPlants = ({ db, body }) =>
  Array.isArray(body.labels) ? addSeveral(db, body) : addOne(db, body);

// POST /api/plants/update: anyone who scores can correct a plant ID.
export async function renamePlant({ db, body }) {
  const plant = await first(db, "SELECT id, experiment_id FROM plants WHERE id = ?", idOf(body.id));
  if (!plant) problem("plant_invalid", "Choose a plant.");
  const label = clean(body.label, "Plant ID", 40, true, "plantId");
  const clash = await first(
    db,
    "SELECT id FROM plants WHERE experiment_id = ? AND label = ? COLLATE NOCASE AND id != ?",
    plant.experiment_id,
    label,
    plant.id,
  );
  if (clash) {
    problem("plant_exists_named", label + " is already registered in the experiment.", 409, {
      label,
    });
  }
  await write(db, "UPDATE plants SET label = ? WHERE id = ?", label, plant.id).run();
  return { plant: { id: plant.id, experiment_id: plant.experiment_id, label } };
}

// POST /api/plants/delete: removes the plant's scores too.
export async function deletePlant({ db, body }) {
  const plant = await first(db, "SELECT id FROM plants WHERE id = ?", idOf(body.id));
  if (!plant) problem("plant_invalid", "Choose a plant.");
  await checkScoresShown(db, body, "p.id = ?", plant.id);
  await db.batch([
    write(db, "DELETE FROM assessments WHERE plant_id = ?", plant.id),
    write(db, "DELETE FROM plants WHERE id = ?", plant.id),
  ]);
}
