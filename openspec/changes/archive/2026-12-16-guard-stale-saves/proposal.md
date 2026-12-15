# Guard saves made from an outdated screen

## Why

- A delete confirmation counted the scores the page had loaded. Scores a teammate entered after it opened were removed without being shown, and an experiment that looked unscored skipped the typed-name safeguard.
- Two administrators editing one crop's scoring overwrote each other without notice.
- Plant IDs differing only in capitals could both be stored when added or renamed at the same moment, and two batches added at once could pass the 1,000-plant limit.
- Open screens only picked up teammates' changes on navigation, and a reload blanked pages with records, resetting open dialogs.

## What Changes

- Deletes send the number of scores shown and are refused when more exist.
- Crop scoring edits send the saved settings they started from. A change made elsewhere since is refused, naming the parts that changed with the current name and weights; saving again keeps the editor's settings.
- The database refuses plant IDs in one experiment that differ only in capitals, and batch additions recheck the limit as they are written.
- Open screens check for changes every 30 seconds while in view and swap new data in at once, keeping open forms and dialogs as they are.
