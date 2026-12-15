# Tasks

- [x] Keep Results records in sync with the loaded workspace summary revision and retry a mismatched load.
- [x] Cover a delayed response during a score correction in another browser session.
- [x] Preserve New experiment and crop scoring inputs across navigation and reload. Test account and form isolation, explicit discard, and unavailable browser storage.
- [x] Add treatments to named comparison groups on older scoring versions. Test a version 1 group after version 2 exists and verify the latest-version default for separate experiments.
- [x] Update English and Bahasa Indonesia copy and the matching project decisions.
- [x] Run the automated checks and verify the three workflows on the local website before release.

The local browser test held an old records response across a score correction, verified that a failed reload withheld the verdict, and recovered with Retry. Setup drafts survived navigation and refresh, stayed scoped to the administrator and form, and warned before leaving when storage failed. A new treatment joined a version 1 group after version 2 existed. A separate experiment opened on version 2.
