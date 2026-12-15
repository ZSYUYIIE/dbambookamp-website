# localization Specification

## Purpose

Let field staff use the app in English or Bahasa Indonesia, with farm terms, dates and numbers written the way each language expects.

## Requirements

### Requirement: Interface language
The application SHALL display its interface in Indonesian unless the person has chosen English on that device. The choice SHALL be available from a language menu in the header to staff and administrators and SHALL persist on the device across visits. The document language attribute SHALL match the displayed language.

#### Scenario: First visit
- **WHEN** a staff member opens the app on a device that has no saved choice
- **THEN** navigation, labels and buttons are in Indonesian and the page language is `id`

#### Scenario: Switching to English
- **WHEN** an administrator selects English in the language menu
- **THEN** the current screen re-renders in English without losing unsaved form input, and the next visit on that device opens in English

### Requirement: Local formats
Dates and numbers SHALL be formatted for the selected language. In Indonesian, dates SHALL use Indonesian month names and decimals SHALL use a comma.

#### Scenario: Mean score in Indonesian
- **WHEN** a treatment mean of 66.6 is shown in Indonesian
- **THEN** it reads 66,6

### Requirement: Stage names
Growth stages SHALL be stored with their existing English values and displayed in the selected language.

#### Scenario: Harvest in Indonesian
- **WHEN** staff choose Panen and save an assessment
- **THEN** the stored stage is Harvest and the assessment appears under Panen in Indonesian and Harvest in English

### Requirement: Translated errors
Validation errors returned by the server SHALL carry a stable code. The application SHALL show the message for that code in the selected language and SHALL fall back to the server's message for an unknown code. Messages for empty or out-of-range form fields SHALL also use the selected language, whatever language the browser uses.

#### Scenario: Weights do not total 100
- **WHEN** an administrator submits weights totalling 99 while using Indonesian
- **THEN** the error is shown in Indonesian on the form

#### Scenario: Empty field in an English browser
- **WHEN** a staff member using Indonesian in a browser set to English saves score entry without choosing a growth stage
- **THEN** the message next to the stage reads "Pilih salah satu."

### Requirement: Templates in both languages
Crop templates SHALL provide names, measure names and score guides in Indonesian and English. Applying a template SHALL prefill the selected language. Saved crops SHALL show the text as saved, regardless of the selected language.

#### Scenario: Banana template in Indonesian
- **WHEN** an administrator using Indonesian applies the Banana template
- **THEN** the crop name is Pisang and the measures and guides are prefilled in Indonesian
