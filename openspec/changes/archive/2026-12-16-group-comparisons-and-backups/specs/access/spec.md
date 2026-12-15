## ADDED Requirements

### Requirement: Full backup reminders
Administrators SHALL be able to export scores as a CSV in the interface language and request a full JSON backup of the farm records, including comparison group assignments. The app SHALL record only full backup exports for the reminder. The reminder SHALL appear if experiments exist and no full export was recorded or the last recorded full export was at least 30 days ago. Previous timestamps of unknown format SHALL remain unverified.

#### Scenario: Spreadsheet export
- **WHEN** an administrator downloads a CSV while the backup reminder is due
- **THEN** the full backup timestamp and reminder are unchanged

#### Scenario: Full backup export
- **WHEN** an administrator exports a full JSON backup
- **THEN** the full backup timestamp is recorded and the reminder is cleared

#### Scenario: Older copy confirmation
- **WHEN** the only recorded copy predates separate backup tracking
- **THEN** the reminder asks the administrator to export a full JSON backup
