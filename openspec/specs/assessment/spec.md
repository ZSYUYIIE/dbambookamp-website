# Assessment Specification

## Purpose

Record comparable field observations for each plant.

## Requirements

### Requirement: Field entry
Registered staff and administrators SHALL be able to submit whole-number scores for the three named measures from 0 through 100 or N/A, an observation date within the trial and optional notes. Each plant SHALL have at most one entry per growth stage.

#### Scenario: Duplicate observation
- **WHEN** two staff submit a harvest assessment for the same plant
- **THEN** only one submission is saved

### Requirement: Available criteria
The system SHALL divide the weighted sum by the sum of applicable weights without further scaling. At least one scored criterion SHALL have a positive weight.

#### Scenario: Missing production
- **WHEN** the weights are 50, 25 and 25 and the scores are N/A, 80 and 60
- **THEN** the result is 70 out of 100

#### Scenario: Actual zero production
- **WHEN** the same scores include a production score of zero instead of N/A
- **THEN** the result is 35 out of 100

### Requirement: Continue field entry
The assessment form SHALL advance to another unscored plant in the same experiment and stage after a successful save when one remains.

#### Scenario: Another plant remains
- **WHEN** staff save an assessment and another plant still needs scoring at that stage
- **THEN** the form selects a pending plant, clears scores and notes, and retains the growth stage
