# Spec Delta

## ADDED Requirements

### Requirement: Tap to score
Each measure SHALL offer buttons for 0, 10, 20 and so on up to 100, and for N/A, with one choice selected at a time. An Exact option SHALL accept any whole number from 0 to 100. The save action SHALL remain visible while the form scrolls on a phone.

#### Scenario: Tapped score
- **WHEN** staff tap 70 for a measure
- **THEN** 70 is selected for that measure and any other choice for it is cleared

#### Scenario: Exact score
- **WHEN** staff open Exact for a measure and enter 73
- **THEN** the saved score for that measure is 73
