## ADDED Requirements

### Requirement: Recover unsaved trial setup
The New experiment and crop scoring forms SHALL preserve unsaved input in the current browser, scoped to the signed-in administrator and form context. The forms SHALL restore those inputs when reopened, without automatically submitting them. If persistence is unavailable, the forms SHALL warn before leaving with unsaved changes. Drafts SHALL be cleared after a confirmed discard or a successful save.

#### Scenario: Return to a partly entered experiment
- **WHEN** an administrator enters an experiment name, treatment, dates and plant IDs, navigates away and returns in the same browser
- **THEN** the form restores the entered values, including the plant input mode and values, without creating an experiment

#### Scenario: Crop settings and account isolation
- **WHEN** an administrator changes weights and scoring guides and reloads the form
- **THEN** that administrator can recover the edit, and another administrator in the same browser sees no draft from the first account

#### Scenario: Browser storage fails
- **WHEN** a dirty setup form cannot store its draft and the administrator attempts to leave
- **THEN** the form warns that leaving would discard the unsaved inputs and lets the administrator stay

### Requirement: Continue a trial on its scoring version
An administrator SHALL be able to start a new treatment from a named comparison group using that group's existing crop and scoring rule version. The creation form SHALL show the selected version and group before submission. A standalone experiment SHALL default to the crop's latest scoring version.

#### Scenario: Add a treatment after updating the crop rule
- **WHEN** an administrator starts a new treatment from a version 1 comparison group after version 2 is available
- **THEN** the form shows version 1 and prefills the group, and the saved treatment appears alongside the existing version 1 treatments

#### Scenario: Start a separate experiment
- **WHEN** an administrator opens the standalone creation form for a crop with two scoring versions
- **THEN** it defaults to the latest version and has no comparison group prefilled
