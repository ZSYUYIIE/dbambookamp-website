# Proposal

## Why

Field staff with weak signal saw the browser's own error ("Failed to fetch") in English, with no hint that their scores were still on screen. A wrong experiment start date could only be fixed by deleting the experiment, because the start date was locked once plants existed. Larger blocks did not fit in one experiment's 150 plants. On Staff access, the remove dialog briefly showed "{email}" while closing, and removing a second person in the same visit left the dialog stuck loading.

## What Changes

- A failed connection says, in the interface language, that there is no connection, that what was typed is still there, and to try again.
- Administrators can change an experiment's start date as well as its end date. Every saved score must still fall between them.
- An experiment can hold up to 1,000 plants.
- Error messages show dates the way the rest of the app does.
- Delete confirmations start fresh each time they open.

## Capabilities

### Modified Capabilities

- `trials`: start dates can change; the plant limit is 1,000.

## Impact

- `web/shell.jsx`, `web/i18n/*.js`: the no-connection message.
- `worker/experiments.js`, `web/screens/experiments.jsx`: the start date in Edit details.
- `web/model.js`, `worker/plants.js`, `web/screens/plants.jsx`: one shared plant limit.
- `web/ui.jsx`, `web/screens/team.jsx`: the dialog fixes.
- `docs/decisions.md`: the new limit and editable dates.
