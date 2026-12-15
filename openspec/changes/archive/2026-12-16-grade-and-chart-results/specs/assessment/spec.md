# Spec Delta

## MODIFIED Requirements

### Requirement: Field entry
Registered staff and administrators SHALL be able to submit production, trunk and leaf scores as whole numbers from 0 through 100 or N/A, an observation date within the trial and optional notes. Each plant SHALL have at most one entry per growth stage.

#### Scenario: Duplicate observation
- **WHEN** two staff submit a harvest assessment for the same plant
- **THEN** only one submission is saved

#### Scenario: Not a whole number
- **WHEN** a score of 72.5 or 101 is submitted
- **THEN** the assessment is not saved and the person is asked for a whole number from 0 to 100

### Requirement: Available criteria
The system SHALL divide the weighted sum of scores by the sum of applicable weights, giving a result from 0 to 100. At least one scored criterion SHALL have a positive weight.

#### Scenario: Missing production
- **WHEN** the weights are 50, 25 and 25 and the scores are N/A, 80 and 60
- **THEN** the result is 70 out of 100

#### Scenario: Actual zero production
- **WHEN** the same scores include a production score of zero instead of N/A
- **THEN** the result is 35 out of 100

## ADDED Requirements

### Requirement: Scores recorded out of 10
Scores recorded before the 0–100 scale SHALL be converted by multiplying each score by 10, keeping N/A, so weighted results and rankings are unchanged.

#### Scenario: Converting an old entry
- **WHEN** an entry recorded as 8, N/A and 7.5 is converted
- **THEN** it reads 80, N/A and 75
