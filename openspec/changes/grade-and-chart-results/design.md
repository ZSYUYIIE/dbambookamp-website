# Design

## Context

`summarize()` in `web/model.js` returns n, mean, SD and a 95% t interval per treatment. `comparison()` in `web/app.js` ranks treatments and computes the top-two gap, and `Analysis` in `web/workspace.jsx` renders the readout and a row layout with Mantine `Progress` bars. `rules.tolerance` is required by the worker and stored per rule version.

## Goals / Non-Goals

**Goals:**
- One function maps a score to a grade, so analysis and plant details cannot disagree.
- The chart reads on a 390px phone without horizontal scrolling.

**Non-Goals:**
- Per-crop grade bands or editable bands.
- Comparing more than the top two treatments in the verdict.
- A chart library.

## Decisions

**Grade bands are 10 points wide, anchored so 50 (target met on every measure) is B.** A+ ≥ 90, A ≥ 80, A- ≥ 70, B+ ≥ 60, B ≥ 50, B- ≥ 40, C ≥ 30, D ≥ 20, F < 20. Bands use the unrounded score so a 79.96 mean reads A- while displaying 80.0. Equal 10-point bands keep the verdict's "one grade apart" meaning exact. A usual 90/80/70 school scale was rejected because a plant meeting its target would get a D.

**The verdict uses Welch's interval for the difference of two means.** It does not assume equal variance between treatments, and its degrees of freedom come from the Welch–Satterthwaite formula. The t critical value reuses the existing table in `summarize()`, extracted into a shared `tCritical(df)` with fractional df rounded down (slightly conservative). Checking whether the two separate intervals overlap was rejected because it is stricter than the real test and harder to explain.

**The 10-point minimum is fixed, not a setting.** It equals one grade, which is the explanation shown to users: "less than one grade apart". `rules.tolerance` stays in the schema. The worker stops requiring it and stores 10 when it is absent, so older clients and existing rows stay valid.

**The chart is CSS, not a chart library.** Each row is a grid: name and grade, then a bar track with the mean as a filled bar and the interval as a 2px line with end ticks positioned by percentage. This matches the existing CSS approach, adds no bundle size and wraps cleanly on phones. Mantine `Progress` cannot draw the interval line, so it is replaced in analysis.

**Details stays in the existing plant drawer.** The drawer header gains n, SD and the interval, and each plant line shows its grade. The table columns are removed from the main view.

## Risks / Trade-offs

- [Fixed bands may not suit every crop] → Bands live in one constant in `web/model.js` and are recorded in `docs/decisions.md` for the farm owner to confirm.
- [Small samples rarely produce "Clear winner"] → The reason line says more plants are needed, which is the correct action.
- [Dropping tolerance from the form while old rules hold other values] → Analysis ignores stored values, so all rules behave the same.

## Migration Plan

No database migration. Deploy the worker and front end together.

## Open Questions

- Should the farm owner see the grade bands written on screen, for example in the scoring method panel? This changes only copy.
