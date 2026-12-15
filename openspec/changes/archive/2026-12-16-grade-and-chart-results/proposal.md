# Proposal

## Why

Staff score each measure from 0 to 10, results show out of 100, and practical tolerance is another number out of 100 that administrators can set up to 100, which makes every comparison "no practical difference". Farm staff do not read these mixed scales easily. They need one scale, a grade they recognise, a picture of how treatments compare and a verdict in plain words.

## What Changes

- **BREAKING** Measures are scored from 0 to 100 in whole numbers, the same scale as the result and the grades. A migration multiplies stored scores by 10, so existing results and rankings are unchanged.
- Scoring guides use 0, 50 and 100. The migration rewrites stored guides that use the template format ("· 5 = … · 10 = …"), and the crop templates are updated.
- Every score out of 100 gets a letter grade. Meeting the trial target (50) is a B. Only exceeding the target earns an A. Treatments, plants and individual measures are all graded.
- Analysis shows a horizontal bar chart: one bar per treatment, best first, with its grade and a line showing its 95% range. The numbers table moves behind a Details tap.
- **BREAKING** The administrator-set practical tolerance is no longer shown, edited or used. The verdict compares the top two treatments in plain words:
  - "Clear winner" when they are at least one grade apart (10 points) and the 95% interval for their difference excludes zero.
  - "Too close to call" otherwise, with the reason: less than one grade apart, or more plants needed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `assessment`: scores are whole numbers from 0 to 100, and the weighted result no longer multiplies by ten.
- `analysis`: grades, the verdict and the chart replace practical tolerance, and measure views use 0–100.

## Impact

- `drizzle/0002_scores_out_of_100.sql`: multiplies stored scores by 10 and rewrites template-format guides.
- `web/model.js`: weighted score, grade bands and the difference interval.
- `web/workspace.jsx`, `web/workspace.css`: chart, verdict and grades in analysis and plant details. The current score entry boxes accept 0–100 until the mobile change replaces them.
- `web/app.js`, `worker/index.js`: the plant type form stops asking for tolerance. The worker checks whole scores from 0 to 100 and stores tolerance 10 when absent.
- `web/templates.js`, `scripts/dev.mjs` default guides: 0/50/100 wording.
- `docs/decisions.md`: the scale, grade bands and verdict replace the tolerance entry.
- The hosted D1 database needs migration 0002 before this worker is deployed.
