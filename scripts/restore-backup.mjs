import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { guideKeys, stages, validDate } from "../web/model.js";

const text = (value) => typeof value === "string";
const required = (value) => text(value) && value.trim() !== "";
const number = Number.isFinite;
const score = (value) => value === null || (number(value) && value >= 0 && value <= 100);
const triple = (check) => (value) =>
  Array.isArray(value) && value.length === 3 && value.every(check);
const guide = (value) => text(value) || (value && guideKeys.every((key) => text(value[key])));
const json = (check) => ({
  check,
  encode: (value) => (value == null ? null : JSON.stringify(value)),
});
const fields = {
  plant_types: { id: required, name: required },
  rules: {
    id: required,
    type_id: required,
    version: (value) => Number.isSafeInteger(value) && value > 0,
    weights: json(triple((value) => number(value) && value >= 0 && value <= 100)),
    rubrics: json(triple(guide)),
    tolerance: number,
    labels: json((value) => value == null || triple(text)(value)),
  },
  experiments: {
    id: required,
    rule_id: required,
    name: required,
    treatment: required,
    site: text,
    start: validDate,
    end: validDate,
  },
  experiment_comparison_groups: { experiment_id: required, name: required },
  plants: { id: required, experiment_id: required, label: required },
  assessments: {
    id: required,
    plant_id: required,
    stage: (value) => stages.includes(value),
    observed: validDate,
    scores: json(triple(score)),
    notes: text,
    author: required,
    recorded: required,
    score_scale: (value) => value === 100,
  },
  members: {
    email: (value) => text(value) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    role: (value) => ["admin", "staff"].includes(value),
  },
};

// Fixed column names and hex-encoded UTF-8 keep the SQL independent of the contents of the backup.
function literal(value) {
  if (value === null) return "NULL";
  if (typeof value === "number") return String(value);
  return `CAST(X'${Buffer.from(value, "utf8").toString("hex")}' AS TEXT)`;
}

export function migrateRecoveryDatabase(db) {
  const journal = JSON.parse(
    readFileSync(new URL("../drizzle/meta/_journal.json", import.meta.url), "utf8"),
  );
  db.exec("PRAGMA foreign_keys = ON");
  for (const { tag } of journal.entries) {
    db.exec(readFileSync(new URL(`../drizzle/${tag}.sql`, import.meta.url), "utf8"));
  }
}

export function restoreSql(backup) {
  if (
    backup?.app !== "DBamboo Kamp Experiment" ||
    !backup.tables ||
    typeof backup.tables !== "object" ||
    Array.isArray(backup.tables)
  ) {
    throw new Error("Choose a DBamboo Kamp Experiment JSON backup.");
  }
  const tables = Object.entries(fields);
  const expectedEmpty = [...Object.keys(fields), "settings", "access_requests"];
  const existingRows = expectedEmpty.map((table) => `EXISTS (SELECT 1 FROM ${table})`).join(" OR ");
  const statements = [
    `INSERT INTO settings (key, value) SELECT 'version', CASE WHEN ${existingRows} THEN NULL ELSE '1' END;`,
  ];
  for (const [table, schema] of tables) {
    const rows =
      table === "experiment_comparison_groups" && !(table in backup.tables)
        ? []
        : backup.tables[table];
    if (!Array.isArray(rows)) throw new Error(`Backup table ${table} must be a list.`);
    for (const [index, row] of rows.entries()) {
      const values = Object.entries(schema).map(([column, field]) => {
        const value = row?.[column];
        const check = typeof field === "function" ? field : field.check;
        if (!check(value)) throw new Error(`Invalid ${table}.${column} in row ${index + 1}.`);
        return literal(field.encode ? field.encode(value) : value);
      });
      statements.push(
        `INSERT INTO ${table} (${Object.keys(schema).join(", ")}) VALUES (${values.join(", ")});`,
      );
    }
  }

  // Prove all records fit the current constraints, including references and uniqueness,
  // before writing an import file or touching the intended target database.
  const db = new DatabaseSync(":memory:");
  try {
    migrateRecoveryDatabase(db);
    db.exec("BEGIN");
    for (const statement of statements) db.exec(statement);
    db.exec("COMMIT");
  } catch (error) {
    throw new Error(`The backup cannot be restored: ${error.message}`);
  } finally {
    db.close();
  }
  return (
    "-- DBamboo Kamp Experiment data for a fresh, migrated database.\n" +
    statements.join("\n") +
    "\n"
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [input, output, ...extra] = process.argv.slice(2);
  try {
    if (!input || !output || extra.length) {
      throw new Error("Usage: node scripts/restore-backup.mjs <backup.json> <new-output.sql>");
    }
    const sql = restoreSql(JSON.parse(readFileSync(input, "utf8").replace(/^\uFEFF/, "")));
    writeFileSync(output, sql, { flag: "wx", mode: 0o600 });
    console.log("Backup validated. Wrote import SQL for a fresh, migrated database.");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
