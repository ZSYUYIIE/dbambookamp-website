# Proposal

## Why

Field staff and administrators use phones. Score entry asks staff to type numbers into small boxes. Setting up a plant type or experiment means one long form with free-text guides, weights that must add up by hand, and plant IDs typed one per line. People get stuck at 99% weights or give up on the form.

This change builds on `grade-and-chart-results`, which moves scores to whole numbers from 0 to 100.

## What Changes

- **Score entry:**
  - Each measure has buttons for 0, 10, 20 … 100 and N/A. "Exact" opens a box for any whole number from 0 to 100, such as 73.
  - The Save button stays visible at the bottom of the screen and moves to the next plant.
  - The growth stage carries over between plants.
  - On phones, the experiment summary sits above the form.
- **Plant type setup:** one step per screen with Back and Next. The steps are crop (template or other), measure names, weights, what scores mean, then review.
- **Weights:** +/– buttons in 5% steps that always keep the total at 100% by adjusting the other measures.
- **What scores mean:** each measure has a short "How to assess" line and three short fields for 0, 50 and 100. They are collapsed by default and prefilled from the template.
- **Experiment setup:** steps for name and treatment, crop, trial length (8, 10 or 12 months, or an end date) and plant IDs.
- **Plant IDs:** generated from a prefix and a range, for example "B" and 1 to 12 makes B-01 to B-12. Pasting a list stays available.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `assessment`: tap-to-score input.
- `trials`: guided setup, balanced weights, structured score guides and plant ID ranges.

## Impact

- `web/workspace.jsx`, `web/workspace.css`: score entry, plus new React screens for plant type and experiment setup that replace the HTML forms in `web/app.js`.
- `web/model.js`: weight balancing, guide formatting and plant ID ranges.
- No API or database changes beyond `grade-and-chart-results`. Guides stay one text per measure, built from the parts.
