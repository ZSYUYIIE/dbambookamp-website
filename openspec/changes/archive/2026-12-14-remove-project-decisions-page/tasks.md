# Tasks

## 1. Move the record

- [x] 1.1 Write `docs/decisions.md` with every decision, reason and open question from `worker/decisions.js`. Verify each topic and open question appears.
- [x] 1.2 Add a `context` entry to `openspec/config.yaml` pointing to `docs/decisions.md`, and replace the README "Project decisions" section with a link to it. Verify `openspec instructions proposal` output includes the context.

## 2. Remove the page

- [x] 2.1 Remove the decisions title, renderer and route from `web/app.js`. Verify the admin navigation no longer lists Project decisions and `#decisions` opens Analysis for an administrator and Score entry for staff.
- [x] 2.2 Delete `worker/decisions.js`, stop copying it in `scripts/build.mjs` and drop `decisions` from the state response. Verify `npm run build` passes and `/api/state` has no `decisions` field.

## 3. Integration

- [x] 3.1 Run `openspec validate --all --strict` and check the running preview at 1440px and 390px. Verify both pass.

## Workflow follow-up

- Archive the change after review. If the `project-decisions` spec is left with no requirements, delete it.
