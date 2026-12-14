# Project decisions

Decisions about how Field Ledger handles trials, why they were made, and questions still open with the farm owner. This file is for the people building Field Ledger. It is not shown in the app.

When an OpenSpec change affects farm practice, update the matching entry here in the same pull request.

## Trial length

**Decision:** A new trial starts with 10 calendar months. Administrators can enter another whole number of months or set an exact end date.

**Reason:** The first estimate was 8–12 months. Flexible dates let short trials and longer growing cycles share the same workflow.

## Scoring each plant

**Decision:** Staff score each of the three measures from 0 to 10. A zero counts toward the score. N/A removes that measure and redistributes its weight.

**Reason:** A young plant may be too early to assess for yield. Marking production N/A avoids counting that as a failed harvest.

**Open question:** Should the team record more than one assessment per plant during the same growth stage? The current limit is one.

## Crop rules and templates

**Decision:** Administrators name the three measures for each crop, set their weights to total 100%, and write a rubric for each measure. The six Bintan templates provide editable names, weights and rubrics. Saving revised rules, including renamed measures, creates a new version.

**Reason:** Each experiment keeps its original rule version, so later edits do not change the meaning of earlier scores. Rubrics are editable because the farm's targets for 0, 5 and 10 are not yet known for each crop.

**Open questions:**
- Which crops and varieties should be listed?
- What measurements qualify for scores of 0, 5 and 10 for each crop?

## Comparing treatments

**Decision:** Compare the same crop, rule version and growth stage. The dashboard ranks mean scores out of 100 and reports how widely plant scores vary.

**Reason:** Sample standard deviation describes observed variation. A separate practical tolerance tells the team how large a gap between the top two treatments matters in practice.

**Open question:** Is 10 points out of 100 an appropriate tolerance for each crop? The current default treats a gap of exactly 10 points as inconclusive.
