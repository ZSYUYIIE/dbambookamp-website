# Proposal

## Why

Analysis shows a table of means, SDs and confidence intervals, plus a "practical tolerance" verdict that depends on a number administrators set out of 100 while scoring happens out of 10. Farm staff do not read these figures easily, and a tolerance of 100 makes every comparison "no practical difference". Staff need a grade they recognise, a picture of how treatments compare, and a verdict in plain words.

## What Changes

- Each weighted score out of 100 gets a letter grade. Meeting the trial target (a score of 5 on every measure, 50 out of 100) is a B. Only exceeding the target earns an A.
- Each treatment's grade comes from its mean. Each plant's grade appears in plant details.
- Analysis shows a horizontal bar chart: one bar per treatment, best first, with its grade and a line showing its 95% range. The numbers table moves behind a Details tap.
- **BREAKING** The administrator-set practical tolerance is no longer shown, edited or used. The verdict compares the top two treatments in plain words:
  - "Clear winner" when they are at least one grade apart (10 points) and the 95% interval for their difference excludes zero.
  - "Too close to call" otherwise, with the reason: less than one grade apart, or more plants needed.
- Measure views (0–10) show the chart without grades or a verdict.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `analysis`: replaces the practical tolerance requirement with grades, the verdict and the chart.

## Impact

- `web/model.js`: grade bands and the difference interval.
- `web/workspace.jsx`, `web/workspace.css`: chart, verdict and grades in analysis and plant details.
- `web/app.js`, `worker/index.js`: the plant type form stops asking for tolerance. New rules store the default of 10 so the column stays valid.
- `docs/decisions.md`: grade bands and the verdict replace the tolerance entry.
- No migration. Existing tolerance values are kept but ignored.
