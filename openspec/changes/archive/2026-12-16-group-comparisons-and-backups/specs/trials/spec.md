## ADDED Requirements

### Requirement: Assign experiments to a comparison group
Administrators SHALL be able to add, change or clear an experiment's comparison group. Only experiments using the same scoring version SHALL share a comparison. Group names SHALL match without regard to case or repeated spacing. Changing a group SHALL preserve existing assessments.

#### Scenario: Add a second treatment
- **WHEN** an administrator starts another treatment from a comparison using the crop's current scoring version
- **THEN** its form prefills the group name

#### Scenario: Assign an existing experiment
- **WHEN** an administrator chooses a group for an existing experiment using the same scoring version
- **THEN** the experiment's Results link opens that group with its existing scores
