# Project Decisions Specification

## Purpose

Give administrators a short record of scoring decisions, reasons and outstanding farm questions.

## Requirements

### Requirement: Administrator review
The application SHALL expose the read-only Project decisions page to administrators. It SHALL identify the duration default, scoring approach, crop templates, versioning and practical tolerance and flag assumptions requiring owner confirmation.

#### Scenario: Reviewing an assumption
- **WHEN** an administrator opens Project decisions
- **THEN** the 10-point tolerance appears as a working default with a request for confirmation

#### Scenario: Staff access
- **WHEN** a registered staff member opens the decisions route
- **THEN** the application displays score entry and the workspace response contains no decision records
