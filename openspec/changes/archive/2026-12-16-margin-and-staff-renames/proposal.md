# Proposal

## Why

Results judged the weighted score against the crop's practical difference margin, but showed each measure with a plain "Top two" headline. Readers took "Top two" as a weaker result when it only meant "not judged". Plant IDs could only be corrected by an administrator from the experiment page, which staff never see, so a mistyped ID stayed wrong until an administrator found it.

## What Changes

- The crop's practical difference margin applies to production, trunk and leaf views as well as the weighted score. Each view's headline is "No practical difference" or "A clear leader".
- Anyone who scores can rename a plant from the scoring screen. Adding and removing plants stays with administrators. The new ID must still be unique within the experiment.

## Capabilities

### Modified Capabilities

- `analysis`: the margin applies to every measure view.
- `trials`: staff can correct plant IDs.

## Impact

- `web/screens/results.jsx`, `web/i18n.js`: one headline rule for every view; the method sheet and crop form say the margin covers each measure.
- `worker/index.js`: `/api/plants/update` is open to staff and returns the renamed plant.
- `web/screens/score.jsx`, `web/shell.jsx`, `web/data.js`: a Rename button beside the plant heading; the new name is applied without reloading.
