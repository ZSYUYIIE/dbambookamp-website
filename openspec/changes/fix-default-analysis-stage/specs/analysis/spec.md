# Spec Delta

## ADDED Requirements

### Requirement: Default growth stage
Until the user selects a growth stage, analysis SHALL show the latest stage, in growing order, that has scores for the selected plant type and rule version, or Baseline when none has scores. A stage the user selects SHALL stay selected until the plant type or rule version changes.

#### Scenario: Scores arrive after opening analysis
- **WHEN** an administrator opens analysis on an empty workspace, then scores plants at Vegetative and returns to analysis
- **THEN** analysis shows Vegetative with those scores

#### Scenario: User choice is kept
- **WHEN** an administrator selects Baseline and new scores are saved at Harvest
- **THEN** analysis still shows Baseline
