# DBamboo Kamp Experiment

Agricultural experiment management and multi-criteria analysis. It runs as a Cloudflare Worker with a D1 database on free plans. Staff sign in with the Google account for an email the administrator has registered. Setup, updates and backups are in [docs/hosting.md](docs/hosting.md). The owner's one-page note is [docs/handover.md](docs/handover.md).

The analysis groups experiments by plant type, scoring rule version and growth stage. It shows weighted means, sample SD, plant counts, 95% t intervals and the rule's practical tolerance. Each plant can have one assessment per growth stage. New experiments default to ten calendar months. Administrators can enter a different duration or choose an exact end date. The Crop templates page prefills editable scoring rules for six fruit crops documented in Bintan.

Run `npm ci` and then `npm run dev` with Node.js 24 for a local preview. It uses a simulated administrator and separate SQLite data. Set `FIELD_LEDGER_DEV_DB` to a local filename to retain preview records. Run `npm run build` to create the worker bundle.

## Project decisions

The trial rules, their reasons and open questions for the farm owner are in [docs/decisions.md](docs/decisions.md). They are not shown in the app. Changes go through Git review. Keep this file suitable for a public repository.

## Development

Interface text lives in [web/i18n.js](web/i18n.js) in Indonesian and English. Add a key to both dictionaries; `node --test tests/` fails if an Indonesian entry is missing. The navigation, analysis dashboard and assessment form use React, Mantine and Lucide. The setup and administration screens still use the original HTML renderers. esbuild bundles the browser assets locally.

Use Node.js 24. Run `npm run dev` and open http://localhost:3000. Restart after editing. The local preview signs you in as the administrator `owner@local.test`; set `FIELD_LEDGER_DEV_EMAIL=staff@local.test` (after registering that email) to see the staff view. The deployed Worker signs people in with Google and keeps a signed session cookie. It needs the `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET` and `ADMIN_EMAILS` secrets and a D1 binding named DB. Emails in `ADMIN_EMAILS` are always administrators.

GitHub Actions checks every push (build, tests, OpenSpec, Worker bundle) and publishes `main` to Cloudflare after applying new migrations. See [docs/hosting.md](docs/hosting.md).

Database migrations live in [drizzle/](drizzle/). The Deploy workflow applies new migrations to the hosted D1 database before publishing the Worker that depends on them. The local preview applies pending migrations on start, including to a database kept with `FIELD_LEDGER_DEV_DB`.

## OpenSpec

[Current requirements](openspec/specs/) describe this branch. Use OpenSpec 2.4.1 to validate them with `npx --yes @fission-ai/openspec@2.4.1 validate --all --strict`. Generate the project skills locally with `npx --yes @fission-ai/openspec@2.4.1 init --tools codex --scope project` (or `--tools kiro`). Record future proposals under `openspec/changes/`. When a change affects farm practice, update [docs/decisions.md](docs/decisions.md) with its reason and any questions still open.

## Upgrading scoring

Back up the database and pause writes while applying migration 0002 and deploying the matching worker and client. Refresh existing tabs. The migration multiplies previous 0–10 scores by ten once, retaining historical precision and N/A. The worker requires scoreScale 100 on new submissions to prevent cached forms from writing ten-point scores. Original rubric text stays in earlier versions. The interface displays recognized anchors on the new scale and marks unrecognized guides for manual review.

Run `node --test tests/*.test.mjs` with Node 24 to check templates, weighting, migration and translations.
