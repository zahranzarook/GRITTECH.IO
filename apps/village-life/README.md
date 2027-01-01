# Village Life phone app
The whole Sri Lankan game (open world, village cricket, playing with a friend) wrapped with Capacitor 9 for Android and iPhone.
- `npm ci && ./sync.sh [game folder]` copies the game in and updates both projects (Node 24). Without a folder it uses `workers/village-life/public`. Run it after every change to the game.
- Android: `cd android && ./gradlew assembleDebug` (JDK 21, Android SDK 37). iPhone: open `ios/App/App.xcodeproj` in Xcode 27.
- Solo play works offline. Friend matches use the rooms at https://villagelife.grittech.io, so that server must be live first.
- `shell.js` = splash picture, links into the app (`villagelife://score?c=`, `villagelife://team?room=`) and the back button. There are no ads in the apps since 1.1.
- Google Play bundle: `VILLAGE_KEY=/path/to/key.properties ./gradlew bundleRelease`. The upload key is kept outside this public repo; without `VILLAGE_KEY` the bundle is unsigned.
- "Buy me a coffee" (`about.js`) is a purchase of the store that can be made again and again and unlocks nothing: `villagelife_coffee_3`, `_5`, `_10`, `_20`, `_50`. It stays hidden until the store offers them. App id: `io.grittech.villagelife`.
- 3 a side team matches (`crew.js`, server `src/team.js`) are only in the apps. In a computer's browser: `window.TEAMS = 1` before the page loads.
- `shell.js` is shared with the second app, `apps/village-cricket` (cricket only, international).
- `sync.sh` swaps the website's `snd/lorry.mp3` for our own `lorry.mp3` (made by `lorry.py`), because the rights to the website's clip are not known.
- Google Analytics (`ga.js` in the game, plugin `@capacitor-firebase/analytics`): run `sync.sh` with `VILLAGE_FIREBASE=/folder/with/the/setup/files`, which are kept outside this public repo. Every store build needs them. It is off until the game switches it on, asks first in Europe, and uses no advertising id: check that the finished Android app has no `AD_ID` permission.
