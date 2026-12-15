import { assets } from './assets.js';
import { finishSignIn, readSession, sessionCookie, signOutCookie, startSignIn } from './session.js';
import { guideKeys, criteria, experimentDateError, maxMeasureName, stages, validDate } from './model.js';

const json = (data, status = 200) => Response.json(data, {
  status,
  headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
});
// The code lets the browser show the message in the user's language.
const problem = (code, message, status = 400, details = {}) => { throw Object.assign(new Error(message), { status, code, details }); };
// Values reach the database only as text, numbers or null. Anything else in a request
// (an object or list where an ID belongs) is a bad request, not a server error.
const plain = bindings => {
  if (bindings.some(value => value !== null && !['string', 'number', 'boolean'].includes(typeof value))) problem('bad_request', 'Invalid request.');
  return bindings;
};
const query = async (db, sql, ...bindings) => (await db.prepare(sql).bind(...plain(bindings)).all()).results;
const first = (db, sql, ...bindings) => db.prepare(sql).bind(...plain(bindings)).first();
const write = (db, sql, ...bindings) => db.prepare(sql).bind(...plain(bindings));
const idOf = value => (typeof value === 'string' ? value : '');
const parse = (rows, fields) => rows.map(row => {
  for (const field of fields) row[field] = JSON.parse(row[field]);
  return row;
});
const clean = (input, name, max = 100, required = true, field) => {
  if (typeof input !== 'string' || input.trim().length > max || (required && !input.trim())) {
    problem(required ? 'text_length' : 'text_length_optional', name + (required ? ' is required and must have ' : ' must have ') + max + ' characters or fewer.', 400, { field, max });
  }
  return input.trim();
};
const id = () => crypto.randomUUID();

// Cloudflare's free rate limiter (wrangler.jsonc "ratelimits"). It is missing in the local
// preview and tests, and if it ever fails the request goes ahead: a broken limiter must
// not lock the farm out of its own records.
async function allowed(limiter, key) {
  if (!limiter) return true;
  try {
    return (await limiter.limit({ key })).success;
  } catch (error) {
    console.warn('Rate limiter unavailable', error);
    return true;
  }
}

// ADMIN_EMAILS (a Worker secret, comma separated) are always administrators, so the
// farm owner cannot be locked out and nobody else can claim an empty workspace.
const fixedAdmins = env => (env.ADMIN_EMAILS || '').split(/[\s,;]+/).map(email => email.trim().toLowerCase()).filter(Boolean);

async function membership(request, env) {
  const db = env.DB;
  // Only the local preview passes a function; Worker variables can never be one.
  const local = typeof env.localIdentity === 'function';
  const session = local ? { email: env.localIdentity(request) } : await readSession(request, env);
  const email = session?.email;
  if (!email) problem('sign_in', 'Sign in to open DBamboo Kamp Experiment.', 401);
  // Checked before the database is touched, so a script cannot use up the day's reads.
  if (!await allowed(env.PERSON_LIMIT, email)) problem('rate_limited', 'Too many requests. Wait a minute and try again.', 429);
  const existing = await first(db, 'SELECT role FROM members WHERE email = ?', email);
  // ADMIN_EMAILS alone decides who is an administrator. Taking an email out of the
  // secret makes that person staff on their next request.
  const fixed = fixedAdmins(env).includes(email);
  const role = fixed ? 'admin' : 'staff';
  if (!existing && !fixed) problem('not_registered', 'Ask your workspace administrator to register your email.', 403);
  if (existing?.role !== role) {
    await write(db, 'INSERT INTO members (email, role) VALUES (?, ?) ON CONFLICT(email) DO UPDATE SET role = excluded.role', email, role).run();
  }
  return { viewer: { email, role, signOut: !local }, renew: Boolean(session.renew) };
}

// Every successful change bumps this number. Screens keep the records they have
// loaded while it is unchanged, and the counts below are reused until it moves.
const readVersion = async db => Number((await first(db, "SELECT value FROM settings WHERE key = 'version'"))?.value || 0);
const bumpVersion = async db => Number((await first(db,
  "INSERT INTO settings (key, value) VALUES ('version', '1') ON CONFLICT(key) DO UPDATE SET value = CAST(value AS INTEGER) + 1 RETURNING value")).value);

// Scored plants per experiment and stage (everyone's for administrators, their own for
// staff), and plants per experiment. One copy per version is kept for as long as this
// Worker instance lives, so unchanged data is not counted again.
let tallies = { version: -1, plantCounts: null, scored: new Map() };
async function tally(db, version, viewer) {
  if (tallies.version !== version) tallies = { version, plantCounts: null, scored: new Map() };
  const key = viewer.role === 'admin' ? '' : viewer.email;
  if (!tallies.plantCounts) {
    const planted = await query(db, 'SELECT experiment_id, COUNT(*) AS plants FROM plants GROUP BY experiment_id');
    tallies.plantCounts = Object.fromEntries(planted.map(row => [row.experiment_id, row.plants]));
  }
  if (!tallies.scored.has(key)) {
    tallies.scored.set(key, await query(db, 'SELECT p.experiment_id, a.stage, COUNT(*) AS done FROM assessments a JOIN plants p ON p.id = a.plant_id' +
      (key ? ' WHERE a.author = ?' : '') + ' GROUP BY p.experiment_id, a.stage', ...(key ? [key] : [])));
  }
  return { plantCounts: tallies.plantCounts, scored: tallies.scored.get(key) };
}

// The workspace without plants and scores. Screens load those per experiment from /api/records.
async function state(db, viewer, env) {
  const admin = viewer.role === 'admin';
  const version = await readVersion(db);
  const [types, rules, experiments, members, backup, counts] = await Promise.all([
    query(db, 'SELECT * FROM plant_types ORDER BY name'),
    query(db, 'SELECT * FROM rules ORDER BY version DESC'),
    query(db, 'SELECT * FROM experiments ORDER BY start DESC, name'),
    admin ? query(db, 'SELECT * FROM members ORDER BY email') : [],
    admin ? first(db, "SELECT value FROM settings WHERE key = 'last_backup'") : null,
    tally(db, version, viewer),
  ]);
  const fixed = fixedAdmins(env);
  for (const member of members) {
    member.fixed = fixed.includes(member.email.toLowerCase());
    member.role = member.fixed ? 'admin' : 'staff';
  }
  // Administrators see everyone's progress; staff see their own, as before.
  const progress = {};
  for (const row of counts.scored) (progress[row.experiment_id] ??= {})[row.stage] = row.done;
  return { version, viewer, types, rules: parse(rules, ['weights', 'rubrics', 'labels']), experiments, members,
    backup: backup ? JSON.parse(backup.value) : null, progress, plantCounts: counts.plantCounts,
    hasScores: counts.scored.length > 0 };
}

const scoreColumns = viewer => viewer.role === 'admin' ? 'a.*, p.experiment_id' :
  'a.id, a.plant_id, a.stage, a.observed, a.scores, a.notes, a.recorded, p.experiment_id';

// Plants and scores for some experiments, optionally one growth stage. ?all=1 returns
// everything, for an administrator's download.
async function records(db, viewer, url) {
  const admin = viewer.role === 'admin';
  const version = await readVersion(db);
  const all = url.searchParams.get('all') === '1';
  if (all && !admin) problem('admin_only', 'Administrator access is required.', 403);
  const ids = [...new Set(url.searchParams.getAll('experiment'))];
  if (!all && (!ids.length || ids.length > 50)) problem('bad_request', 'Choose between 1 and 50 experiments.');
  const stage = url.searchParams.get('stage');
  if (stage && !stages.includes(stage)) problem('stage_invalid', 'Choose a growth stage.');
  const within = all ? '1 = 1' : 'p.experiment_id IN (' + ids.map(() => '?').join(', ') + ')';
  const scoreFilter = within + (stage ? ' AND a.stage = ?' : '') + (admin ? '' : ' AND a.author = ?');
  const [plants, assessments] = await Promise.all([
    query(db, 'SELECT p.* FROM plants p WHERE ' + within + ' ORDER BY p.label', ...(all ? [] : ids)),
    query(db, 'SELECT ' + scoreColumns(viewer) + ' FROM assessments a JOIN plants p ON p.id = a.plant_id WHERE ' + scoreFilter,
      ...(all ? [] : ids), ...(stage ? [stage] : []), ...(admin ? [] : [viewer.email])),
  ]);
  return { version, plants, assessments: parse(assessments, ['scores']) };
}

const scoreRow = async (db, viewer, scoreId) => parse([await first(db,
  'SELECT ' + scoreColumns(viewer) + ' FROM assessments a JOIN plants p ON p.id = a.plant_id WHERE a.id = ?', scoreId)], ['scores'])[0];

async function saveRule(db, body) {
  const weights = body.weights;
  if (!Array.isArray(weights) || weights.length !== criteria.length ||
      weights.some(value => !Number.isFinite(value) || value < 0 || value > 100 || Math.abs(value * 100 - Math.round(value * 100)) > 1e-7) ||
      weights.reduce((sum, value) => sum + Math.round(value * 100), 0) !== 10000) {
    problem('weights_total', 'Weights must total 100%, with up to two decimal places each.');
  }
  if (!Array.isArray(body.rubrics) || body.rubrics.length !== criteria.length) problem('rubric_count', 'Add a rubric for each criterion.');
  const rubrics = body.rubrics.map((guide, index) => {
    if (!guide || typeof guide !== 'object' || Array.isArray(guide) ||
        Object.keys(guide).length !== guideKeys.length) {
      problem('guide_incomplete', 'Each guide needs a method and descriptions for 0, 50 and 100.');
    }
    return Object.fromEntries(guideKeys.map(key => [
      key, clean(guide[key], 'Measure ' + (index + 1) + ' ' + key, 400, true, 'guide'),
    ]));
  });
  const labels = body.labels;
  if (!Array.isArray(labels) || labels.length !== criteria.length ||
      labels.some(label => typeof label !== 'string' || label.trim().length > maxMeasureName)) {
    problem('measure_names', 'Keep what staff check to ' + maxMeasureName + ' characters or fewer for each measure.', 400, { max: maxMeasureName });
  }
  if (!Number.isFinite(body.tolerance) || body.tolerance < 0 || body.tolerance > 100) problem('tolerance_range', 'Tolerance must be between 0 and 100 points.');
  if (body.typeId !== undefined && typeof body.typeId !== 'string') problem('type_invalid', 'Choose a valid plant type.');
  const typeId = body.typeId || id();
  const values = [JSON.stringify(weights), JSON.stringify(rubrics), body.tolerance, JSON.stringify(labels.map(label => label.trim()))];
  const ruleId = id();
  const insert = write(db, `INSERT INTO rules (id, type_id, version, weights, rubrics, tolerance, labels)
    SELECT ?, ?, COALESCE(MAX(version), 0) + 1, ?, ?, ?, ? FROM rules WHERE type_id = ?`, ruleId, typeId, ...values, typeId);
  if (!body.typeId) {
    const name = clean(body.name, 'Plant type', 100, true, 'plantType');
    await db.batch([write(db, 'INSERT INTO plant_types VALUES (?, ?)', typeId, name), insert]);
    return { typeId, ruleId, updated: false };
  }
  if (!await first(db, 'SELECT id FROM plant_types WHERE id = ?', typeId)) problem('type_invalid', 'Choose a valid plant type.');
  const statements = [];
  if (body.name !== undefined) {
    statements.push(write(db, 'UPDATE plant_types SET name = ? WHERE id = ?', clean(body.name, 'Plant type', 100, true, 'plantType'), typeId));
  }
  // Experiments keep the scoring they started with, so only an unused version is edited in place.
  const latest = await first(db, `SELECT r.id, EXISTS (SELECT 1 FROM experiments e WHERE e.rule_id = r.id) AS used
    FROM rules r WHERE r.type_id = ? ORDER BY r.version DESC LIMIT 1`, typeId);
  const updated = latest && !latest.used;
  statements.push(updated ?
    write(db, 'UPDATE rules SET weights = ?, rubrics = ?, tolerance = ?, labels = ? WHERE id = ?', ...values, latest.id) : insert);
  await db.batch(statements);
  return { typeId, ruleId: updated ? latest.id : ruleId, updated };
}

const plantLabels = labels => {
  if (!Array.isArray(labels) || !labels.length || labels.length > 150) problem('plant_count', 'Enter 1–150 plant IDs.');
  const cleaned = labels.map(label => clean(label, 'Plant ID', 40, true, 'plantId'));
  if (new Set(cleaned.map(label => label.toLowerCase())).size !== cleaned.length) problem('plant_unique', 'Plant IDs must be unique within an experiment.');
  return cleaned;
};

async function saveExperiment(db, body) {
  const name = clean(body.name, 'Experiment name', 100, true, 'experimentName');
  const treatment = clean(body.treatment, 'Treatment', 100, true, 'treatment');
  const site = clean(body.site ?? '', 'Site', 100, false, 'site');
  const dateError = experimentDateError(body.start, body.end);
  if (dateError) problem(validDate(body.start) && validDate(body.end) ? 'dates_order' : 'dates_invalid', dateError);
  const labels = plantLabels(body.labels);
  if (!await first(db, 'SELECT id FROM rules WHERE id = ?', idOf(body.ruleId))) problem('rule_invalid', 'Choose a scoring rule.');
  const experimentId = id();
  const plantData = JSON.stringify(labels.map(label => ({ id: id(), label })));
  await db.batch([
    write(db, 'INSERT INTO experiments VALUES (?, ?, ?, ?, ?, ?, ?)', experimentId, body.ruleId, name, treatment, site, body.start, body.end),
    write(db, "INSERT INTO plants SELECT json_extract(value, '$.id'), ?, json_extract(value, '$.label') FROM json_each(?)",
      experimentId, plantData),
  ]);
  return { id: experimentId };
}

async function updateExperiment(db, body) {
  const experiment = await first(db, 'SELECT id, start FROM experiments WHERE id = ?', typeof body.id === 'string' ? body.id : '');
  if (!experiment) problem('experiment_invalid', 'Choose a registered experiment.');
  const name = clean(body.name, 'Experiment name', 100, true, 'experimentName');
  const treatment = clean(body.treatment, 'Treatment', 100, true, 'treatment');
  const site = clean(body.site ?? '', 'Site', 100, false, 'site');
  const dateError = experimentDateError(experiment.start, body.end);
  if (dateError) problem(validDate(body.end) ? 'dates_order' : 'dates_invalid', dateError);
  const latest = await first(db, `SELECT MAX(a.observed) AS observed FROM assessments a
    JOIN plants p ON p.id = a.plant_id WHERE p.experiment_id = ?`, experiment.id);
  if (latest?.observed && body.end < latest.observed) {
    problem('end_before_assessment', 'The end date cannot be before the latest assessment on ' + latest.observed + '.', 400, { date: latest.observed });
  }
  await write(db, 'UPDATE experiments SET name = ?, treatment = ?, site = ?, "end" = ? WHERE id = ?',
    name, treatment, site, body.end, experiment.id).run();
}

async function addPlants(db, body) {
  const experimentId = clean(body.experimentId, 'Experiment', 100, true, 'experiment');
  const labels = plantLabels(body.labels);
  const existing = await query(db, 'SELECT label FROM plants WHERE experiment_id = ?', experimentId);
  if (!existing.length) problem('experiment_invalid', 'Choose a registered experiment.');
  const taken = new Set(existing.map(row => row.label.toLowerCase()));
  const repeated = labels.find(label => taken.has(label.toLowerCase()));
  if (repeated) problem('plant_exists_named', repeated + ' is already registered in the experiment.', 409, { label: repeated });
  if (existing.length + labels.length > 150) problem('plant_total', 'An experiment can have up to 150 plants.', 409, { room: 150 - existing.length });
  const rows = labels.map(label => ({ id: id(), experiment_id: experimentId, label }));
  await write(db, "INSERT INTO plants SELECT json_extract(value, '$.id'), ?, json_extract(value, '$.label') FROM json_each(?)",
    experimentId, JSON.stringify(rows)).run();
  return rows;
}

async function addPlant(db, body) {
  const experimentId = clean(body.experimentId, 'Experiment', 100, true, 'experiment');
  const label = clean(body.label, 'Plant ID', 40, true, 'plantId');
  const existing = await query(db, 'SELECT label FROM plants WHERE experiment_id = ?', experimentId);
  if (!existing.length) problem('experiment_invalid', 'Choose a registered experiment.');
  if (existing.some(row => row.label.toLowerCase() === label.toLowerCase())) {
    problem('plant_exists', 'This plant ID is already registered in the experiment.', 409);
  }
  // Keep the capacity and concurrent duplicate checks in the insert.
  const plant = await first(db, `INSERT INTO plants (id, experiment_id, label)
    SELECT ?, ?, ? WHERE (SELECT count(*) FROM plants WHERE experiment_id = ?) < 150
    AND NOT EXISTS (SELECT 1 FROM plants WHERE experiment_id = ? AND label = ? COLLATE NOCASE)
    RETURNING id, experiment_id, label`, id(), experimentId, label, experimentId, experimentId, label);
  if (!plant) problem('plant_limit', 'Plant ID already exists or the experiment has reached 150 plants.', 409);
  return plant;
}

// Deletions keep research records consistent: a crop goes only when nothing uses it,
// and removing an experiment or plant removes the scores that belong to it.
async function deleteCrop(db, body) {
  const typeId = typeof body.typeId === 'string' ? body.typeId : '';
  if (!await first(db, 'SELECT id FROM plant_types WHERE id = ?', typeId)) problem('type_invalid', 'Choose a valid plant type.');
  if (await first(db, 'SELECT e.id FROM experiments e JOIN rules r ON r.id = e.rule_id WHERE r.type_id = ? LIMIT 1', typeId)) {
    problem('crop_in_use', 'Delete this crop\'s experiments first.', 409);
  }
  await db.batch([write(db, 'DELETE FROM rules WHERE type_id = ?', typeId), write(db, 'DELETE FROM plant_types WHERE id = ?', typeId)]);
}

async function deleteExperiment(db, body) {
  const experimentId = typeof body.id === 'string' ? body.id : '';
  if (!await first(db, 'SELECT id FROM experiments WHERE id = ?', experimentId)) problem('experiment_invalid', 'Choose a registered experiment.');
  await db.batch([
    write(db, 'DELETE FROM assessments WHERE plant_id IN (SELECT id FROM plants WHERE experiment_id = ?)', experimentId),
    write(db, 'DELETE FROM plants WHERE experiment_id = ?', experimentId),
    write(db, 'DELETE FROM experiments WHERE id = ?', experimentId),
  ]);
}

async function updatePlant(db, body) {
  const plant = await first(db, 'SELECT id, experiment_id FROM plants WHERE id = ?', typeof body.id === 'string' ? body.id : '');
  if (!plant) problem('plant_invalid', 'Choose a plant.');
  const label = clean(body.label, 'Plant ID', 40, true, 'plantId');
  if (await first(db, 'SELECT id FROM plants WHERE experiment_id = ? AND label = ? COLLATE NOCASE AND id != ?', plant.experiment_id, label, plant.id)) {
    problem('plant_exists_named', label + ' is already registered in the experiment.', 409, { label });
  }
  await write(db, 'UPDATE plants SET label = ? WHERE id = ?', label, plant.id).run();
  return { id: plant.id, experiment_id: plant.experiment_id, label };
}

async function deletePlant(db, body) {
  const plant = await first(db, 'SELECT id FROM plants WHERE id = ?', typeof body.id === 'string' ? body.id : '');
  if (!plant) problem('plant_invalid', 'Choose a plant.');
  await db.batch([write(db, 'DELETE FROM assessments WHERE plant_id = ?', plant.id), write(db, 'DELETE FROM plants WHERE id = ?', plant.id)]);
}

// Staff may correct or remove only the scores they entered.
async function ownAssessment(db, body, viewer) {
  const row = await first(db, 'SELECT id, author, plant_id FROM assessments WHERE id = ?', typeof body.id === 'string' ? body.id : '');
  if (!row || (viewer.role !== 'admin' && row.author !== viewer.email)) problem('assessment_invalid', 'Choose an assessment you can change.', 404);
  return row;
}

async function deleteMember(db, body, viewer, env) {
  const email = clean(body.email, 'Email', 254, true, 'email').toLowerCase();
  if (email === viewer.email) problem('member_self', 'You cannot remove your own access.');
  if (fixedAdmins(env).includes(email)) problem('member_fixed', 'This administrator is set in the hosting settings and cannot be removed here.');
  await write(db, 'DELETE FROM members WHERE email = ?', email).run();
}

function checkScores(scores, weights) {
  if (!Array.isArray(scores) || scores.length !== criteria.length ||
      scores.some(score => score !== null && (!Number.isInteger(score) || score < 0 || score > 100))) {
    problem('score_range', 'Enter a whole number from 0 to 100 or select N/A for each criterion.');
  }
  if (!JSON.parse(weights).some((weight, index) => weight > 0 && scores[index] !== null)) {
    problem('score_required', 'Enter a score for at least one criterion with a positive weight.');
  }
}

async function updateAssessment(db, body, viewer) {
  const row = await ownAssessment(db, body, viewer);
  const plant = await first(db, 'SELECT e.start, e.end, r.weights FROM plants p JOIN experiments e ON e.id = p.experiment_id JOIN rules r ON r.id = e.rule_id WHERE p.id = ?', row.plant_id);
  if (!validDate(body.observed) || body.observed < plant.start || body.observed > plant.end) problem('date_window', 'The assessment date must fall within the experiment window.');
  if (body.scoreScale !== 100) problem('scale_reload', 'Reload DBamboo Kamp Experiment before scoring on the new 100-point scale.');
  checkScores(body.scores, plant.weights);
  const notes = clean(body.notes ?? '', 'Observations', 1500, false, 'notes');
  await write(db, 'UPDATE assessments SET observed = ?, scores = ?, notes = ? WHERE id = ?',
    body.observed, JSON.stringify(body.scores), notes, row.id).run();
  return row.id;
}

async function saveAssessment(db, body, viewer) {
  const plant = await first(db, 'SELECT p.id, e.start, e.end, r.weights FROM plants p JOIN experiments e ON e.id = p.experiment_id JOIN rules r ON r.id = e.rule_id WHERE p.id = ?', idOf(body.plantId));
  if (!plant) problem('plant_invalid', 'Choose a plant.');
  if (!stages.includes(body.stage)) problem('stage_invalid', 'Choose a growth stage.');
  if (!validDate(body.observed) || body.observed < plant.start || body.observed > plant.end) problem('date_window', 'The assessment date must fall within the experiment window.');
  // A cached ten-point form could otherwise silently submit valid but incorrect scores.
  if (body.scoreScale !== 100) problem('scale_reload', 'Reload DBamboo Kamp Experiment before scoring on the new 100-point scale.');
  checkScores(body.scores, plant.weights);
  const notes = clean(body.notes ?? '', 'Observations', 1500, false, 'notes');
  const scoreId = id();
  await write(db, 'INSERT INTO assessments (id, plant_id, stage, observed, scores, notes, author, recorded, score_scale) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 100)',
    scoreId, plant.id, body.stage, body.observed, JSON.stringify(body.scores), notes, viewer.email, new Date().toISOString()).run();
  return scoreId;
}

async function api(request, env, path) {
  const { viewer, renew } = await membership(request, env);
  const response = await handle(request, env, path, viewer);
  // Sessions last 30 days and are renewed while the app is in use.
  if (renew) response.headers.append('Set-Cookie', await sessionCookie(viewer.email, env));
  return response;
}

async function handle(request, env, path, viewer) {
  const db = env.DB;
  if (request.method === 'GET' && path === '/api/state') return json(await state(db, viewer, env));
  if (request.method === 'GET' && path === '/api/records') return json(await records(db, viewer, new URL(request.url)));
  if (request.method !== 'POST') problem('not_found', 'Page unavailable.', 404);
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) problem('origin', 'This request must come from DBamboo Kamp Experiment.', 403);
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) problem('bad_request', 'Expected JSON.');
  let body;
  try { body = await request.json(); } catch { problem('bad_request', 'Invalid request.'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) problem('bad_request', 'Invalid request.');
  // Score changes return the changed record so the screen updates without reloading everything.
  let result = { saved: true };
  if (path === '/api/assessments') {
    result = { assessment: await scoreRow(db, viewer, await saveAssessment(db, body, viewer)) };
  } else if (path === '/api/assessments/update') {
    result = { assessment: await scoreRow(db, viewer, await updateAssessment(db, body, viewer)) };
  } else if (path === '/api/assessments/delete') {
    const row = await ownAssessment(db, body, viewer);
    await write(db, 'DELETE FROM assessments WHERE id = ?', row.id).run();
    result = { deleted: row.id };
  } else if (path === '/api/plants/update') {
    // Anyone who scores can correct a plant ID; adding and removing plants stays with administrators.
    result = { plant: await updatePlant(db, body) };
  } else {
    if (viewer.role !== 'admin') problem('admin_only', 'Administrator access is required.', 403);
    if (path === '/api/plants') result = Array.isArray(body.labels) ? await addPlants(db, body) : await addPlant(db, body);
    else if (path === '/api/rules') result = await saveRule(db, body);
    else if (path === '/api/experiments') result = await saveExperiment(db, body);
    else if (path === '/api/experiments/update') await updateExperiment(db, body);
    else if (path === '/api/experiments/delete') await deleteExperiment(db, body);
    else if (path === '/api/rules/delete') await deleteCrop(db, body);
    else if (path === '/api/plants/delete') await deletePlant(db, body);
    else if (path === '/api/members/delete') await deleteMember(db, body, viewer, env);
    else if (path === '/api/backups') {
      const value = JSON.stringify({ at: new Date().toISOString(), by: viewer.email });
      await write(db, "INSERT INTO settings (key, value) VALUES ('last_backup', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", value).run();
    } else if (path === '/api/members') {
      const email = clean(body.email, 'Email', 254, true, 'email').toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problem('email_invalid', 'Enter a valid email address.');
      await write(db, "INSERT INTO members VALUES (?, 'staff') ON CONFLICT(email) DO NOTHING", email).run();
    } else problem('not_found', 'Page unavailable.', 404);
  }
  return json({ ...result, version: await bumpVersion(db) }, 201);
}

const localHost = hostname => ['localhost', '127.0.0.1', '[::1]'].includes(hostname) || hostname.endsWith('.localhost');

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Sign-in cookies only travel over HTTPS, so on plain http nobody could sign in.
    // The local preview runs on http://localhost and is left alone.
    if (url.protocol === 'http:' && !localHost(url.hostname)) {
      url.protocol = 'https:';
      return new Response(null, { status: 308, headers: { Location: url.href, 'Cache-Control': 'no-store' } });
    }
    const response = await route(request, env, url.pathname);
    const headers = new Headers(response.headers);
    // No other site may show the app inside its own page, where clicks could be misdirected.
    headers.set('X-Frame-Options', 'DENY');
    headers.set('X-Content-Type-Options', 'nosniff');
    // Browsers that have visited once go straight to HTTPS for a year, even for a typed http:// address.
    if (url.protocol === 'https:') headers.set('Strict-Transport-Security', 'max-age=31536000');
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  },
};

async function route(request, env, pathname) {
  try {
    if (pathname.startsWith('/api/')) return await api(request, env, pathname);
    if ((pathname === '/auth/google' || pathname === '/auth/callback') && request.method === 'GET' &&
        !await allowed(env.SIGNIN_LIMIT, request.headers.get('CF-Connecting-IP') || 'unknown')) {
      return new Response('Too many sign-in attempts from this network. Wait a minute and try again.\n' +
        'Terlalu banyak percobaan masuk dari jaringan ini. Tunggu satu menit lalu coba lagi.\n', {
        status: 429, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '60', 'Cache-Control': 'no-store' },
      });
    }
    if (pathname === '/auth/google' && request.method === 'GET') return await startSignIn(request, env);
    if (pathname === '/auth/callback' && request.method === 'GET') return await finishSignIn(request, env);
    if (pathname === '/auth/signout' && request.method === 'POST') {
      // Another site must not be able to sign people out with a hidden form.
      const origin = request.headers.get('Origin');
      if (origin && origin !== new URL(request.url).origin) return json({ error: 'This request must come from DBamboo Kamp Experiment.', code: 'origin' }, 403);
      return new Response(null, { status: 204, headers: { 'Set-Cookie': signOutCookie(), 'Cache-Control': 'no-store' } });
    }
    const asset = Object.hasOwn(assets, pathname) ? assets[pathname] : null;
    if (!asset) return new Response('Page unavailable', { status: 404 });
    return new Response(asset.body, {
      headers: {
        'Content-Type': asset.type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
      },
    });
  } catch (error) {
    const message = String(error.message);
    if (message.includes('UNIQUE constraint failed: assessments')) return json({ error: 'This plant already has an assessment for that growth stage.', code: 'assessment_exists' }, 409);
    if (message.includes('UNIQUE constraint failed: plants')) return json({ error: 'This plant ID is already registered in the experiment.', code: 'plant_exists' }, 409);
    if (message.includes('UNIQUE constraint failed: plant_types')) return json({ error: 'That plant type already exists. Add a rule version from its settings.', code: 'type_exists' }, 409);
    if (!error.status) console.error('DBamboo Kamp Experiment request failed', error);
    const response = json(error.status ? { error: message, code: error.code, ...error.details } : { error: 'The request could not be completed. Try again.', code: 'server' }, error.status || 500);
    if (error.status === 429) response.headers.set('Retry-After', '60');
    return response;
  }
}
