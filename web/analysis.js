import { summarize, weighted, compareTop } from "./model.js";
import { plantsFor } from "./data.js";

export const unassignedGroup = "unassigned";

export function comparisonGroupKey(name) {
  const normalized = name?.trim().replace(/\s+/g, " ").toLowerCase();
  return normalized ? "group:" + normalized : unassignedGroup;
}

export function comparisonGroups(experiments) {
  const groups = new Map();
  for (const experiment of experiments) {
    const key = comparisonGroupKey(experiment.comparison_group);
    if (!groups.has(key)) groups.set(key, { key, name: experiment.comparison_group, count: 0 });
    groups.get(key).count++;
  }
  return [...groups.values()].sort((a, b) => {
    if (a.key === unassignedGroup) return 1;
    if (b.key === unassignedGroup) return -1;
    return a.name.localeCompare(b.name);
  });
}

export function compareTreatments(data, rule, stage, measure = -1, group = unassignedGroup) {
  const experiments = data.experiments.filter(
    (experiment) =>
      experiment.rule_id === rule.id && comparisonGroupKey(experiment.comparison_group) === group,
  );
  const rows = experiments.map((experiment) => {
    const plants = plantsFor(data, experiment.id);
    const ids = new Set(plants.map((p) => p.id));
    const records = data.assessments.filter((row) => row.stage === stage && ids.has(row.plant_id));
    const scores = records
      .map((row) => (measure === -1 ? weighted(row.scores, rule.weights) : row.scores[measure]))
      .filter((score) => Number.isFinite(score));
    return {
      ...experiment,
      total: plants.length,
      assessed: records.length,
      ...summarize(scores),
    };
  });
  return rows.sort((a, b) => {
    if (group !== unassignedGroup && a.mean !== b.mean)
      return (b.mean ?? -Infinity) - (a.mean ?? -Infinity);
    return a.name.localeCompare(b.name);
  });
}

export function treatmentVerdict(rows) {
  const ranked = rows.filter((row) => row.n);
  const result = compareTop(ranked[0], ranked[1]);
  if (result.reason === "winner" && rows.some((row) => row.assessed < row.total || !row.n)) {
    return { ...result, reason: "incomplete" };
  }
  return result;
}
