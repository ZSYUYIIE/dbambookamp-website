# Tasks

## 1. Grades and verdict logic

- [ ] 1.1 Add `grade(score)`, `tCritical(df)` and `compareTop(a, b)` to `web/model.js`, reusing the t table. Verify with a `node -e` check: 50 → B, 79.96 → A-, 19.99 → F, and the three verdict scenarios in `specs/analysis/spec.md`.

## 2. Analysis screen

- [ ] 2.1 Replace the readout and table in `web/workspace.jsx` with the verdict and CSS bar chart (mean bar, interval line, grade). Verify at 1440px and 390px with no horizontal scroll and the "Unscored treatment" scenario.
- [ ] 2.2 Show n, SD and the interval in the plant drawer header and each plant's grade. Verify against the "Meeting the target" scenario.
- [ ] 2.3 Hide grades and the verdict in measure views. Verify the 0–10 view shows bars only.

## 3. Tolerance removal

- [ ] 3.1 Remove the tolerance field from the plant type form and its mentions in the scoring method panel. Make the worker default tolerance to 10 when absent. Verify saving a rule without tolerance returns 201.
- [ ] 3.2 Replace the "Comparing treatments" entry in `docs/decisions.md` with the grade bands and verdict rule, keeping the bands as an open question for the farm owner. Verify the file matches the spec.

## 4. Integration

- [ ] 4.1 Run `npm run build`, `openspec validate --all --strict` and the preview walkthrough. Verify every scenario in `specs/analysis/spec.md`.
