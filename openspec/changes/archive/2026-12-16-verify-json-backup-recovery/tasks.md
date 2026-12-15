# Tasks

- [x] Document the backup fields that can be restored and the hosting and sign-in settings that must be supplied separately.
- [x] Add a recovery tool or repeatable import procedure that validates the backup and writes to a fresh database.
- [x] Test export and recovery with a local database, including comparison groups, historical rules and scores, members, and an older backup without comparison groups.
- [x] Update hosting, handover, and project decisions with the verified procedure and its scope.

A JSON export downloaded from the local website was imported into a fresh local D1 database. The recovered crop, rules, experiments, groups, plants, scores, and members matched the export counts, with no broken references. Automated tests also cover an older export without groups, rejection of missing tables and invalid references, and refusal to import into a populated database.
