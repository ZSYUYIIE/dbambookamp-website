-- Plant IDs were already checked ignoring case before saving, but two people adding or renaming
-- at the same moment could still store "A-1" and "a-1" in one experiment. The database now
-- refuses that itself. Any such pair from before keeps its first plant as it is; the later one
-- gets part of its internal ID added, so it stays recognisable and can be renamed.
UPDATE plants SET label = label || ' #' || substr(id, 1, 4)
WHERE rowid NOT IN (
  SELECT MIN(rowid) FROM plants GROUP BY experiment_id, label COLLATE NOCASE
);
CREATE UNIQUE INDEX plants_label_ignore_case ON plants (experiment_id, label COLLATE NOCASE);
