# Proposal

## Why

The Project decisions page shows internal project notes, such as reasons for defaults and open questions for the farm owner, inside the product that staff and administrators use every day. These notes belong with the people building Field Ledger, not in the app.

## What Changes

- **BREAKING** Remove the Project decisions page, its navigation entry and the `decisions` field in the workspace state response.
- Move the decision record, with its reasons and open questions, to `docs/decisions.md`.
- Point OpenSpec work at `docs/decisions.md` through `openspec/config.yaml`, so proposals that affect farm practice update it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `project-decisions`: the administrator review page is removed.

## Impact

- `web/app.js`: remove the page renderer, the title and the route.
- `worker/index.js`, `worker/decisions.js`, `scripts/build.mjs`: stop bundling and returning decisions.
- `README.md`, `openspec/config.yaml`, new `docs/decisions.md`.
- An old `#decisions` link opens the default page for the user's role.
