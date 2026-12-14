# Tasks

## 1. Tokens

- [x] 1.1 Replace colour variables with tokens (`--page`, `--panel`, `--soft`, `--brand`, `--ink`, `--body`, `--muted`, `--line`, `--scored`, `--pending`, `--error`) and point the Mantine theme at a forest palette. A few tints for borders of status chips are still literal hex values in `web/style.css`.
- [ ] 1.2 Self-host the heading, text and label typefaces with tabular figures and Indonesian glyph coverage. Today the font stacks fall back to system faces. Verify no request leaves the origin in the network panel.

## 2. Remove generic patterns

- [x] 2.1 Remove the kicker lines, the `Orchard` component, the arrow card grid, nav icons and the KPI band. Middots remain only in the template weight line.
- [x] 2.2 Render plant IDs as tags in scoring, the plant drawer and the experiment page. Verified no overflow at 375px.

## 3. Phone baseline

- [x] 3.1 Apply the phone baseline: `viewport-fit=cover`, safe areas, 16px inputs on coarse pointers, tap highlight, `touch-action`, hover gated by `(hover: none)`, pinned save bar. Checked in the browser's phone emulation; not yet on a real phone.
- [x] 3.2 Add press feedback (scale 0.97) and `prefers-reduced-motion`. The measure switch is a select under 760px.

## 4. Integration

- [x] 4.1 Run `npm run build` and compare every screen at 375px and desktop.
