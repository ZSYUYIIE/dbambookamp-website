# Verify recovery from owner JSON backups

## Why

The owner can download a full JSON backup and the handover refers a developer to the hosting guide for recovery. The guide covers rolling back an existing D1 database and exporting an SQL copy. It gives no procedure to restore the owner-held JSON to a fresh database. The existing export test checks the file's shape without restoring it.

## What Changes

- Provide a documented, tested recovery procedure for a fresh, isolated database using the owner-held JSON file.
- Verify the restored relationships between crop rules, experiments, comparison groups, plant labels and scores, and preserve the saved staff list.
- Document which deployment and sign-in settings the maintainer must configure separately. Keep the existing monthly reminder and CSV export workflow.
