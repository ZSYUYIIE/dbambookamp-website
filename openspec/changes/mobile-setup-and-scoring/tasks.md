# Tasks

> Tasks 1.1 (`balanceWeights`, `plantRange`), 3.1, 3.2, 4.1 and 4.2 were built in `connect-crop-workflow` on the crop and experiment pages. The rubric helpers in 1.1 and the score entry tasks in section 2 remain here.

## 1. Shared helpers

- [ ] 1.1 Add `balanceWeights`, `formatRubric`, `parseRubric` and `plantRange` to `web/model.js`. Verify with a `node -e` check: 50/25/25 +5 gives 55/22.5/22.5, and 100/0/0 +5 is unchanged. Every template guide round-trips, an unmatched string lands in the guide field, and B 1–12 gives B-01…B-12.

## 2. Score entry

- [ ] 2.1 Replace the number inputs and N/A checkboxes with a radio group (0–100 in tens, plus N/A) and an Exact whole-number input per measure. Show the guide as three lines. Verify the "Tapped score" and "Exact score" scenarios at 390px.
- [ ] 2.2 Keep Save visible at the bottom on phones, carry the stage between plants, and place the experiment summary above the form under 760px. Verify by scoring three plants in a row at 390px.

## 3. Plant type setup

- [ ] 3.1 Build the five-step flow in React and remove `types()` from `web/app.js`. Verify the "Going back" scenario and that nothing is saved before review.
- [ ] 3.2 Add the weight +/– controls and the guide fields. Verify both "Balanced weights" scenarios and the "Banana bunch weight" scenario.

## 4. Experiment setup

- [ ] 4.1 Build the experiment steps in React, with 8, 10 and 12 month choices and a custom end date, and remove `experiments()` from `web/app.js`. Verify the "A short month ends the trial" and "Invalid window" scenarios.
- [ ] 4.2 Add the prefix-and-range plant ID option next to paste. Verify the "Range" scenario and that 151 IDs are refused.

## 5. Integration

- [ ] 5.1 Run `npm run build`, `openspec validate --all --strict` and a full walkthrough at 390px and 1440px from an empty database. Verify every scenario in this change and no page errors.
