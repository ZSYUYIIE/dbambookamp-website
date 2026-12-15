## ADDED Requirements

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
