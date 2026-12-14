# Design

## Context

The three measures are fixed slots: `criteria = ['Production', 'Trunk', 'Leaf']` in `web/model.js` supplies both the slot count and the display names. `rules` stores `weights` and `rubrics` as JSON arrays in slot order. `web/templates.js` already has a `measures` array per crop, but `web/app.js` never sends it when saving a rule, so the names are dropped.

The names are read in several places: the plant type form and list (`web/app.js`), and the analysis measure switch, plant drawer, scoring method drawer and score entry (`web/workspace.jsx`). The worker uses `criteria` for validation messages.

`scripts/dev.mjs` runs `drizzle/0000_field_ledger.sql` only when the `members` table is missing. A preview database kept with `FIELD_LEDGER_DEV_DB` would never receive a second migration. The hosted D1 database is migrated outside this repository.

## Goals / Non-Goals

**Goals:**
- One function decides a rule version's display names, including the fallback, and every screen uses it.
- Old rule rows keep working without a backfill.

**Non-Goals:**
- Changing the number of measures or letting a rule have more or fewer than three.
- Translating names (for example, showing Indonesian names).
- Renaming the internal slot identifiers or the `criteria` export used for slot count.

## Decisions

**Store names in a new nullable `labels` column on `rules`, as a JSON array.** This matches how `weights` and `rubrics` are stored, and `NULL` means "saved before names existed". Embedding names inside `rubrics` as objects was considered and rejected because it changes the shape of an existing column and every reader of it.

**Add `measureNames(rule)` to `web/model.js`.** It returns the rule's labels when present and `criteria` otherwise. The worker and both front-end files import it, so the fallback cannot drift between screens. The worker includes `labels` in the state response as parsed JSON or `null`, and the front end calls `measureNames` instead of reading `criteria` for display.

**Validate names on the server the same way as rubrics.** `saveRule` requires an array of three strings, trims each one, and rejects empty names or names over 60 characters with "Name each measure in 60 characters or fewer." The client checks the same limit before sending, as it does for rubrics.

**Prefill order in the plant type form:** template names when a template is selected, otherwise the latest version's names, otherwise `criteria`. This matches the existing order for weights and rubrics.

**Teach `scripts/dev.mjs` to apply pending migrations in journal order, tracked with `PRAGMA user_version`.** A database that already has `members` but `user_version = 0` is treated as having run migration 0. This avoids a separate tracking table for a local-only preview. The hosted D1 database keeps its own migration process.

**Sample data carries template names** for both sample rules, so reviewers see the feature in sample mode. The fallback is covered by the "Rule saved before names existed" scenario.

## Risks / Trade-offs

- [The updated worker deployed before the hosted migration runs, so inserts into `rules` fail on the missing column] → Apply `0001` to D1 before deploying the worker. The step goes in the PR description and README.
- [Long names break narrow layouts, such as the mobile measure switch] → The 60-character limit, plus wrapping checked at 390px.
- [`user_version` is also set by other tools] → Only the local preview database uses it. The hosted database is unaffected.

## Migration Plan

1. Apply `drizzle/0001_rule_measure_labels.sql` (`ALTER TABLE rules ADD COLUMN labels TEXT`) to the hosted D1 database.
2. Deploy the updated worker.
3. Rollback: redeploy the previous worker. The extra column is ignored by the old code, so no down-migration is needed.

## Open Questions

- Who runs migrations on the hosted D1 database, and how? This only affects the deployment note, not the change itself.
