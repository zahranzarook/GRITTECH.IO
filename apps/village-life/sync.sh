#!/bin/sh
# Copy the game (workers/village-life/public, or the folder given) into the app, add the app-only script, and update both native projects.
# Needs Node 24. The game is the same files as the website, so every feature of the game is in the app.
set -e; cd "$(dirname "$0")"; rm -rf www; cp -r "${1:-../../workers/village-life/public}" www
rm -f www/dev.html www/cdev.html www/view.html www/wrap.html www/played.js www/art/share.jpg www/art/share-cricket.jpg www/_headers www/robots.txt www/sitemap.xml; cp shell.js www/
cp lorry.mp3 www/snd/lorry.mp3        # our own lorry sound (lorry.py); the website's clip is not cleared for the stores
for p in index cricket; do
  sed -i.bak -e 's#<script type="module" src="played.js"></script>##' -e 's#</body>#<script defer src="shell.js"></script></body>#' -e '/application\/ld+json/d' www/$p.html
  rm -f www/$p.html.bak; grep -q shell.js www/$p.html; ! grep -q played.js www/$p.html
done
# test builds only: VILLAGE_ADTEST=1 uses Google's own test ads and walks through every kind by itself (try-ads.js)
if [ "$VILLAGE_ADTEST" = 1 ]; then { cat ../village-life/try-ads.js; cat ../village-life/shell.js; } > www/shell.js; fi
# the ads plugin closes the whole Android app when asked about an ad that was not made yet; let it answer "Ad not found" instead, as its own code means to
K=node_modules/@capgo/capacitor-admob/android/src/main/kotlin/admob/plus/core/Helper.kt; sed -i.bak 's/fun getAd(id: Int?): Ad {/fun getAd(id: Int?): Ad? {/' "$K"; rm -f "$K.bak"; grep -q 'fun getAd(id: Int?): Ad? {' "$K"
npx cap sync
