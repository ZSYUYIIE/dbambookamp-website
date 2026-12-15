## ADDED Requirements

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
