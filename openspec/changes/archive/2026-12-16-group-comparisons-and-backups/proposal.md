# Group comparisons by trial and track full backups

## Why

Experiments from different sites or seasons can share a crop and scoring rule while answering different questions. Spreadsheet exports can also hide an overdue recovery backup by resetting its reminder.

## What Changes

- Administrators can assign a named comparison group when creating or editing an experiment. Results compare treatments only within the selected group, scoring version and growth stage.
- Existing experiments remain ungrouped until an administrator assigns them. Their individual results remain available.
- Only full JSON exports are recorded for backup reminders. Previous timestamps could represent either format, so the administrator will see a reminder until the first tracked full export.

## Impact

The migration adds an experiment-to-group table. It preserves existing crop, experiment and assessment records. CSV and JSON exports include group assignments. Instructions and notices are available in English and Bahasa Indonesia.
