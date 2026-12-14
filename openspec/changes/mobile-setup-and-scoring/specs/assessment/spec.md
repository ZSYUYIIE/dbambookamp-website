# Spec Delta

## MODIFIED Requirements

### Requirement: Field entry
Registered staff and administrators SHALL be able to submit production, trunk and leaf scores from 0 through 10 with at most two decimal places, or N/A, an observation date within the trial and optional notes. Each plant SHALL have at most one entry per growth stage.

#### Scenario: Duplicate observation
- **WHEN** two staff submit a harvest assessment for the same plant
- **THEN** only one submission is saved

#### Scenario: Too many decimals
- **WHEN** a score of 7.255 is submitted
- **THEN** the assessment is not saved and the person is asked for up to two decimal places

## ADDED Requirements

### Requirement: Tap to score
Each measure SHALL offer buttons for every whole number from 0 to 10 and for N/A, with one choice selected at a time. A Decimal option SHALL accept a value from 0 to 10 with up to two decimal places. The save action SHALL remain visible while the form scrolls on a phone.

#### Scenario: Whole score
- **WHEN** staff tap 7 for a measure
- **THEN** 7 is selected for that measure and any other choice for it is cleared

#### Scenario: Decimal score
- **WHEN** staff open Decimal for a measure and enter 7.25
- **THEN** the saved score for that measure is 7.25
