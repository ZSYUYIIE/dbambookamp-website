## ADDED Requirements

### Requirement: Staff correct plant IDs
Anyone who can score SHALL be able to rename a plant from the scoring screen. The new ID SHALL be unique within its experiment, ignoring case, and the plant SHALL keep its scores. Only administrators SHALL add or remove plants.

#### Scenario: Staff rename
- **WHEN** a staff member renames A-09 to A-19 while scoring an experiment that has no A-19
- **THEN** the plant is saved as A-19 with its scores and the plant list shows A-19

#### Scenario: Staff remove
- **WHEN** a staff member sends a request to remove a plant
- **THEN** the server refuses it with `admin_only`
