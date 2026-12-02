# Klinkende Klanke

An Expo React Native app for teaching Afrikaans phonics (letters, stories, songs, and actions).

## Features

- Alphabet home screen with animated letter buttons
- Per-letter story and song screens with audio playback
- Letter tracing ("Skryf") on school writing lines, for letters that have strokes
- Settings with legal links, credits, and a parental gate for external URLs
- Offline-first: content is bundled in the app

## Setup

```bash
npm install
npm start
```

## Preview

`npm start` serves the app for both previews at once:

- **iPhone:** install **Expo Go** from the App Store, connect the iPhone to the same
  Wi-Fi as your computer, and scan the QR code in the terminal with the Camera app.
  If the phone can't connect (other network, or the firewall blocks port 8081), use
  `npx expo start --go --tunnel` instead.
- **Web:** press `w` in the same terminal, or run `npm run web` on its own.
  It opens at http://localhost:8081.

Saving a file reloads both previews.

Run on a device or simulator:

```bash
npm run ios
npm run android
```

Typecheck and health check:

```bash
npm run typecheck
npm run doctor
```

## Native code (Continuous Native Generation)

`ios/` and `android/` are **not committed**. They are generated from `app.json` by
`npx expo prebuild` (and automatically by `npm run ios` / `npm run android` and EAS Build).
Never edit them by hand: change `app.json` or add a config plugin instead, then run
`npm run prebuild` to regenerate.

## Upgrading Expo

Do one SDK upgrade a year, soon after a new SDK is released:

```bash
npm run upgrade      # bumps expo, aligns all Expo packages, runs expo-doctor
npm run prebuild     # regenerate native folders for the new SDK
npm run typecheck
```

Then test on both platforms before making a store build.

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

## Letter tracing

The "Skryf" card lets a child trace a letter with a finger: a demo shows how
it's written, a numbered dot and arrow show where to start and which way to
go, and three traces earn three stars. Lifting the finger or slipping off the
line keeps the ink, so the child carries on from the dot instead of starting over.

The letter shapes come straight from the app's font (Edu-Aid Gr 1 Solid), so
adding a letter only needs its strokes:

1. `npm run tracing`, then open `tracing-preview.html` in a browser. It shows
   every letter on writing lines with a coordinate grid, and the strokes of
   letters that have them.
2. Add the letter to `src/data/tracing/strokes.ts`: one SVG path per stroke,
   along the middle of the line, in writing order and direction. The file
   explains the coordinates.
3. Run `npm run tracing` again and check the numbers and arrows in the preview.

The card appears on that letter's screen without any further changes. Only
rerun `npm run tracing` for glyphs.json if the font changes.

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
│   ├── components/         # tracing/ holds the tracing canvas
│   └── data/               # letters/ text, tracing/ strokes and glyph outlines
├── scripts/tracing.mjs     # Builds tracing glyphs + preview from the font
├── songs/                  # Letter songs
├── actions/                # Action images
└── artwork/                # Song artwork
```

## Technologies

- React Native with Expo SDK 58 (Continuous Native Generation, EAS Build)
- React Navigation (native stack)
- expo-audio, expo-font, expo-asset
