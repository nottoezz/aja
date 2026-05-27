# Klinkende Klanke

An Expo React Native app for teaching Afrikaans phonics (letters, stories, songs, and actions).

## Features

- Alphabet home screen with animated letter buttons
- Per-letter story and song screens with audio playback
- Settings with legal links, credits, and a parental gate for external URLs
- Offline-first: content is bundled in the app

## Setup

```bash
npm install
npm start
```

Run on a device or simulator:

```bash
npm run ios
npm run android
```

Typecheck:

```bash
npm run typecheck
```

## Store submission guides

- **[Apple App Store](docs/APPLE_APP_STORE_SUBMISSION.md)** — step-by-step iOS submission checklist
- See also the store release checklist below for both platforms

## Store release checklist

Before submitting to the App Store or Google Play:

1. **Host legal pages** — Upload the files in `legal/` to **https://klinkende-klanke.co.za** so these URLs work:
   - https://klinkende-klanke.co.za/privacy-policy.html
   - https://klinkende-klanke.co.za/terms-of-use.html
   (Already configured in `app.json` under `expo.extra`.)
2. **Add support contact** — Replace the contact placeholders in the legal HTML files.
3. **EAS Build** — Install the CLI (`npm i -g eas-cli`), log in (`eas login`), configure the project (`eas build:configure`), then run `npm run build:production`.
4. **Developer accounts** — Apple Developer Program and Google Play Console.
5. **Licenses** — Confirm written permission to distribute Anna Bosch songs and Edu-Font fonts in the app.
6. **Store listings** — Screenshots, descriptions, age rating, and data-safety forms (declare no user data collection if accurate).

### App identifiers

Configured in `app.json`:

- iOS bundle ID: `za.co.klinkendeklanke.app`
- Android package: `za.co.klinkendeklanke.app`

The app store bundle IDs omit the hyphen (`za.co.klinkendeklanke.app`) because Android package names cannot contain hyphens. Your public website uses **klinkende-klanke.co.za**.

## Project structure

```
├── App.tsx
├── app.json
├── eas.json
├── legal/                  # Privacy policy & terms (host on your site)
├── assets/                 # Icons, splash, fonts
├── src/
│   ├── config/appConfig.ts
│   ├── navigation/types.ts
│   ├── screens/
│   └── components/
├── songs/                  # Letter audio
├── actions/                # Action images
└── artwork/                # Song artwork
```

## Technologies

- React Native with Expo SDK 54
- React Navigation (native stack)
- expo-audio, expo-font, expo-asset
