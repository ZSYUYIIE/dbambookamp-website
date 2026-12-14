# Proposal

## Why

The app was written for ChatGPT Sites, which needs a paid ChatGPT plan, a ChatGPT account for every staff member, and publishing from inside ChatGPT. There is no technical manager at the farm and the owner will not run a Cloudflare account. The app needs a host that costs nothing, needs no upkeep, and leaves the owner holding the data if the maintainer becomes unavailable.

## What Changes

- The app runs on the maintainer's free Cloudflare account: one Worker and one D1 database. No domain is needed.
- People sign in with Google (OpenID Connect) directly in the Worker, which then keeps a signed 30-day session cookie that renews while the app is used. This replaces the ChatGPT identity headers. Cloudflare Access was considered first but its free plan stops at 50 people who have signed in, and the farm may have hundreds.
- Emails in the `ADMIN_EMAILS` secret are always administrators and cannot be removed in the app. The first visitor no longer becomes administrator.
- Administrators can download the scores as a spreadsheet and a full backup, and are reminded when the last copy is over 30 days old.
- Staff see a clear message when their sign-in ends, and can sign out.
- GitHub Actions checks every push and publishes `main` to Cloudflare, applying database migrations first.
- `docs/hosting.md` covers setup, updates and recovery. `docs/handover.md` is a one-page note for the owner in Indonesian and English.

## Capabilities

### New Capabilities

- `access`: Google sign-in, sessions, fixed administrators, and the owner's data copies.

## Impact

- `worker/session.js` (new), `worker/index.js`, `scripts/dev.mjs`, `scripts/build.mjs`
- `web/export.js` (new), `web/shell.jsx`, `web/screens/team.jsx`, `web/i18n.js`
- `drizzle/0003_settings.sql`: a `settings` table for the last copy date
- `wrangler.jsonc`, `.github/workflows/`, `package.json` (Wrangler)
