# Tasks

- [x] Persist and restore new scores and corrections with per-user and per-assessment isolation.
- [x] Clear drafts only after successful submission or confirmed discard. Handle browser storage failures visibly.
- [x] Identify draft plants and protect restored corrections from stale submitted values.
- [x] Include grades in submitted-score views and spreadsheet exports, and link completed stages to Results.
- [x] Clarify incomplete comparisons and scoring version separation in both languages.
- [x] Update decisions and privacy text for browser drafts.
- [x] Complete automated checks, local browser walkthroughs and Worker bundle verification before deployment.

Verified locally with 44 Node tests, 14 strict OpenSpec validations, formatting, browser restoration after navigation and refresh, failed saves and reconnect retry, changed-record protection, discard, grades, completed-stage navigation, version groups, provisional leaders, Indonesian and English, and 390px mobile layout without horizontal scrolling.
