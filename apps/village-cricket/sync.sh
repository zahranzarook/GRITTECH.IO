#!/bin/sh
# Copy the cricket game into the Village Cricket app: only the files the match needs, with the international look
# (window.WORLD: no Sri Lankan references). Needs Node 24. Run it after every change to the game.
set -e; cd "$(dirname "$0")"; rm -rf www; node pack.mjs "${1:-../../workers/village-life/public}"; cp ../village-life/shell.js ../village-life/update.js www/
cp art/*.webp www/art/        # the five grounds drawn in the international look; the shared pictures show Colombo signs and tuk-tuks
(cd www/art; rm -f ground-galle.webp ground-khettarama.webp ground-pallekele.webp ground-dambulla.webp)        # Sri Lankan stadiums are only in Village Life
sed -i.bak -e 's#</body>#<script defer src="shell.js"></script><script defer src="update.js"></script></body>#' -e '/application\/ld+json/d' -e '/^@font-face{font-family:\(Amma\|Gama\|Kiyana\);/d' -e 's#window.CRICKET=1;#window.CRICKET=1;window.WORLD=1;#' www/index.html
rm www/index.html.bak; grep -q shell.js www/index.html; grep -q update.js www/index.html; grep -q 'window.WORLD=1;' www/index.html; grep -q played.js www/index.html; test -f www/played.js
# Google Analytics: the setup files stay outside this public repo. VILLAGE_FIREBASE is the folder that holds them (project files, village-life-app/firebase).
# Without it Android counts nothing with Google (fine for a test, never for a store) and Xcode refuses to build, because its file is missing.
rm -f android/app/google-services.json ios/App/App/GoogleService-Info.plist
if [ -n "$VILLAGE_FIREBASE" ]; then cp "$VILLAGE_FIREBASE/google-services.json" android/app/; cp "$VILLAGE_FIREBASE/village-cricket-GoogleService-Info.plist" ios/App/App/GoogleService-Info.plist
else echo "WARNING: no VILLAGE_FIREBASE, this build counts nothing with Google"; fi
test -f www/ga.js
npx cap sync
