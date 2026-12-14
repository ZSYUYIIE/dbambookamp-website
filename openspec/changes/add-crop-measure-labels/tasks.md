# Tasks

## 1. Storage and migrations

- [ ] 1.1 Add `drizzle/0001_rule_measure_labels.sql` (`ALTER TABLE rules ADD COLUMN labels TEXT`) and its `drizzle/meta/_journal.json` entry, and verify a fresh in-memory preview database has the column (`PRAGMA table_info(rules)`).
- [ ] 1.2 Make `scripts/dev.mjs` apply pending migrations in journal order using `PRAGMA user_version`, treating an existing database with `members` and `user_version = 0` as having run 0000. Verify that a retained `FIELD_LEDGER_DEV_DB` file created before this change gains the column on restart and keeps its rows.

## 2. Shared naming and server validation

- [ ] 2.1 Add `measureNames(rule)` to `web/model.js`, returning stored labels or `criteria`. Verify with a `node -e` check that a rule with `labels: null` returns Production, Trunk and Leaf and a rule with labels returns them.
- [ ] 2.2 In `worker/index.js`, validate three trimmed names of 1–60 characters in `saveRule`, store them as JSON, and parse `labels` in the state response. Verify with scripted requests against the preview worker: a valid save returns 201 and the state shows the names; an empty or 61-character name returns 400 with "Name each measure in 60 characters or fewer."

## 3. Administration screens

- [ ] 3.1 Add three measure name fields to the plant type form in `web/app.js`, prefilled from the template, then the latest version, then `criteria`. Send them with the rule and check the 60-character limit before submitting. Verify that "Use template" for Banana prefills Marketable bunch weight, Pseudostem strength and Functional leaf count, and that saving creates a version with those names.
- [ ] 3.2 Use `measureNames` for the weight and rubric field labels and the configured plant type list. Verify the list shows the latest version's names.
- [ ] 3.3 Give both rules in `web/demo.js` their template names and verify sample mode saves and shows names with no server.

## 4. Field and analysis screens

- [ ] 4.1 In `web/workspace.jsx`, use the selected rule's names in the measure switch, the readout label, the plant drawer and the scoring method drawer. Verify on the sample Banana comparison at 1440px and 390px that names wrap without overlapping.
- [ ] 4.2 Use the experiment's rule names for score entry labels and the N/A checkbox accessible names. Verify a Banana experiment shows the template names and an experiment on a rule without stored names shows Production, Trunk and Leaf.

## 5. Records and integration

- [ ] 5.1 Update the "Crop rules and templates" entry in `worker/decisions.js` to say measure names are versioned with the rule, and add the migration-before-deploy step to the README. Verify the Project decisions page shows the new wording.
- [ ] 5.2 Run `npm run build` and `openspec validate --all --strict`, and walk through every scenario in `specs/trials/spec.md` in the preview. Verify each scenario's outcome.

## Workflow follow-up

- Archive the change after review so the `trials` spec gains the Named measures requirement.
