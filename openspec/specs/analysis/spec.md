# Analysis Specification

## Purpose

Help the farm compare treatments using a consistent basis.

## Requirements

### Requirement: Comparable groups
Analysis SHALL restrict rankings and winner verdicts to the selected crop, scoring rule version, named comparison group and growth stage. It SHALL show mean, sample size, sample standard deviation and a 95% t interval when at least two plants are scored. Ungrouped experiments SHALL remain visible as individual results in name order, without a ranking or winner.

#### Scenario: Trials at different sites
- **WHEN** North and South trials use the same crop, scoring version and stage but different group names
- **THEN** only the experiments from the selected group contribute to its chart and verdict

#### Scenario: Historical scores with no group
- **WHEN** an administrator opens the ungrouped view
- **THEN** the page shows the available scores for each experiment without declaring a winner and explains how to assign groups

#### Scenario: One observation
- **WHEN** an experiment has a single scored plant
- **THEN** the mean and count are shown and the standard deviation and interval are unavailable

### Requirement: Inspect individual criteria
Administrators SHALL be able to switch from weighted rankings to production, trunk or leaf means for the same comparison group. Criterion views SHALL use the 0–100 scale and exclude N/A from the sample size, mean, SD and interval. Criterion views SHALL use the same verdict rule as weighted comparisons, including the fixed 10-point practical gap.

#### Scenario: Missing production
- **WHEN** one of three registered plants has a production score of 80, one has N/A and one has no assessment
- **THEN** the production view shows 80 out of 100, one scored plant, one N/A and one pending assessment

#### Scenario: Measure gap below 10 points
- **WHEN** the top two production means are 72.0 and 68.5
- **THEN** the production view's verdict is "Too close to call" because they are less than 10 points apart

#### Scenario: Measure gap of 10 points or more
- **WHEN** the top two production means are 79.8 and 64.5 and the 95% Welch interval for their difference excludes zero
- **THEN** the production view's verdict is "Clear winner" naming the first treatment

#### Scenario: Continue scoring
- **WHEN** an administrator selects Score next on a partially assessed experiment
- **THEN** score entry opens at the selected stage for an unassessed plant in that experiment

### Requirement: Plant details
Administrators SHALL be able to search for a plant within an experiment and inspect the selected stage without losing their comparison filters.

#### Scenario: Inspect a scored plant
- **WHEN** an administrator opens a plant with a recorded assessment
- **THEN** the details show the date, individual scores, weighted score and any notes

#### Scenario: Inspect a pending plant
- **WHEN** an administrator selects a pending plant and chooses to score it
- **THEN** the form opens with that experiment, plant and stage selected

### Requirement: First crop setup
An administrator without scoring rules SHALL be able to open each crop template or start a custom crop from analysis.

#### Scenario: Start from a template
- **WHEN** the administrator selects a template
- **THEN** the editable plant type form opens and no record is created until the administrator saves

### Requirement: Comparison context
Analysis SHALL identify the selected crop and stage and show how many plants still need scoring.

#### Scenario: Compare two weighted means
- **WHEN** at least two treatments have applicable scores
- **THEN** the summary names the two highest treatments and explains the gap in relation to the 10-point practical gap

#### Scenario: Start a trial under a specific rule
- **WHEN** the chosen rule has no experiments and the administrator selects Create experiment
- **THEN** the experiment form preselects that rule

### Requirement: Default growth stage
When a crop, scoring version or comparison group changes, Results SHALL default to the latest stage with scores for that selection, or Baseline when none exists. An explicitly selected stage SHALL stay selected while the same comparison is open.

#### Scenario: Scores arrive after opening analysis
- **WHEN** an administrator opens analysis on an empty workspace, then scores plants at Vegetative and returns to analysis
- **THEN** analysis shows Vegetative with those scores

#### Scenario: User choice is kept
- **WHEN** an administrator selects Baseline and new scores are saved at Harvest
- **THEN** analysis still shows Baseline

#### Scenario: A later stage belongs to a different trial
- **WHEN** the selected group has Baseline scores and Harvest scores exist only in a different group
- **THEN** the selected group opens at Baseline

### Requirement: Letter grades
Each score out of 100 SHALL map to a grade: A+ from 90, A from 80, A- from 70, B+ from 60, B from 50, B- from 40, C from 30, D from 20 and F below 20. Treatments SHALL be graded by their unrounded mean, and plants and individual measures by their own score.

#### Scenario: Meeting the target
- **WHEN** a plant scores 50 on every measure
- **THEN** its weighted score is 50 and its grade is B

#### Scenario: Band edge
- **WHEN** a treatment's mean is 79.96
- **THEN** its grade is A- and the displayed mean is 80.0

### Requirement: Treatment chart
Analysis SHALL show one horizontal bar per treatment in the comparison group, ordered by mean, with its mean, grade and a line spanning its 95% interval when at least two plants are scored. Treatments with no scores SHALL appear last without a bar. The sample size, SD and interval figures SHALL be available from each treatment's details.

#### Scenario: Unscored treatment
- **WHEN** one of three treatments has no scores at the selected stage
- **THEN** it is listed last with no bar and a prompt to score it

### Requirement: Comparison verdict
Analysis SHALL state "Clear winner" when the top two treatments' unrounded means differ by at least 10 points and the 95% Welch interval for their difference excludes zero. Otherwise it SHALL state "Too close to call" with the reason. Each of the top two needs at least two scored plants for a verdict. The verdict applies to the weighted score and to each measure view.

#### Scenario: One grade apart and consistent
- **WHEN** the top two means are 80.5 and 67.2 with intervals 76.8–84.2 and 58.4–75.9
- **THEN** the verdict is "Clear winner" naming the first treatment

#### Scenario: Less than one grade apart
- **WHEN** the top two means are 83.0 and 79.8
- **THEN** the verdict is "Too close to call" because they are less than one grade apart

#### Scenario: Not enough plants
- **WHEN** the top two means differ by 15 points but the difference interval includes zero
- **THEN** the verdict is "Too close to call" and asks for more scored plants

### Requirement: Incomplete comparison wording
A statistically supported leader SHALL be described as provisional while any experiment in the comparison has pending assessments or no applicable scores. A clear-winner headline SHALL require complete coverage of the comparison group.

#### Scenario: Unscored treatment
- **WHEN** two treatments otherwise meet the winner criteria but another treatment has no scores
- **THEN** the headline identifies the current leader and asks for completion instead of declaring a clear winner

### Requirement: Visible scoring version groups
Editing scoring already in use SHALL explain that future experiments use a new version and existing experiments keep their original version. Results spanning multiple used versions SHALL identify the displayed group and link to the other versions with experiment counts.

#### Scenario: Find earlier trials
- **WHEN** a crop has experiments using two scoring versions
- **THEN** results explain the separation and provide links to both comparison groups

### Requirement: Consistent Results after a shared update
Results SHALL calculate its chart, progress and verdict from records that match the revision of the workspace summary. It SHALL refresh a view whose responses carry different revisions. If it cannot load a consistent view, it SHALL offer a retry and withhold the verdict.

#### Scenario: Delayed records after a correction
- **WHEN** a response with old scores arrives after a refreshed summary has reported a newer revision
- **THEN** Results discards the old response and calculates the verdict once it has records for the current revision

#### Scenario: Records cannot be refreshed
- **WHEN** Results detects a revision mismatch and the follow-up request fails
- **THEN** it offers a retry without presenting a verdict from the mismatched records

### Requirement: Visible scores agree with their grade bands
Where the website and spreadsheet display a score alongside its grade, the displayed number SHALL remain on the same side of the grade thresholds as the score used to calculate that grade. The spreadsheet SHALL retain a numeric value that reproduces the grade. The existing grading thresholds SHALL remain unchanged. Weighted scores and means SHALL NOT fall below a cutoff through floating-point error.

#### Scenario: Weighted score just below a cutoff
- **WHEN** a weighted score of 79.96 receives grade A−
- **THEN** the displayed and exported numeric scores show it below 80 and display grade A−

#### Scenario: Score exactly at a cutoff
- **WHEN** a score is exactly 80
- **THEN** the website and spreadsheet both display 80 with grade A

#### Scenario: Equal scores on a cutoff
- **WHEN** every measure is scored 30 under any valid set of weights
- **THEN** the weighted score is 30 and grades C
