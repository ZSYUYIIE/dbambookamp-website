# Project decisions

Decisions about how Field Ledger handles trials, why they were made, and questions still open with the farm owner. This file is for the people building Field Ledger. It is not shown in the app.

When an OpenSpec change affects farm practice, update the matching entry here in the same pull request.

## Trial length

**Decision:** A new trial starts with 10 calendar months. Administrators can enter another whole number of months or set an exact end date.

**Reason:** The first estimate was 8–12 months. Flexible dates let short trials and longer growing cycles share the same workflow.

## Scoring each plant

**Decision:** Staff enter a whole number from 0 to 100 for each of the three measures. Historical values are multiplied by ten without rounding. A zero counts toward the score. N/A removes that measure and redistributes its weight.

**Reason:** A young plant may be too early to assess for yield. Marking production N/A avoids counting that as a failed harvest.

**Decision (16 December 2026):** During a trial the observation date starts at today in farm time (Jakarta). After a trial ends the scorer picks the day the plant was observed, and later plants in the same sitting start from that day. No score can be dated after today, and scoring opens on the start date. An administrator can move the start date earlier if scoring must begin sooner. Scoring screens count the whole team's scores, so every scorer sees the same progress and the same suggested stage. Staff still see only the contents of scores they entered, and their Results use their own scores.

**Reason:** A planned trial accepted scores dated in the future, and an ended trial quietly filled in its last day for a late entry. Staff saw Harvest as 0 of 3 in the stage list while the plant list showed all three scored by teammates.

**Open question:** Should the team record more than one assessment per plant during the same growth stage? The current limit is one.

## Crop rules and templates

**Decision:** Every crop is scored on the three measures the owner asked for: Production, Trunk and Leaf. Administrators can add a short note under each saying what staff check on that crop, for example "Marketable bunch weight" under Production. They set the weights to total 100%, and specify a measurement method plus descriptions for fixed scores of 0 (poor), 50 (meets expectations) and 100 (excellent). Staff can consult the descriptions when choosing intermediate scores. The six Bintan templates provide editable notes, weights and rubrics. Saving revised rules creates a new version.

**Reason:** Each experiment keeps its original rule version, so later edits do not change the meaning of earlier scores. Rubrics are editable because the farm's targets for 0, 50 and 100 are not yet known for each crop.

**Open questions:**
- Which crops and varieties should be listed?
- What measurements qualify for scores of 0, 50 and 100 for each crop?

## Grades and comparing treatments

**Decision:** Compare experiments with the same named comparison group, crop, rule version and growth stage. Assign the same group only to treatments intended for comparison. Ungrouped trials retain their individual scores. Grades use unrounded scores. A+ starts at 90, A at 80, A- at 70, B+ at 60, B at 50, B- at 40, C at 30, D at 20 and F below 20. A score of 50 meets the trial target. A score beside its grade, on screen and in the spreadsheet, is rounded to one decimal without crossing a grade line: 79.96 shows as 79.9 with A-, because A starts at 80. Weighted scores and averages drop floating-point error beyond nine decimals, so 30 on every measure stays 30 (C) for every set of weights.

Use **Add a treatment to this group** in Results to continue a trial on the scoring version it started with. A separate experiment starts on the crop’s latest version. When the workspace changes during a Results load, the chart and verdict wait for the summary and scores from the same revision.

**Decision:** The chart shows mean scores and 95% t intervals. Sample size, sample SD, N/A and pending counts accompany each bar. Unscored treatments have no bar or grade. One score has no SD or interval. Lines are clipped to 0–100, with complete intervals printed below. Experiments remain separate even if their treatment descriptions match.

**Decision:** The top two observed means have a clear winner only when each has at least two scored plants, the mean difference is at least 10 points, and the 95% Welch interval for that difference is entirely above zero. Other results explain the small gap, uncertainty or missing samples. Stored tolerance values are ignored. New versions store 10 in that legacy field.

**Reason:** A practical improvement and evidence of a difference both matter. SD measures variation among plants. Welch's method permits unequal sample sizes and variances. Fractional degrees of freedom are rounded down conservatively. Constant samples have zero estimated standard error.

**Limits:** This is exploratory, without adjustment for selecting the top two from several treatments. It does not establish superiority over every treatment. It assumes independently treated plants. Plants sharing one treated plot are not independent replicates. Results with pending assessments are provisional.

**Reference:** [NIST confidence intervals for differences between means](https://itl.nist.gov/div898/handbook/prc/section3/prc312.htm).

**Open question:** The farm owner must confirm the working grade bands and 10-point practical gap.

## Adding plants during a trial

Administrators add, rename and remove plants on the experiment page, by numbered range (A-01 to A-24) or by list. Staff score registered plants and can rename one from the scoring screen when its ID is wrong, but cannot add or remove plants. An experiment can hold up to 1,000 unique plant IDs (raised from 150 on 15 December 2026, so large blocks fit in one experiment), and each plant can have one assessment per stage. Adding a plant increases the expected count for every stage, including past stages, without changing saved assessments.

## Correcting and deleting records

**Decision:** Every record can be corrected where it is shown. Scores are corrected or deleted from Scoring, and staff can only change scores they entered. Removing a plant removes its scores. Deleting an experiment removes its plants and scores, and asks for the experiment's name when scores would be lost. A crop can only be deleted once it has no experiments. An administrator cannot remove their own access. An experiment's start and end dates can both be corrected, as long as every saved score still falls between them. A score entered at the wrong growth stage can be moved to the right one, keeping its date, scores, notes and author. If the plant already has a score at that stage, both stay and the scorer corrects or removes one first. When two administrators edit an experiment's details at once, each keeps the other's changes to fields they did not touch. A field both changed is shown with both values, and saving again keeps the second editor's value.

**Reason:** Typing mistakes in the field are common and were impossible to fix before. Deleting stays deliberate because there is no undo in the app. The maintainer can restore the database to any minute of the last 7 days, and older records only come back from the owner's monthly copies.

If someone moves a score, a move, correction or deletion from its previous stage is rejected. The scorer can open the new stage and review the score before changing it.

**Open question:** Should deleted experiments be kept in an archive instead, so a mistaken delete can be undone? That needs a schema change.

## Language

**Decision:** The app opens in Indonesian. Staff and administrators can switch to English from the language menu, and the choice is kept on that device. Growth stages are stored in English and only shown in the selected language. Crop templates come in both languages. A saved crop keeps the words it was saved with.

**Reason:** Field staff in Bintan read Indonesian. Keeping stored stage names in English means existing records and comparisons do not change.

**Open questions:** These draft terms need checking by someone at the farm:
- Stage names: Awal (Baseline), Vegetatif, Berbunga, Panen, Tinjauan akhir (Final review).
- Experiment terms: Jenis tanaman (crop), Percobaan (experiment), Perlakuan (treatment), Penilaian (scoring), T/B for "tidak berlaku" (N/A), Beda nyata (practical difference).
- The Indonesian notes on what staff check and the 0, 50 and 100 descriptions in the six crop templates, for example "Berat tandan layak jual" and "Kekuatan batang semu" for banana.

## Hosting and keeping the data

**Decision:** The app runs on the maintainer's free Cloudflare account (a Worker and a D1 database). People sign in with their Google account. The farm owner has no Cloudflare account. The owner's email is a permanent administrator, and the owner downloads a spreadsheet and a full backup every month; the app reminds them when a full JSON backup is due after 30 days. Changes merged into `main` on GitHub are checked and published automatically.

The maintainer can validate and import the owner-held JSON into a fresh database using `docs/hosting.md`. Google sign-in configuration, permanent administrator emails, and pending access requests are handled separately.

**Reason:** There is no technical manager at the farm. ChatGPT Sites would need a paid plan, a ChatGPT account for every staff member and publishing from inside ChatGPT, with no data export. GitHub Pages cannot store records or sign people in. Supabase's free plan pauses after a quiet week, and scoring happens weeks apart. Cloudflare Access was the first choice for sign-in, but its free plan stops at 50 people who have signed in, and the farm may have hundreds. Google sign-in has no limit, and every Android phone already has a Google account. The monthly copies mean the data survives even if the maintainer's account does not.

**Open questions:**
- Who is the maintainer's backup if the maintainer becomes unavailable? Their contact goes in `docs/handover.md`.
- Will the owner accept being added as a second owner of the Google sign-in project?
- Do all field staff have a Google account they can use on their phone?

## Drafts and workflow completion

A date other than today chosen for a new score is used again for the next plant in the same experiment and stage until the page reloads, with a note under the date. It never carries to another stage, and choosing today again stops it.

**Reason:** Staff often type up a day's paper notes in one go. Resetting to today on each plant made them change the date every time, and a missed one saved the wrong day. Carrying it across stages would put one stage's day on another.


Open screens check for teammates' changes every 30 seconds while in view and when they come back into view, and swap the new data in without closing anything open. A delete is refused if scores were added after its confirmation opened. A crop scoring edit is refused if someone else changed that crop's scoring since the editor started; the message shows what changed, and saving again keeps the editor's settings. Plant IDs in one experiment must differ by more than capitals, and the database enforces it; any such pair already saved keeps its first plant, and the second gets part of its internal ID added so it can be renamed.

**Reason:** Shared saves failed in the same way each time: someone acted on a screen loaded minutes earlier. Each save now states what it was based on and the server checks it. A lock would only cover the instant of a save, not the minutes a form is open, and locking a form while someone edits would block the team whenever a phone loses signal.


Unsubmitted new assessments and corrections are saved on each input in browser storage, separately for the signed-in email, scoring version, plant, stage and assessment. Drafts restore after plant changes, navigation and refresh. Plant buttons identify drafts. Successful server submission clears the matching draft, while failed saves keep it for retry. Discard requires confirmation and leaves submitted records intact. If browser storage is unavailable, the current tab retains changes in memory and warns before refresh or closing. A restored correction whose original submitted values changed requires review of the current saved values.

Drafts stay on the same browser. They are not synchronized, are not included in server backups, and can be lost if browser data is cleared. They never submit automatically. Previously cached versions need a reload before they can preserve drafts.

New experiment and crop scoring forms also preserve local drafts for the signed-in administrator. The form offers a discard action and warns before leaving if the browser cannot store the changes. A restored crop draft based on an earlier version must be reviewed before starting from the latest scoring settings.

Saved-score views and CSV exports include the same unrounded letter grades as Results. Completing a growth stage links directly to results for its scoring version. Results describe a current leader, instead of a clear winner, while any comparison experiment has pending assessments or no applicable scores. Scoring edits and results explain separate version groups and link to the other groups.
