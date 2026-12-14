# Tasks

## 1. Routing and state

- [x] 1.1 Add the routes in `design.md`, map old hashes, and show Results, Crops and Scoring with Team and Language in the account menu. Verified every old hash opens the matching screen for an administrator (`tests/workflow.test.mjs` and in the browser). Staff are sent to Scoring by `Screen` in `web/shell.jsx`; not checked with a staff sign-in, because the preview always signs in as the owner.
- [x] 1.2 Reload state on `visibilitychange`, on every screen change and after saves. React keeps form state, so a reload does not clear typed input. The "Two phones" scenario was not run with two devices.

## 2. Crops

- [x] 2.1 Build the crop list and the Add crop picker (templates plus Another crop). Verified the "Old templates link" scenario.
- [x] 2.2 Build crop setup with balanced weights (`balanceWeights`). Built as one page with sections and a pinned save bar instead of separate steps: on a phone the sections read as steps, and a single page keeps Back from losing input. Nothing saves before Save crop.
- [x] 2.3 Build the crop page and Edit scoring. `saveRule` updates the latest version in place when no experiment uses it. Verified both "Scoring edits only version when needed" scenarios.

## 3. Experiments

- [x] 3.1 Build experiment setup with 8, 10 and 12 months or an end date, and plant IDs by numbered range or list (`plantRange`, `splitLabels`). Verified a 6-plant range BA-01…BA-06 and the invalid window message.
- [x] 3.2 Add `POST /api/experiments/update` and the array form of `POST /api/plants`. Build the experiment page with editable details, add plants and stage progress.

## 4. Scoring

- [x] 4.1 Ask for experiment and stage first and keep them in `localStorage`. Verified at 375px.

## 5. Records and integration

- [x] 5.1 Note in `mobile-setup-and-scoring/tasks.md` which tasks moved here.
- [x] 5.2 Remove `web/workspace.jsx`, `web/workspace.css` and every HTML-string screen. `grep -rn "innerHTML" web` finds nothing.
- [x] 5.3 Run `npm run build`, the tests, `openspec validate --all --strict` and a walkthrough from an empty database at 375px and desktop: add crop, new experiment, score a stage, open results.

## 6. Editing and removing

- [x] 6.1 Add `rules/delete`, `experiments/delete`, `plants/update`, `plants/delete`, `assessments/update`, `assessments/delete` and `members/delete` to `worker/index.js`, each with a translated error code. Verified clash, in-use, own-access and date rules against the preview server.
- [x] 6.2 Add one confirmation dialog (`ConfirmDelete`) that names what is lost and asks for the name when scores would be deleted. Verified deleting a plant, an experiment with scores, an unused crop, a score and a staff account at 375px.
