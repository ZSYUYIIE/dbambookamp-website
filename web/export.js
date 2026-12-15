import { criteria, measureNames, weighted, grade, shownScore, stages } from "./model.js";
import { ruleOf, typeOfRule } from "./data.js";
import { t } from "./i18n.js";

export const backupAge = (data, now = Date.now()) => {
  const saved = Date.parse(data.backup?.at);
  return Number.isFinite(saved) ? Math.max(0, Math.floor((now - saved) / 86_400_000)) : null;
};

// Admins are reminded once there are scores and no copy from the last 30 days.
export const backupDue = (data, now = Date.now()) => {
  if (data.viewer.role !== "admin" || !(data.hasScores || data.experiments?.length)) return false;
  const age = backupAge(data, now);
  return age === null || age >= 30;
};

const cell = (value) => {
  const text = value === null || value === undefined ? "" : String(value);
  // A leading = + - @ would run as a formula in a spreadsheet.
  const safe = /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
  return /[",\r\n]/.test(safe) ? '"' + safe.replace(/"/g, '""') + '"' : safe;
};

// One row per score, in the interface language, readable without the app.
export function scoresCsv(data) {
  const header = [
    t("export.crop"),
    t("export.version"),
    t("export.experiment"),
    t("export.treatment"),
    t("export.site"),
    t("export.start"),
    t("export.end"),
    t("export.plant"),
    t("export.stage"),
    t("export.observed"),
    ...criteria.map((name) => t("measure." + name)),
    t("export.weighted"),
    t("export.notes"),
    t("export.author"),
    t("export.recorded"),
    ...criteria.map((name) => t("export.measureNote", { measure: t("measure." + name) })),
    t("export.grade"),
    ...criteria.map((name) => t("export.gradeOf", { measure: t("measure." + name) })),
    t("experiments.group"),
  ];
  const plants = new Map(data.plants.map((plant) => [plant.id, plant]));
  const experiments = new Map(data.experiments.map((experiment) => [experiment.id, experiment]));
  const rows = [];
  const order = new Map(); // each row's stage, for sorting in growth order
  for (const row of data.assessments) {
    const plant = plants.get(row.plant_id);
    const experiment = plant && experiments.get(plant.experiment_id);
    if (!experiment) continue;
    const rule = ruleOf(data, experiment);
    const type = typeOfRule(data, rule);
    const score = rule ? weighted(row.scores, rule.weights) : null;
    const notes = measureNames(rule);
    const line = [
      type?.name,
      rule?.version,
      experiment.name,
      experiment.treatment,
      experiment.site,
      experiment.start,
      experiment.end,
      plant.label,
      t("stage." + row.stage),
      row.observed,
      ...row.scores.map((value) => (value === null ? "N/A" : value)),
      // Rounded without crossing a grade line, so the number and grade columns agree.
      score === null || Number.isNaN(score) ? "" : shownScore(score),
      row.notes,
      row.author,
      row.recorded,
      ...criteria.map((name, index) => (notes[index] === name ? "" : notes[index])),
      grade(score),
      ...row.scores.map(grade),
      experiment.comparison_group,
    ];
    order.set(line, stages.indexOf(row.stage));
    rows.push(line);
  }
  // Crop, experiment and plant, then stages in growth order.
  const text = (a, b, i) =>
    String(a[i] ?? "").localeCompare(String(b[i] ?? ""), undefined, { numeric: true });
  rows.sort(
    (a, b) => text(a, b, 0) || text(a, b, 2) || text(a, b, 7) || order.get(a) - order.get(b),
  );
  // The byte-order mark tells spreadsheet apps the file is UTF-8.
  return "﻿" + [header, ...rows].map((line) => line.map(cell).join(",")).join("\r\n") + "\r\n";
}

// Everything the administrator can see, for a developer to restore if the hosting is lost.
export function fullBackup(data) {
  const { types, rules, experiments, plants, assessments, members } = data;
  const groups = experiments.flatMap((experiment) =>
    experiment.comparison_group
      ? [{ experiment_id: experiment.id, name: experiment.comparison_group }]
      : [],
  );
  return JSON.stringify(
    {
      app: "DBamboo Kamp Experiment",
      exported: new Date().toISOString(),
      exportedBy: data.viewer.email,
      tables: {
        plant_types: types,
        rules,
        experiments: experiments.map(({ comparison_group, ...experiment }) => experiment),
        experiment_comparison_groups: groups,
        plants,
        assessments,
        members,
      },
    },
    null,
    2,
  );
}

export function downloadFile(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
