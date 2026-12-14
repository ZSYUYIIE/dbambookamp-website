# Analysis Specification

## Purpose

Help the farm compare treatments using a consistent basis.

## Requirements

### Requirement: Comparable groups
Analysis SHALL group experiments by crop, scoring rule version and growth stage. It SHALL rank rounded weighted means and show sample size, sample standard deviation and a 95% t interval when at least two plants are scored.

#### Scenario: One observation
- **WHEN** an experiment has a single scored plant at the selected stage
- **THEN** its mean and count are shown and its standard deviation and interval are unavailable

### Requirement: Practical tolerance
The system SHALL compare the two highest unrounded means against the rule's configurable point tolerance, independently of measured variation.

#### Scenario: Exact threshold
- **WHEN** the two highest means are 85 and 75 and tolerance is 10 points
- **THEN** the gap is within tolerance and the practical result is inconclusive

### Requirement: Inspect individual criteria
Administrators SHALL be able to switch from weighted rankings to production, trunk or leaf means for the same comparison group. Criterion views SHALL use the 0–100 scale and exclude N/A from the sample size, mean, SD and interval. Practical tolerance applies only to weighted comparisons.

#### Scenario: Missing production
- **WHEN** one of three registered plants has a production score of 80, one has N/A and one has no assessment
- **THEN** the production view shows 80 out of 100, one scored plant, one N/A and one pending assessment

#### Scenario: Continue scoring
- **WHEN** an administrator selects Score next on a partially assessed experiment
- **THEN** score entry opens at the selected stage for an unassessed plant in that experiment

### Requirement: Plant details
Administrators SHALL be able to search for a plant within an experiment and inspect the selected stage without losing their comparison filters.

#### Scenario: Inspect a scored plant
- **WHEN** an administrator opens a plant with a recorded assessment
- **THEN** the details show the date, individual scores, weighted score and any notes

#### Scenario: Inspect a pending plant
- **WHEN** an administrator selects a pending plant and chooses to score it
- **THEN** the form opens with that experiment, plant and stage selected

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

### Requirement: Default growth stage
Until the user selects a growth stage, analysis SHALL show the latest stage, in growing order, that has scores for the selected plant type and rule version, or Baseline when none has scores. A stage the user selects SHALL stay selected until the plant type or rule version changes.

#### Scenario: Scores arrive after opening analysis
- **WHEN** an administrator opens analysis on an empty workspace, then scores plants at Vegetative and returns to analysis
- **THEN** analysis shows Vegetative with those scores

#### Scenario: User choice is kept
- **WHEN** an administrator selects Baseline and new scores are saved at Harvest
- **THEN** analysis still shows Baseline
