# Trials Specification

## Purpose

Allow administrators to register a treatment, its plants and the scoring rules that apply throughout a trial.

## Requirements

### Requirement: Trial dates and registration
An administrator SHALL be able to select a scoring rule, name a treatment and experiment, register 1–150 unique plant IDs per experiment and set the trial window by calendar months or exact dates. The default duration SHALL be 10 months.

#### Scenario: A short month ends the trial
- **WHEN** an administrator selects one month starting 31 January 2028
- **THEN** the end date is 29 February 2028

#### Scenario: Invalid window
- **WHEN** the end date is on or before the start
- **THEN** registration fails without creating plants

### Requirement: Crop-specific scoring rules
Administrators SHALL be able to start with a blank rule or edit a Bintan crop template. Three weights SHALL total 100 percent. A new rule version SHALL preserve earlier trial assignments.

#### Scenario: Reusing a mango template
- **WHEN** an administrator applies an edited template to an existing Mango type and saves
- **THEN** a new version becomes available and trials using the earlier version retain their scores
