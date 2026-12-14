import { assets } from './assets.js';
import { finishSignIn, readSession, sessionCookie, signOutCookie, startSignIn } from './session.js';
import { guideKeys, criteria, experimentDateError, maxMeasureName, stages, validDate } from './model.js';

const json = (data, status = 200) => Response.json(data, {
  status,
  headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
});
// The code lets the browser show the message in the user's language.
const problem = (code, message, status = 400, details = {}) => { throw Object.assign(new Error(message), { status, code, details }); };
const query = async (db, sql, ...bindings) => (await db.prepare(sql).bind(...bindings).all()).results;
const first = (db, sql, ...bindings) => db.prepare(sql).bind(...bindings).first();
const write = (db, sql, ...bindings) => db.prepare(sql).bind(...bindings);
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
  const existing = await first(db, 'SELECT role FROM members WHERE email = ?', email);
  const fixed = fixedAdmins(env).includes(email);
  if (fixed && existing?.role !== 'admin') {
    await write(db, "INSERT INTO members (email, role) VALUES (?, 'admin') ON CONFLICT(email) DO UPDATE SET role = 'admin'", email).run();
  } else if (!existing) {
    problem('not_registered', 'Ask your workspace administrator to register your email.', 403);
  }
  return { viewer: { email, role: fixed ? 'admin' : existing.role, signOut: !local }, renew: Boolean(session.renew) };
}

async function state(db, viewer, env) {
  const admin = viewer.role === 'admin';
  const assessmentQuery = admin ? 'SELECT * FROM assessments' :
    'SELECT id, plant_id, stage, observed, scores, notes, recorded FROM assessments WHERE author = ?';
  const [types, rules, experiments, plants, assessments, members] = await Promise.all([
    query(db, 'SELECT * FROM plant_types ORDER BY name'),
    query(db, 'SELECT * FROM rules ORDER BY version DESC'),
    query(db, 'SELECT * FROM experiments ORDER BY start DESC, name'),
    query(db, 'SELECT * FROM plants ORDER BY label'),
    admin ? query(db, assessmentQuery) : query(db, assessmentQuery, viewer.email),
    admin ? query(db, 'SELECT * FROM members ORDER BY email') : [],
  ]);
  const fixed = fixedAdmins(env);
  for (const member of members) member.fixed = fixed.includes(member.email.toLowerCase());
  const backup = admin ? await first(db, "SELECT value FROM settings WHERE key = 'last_backup'") : null;
  return { viewer, types, rules: parse(rules, ['weights', 'rubrics', 'labels']), experiments, plants,
    assessments: parse(assessments, ['scores']), members, backup: backup ? JSON.parse(backup.value) : null };
}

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
  if (!await first(db, 'SELECT id FROM rules WHERE id = ?', body.ruleId || '')) problem('rule_invalid', 'Choose a scoring rule.');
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
}

async function saveAssessment(db, body, viewer) {
  const plant = await first(db, 'SELECT p.id, e.start, e.end, r.weights FROM plants p JOIN experiments e ON e.id = p.experiment_id JOIN rules r ON r.id = e.rule_id WHERE p.id = ?', body.plantId || '');
  if (!plant) problem('plant_invalid', 'Choose a plant.');
  if (!stages.includes(body.stage)) problem('stage_invalid', 'Choose a growth stage.');
  if (!validDate(body.observed) || body.observed < plant.start || body.observed > plant.end) problem('date_window', 'The assessment date must fall within the experiment window.');
  // A cached ten-point form could otherwise silently submit valid but incorrect scores.
  if (body.scoreScale !== 100) problem('scale_reload', 'Reload DBamboo Kamp Experiment before scoring on the new 100-point scale.');
  checkScores(body.scores, plant.weights);
  const notes = clean(body.notes ?? '', 'Observations', 1500, false, 'notes');
  await write(db, 'INSERT INTO assessments (id, plant_id, stage, observed, scores, notes, author, recorded, score_scale) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 100)',
    id(), plant.id, body.stage, body.observed, JSON.stringify(body.scores), notes, viewer.email, new Date().toISOString()).run();
}

async function api(request, env, path) {
  const { viewer, renew } = await membership(request, env);
  const response = await handle(request, env, path, viewer);
  // Sessions last 30 days and are renewed while the app is in use.
  if (renew) response.headers.append('Set-Cookie', await sessionCookie(viewer.email, env));
  return response;
}

async function handle(request, env, path, viewer) {
  if (path === '/api/state' && request.method === 'GET') return json(await state(env.DB, viewer, env));
  if (request.method !== 'POST') problem('not_found', 'Page unavailable.', 404);
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) problem('origin', 'This request must come from DBamboo Kamp Experiment.', 403);
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) problem('bad_request', 'Expected JSON.');
  let body;
  try { body = await request.json(); } catch { problem('bad_request', 'Invalid request.'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) problem('bad_request', 'Invalid request.');
  if (path === '/api/assessments') {
    await saveAssessment(env.DB, body, viewer);
  } else if (path === '/api/assessments/update') {
    await updateAssessment(env.DB, body, viewer);
  } else if (path === '/api/assessments/delete') {
    const row = await ownAssessment(env.DB, body, viewer);
    await write(env.DB, 'DELETE FROM assessments WHERE id = ?', row.id).run();
  } else {
    if (viewer.role !== 'admin') problem('admin_only', 'Administrator access is required.', 403);
    if (path === '/api/plants') return json(Array.isArray(body.labels) ? await addPlants(env.DB, body) : await addPlant(env.DB, body), 201);
    if (path === '/api/rules') return json(await saveRule(env.DB, body), 201);
    if (path === '/api/experiments') return json(await saveExperiment(env.DB, body), 201);
    if (path === '/api/experiments/update') await updateExperiment(env.DB, body);
    else if (path === '/api/experiments/delete') await deleteExperiment(env.DB, body);
    else if (path === '/api/rules/delete') await deleteCrop(env.DB, body);
    else if (path === '/api/plants/update') await updatePlant(env.DB, body);
    else if (path === '/api/plants/delete') await deletePlant(env.DB, body);
    else if (path === '/api/members/delete') await deleteMember(env.DB, body, viewer, env);
    else if (path === '/api/backups') {
      const value = JSON.stringify({ at: new Date().toISOString(), by: viewer.email });
      await write(env.DB, "INSERT INTO settings (key, value) VALUES ('last_backup', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", value).run();
    }
    else if (path === '/api/members') {
      const email = clean(body.email, 'Email', 254, true, 'email').toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problem('email_invalid', 'Enter a valid email address.');
      await write(env.DB, "INSERT INTO members VALUES (?, 'staff') ON CONFLICT(email) DO NOTHING", email).run();
    } else problem('not_found', 'Page unavailable.', 404);
  }
  return json({ saved: true }, 201);
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    try {
      if (pathname.startsWith('/api/')) return await api(request, env, pathname);
      if (pathname === '/auth/google' && request.method === 'GET') return await startSignIn(request, env);
      if (pathname === '/auth/callback' && request.method === 'GET') return await finishSignIn(request, env);
      if (pathname === '/auth/signout' && request.method === 'POST') {
        return new Response(null, { status: 204, headers: { 'Set-Cookie': signOutCookie(), 'Cache-Control': 'no-store' } });
      }
      const asset = Object.hasOwn(assets, pathname) ? assets[pathname] : null;
      if (!asset) return new Response('Page unavailable', { status: 404 });
      return new Response(asset.body, {
        headers: {
          'Content-Type': asset.type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'",
        },
      });
    } catch (error) {
      const message = String(error.message);
      if (message.includes('UNIQUE constraint failed: assessments')) return json({ error: 'This plant already has an assessment for that growth stage.', code: 'assessment_exists' }, 409);
      if (message.includes('UNIQUE constraint failed: plants')) return json({ error: 'This plant ID is already registered in the experiment.', code: 'plant_exists' }, 409);
      if (message.includes('UNIQUE constraint failed: plant_types')) return json({ error: 'That plant type already exists. Add a rule version from its settings.', code: 'type_exists' }, 409);
      if (!error.status) console.error('DBamboo Kamp Experiment request failed', error);
      return json(error.status ? { error: message, code: error.code, ...error.details } : { error: 'The request could not be completed. Try again.', code: 'server' }, error.status || 500);
    }
  },
};
