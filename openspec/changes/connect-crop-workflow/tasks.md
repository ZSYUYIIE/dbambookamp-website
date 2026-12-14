# Tasks

## 1. Routing and state

- [ ] 1.1 Add the routes in `design.md` to `navigate()`, map old hashes, and show Results, Crops and Scoring with Team and Language in the account menu. Verify every old hash opens the matching screen for an administrator and Scoring for staff.
- [ ] 1.2 Reload state on `visibilitychange` and after saves without resetting form state. Verify the "Two phones" scenario with two tabs.

## 2. Crops

- [ ] 2.1 Build the crop list and the Add crop picker (templates plus Other crop) and remove `templates()` and `types()` from `web/app.js`. Verify the "Old templates link" scenario.
- [ ] 2.2 Build guided crop setup (crop, measure names, weights, guides, review) with balanced weights, taken from `mobile-setup-and-scoring` tasks 3.1 and 3.2. Verify the "After adding a crop" scenario and that nothing saves before review.
- [ ] 2.3 Build the crop page and Edit scoring. In `worker/index.js`, update the latest version in place when no experiment uses it. Verify both "Scoring edits only version when needed" scenarios.

## 3. Experiments

- [ ] 3.1 Build guided experiment setup with 8, 10 and 12 months or an end date and plant IDs by range or list, taken from `mobile-setup-and-scoring` tasks 4.1 and 4.2, and remove `experiments()` from `web/app.js`. Verify the "A short month ends the trial" and "Invalid window" scenarios in `trials`.
- [ ] 3.2 Add `POST /api/experiments/update` and the array form of `POST /api/plants`. Build the experiment page with editable details, add plants and stage progress. Verify the three "Experiment page" scenarios.

## 4. Scoring

- [ ] 4.1 Ask for experiment and stage first and keep them in `localStorage`. Verify the "Returning to the field" scenario at 390px.

## 5. Records and integration

- [ ] 5.1 Remove the moved tasks from `mobile-setup-and-scoring/tasks.md` and note that they live here.
- [ ] 5.2 Remove `team()` and the remaining HTML helpers from `web/app.js`, and the `.legacy` styles from `web/style.css`. Verify `grep -n "innerHTML\|legacy" web` finds nothing.
- [ ] 5.3 Run `npm run build`, `openspec validate --all --strict` and a walkthrough from an empty database at 390px and 1440px: add crop, new experiment, score a stage, open results.
