## MODIFIED Requirements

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
