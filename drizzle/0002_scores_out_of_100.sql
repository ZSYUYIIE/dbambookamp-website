-- Preserve historical precision and NULL (N/A). New submissions are whole numbers.
ALTER TABLE assessments ADD COLUMN score_scale INTEGER NOT NULL DEFAULT 10 CHECK (score_scale IN (10, 100));
--> statement-breakpoint
UPDATE assessments
SET scores = json_array(
  json_extract(scores, '$[0]') * 10,
  json_extract(scores, '$[1]') * 10,
  json_extract(scores, '$[2]') * 10
), score_scale = 100
WHERE score_scale = 10;
