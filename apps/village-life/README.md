# Village Life phone app
The whole Sri Lankan game (open world, village cricket, playing with a friend) wrapped with Capacitor 9 for Android and iPhone.
- `npm ci && ./sync.sh [game folder]` copies the game in and updates both projects (Node 24). Without a folder it uses `workers/village-life/public`. Run it after every change to the game.
- Android: `cd android && ./gradlew assembleDebug` (JDK 21, Android SDK 37). iPhone: open `ios/App/App.xcodeproj` in Xcode 27.
- Solo play works offline. Friend matches use the rooms at https://villagelife.grittech.io, so that server must be live first.
- `shell.js` = ads, Pro, consent and the back button. **All AdMob ids are Google's test ids**: replace them in `shell.js`, `AndroidManifest.xml` and `Info.plist` before a store release.
- Pro product id in both stores: `villagelife_pro` (one-time purchase). App id: `io.grittech.villagelife`.
- `shell.js` is shared with the second app, `apps/village-cricket` (cricket only, international).
- Before release: check the rights to `snd/lorry.mp3`.
