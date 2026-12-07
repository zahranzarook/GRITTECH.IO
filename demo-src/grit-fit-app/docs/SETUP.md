# Setup
1. Install Node.js 18+ (https://nodejs.org) and npm.
2. `cd source && npm install`
3. `npx expo start`
4. iOS: install Expo Go (or use Xcode simulator on macOS), press `i`. Android: install Expo Go or Android Studio emulator, press `a`.
5. Reanimated needs a clean cache after install: `npx expo start -c`.
Note: `query-string` is pinned to 7.1.3 (newer builds break Hermes compilation).

## Troubleshooting
see TROUBLESHOOTING.md
