# Village Life phone app
The whole Sri Lankan game (open world, village cricket, playing with a friend) wrapped with Capacitor 9 for Android and iPhone.
- `npm ci && ./sync.sh [game folder]` copies the game in and updates both projects (Node 24). Without a folder it uses `workers/village-life/public`. Run it after every change to the game.
- Android: `cd android && ./gradlew assembleDebug` (JDK 21, Android SDK 37). iPhone: open `ios/App/App.xcodeproj` in Xcode 27.
- Solo play works offline. Friend matches use the rooms at https://villagelife.grittech.io, so that server must be live first.
- `shell.js` = ads, Pro, consent and the back button. iPhone uses our own AdMob ids. **Android still has Google's test ids**: replace them in `shell.js` and `AndroidManifest.xml` before a Play release.
- Pro product id in both stores: `villagelife_pro` (one-time purchase). App id: `io.grittech.villagelife`.
- `shell.js` is shared with the second app, `apps/village-cricket` (cricket only, international).
- `sync.sh` swaps the website's `snd/lorry.mp3` for our own `lorry.mp3` (made by `lorry.py`), because the rights to the website's clip are not known.
