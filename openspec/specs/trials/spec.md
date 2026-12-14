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

### Requirement: Structured scoring guides
Every new rule SHALL store the method and descriptions for 0, 50 and 100 for each measure. Staff SHALL see the guide as read-only. The app SHALL preserve custom legacy text if it cannot be split.

#### Scenario: Template setup
- **WHEN** an administrator starts from a crop template
- **THEN** all four fields per measure are prefilled and the anchor numbers cannot be edited

### Requirement: Register another plant
Only administrators SHALL be able to add a plant to an experiment from score entry, up to 150 unique IDs per experiment.

#### Scenario: Register a plant
- **WHEN** the administrator adds a valid new ID
- **THEN** the new plant is selected for scoring and no assessment is created
