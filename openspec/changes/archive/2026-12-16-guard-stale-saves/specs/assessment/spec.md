## ADDED Requirements

### Requirement: Teammates' changes arrive while a screen is open
An open screen SHALL check for changes at least every 30 seconds while it is in view and when it comes back into view. New data SHALL replace the old in one step, and forms and dialogs that are open SHALL keep what was typed.

#### Scenario: Scores arrive while adding plants
- **WHEN** an administrator is typing plant IDs into the add-plants dialog and staff score two plants
- **THEN** within 30 seconds the stage progress shows the new scores and the dialog still holds the typed IDs
