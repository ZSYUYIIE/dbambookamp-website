import { stages } from "./model.js";

// Plain lookups over the workspace summary from /api/state and the records loaded so far.
export const rulesFor = (data, typeId) =>
  data.rules.filter((rule) => rule.type_id === typeId).sort((a, b) => b.version - a.version);
export const latestRule = (data, typeId) => rulesFor(data, typeId)[0];
export const ruleOf = (data, experiment) =>
  data.rules.find((rule) => rule.id === experiment.rule_id);
export const typeOfRule = (data, rule) => data.types.find((type) => type.id === rule?.type_id);
export const experimentsFor = (data, typeId) => {
  const ids = new Set(rulesFor(data, typeId).map((rule) => rule.id));
  return data.experiments.filter((experiment) => ids.has(experiment.rule_id));
};
export const plantsFor = (data, experimentId) =>
  data.plants.filter((plant) => plant.experiment_id === experimentId);
export const scoredAt = (data, stage) =>
  new Set(data.assessments.filter((row) => row.stage === stage).map((row) => row.plant_id));
export const ruleInUse = (data, ruleId) =>
  data.experiments.some((experiment) => experiment.rule_id === ruleId);

// Plants and scores arrive per experiment (mergeRecords below); counts come with the summary.
export const plantCount = (data, experimentId) => data.plantCounts?.[experimentId] || 0;

// Progress for each growth stage of one experiment.
export function stageProgress(data, experimentId) {
  const done = data.progress?.[experimentId] || {};
  const total = plantCount(data, experimentId);
  return stages.map((stage) => ({ stage, done: done[stage] || 0, total }));
}

// Stages with at least one score in any of these experiments. Staff see Results for the
// scores they entered, so their own counts decide.
export const observedStages = (data, experimentIds) =>
  new Set(
    experimentIds.flatMap((id) =>
      Object.entries((data.ownProgress ?? data.progress)?.[id] || {})
        .filter(([, done]) => done > 0)
        .map(([stage]) => stage),
    ),
  );

export const isLoaded = (data, experimentId, stage) =>
  Boolean(data.loaded?.[experimentId] || (stage && data.loaded?.[experimentId + "@" + stage]));

export const sameViewer = (a, b) => a?.email === b?.email && a?.role === b?.role;

// Load all missing batches before publishing any of them. A comparison can span many requests.
export async function recordsAtVersion(data, ids, stage, read) {
  const missing = ids.filter((id) => !isLoaded(data, id, stage));
  const batches = [];
  for (let start = 0; start < missing.length; start += 50) {
    const batch = missing.slice(start, start + 50);
    const query = new URLSearchParams(batch.map((id) => ["experiment", id]));
    if (stage) query.set("stage", stage);
    const result = await read("records?" + query);
    if (result.version !== data.version) return null;
    batches.push([batch, result]);
  }
  return batches;
}

// A new summary keeps the loaded records only if nothing changed since they were loaded.
export function withSummary(data, summary) {
  if (data && sameViewer(data.viewer, summary.viewer)) {
    if (data.version > summary.version) return data;
    if (data.version === summary.version) return { ...data, ...summary };
  }
  return { ...summary, plants: [], assessments: [], scoredElsewhere: [], loaded: {} };
}

// Adds records from /api/records, replacing what was loaded for those experiments (and stage).
export function mergeRecords(data, experimentIds, stage, result) {
  const replaced = new Set(experimentIds);
  const loaded = { ...data.loaded };
  for (const id of experimentIds) loaded[stage ? id + "@" + stage : id] = true;
  return {
    ...data,
    loaded,
    plants: data.plants.filter((plant) => !replaced.has(plant.experiment_id)).concat(result.plants),
    scoredElsewhere: (data.scoredElsewhere ?? [])
      .filter((row) => !replaced.has(row.experiment_id) || (stage && row.stage !== stage))
      .concat(result.scoredElsewhere ?? []),
    assessments: data.assessments
      .filter((row) => !replaced.has(row.experiment_id) || (stage && row.stage !== stage))
      .concat(result.assessments),
  };
}

// Applies a saved, corrected or deleted score without reloading everything.
export function applyScore(data, result) {
  const changed = result.deleted || result.assessment?.id;
  const before = data.assessments.find((row) => row.id === changed);
  let assessments = data.assessments.filter((row) => row.id !== changed);
  // The team's counts, and for staff their own: a score staff change is always theirs.
  let progress = data.progress;
  let ownProgress = data.ownProgress;
  const shift = (row, by) => {
    const moved = (counts) => {
      const stagesDone = { ...counts?.[row.experiment_id] };
      stagesDone[row.stage] = Math.max(0, (stagesDone[row.stage] || 0) + by);
      return { ...counts, [row.experiment_id]: stagesDone };
    };
    progress = moved(progress);
    if (ownProgress) ownProgress = moved(ownProgress);
  };
  if (before) shift(before, -1);
  if (result.assessment) {
    assessments = assessments.concat(result.assessment);
    shift(result.assessment, 1);
  }
  // If someone else saved in between, keep the old version so the next summary reloads records.
  const version = result.version === data.version + 1 ? result.version : data.version;
  return {
    ...data,
    assessments,
    progress,
    ...(ownProgress && { ownProgress }),
    version,
    hasScores: data.hasScores || Boolean(result.assessment),
  };
}

// Applies a renamed plant without reloading everything.
export function applyPlant(data, result) {
  const plants = data.plants.map((plant) =>
    plant.id === result.plant.id ? { ...plant, label: result.plant.label } : plant,
  );
  const version = result.version === data.version + 1 ? result.version : data.version;
  return { ...data, plants, version };
}

// The stage staff are most likely working on: the latest one with scores, or the first.
export function currentStage(data, experimentId) {
  const progress = stageProgress(data, experimentId);
  return (
    [...progress].reverse().find((row) => row.done > 0 && row.done < row.total)?.stage ||
    [...progress].reverse().find((row) => row.done > 0)?.stage ||
    stages[0]
  );
}
