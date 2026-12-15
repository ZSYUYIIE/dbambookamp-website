## MODIFIED Requirements

### Requirement: Explicit observation dates outside an active experiment
New assessments SHALL use a date within the experiment window and no later than today in the farm’s time zone. The scoring form SHALL default to today only when today falls inside the trial window and require an explicit date for the first new assessment of a sitting in an ended experiment. A date other than today chosen for a new assessment SHALL become the starting date for the next new assessment in the same experiment and stage during that sitting, with a note saying so, and SHALL NOT carry to another stage. Existing observations SHALL remain available for correction.

#### Scenario: Score an experiment before it starts
- **WHEN** a scorer opens or attempts to submit an assessment before the experiment’s start date
- **THEN** the form explains when scoring can begin and the server rejects a future observation

#### Scenario: Enter an observation for an ended experiment
- **WHEN** a scorer opens a new assessment for an ended experiment
- **THEN** the date starts blank and the scorer can submit after selecting the actual observation date within the experiment window

#### Scenario: Several late entries in one sitting
- **WHEN** a scorer has saved one late entry for an ended experiment and opens the next plant
- **THEN** the date starts from the day the scorer chose for the previous plant

#### Scenario: Typing up paper notes for a running experiment
- **WHEN** a scorer saves a new assessment dated 10 June for a running experiment and opens the next plant in the same stage
- **THEN** the date starts at 10 June with a note under the field, while a new assessment in another stage starts at today
