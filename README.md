# Field Ledger

Agricultural experiment management and multi-criteria analysis. Sites hosts the application privately and stores workspace records in D1. Staff need both Site access and an email registered by the workspace administrator.

The analysis groups experiments by plant type, scoring rule version and growth stage. It shows weighted means, sample SD, plant counts, 95% t intervals and the rule's practical tolerance. Each plant can have one assessment per growth stage. New experiments default to ten calendar months. Administrators can enter a different duration or choose an exact end date. The Crop templates page prefills editable scoring rules for six fruit crops documented in Bintan.

Run `npm ci` and then `npm run dev` with Node.js 24 for a local preview. It uses a simulated administrator and separate SQLite data. Set `FIELD_LEDGER_DEV_DB` to a local filename to retain preview records. Run `npm run build` to create the worker bundle.

## Project decisions

Open **Project decisions** as an administrator to review the trial rules and questions for the farm owner. The read-only record lives in [worker/decisions.js](worker/decisions.js). Changes go through Git review. Keep this file suitable for a public repository.

## Development

The navigation, analysis dashboard and assessment form use React, Mantine and Lucide. The setup and administration screens still use the original HTML renderers. esbuild bundles the browser assets locally.

Use Node.js 24. Run `npm run dev` and open http://localhost:3000. Restart after editing. The local server simulates a signed-in administrator on loopback. The deployed worker expects a trusted host providing authenticated identity headers and a D1 binding named DB. The first signed-in visitor to an empty workspace becomes administrator, so initialize it with owner-only access. This repository builds the worker separately from the hosted site.

Database migrations live in [drizzle/](drizzle/). Apply any new migration to the hosted D1 database before deploying the worker that depends on it. The local preview applies pending migrations on start, including to a database kept with `FIELD_LEDGER_DEV_DB`.

## OpenSpec

[Current requirements](openspec/specs/) describe this branch. Use OpenSpec 2.4.1 to validate them with `npx --yes @fission-ai/openspec@2.4.1 validate --all --strict`. Generate the project Codex skills locally with `npx --yes @fission-ai/openspec@2.4.1 init --tools codex --scope project`. Record future proposals under `openspec/changes/`. When a change affects farm practice, update the decision record with its reason and any questions still open.
