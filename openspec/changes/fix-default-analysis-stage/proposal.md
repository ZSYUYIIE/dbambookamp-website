# Proposal

## Why

Analysis chose its growth stage once, when the workspace had no scores, and kept Baseline after scores arrived at a later stage. Users then saw 0 scored and could think their entries were lost.

## What Changes

- Until the user picks a growth stage, analysis shows the latest stage that has scores for the selected crop and rule version, and updates when new scores arrive.
- A stage the user picks stays selected until they change the plant type or rule version.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `analysis`: adds how the default growth stage is chosen.

## Impact

`web/app.js` only.
