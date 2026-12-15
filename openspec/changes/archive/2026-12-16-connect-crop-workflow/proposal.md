# Proposal

## Why

Administrators work on a crop, an experiment or a plant, but the app splits each across pages. Starting a crop has three entry points (analysis empty state, Crop templates, Plant types). Editing a crop's scoring happens under "New rule version" on a form that resets to a blank crop after saving. Plants are added from score entry, not from the experiment. Experiments cannot be edited and do not link to their results. Score entry opens without a growth stage, so staff cannot see which plants are done.

The setup and administration screens are also still HTML strings in `web/app.js`, while analysis and scoring are React. They look and behave like two apps.

## What Changes

- **Navigation:** Results, Crops and Scoring. Team and Language move to the account menu. Staff see Scoring only. Old hashes (`#analysis`, `#experiments`, `#types`, `#templates`, `#assessment`, `#team`) redirect to the matching new screen.
- **Crops:** a list of crops. "Add crop" opens a picker of the Bintan templates plus "Other crop". The crop page shows how it is scored (measures, weights, guides) and its experiments, with "New experiment" and "Open results".
- **Editing scoring:** "Edit scoring" on the crop page. If no experiment uses the current version, saving updates nothing else and says nothing about versions. If one does, the review step says "Experiments already running keep the old scoring" and a new version is saved. The words "rule version" leave the interface; results show a version picker only when a crop has more than one version in use.
- **Experiment page:** details (name, treatment, site, dates) that can be edited, its plants with add by range, by list or one at a time, and progress per growth stage with "Score this stage".
- **Scoring:** staff choose experiment and stage first. Both are remembered on the device. The plant list then shows which plants are done before the first score is entered.
- **Fresh data:** the workspace reloads when the window regains focus and after every save, so records from another phone appear without a manual reload.
- The guided setup steps, balanced weights, score guide fields and plant ID ranges from `mobile-setup-and-scoring` are built here, on the crop and experiment pages. That change keeps only its score entry tasks.
- **Editing and removing:** every record can be corrected where it is shown. Crops are renamed and re-scored from Edit scoring and deleted once they have no experiments. Experiments are edited from their page and deleted with their plants and scores after a confirmation that names what is lost. Plants are renamed or removed from the experiment page. Scores are corrected or deleted from Scoring; staff only change their own. Staff access can be removed from Team, except your own.
- The HTML renderers for experiments, plant types, templates and team in `web/app.js` are removed. All screens use React and Mantine.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `trials`: crop and experiment pages, editable experiment details, scoring edits that only create a version when needed, removing crops, experiments and plants.
- `assessment`: stage chosen before scoring and remembered on the device, correcting and deleting scores.

## Impact

- `web/workspace.jsx` (split into `web/screens/*.jsx` if it passes about 1,200 lines), `web/workspace.css`, `web/app.js` (routing and state only).
- `worker/index.js`: new `POST /api/experiments/update` for name, treatment, site and end date; `saveRule` updates in place when no experiment uses the latest version.
- `openspec/changes/mobile-setup-and-scoring/tasks.md`: setup tasks 1.1 (except score helpers), 3 and 4 move here.
- No migration.

## Out of scope

- Deleting crops, experiments or plants.
- Changing an experiment's crop or start date after creation.
