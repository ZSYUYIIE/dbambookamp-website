# Proposal

## Why

Administrators opening an empty workspace saw made-up mango and banana trials behind a "Sample data" switch. Real users should only ever see the farm's own records.

## What Changes

- Remove sample mode, its header switch and the sample records in `web/demo.js`.
- An empty workspace shows the existing empty states, such as "Set up your first plant type".
- If the workspace cannot load, the app shows the error instead of falling back to sample records.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. Sample mode was not part of any spec, so `skip_specs` is set.

## Impact

`web/app.js`, `web/workspace.jsx`, deleted `web/demo.js`.
