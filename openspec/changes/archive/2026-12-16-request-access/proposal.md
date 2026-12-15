# Proposal

## Why

Someone who signs in with an unregistered Google account can only be told to contact the farm owner, who then has to type their email exactly. A mistyped email locks the person out again, and the owner has no record of who is waiting.

## What Changes

- The "not registered" sign-in page shows which email is signed in and offers **Request access**. After asking, it says the request was sent and offers **Check again**.
- Administrators see waiting requests at the top of Staff access, with Approve and Decline, and a reminder on other screens while any are waiting.
- Approving registers the email as field staff. Registering an email by hand also clears its request.
- Requests are kept until approved or declined, and for no more than 30 days. At most 50 can wait at once.
- Administrator rights are unchanged: only the hosting settings make someone an administrator.

## Capabilities

### New Capabilities

- `access`: access requests.

## Impact

- `drizzle/0005_access_requests.sql`: a table of waiting requests.
- `worker/access.js`, `worker/team.js`, `worker/load.js`, `worker/index.js`: the request route, approve and decline, and requests in the administrator's summary.
- `web/shell.jsx`, `web/screens/team.jsx`, `web/i18n/*.js`: the request button, the administrator's list and the reminder.
- `web/public-pages.mjs`: the privacy policy says requests are stored for up to 30 days.
