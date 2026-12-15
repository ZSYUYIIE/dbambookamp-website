# Align field scoring workflows

## Why

- A staff account saw Harvest at 0/3 in the stage picker and got a Baseline suggestion. Opening Harvest showed 3/3 and marked each plant as scored by someone else.
- The score correction form can change the date, scores, and notes. Staff cannot correct the growth stage without deleting the assessment and entering it again.
- A planned experiment prefilled its future start date and accepted a score for that date. An ended experiment silently prefilled its end date, which could attach a late entry to the wrong day.

## What Changes

- Show the same team completion totals and stage suggestions throughout scoring while retaining individual assessment permissions.
- Allow an authorized scorer to move an assessment to the correct growth stage. Keep its scores, notes, observation date, and authorship, and detect any existing assessment at the destination.
- Use today in the farm’s time zone as the default inside an active experiment. Require the scorer to choose the actual observation date for an ended experiment, and prevent new observations dated in the future.
