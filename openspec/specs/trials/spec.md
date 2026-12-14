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

### Requirement: Named measures
Each scoring rule version SHALL name its three measures, with 1–60 characters per name. Applying a crop template SHALL prefill the template's names, and administrators SHALL be able to edit them before saving. Score entry, analysis, plant details and the scoring method SHALL show the names of the rule version the experiment uses. Rule versions saved without names SHALL show Production, Trunk and Leaf.

#### Scenario: Banana template names
- **WHEN** an administrator creates a Banana plant type from the Banana template without editing the names
- **THEN** score entry for a Banana experiment labels the measures Marketable bunch weight, Pseudostem strength and Functional leaf count

#### Scenario: Renaming in a new version
- **WHEN** an administrator saves a new rule version that renames a measure
- **THEN** experiments on the new version show the new name and experiments on the earlier version keep the earlier name

#### Scenario: Rule saved before names existed
- **WHEN** an experiment uses a rule version that has no stored names
- **THEN** its measures show as Production, Trunk and Leaf

#### Scenario: Missing name
- **WHEN** an administrator saves a rule with an empty or 61-character measure name
- **THEN** the rule is not saved and the administrator is asked to name each measure in 60 characters or fewer
