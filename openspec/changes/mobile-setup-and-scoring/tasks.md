# Tasks

## 1. Shared helpers

- [ ] 1.1 Add `balanceWeights`, `formatRubric`, `parseRubric` and `plantRange` to `web/model.js`. Verify with a `node -e` check: 50/25/25 +5 → 55/22.5/22.5, 100/0/0 +5 unchanged, every template rubric round-trips, an unmatched string lands in the guide, and B 1–12 → B-01…B-12.
- [ ] 1.2 Reject scores with more than two decimals in `worker/index.js` and on the client. Verify 7.25 saves (201) and 7.255 returns 400.

## 2. Score entry

- [ ] 2.1 Replace number inputs and N/A checkboxes with a 0–10 + N/A radio group and a Decimal input per measure. Show the score guide as three lines. Verify the "Whole score" and "Decimal score" scenarios at 390px.
- [ ] 2.2 Keep Save visible at the bottom on phones, carry the stage between plants, and place the experiment summary above the form under 760px. Verify by scoring three plants in a row on a 390px viewport.

## 3. Plant type setup

- [ ] 3.1 Build the five-step flow in React and remove `types()` from `web/app.js`. Verify the "Going back" scenario and that nothing is saved before review.
- [ ] 3.2 Add the weight +/– controls and the score guide fields. Verify both "Balanced weights" scenarios and the "Banana bunch weight" scenario.

## 4. Experiment setup

- [ ] 4.1 Build the experiment steps in React with 8, 10 and 12 month choices and a custom end date, and remove `experiments()` from `web/app.js`. Verify the existing "A short month ends the trial" and "Invalid window" scenarios.
- [ ] 4.2 Add the prefix-and-range plant ID option next to paste. Verify the "Range" scenario and that 151 IDs are refused.

## 5. Integration

- [ ] 5.1 Run `npm run build`, `openspec validate --all --strict` and a full walkthrough at 390px and 1440px from an empty database. Verify every scenario in this change and no page errors.
