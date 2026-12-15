# Protect trial edits and score precision

## Why

- In a two-tab local check, one editor moved an experiment to a new comparison group. The other editor changed only the site. The site saved and the comparison group silently returned to its previous value.
- A valid weighted score of 79.96 exports as a numeric 80 with grade A−. The same one-decimal display can make a score in the website appear to cross a threshold that the grade calculation correctly uses at full precision.

## What Changes

- Keep unrelated concurrent changes to experiment details. Notify editors when a value they changed was also edited elsewhere and let them review both values before retrying.
- Keep grade thresholds and grade calculation as defined. Show and export enough score precision for users to see which side of a grade threshold the score falls on.

## Related OpenSpec housekeeping

The base `trials` and `analysis` specs still mention the old 150-plant limit and configurable tolerance. Completed change proposals describe the current behavior. Review the completed deltas in release order before archiving them into the base specs.
