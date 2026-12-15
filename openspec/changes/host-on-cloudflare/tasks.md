# Tasks

## 1. Sign-in

- [x] 1.1 Google sign-in and signed sessions in `worker/session.js`, with tests for wrong state, cancelled sign-in, another app's token, unverified email, replayed nonce, wrong issuer, expiry and altered cookies.
- [x] 1.2 Replace the first-visitor rule with `ADMIN_EMAILS`; refuse removing fixed administrators.
- [x] 1.3 Local preview signs in through a function that Worker settings cannot provide; `FIELD_LEDGER_DEV_EMAIL` previews the staff view.
- [x] 1.4 Sign-in page, ended sessions and sign-out in the account menu.

## 2. Owner data

- [x] 2.1 Spreadsheet and full backup downloads on the Staff access page.
- [x] 2.2 `settings` table and 30-day reminder.

## 3. Hosting

- [x] 3.1 `wrangler.jsonc` with D1 migrations from `drizzle/`. `wrangler deploy --dry-run` bundles (about 200 KB gzip).
- [x] 3.2 Check and Deploy workflows.
- [x] 3.3 `docs/hosting.md` and `docs/handover.md`.
- [x] 3.4 D1 database created (`dbamboo-kamp`).
- [x] 3.5 Google sign-in client and the four Worker secrets (maintainer, once; see `docs/hosting.md`).
- [ ] 3.6 Sign in on the live address with the owner's and a staff Google account on a phone.
- [x] 3.7 Redirect plain http to https, send HSTS and forbid framing. Verified on the live address after deploy.
- [x] 3.8 Make ADMIN_EMAILS the only source of administrator rights, refuse cross-site sign-out and wrongly typed fields, and ignore `.dev.vars`.
- [x] 3.9 Limit app requests per person and Google sign-ins per network with Cloudflare's free rate limiter.
