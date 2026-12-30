# Apple App Store submission guide — Klinkende Klanke

Step-by-step checklist for submitting **Klinkende Klanke** to the Apple App Store. Use this alongside [App Store Connect](https://appstoreconnect.apple.com).

> **Version 1.1.0 is an update.** The app is already on the App Store, so skip Phase 1 step 1
> and Phase 4. In App Store Connect, open the app, click **+** next to **iOS App** to add
> version 1.1.0, fill in **What's New**, and replace the screenshots (the June 2026 ones show
> the old pictures and the "×2"). The build number must be higher than the last one uploaded.

---

## Your app details (already in the project)

| Item | Value |
|------|--------|
| App name | Klinkende Klanke |
| Bundle ID | `za.co.klinkendeklanke.app` |
| Version | 1.1.0 |
| Build number | 1 (EAS production can auto-increment) |
| Privacy policy | https://klinkende-klanke.co.za/privacy-policy.html |
| Terms of use | https://klinkende-klanke.co.za/terms-of-use.html |
| Website | https://klinkende-klanke.co.za |
| Support email | support@klinkende-klanke.co.za |
| iPad support | Yes (`supportsTablet: true`) |

---

## Phase 1 — Before you start

### 1. Apple Developer account
- [ ] Enroll at [developer.apple.com/programs](https://developer.apple.com/programs/) (paid membership).
- [ ] Accept all agreements in [App Store Connect](https://appstoreconnect.apple.com) → **Agreements, Tax, and Banking** (paid apps need banking; free apps still need a completed agreement).

### 2. Website & email (required for review)
- [ ] Upload files from the project `legal/` folder to **klinkende-klanke.co.za**:
  - `index.html` → https://klinkende-klanke.co.za/
  - `privacy-policy.html` → https://klinkende-klanke.co.za/privacy-policy.html
  - `terms-of-use.html` → https://klinkende-klanke.co.za/terms-of-use.html
- [ ] Open each URL on your phone and confirm they load (not 404).
- [ ] Set up **support@klinkende-klanke.co.za** and test that it receives mail.

### 3. Content rights (keep records)
- [ ] Written permission to use **Anna Bosch** songs in the app.
- [ ] Written permission to use **Edu-Font** fonts ([edu-font.co.za](https://edu-font.co.za)).
- [ ] Store copies of emails or licenses — Apple rarely asks, but you need them if challenged.

---

## Phase 2 — Build the iOS app

### 4. Install EAS CLI and log in
```bash
npm install -g eas-cli
eas login
```

### 5. Configure EAS (first time only)
From the project folder:
```bash
cd ~/Documents/Personal/Dev/aja
eas build:configure
```
Link the project to your Expo account when prompted.

### 6. Create the production iOS build
```bash
npm run build:production
```
Or build iOS only:
```bash
eas build --profile production --platform ios
```

- [ ] Wait for the build to finish on [expo.dev](https://expo.dev).
- [ ] Download or note the build — you will submit this `.ipa` to Apple.

### 7. Test on a real iPhone
- [ ] Install the build via TestFlight (internal testing) or EAS internal distribution.
- [ ] Test: home screen → letter → story → play song → Settings.
- [ ] Test external links: Privacy, Terms, YouTube, edu-font (press-and-hold gate).
- [ ] Fix any crashes before submitting.

### 8. Submit the build to App Store Connect
```bash
eas submit --platform ios
```
Follow prompts to connect your Apple ID and app record.

Alternatively upload the `.ipa` with [Transporter](https://apps.apple.com/app/transporter/id1450874784) (Mac).

- [ ] Build appears in App Store Connect under your app → **TestFlight** or **iOS App** → version **1.1.0** (can take 15–60+ minutes after upload).

---

## Phase 3 — Screenshots & media

Apple requires screenshots for the device sizes you support.

### 9. iPhone screenshots (required)
Use the **iPhone 15 Pro Max** (or 14 Pro Max) simulator — 6.7" display.

1. Run the app: `npm run ios` (or production build on simulator).
2. Capture these screens (save with **File → Save Screen** or `Cmd + S`):
   - [ ] Home — alphabet grid
   - [ ] Letter detail — story (e.g. letter A)
   - [ ] Letter detail — song with play button visible
   - [ ] Another letter (shows variety)
   - [ ] (Optional) Settings

**Size:** 1290 × 2796 pixels (portrait).

Upload **at least 1**, up to **10** screenshots per language in App Store Connect.

### 10. iPad screenshots (required — you support iPad)
Use **iPad Pro 12.9-inch** simulator.

- [ ] Same screens as iPhone (home, story, song, etc.)

**Size:** 2048 × 2732 pixels (portrait).

### 11. App icon
- [ ] Apple uses the icon from your build (`assets/icon.png`, 1024×1024). No separate upload unless App Store Connect asks.

### 12. App preview video (optional)
- [ ] 15–30 second video: home → tap letter → play song. Not required for first submission.

---

## Phase 4 — Create the app in App Store Connect

### 13. Register the Bundle ID (if not already done)
1. [Apple Developer](https://developer.apple.com/account) → **Certificates, Identifiers & Profiles** → **Identifiers**.
2. [ ] Add **App ID** with identifier: `za.co.klinkendeklanke.app`.

(EAS may create this during the first build — check before duplicating.)

### 14. Create the app record
1. App Store Connect → **My Apps** → **+** → **New App**.
2. [ ] Platform: **iOS**
3. [ ] Name: **Klinkende Klanke**
4. [ ] Primary language: **English** or **Afrikaans** (add the other as a localization later if you want)
5. [ ] Bundle ID: `za.co.klinkendeklanke.app`
6. [ ] SKU: e.g. `klinkende-klanke-001` (any unique string you choose)
7. [ ] User access: Full access (unless using a team)

---

## Phase 5 — App Store listing (version 1.1.0)

Open your app → **iOS App** → **1.1.0 Prepare for Submission**.

### 15. Screenshots
- [ ] Upload iPhone 6.7" screenshots.
- [ ] Upload iPad 12.9" screenshots.

### 16. Promotional text & description
Prepare copy (English and/or Afrikaans):

- [ ] **Promotional text** (170 chars, optional, can change anytime)
- [ ] **Description** (up to 4000 chars) — what the app teaches, offline use, stories + songs, no account required
- [ ] **Keywords** (100 chars, comma-separated) — e.g. `Afrikaans,phonics,letters,education,kids,klanke`
- [ ] **Support URL:** https://klinkende-klanke.co.za
- [ ] **Marketing URL** (optional): https://klinkende-klanke.co.za
- [ ] **Privacy Policy URL:** https://klinkende-klanke.co.za/privacy-policy.html

**Example subtitle (30 chars max):** `Afrikaans phonics for kids`

### 17. App category
- [ ] **Primary:** Education
- [ ] **Secondary** (optional): Kids (only if you intend to follow [Kids Category rules](https://developer.apple.com/app-store/kids-apps/))

**Kids Category implications:**
- No ads or third-party analytics targeting children.
- External links (YouTube, edu-font) must use your **press-and-hold** parental gate (already implemented).
- Stricter privacy requirements.

If unsure, start with **Education** only and target ages 4+ in the age rating — discuss with your reviewer risk if the app clearly targets young children.

### 18. Age rating
- [ ] Complete the **Age Rating** questionnaire in App Store Connect.
- For an offline educational app with no account, ads, or social features, answers typically yield **4+**.
- Answer honestly about violence, gambling, unrestricted web, etc. (your app should be “None” for most).

### 19. App Privacy (nutrition labels)
- [ ] App Store Connect → **App Privacy** → **Get Started**.
- For Klinkende Klanke (offline, no accounts, no analytics in code), you will likely declare:
  - **Data not collected** — if that is accurate.
- If you add analytics or accounts later, update this before a new release.

### 20. Pricing
- [ ] **Price:** Free (or set a price).
- [ ] **Availability:** Countries/regions you want (e.g. South Africa + worldwide).

### 21. App Review Information
- [ ] **Contact:** your name, phone, email (Apple may call if review fails).
- [ ] **Notes for reviewer** (recommended):

  ```
  Klinkende Klanke is an offline Afrikaans phonics app. No login required.
  Tap any letter on the home screen to view a story and song. Tap the green
  button to play audio. Settings (gear icon) contains legal links and credits;
  external links require a grown-up press-and-hold for 3 seconds.
  ```

- [ ] **Sign-in required:** No
- [ ] **Demo account:** Not needed

### 22. Export compliance
Your `app.json` sets `ITSAppUsesNonExemptEncryption: false`.

When submitting, Apple will ask about encryption:
- [ ] Answer that the app **does not use non-exempt encryption**, or only uses standard HTTPS (if applicable).
- Typical answer for this app: **No** custom encryption beyond what iOS provides.

### 23. Select the build
- [ ] Under **Build**, click **+** and select the uploaded **1.1.0** build from EAS.
- If no build appears, wait or check email for processing errors.

---

## Phase 6 — Submit for review

### 24. Final checklist
- [ ] All required fields show a green check in App Store Connect.
- [ ] Privacy policy URL works in Safari.
- [ ] Screenshots match the current app UI.
- [ ] Version and build numbers are correct.
- [ ] You tested audio on a real device.

### 25. Submit
- [ ] Click **Add for Review** → **Submit to App Review**.

**Review time:** often 24–72 hours; sometimes longer for first submission.

### 26. After approval
- [ ] Choose **Manually release** or **Automatically release** this version.
- [ ] App appears on the App Store in selected regions.

---

## Common rejection reasons (avoid these)

| Issue | What to do |
|-------|------------|
| Privacy policy URL broken | Fix hosting on klinkende-klanke.co.za |
| Missing iPad screenshots | Add 12.9" iPad screenshots |
| Kids policy / external links | Keep press-and-hold on YouTube and edu-font |
| Incomplete App Privacy | Declare “no data collected” if true |
| Crashes on launch | Test production build on real iPhone |
| Metadata mismatch | Screenshots must match actual app |
| Missing copyright for songs | Have Anna Bosch / Edu-Font permissions ready |

---

## Quick command reference

```bash
# Typecheck
npm run typecheck

# Production iOS build (use project EAS CLI: npm install first)
npm run build:production
# or: npx eas build --profile production --platform ios

# Submit to App Store Connect
npx eas submit --platform ios

# Check project health
npx expo-doctor
```

### EAS build notes

- **Build numbers** (`ios.buildNumber`, `android.versionCode`) are managed on EAS when `appVersionSource` is `remote` in `eas.json` — do not set them in `app.json`.
- **Expo Go warning:** Install `expo-dev-client` (included in this project). Production store builds are still standalone apps.
- **npm deprecation warnings** when running `npm install -g eas-cli` come from EAS CLI’s own dependencies, not your app code. They are safe to ignore, or use `npx eas-cli@latest` instead of a global install.
- **Large uploads (~280 MB)** are mostly song audio in `content/*/song.m4a`; that is expected for this app.

---

## Links

- [App Store Connect](https://appstoreconnect.apple.com)
- [Apple Developer](https://developer.apple.com)
- [Expo EAS Build](https://docs.expo.dev/build/introduction/)
- [Expo EAS Submit (iOS)](https://docs.expo.dev/submit/ios/)
- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Kids Apps guidelines](https://developer.apple.com/app-store/kids-apps/)

---

## Checklist summary

1. Apple Developer account + agreements  
2. Website live + support email  
3. Song & font licenses  
4. EAS production iOS build  
5. Test on real iPhone  
6. Submit build to App Store Connect  
7. iPhone + iPad screenshots  
8. Listing text, URLs, category, age rating  
9. App Privacy questionnaire  
10. Review notes + select build  
11. Submit for review  

Good luck with your submission.
