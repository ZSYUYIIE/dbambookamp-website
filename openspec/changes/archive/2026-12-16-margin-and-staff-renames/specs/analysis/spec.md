## MODIFIED Requirements

### Requirement: Inspect individual criteria
Administrators SHALL be able to switch from weighted rankings to production, trunk or leaf means for the same comparison group. Criterion views SHALL use the 0–100 scale and exclude N/A from the sample size, mean, SD and interval. The rule's practical tolerance SHALL apply to criterion views in the same way as to weighted comparisons.

#### Scenario: Missing production
- **WHEN** one of three registered plants has a production score of 80, one has N/A and one has no assessment
- **THEN** the production view shows 80 out of 100, one scored plant, one N/A and one pending assessment

#### Scenario: Measure within tolerance
- **WHEN** the tolerance is 5 points and the top two production means are 72.0 and 68.5
- **THEN** the production view's headline is "No practical difference" and it explains that gaps of 5 points or less count as no practical difference

#### Scenario: Measure above tolerance
- **WHEN** the tolerance is 5 points and the top two production means are 79.8 and 64.5
- **THEN** the production view's headline is "A clear leader"

#### Scenario: Continue scoring
- **WHEN** an administrator selects Score next on a partially assessed experiment
- **THEN** score entry opens at the selected stage for an unassessed plant in that experiment
