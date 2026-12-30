# Offence guide setup

The guide is public to anyone with its link. Only store general offences and actions, not names or other member information. The sheet itself should be shared only with trusted admins; the web app exposes its offence and action columns publicly.

1. Create a Google Sheet and name a tab `Offence Guide`. Put `Offence` and `Resulting action` in cells A1 and B1. The supported actions are `Warning in DMs`, `Removal`, and `Detention 24H`.
2. In that sheet, open **Extensions > Apps Script** and replace the code with `apps-script/offence-guide.gs`.
3. In **Project Settings > Script Properties**, add `TOKEN_SECRET` with exactly the same secret used by the existing `meet-admin-login.gs` deployment. This login reads the same `Admins` sheet and credentials as the guidelines sign-in. Keep the secret private and never put it in the repository.
4. Deploy a new **Web app**, executing as yourself, with access set to **Anyone**. Authorise it using an account that can edit the sheet.
5. Paste its `/exec` URL into `OFFENCE_GUIDE_URL` in `admins/offence-guide-config.js` and publish that change. The existing login URL is configured in `meet-ideas-config.js`.
6. Open `admins/offence-guide-admin.html`, sign in with a guidelines admin account and add an entry. Verify it appears in the sheet and on `admins/offence-guide.html`. Check that an incorrect password cannot sign in.

To edit or remove an entry, edit or delete its row in the sheet. Keep the first row as the header and use one of the exact supported action values. To change the Apps Script after deployment, deploy a new version via **Deploy > Manage deployments**. Anyone with the login project's signing secret can issue admin sessions, so restrict access to both Apps Script projects and their settings.
