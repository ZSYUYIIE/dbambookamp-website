# Tasks

## 1. Tokens

- [ ] 1.1 Replace colour variables with `--ink`, `--muted`, `--line`, `--paper`, `--surface`, `--action`, `--scored`, `--pending` and `--error`, and point the Mantine theme at `--action`. Verify `grep -n "#[0-9a-f]\{6\}" web/*.css` only finds the token definitions and that body and muted text keep 4.5:1 contrast.
- [ ] 1.2 Self-host one typeface with tabular figures and Indonesian glyph coverage, and set heading tracking to −0.02em on large headings only. Verify no request leaves the origin in the network panel.

## 2. Remove generic patterns

- [ ] 2.1 Remove the kicker lines, the `Orchard` component, the arrow card grid, nav icons and the KPI band. Replace middot separators with labelled fields. Verify `grep -n "eyebrow\|Orchard\|·" web` finds nothing in rendered strings.
- [ ] 2.2 Render plant IDs as tags in scoring, the plant drawer and the experiment page. Verify long IDs (40 characters) wrap without overflow at 390px.

## 3. Phone baseline

- [ ] 3.1 Apply the `mobile-native` baseline: viewport and safe areas, 16px inputs on coarse pointers, tap highlight, `touch-action`, gated hover, pinned save bar. Verify on a real phone that focusing an input does not zoom and hover states do not stick.
- [ ] 3.2 Add press feedback and `prefers-reduced-motion`. Make the measure switch a select under 760px.

## 4. Integration

- [ ] 4.1 Run `npm run build` and compare every screen at 390px and 1440px against the review in `docs/design-review.md`.
