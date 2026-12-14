# Spec Delta

## ADDED Requirements

### Requirement: Crop page
Administrators SHALL reach every setup task for a crop from one crop page: how it is scored, its experiments, a new experiment and its results. Crop templates SHALL be offered when adding a crop and SHALL NOT be a separate page.

#### Scenario: After adding a crop
- **WHEN** an administrator saves a new crop from the Banana template
- **THEN** the Banana crop page opens with its measures, weights and guides and a New experiment action

#### Scenario: Old templates link
- **WHEN** someone opens `#templates`
- **THEN** the Add crop picker opens

### Requirement: Scoring edits only version when needed
Saving edited scoring for a crop SHALL update the latest version in place when no experiment uses it, and SHALL create a new version when any experiment uses it. The interface SHALL tell the administrator before saving when running experiments will keep the earlier scoring.

#### Scenario: No experiments yet
- **WHEN** an administrator changes a weight on a crop with no experiments and saves
- **THEN** the crop still has one version with the new weight

#### Scenario: Experiment already running
- **WHEN** an administrator changes a weight on a crop whose latest version has an experiment
- **THEN** the review step says running experiments keep the old scoring, and saving creates a new version while the experiment keeps the earlier one

### Requirement: Experiment page
Administrators SHALL be able to open an experiment, edit its name, treatment, site and end date, add plants, see progress for each growth stage and start scoring a stage. The end date SHALL stay after the start date and on or after the latest assessment in the experiment.

#### Scenario: Extending a trial
- **WHEN** an administrator moves the end date of a running experiment two months later
- **THEN** the experiment saves and its assessments are unchanged

#### Scenario: End date before a saved assessment
- **WHEN** an administrator sets the end date before the latest assessment date
- **THEN** the change is refused with a message naming that date

#### Scenario: Add plants by range
- **WHEN** an administrator adds prefix BC and the range 9 to 12 to an experiment with BC-01 to BC-08
- **THEN** BC-09 to BC-12 are registered and expected counts rise for every stage
