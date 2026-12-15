# Close experiment workflow gaps

## Why

- With two sessions open, a delayed records response can arrive after the browser has refreshed its workspace summary. A local browser check showed the previous clear winner after a score correction. Reloading showed the current inconclusive result.
- Leaving a partially filled New experiment form through the main navigation clears its name and plant ID inputs. The current draft workflow covers score entry. Crop scoring and experiment setup still need draft protection.
- Results omits the add-treatment action for a group on an older scoring version. The standalone New experiment form always uses the latest version, even if the administrator is continuing a trial that already uses an earlier one.

## What Changes

- Keep the Results chart and verdict on one workspace revision. Refresh on a mismatch and offer retry when a current view cannot be loaded.
- Recover unsaved work on New experiment and crop scoring forms in the same browser. Warn before leaving a dirty form if the browser cannot store the draft.
- Let administrators add a treatment from a named comparison group using that group's pinned scoring version. Show the version and keep the latest rule as the default when starting a separate experiment.

## Scope

Keep the current grading and winner rules, assessment draft behavior, and existing experiment-to-rule links. Update English and Bahasa Indonesia messages and document the setup draft and continued trial workflows.
