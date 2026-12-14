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
