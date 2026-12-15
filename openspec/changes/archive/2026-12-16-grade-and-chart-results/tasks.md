# Tasks

## 1. Scale change

- [x] 1.1 Add `drizzle/0002_scores_out_of_100.sql` and its journal entry. Verify on a preview database created at 0001 that an entry of 8, N/A, 7.5 becomes 80, N/A, 75, an old template guide renders with 50 and 100 anchors, and restarting does not convert again.
- [x] 1.2 Drop the ×10 in `weighted()`, check whole scores 0–100 in `worker/index.js`, and let the current score entry boxes accept 0–100. Verify the "Missing production" (70) and "Actual zero production" (35) scenarios, and that 72.5 and 101 return 400.
- [x] 1.3 Update `web/templates.js` and the default guides to 0/50/100 wording. Verify every template guide has separate 50 and 100 fields.

## 2. Grades and verdict logic

- [x] 2.1 Add `grade(score)`, `tCritical(df)` and `compareTop(a, b)` to `web/model.js`. Verify with a `node -e` check: 50 → B, 79.96 → A-, 19.99 → F, and the three verdict scenarios.

## 3. Analysis screen

- [x] 3.1 Replace the readout and table in `web/screens/results.jsx` with the verdict and CSS bar chart. Verify at 1440px and 390px with no horizontal scroll and the "Unscored treatment" scenario.
- [x] 3.2 Show n, SD and the interval in the plant drawer header, and grades for each plant and measure. Verify the "Meeting the target" scenario.
- [x] 3.3 Measure views use 0–100 with grades and the verdict. Verify the updated "Missing production" analysis scenario.

## 4. Tolerance removal and records

- [x] 4.1 Remove the tolerance field from the plant type form and the scoring method panel. Make the worker default tolerance to 10. Verify saving a rule without tolerance returns 201.
- [x] 4.2 Update `docs/decisions.md` with the 0–100 scale, grade bands and verdict, keeping the bands as an open question for the farm owner, and add the 0002 deploy step to the README. Verify both files.

## 5. Integration

- [x] 5.1 Run `npm run build`, `openspec validate --all --strict` and the preview walkthrough. Verify every scenario in this change.

## Local verification

Implemented on codex/grades-and-comparison. Build and 38 Node tests pass, including grade boundaries, Welch intervals, N/A versus zero, rule/stage isolation, missing samples and rule creation without tolerance. All 13 OpenSpec items validate strictly. Browser walkthrough passed at 1440px and 390px with no horizontal scroll, in English and Indonesian. Checked clear winner, small gap, uncertain difference, one scored plant, target score 50 → B, missing Production, unscored treatments and plant/measure grades. Browser console had no errors.

The existing 0002 scale migration is already part of main. This change adds no database migration. The stored tolerance column is kept for compatibility and ignored by comparisons. Grade bands remain provisional for owner confirmation.
