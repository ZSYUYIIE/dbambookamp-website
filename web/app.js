import { addMonths, criteria, dateToday, defaultRubrics, experimentDateError, stages, summarize, validDate, weighted } from './model.js';
import { demoData } from './demo.js';
import { bintanCropSource, cropTemplates } from './templates.js';

const root = document.querySelector('#app');
const announcer = document.querySelector('#announcer');
const icons = {
  logo: '<path d="M3 18c5-1 8-4 11-8m-5 9c6-1 10-5 12-11M3 13c3 0 7-2 9-5m2 10c3 0 5-1 7-3M4 8c3-1 5-2 7-4"/>',
  chart: '<path d="M3 20V4m0 16h18M8 16v-4m5 4V8m5 8V5"/>',
  folders: '<path d="M3 7h7l2 2h9v11H3zM5 7V4h8l2 2h5v3"/>',
  edit: '<path d="M4 20h16M6 16l1-4L17 2l4 4-10 10-5 1zM15 4l4 4"/>',
  leaves: '<path d="M5 20c0-6 4-10 12-14M4 16C0 7 13 4 20 4c0 7-3 15-14 14"/>',
  templates: '<rect x="3" y="4" width="7" height="7" rx="1"/><rect x="14" y="4" width="7" height="7" rx="1"/><rect x="3" y="15" width="7" height="6" rx="1"/><rect x="14" y="15" width="7" height="6" rx="1"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m2-15a3 3 0 0 1 0 6m1 3a4 4 0 0 1 3 4v2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8v.1"/>',
};
const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + icons[name] + '</svg>';
const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const option = (value, label, selected) => `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(label)}</option>`;
const formatted = value => value == null ? '—' : value.toFixed(1);
const shortDate = date => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(date));
const today = dateToday();
const defaultTrialMonths = 10;
const titles = { analysis: 'Analysis', experiments: 'Experiments', assessment: 'Score entry', types: 'Plant types', templates: 'Crop templates', decisions: 'Project decisions', team: 'Access' };
const navIcons = { analysis: 'chart', experiments: 'folders', assessment: 'edit', types: 'leaves', templates: 'templates', decisions: 'info', team: 'users' };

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
const trialName = id => findExperiment(id)?.name || '';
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
  return `<a class="button" href="#${target}">${icon('plus')}${label}</a>`;
}
function empty(title, detail, link = '') {
  return `<div class="empty"><h2>${title}</h2><p>${detail}</p>${link}</div>`;
}
function selectField(label, id, options, name = id) {
  return `<div class="field"><label for="${id}">${label}</label><select id="${id}" name="${name}" required>${options}</select></div>`;
}
function render() {
  const views = admin() ? Object.keys(titles) : ['assessment'];
  const sections = { analysis, experiments, assessment, types, templates, decisions, team };
  root.innerHTML = `<div class="layout">
    <aside class="rail"><a class="brand" href="#${admin() ? 'analysis' : 'assessment'}"><span class="brandmark">${icon('logo')}</span>
      <span><span class="brand-name">Field Ledger</span><small>Agricultural trials</small></span></a>
      <button type="button" id="toggle-nav" aria-expanded="false" aria-controls="workspace-nav">Menu</button>
      <nav id="workspace-nav" aria-label="Workspace" class="nav">${views.map(key => `<a href="#${key}" ${view === key ? 'aria-current="page"' : ''}>${icon(navIcons[key])}${titles[key]}</a>`).join('')}</nav>
      <div class="rail-bottom">${esc(data().viewer.email)}<small>${admin() ? 'Administrator' : 'Field staff'}</small></div>
    </aside>
    <div class="topbar"><span>Workspace / ${titles[view]}</span><div class="right">
      ${demo ? '<span class="demo-label">Sample data</span>' : ''}
      ${workspace && admin() ? `<button class="link-button" id="switch-mode">${demo ? 'Open workspace' : 'View sample data'}</button>` : ''}
    </div></div>
    <main id="main" class="main" tabindex="-1">
      ${loadingError ? '<div class="notice">' + esc(loadingError) + ' Sample data is available for review.</div>' : ''}
      ${notice ? '<div class="notice" role="status">' + esc(notice) + '</div>' : ''}
      ${sections[view]()}
    </main></div>`;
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

function rankingTable(result, scale, label) {
  let previous = null;
  let rank = 0;
  const rows = result.map((row, index) => {
    const mean = formatted(row.mean);
    if (mean !== previous) rank = index + 1;
    previous = mean;
    const interval = row.interval ? row.interval.map(formatted).join(' to ') : '—';
    const bar = row.n ? `<span aria-hidden="true" class="track"><span style="width:${100 * row.mean / scale}%"></span></span>` : '';
    const missing = row.assessed - row.n;
    const details = [row.name !== row.treatment && row.treatment, row.site, missing && missing + ' N/A'].filter(Boolean);
    return `<tr>
      <td class="rank">${row.n ? rank : '—'}</td>
      <th scope="row">${esc(row.name)}<small>${details.map(esc).join(' · ')}</small></th>
      <td class="score"><div>${bar}<strong data-scale=" / ${scale}">${mean}</strong></div></td>
      <td class="numeric" data-label="Plants">${row.n} / ${row.total}</td>
      <td class="numeric" data-label="SD">${formatted(row.sd)}</td>
      <td class="numeric" data-label="95% CI">${interval}</td>
      <td class="row-action">${row.assessed < row.total ? `<button class="link-button" data-missing="${esc(row.id)}" aria-label="Score next plant in ${esc(row.name)}">Score next</button>` : 'Complete'}</td>
    </tr>`;
  }).join('');
  return `<table class="ranking" role="table"><caption>${esc(label)} by experiment, ranked by mean out of ${scale}</caption>
    <thead><tr><th scope="col">Rank</th><th scope="col">Experiment</th><th scope="col">Mean / ${scale}</th>
    <th class="numeric" scope="col">Plants</th><th class="numeric" scope="col">SD</th><th class="numeric" scope="col">95% CI</th><th scope="col">Entry</th></tr></thead>
    <tbody>${rows}</tbody></table>`;
}

function analysis() {
  const { types, matchingRules, rule, result, ranked, difference } = comparison();
  const top = `<div class="heading analysis-heading"><h1>Trial analysis</h1>${linkButton('assessment', 'Record assessment')}</div>`;
  if (!rule) return top + `<section class="panel">${empty('Set up your first plant type', 'Choose a crop template or define your own scoring rule.', linkButton('types', 'Add plant type'))}</section>`;
  const filter = (id, title, options) => `<div class="filter"><label for="${id}">${title}</label><select id="${id}">${options}</select></div>`;
  const filterBar = `<section class="filters" aria-label="Comparison filters">
    ${filter('filter-type', 'Plant type', types.map(type => option(type.id, type.name, typeFilter)).join(''))}
    ${filter('filter-stage', 'Growth stage', stages.map(stage => option(stage, stage, stageFilter)).join(''))}
    ${filter('filter-rule', 'Scoring rule', matchingRules.map(item => option(item.id, 'Version ' + item.version, ruleFilter)).join(''))}
    <p class="filter hint">${criteria.map((name, index) => name + ' ' + rule.weights[index] + '%').join(' · ')}</p>
    </section>`;
  if (!result.length) return top + filterBar + `<section class="panel">${empty('No experiments under this rule', 'Register an experiment to start collecting scores.', linkButton('experiments', 'Create experiment'))}</section>`;
  const overall = measure === -1;
  const scale = overall ? 100 : 10;
  const label = overall ? 'Weighted score' : criteria[measure];
  const scored = result.reduce((sum, row) => sum + row.n, 0);
  const total = result.reduce((sum, row) => sum + row.total, 0);
  const pending = result.reduce((sum, row) => sum + row.total - row.assessed, 0);
  let conclusion = 'Comparison pending';
  let explanation = 'Score at least two experiments at this stage to compare their means.';
  if (difference !== null) {
    conclusion = overall ? (difference <= rule.tolerance ? 'Within practical tolerance' : 'Above practical tolerance') : label + ' comparison';
    explanation = `${esc(ranked[0].name)} and ${esc(ranked[1].name)} have the two highest means. The gap uses unrounded scores.`;
  } else if (!scored && !pending) {
    explanation = 'Every observation marks this criterion N/A. Choose another measure.';
  }
  const gap = difference > 0 && difference < 0.05 ? '&lt;0.1' : formatted(difference);
  const overview = `<section class="comparison" aria-label="Comparison outcome">
    <div><h2>${conclusion}</h2><p>${explanation}</p></div>
    <dl><div><dt>Top two gap</dt><dd>${gap}<small> / ${scale}</small></dd></div>
    ${overall ? `<div><dt>Tolerance</dt><dd>${rule.tolerance}<small> pts</small></dd></div>` : ''}
    <div><dt>Plants scored</dt><dd>${scored}<small> / ${total}</small></dd></div></dl>
  </section>`;
  const controls = ['Weighted score', ...criteria].map((name, index) =>
    `<button type="button" data-measure="${index - 1}" aria-pressed="${measure === index - 1}">${name}</button>`).join('');
  const table = `<section class="panel results"><div class="panel-head"><div><h2>Experiment rankings</h2>
    <p>${esc(findType(typeFilter).name)} · ${stageFilter} · ${result.length} experiments · ${pending} assessments pending</p></div></div>
    <div class="measures" role="group" aria-label="Rank by">${controls}</div>
    ${overview}
    <div class="table-wrap" tabindex="0" role="region" aria-label="Experiment rankings">${rankingTable(result, scale, label)}</div>
    <p class="note">Plant counts show scored / registered. SD is sample standard deviation. A 95% confidence interval needs at least two scores.</p></section>`;
  const methodology = `<details class="method"><summary>How scores and uncertainty are calculated</summary>
    <p>Individual criteria use raw scores out of 10 and exclude N/A entries. Tolerance applies only to unrounded weighted means. Equal displayed means share a rank. Each 0–10 score is multiplied by its criterion weight. The weighted sum is rescaled to 100. When a criterion is marked N/A, the remaining weights are rescaled to total 100%. Experiments share a plant type, rule version and growth stage within each comparison. Sample SD measures spread across plants. The 95% t interval estimates the mean when plant scores can be treated as independent, and is shown for two or more plants. Practical tolerance is a separate decision threshold.</p></details>`;
  return top + filterBar + table + methodology;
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
function announceComparison() {
  announcer.textContent = root.querySelector('.comparison')?.innerText || root.querySelector('.empty')?.innerText || '';
}

function actions(label) {
  return `<div class="form-actions"><button class="button" type="submit">${label}</button><span class="form-message" role="alert"></span></div>`;
}
function assessment() {
  const { experiments, plants, assessments } = data();
  const top = heading('Record an assessment', 'Enter the scores for one plant at a specific growth stage.');
  if (!experiments.length) return top + `<section class="panel">${empty('No experiments available', admin() ? 'Register an experiment and its plants to start scoring.' : 'Ask your administrator to register an experiment.', admin() ? linkButton('experiments', 'Create experiment') : '')}</section>`;
  if (!findExperiment(entryExperiment)) entryExperiment = experiments[0].id;
  const experiment = findExperiment(entryExperiment);
  const choices = plants.filter(plant => plant.experiment_id === entryExperiment);
  if (!choices.some(plant => plant.id === entryPlant)) entryPlant = choices[0]?.id;
  const rule = findRule(experiment.rule_id);
  const recent = assessments.filter(row => plants.some(plant => plant.id === row.plant_id && plant.experiment_id === entryExperiment))
    .sort((a, b) => (b.recorded || b.observed).localeCompare(a.recorded || a.observed)).slice(0, 6);
  return top + `<div class="grid-forms"><section class="panel form-box"><h2>Plant assessment</h2>
    <form id="assessment-form"><div class="fields">
    ${selectField('Experiment', 'entry-experiment', experiments.map(row => option(row.id, row.name, entryExperiment)).join(''))}
    <div class="fields two">${selectField('Plant ID', 'entry-plant', choices.map(row => option(row.id, row.label, entryPlant)).join(''), 'plantId')}
    ${selectField('Growth stage', 'stage', option('', 'Choose a stage', entryStage) + stages.map(stage => option(stage, stage, entryStage)).join(''))}</div>
    <div class="field"><label for="observed">Assessment date</label><input type="date" name="observed" id="observed" min="${experiment.start}" max="${experiment.end}" value="${today < experiment.start ? experiment.start : today > experiment.end ? experiment.end : today}" required></div>
    <div><h3>Scores <span class="muted small">(0–10)</span></h3>
    <div class="score-list">${criteria.map((label, i) => `<div class="score-row"><div><label for="score-${i}"><strong>${label}</strong> <span class="muted small">· ${rule.weights[i]}%</span></label>
      <small id="rubric-${i}" class="muted">${esc(rule.rubrics[i])}</small></div>
      <input type="number" inputmode="decimal" name="score-${i}" id="score-${i}" min="0" max="10" step="any" aria-describedby="rubric-${i}" required>
      <label class="check"><input type="checkbox" data-na="${i}" aria-label="Mark ${label} not applicable"> N/A</label></div>`).join('')}</div></div>
    <div class="field"><label for="notes">Observations <span class="muted">(optional)</span></label><textarea id="notes" name="notes" maxlength="1500"></textarea></div>
    </div>${actions('Save assessment')}</form></section>
    <div class="stack"><section class="panel form-box"><h2>Experiment details</h2>
      <p><strong>${esc(trialName(experiment.id))}</strong></p><p class="muted small">${esc(findType(rule.type_id).name)} · Scoring rule v${rule.version}</p>
      <p class="muted small">${shortDate(experiment.start)} – ${shortDate(experiment.end)}</p>
    </section><section class="panel form-box"><h2>Recent assessments</h2>
      ${recent.length ? `<ul class="workspace-list">${recent.map(row => `<li><strong>${esc(plants.find(plant => plant.id === row.plant_id).label)} · ${esc(row.stage)}</strong><small>${shortDate(row.observed)}</small></li>`).join('')}</ul>` : '<p class="muted small">Saved assessments appear here.</p>'}
    </section></div></div>`;
}

function types() {
  const { types, rules } = data();
  const rule = rules.find(item => item.type_id === editingRule);
  const weights = selectedTemplate?.weights ?? rule?.weights ?? [33.33, 33.33, 33.34];
  const rubrics = selectedTemplate?.rubrics ?? rule?.rubrics ?? defaultRubrics;
  return heading('Plant types', 'Set how each plant type is scored. Rule versions preserve past comparisons.',
    '<a class="button secondary" href="#templates">Browse crop templates</a>') +
    `<div class="grid-forms"><section class="panel form-box"><h2>${rule ? 'New rule version for ' + esc(findType(editingRule).name) : 'New plant type'}</h2>
    <form id="rules-form"><div class="fields">
    ${selectedTemplate ? `<p class="notice template-notice">Prefilled from the ${esc(selectedTemplate.name)} template. Adjust the weights and rubrics to your trial targets before saving.</p>` : ''}
    ${rule ? '<p class="hint">Saving creates a new version. Existing experiments keep their assigned version.</p>' :
      `<div class="field"><label for="type-name">Plant type name</label><input id="type-name" name="name" maxlength="100" required value="${esc(selectedTemplate?.name)}"></div>`}
    <div><div class="split"><h3>Criterion weights</h3><span id="weight-total" class="small muted">100% total</span></div>
      <div class="fields three">${criteria.map((label, i) => `<div class="field"><label for="weight-${i}">${label} %</label><input type="number" id="weight-${i}" name="weight-${i}" min="0" max="100" step="0.01" required value="${weights[i]}"></div>`).join('')}</div></div>
    <div class="field"><label for="tolerance">Practical tolerance (points out of 100)</label><input type="number" id="tolerance" name="tolerance" min="0" max="100" step="0.1" value="${rule?.tolerance ?? 10}" required></div>
    ${criteria.map((label, i) => `<div class="field"><label for="rubric-${i}">${label} rubric</label><textarea id="rubric-${i}" name="rubric-${i}" maxlength="400" required>${esc(rubrics[i])}</textarea></div>`).join('')}
    </div>${actions(rule ? 'Save new rule version' : 'Create plant type')}${(rule || selectedTemplate) ? '<a class="link-button" href="#types">Cancel</a>' : ''}</form></section>
    <section class="panel form-box"><h2>Configured plant types</h2>
    ${types.length ? `<ul class="workspace-list">${types.map(type => {
      const versions = rules.filter(rule => rule.type_id === type.id);
      return `<li><div class="split"><strong>${esc(type.name)}</strong><span class="pill">v${versions[0].version}</span></div>
        <small>${versions[0].weights.map((weight, i) => criteria[i] + ' ' + weight + '%').join(' · ')}</small>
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
  if (button.id === 'toggle-nav') {
    button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true'));
    return;
  }
  if (button.id === 'switch-mode') changeMode();
  if (button.hasAttribute('data-measure')) {
    measure = Number(button.dataset.measure);
    render();
    root.querySelector('.measures [aria-pressed="true"]').focus({ preventScroll: true });
    announceComparison();
    return;
  }
  if (button.dataset.missing) {
    entryExperiment = button.dataset.missing;
    entryStage = stageFilter;
    const recorded = new Set(data().assessments.filter(row => row.stage === entryStage).map(row => row.plant_id));
    entryPlant = data().plants.find(plant => plant.experiment_id === entryExperiment && !recorded.has(plant.id)).id;
    go('assessment');
    return;
  }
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
  if (Object.hasOwn(field.dataset, 'na')) {
    const input = document.querySelector('#score-' + field.dataset.na);
    input.disabled = field.checked;
    return;
  }
  if (field.id === 'manual-end') {
    updateTrialDates(field.form);
    return;
  }
  if (field.id === 'entry-plant') {
    entryPlant = field.value;
    return;
  }
  if (field.id === 'entry-experiment') {
    entryExperiment = field.value;
    entryStage = '';
  }
  else if (field.id === 'filter-type') {
    typeFilter = field.value;
    ruleFilter = stageFilter = '';
  } else if (field.id === 'filter-stage') stageFilter = field.value;
  else if (field.id === 'filter-rule') {
    ruleFilter = field.value;
    stageFilter = '';
  } else return;
  notice = '';
  render();
  document.getElementById(field.id)?.focus();
  if (view === 'analysis') announceComparison();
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
      path = 'rules';
      body = { typeId: editingRule, name: text('name'), weights, rubrics, tolerance: Number(text('tolerance')) };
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
    entryStage = '';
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
root.textContent = 'Loading Field Ledger…';
load();
