# Trials Specification

## Purpose

Allow administrators to register a treatment, its plants and the scoring rules that apply throughout a trial.

## Requirements

### Requirement: Trial dates and registration
An administrator SHALL be able to select a scoring rule, name a treatment and experiment, register 1–1,000 unique plant IDs per experiment and set the trial window by calendar months or exact dates. The default duration SHALL be 10 months. An administrator SHALL be able to change the start and end dates later, as long as the start stays before the end and every saved score still falls between them.

#### Scenario: A short month ends the trial
- **WHEN** an administrator selects one month starting 31 January 2028
- **THEN** the end date is 29 February 2028

#### Scenario: Invalid window
- **WHEN** the end date is on or before the start
- **THEN** registration fails without creating plants

#### Scenario: Correcting a wrong start date
- **WHEN** an administrator moves the start date to a day on or before the earliest saved score
- **THEN** the experiment keeps its plants and scores with the new start date

#### Scenario: Start after a saved score
- **WHEN** an administrator moves the start date after the earliest saved score
- **THEN** the change is refused with the date of that score

### Requirement: Crop-specific scoring rules
Administrators SHALL be able to start with a blank rule or edit a Bintan crop template. Three weights SHALL total 100 percent. A new rule version SHALL preserve earlier trial assignments.

#### Scenario: Reusing a mango template
- **WHEN** an administrator applies an edited template to an existing Mango type and saves
- **THEN** a new version becomes available and trials using the earlier version retain their scores

### Requirement: Structured scoring guides
Every new rule SHALL store the method and descriptions for 0, 50 and 100 for each measure. Staff SHALL see the guide as read-only. The app SHALL preserve custom legacy text if it cannot be split.

#### Scenario: Template setup
- **WHEN** an administrator starts from a crop template
- **THEN** all four fields per measure are prefilled and the anchor numbers cannot be edited

### Requirement: Register another plant
Only administrators SHALL be able to add a plant to an experiment from score entry, up to 1,000 unique IDs per experiment.

#### Scenario: Register a plant
- **WHEN** the administrator adds a valid new ID
- **THEN** the new plant is selected for scoring and no assessment is created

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

### Requirement: Removing crops and experiments
An administrator SHALL be able to delete an experiment from its page and a crop from its page. Deleting an experiment SHALL remove its plants and their scores, and SHALL state how many plants and scores are removed before confirming. When the experiment has scores, confirming SHALL require typing the experiment name. A crop SHALL be deleted only when no experiment uses any of its scoring versions.

#### Scenario: Experiment with scores
- **WHEN** the administrator deletes "Blok A kompos", which has 23 plants and 16 scores
- **THEN** the dialog says 23 plants and 16 scores will be removed, the Delete button stays disabled until "Blok A kompos" is typed, and afterwards the crop page opens without that experiment

#### Scenario: Crop still in use
- **WHEN** the administrator opens Pisang, which has two experiments
- **THEN** Delete crop is disabled with "This crop has 2 experiments. Delete them first." and the server refuses the request with `crop_in_use`

### Requirement: Plant corrections
An administrator SHALL be able to add plants to an experiment by range or list, rename a plant and remove a plant from the experiment page. A new or renamed plant ID SHALL be unique within its experiment, ignoring case, and an experiment SHALL hold at most 1,000 plants. Removing a plant SHALL remove its scores and SHALL say how many before confirming.

#### Scenario: Rename to an existing ID
- **WHEN** the administrator renames A-03 to "a-02" in an experiment that has A-02
- **THEN** the plant keeps its ID and the sheet shows "A-02 is already in this experiment."

#### Scenario: Range overlaps existing plants
- **WHEN** the administrator adds A-20 to A-26 to an experiment that already has A-24
- **THEN** the preview names A-24 as already registered and nothing is saved

### Requirement: Fixed measures
Every scoring rule SHALL score Production, Trunk and Leaf. Score entry, analysis, plant details, the scoring method, the plant type list and the templates SHALL name them that way in the selected language.

#### Scenario: Banana in score entry
- **WHEN** staff using Indonesian score a plant in a Banana experiment
- **THEN** the measures read Produksi, Batang and Daun

#### Scenario: Switching language
- **WHEN** an administrator switches to English on the same screen
- **THEN** the measures read Production, Trunk and Leaf

### Requirement: Notes on what staff check
Each rule version MAY add a note of up to 60 characters per measure saying what staff check on that crop. Applying a crop template SHALL prefill the notes, and administrators SHALL be able to edit or clear them. Score entry and the scoring method SHALL show a note under its measure, as saved.

#### Scenario: Banana template note
- **WHEN** staff score a plant in a Banana experiment created from the Banana template in Indonesian
- **THEN** "Berat tandan layak jual" appears under Produksi

#### Scenario: No notes
- **WHEN** an administrator saves a rule with every note left empty
- **THEN** the rule is saved and score entry shows only the measure names

#### Scenario: Note too long
- **WHEN** an administrator saves a rule with a 61-character note
- **THEN** the rule is not saved and the administrator is asked to keep each note to 60 characters or fewer

### Requirement: Staff correct plant IDs
Anyone who can score SHALL be able to rename a plant from the scoring screen. The new ID SHALL be unique within its experiment, ignoring case, and the plant SHALL keep its scores. Only administrators SHALL add or remove plants.

#### Scenario: Staff rename
- **WHEN** a staff member renames A-09 to A-19 while scoring an experiment that has no A-19
- **THEN** the plant is saved as A-19 with its scores and the plant list shows A-19

#### Scenario: Staff remove
- **WHEN** a staff member sends a request to remove a plant
- **THEN** the server refuses it with `admin_only`

### Requirement: Assign experiments to a comparison group
Administrators SHALL be able to add, change or clear an experiment's comparison group. Only experiments using the same scoring version SHALL share a comparison. Group names SHALL match without regard to case or repeated spacing. Changing a group SHALL preserve existing assessments.

#### Scenario: Add a second treatment
- **WHEN** an administrator starts another treatment from a comparison using the crop's current scoring version
- **THEN** its form prefills the group name

#### Scenario: Assign an existing experiment
- **WHEN** an administrator chooses a group for an existing experiment using the same scoring version
- **THEN** the experiment's Results link opens that group with its existing scores

### Requirement: Recover unsaved trial setup
The New experiment and crop scoring forms SHALL preserve unsaved input in the current browser, scoped to the signed-in administrator and form context. The forms SHALL restore those inputs when reopened, without automatically submitting them. If persistence is unavailable, the forms SHALL warn before leaving with unsaved changes. Drafts SHALL be cleared after a confirmed discard or a successful save.

#### Scenario: Return to a partly entered experiment
- **WHEN** an administrator enters an experiment name, treatment, dates and plant IDs, navigates away and returns in the same browser
- **THEN** the form restores the entered values, including the plant input mode and values, without creating an experiment

#### Scenario: Crop settings and account isolation
- **WHEN** an administrator changes weights and scoring guides and reloads the form
- **THEN** that administrator can recover the edit, and another administrator in the same browser sees no draft from the first account

#### Scenario: Browser storage fails
- **WHEN** a dirty setup form cannot store its draft and the administrator attempts to leave
- **THEN** the form warns that leaving would discard the unsaved inputs and lets the administrator stay

### Requirement: Continue a trial on its scoring version
An administrator SHALL be able to start a new treatment from a named comparison group using that group's existing crop and scoring rule version. The creation form SHALL show the selected version and group before submission. A standalone experiment SHALL default to the crop's latest scoring version.

#### Scenario: Add a treatment after updating the crop rule
- **WHEN** an administrator starts a new treatment from a version 1 comparison group after version 2 is available
- **THEN** the form shows version 1 and prefills the group, and the saved treatment appears alongside the existing version 1 treatments

#### Scenario: Start a separate experiment
- **WHEN** an administrator opens the standalone creation form for a crop with two scoring versions
- **THEN** it defaults to the latest version and has no comparison group prefilled

### Requirement: Preserve independent experiment details edits
Saving experiment details SHALL preserve current values for fields that the editor did not change, including dates, treatment, site, and comparison group. If another editor changed a field that the pending edit also changes, the system SHALL preserve the current record and report the conflict without discarding the pending edit.

#### Scenario: Change the site while another editor reassigns the group
- **WHEN** one editor saves a new comparison group and an editor with the previous details submits a site-only change
- **THEN** the site changes and the new comparison group remains assigned

#### Scenario: Two editors change the same field
- **WHEN** two editors change the experiment’s end date to different values and the second editor saves after the first
- **THEN** the second editor sees the current and pending end dates, and can review them before retrying the change

### Requirement: Deletes match what was shown
Deleting a plant or an experiment SHALL be refused when it now has more scores than its confirmation showed. The refusal SHALL state the current number of scores and SHALL remove nothing.

#### Scenario: A teammate scores during the confirmation
- **WHEN** an administrator opens the delete confirmation for a plant with no scores and a staff member then scores it
- **THEN** confirming the delete is refused, the plant and its score remain, and the confirmation shows the new score

### Requirement: Crop scoring edits from outdated settings
Saving a crop's scoring SHALL be refused when its name, weights, short notes or guides changed after the editor started. The refusal SHALL name the changed parts, show the current name and weights, and keep the editor's form. Saving again SHALL keep the editor's settings.

#### Scenario: Two administrators edit one crop
- **WHEN** one administrator saves new weights while another, still on the old settings, saves a short note
- **THEN** the second save is refused naming the weights and their current values, and saving again succeeds

### Requirement: Plant IDs ignore capitals everywhere
The database SHALL refuse two plants in one experiment whose IDs differ only in capitals. Adding a batch SHALL never take an experiment past 1,000 plants, even when another batch is added at the same moment.

#### Scenario: Same ID added twice at once
- **WHEN** two people add "A-1" and "a-1" to one experiment at the same moment
- **THEN** one is saved and the other is refused as already registered
