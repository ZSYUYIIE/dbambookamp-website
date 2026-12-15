## ADDED Requirements

### Requirement: Persistent score drafts
The scoring form SHALL persist unsent dates, scores, N/A selections and notes for each signed-in user, rule, plant, growth stage and assessment. It SHALL restore both new assessments and corrections after navigation or refresh in the same browser. Drafts SHALL remain separate from submitted records and SHALL NOT submit automatically.

#### Scenario: Change plant before saving
- **WHEN** a person types zero, marks a measure N/A, adds notes and visits another plant before returning
- **THEN** the original draft is restored with zero, N/A and notes intact

#### Scenario: Failed save
- **WHEN** a save fails because the connection is lost
- **THEN** the draft remains available for retry after reconnecting

#### Scenario: Explicit discard
- **WHEN** a person confirms discarding a correction draft
- **THEN** the draft is removed and the submitted score is unchanged

#### Scenario: Submitted score changed
- **WHEN** a restored draft was based on a different submitted score
- **THEN** the form shows the current saved values and requires acknowledgment before replacement

### Requirement: Consistent grades and completion navigation
Submitted score views and spreadsheet exports SHALL use the same unrounded grade bands as results. A completed growth stage SHALL link to results for its crop, stage and scoring version.

#### Scenario: Completed stage
- **WHEN** staff submit the final unscored plant at a stage
- **THEN** the submitted score includes grades and a link to the corresponding results
