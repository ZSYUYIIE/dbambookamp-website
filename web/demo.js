import { defaultRubrics } from './model.js';
import { cropTemplates } from './templates.js';

const measuresOf = id => cropTemplates.find(template => template.id === id).measures;
const types = [{ id: 'mango', name: 'Mango' }, { id: 'banana', name: 'Banana' }];
const rules = [
  { id: 'm1', type_id: 'mango', version: 1, weights: [50, 25, 25], rubrics: defaultRubrics, labels: measuresOf('mango'), tolerance: 10 },
  { id: 'b1', type_id: 'banana', version: 1, weights: [50, 20, 30], rubrics: defaultRubrics, labels: measuresOf('banana'), tolerance: 10 },
];
const groups = [
  ['a', 'Compost blend A', 'Compost blend A', 'North orchard', 'm1', '2026-03-01', '2027-02-01', 12, [8.5, 8.1, 8.1]],
  ['b', 'Mineral blend B', 'Mineral blend B', 'North orchard', 'm1', '2026-03-01', '2027-02-01', 12, [8.0, 8.1, 7.8]],
  ['c', 'Standard practice', 'Standard practice', 'North orchard', 'm1', '2026-03-01', '2027-02-01', 12, [7.1, 7.4, 7.3]],
  ['d', 'Reduced irrigation', 'Reduced irrigation', 'North orchard', 'm1', '2026-03-01', '2027-02-01', 12, [6.6, 7.1, 6.9]],
  ['e', 'Mulched beds', 'Organic mulch', 'East plot', 'b1', '2026-08-01', '2027-05-01', 6, [7.6, 7.5, 8.2]],
  ['f', 'Open beds', 'Unmulched control', 'East plot', 'b1', '2026-08-01', '2027-05-01', 6, [6.7, 7.2, 7.4]],
];
const experiments = [], plants = [], assessments = [];
for (const [id, name, treatment, site, rule_id, start, end, count, means] of groups) {
  experiments.push({ id, name, treatment, site, rule_id, start, end });
  for (let i = 0; i < count; i++) {
    const plant_id = id + i;
    plants.push({ id: plant_id, experiment_id: id, label: id.toUpperCase() + '-' + String(i + 1).padStart(2, '0') });
    const pattern = [-0.7, 0.3, 0.84, -0.36, 0.58, -0.22, -0.8, 0.11, 0.32, -0.53, 0.19, 0.28];
    const stages = rule_id === 'm1' ? [['Harvest', '2026-11-18', 0], ['Vegetative', '2026-06-14', -0.8]]
      : [['Vegetative', '2026-11-22', 0]];
    for (const [stage, observed, offset] of stages) {
      const scores = means.map((mean, j) => +(mean + offset + pattern[(i + j * 2) % pattern.length] * (id === 'd' ? 1.45 : 1)).toFixed(1));
      assessments.push({ id: plant_id + stage, plant_id, stage, observed, scores, notes: '' });
    }
  }
}
export const demoData = { viewer: { email: 'Demo administrator', role: 'admin' }, types, rules, experiments, plants, assessments, members: [] };
