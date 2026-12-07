# GRIT Fit — Premium Fitness Tracker App Theme
Dark **Soft 3D** (raised + pressed surfaces, 3D rings, gradient pill nav) fitness app UI theme for Expo / React Native (TypeScript). Demo data only.

![Hero](screenshots/hero-preview.png)

> Colours: charcoal #1B1D21 · amber #FFB547 · coral #FF6A3D · magenta #E8408F · violet #8B5CF6 · periwinkle #7C9CFF

## Features
18 designed screens, floating glass tab bar, animated progress rings, liquid hydration tracker, bar/line charts, working workout session (timers, sets, pause), editable goals & settings, persisted state, simulated auth, centralised design tokens, Figma-ready SVG/PNG exports.

## Stack
Expo SDK 52, Expo Router, React Native Reanimated, React Native SVG, Expo Linear Gradient, Lucide icons, AsyncStorage.

## Live preview
Open `preview/index.html` in a browser for a clickable phone-size demo (needs internet only for the Inter font; falls back to system font).

## Run
```bash
cd source
npm install
npx expo start      # press i (iOS) / a (Android) or scan QR with Expo Go
```
See `docs/SETUP.md`.

## Folders
`source/` app · `design/` SVG+PNG screens (390×844) · `screenshots/` store previews · `docs/` guides · `assets/` icons & licences.

## Customise
Edit `source/constants/theme.ts` (brand, colours). Add your photos per `docs/IMAGE-SLOTS.md`. Edit and `source/constants/demoData.ts` (data, workouts). See `docs/CUSTOMIZATION.md`.

## Make it yours and publish
1. **Rename the app.** In `source/app.json` change `name`, `slug` and `scheme`, and replace `source/assets/icon.png` (1024×1024).
2. **Add store IDs.** Add `"ios": { "bundleIdentifier": "com.yourcompany.yourapp" }` and `"android": { "package": "com.yourcompany.yourapp" }` to `source/app.json`.
3. **Connect real data.** Demo data lives in `source/constants/demoData.ts`. `source/services/health.ts` is the single place to plug in Apple HealthKit, Android Health Connect or your own API.
4. **Build for the stores** with Expo EAS: `npm install -g eas-cli`, `eas build`, then `eas submit`. See https://docs.expo.dev/build/introduction/.

## Licence
See `LICENCE.txt`. Questions and updates: hello@grittech.io · My Purchases at https://grittech.io/account/
