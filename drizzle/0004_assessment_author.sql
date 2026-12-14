-- Staff progress counts only their own scores, which this index finds without a full scan.
CREATE INDEX assessments_author ON assessments (author);
