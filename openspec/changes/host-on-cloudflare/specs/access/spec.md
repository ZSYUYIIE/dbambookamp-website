## ADDED Requirements

### Requirement: Verified sign-in
People SHALL sign in with a Google account whose email Google has verified. The Worker SHALL check the sign-in state, nonce, client audience, issuer and expiry, and SHALL keep the session in a signed, HTTP-only cookie that lasts 30 days and renews while the app is used. Until the Google client and session secret are configured it SHALL refuse every sign-in.

#### Scenario: Token issued for another app
- **WHEN** Google returns an ID token whose audience is a different client
- **THEN** no session is created and the sign-in page says sign-in did not finish

#### Scenario: Registered staff member
- **WHEN** a staff member whose email is registered signs in with Google
- **THEN** the app opens with staff access

#### Scenario: Unregistered email
- **WHEN** someone signs in with a Google account nobody registered
- **THEN** the app asks them to contact the owner and offers to use a different Google account

#### Scenario: Altered cookie
- **WHEN** a session cookie is changed to another email
- **THEN** the app treats the person as signed out

### Requirement: HTTPS only
The Worker SHALL answer a plain `http://` request on any host other than a local preview with a permanent redirect to the same address on `https://`, without acting on the request. HTTPS responses SHALL ask browsers to use HTTPS for a year and SHALL forbid other sites from showing the app in a frame.

#### Scenario: Typed http address
- **WHEN** someone opens `http://` followed by the app's address
- **THEN** the browser is sent to the `https://` address and Google sign-in works there

#### Scenario: Framed by another site
- **WHEN** another website puts the app in an iframe
- **THEN** the browser refuses to show it

#### Scenario: Local preview
- **WHEN** the app runs at `http://localhost`
- **THEN** it is served without a redirect

### Requirement: Fixed administrators
Emails listed in the hosting settings SHALL always be administrators, and SHALL be the only administrators. The app SHALL NOT let anyone remove them, and no other visitor SHALL become an administrator by arriving first.

#### Scenario: Owner removed by mistake
- **WHEN** the owner's email is listed in the hosting settings
- **THEN** the remove button is not shown for it and the server refuses removal

#### Scenario: Administrator taken out of the hosting settings
- **WHEN** an email is removed from the hosting settings
- **THEN** that person has staff access on their next request and is listed as staff

### Requirement: Requests from the app only
The server SHALL refuse a change or a sign-out that another website sends, and SHALL answer a request whose fields have the wrong type with a bad-request error rather than a server error.

#### Scenario: Hidden sign-out form
- **WHEN** another website submits a form to the sign-out address
- **THEN** the server refuses it and the person stays signed in

#### Scenario: List where an ID belongs
- **WHEN** a signed-in person sends a score whose plant ID is a list or object
- **THEN** the server answers with a bad-request error and saves nothing

### Requirement: Rate limits
The Worker SHALL limit each signed-in person's app requests and each network's Google sign-in requests per minute, using Cloudflare's rate limiter, before reading the database. A limited request SHALL get status 429, a message to wait a minute and a `Retry-After` header. If the limiter is unavailable, requests SHALL go ahead.

#### Scenario: Script using one account
- **WHEN** one signed-in person sends more app requests in a minute than the limit
- **THEN** the extra requests get "Too many requests. Wait a minute and try again." without reading the database, and other people are unaffected

#### Scenario: Repeated sign-in attempts
- **WHEN** one network starts or returns from Google sign-in more often in a minute than the limit
- **THEN** the extra attempts get a 429 page in English and Indonesian, and other networks can still sign in

### Requirement: Owner data copies
Administrators SHALL be able to download every score as a spreadsheet that opens without the app, in the interface language, and a full backup of all records. The app SHALL record when a copy was last taken and remind administrators after 30 days once scores exist.

#### Scenario: Monthly reminder
- **WHEN** an administrator opens the app 31 days after the last copy
- **THEN** a reminder links to the download

#### Scenario: Spreadsheet safety
- **WHEN** a note begins with "=" or another formula character
- **THEN** the spreadsheet shows it as text

### Requirement: Ended sessions
When the session has ended, a save SHALL fail with a message to sign in again, without clearing what was typed, and the account menu SHALL offer sign-out.

#### Scenario: Scoring after the session ended
- **WHEN** a staff member saves a score after their session ended
- **THEN** the form keeps the scores and asks them to sign in again
