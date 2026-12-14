# Hosting on Cloudflare

DBamboo Kamp Experiment runs as one Cloudflare Worker with a D1 database. People sign in with their Google account. Everything here is free: Cloudflare's Workers Free and D1 Free plans, and a Google sign-in client, which has no user limit and needs no billing. No domain is needed. The address looks like `https://dbamboo-kamp.<your-subdomain>.workers.dev`.

The account belongs to the maintainer. The farm owner does not need a Cloudflare account. The owner keeps the data safe by downloading a copy each month (see [handover.md](handover.md)).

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
      - **Audience:** External. Then choose **Publish app**, so it is "In production". In "Testing" only 100 listed people can sign in, and they are signed out every week.
      - **Data access:** add nothing. The app only asks for the email address (`openid email`), so Google does not need to review it.
   3. Under **Clients**, choose **Create client**, type **Web application**, and add this **Authorized redirect URI**, with your own address from step 3:

      ```
      https://dbamboo-kamp.<your-subdomain>.workers.dev/auth/callback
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
   - `ADMIN_EMAILS` is the owner's Google account email, and yours if you want administrator access, separated by commas. These people are always administrators and cannot be removed in the app, so the owner can never be locked out. Nobody else can become an administrator.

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

## Limits worth knowing

- Workers Free allows 100,000 requests a day. A busy scoring day uses a few thousand.
- D1 Free allows 5 GB. A season of scores is well under 10 MB.
- Google sign-in has no user limit. Anyone with a Google account can reach the sign-in page, but the app only opens for registered emails.
- Staff need a Google account. Every Android phone has one, and any email address can be made into one at accounts.google.com.

## Handing the account over

If someone else takes over:
- **Cloudflare:** invite them under Manage Account, then Members, with the Super Administrator role. Once they have accepted, they can remove you. Update the GitHub secrets if the API token was yours.
- **Google sign-in:** in console.cloud.google.com, open IAM & Admin, then IAM, and grant their Google account the **Owner** role on the `DBamboo Kamp` project. Doing this now for the farm owner costs nothing and keeps sign-in working if your Google account is ever closed.
