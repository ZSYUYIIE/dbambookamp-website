## ADDED Requirements

### Requirement: Access requests
A person signed in with a verified Google email that is not registered SHALL be able to ask for access from the sign-in page. The request SHALL store only their own email and the time they asked. Administrators SHALL see waiting requests on Staff access and SHALL be able to approve one, which registers the email as field staff, or decline it, which removes it. Requests SHALL be forgotten after 30 days, and no more than 50 SHALL wait at once. Requests SHALL NOT grant administrator rights.

#### Scenario: Asking for access
- **WHEN** someone signs in with an unregistered Google account and taps Request access
- **THEN** the page says the request was sent, and administrators see the email under Staff access

#### Scenario: Approved request
- **WHEN** an administrator approves the request and the person taps Check again
- **THEN** the app opens with staff access

#### Scenario: Declined request
- **WHEN** an administrator declines the request
- **THEN** the request disappears and the person sees Request access again on their next visit

#### Scenario: Full list
- **WHEN** 50 requests are already waiting and someone else asks
- **THEN** they are told to ask the farm owner directly and nothing is stored

#### Scenario: Staff cannot approve
- **WHEN** a staff member sends an approval
- **THEN** the server refuses it with "Administrator access is required"
