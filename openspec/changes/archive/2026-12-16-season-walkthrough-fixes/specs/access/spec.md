## ADDED Requirements

### Requirement: Spreadsheet rows in growth order
The scores spreadsheet SHALL list rows by crop, experiment and plant, and each plant's stages in growth order, in either language.

#### Scenario: Indonesian export
- **WHEN** an administrator downloads the spreadsheet in Indonesian
- **THEN** each plant's rows read Awal, Vegetatif, Berbunga, Panen, Tinjauan akhir

### Requirement: Saved moments on the farm's day
Dates shown for saved moments, such as the last full backup and access requests, SHALL use the farm's calendar day in Jakarta time.

#### Scenario: Backup just after midnight
- **WHEN** a full backup is taken at 00:15 on 16 December in Jakarta
- **THEN** the backup panel says it was last taken on 16 December
