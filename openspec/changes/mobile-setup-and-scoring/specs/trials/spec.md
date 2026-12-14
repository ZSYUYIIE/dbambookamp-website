# Spec Delta

## ADDED Requirements

### Requirement: Guided plant type setup
Administrators SHALL set up a plant type or rule version in steps, one per screen: crop, measure names, weights, what scores mean, and review. Back SHALL keep entered values. Nothing SHALL be saved until the review step is confirmed.

#### Scenario: Going back
- **WHEN** an administrator renames a measure, moves to weights, then goes back
- **THEN** the renamed measure is still shown

### Requirement: Balanced weights
Weight controls SHALL change a measure in 5% steps and adjust the other measures so the total always stays 100%. No weight SHALL go below 0%.

#### Scenario: Raising one weight
- **WHEN** weights are 50, 25 and 25 and the administrator raises the first by 5
- **THEN** the weights become 55, 22.5 and 22.5

#### Scenario: Others at zero
- **WHEN** weights are 100, 0 and 0 and the administrator raises the first
- **THEN** the weights stay 100, 0 and 0

### Requirement: Score guide
For each measure, administrators SHALL be able to enter a short instruction and what scores of 0, 50 and 100 mean, each in its own field. Score entry SHALL show these as separate lines.

#### Scenario: Banana bunch weight
- **WHEN** the Banana template is applied
- **THEN** the bunch weight guide is prefilled with its instruction and separate 0, 50 and 100 descriptions

### Requirement: Plant ID range
Administrators SHALL be able to create plant IDs from a prefix and a numeric range, zero-padded to the width of the largest number, or by pasting one ID per line. The 1–150 and uniqueness limits SHALL still apply.

#### Scenario: Range
- **WHEN** an administrator enters prefix B and the range 1 to 12
- **THEN** the experiment registers B-01 to B-12
