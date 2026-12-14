# Design

## Context

Score entry (`Entry` in `web/workspace.jsx`) uses Mantine number inputs and a checkbox per measure. Plant type and experiment setup are HTML strings in `web/app.js` (`types()`, `experiments()`) handled by a delegated submit listener. Guides are stored as one string per measure. After `grade-and-chart-results`, scores are whole numbers from 0 to 100 and guides use "Instruction. 0 = … · 50 = … · 100 = …".

## Goals / Non-Goals

**Goals:**
- Every setup and scoring screen works one-handed at 390px, with controls at least 44px tall.
- No API or database changes.

**Non-Goals:**
- Offline drafts (a later step).
- Rewriting Analysis, Crop templates or Access in this change.

## Decisions

**Move plant type and experiment setup into React.** The step flow needs state across screens, Back without losing input, and live weight totals. Mantine is already loaded for analysis and score entry. Submission reuses the existing `request()` calls.

**Steps live in component state inside one screen.** `#types/new` and `#experiments/new` open the flows. Back is an in-flow button, which avoids partial saves on browser navigation. Leaving an edited flow asks for confirmation.

**Score buttons are a radio group per measure**, with 0–100 in tens plus N/A, giving 12 options in two rows of six on a phone. Exact reveals a numeric input (`inputmode="numeric"`, pattern `^\d{1,3}$`, 0–100). A radio group gives screen readers one choice per measure and arrow-key movement. Tens were chosen over a slider because a slider is hard to hit precisely with a thumb in the field.

**Weight balancing spreads a change across the other measures in proportion to their current weights**, or equally when they are all zero. It rounds to two decimals and puts the remainder on the last measure. This turns 50/25/25 + 5 into 55/22.5/22.5. Taking the change only from the last measure was rejected because it surprises people when that weight reaches zero.

**Guides stay one string, built from parts:** `"{guide} 0 = {low} · 50 = {mid} · 100 = {high}"`. `parseRubric()` splits stored strings for editing. Strings that do not match go entirely into the guide field, so no older text is lost.

**Plant ID ranges are expanded on the client** by `plantRange(prefix, from, to)` and sent as the existing `labels` array. The server keeps its 1–150 and uniqueness checks.

## Risks / Trade-offs

- [Two renderers during the transition] → Experiments and Plant types move to React here. Crop templates and Access stay HTML until a later change.
- [Proportional rounding drifts from multiples of 5] → Values display to one decimal and the total is always exactly 100.
- [A sticky Save bar covers content] → The form gets bottom padding equal to the bar's height.

## Migration Plan

None. This change ships after `grade-and-chart-results`.
