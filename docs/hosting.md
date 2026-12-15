# Hosting on Cloudflare

DBamboo Kamp Experiment runs as one Cloudflare Worker with a D1 database. People sign in directly with their Google account, and the app's registered staff list controls access. This setup uses the Workers Free and D1 Free plans within their usage quotas. Google sign-in needs no billing. No domain is needed. The deployed address is `https://dbamboo-kamp.web-workspaces.workers.dev`.

The app handles Google sign-in itself. Adding Google as a Cloudflare Access identity provider still consumes Access seats. Keep this deployment on direct Google sign-in to avoid that seat limit. See [Cloudflare seat management](https://developers.cloudflare.com/cloudflare-one/team-and-resources/users/seat-management/).

The account belongs to the maintainer. The farm owner does not need a Cloudflare account. The owner keeps the data safe by downloading a copy each month (see [handover.md](handover.md)).

## Current Google sign-in setup

On 14 December 2026, the Google Auth Platform project `dbamboo-kamp` was moved to **In production** with an External audience. The app requests only `openid email`. Its registered staff list still controls access to farm records.

Google Branding uses these public pages, available in English and Indonesian without signing in:

- Homepage — https://dbamboo-kamp.web-workspaces.workers.dev/about
- Privacy policy — https://dbamboo-kamp.web-workspaces.workers.dev/privacy
- Terms of use — https://dbamboo-kamp.web-workspaces.workers.dev/terms

The support and developer contact is `dr.dotiiee@gmail.com`. Page content lives in `web/public-pages.mjs` and is included by the build script. Keep it accurate when authentication, data handling, or the maintainer changes. The sign-in page links to all three pages.

Google brand verification was completed and the verified branding was published on 14 December 2026. A fresh Google sign-in showed **DBamboo Kamp Experiment** as the app name. Changes to the name, homepage, policies, or authorized domains may require another branding verification and publication. See [Google's branding guidance](https://support.google.com/cloud/answer/15549049?hl=en).

The app only works over HTTPS, because its sign-in cookies are never sent over plain http. The Worker sends any `http://` address to the same `https://` address, tells browsers to use HTTPS for a year, and stops other websites from showing the app inside their own pages. The local preview on `http://localhost` is not redirected.

The Google project owner's account verified the URL-prefix property `https://dbamboo-kamp.web-workspaces.workers.dev/` in Google Search Console on 14 December 2026. The public `google-site-verification` meta tag in `web/index.html` and `web/public-pages.mjs` must remain deployed to preserve ownership verification.

## One-time setup

You need Node.js 24 and this repository. Run the commands from the repository folder.

1. **Sign in to Cloudflare.** Create a free account at dash.cloudflare.com if you have none. Then run:

   ```
   npx wrangler login
   ```

2. **Create the database.**

   ```
   npx wrangler d1 create dbamboo-kamp
   ```

   Wrangler offers to add the database to `wrangler.jsonc`. Make sure the entry with `"binding": "DB"` holds the printed `database_id`, keep only that one entry, and commit it. The id is not a secret. (Already done for `dbamboo-kamp`.)

3. **Create the tables and publish once.**

   ```
   npx wrangler d1 migrations apply dbamboo-kamp --remote
   npx wrangler deploy
   ```

   Note the address it prints. Opening it now shows the sign-in page, but signing in won't work until steps 4 and 5 are done.

4. **Create the Google sign-in client.** Use a Google account you will keep. Adding the farm owner as a second owner later (see the end of this page) means it can't be lost with your account.
   1. Open console.cloud.google.com and create a project named `DBamboo Kamp`. No billing is needed.
   2. Open **Google Auth Platform** (also listed as "OAuth consent screen"):
      - **Branding:** app name `DBamboo Kamp Experiment`, your email as support and developer contact.
      - **Audience:** External. Then choose **Publish app**, so it is "In production". Google's testing restrictions have an exception for basic identity scopes such as this app's `openid email`. See [Google's OAuth app states](https://developers.google.com/identity/protocols/oauth2/production-readiness/overview).
      - **Data access:** add nothing. The app only asks for the email address (`openid email`), so Google does not need to review it.
   3. Under **Clients**, choose **Create client**, type **Web application**, and add this **Authorized redirect URI**, with your own address from step 3:

      ```
      https://dbamboo-kamp.web-workspaces.workers.dev/auth/callback
      ```

   4. Copy the **Client ID** and **Client secret**.

5. **Give the Worker its four settings.** Each command asks for the value.

   ```
   npx wrangler secret put GOOGLE_CLIENT_ID
   npx wrangler secret put GOOGLE_CLIENT_SECRET
   npx wrangler secret put SESSION_SECRET
   npx wrangler secret put ADMIN_EMAILS
   ```

   - `SESSION_SECRET` signs the sign-in cookie. Make one with `node -e "console.log(crypto.randomBytes(32).toString('base64url'))"`. Changing it signs everyone out.
   - `ADMIN_EMAILS` is the owner's Google account email, and yours if you want administrator access, separated by commas. These people are always administrators and cannot be removed in the app, so the owner can never be locked out. Nobody else can become an administrator. Taking an email out of `ADMIN_EMAILS` makes that person staff the next time they use the app; remove them on the Team page as well if they should lose access entirely.

   Open the address, choose **Sign in with Google** with the owner's account, and the app opens. The owner then adds staff under **Staff access**, using the email of each person's Google account. Sign-in lasts 30 days and renews while the app is used.

6. **Publish automatically from GitHub.** In Cloudflare, under My Profile, then API Tokens, create a token from the **Edit Cloudflare Workers** template. Add **Account, D1, Edit** to its permissions. In GitHub open the repository's Settings, then Secrets and variables, then Actions, and add:
   - `CLOUDFLARE_API_TOKEN`: the token
   - `CLOUDFLARE_ACCOUNT_ID`: shown on the Workers & Pages overview page

   From then on, every change merged into `main` is checked (tests, build, OpenSpec) and published by [.github/workflows/deploy.yml](../.github/workflows/deploy.yml). Changes on other branches and pull requests are only checked.

## Updating

Merge into `main`. The Deploy workflow applies any new files in `drizzle/` to the database, then publishes the Worker. If a run fails, the previous version stays live. The run's log in GitHub's Actions tab says which step failed.

To publish by hand, run step 3 again.

## Backups and recovery

- **Monthly copy (owner):** Staff access, then Copy of the data. Administrators see a reminder when the last copy is over 30 days old.
- **Undo a mistake within 7 days:** D1 Time Travel restores the database to any minute in the last 7 days on the free plan.

  ```
  npx wrangler d1 time-travel info dbamboo-kamp --timestamp 2026-12-14T08:00:00+07:00
  npx wrangler d1 time-travel restore dbamboo-kamp --timestamp 2026-12-14T08:00:00+07:00
  ```

  Restoring replaces everything recorded after that time, so download a copy first.
- **Full SQL backup (maintainer):** `npx wrangler d1 export dbamboo-kamp --remote --output backup.sql`

### Recover from the owner’s JSON backup

Use Node.js 24 and run these commands from the repository root. Keep both backup files outside the repository. The conversion validates the JSON against the current schema before producing any SQL. The import file refuses a database that already has workspace data or settings.

1. Convert the owner’s JSON backup. Give the output a new filename.

   ```sh
   node scripts/restore-backup.mjs ../dbamboo-kamp-backup.json ../dbamboo-kamp-recovery.sql
   ```

2. Rehearse the restore with a fresh local persistence directory. Use the same directory on every command.

   ```sh
   npx wrangler d1 migrations apply dbamboo-kamp --local --persist-to .wrangler/backup-recovery
   npx wrangler d1 execute dbamboo-kamp --local --persist-to .wrangler/backup-recovery --file ../dbamboo-kamp-recovery.sql
   npx wrangler d1 execute dbamboo-kamp --local --persist-to .wrangler/backup-recovery --command "SELECT (SELECT COUNT(*) FROM rules) AS rules, (SELECT COUNT(*) FROM experiments) AS experiments, (SELECT COUNT(*) FROM experiment_comparison_groups) AS groups, (SELECT COUNT(*) FROM plants) AS plants, (SELECT COUNT(*) FROM assessments) AS scores, (SELECT COUNT(*) FROM members) AS members; PRAGMA foreign_key_check;"
   ```

   Compare the counts with the arrays under `tables` in the JSON. Older exports without a comparison groups array should have zero group rows. `PRAGMA foreign_key_check` should return no rows.

3. If hosting must be rebuilt, create a fresh D1 database and use a recovery Wrangler configuration with its own database name and ID. Apply the migrations and import the same SQL file using `--remote` and the new database name. Verify the counts and the recovered website before pointing the live Worker at the recovered database. [Cloudflare D1 import instructions](https://developers.cloudflare.com/d1/best-practices/import-export-data/)

Recovery includes the exported crop rules and versions, experiments, plants, scores, comparison groups, and staff memberships. The Worker’s OAuth client credentials, session secret, fixed administrator emails, deployment settings, pending access requests, and reminder timestamp are separate. Recreate the Worker and Google sign-in configuration using the hosting steps above. The first full export after recovery starts a new reminder cycle. Browser drafts stay on the device where they were entered.

## Limits worth knowing

- Workers Free allows 100,000 requests a day. A busy scoring day uses a few thousand.
- D1 Free allows 500 MB per database. A season of scores is well under 10 MB.
- D1 Free reads up to 5 million rows a day and resets at 07:00 WIB. Each screen loads only what it shows. The overview reads about 20 rows. Opening an experiment or scoring reads its plants and scores, about 600 rows for 100 plants scored at all five stages. Saving a score reads a handful. A busy scoring day stays well under 1% of the limit. Past the limit the app shows errors until the reset; it never bills.
- Direct Google sign-in does not consume Cloudflare Access seats. This app requests only `openid email`. Google's OAuth policies and quotas still apply. Anyone with a Google account can reach the sign-in page, but the app only opens for registered emails.
- Staff need a Google account. Every Android phone has one, and any email address can be made into one at accounts.google.com.
- Cloudflare's free rate limiter caps each signed-in person at about 120 app requests a minute, and each network (IP address) at about 20 Google sign-ins a minute. Normal use stays far below both: opening a screen is two or three requests, and a whole farm signing in on the same Wi-Fi is still a handful a minute. A person over the limit sees "Too many requests. Wait a minute and try again." The counts are kept per Cloudflare location and are approximate. Change them under `ratelimits` in `wrangler.jsonc`.
- The limiter stops a script from using up the day's database reads. It runs inside the Worker, so a flood still counts towards the 100,000 daily requests and could make the app unavailable until 07:00 WIB. It cannot cost money or change records. Blocking a flood before it reaches the Worker needs a custom domain with a Cloudflare rate limiting rule.

## Handing the account over

If someone else takes over:
- **Cloudflare:** invite them under Manage Account, then Members, with the Super Administrator role. Once they have accepted, they can remove you. Update the GitHub secrets if the API token was yours.
- **Google sign-in:** in console.cloud.google.com, open IAM & Admin, then IAM, and grant their Google account the **Owner** role on the `DBamboo Kamp` project. Doing this now for the farm owner costs nothing and keeps sign-in working if your Google account is ever closed.
