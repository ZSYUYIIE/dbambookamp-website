import { mountWorkspace } from './workspace.jsx';
import { addMonths, criteria, dateToday, defaultRubrics, experimentDateError, maxMeasureName, measureNames, stages, summarize, validDate, weighted } from './model.js';
import { demoData } from './demo.js';
import { bintanCropSource, cropTemplates } from './templates.js';

const root = document.querySelector('#app');
const announcer = document.querySelector('#announcer');
const draw = mountWorkspace(root);
const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const option = (value, label, selected) => `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(label)}</option>`;
const shortDate = date => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(date));
const today = dateToday();
const defaultTrialMonths = 10;
const titles = { analysis: 'Analysis', experiments: 'Experiments', assessment: 'Score entry', types: 'Plant types', templates: 'Crop templates', decisions: 'Project decisions', team: 'Access' };
let sample = structuredClone(demoData);
let workspace = null;
let loadingError = '';
let demo = true;
let preferredMode = sessionStorage.getItem('field-ledger-mode');
let view = 'analysis';
let measure = -1;
let entryStage = '';
let typeFilter = 'mango', ruleFilter = 'm1', stageFilter = '';
let entryExperiment = '', entryPlant = '', editingRule = '';
let notice = '';
let selectedTemplate = null;

const data = () => demo ? sample : workspace;
const admin = () => data().viewer.role === 'admin';
const findRule = id => data().rules.find(rule => rule.id === id);
const findType = id => data().types.find(type => type.id === id);
const findExperiment = id => data().experiments.find(experiment => experiment.id === id);

const stageOrder = [...stages].reverse();

async function request(path, body) {
  const result = await fetch('/api/' + path, body === undefined ? {} : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const payload = await result.json();
  if (!result.ok) throw new Error(payload.error || 'Try again.');
  return payload;
}
async function load() {
  try {
    workspace = await request('state');
    demo = workspace.viewer.role === 'admin' && (preferredMode === 'demo' || (!preferredMode && workspace.types.length === 0));
  } catch (error) { loadingError = error.message; }
  navigate();
}
function navigate() {
  const [section, query] = location.hash.slice(1).split('?');
  view = section || (admin() ? 'analysis' : 'assessment');
  if (!Object.hasOwn(titles, view) || (!admin() && view !== 'assessment')) view = admin() ? 'analysis' : 'assessment';
  const templateId = view === 'types' ? new URLSearchParams(query).get('template') : null;
  selectedTemplate = cropTemplates.find(template => template.id === templateId) || null;
  editingRule = selectedTemplate ? data().types.find(type => type.name.toLowerCase() === selectedTemplate.name.toLowerCase())?.id || '' : '';
  render();
}
function go(target) {
  if (location.hash === '#' + target) navigate();
  else location.hash = target;
}
function resetSelection() {
  measure = -1;
  entryStage = '';
  typeFilter = ruleFilter = stageFilter = '';
  entryExperiment = entryPlant = editingRule = '';
}
function changeMode() {
  if (!workspace) return;
  demo = !demo;
  preferredMode = demo ? 'demo' : 'workspace';
  sessionStorage.setItem('field-ledger-mode', preferredMode);
  notice = '';
  resetSelection();
  go(admin() ? 'analysis' : 'assessment');
}

function heading(title, description, action = '') {
  return `<div class="heading"><div><p class="kicker">${view === 'analysis' ? 'Trial performance' : 'Field operations'}</p>
    <h1>${title}</h1><p>${description}</p></div>${action}</div>`;
}
function linkButton(target, label) {
  return `<a class="button" href="#${target}">${label}</a>`;
}
function empty(title, detail, link = '') {
  return `<div class="empty"><h2>${title}</h2><p>${detail}</p>${link}</div>`;
}
function selectField(label, id, options, name = id) {
  return `<div class="field"><label for="${id}">${label}</label><select id="${id}" name="${name}" required>${options}</select></div>`;
}
function render() {
  const state = data();
  const experiment = findExperiment(entryExperiment) || state.experiments[0];
  entryExperiment = experiment?.id || '';
  const plants = state.plants.filter(plant => plant.experiment_id === entryExperiment);
  if (!plants.some(plant => plant.id === entryPlant)) entryPlant = plants[0]?.id;
  const legacy = { experiments, types, templates, team, decisions };
  const scores = view === 'analysis' ? comparison() : null;
  const noTrials = view === 'assessment' && !experiment;
  draw({
    view, data: state, demo, changeMode, canSwitch: Boolean(workspace && admin()),
    titles: admin() ? titles : { assessment: titles.assessment },
    notice: loadingError || notice,
    legacy: noTrials ? empty('No experiments available', 'Register an experiment before scoring.', admin() ? linkButton('experiments', 'Create experiment') : '') : legacy[view]?.(),
    comparison: scores,
    filters: { typeFilter, stageFilter, measure },
    initial: { experiment: entryExperiment, plant: entryPlant, stage: entryStage, today },
    onExperiment: id => { entryExperiment = id; },
    update(key, value) {
      if (key === 'type') {
        typeFilter = value;
        ruleFilter = stageFilter = '';
      } else if (key === 'rule') {
        ruleFilter = value;
        stageFilter = '';
      } else if (key === 'stage') stageFilter = value;
      else measure = value;
      render();
    },
    enter(id, stage, plantId) {
      const recorded = new Set(state.assessments.filter(row => row.stage === stage).map(row => row.plant_id));
      entryExperiment = id;
      entryStage = stage;
      entryPlant = plantId || state.plants.find(plant => plant.experiment_id === id && !recorded.has(plant.id))?.id;
      go('assessment');
    },
  });
}

function comparison() {
  const { types, rules, experiments, plants, assessments } = data();
  if (!types.some(type => type.id === typeFilter)) typeFilter = types[0]?.id;
  const matchingRules = rules.filter(rule => rule.type_id === typeFilter);
  if (!matchingRules.some(rule => rule.id === ruleFilter)) ruleFilter = matchingRules[0]?.id;
  const rule = findRule(ruleFilter);
  const eligible = experiments.filter(experiment => experiment.rule_id === ruleFilter);
  const plantExperiments = new Map(plants.map(plant => [plant.id, plant.experiment_id]));
  const assessmentsByExperiment = new Map(eligible.map(experiment => [experiment.id, []]));
  for (const row of assessments) assessmentsByExperiment.get(plantExperiments.get(row.plant_id))?.push(row);
  const observedStages = new Set([...assessmentsByExperiment.values()].flat().map(row => row.stage));
  if (!stages.includes(stageFilter)) stageFilter = stageOrder.find(stage => observedStages.has(stage)) || stages[0];
  const counts = new Map(eligible.map(experiment => [experiment.id, 0]));
  for (const plant of plants) {
    if (counts.has(plant.experiment_id)) counts.set(plant.experiment_id, counts.get(plant.experiment_id) + 1);
  }
  const result = eligible.map(experiment => {
    const rows = assessmentsByExperiment.get(experiment.id).filter(row => row.stage === stageFilter);
    const scores = rows.map(row => measure === -1 ? weighted(row.scores, rule.weights) : row.scores[measure])
      .filter(score => score !== null);
    return { ...experiment, total: counts.get(experiment.id), assessed: rows.length, ...summarize(scores) };
  }).sort((a, b) => (b.mean ?? -Infinity) - (a.mean ?? -Infinity) || a.name.localeCompare(b.name));
  const ranked = result.filter(row => row.n);
  const difference = ranked.length > 1 ? ranked[0].mean - ranked[1].mean : null;
  return { types, matchingRules, rule, result, ranked, difference };
}

function experiments() {
  const { experiments, types, rules, plants } = data();
  const top = heading('Experiments', 'Set a trial window and register the plants assigned to each treatment.');
  if (!types.length) return top + `<section class="panel">${empty('A plant type is required', 'Set up its weights and scoring rubrics before creating an experiment.', linkButton('types', 'Add plant type'))}</section>`;
  const rulesOptions = types.flatMap(type => rules.filter(rule => rule.type_id === type.id)
    .map(rule => option(rule.id, type.name + ' · version ' + rule.version, ''))).join('');
  return top + `<div class="grid-forms"><section class="panel form-box"><h2>New experiment</h2>
    <form id="experiment-form">
    <div class="fields">
      <div class="field"><label for="experiment-name">Experiment name</label><input name="name" id="experiment-name" maxlength="100" required></div>
      <div class="fields two"><div class="field"><label for="treatment">Treatment</label><input id="treatment" name="treatment" maxlength="100" required></div>
        <div class="field"><label for="site">Site <span class="muted">(optional)</span></label><input id="site" name="site" maxlength="100"></div></div>
      ${selectField('Plant type and scoring rule', 'experiment-rule', rulesOptions, 'ruleId')}
      <div class="trial-dates">
        <div class="fields two">
          <div class="field"><label for="start">Start date</label><input type="date" id="start" name="start" value="${today}" max="9999-12-30" required></div>
          <div class="field" id="duration-field"><label for="duration-months">Duration (calendar months)</label><input type="number" id="duration-months" min="1" step="1" value="${defaultTrialMonths}" aria-describedby="duration-hint" required>
            <small id="duration-hint">Defaults to 10 months. Enter any whole number of months your trial requires.</small></div>
        </div>
        <div class="field"><label for="end">End date</label><input type="date" id="end" name="end" value="${addMonths(today, defaultTrialMonths)}" max="9999-12-31" readonly></div>
        <label class="check"><input type="checkbox" id="manual-end"> Set end date manually</label>
      </div>
      <div class="field"><label for="labels">Plant IDs</label><textarea id="labels" name="labels" required aria-describedby="plant-hint" placeholder="M-01&#10;M-02&#10;M-03"></textarea><small id="plant-hint">Enter one unique ID per line, up to 150 plants.</small></div>
    </div>${actions('Create experiment')}</form></section>
    <section class="panel form-box"><h2>Registered experiments</h2>
    ${experiments.length ? `<ul class="workspace-list">${experiments.map(experiment => {
      const rule = findRule(experiment.rule_id);
      const status = today < experiment.start ? 'Planned' : today > experiment.end ? 'Ended' : 'Active';
      return `<li><div class="split"><strong>${esc(experiment.name)}</strong><span class="pill ${status === 'Ended' ? 'closed' : ''}">${status}</span></div>
        <small>${esc(findType(rule.type_id).name)} · v${rule.version} · ${plants.filter(plant => plant.experiment_id === experiment.id).length} plants</small><br>
        <small>${shortDate(experiment.start)} – ${shortDate(experiment.end)}</small>${experiment.site ? '<br><small>' + esc(experiment.site) + '</small>' : ''}
        <div><button class="link-button" data-enter="${esc(experiment.id)}">Record assessment</button></div></li>`;
    }).join('')}</ul>` : '<p class="muted small">Experiments you create appear here.</p>'}
    </section></div>`;
}
function actions(label) {
  return `<div class="form-actions"><button class="button" type="submit">${label}</button><span class="form-message" role="alert"></span></div>`;
}
function types() {
  const { types, rules } = data();
  const rule = rules.find(item => item.type_id === editingRule);
  const weights = selectedTemplate?.weights ?? rule?.weights ?? [33.33, 33.33, 33.34];
  const rubrics = selectedTemplate?.rubrics ?? rule?.rubrics ?? defaultRubrics;
  const names = selectedTemplate?.measures ?? measureNames(rule);
  return heading('Plant types', 'Set how each plant type is scored. Rule versions preserve past comparisons.',
    '<a class="button secondary" href="#templates">Browse crop templates</a>') +
    `<div class="grid-forms"><section class="panel form-box"><h2>${rule ? 'New rule version for ' + esc(findType(editingRule).name) : 'New plant type'}</h2>
    <form id="rules-form"><div class="fields">
    ${selectedTemplate ? `<p class="notice template-notice">Prefilled from the ${esc(selectedTemplate.name)} template. Adjust the weights and rubrics to your trial targets before saving.</p>` : ''}
    ${rule ? '<p class="hint">Saving creates a new version. Existing experiments keep their assigned version.</p>' :
      `<div class="field"><label for="type-name">Plant type name</label><input id="type-name" name="name" maxlength="100" required value="${esc(selectedTemplate?.name)}"></div>`}
    <div><h3>Measure names</h3><p class="hint">Staff see these names when scoring. Each name can have up to ${maxMeasureName} characters.</p>
      <div class="fields three">${criteria.map((_, i) => `<div class="field"><label for="label-${i}">Measure ${i + 1}</label><input id="label-${i}" name="label-${i}" maxlength="${maxMeasureName}" required value="${esc(names[i])}"></div>`).join('')}</div></div>
    <div><div class="split"><h3>Criterion weights</h3><span id="weight-total" class="small muted">100% total</span></div>
      <div class="fields three">${criteria.map((_, i) => `<div class="field"><label for="weight-${i}">${esc(names[i])} %</label><input type="number" id="weight-${i}" name="weight-${i}" min="0" max="100" step="0.01" required value="${weights[i]}"></div>`).join('')}</div></div>
    <div class="field"><label for="tolerance">Practical tolerance (points out of 100)</label><input type="number" id="tolerance" name="tolerance" min="0" max="100" step="0.1" value="${rule?.tolerance ?? 10}" required></div>
    ${criteria.map((_, i) => `<div class="field"><label for="rubric-${i}">${esc(names[i])} rubric</label><textarea id="rubric-${i}" name="rubric-${i}" maxlength="400" required>${esc(rubrics[i])}</textarea></div>`).join('')}
    </div>${actions(rule ? 'Save new rule version' : 'Create plant type')}${(rule || selectedTemplate) ? '<a class="link-button" href="#types">Cancel</a>' : ''}</form></section>
    <section class="panel form-box"><h2>Configured plant types</h2>
    ${types.length ? `<ul class="workspace-list">${types.map(type => {
      const versions = rules.filter(rule => rule.type_id === type.id);
      return `<li><div class="split"><strong>${esc(type.name)}</strong><span class="pill">v${versions[0].version}</span></div>
        <small>${versions[0].weights.map((weight, i) => esc(measureNames(versions[0])[i]) + ' ' + weight + '%').join(' · ')}</small>
        <div><button class="link-button" data-rule="${esc(type.id)}">New rule version</button></div></li>`;
    }).join('')}</ul>` : '<p class="muted small">Plant types you create appear here.</p>'}</section></div>`;
}

function templates() {
  return heading('Crop templates', 'Start with editable scoring rules for crops grown in Bintan.') +
    `<section aria-label="Bintan crop templates">
    <div class="template-grid">${cropTemplates.map(template => `<article class="panel template">
      <div><h2>${esc(template.name)}</h2>${template.name !== template.localName ? `<p class="muted small" lang="id">${esc(template.localName)}</p>` : ''}</div>
      <dl>${template.measures.map((measure, index) => `<div><dt>${esc(measure)}</dt><dd>${template.weights[index]}%</dd></div>`).join('')}</dl>
      <a class="button secondary" href="#types?template=${template.id}" aria-label="Use ${esc(template.name)} template">Use template</a>
    </article>`).join('')}</div>
    <p class="footnote">Crop selection is based on <a class="link-button" href="${bintanCropSource}" target="_blank" rel="noopener noreferrer">Bintan’s 2025 production data</a>. Weights and rubrics are editable starting points.</p>
    </section>`;
}

function updateTrialDates(form) {
  const start = form.elements.start;
  const end = form.elements.end;
  const months = form.querySelector('#duration-months');
  const manual = form.querySelector('#manual-end').checked;
  form.querySelector('#duration-field').hidden = manual;
  months.disabled = manual;
  end.readOnly = !manual;
  end.required = manual;
  end.min = start.value;
  if (!manual) end.value = addMonths(start.value, months.valueAsNumber);
  end.setCustomValidity(manual && end.value && end.value <= start.value ? 'The end date must be after the start date.' : '');
  months.setCustomValidity(!manual && validDate(start.value) && months.valueAsNumber > 0 &&
    Number.isInteger(months.valueAsNumber) && !end.value ? 'Choose a duration that ends within the supported date range.' : '');
}

function decisions() {
  const records = workspace?.decisions || [];
  const title = heading('Project decisions', 'How Field Ledger handles trials and which choices need farm approval.');
  if (!records.length) return title + '<p>Project decisions are available when the administrator workspace is connected.</p>';
  return title + records.map(record => `
    <article class="panel form-box decision">
      <h2>${esc(record.topic)}</h2>
      <p>${esc(record.decision)}</p>
      <p class="muted">${esc(record.reason)}</p>
      ${record.pending ? `<p class="notice"><strong>Confirm with the farm owner</strong> · ${esc(record.pending)}</p>` : ''}
    </article>`).join('');
}

function team() {
  return heading('Staff access', 'Register field staff by their sign-in email.') +
    `<div class="grid-forms"><section class="panel form-box"><h2>Register field staff</h2><form id="team-form">
    <div class="field"><label for="email">Sign-in email</label><input id="email" type="email" name="email" required maxlength="254"></div>
    <p class="footnote">Staff must also have access to the Site. Their workspace is limited to score entry.</p>
    ${actions('Register staff')}</form></section>
    <section class="panel form-box"><h2>Registered accounts</h2>
    ${data().members.length ? '<ul class="workspace-list">' + data().members.map(row => `<li><strong>${esc(row.email)}</strong><small>${row.role === 'admin' ? 'Administrator' : 'Field staff'}</small></li>`).join('') + '</ul>' :
      '<p class="muted small">Registered accounts appear here.</p>'}</section></div>`;
}

document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  document.querySelector('#main').focus();
});
root.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (Object.hasOwn(button.dataset, 'enter')) {
    entryExperiment = button.dataset.enter;
    notice = '';
    go('assessment');
  }
  if (Object.hasOwn(button.dataset, 'rule')) {
    editingRule = button.dataset.rule;
    selectedTemplate = null;
    history.replaceState(null, '', '#types');
    notice = '';
    render();
    document.querySelector('#rules-form input')?.focus();
  }
});
root.addEventListener('input', event => {
  if (event.target.form?.id === 'experiment-form' && ['start', 'end', 'duration-months'].includes(event.target.id)) {
    updateTrialDates(event.target.form);
  }
  if (!event.target.id.startsWith('weight-')) return;
  const total = criteria.reduce((sum, _, i) => sum + Math.round(Number(document.querySelector('#weight-' + i).value) * 100), 0);
  document.querySelector('#weight-total').textContent = total / 100 + '% total';
});
root.addEventListener('change', event => {
  const field = event.target;
  if (field.id === 'manual-end') {
    updateTrialDates(field.form);
    return;
  }
});

function demoWrite(path, body) {
  const newId = () => crypto.randomUUID();
  if (path === 'rules') {
    if (!body.typeId && sample.types.some(type => type.name.toLowerCase() === body.name.trim().toLowerCase())) {
      throw new Error('That plant type already exists. Add a rule version from its settings.');
    }
    const typeId = body.typeId || newId();
    if (!body.typeId) sample.types.push({ id: typeId, name: body.name.trim() });
    const version = (sample.rules.find(rule => rule.type_id === typeId)?.version || 0) + 1;
    sample.rules.unshift({ ...body, id: newId(), type_id: typeId, version });
  } else if (path === 'experiments') {
    const id = newId();
    sample.experiments.unshift({ ...body, id, rule_id: body.ruleId });
    sample.plants.push(...body.labels.map(label => ({ id: newId(), experiment_id: id, label })));
  } else if (path === 'assessments') {
    if (sample.assessments.some(row => row.plant_id === body.plantId && row.stage === body.stage)) {
      throw new Error('This plant already has an assessment for that growth stage.');
    }
    sample.assessments.push({ ...body, id: newId(), plant_id: body.plantId, recorded: new Date().toISOString() });
  } else if (!sample.members.some(item => item.email === body.email)) sample.members.push({ ...body, role: 'staff' });
}
root.addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.target;
  const fields = new FormData(form);
  const text = key => String(fields.get(key) ?? '').trim();
  const errorText = form.querySelector('.form-message');
  const submit = form.querySelector('[type=submit]');
  errorText.textContent = '';
  submit.disabled = true;
  let path, body, success;
  try {
    if (form.id === 'rules-form') {
      const weights = criteria.map((_, index) => Number(text('weight-' + index)));
      if (weights.reduce((sum, weight) => sum + Math.round(weight * 100), 0) !== 10000) throw new Error('Weights must total 100%.');
      const rubrics = criteria.map((_, index) => text('rubric-' + index));
      if ((!editingRule && !text('name')) || rubrics.some(rubric => !rubric)) throw new Error('Enter a plant type name and three scoring rubrics.');
      const labels = criteria.map((_, index) => text('label-' + index));
      if (labels.some(label => !label || label.length > maxMeasureName)) throw new Error('Name each measure in ' + maxMeasureName + ' characters or fewer.');
      path = 'rules';
      body = { typeId: editingRule, name: text('name'), weights, rubrics, labels, tolerance: Number(text('tolerance')) };
      success = editingRule ? 'New scoring rule version saved.' : 'Plant type created.';
    } else if (form.id === 'experiment-form') {
      const labels = text('labels').split(/\r?\n/).map(label => label.trim()).filter(Boolean);
      if (!labels.length || labels.length > 150 || labels.some(label => label.length > 40)) throw new Error('Enter 1–150 plant IDs with up to 40 characters per ID.');
      if (new Set(labels.map(label => label.toLowerCase())).size !== labels.length) throw new Error('Plant IDs must be unique within an experiment.');
      if (!text('name') || !text('treatment')) throw new Error('Enter an experiment name and treatment.');
      const dateError = experimentDateError(text('start'), text('end'));
      if (dateError) throw new Error(dateError);
      path = 'experiments';
      body = { name: text('name'), treatment: text('treatment'), site: text('site'), ruleId: text('ruleId'), start: text('start'), end: text('end'), labels };
      success = 'Experiment and plant IDs saved.';
    } else if (form.id === 'assessment-form') {
      const rule = findRule(findExperiment(entryExperiment).rule_id);
      const scores = criteria.map((_, index) => fields.has('score-' + index) ? Number(text('score-' + index)) : null);
      if (!scores.some((score, index) => score !== null && rule.weights[index] > 0)) throw new Error('Enter a score for at least one criterion with a positive weight.');
      path = 'assessments';
      body = { plantId: text('plantId'), stage: text('stage'), observed: text('observed'), notes: text('notes'), scores };
      success = 'Assessment saved for ' + data().plants.find(plant => plant.id === body.plantId).label + '.';
    } else {
      path = 'members';
      body = { email: text('email').toLowerCase() };
      success = 'Staff account registered.';
    }
    if (demo) demoWrite(path, body);
    else {
      await request(path, body);
      try { workspace = await request('state'); }
      catch (error) {
        notice = success + ' Reload the workspace to see the latest records.';
        render();
        return;
      }
    }
    if (selectedTemplate && path === 'rules') history.replaceState(null, '', '#types');
    editingRule = '';
    selectedTemplate = null;
    if (path === 'assessments') {
      const recorded = new Set(data().assessments.filter(row => row.stage === body.stage).map(row => row.plant_id));
      const next = data().plants.find(plant => plant.experiment_id === entryExperiment && !recorded.has(plant.id));
      entryPlant = next?.id || body.plantId;
      entryStage = next ? body.stage : '';
    }
    notice = success + (demo ? ' Changes apply to sample data for this session.' : '');
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.querySelector('#main').focus({ preventScroll: true });
  } catch (error) {
    errorText.textContent = error.message;
    submit.disabled = false;
  }
});
window.addEventListener('hashchange', () => {
  notice = '';
  if (location.hash !== '#assessment') entryStage = '';
  navigate();
  document.querySelector('#main').focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'instant' });
  announcer.textContent = titles[view];
});

load();
