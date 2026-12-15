## ADDED Requirements

### Requirement: Preserve independent experiment details edits
Saving experiment details SHALL preserve current values for fields that the editor did not change, including dates, treatment, site, and comparison group. If another editor changed a field that the pending edit also changes, the system SHALL preserve the current record and report the conflict without discarding the pending edit.

#### Scenario: Change the site while another editor reassigns the group
- **WHEN** one editor saves a new comparison group and an editor with the previous details submits a site-only change
- **THEN** the site changes and the new comparison group remains assigned

#### Scenario: Two editors change the same field
- **WHEN** two editors change the experiment’s end date to different values and the second editor saves after the first
- **THEN** the second editor sees the current and pending end dates, and can review them before retrying the change
