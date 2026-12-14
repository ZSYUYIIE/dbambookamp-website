# Proposal

## Why

Each crop template names its three measures for that crop, for example "Pseudostem strength" for banana and "Plant base stability" for pineapple. Saving a template keeps only the weights and rubrics, so score entry and analysis always say "Production", "Trunk" and "Leaf". Field staff then score a banana pseudostem under a "Trunk" heading, which invites inconsistent scoring between crops.

## What Changes

- Each scoring rule version stores a name for each of its three measures.
- Applying a crop template prefills the names from the template. Administrators can edit them, as they can edit weights and rubrics.
- Score entry, the analysis measure switch, plant details, the scoring method panel and the plant type list show the rule version's names.
- Rule versions saved before this change keep showing "Production", "Trunk" and "Leaf".
- A new database migration adds the column. Existing rows stay valid without a backfill.

The scoring calculation, the three-measure structure and the order of the weights are unchanged. Existing scores keep their meaning.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `trials`: scoring rules gain named measures that are versioned with the rule.

## Impact

- `drizzle/`: new migration adding a nullable `labels` column to `rules`.
- `scripts/dev.mjs`: apply migrations that a retained local preview database has not run yet.
- `worker/index.js`: validate and store labels when saving a rule, and return them in the workspace state.
- `web/app.js`: plant type form fields for measure names, prefilled from templates and the latest version, and names in the plant type list.
- `web/workspace.jsx`: use the selected rule's names in analysis, plant details, the scoring method panel and score entry.
- `web/demo.js`: sample rules carry names.
- `worker/decisions.js`: the "Crop rules and templates" decision mentions that measure names are versioned with the rule.
- The hosted D1 database needs the new migration applied before the updated worker is deployed.
