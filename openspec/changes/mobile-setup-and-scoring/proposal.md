# Proposal

## Why

Field staff and administrators use phones. Score entry asks staff to type numbers into small boxes, and setting up a plant type or experiment means one long form with free-text rubrics, weights that must add up by hand, and plant IDs typed one per line. People get stuck at 99% weights or give up on the form.

## What Changes

- **Score entry:** each measure has 0–10 buttons and N/A. "Decimal" opens a box that accepts up to two decimal places, for example 7.25. The Save button stays visible at the bottom of the screen, the growth stage carries over between plants, and the experiment summary sits above the form on phones.
- **Plant type setup:** one step per screen with Back and Next. The steps are crop (template or other), measure names, weights, what scores mean, then review.
- **Weights:** +/– buttons in 5% steps, which always keep the total at 100% by adjusting the other measures.
- **What scores mean:** each measure has a short "How to assess" line and three short fields for 0, 5 and 10, collapsed by default and prefilled from the template.
- **Experiment setup:** steps for name and treatment, crop, trial length (8, 10 or 12 months, or an end date) and plant IDs.
- **Plant IDs:** generated from a prefix and a range, for example "B" and 1 to 12 makes B-01 to B-12. Pasting a list stays available.
- Scores are stored with at most two decimal places.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `assessment`: score input and the two-decimal limit.
- `trials`: guided setup, balanced weights, structured rubrics and plant ID ranges.

## Impact

- `web/workspace.jsx`, `web/workspace.css`: score entry, and new React screens for plant type and experiment setup, replacing the HTML forms in `web/app.js`.
- `web/model.js`: weight balancing, rubric formatting and plant ID ranges.
- `worker/index.js`: two-decimal score check, and rubrics accepted as structured parts.
- `web/templates.js`: template rubrics split into a guide and 0/5/10 parts.
- No migration. Rubrics stay one text per measure, built from the parts.
