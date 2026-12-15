## ADDED Requirements

### Requirement: Consistent team progress in Scoring
The scoring experiment picker, stage picker, and plant roster SHALL show progress for all assessments in the experiment. The suggested stage SHALL use the same progress counts. Staff SHALL continue to see the contents of only assessments they are permitted to access, and their Results SHALL count only the assessments they entered.

#### Scenario: Teammates finish a round
- **WHEN** another staff member has scored every plant at Harvest
- **THEN** the picker and roster both show Harvest as complete, and the signed-in staff member sees only the completion status of the other person’s assessments

### Requirement: Correct an assessment’s growth stage
An authorized scorer SHALL be able to move a saved assessment to another growth stage for the same plant. The move SHALL preserve the observation date, scores, notes, and original authorship. The system SHALL refresh the affected stage progress and prevent duplicate assessments.

#### Scenario: Move a score entered in the wrong round
- **WHEN** a scorer moves an assessment from Vegetative to an unoccupied Harvest stage for the same plant
- **THEN** the same record appears at Harvest and Vegetative becomes available to score

#### Scenario: The destination already has a score
- **WHEN** the destination stage already contains an assessment for the plant
- **THEN** the system explains the conflict and preserves both saved records

### Requirement: Explicit observation dates outside an active experiment
New assessments SHALL use a date within the experiment window and no later than today in the farm’s time zone. The scoring form SHALL default to today only when today falls inside the trial window and require an explicit date for the first new assessment of a sitting in an ended experiment. Existing observations SHALL remain available for correction.

#### Scenario: Score an experiment before it starts
- **WHEN** a scorer opens or attempts to submit an assessment before the experiment’s start date
- **THEN** the form explains when scoring can begin and the server rejects a future observation

#### Scenario: Enter an observation for an ended experiment
- **WHEN** a scorer opens a new assessment for an ended experiment
- **THEN** the date starts blank and the scorer can submit after selecting the actual observation date within the experiment window

#### Scenario: Several late entries in one sitting
- **WHEN** a scorer has saved one late entry for an ended experiment and opens the next plant
- **THEN** the date starts from the day the scorer chose for the previous plant
