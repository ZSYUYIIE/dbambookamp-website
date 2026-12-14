# Design review, December 2026

A walkthrough of the local preview (empty workspace → Banana crop from template → two experiments → scoring → analysis) at desktop and 375px phone width. Findings are grouped by what the user complained about: the scattered workflow, the generic "AI" look, and the missing Indonesian language. Each fix is tied to an OpenSpec change under `openspec/changes/`.

Lenses used: OpenSpec (current specs and open changes), `design:design-critique`, ponytail (smallest complete change), taste-skill (art direction, no generic pages), ui-ux-pro-max (priority checklist: accessibility, touch, forms, navigation), and Emil Kowalski's skills (`mobile-native`, the UI cheatsheet, motion rules).

## 1. The workflow is organised by function, not by the thing people work on

People think "the banana crop", "the compost trial", "plant BC-04". The app splits each of these across pages:

| What a person wants | Where it lives today |
| --- | --- |
| Start a crop | Analysis empty state, the Crop templates page (under More) and the Plant types form (under More). Three entry points, two template lists. |
| Change a crop's measures or weights | Plant types → "New rule version". The form above the list stays "New plant type", so after saving it resets to a blank crop called Production / Trunk / Leaf and it looks like nothing saved. |
| Start an experiment | Experiments page, a separate form. The crop is picked as "Banana · version 1". |
| Add plants to an experiment | Typed one per line at creation, or later through "Add plant" on Score entry. Not on the experiment itself. |
| Fix an experiment's name or dates | Not possible. |
| See an experiment's results | Not linked from the experiment. Analysis groups by crop, stage and rule version instead. |
| Score | Score entry opens with stage "Choose stage", so the plant list has no ticks and you cannot tell which plants are done until you pick one. |

Other gaps:

- "Rule version" and "scoring rule" are system words. People edit "how this crop is scored". Versions only matter when an experiment already uses the old one, and the app can say that in one sentence when it happens.
- Analysis always shows three selects (plant type, stage, rule version), even when a crop has one version.
- The workspace loads once. Records saved on another phone do not appear until a reload.
- Setup and admin pages are HTML strings in `web/app.js`. Analysis and scoring are React and Mantine. They look and behave like two apps: different inputs, buttons, select arrows and spacing.

**Fix (OpenSpec `connect-crop-workflow`).** Organise around three objects. Each has one page and its next step is on that page.

```
Results          Crops                         Scoring
(compare)        └ Banana                      (staff home)
                   ├ How it is scored (edit)     pick experiment → pick round → plant queue
                   ├ Experiments
                   │  └ Compost trial
                   │     ├ details (edit)
                   │     ├ plants (add, range, paste)
                   │     ├ progress by round → Score
                   │     └ → Results for this crop
                   └ + New experiment
```

Navigation becomes Results · Crops · Scoring, with Team and Language in the account menu. Staff see Scoring only. Templates become the "Add crop" picker, not a page. This also replaces the setup steps in `mobile-setup-and-scoring` (which proposed the same guided forms but kept them on separate pages), so that change should be narrowed to score entry.

Ponytail check: no new library. The work deletes the HTML renderers in `web/app.js` and moves those forms into the React screens that already exist.

## 2. Why it still looks AI-made

Each item is a pattern that appears on generated pages because it is the average, not because it fits a field trial tool.

| Pattern | Where | Replace with |
| --- | --- | --- |
| Uppercase letter-spaced kicker above every title ("BINTAN · FIELD TRIALS", "TRIAL ANALYSIS") | Analysis, first run | Nothing. The title alone. |
| Drawn landscape: sun, rolling hills, contour lines, three lollipop trees | First-run panel | A photo of the farm's own plots if the owner has one, otherwise no picture. taste-skill: real material or none. |
| Mint hero panel and a 3×2 grid of cards with arrow icons | First run | A plain list of crops, Indonesian name first, one "Add crop" button. |
| KPI band: big "66.6 / 100" and "12 / 16" in a tinted strip | Analysis | One sentence verdict and the ranked bars (`grade-and-chart-results` already plans the chart). |
| Middot separators everywhere ("Banana · Vegetative", "Block A · Rule v1", "Compost 5 kg · Block A") | Titles, rows, drawers | Labelled fields, or plain words ("Banana, vegetative stage"). |
| An icon on every nav link, a sprout logo next to the wordmark | Header | Text links. The farm's own mark if there is one. |
| Tight negative tracking on all headings (−0.045em on h1, −0.05em on the wordmark) | Global | −0.02em on large headings only (Emil's cheatsheet), none on body sizes. |
| Jargon headline "Within tolerance" / "Above tolerance" | Analysis | Plain words: "Too close to call" / "Compost trial is ahead" (already in `grade-and-chart-results`). |
| Two greens (`#096556` theme, `#075e52` CSS, `#345b45` legacy hover) and mint tints on many surfaces | Global | One green for actions and the leading result. Neutral surfaces. Status colours only for scored, pending and error. |
| `system-ui` everywhere, Mantine defaults left as is | Global | One typeface with tabular figures for the whole app, and plant IDs set like the printed tag on the plant (monospace, outlined). That one detail ties the screen to the field. |

**Direction: a field notebook, not a dashboard.** Paper-white background, ink text, a ruled list for plants and results, one green. Plant IDs look like tags. Numbers line up. No decoration that is not information.

**Fix (OpenSpec `plain-field-design`, presentation only).**

## 3. Phone and accessibility findings

Field staff score on phones, so these matter more than desktop polish.

| Finding | Severity | Fix |
| --- | --- | --- |
| Mantine inputs default to 14px. iOS zooms the page when one is focused and does not zoom back. | High | 16px inputs on coarse pointers (`mobile-native` §4). Never disable zoom. |
| Score entry is three small number boxes with a "/ 100" suffix and an N/A checkbox at the far edge. | High | Tap-to-score buttons and an Exact field (already in `mobile-setup-and-scoring`). |
| Save sits at the bottom of a long form and is not pinned. | High | Pinned save bar with `env(safe-area-inset-bottom)` padding; add `viewport-fit=cover`. |
| Stage defaults to "Choose stage", so ticks in the plant list are missing. | High | Pick experiment and round first, remember them per device. |
| Hover styles (`.trial-row:hover`, nav links, `.trial-name:hover`) are not gated, so they stick after a tap. | Medium | Wrap in `@media (hover: hover) and (pointer: fine)`. |
| Grey tap flash, no press feedback. | Medium | `-webkit-tap-highlight-color: transparent`, `:active { transform: scale(0.97) }` at 100–160ms ease-out. |
| Analysis measure switch wraps into a 2×2 grid of long crop measure names on phones. | Medium | A select on narrow screens. |
| One `theme-color`. | Low | Match the header colour; fine while there is no dark mode. |

Contrast passes for body and muted text (`#536768` on `#f6f6f0` is about 5.6:1). Focus rings are visible. Labels are real `<label>`s.

## 4. Indonesian

Every label, message, date and number is hard-coded English: about 160 strings in `web/`, 28 error messages in `worker/index.js`, the default guides in `web/model.js` and the six crop templates. Dates use `en-GB`. Growth stages are stored as English words in the database.

**Fix (OpenSpec `add-indonesian-language`).** Indonesian by default, English as a switch in the account menu, remembered on the device. One dictionary module, no i18n library. Stored stage names stay in English as keys and are only translated for display. Worker errors gain a stable code that the client translates. Templates are offered in the selected language; once saved, a crop keeps the words the administrator saved.

The draft translations need a check by someone at the farm, especially crop measure names, the stage names and the 0/50/100 descriptions. These are listed as open questions in `docs/decisions.md`.

## 5. OpenSpec housekeeping

- Five changes are complete but not archived: `add-crop-measure-labels`, `clarify-trial-workflow`, `fix-default-analysis-stage`, `remove-project-decisions-page`, `remove-sample-mode`. The main specs therefore still describe practical tolerance as the verdict, "production, trunk or leaf" names and a Project decisions page that no longer exists. Archive them so `openspec/specs/` matches the app.
- `grade-and-chart-results` is part done: the 0–100 migration shipped, grades, chart, verdict and tolerance removal did not (tolerance is still on the plant type form and in the analysis readout).
- `mobile-setup-and-scoring` is not started. Its setup half overlaps `connect-crop-workflow`.

## Suggested order

1. Archive the finished changes (no code).
2. `add-indonesian-language`. Every later screen is then written once, with translation keys, instead of twice.
3. `connect-crop-workflow`, folding in the setup half of `mobile-setup-and-scoring`.
4. Finish `grade-and-chart-results` and the score-entry half of `mobile-setup-and-scoring`.
5. `plain-field-design`, applied across the now-single React app.
