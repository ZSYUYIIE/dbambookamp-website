## ADDED Requirements

### Requirement: Review the current stage before changing a moved assessment
The application SHALL submit the stage the editor saw with each move, deletion, or correction. The server SHALL refuse to change a saved assessment if its current stage differs from that stage. The application SHALL explain the conflict and refresh the saved scores. A move may confirm success without writing if the assessment is already at its requested destination and the saved observation date, scores, and notes match the submitted snapshot.

#### Scenario: Two tabs choose different destinations
- **WHEN** one tab moves a Harvest assessment to Vegetative and another tab tries to move the same assessment from Harvest to Flowering
- **THEN** the second action is refused and the assessment stays at Vegetative

#### Scenario: An old tab tries to delete or correct a moved score
- **WHEN** a scorer confirms deletion or submits a correction from the previous stage after another tab moves the score
- **THEN** the server leaves the moved assessment intact and the tab shows a conflict and refreshes the saved scores

#### Scenario: Retry a move after a lost response
- **WHEN** the same move is retried after it has already reached the destination and the score contents still match
- **THEN** the server confirms the existing move without writing another change

#### Scenario: A tab is still running the previous site version
- **WHEN** an older tab submits an action on a saved assessment without the stage the editor saw
- **THEN** the server asks the editor to reload before making any change
