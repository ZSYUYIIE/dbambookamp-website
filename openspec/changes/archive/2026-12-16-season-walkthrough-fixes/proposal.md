# Fixes from a full season walkthrough

## Why

A full season was run from an empty database at phone width in Indonesian, with an administrator and a staff member: crop, two experiments in one comparison group, scoring every stage with mistakes and corrections, results, the spreadsheet, the full backup and a restore. Every result matched a hand calculation and the restored copy showed the same results. These problems came up:

- A date chosen for a running experiment reset to today on the next plant, so paper notes for one day needed the date changed on every plant.
- The spreadsheet listed each plant's stages alphabetically by their translated names instead of in growth order.
- The last backup and access request dates were cut from the UTC timestamp, so just after midnight in Jakarta they showed the previous day.
- In Indonesian the chart note called the bars "batang", the same word as the stem measure.

## What Changes

- A date other than today chosen for a new score carries to the next plant in the same experiment and stage, with a note under the field. Choosing today again stops it.
- Spreadsheet rows sort by crop, experiment and plant, then stage in growth order.
- Saved moments show on the farm's calendar day.
- The Indonesian chart note says "bar", and the scoring form says "Versi 1" like the rest of the app.
