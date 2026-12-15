# Assessment Specification

## Purpose

Record comparable field observations for each plant.

## Requirements

### Requirement: Field entry
Registered staff and administrators SHALL be able to submit production, trunk and leaf scores as whole numbers from 0 through 100 or N/A, an observation date within the trial and optional notes. Each plant SHALL have at most one entry per growth stage.

#### Scenario: Duplicate observation
- **WHEN** two staff submit a harvest assessment for the same plant
- **THEN** only one submission is saved

#### Scenario: Not a whole number
- **WHEN** a score of 72.5 or 101 is submitted
- **THEN** the assessment is not saved and the person is asked for a whole number from 0 to 100

### Requirement: Available criteria
The system SHALL divide the weighted sum of scores by the sum of applicable weights, giving a result from 0 to 100. At least one scored criterion SHALL have a positive weight.

#### Scenario: Missing production
- **WHEN** the weights are 50, 25 and 25 and the scores are N/A, 80 and 60
- **THEN** the result is 70 out of 100

#### Scenario: Actual zero production
- **WHEN** the same scores include a production score of zero instead of N/A
- **THEN** the result is 35 out of 100

### Requirement: Continue field entry
The assessment form SHALL advance to another unscored plant in the same experiment and stage after a successful save when one remains.

#### Scenario: Another plant remains
- **WHEN** staff save an assessment and another plant still needs scoring at that stage
- **THEN** the form selects a pending plant, clears scores and notes, and retains the growth stage

### Requirement: Scores recorded out of 10
Scores recorded before the 0–100 scale SHALL be converted by multiplying each score by 10, keeping N/A, so weighted results and rankings are unchanged.

#### Scenario: Converting an old entry
- **WHEN** an entry recorded as 8, N/A and 7.5 is converted
- **THEN** it reads 80, N/A and 75

### Requirement: Stage before scoring
Scoring SHALL ask for the experiment and growth stage before the first plant and SHALL remember both on the device. The plant list SHALL mark plants already scored at that stage before any score is entered.

#### Scenario: Returning to the field
- **WHEN** staff scored Vegetative plants in the compost trial yesterday and open Scoring today on the same phone
- **THEN** the compost trial and Vegetative are selected and the next unscored plant is open

### Requirement: Fresh records
The application SHALL reload workspace records when it becomes visible again and after each save, without discarding unsaved input.

#### Scenario: Two phones
- **WHEN** one staff member saves plant BC-03 and another switches back to the app with BC-05 half entered
- **THEN** BC-03 shows as scored and the BC-05 entry is unchanged

### Requirement: Score corrections
Opening a plant that is already scored at the chosen stage SHALL show the recorded scores with Correct score and Delete score. Correcting SHALL keep the plant and stage and update the date, scores and notes under the same validation as a new score. Deleting SHALL ask for confirmation and leave the plant ready to score again. Staff SHALL correct or delete only scores they entered; administrators may change any score.

#### Scenario: Typo in a saved score
- **WHEN** staff open A-01 at Baseline, which they scored 80 for Production, and correct it to 82
- **THEN** the weighted score updates, the plant stays scored and no second Baseline score exists for A-01

#### Scenario: Another person's score
- **WHEN** staff send a correction for a score another staff member entered
- **THEN** the server refuses it with `assessment_invalid`

### Requirement: Persistent score drafts
The scoring form SHALL persist unsent dates, scores, N/A selections and notes for each signed-in user, rule, plant, growth stage and assessment. It SHALL restore both new assessments and corrections after navigation or refresh in the same browser. Drafts SHALL remain separate from submitted records and SHALL NOT submit automatically.

#### Scenario: Change plant before saving
- **WHEN** a person types zero, marks a measure N/A, adds notes and visits another plant before returning
- **THEN** the original draft is restored with zero, N/A and notes intact

#### Scenario: Failed save
- **WHEN** a save fails because the connection is lost
- **THEN** the draft remains available for retry after reconnecting

#### Scenario: Explicit discard
- **WHEN** a person confirms discarding a correction draft
- **THEN** the draft is removed and the submitted score is unchanged

#### Scenario: Submitted score changed
- **WHEN** a restored draft was based on a different submitted score
- **THEN** the form shows the current saved values and requires acknowledgment before replacement

### Requirement: Consistent grades and completion navigation
Submitted score views and spreadsheet exports SHALL use the same unrounded grade bands as results. A completed growth stage SHALL link to results for its crop, stage and scoring version.

#### Scenario: Completed stage
- **WHEN** staff submit the final unscored plant at a stage
- **THEN** the submitted score includes grades and a link to the corresponding results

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

### Requirement: A chosen date carries within a stage
A date other than today chosen for a new assessment SHALL become the starting date for the next new assessment in the same experiment and stage during that sitting, with a note saying so. It SHALL NOT carry to another stage, and saving with today SHALL stop it.

#### Scenario: Typing up paper notes for a running experiment
- **WHEN** a scorer saves a new assessment dated 10 June for a running experiment and opens the next plant in the same stage
- **THEN** the date starts at 10 June with a note under the field, while a new assessment in another stage starts at today

### Requirement: Teammates' changes arrive while a screen is open
An open screen SHALL check for changes at least every 30 seconds while it is in view and when it comes back into view. New data SHALL replace the old in one step, and forms and dialogs that are open SHALL keep what was typed.

#### Scenario: Scores arrive while adding plants
- **WHEN** an administrator is typing plant IDs into the add-plants dialog and staff score two plants
- **THEN** within 30 seconds the stage progress shows the new scores and the dialog still holds the typed IDs
