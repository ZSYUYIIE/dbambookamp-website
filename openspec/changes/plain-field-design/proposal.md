# Proposal

## Why

The app still reads as generated. It uses the average patterns of AI-made pages: an uppercase kicker above every title, a drawn landscape with a sun and contour lines, a mint panel over a grid of arrow cards, a tinted band of big KPI numbers, middot separators in every line, an icon on every link and tight negative tracking on every heading. None of it tells a field worker anything. Two visual systems (Mantine screens and the older HTML forms) and three greens add to the feeling that nobody decided how it should look.

Field staff use it on phones in the sun. Mantine's 14px inputs make iOS zoom on focus, hover styles stick after a tap and the save button scrolls away.

## What Changes

Direction: a field notebook, not a dashboard. Paper-white background, ink text, ruled lists, one green.

- Remove the kicker lines, the drawn landscape, the arrow card grid, the KPI band, nav icons and middot separators. Use plain titles, labelled fields and a plain crop list (Indonesian name first).
- One typeface with tabular figures for the whole app, self-hosted (no third-party font request). Plant IDs are set like the printed tag on the plant: monospace, outlined.
- One green (`--action`) for primary actions and the leading result. Neutral surfaces. Status colours only for scored, pending and error. Remove mint tints and the extra greens.
- Heading tracking −0.02em on large headings only; none on body text.
- The first-run screen shows a photo of the farm's own plots if the owner provides one, with no caption. Otherwise no picture.
- Phone baseline from `mobile-native`: 16px inputs on coarse pointers, `viewport-fit=cover`, safe-area padding on the pinned save bar, `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation` on controls, hover styles inside `@media (hover: hover) and (pointer: fine)`.
- Motion: press feedback only (`:active` scale 0.97, 120ms ease-out) and Mantine's existing drawer and modal transitions. Nothing animates on load. Respect `prefers-reduced-motion`.
- The analysis measure switch becomes a select under 760px.

No behaviour, data or API change, so `skip_specs` is set.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.

## Impact

`web/workspace.css`, `web/style.css`, `web/index.html` (viewport and theme colour), `web/workspace.jsx` (markup for titles, rows and plant tags; removing the `Orchard` component and nav icons), a font file under `web/fonts/`, and `scripts/build.mjs` to copy it. Best done after `connect-crop-workflow`, when only React screens remain.

## Open question

Does the farm have a logo and photographs of its plots that may be used in the app?
