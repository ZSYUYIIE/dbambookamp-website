import { assets } from './assets.js';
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

async function membership(request, db) {
  const email = request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
  if (!request.headers.get('oai-authenticated-user-id') || !email) problem('sign_in', 'Sign in to open DBamboo Kamp Experiment.', 401);
  const existing = await first(db, 'SELECT role FROM members WHERE email = ?', email);
  if (existing) return { email, role: existing.role };
  // The initial visit is owner-only under the Site's access policy.
  await write(db, "INSERT INTO members (email, role) SELECT ?, 'admin' WHERE NOT EXISTS (SELECT 1 FROM members)", email).run();
  const registered = await first(db, 'SELECT role FROM members WHERE email = ?', email);
  if (!registered) problem('not_registered', 'Ask your workspace administrator to register your email.', 403);
  return { email, role: registered.role };
}

async function state(db, viewer) {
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
  return { viewer, types, rules: parse(rules, ['weights', 'rubrics', 'labels']), experiments, plants,
    assessments: parse(assessments, ['scores']), members };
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
      labels.some(label => typeof label !== 'string' || !label.trim() || label.trim().length > maxMeasureName)) {
    problem('measure_names', 'Name each measure in ' + maxMeasureName + ' characters or fewer.', 400, { max: maxMeasureName });
  }
  if (!Number.isFinite(body.tolerance) || body.tolerance < 0 || body.tolerance > 100) problem('tolerance_range', 'Tolerance must be between 0 and 100 points.');
  const typeId = body.typeId || id();
  const rule = write(db, `INSERT INTO rules (id, type_id, version, weights, rubrics, tolerance, labels)
    SELECT ?, ?, COALESCE(MAX(version), 0) + 1, ?, ?, ?, ? FROM rules WHERE type_id = ?`,
    id(), typeId, JSON.stringify(weights), JSON.stringify(rubrics), body.tolerance, JSON.stringify(labels.map(label => label.trim())), typeId);
  if (body.typeId) {
    if (!await first(db, 'SELECT id FROM plant_types WHERE id = ?', typeId)) problem('type_invalid', 'Choose a valid plant type.');
    await rule.run();
  } else {
    const name = clean(body.name, 'Plant type', 100, true, 'plantType');
    await db.batch([write(db, 'INSERT INTO plant_types VALUES (?, ?)', typeId, name), rule]);
  }
}

async function saveExperiment(db, body) {
  const name = clean(body.name, 'Experiment name', 100, true, 'experimentName');
  const treatment = clean(body.treatment, 'Treatment', 100, true, 'treatment');
  const site = clean(body.site ?? '', 'Site', 100, false, 'site');
  const dateError = experimentDateError(body.start, body.end);
  if (dateError) problem(validDate(body.start) && validDate(body.end) ? 'dates_order' : 'dates_invalid', dateError);
  if (!Array.isArray(body.labels) || !body.labels.length || body.labels.length > 150) problem('plant_count', 'Enter 1–150 plant IDs.');
  const labels = body.labels.map(label => clean(label, 'Plant ID', 40, true, 'plantId'));
  if (new Set(labels.map(label => label.toLowerCase())).size !== labels.length) problem('plant_unique', 'Plant IDs must be unique within an experiment.');
  if (!await first(db, 'SELECT id FROM rules WHERE id = ?', body.ruleId || '')) problem('rule_invalid', 'Choose a scoring rule.');
  const experimentId = id();
  const plantData = JSON.stringify(labels.map(label => ({ id: id(), label })));
  await db.batch([
    write(db, 'INSERT INTO experiments VALUES (?, ?, ?, ?, ?, ?, ?)', experimentId, body.ruleId, name, treatment, site, body.start, body.end),
    write(db, "INSERT INTO plants SELECT json_extract(value, '$.id'), ?, json_extract(value, '$.label') FROM json_each(?)",
      experimentId, plantData),
  ]);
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

async function saveAssessment(db, body, viewer) {
  const plant = await first(db, 'SELECT p.id, e.start, e.end, r.weights FROM plants p JOIN experiments e ON e.id = p.experiment_id JOIN rules r ON r.id = e.rule_id WHERE p.id = ?', body.plantId || '');
  if (!plant) problem('plant_invalid', 'Choose a plant.');
  if (!stages.includes(body.stage)) problem('stage_invalid', 'Choose a growth stage.');
  if (!validDate(body.observed) || body.observed < plant.start || body.observed > plant.end) problem('date_window', 'The assessment date must fall within the experiment window.');
  // A cached ten-point form could otherwise silently submit valid but incorrect scores.
  if (body.scoreScale !== 100) problem('scale_reload', 'Reload DBamboo Kamp Experiment before scoring on the new 100-point scale.');
  if (!Array.isArray(body.scores) || body.scores.length !== criteria.length ||
      body.scores.some(score => score !== null && (!Number.isInteger(score) || score < 0 || score > 100))) {
    problem('score_range', 'Enter a whole number from 0 to 100 or select N/A for each criterion.');
  }
  if (!JSON.parse(plant.weights).some((weight, index) => weight > 0 && body.scores[index] !== null)) {
    problem('score_required', 'Enter a score for at least one criterion with a positive weight.');
  }
  const notes = clean(body.notes ?? '', 'Observations', 1500, false, 'notes');
  await write(db, 'INSERT INTO assessments (id, plant_id, stage, observed, scores, notes, author, recorded, score_scale) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 100)',
    id(), plant.id, body.stage, body.observed, JSON.stringify(body.scores), notes, viewer.email, new Date().toISOString()).run();
}

async function api(request, env, path) {
  const viewer = await membership(request, env.DB);
  if (path === '/api/state' && request.method === 'GET') return json(await state(env.DB, viewer));
  if (request.method !== 'POST') problem('not_found', 'Page unavailable.', 404);
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) problem('origin', 'This request must come from DBamboo Kamp Experiment.', 403);
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) problem('bad_request', 'Expected JSON.');
  let body;
  try { body = await request.json(); } catch { problem('bad_request', 'Invalid request.'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) problem('bad_request', 'Invalid request.');
  if (path === '/api/assessments') {
    await saveAssessment(env.DB, body, viewer);
  } else {
    if (viewer.role !== 'admin') problem('admin_only', 'Administrator access is required.', 403);
    if (path === '/api/plants') return json(await addPlant(env.DB, body), 201);
    if (path === '/api/rules') await saveRule(env.DB, body);
    else if (path === '/api/experiments') await saveExperiment(env.DB, body);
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
      if (message.includes('UNIQUE constraint failed: plant_types')) return json({ error: 'That plant type already exists. Add a rule version from its settings.', code: 'type_exists' }, 409);
      if (!error.status) console.error('DBamboo Kamp Experiment request failed', error);
      return json(error.status ? { error: message, code: error.code, ...error.details } : { error: 'The request could not be completed. Try again.', code: 'server' }, error.status || 500);
    }
  },
};
