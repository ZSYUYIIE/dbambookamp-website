# Guard actions on moved assessments

## Why

A move, delete, or correction submitted from an old tab can still succeed after another tab moves the assessment. The existing checks compare scores, observation date, and notes, which all stay the same during a move. A stale delete can therefore remove a score from a stage the editor never saw.

## What Changes

- Require the growth stage shown to the editor and check it when writing an assessment change.
- Explain the conflict if the assessment moved and refresh the scores so the editor can review the current stage.
- Keep safe retries when a move already reached its requested stage with the expected assessment contents. Ask a tab using the previous version of the site to reload before changing a saved score.
