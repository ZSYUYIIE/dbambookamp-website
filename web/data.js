import { stages } from './model.js';

// Plain lookups over the workspace records returned by /api/state.
export const rulesFor = (data, typeId) => data.rules.filter(rule => rule.type_id === typeId)
  .sort((a, b) => b.version - a.version);
export const latestRule = (data, typeId) => rulesFor(data, typeId)[0];
export const ruleOf = (data, experiment) => data.rules.find(rule => rule.id === experiment.rule_id);
export const typeOfRule = (data, rule) => data.types.find(type => type.id === rule?.type_id);
export const experimentsFor = (data, typeId) => {
  const ids = new Set(rulesFor(data, typeId).map(rule => rule.id));
  return data.experiments.filter(experiment => ids.has(experiment.rule_id));
};
export const plantsFor = (data, experimentId) => data.plants.filter(plant => plant.experiment_id === experimentId);
export const scoredAt = (data, stage) => new Set(data.assessments.filter(row => row.stage === stage).map(row => row.plant_id));
export const ruleInUse = (data, ruleId) => data.experiments.some(experiment => experiment.rule_id === ruleId);

// Progress for each growth stage of one experiment.
export function stageProgress(data, experimentId) {
  const plants = plantsFor(data, experimentId);
  const ids = new Set(plants.map(plant => plant.id));
  return stages.map(stage => {
    const done = data.assessments.filter(row => row.stage === stage && ids.has(row.plant_id)).length;
    return { stage, done, total: plants.length };
  });
}
// The stage staff are most likely working on: the latest one with scores, or the first.
export function currentStage(data, experimentId) {
  const progress = stageProgress(data, experimentId);
  return [...progress].reverse().find(row => row.done > 0 && row.done < row.total)?.stage ||
    [...progress].reverse().find(row => row.done > 0)?.stage || stages[0];
}
