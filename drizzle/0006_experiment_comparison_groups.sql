CREATE TABLE experiment_comparison_groups (
  experiment_id TEXT PRIMARY KEY REFERENCES experiments(id) ON DELETE CASCADE,
  name TEXT NOT NULL
);
