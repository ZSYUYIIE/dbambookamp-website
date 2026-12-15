## MODIFIED Requirements

### Requirement: Trial dates and registration
An administrator SHALL be able to select a scoring rule, name a treatment and experiment, register 1–1,000 unique plant IDs per experiment and set the trial window by calendar months or exact dates. The default duration SHALL be 10 months. An administrator SHALL be able to change the start and end dates later, as long as the start stays before the end and every saved score still falls between them.

#### Scenario: A short month ends the trial
- **WHEN** an administrator selects one month starting 31 January 2028
- **THEN** the end date is 29 February 2028

#### Scenario: Invalid window
- **WHEN** the end date is on or before the start
- **THEN** registration fails without creating plants

#### Scenario: Correcting a wrong start date
- **WHEN** an administrator moves the start date to a day on or before the earliest saved score
- **THEN** the experiment keeps its plants and scores with the new start date

#### Scenario: Start after a saved score
- **WHEN** an administrator moves the start date after the earliest saved score
- **THEN** the change is refused with the date of that score

### Requirement: Register another plant
Only administrators SHALL be able to add a plant to an experiment from score entry, up to 1,000 unique IDs per experiment.

#### Scenario: Register a plant
- **WHEN** the administrator adds a valid new ID
- **THEN** the new plant is selected for scoring and no assessment is created
