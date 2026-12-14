# Spec Delta

## ADDED Requirements

### Requirement: Named measures
Each scoring rule version SHALL name its three measures, with 1–60 characters per name. Applying a crop template SHALL prefill the template's names, and administrators SHALL be able to edit them before saving. Score entry, analysis, plant details and the scoring method SHALL show the names of the rule version the experiment uses. Rule versions saved without names SHALL show Production, Trunk and Leaf.

#### Scenario: Banana template names
- **WHEN** an administrator creates a Banana plant type from the Banana template without editing the names
- **THEN** score entry for a Banana experiment labels the measures Marketable bunch weight, Pseudostem strength and Functional leaf count

#### Scenario: Renaming in a new version
- **WHEN** an administrator saves a new rule version that renames a measure
- **THEN** experiments on the new version show the new name and experiments on the earlier version keep the earlier name

#### Scenario: Rule saved before names existed
- **WHEN** an experiment uses a rule version that has no stored names
- **THEN** its measures show as Production, Trunk and Leaf

#### Scenario: Missing name
- **WHEN** an administrator saves a rule with an empty or 61-character measure name
- **THEN** the rule is not saved and the administrator is asked to name each measure in 60 characters or fewer
