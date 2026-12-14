## ADDED Requirements

### Requirement: First crop setup
An administrator without scoring rules SHALL be able to open each crop template or start a custom crop from analysis.

#### Scenario: Start from a template
- **WHEN** the administrator selects a template
- **THEN** the editable plant type form opens and no record is created until the administrator saves

### Requirement: Comparison context
Analysis SHALL identify the selected crop and stage and show how many plants still need scoring.

#### Scenario: Compare two weighted means
- **WHEN** at least two treatments have applicable scores
- **THEN** the summary names the two highest treatments and explains the gap in relation to the rule tolerance

#### Scenario: Start a trial under a specific rule
- **WHEN** the chosen rule has no experiments and the administrator selects Create experiment
- **THEN** the experiment form preselects that rule
