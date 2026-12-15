import { summarize, weighted, compareTop } from "./model.js";
import { plantsFor } from "./data.js";

export function compareTreatments(data, rule, stage, measure = -1) {
  return data.experiments
    .filter((e) => e.rule_id === rule.id)
    .map((experiment) => {
      const plants = plantsFor(data, experiment.id);
      const ids = new Set(plants.map((p) => p.id));
      const records = data.assessments.filter(
        (row) => row.stage === stage && ids.has(row.plant_id),
      );
      const scores = records
        .map((row) => (measure === -1 ? weighted(row.scores, rule.weights) : row.scores[measure]))
        .filter((score) => Number.isFinite(score));
      return {
        ...experiment,
        total: plants.length,
        assessed: records.length,
        ...summarize(scores),
      };
    })
    .sort((a, b) => (b.mean ?? -Infinity) - (a.mean ?? -Infinity) || a.name.localeCompare(b.name));
}

export function treatmentVerdict(rows) {
  const ranked = rows.filter((row) => row.n);
  const result = compareTop(ranked[0], ranked[1]);
  if (result.reason === "winner" && rows.some((row) => row.assessed < row.total || !row.n)) {
    return { ...result, reason: "incomplete" };
  }
  return result;
}
