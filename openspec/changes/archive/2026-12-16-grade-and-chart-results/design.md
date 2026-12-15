# Design

## Context

Scores are stored per assessment as a JSON array of three numbers from 0 to 10 or `null`. `weighted()` in `web/model.js` multiplies by 10 to give a result out of 100. `summarize()` returns n, mean, SD and a 95% t interval per treatment. `comparison()` in `web/app.js` ranks treatments and computes the top-two gap. `Analysis` in `web/screens/results.jsx` renders the readout and rows with Mantine `Progress` bars. `rules.tolerance` is required by the worker. Rubric text is stored per rule version, and the templates use "… 0 = … · 5 = … · 10 = …".

## Goals / Non-Goals

**Goals:**
- One scale, 0–100, from entry to grade.
- One function maps a score to a grade, so analysis, plant details and measure views cannot disagree.
- The chart reads on a 390px phone without horizontal scrolling.

**Non-Goals:**
- The new tap-to-score controls (the `mobile-setup-and-scoring` change).
- Per-crop or editable grade bands.
- A chart library.

## Decisions

**Convert stored data in one migration rather than translating on read.** `0002_scores_out_of_100.sql` sets each score to `json_array(json_extract(scores,'$[0]') * 10, …$[1]…, …$[2]…)`. Scores always have three elements, so indexing avoids relying on `json_each` order, and `NULL * 10` stays `NULL` for N/A. Translating on read was rejected because every reader, and any export, would need to know which scale a row uses.

**Rewrite only guides in the template format.** The migration replaces `'· 5 = '` with `'· 50 = '` and `'· 10 = '` with `'· 100 = '` inside `rules.rubrics`. Free-text guides that do not use this format are left unchanged and listed in the deploy note for an administrator to review. Guessing at free text was rejected as unsafe.

**New scores are whole numbers.** The worker checks `Number.isInteger(score) && score >= 0 && score <= 100`. Converted old scores such as 72.5 stay valid in storage, because the check applies only to new submissions.

**Grade bands are 10 points wide, anchored so 50 (target met) is B.** A+ ≥ 90, A ≥ 80, A- ≥ 70, B+ ≥ 60, B ≥ 50, B- ≥ 40, C ≥ 30, D ≥ 20, F < 20. Bands use the unrounded score. Equal bands keep "one grade apart" exactly 10 points. A school 90/80/70 scale was rejected because meeting the target would earn a D.

**The verdict uses Welch's interval for the difference of two means**, with Welch–Satterthwaite degrees of freedom and the existing t table extracted into `tCritical(df)`, rounding fractional df down. Checking whether two separate intervals overlap was rejected because it is stricter than the real test and harder to explain. The 10-point minimum is fixed, not a setting. `rules.tolerance` stays in the schema. The worker stores 10 when it is absent.

**The chart is CSS, not a chart library.** Each row is a grid: name and grade, then a track with the mean as a filled bar and the interval as a 2px line with end ticks, positioned by percentage. Mantine `Progress` cannot draw the interval line, so it is replaced in analysis.

**Details stays in the existing plant drawer.** The drawer header gains n, SD and the interval. Each plant line shows its grade, and each measure shows its score and grade.

## Risks / Trade-offs

- [Worker deployed before migration 0002, so old 0–10 scores display as 0–10 out of 100] → The README and PR deploy note require 0002 first. The local preview applies it on start.
- [Migration run twice multiplies by 100] → `PRAGMA user_version` tracking prevents this locally. The deploy note says to run 0002 once on D1.
- [Fixed bands may not suit every crop] → Bands live in one constant in `web/model.js` and in `docs/decisions.md` for the farm owner to confirm.
- [Small samples rarely produce "Clear winner"] → The reason line says more plants are needed, which is the correct action.

## Current implementation

The 0–100 scale migration is already on main. This completion adds no migrations and must not rerun 0002 manually. Ranking lives in web/analysis.js, with charts and plant details in web/screens/results.jsx. Comparisons are exploratory for the top two observed means and assume independently treated plants. The method drawer explains the lack of adjustment for selecting treatments. Constant samples use a zero estimated standard error.

## Original scale migration plan

1. Back up the hosted D1 database.
2. Apply `0002_scores_out_of_100.sql` once.
3. Deploy the worker and front end together.
4. Rollback: restore the backup and redeploy the previous worker. Dividing by 10 also reverses the score conversion.
