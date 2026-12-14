import { mountWorkspace } from './workspace.jsx';
import { guideKeys, readGuide, addMonths, criteria, dateToday, experimentDateError, maxMeasureName, stages, summarize, validDate, weighted } from './model.js';
import { bintanCropSource, cropTemplates } from './templates.js';
import { errorMessage, formatDate, lang, localDefaultRubrics, measureLabels, setLang, t, templateText } from './i18n.js';

const root = document.querySelector('#app');
const announcer = document.querySelector('#announcer');
const draw = mountWorkspace(root);
const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const option = (value, label, selected) => `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(label)}</option>`;
const today = dateToday();
const defaultTrialMonths = 10;
const views = ['analysis', 'experiments', 'assessment', 'types', 'templates', 'team'];
const titles = () => Object.fromEntries(views.map(key => [key, t('title.' + key)]));
let workspace = null;
let view = 'analysis';
let measure = -1;
let entryStage = '';
let typeFilter = '', ruleFilter = '', stageFilter = '';
// Until the user picks a stage, analysis follows the latest stage that has scores.
let stageChosen = false;
let entryExperiment = '', entryPlant = '', editingRule = '';
let notice = '';
let selectedTemplate = null;

const data = () => workspace;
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
  if (!result.ok) throw new Error(errorMessage(payload));
  return payload;
}
async function load() {
  try {
    workspace = await request('state');
  } catch (error) {
    draw({ error: error.message });
    return;
  }
  navigate();
}
function navigate() {
  const [section, query] = location.hash.slice(1).split('?');
  view = section || (admin() ? 'analysis' : 'assessment');
  if (!views.includes(view) || (!admin() && view !== 'assessment')) view = admin() ? 'analysis' : 'assessment';
  const templateId = view === 'types' ? new URLSearchParams(query).get('template') : null;
  selectedTemplate = cropTemplates.find(template => template.id === templateId) || null;
  // A crop saved from this template may carry its English or Indonesian name.
  const templateNames = selectedTemplate ? [selectedTemplate.name, selectedTemplate.localName].map(name => name.toLowerCase()) : [];
  editingRule = data().types.find(type => templateNames.includes(type.name.toLowerCase()))?.id || '';
  render();
}
// The HTML screens are rebuilt from strings, so keep what was typed across a language switch.
function setLanguage(code) {
  // Only fields the person changed; untouched prefills re-render in the new language.
  const changed = field => field.type === 'checkbox' ? field.checked !== field.defaultChecked :
    field.tagName === 'SELECT' ? [...field.options].some(item => item.selected !== item.defaultSelected) :
      'defaultValue' in field && field.value !== field.defaultValue;
  const typed = [...root.querySelectorAll('.legacy [id]')].filter(changed)
    .map(field => [field.id, field.type === 'checkbox' ? field.checked : field.value]);
  setLang(code);
  document.querySelector('.skip').textContent = t('app.skip');
  render();
  for (const [id, value] of typed) {
    const field = document.getElementById(id);
    if (!field) continue;
    if (field.type === 'checkbox') field.checked = value;
    else field.value = value;
    // Measure name fields drive the weight labels and guide headings.
    if (id.startsWith('label-') || id.startsWith('weight-')) field.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const dates = document.querySelector('#experiment-form');
  if (dates) updateTrialDates(dates);
}
function go(target) {
  if (location.hash === '#' + target) navigate();
  else location.hash = target;
}

function heading(title, action = '') {
  return `<div class="heading"><h1>${title}</h1>${action}</div>`;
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
  const legacy = { experiments, types, templates, team };
  const scores = view === 'analysis' ? comparison() : null;
  const noTrials = view === 'assessment' && !experiment;
  draw({
    view, data: state,
    titles: admin() ? titles() : { assessment: titles().assessment },
    setLanguage,
    notice,
    legacy: noTrials ? empty(t('entry.none'), t('entry.noneHint'), admin() ? linkButton('experiments', t('experiments.create')) : '') : legacy[view]?.(),
    comparison: scores,
    filters: { typeFilter, stageFilter, measure },
    initial: { experiment: entryExperiment, plant: entryPlant, stage: entryStage, today },
    async addPlant(experimentId, label) {
      const plant = await request('plants', { experimentId, label });
      workspace.plants = [...workspace.plants, plant].sort((a,b) => a.label.localeCompare(b.label));
      notice = '';
      render();
      return plant.id;
    },
    onExperiment: id => { entryExperiment = id; },
    update(key, value) {
      if (key === 'type') {
        typeFilter = value;
        ruleFilter = stageFilter = '';
        stageChosen = false;
      } else if (key === 'rule') {
        ruleFilter = value;
        stageFilter = '';
        stageChosen = false;
      } else if (key === 'stage') {
        stageFilter = value;
        stageChosen = true;
      }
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
  if (!stageChosen || !stages.includes(stageFilter)) stageFilter = stageOrder.find(stage => observedStages.has(stage)) || stages[0];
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
  const top = heading(t('title.experiments'));
  if (!types.length) return top + `<section class="panel">${empty(t('experiments.typeRequired'), t('experiments.typeRequiredHint'), linkButton('types', t('experiments.addType')))}</section>`;
  const selectedRule = new URLSearchParams(location.hash.split('?')[1]).get('rule');
  const rulesOptions = types.flatMap(type => rules.filter(rule => rule.type_id === type.id)
    .map(rule => option(rule.id, t('experiments.ruleOption', { name: type.name, version: rule.version }), selectedRule))).join('');
  return top + `<div class="grid-forms"><section class="panel form-box"><h2>${t('experiments.new')}</h2>
    <form id="experiment-form">
    <div class="fields">
      <div class="field"><label for="experiment-name">${t('experiments.name')}</label><input name="name" id="experiment-name" maxlength="100" required></div>
      <div class="fields two"><div class="field"><label for="treatment">${t('experiments.treatment')}</label><input id="treatment" name="treatment" maxlength="100" required></div>
        <div class="field"><label for="site">${t('experiments.site')} <span class="muted">${t('common.optional')}</span></label><input id="site" name="site" maxlength="100"></div></div>
      ${selectField(t('experiments.rule'), 'experiment-rule', rulesOptions, 'ruleId')}
      <div class="trial-dates">
        <div class="fields two">
          <div class="field"><label for="start">${t('experiments.start')}</label><input type="date" id="start" name="start" value="${today}" max="9999-12-30" required></div>
          <div class="field" id="duration-field"><label for="duration-months">${t('experiments.months')}</label><input type="number" id="duration-months" min="1" step="1" value="${defaultTrialMonths}" required></div>
        </div>
        <div class="field"><label for="end">${t('experiments.end')}</label><input type="date" id="end" name="end" value="${addMonths(today, defaultTrialMonths)}" max="9999-12-31" readonly></div>
        <label class="check"><input type="checkbox" id="manual-end"> ${t('experiments.manualEnd')}</label>
      </div>
      <div class="field"><label for="labels">${t('experiments.plantIds')}</label><textarea id="labels" name="labels" required aria-describedby="plant-hint" placeholder="M-01&#10;M-02&#10;M-03"></textarea><small id="plant-hint">${t('experiments.plantHint')}</small></div>
    </div>${actions(t('experiments.create'))}</form></section>
    <section class="panel form-box"><h2>${t('experiments.registered')}</h2>
    ${experiments.length ? `<ul class="workspace-list">${experiments.map(experiment => {
      const rule = findRule(experiment.rule_id);
      const status = today < experiment.start ? 'planned' : today > experiment.end ? 'ended' : 'active';
      return `<li><div class="split"><strong>${esc(experiment.name)}</strong><span class="pill ${status === 'ended' ? 'closed' : ''}">${t('experiments.' + status)}</span></div>
        <small>${esc(findType(rule.type_id).name)} · v${rule.version} · ${t('experiments.plantCount', { count: plants.filter(plant => plant.experiment_id === experiment.id).length })}</small><br>
        <small>${formatDate(experiment.start)} – ${formatDate(experiment.end)}</small>${experiment.site ? '<br><small>' + esc(experiment.site) + '</small>' : ''}
        <div><button class="link-button" data-enter="${esc(experiment.id)}">${t('experiments.record')}</button></div></li>`;
    }).join('')}</ul>` : `<p class="muted small">${t('experiments.none')}</p>`}
    </section></div>`;
}
function actions(label) {
  return `<div class="form-actions"><button class="button" type="submit">${label}</button><span class="form-message" role="alert"></span></div>`;
}
function guideEditor(value, name, index) {
  const guide = readGuide(value);
  return `<fieldset class="guide-editor">
    <legend id="guide-name-${index}">${esc(name)}</legend>
    ${guide.legacy ? `<p class="hint">${t('guide.legacyEdit')}</p>` : ''}
    ${guideKeys.map(key => {
      const id = 'guide-' + index + '-' + key;
      return `<div class="guide-field field"><label for="${id}">${key === 'method' ? '' : '<b>' + key + '</b> '}${t('guide.' + key)}</label>
        <textarea id="${id}" name="${id}" rows="2" maxlength="400" required>${esc(guide[key] ?? '')}</textarea></div>`;
    }).join('')}
  </fieldset>`;
}

function types() {
  const { types, rules } = data();
  const rule = rules.find(item => item.type_id === editingRule);
  const template = selectedTemplate && templateText(selectedTemplate);
  const weights = selectedTemplate?.weights ?? rule?.weights ?? [33.33, 33.33, 33.34];
  const rubrics = template?.rubrics ?? rule?.rubrics ?? localDefaultRubrics();
  const names = template?.measures ?? measureLabels(rule);
  return heading(t('title.types'),
    `<a class="button secondary" href="#templates">${t('types.browse')}</a>`) +
    `<div class="grid-forms"><section class="panel form-box"><h2>${rule ? t('types.newVersionFor', { name: esc(findType(editingRule).name) }) : t('types.new')}</h2>
    <form id="rules-form"><div class="fields">
    ${template ? `<p class="notice template-notice">${t('types.fromTemplate', { name: esc(template.name) })}</p>` : ''}
    ${rule ? `<p class="hint">${t('types.savesAs', { version: rule.version + 1 })}</p>` :
      `<div class="field"><label for="type-name">${t('types.name')}</label><input id="type-name" name="name" maxlength="100" required value="${esc(template?.name)}"></div>`}
    <div><h3>${t('types.measureNames')}</h3>
      <div class="fields three">${criteria.map((_, i) => `<div class="field"><label for="label-${i}">${t('types.measureN', { n: i + 1 })}</label><input id="label-${i}" name="label-${i}" maxlength="${maxMeasureName}" required value="${esc(names[i])}"></div>`).join('')}</div></div>
    <div><div class="split"><h3>${t('types.weights')}</h3><span id="weight-total" class="small muted">${t('types.total', { total: 100 })}</span></div>
      <div class="fields three">${criteria.map((_, i) => `<div class="field"><label for="weight-${i}">${t('types.weightLabel', { name: esc(names[i]) })}</label><input type="number" id="weight-${i}" name="weight-${i}" min="0" max="100" step="0.01" required value="${weights[i]}"></div>`).join('')}</div></div>
    <div class="field"><label for="tolerance">${t('types.tolerance')}</label><input type="number" id="tolerance" name="tolerance" min="0" max="100" step="0.1" value="${rule?.tolerance ?? 10}" required></div>
    <div><h3>${t('types.guides')}</h3><p class="hint">${t('types.guidesHint')}</p></div>
    ${rubrics.map((guide, i) => guideEditor(guide, names[i], i)).join('')}
    </div>${actions(rule ? t('types.saveVersion') : t('types.create'))}${(rule || selectedTemplate) ? `<a class="link-button" href="#types">${t('common.cancel')}</a>` : ''}</form></section>
    <section class="panel form-box"><h2>${t('types.configured')}</h2>
    ${types.length ? `<ul class="workspace-list">${types.map(type => {
      const versions = rules.filter(rule => rule.type_id === type.id);
      return `<li><div class="split"><strong>${esc(type.name)}</strong><span class="pill">v${versions[0].version}</span></div>
        <small>${versions[0].weights.map((weight, i) => esc(measureLabels(versions[0])[i]) + ' ' + weight + '%').join(' · ')}</small>
        <div><button class="link-button" data-rule="${esc(type.id)}">${t('types.newVersion')}</button></div></li>`;
    }).join('')}</ul>` : `<p class="muted small">${t('types.none')}</p>`}</section></div>`;
}

function templates() {
  return heading(t('title.templates')) +
    `<section aria-label="${t('templates.region')}">
    <div class="template-grid">${cropTemplates.map(template => {
      const text = templateText(template);
      return `<article class="panel template">
      <div><h2>${esc(text.name)}</h2>${text.name !== text.otherName ? `<p class="muted small" lang="${lang === 'id' ? 'en' : 'id'}">${esc(text.otherName)}</p>` : ''}</div>
      <dl>${text.measures.map((measure, index) => `<div><dt>${esc(measure)}</dt><dd>${template.weights[index]}%</dd></div>`).join('')}</dl>
      <a class="button secondary" href="#types?template=${template.id}" aria-label="${t('start.useTemplate', { name: esc(text.name) })}">${t('templates.use')}</a>
    </article>`;
    }).join('')}</div>
    <p class="footnote">${t('templates.source')} <a class="link-button" href="${bintanCropSource}" target="_blank" rel="noopener noreferrer">${t('templates.sourceLink')}</a></p>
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
  end.setCustomValidity(manual && end.value && end.value <= start.value ? t('errors.dates_order') : '');
  months.setCustomValidity(!manual && validDate(start.value) && months.valueAsNumber > 0 &&
    Number.isInteger(months.valueAsNumber) && !end.value ? t('experiments.durationRange') : '');
}

function team() {
  return heading(t('team.title')) +
    `<div class="grid-forms"><section class="panel form-box"><h2>${t('team.register')}</h2><form id="team-form">
    <div class="field"><label for="email">${t('team.email')}</label><input id="email" type="email" name="email" required maxlength="254"></div>
    <p class="footnote">${t('team.siteNote')}</p>
    ${actions(t('team.submit'))}</form></section>
    <section class="panel form-box"><h2>${t('team.accounts')}</h2>
    ${data().members.length ? '<ul class="workspace-list">' + data().members.map(row => `<li><strong>${esc(row.email)}</strong><small>${row.role === 'admin' ? t('team.admin') : t('team.staff')}</small></li>`).join('') + '</ul>' :
      `<p class="muted small">${t('team.none')}</p>`}</section></div>`;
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
  if (event.target.id.startsWith('label-')) {
    const index = event.target.id.slice(6);
    const name = event.target.value.trim() || t('types.measureN', { n: Number(index) + 1 });
    document.querySelector('#guide-name-' + index).textContent = name;
    document.querySelector('label[for="weight-' + index + '"]').textContent = t('types.weightLabel', { name });
  }
  if (!event.target.id.startsWith('weight-')) return;
  const total = criteria.reduce((sum, _, i) => sum + Math.round(Number(document.querySelector('#weight-' + i).value) * 100), 0);
  document.querySelector('#weight-total').textContent = t('types.total', { total: total / 100 });
});
root.addEventListener('change', event => {
  const field = event.target;
  if (field.id === 'manual-end') {
    updateTrialDates(field.form);
    return;
  }
});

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
      if (weights.reduce((sum, weight) => sum + Math.round(weight * 100), 0) !== 10000) throw new Error(t('errors.weights_total'));
      const rubrics = criteria.map((_, i) => Object.fromEntries(
        guideKeys.map(key => [key, text('guide-' + i + '-' + key)])));
      if (rubrics.some(guide => Object.values(guide).some(value => !value))) throw new Error(t('errors.guide_incomplete'));
      if (!editingRule && !text('name')) throw new Error(t('errors.type_name'));
      const labels = criteria.map((_, index) => text('label-' + index));
      if (labels.some(label => !label || label.length > maxMeasureName)) throw new Error(t('errors.measure_names', { max: maxMeasureName }));
      path = 'rules';
      body = { typeId: editingRule, name: text('name'), weights, rubrics, labels, tolerance: Number(text('tolerance')) };
      success = editingRule ? t('notice.ruleSaved') : t('notice.typeCreated');
    } else if (form.id === 'experiment-form') {
      const labels = text('labels').split(/\r?\n/).map(label => label.trim()).filter(Boolean);
      if (!labels.length || labels.length > 150 || labels.some(label => label.length > 40)) throw new Error(t('errors.plant_count'));
      if (new Set(labels.map(label => label.toLowerCase())).size !== labels.length) throw new Error(t('errors.plant_unique'));
      if (!text('name') || !text('treatment')) throw new Error(t('errors.experiment_fields'));
      if (experimentDateError(text('start'), text('end'))) throw new Error(t(validDate(text('start')) && validDate(text('end')) ? 'errors.dates_order' : 'errors.dates_invalid'));
      path = 'experiments';
      body = { name: text('name'), treatment: text('treatment'), site: text('site'), ruleId: text('ruleId'), start: text('start'), end: text('end'), labels };
      success = t('notice.experimentSaved');
    } else if (form.id === 'assessment-form') {
      const rule = findRule(findExperiment(entryExperiment).rule_id);
      const scores = criteria.map((_, index) => fields.has('score-' + index) ? Number(text('score-' + index)) : null);
      if (!scores.some((score, index) => score !== null && rule.weights[index] > 0)) throw new Error(t('errors.score_required'));
      path = 'assessments';
      body = { scoreScale: 100, plantId: text('plantId'), stage: text('stage'), observed: text('observed'), notes: text('notes'), scores };
      success = t('notice.assessmentSaved', { label: data().plants.find(plant => plant.id === body.plantId).label });
    } else {
      path = 'members';
      body = { email: text('email').toLowerCase() };
      success = t('notice.staffSaved');
    }
    await request(path, body);
    try { workspace = await request('state'); }
    catch (error) {
      notice = t('common.reload', { message: success });
      render();
      return;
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
    notice = success;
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
  announcer.textContent = titles()[view];
});

setLang(lang);
document.querySelector('.skip').textContent = t('app.skip');
load();
