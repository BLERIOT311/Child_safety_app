# Phase 5 – Release guide

Everything in the code is ready. These are the steps only you can do, because
they need your accounts. Do them in order. Prices and rules are as of December
2026; check the sites if something looks different.

| Step | Where | Cost | Time |
|---|---|---|---|
| 1. Put the server online | Render | Free | 15 min |
| 2. Check the automatic tests | GitHub | Free | 2 min |
| 3. Google Maps key + build the Android app | Google Cloud + Expo (EAS) | Free (card needed for Maps) | 45 min |
| 4. Set up push notifications | Firebase + Expo | Free | 20 min |
| 5. Google Play closed testing | Play Console | $25 once | 1 h, then 14 days |

---

## 1. Put the server online (Render)

1. Merge the latest pull request into `main` on GitHub.
2. Create an account at **render.com** (sign in with GitHub).
3. Click **New → Blueprint**, pick the `Child_safety_app` repository.
   Render reads `render.yaml` and proposes:
   - **safetag-server**: the Express server (free web service)
   - **safetag-db**: PostgreSQL (free database)
4. It asks for **SUPPORT_EMAIL**: type the email address that should appear on
   the privacy policy (Google Play requires a contact). Click **Apply**.
5. Wait for the deploy to finish (about 5 minutes). Your server address is shown
   at the top, for example `https://safetag-server.onrender.com`.
6. Test it in a browser:
   - `https://YOUR-ADDRESS/health` should show `{"ok":true}`
   - `https://YOUR-ADDRESS/privacy` should show the privacy policy

**If your address is not `safetag-server.onrender.com`** (the name was taken),
change the two `EXPO_PUBLIC_API_URL` lines in `apps/mobile/eas.json` to your
address and push the change.

**Know the free-plan limits:**
- The free server **sleeps after 15 minutes with no requests**; the next request
  takes up to a minute. A real SafeTag sending positions every 30 s keeps it awake.
  For real users, upgrade to the cheapest paid plan (about $7/month).
- The free database **expires 30 days after it is created** (Render deletes it after a
  grace period). Fine for testing; before real families use the app, upgrade the
  database (about $6/month) or create a new free one and run the app again.
- **Railway** (railway.app) is an alternative: about $5/month of usage, no
  sleeping. Create a project with a PostgreSQL database and a service from
  this repo with root directory `apps/server`, start command
  `npm run migrate && npm start`, and the same variables as in `render.yaml`
  (use a long random value for `JWT_SECRET`).

**Test with the fake device against the online server:**
```bash
cd apps/server
```
```bash
npm run fake-device -- --server https://YOUR-ADDRESS --device st-xxxxxxxx --key YOUR_KEY --lat 5.36 --lng -4.0083
```

## 2. Check the automatic tests (GitHub Actions)

Every push and pull request now runs `.github/workflows/ci.yml`:
- **Server tests**: all API tests against a real PostgreSQL
- **App lint and Android bundle**: catches code mistakes in the app

Open the **Actions** tab on GitHub. A green tick means everything passed. A red
cross: click it to see which step failed.

## 3. Build the Android app (EAS Build)

EAS builds the app in Expo's cloud, so you don't need Android Studio for this.

1. Create a free account at **expo.dev**.
2. In `apps/mobile`, log in and link the project:
   ```bash
   cd apps/mobile
   ```
   ```bash
   npx eas-cli@latest login
   ```
   ```bash
   npx eas-cli@latest init
   ```
   It prints a **project ID**. Put it in `apps/mobile/.env` as `EAS_PROJECT_ID=…`
   and also add it to `eas.json` builds as an env value, or set it as an EAS
   environment variable: `npx eas-cli@latest env:create --name EAS_PROJECT_ID --value YOUR_ID --environment production --environment preview --environment development`.
3. **Google Maps key.** Expo Go has its own key, but your own builds don't:
   without a key the map is blank grey.
   1. Go to **console.cloud.google.com**, create a project "SafeTag".
   2. **APIs & Services → Library**: enable **Maps SDK for Android**.
      Google asks you to turn on billing (a card). Map loads in Android apps
      are currently free, but billing must still be on. Add a budget alert of
      a few dollars under **Billing → Budgets & alerts** to be safe.
   3. **APIs & Services → Credentials → Create credentials → API key.**
   4. Click the key to **restrict** it, so nobody else can use it:
      - **Application restrictions → Android apps → Add**: package name
        `com.safetag.app` and the **SHA-1 fingerprint**. Get the SHA-1 with
        `npx eas-cli@latest credentials` (Android → production → Keystore), after
        your first production build. Once the app is on Google Play, also add
        the SHA-1 shown in Play Console → **Test and release → App integrity →
        App signing**, because Google re-signs the app. Add the dev build
        (`com.safetag.app.dev`) the same way if you use it.
      - **API restrictions → Restrict key → Maps SDK for Android.**
   5. Give the key to EAS (it is not put in Git):
      ```bash
      npx eas-cli@latest env:create --name GOOGLE_MAPS_API_KEY --value YOUR_KEY --environment production --environment preview --environment development --visibility sensitive
      ```
   `app.config.js` already passes `GOOGLE_MAPS_API_KEY` to the map library.
   The key is only read when the app is built, so build again after changing it.
4. **Test build (APK you can install directly):**
   ```bash
   npx eas-cli@latest build --profile preview --platform android
   ```
   When it finishes (10–20 min), open the link on your phone and install it.
   It talks to your online server.
5. **Play Store build (AAB):**
   ```bash
   npx eas-cli@latest build --profile production --platform android
   ```
   The first time, EAS asks to create an **Android keystore** (the app's
   signing key). Say **yes** and let EAS keep it. Never lose it: Google Play
   only accepts updates signed with the same key.

The free Expo plan includes a limited number of builds per month, and they wait
in a queue. Enough for this project.

## 4. Push notifications (Firebase + Expo)

Needed so alerts arrive even when the app is closed.

1. Go to **console.firebase.google.com**, create a project "SafeTag".
2. Add an **Android app** with package name `com.safetag.app`. Download
   `google-services.json` into `apps/mobile/` (it is safe to commit; it is not a secret).
3. Add this line to `apps/mobile/app.config.js` inside `android: { … }`:
   `googleServicesFile: './google-services.json',`
4. In Firebase: **Project settings → Service accounts → Generate new private key**.
   This JSON file **is secret**: don't commit it.
5. Upload it to Expo:
   ```bash
   npx eas-cli@latest credentials
   ```
   Choose Android → production → **Google Service Account → Manage your
   Google Service Account Key for Push Notifications (FCM V1)** → upload the file.
6. Build again (step 3). Log in on the phone: Settings shows nothing special,
   but when you leave a safe zone the alert arrives even with the app closed.

## 5. Google Play closed testing

1. Create a **Google Play Console** developer account ($25 once) at
   play.google.com/console. Verifying your identity can take a few days.
2. **Create app**: name SafeTag, app (not game), free.
3. Fill in **App content** (left menu → Policy → App content):
   - **Privacy policy:** `https://YOUR-ADDRESS/privacy`
   - **App access:** "All or some functionality is restricted" → give a test
     login (email + password of a test account with a device and a safe zone),
     so Google's reviewers can get past the login screen.
   - **Ads:** No ads.
   - **Content rating:** fill the questionnaire (no violence etc.).
   - **Target audience:** **18 and over** (parents use the app; children only carry the device).
   - **Data safety:** see the answers below.
   - **Account deletion:** `https://YOUR-ADDRESS/delete-account`
   - **Health / financial / government features:** none.
4. **Store listing:** short and full description (suggestions below), app icon
   512×512, feature graphic 1024×500, at least 2 phone screenshots.
5. **Testing → Closed testing → Create track.** Add testers by email list (the
   15–20 Gmail addresses you collected). Upload the `.aab` from step 3,
   or run `npx eas-cli@latest submit --platform android` (needs a Google
   service account for the Play Console; uploading by hand the first time is simpler).
6. Send testers the **opt-in link**. They must **accept and stay opted in for
   14 days**; at least 12 testers are required before you can apply for production.
7. After 14 days: **Apply for production** and answer Google's questions about the test.

### Data safety answers
| Question | Answer |
|---|---|
| Does the app collect or share user data? | Yes, collects. Not shared. |
| Encrypted in transit? | Yes (HTTPS) |
| Can users request deletion? | Yes (in app and at /delete-account) |
| **Location → Precise location** | Collected · App functionality · Required |
| **Personal info → Email address** | Collected · Account management · Required |
| **Personal info → Name** | Collected (child's first name) · App functionality · Required |
| **App info and performance / Device IDs** | Push token: Collected · App functionality |

### Store text suggestions
**Short description (80 characters max):**
See where your child is and get an alert when they leave school or home.

**Full description:**
SafeTag works with a small GPS tag your child carries.
- See your child's position on the map, updated every few seconds.
- Create safe zones like School or Home: tap the map, set the size, give it a name.
- Get a notification when your child leaves a safe zone, and when they're back.
- Pause a zone during holidays with one switch.
SafeTag keeps positions for 30 days only, never shows ads, and never sells data.
Requires a SafeTag device.

---

## Before real families use it
- Upgrade the Render database and server from the free plan (see step 1).
- Use a real `SUPPORT_EMAIL` that you read.
- iPhone version: needs an Apple developer account ($99/year) and
  `npx eas-cli@latest build --platform ios`; the code already supports iOS.
