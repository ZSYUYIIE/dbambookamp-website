# Spec Delta

## REMOVED Requirements

### Requirement: Named measures
**Reason**: The owner scores every crop on Production, Trunk and Leaf. Renaming them per crop hid those measures and kept them in one language.
**Migration**: Stored names become the optional notes in "Notes on what staff check". No data changes.

## ADDED Requirements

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
