# Tasks

- [x] Require the original stage for moves, deletes, and corrections and check it at write time.
- [x] Show a bilingual conflict message and refresh the saved score after rejecting a stale action.
- [x] Verify two-tab moves and deletes, corrections, current-stage actions, old clients, and safe retries locally.

The local browser checks held a move and a delete open in another tab while the score changed stages. Both stale actions returned a conflict, kept the assessment intact, and displayed a message in the selected language after refreshing. Automated regression tests also cover a move during the deletion request, corrections, older tabs, and a successful retry of a completed move.
