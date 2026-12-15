# Spec Delta

## ADDED Requirements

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
