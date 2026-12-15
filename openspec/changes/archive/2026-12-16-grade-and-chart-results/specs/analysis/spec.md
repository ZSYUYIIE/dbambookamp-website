# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Inspect individual criteria
Administrators SHALL be able to switch from weighted rankings to production, trunk or leaf means for the same comparison group. Criterion views SHALL use the 0–100 scale and exclude N/A from the sample size, mean, SD and interval.

#### Scenario: Missing production
- **WHEN** one of three registered plants has a production score of 80, one has N/A and one has no assessment
- **THEN** the production view shows 80 out of 100, one scored plant, one N/A and one pending assessment

#### Scenario: Continue scoring
- **WHEN** an administrator selects Score next on a partially assessed experiment
- **THEN** score entry opens at the selected stage for an unassessed plant in that experiment

## REMOVED Requirements

### Requirement: Practical tolerance
**Reason**: Staff could not interpret an administrator-set point threshold out of 100 next to 0–10 scores, and any value up to 100 was accepted.
**Migration**: The Comparison verdict requirement uses a fixed one-grade gap and the statistical difference instead. Stored tolerance values are ignored.
