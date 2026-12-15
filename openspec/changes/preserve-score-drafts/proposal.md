# Preserve score drafts and clarify workflow results

## Why

Changing plants discards unsent observations. Field staff also need consistent grades, a direct path from completed scoring to results, and clear explanations of incomplete comparisons and scoring versions.

## What Changes

- Persist new and correction drafts on input, scoped to the signed-in email, scoring version, plant, stage and assessment.
- Restore dates, scores, N/A and notes after navigation or refresh. Explicitly discard drafts or clear them after successful submission. Failed requests retain drafts.
- Identify drafts on plant buttons and warn when browser persistence is unavailable. Drafts stay on the current browser and never submit automatically.
- Require review when a restored correction differs from the current submitted assessment.
- Show grades on submitted scores and CSV exports. Link completed stages directly to results for their scoring version.
- Use a provisional leader headline while comparison coverage is incomplete and explain separate scoring-version groups.

## Impact

Frontend, browser storage, CSV columns and bilingual help text. No database migration or changes to server permissions. Browser drafts are not a replacement for submitting records or exporting backups.
