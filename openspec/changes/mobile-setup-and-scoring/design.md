# Design

## Context

Score entry (`Entry` in `web/workspace.jsx`) uses Mantine number inputs and a checkbox per measure. Plant type and experiment setup are HTML strings in `web/app.js` (`types()`, `experiments()`) handled by a delegated submit listener. Rubrics are stored as one string per measure, and the templates already follow "Instruction. 0 = … · 5 = … · 10 = …".

## Goals / Non-Goals

**Goals:**
- Every setup and scoring screen works one-handed at 390px, with controls at least 44px tall.
- Existing rules, rubrics and scores need no migration.

**Non-Goals:**
- Offline drafts (a later step).
- Rewriting Analysis or Access in this change.

## Decisions

**Move plant type and experiment setup into React.** The step flow needs state across screens, Back without losing input, and live weight totals. Building it in the HTML string renderer would mean hand-written state and re-render code. Mantine is already loaded for analysis and score entry. Submission reuses the existing `request()` calls, so the API is unchanged apart from the checks below.

**Steps are routes inside one screen, not separate hash routes.** `#types/new` opens the flow and the step index lives in component state. This keeps Back as an in-flow button and avoids partial saves on browser navigation. Leaving the flow asks for confirmation if anything was edited.

**Score buttons are a radio group per measure.** Eleven buttons plus N/A wrap into two rows of six on a phone. Decimal reveals a text input with `inputmode="decimal"` checked against `^\d{1,2}(\.\d{1,2})?$` and 0–10. A radio group gives screen readers one choice per measure and arrow-key movement for free.

**Weight balancing spreads the change across the other measures in proportion to their current weights**, or equally when they are all zero, and rounds to two decimals with the remainder on the last measure. This keeps 50/25/25 + 5 at 55/22.5/22.5. Fixing only the last measure was rejected because it surprises people when the last weight hits zero.

**Rubrics stay one string, built from parts:** `"{guide} 0 = {low} · 5 = {mid} · 10 = {high}"`. A `parseRubric()` function splits stored strings for editing. Strings that do not match go entirely into the guide field, so no older rubric is lost. This avoids a migration and keeps the worker's 400-character limit meaningful. Template rubrics already match the format.

**Two-decimal scores are enforced on the server** with the same check used for weights (`Math.abs(v * 100 - Math.round(v * 100)) < 1e-7`).

**Plant ID ranges are expanded on the client** by `plantRange(prefix, from, to)`, then sent as the existing `labels` array. The server keeps its 1–150 and uniqueness checks.

## Risks / Trade-offs

- [Two renderers during the transition] → Experiments and Plant types move to React in this change. Crop templates and Access stay as HTML until a later change.
- [Proportional rounding drifts away from multiples of 5] → Displayed values round to one decimal and the total is always exactly 100.
- [A sticky Save bar covers content] → The form gets bottom padding equal to the bar's height.

## Migration Plan

No database migration. Deploy the worker and front end together, because the worker starts rejecting scores with more than two decimals.
