# Tasks

## 1. Remove sample mode

- [x] 1.1 Remove `web/demo.js`, the demo state, `demoWrite` and the mode switch. Verify `grep -ri demo web` finds nothing and `npm run build` passes.
- [x] 1.2 Show the load error when `/api/state` fails. Verify a failed request shows the error and no records.

## 2. Integration

- [x] 2.1 Run the preview on an empty database, set up a crop from a template, register an experiment and score a plant. Verify each screen at 1440px and 390px with no page errors.
