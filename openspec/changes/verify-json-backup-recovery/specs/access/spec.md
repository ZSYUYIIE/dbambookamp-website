## ADDED Requirements

### Requirement: Recover from an owner-held JSON backup
The project SHALL document and test a procedure for restoring an owner-held JSON backup into a fresh, isolated database. The procedure SHALL validate the file before restoring the saved crop rules, experiments, comparison groups, plants, scores and staff list. The guide SHALL explain which configuration the maintainer needs to supply separately.

#### Scenario: Restore a full backup in a fresh environment
- **WHEN** a maintainer follows the recovery guide using a valid owner-held JSON backup and a fresh local database
- **THEN** the restored workspace shows the backed-up crops, scoring versions, experiments, groups, plant IDs, scores and staff list

#### Scenario: Restore an older export without groups
- **WHEN** a maintainer restores a backup made before comparison groups were introduced
- **THEN** the experiments and scores are restored as ungrouped

#### Scenario: Backup is invalid or incomplete
- **WHEN** the file is malformed or has inconsistent record references
- **THEN** recovery reports the validation failure and leaves the target unchanged
