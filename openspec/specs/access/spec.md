# access Specification

## Purpose

Decide who can use the app and what each role can do: Google sign-in, administrator and staff roles, access requests, and full backups that can be restored.

## Requirements

### Requirement: Access requests
A person signed in with a verified Google email that is not registered SHALL be able to ask for access from the sign-in page. The request SHALL store only their own email and the time they asked. Administrators SHALL see waiting requests on Staff access and SHALL be able to approve one, which registers the email as field staff, or decline it, which removes it. Requests SHALL be forgotten after 30 days, and no more than 50 SHALL wait at once. Requests SHALL NOT grant administrator rights.

#### Scenario: Asking for access
- **WHEN** someone signs in with an unregistered Google account and taps Request access
- **THEN** the page says the request was sent, and administrators see the email under Staff access

#### Scenario: Approved request
- **WHEN** an administrator approves the request and the person taps Check again
- **THEN** the app opens with staff access

#### Scenario: Declined request
- **WHEN** an administrator declines the request
- **THEN** the request disappears and the person sees Request access again on their next visit

#### Scenario: Full list
- **WHEN** 50 requests are already waiting and someone else asks
- **THEN** they are told to ask the farm owner directly and nothing is stored

#### Scenario: Staff cannot approve
- **WHEN** a staff member sends an approval
- **THEN** the server refuses it with "Administrator access is required"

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
