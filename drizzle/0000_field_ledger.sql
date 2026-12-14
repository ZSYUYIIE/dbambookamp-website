CREATE TABLE members (email TEXT PRIMARY KEY COLLATE NOCASE, role TEXT NOT NULL CHECK(role IN ('admin','staff')));
--> statement-breakpoint
CREATE TABLE plant_types (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE);
--> statement-breakpoint
CREATE TABLE rules (
  id TEXT PRIMARY KEY, type_id TEXT NOT NULL REFERENCES plant_types(id), version INTEGER NOT NULL,
  weights TEXT NOT NULL, rubrics TEXT NOT NULL, tolerance REAL NOT NULL, UNIQUE(type_id, version)
);
--> statement-breakpoint
CREATE TABLE experiments (
  id TEXT PRIMARY KEY, rule_id TEXT NOT NULL REFERENCES rules(id), name TEXT NOT NULL,
  treatment TEXT NOT NULL, site TEXT NOT NULL, start TEXT NOT NULL, end TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE plants (
  id TEXT PRIMARY KEY, experiment_id TEXT NOT NULL REFERENCES experiments(id), label TEXT NOT NULL,
  UNIQUE(experiment_id, label)
);
--> statement-breakpoint
CREATE TABLE assessments (
  id TEXT PRIMARY KEY, plant_id TEXT NOT NULL REFERENCES plants(id), stage TEXT NOT NULL,
  observed TEXT NOT NULL, scores TEXT NOT NULL, notes TEXT NOT NULL, author TEXT NOT NULL,
  recorded TEXT NOT NULL, UNIQUE(plant_id, stage)
);
