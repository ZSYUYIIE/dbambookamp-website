// What the screens load: a summary of the workspace, then plants and scores per experiment.
import { fixedAdmins, pendingRequests } from "./access.js";
import { first, parseColumns, query, readVersion } from "./db.js";
import { problem } from "./http.js";
import { stages } from "./model.js";
import { scoreColumns } from "./scores.js";

// Scored plants per experiment and stage, and plants per experiment. Scoring shows the whole
// team's progress, so everyone gets the team's counts; staff also get their own, for Results,
// which shows them only the scores they entered. One copy per version is kept for as long as
// this Worker instance lives, so unchanged data is not counted again.
let tallies = { version: -1, plantCounts: null, scored: new Map() };

async function tally(db, version, viewer) {
  if (tallies.version !== version) tallies = { version, plantCounts: null, scored: new Map() };
  if (!tallies.plantCounts) {
    const planted = await query(
      db,
      "SELECT experiment_id, COUNT(*) AS plants FROM plants GROUP BY experiment_id",
    );
    tallies.plantCounts = Object.fromEntries(planted.map((row) => [row.experiment_id, row.plants]));
  }
  const count = async (author) => {
    if (!tallies.scored.has(author)) {
      const scored = await query(
        db,
        `SELECT p.experiment_id, a.stage, COUNT(*) AS done
         FROM assessments a JOIN plants p ON p.id = a.plant_id
         ${author ? "WHERE a.author = ?" : ""}
         GROUP BY p.experiment_id, a.stage`,
        ...(author ? [author] : []),
      );
      tallies.scored.set(author, scored);
    }
    return tallies.scored.get(author);
  };
  return {
    plantCounts: tallies.plantCounts,
    scored: await count(""),
    own: viewer.role === "admin" ? null : await count(viewer.email),
  };
}

const byStage = (rows) => {
  const progress = {};
  for (const row of rows) (progress[row.experiment_id] ??= {})[row.stage] = row.done;
  return progress;
};

// GET /api/state: the workspace without plants and scores.
export async function state(db, viewer, env) {
  const admin = viewer.role === "admin";
  const version = await readVersion(db);
  const [types, rules, experiments, members, requests, backup, counts] = await Promise.all([
    query(db, "SELECT * FROM plant_types ORDER BY name"),
    query(db, "SELECT * FROM rules ORDER BY version DESC"),
    query(
      db,
      `SELECT e.*, COALESCE(g.name, '') AS comparison_group
               FROM experiments e LEFT JOIN experiment_comparison_groups g ON g.experiment_id = e.id
               ORDER BY e.start DESC, e.name`,
    ),
    admin ? query(db, "SELECT * FROM members ORDER BY email") : [],
    admin ? pendingRequests(db) : [],
    admin ? first(db, "SELECT value FROM settings WHERE key = 'last_full_backup'") : null,
    tally(db, version, viewer),
  ]);

  const fixed = fixedAdmins(env);
  for (const member of members) {
    member.fixed = fixed.includes(member.email.toLowerCase());
    member.role = member.fixed ? "admin" : "staff";
  }

  return {
    version,
    viewer,
    types,
    rules: parseColumns(rules, ["weights", "rubrics", "labels"]),
    experiments,
    members,
    requests,
    backup: backup ? JSON.parse(backup.value) : null,
    progress: byStage(counts.scored),
    ...(counts.own && { ownProgress: byStage(counts.own) }),
    plantCounts: counts.plantCounts,
    hasScores: (counts.own ?? counts.scored).length > 0,
  };
}

// GET /api/records: plants and scores for some experiments, optionally one growth stage.
// ?all=1 returns everything, for an administrator's download.
export async function records(db, viewer, url) {
  const admin = viewer.role === "admin";
  const version = await readVersion(db);
  const all = url.searchParams.get("all") === "1";
  if (all && !admin) problem("admin_only", "Administrator access is required.", 403);
  const ids = [...new Set(url.searchParams.getAll("experiment"))];
  if (!all && (!ids.length || ids.length > 50)) {
    problem("bad_request", "Choose between 1 and 50 experiments.");
  }
  const stage = url.searchParams.get("stage");
  if (stage && !stages.includes(stage)) problem("stage_invalid", "Choose a growth stage.");

  const within = all ? "1 = 1" : "p.experiment_id IN (" + ids.map(() => "?").join(", ") + ")";
  const withinValues = all ? [] : ids;
  // Staff see only the scores they entered.
  const scoreFilter =
    within + (stage ? " AND a.stage = ?" : "") + (admin ? "" : " AND a.author = ?");
  const scoreValues = [
    ...withinValues,
    ...(stage ? [stage] : []),
    ...(admin ? [] : [viewer.email]),
  ];

  const [plants, assessments, scoredElsewhere] = await Promise.all([
    query(db, "SELECT p.* FROM plants p WHERE " + within + " ORDER BY p.label", ...withinValues),
    query(
      db,
      "SELECT " +
        scoreColumns(viewer) +
        " FROM assessments a JOIN plants p ON p.id = a.plant_id WHERE " +
        scoreFilter,
      ...scoreValues,
    ),
    admin
      ? []
      : query(
          db,
          `SELECT a.plant_id, a.stage, p.experiment_id
       FROM assessments a JOIN plants p ON p.id = a.plant_id
       WHERE ${within}${stage ? " AND a.stage = ?" : ""} AND a.author <> ?`,
          ...scoreValues,
        ),
  ]);
  return { version, plants, assessments: parseColumns(assessments, ["scores"]), scoredElsewhere };
}
