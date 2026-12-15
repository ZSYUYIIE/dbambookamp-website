## ADDED Requirements

### Requirement: Consistent Results after a shared update
Results SHALL calculate its chart, progress and verdict from records that match the revision of the workspace summary. It SHALL refresh a view whose responses carry different revisions. If it cannot load a consistent view, it SHALL offer a retry and withhold the verdict.

#### Scenario: Delayed records after a correction
- **WHEN** a response with old scores arrives after a refreshed summary has reported a newer revision
- **THEN** Results discards the old response and calculates the verdict once it has records for the current revision

#### Scenario: Records cannot be refreshed
- **WHEN** Results detects a revision mismatch and the follow-up request fails
- **THEN** it offers a retry without presenting a verdict from the mismatched records
