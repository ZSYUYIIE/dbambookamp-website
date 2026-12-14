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
