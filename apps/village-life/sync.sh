#!/bin/sh
# Copy the game (workers/village-life/public, or the folder given) into the app, add the app-only script, and update both native projects.
# Needs Node 24. The game is the same files as the website, so every feature of the game is in the app.
set -e; cd "$(dirname "$0")"; rm -rf www; cp -r "${1:-../../workers/village-life/public}" www
rm -f www/dev.html www/cdev.html www/view.html www/wrap.html www/art/share.jpg www/art/share-cricket.jpg www/_headers www/robots.txt www/sitemap.xml www/team.html; cp shell.js update.js www/
cp lorry.mp3 www/snd/lorry.mp3        # our own lorry sound (lorry.py); the website's clip is not cleared for the stores
for p in index cricket; do
  sed -i.bak -e 's#</body>#<script defer src="shell.js"></script><script defer src="update.js"></script></body>#' -e '/application\/ld+json/d' www/$p.html
  rm -f www/$p.html.bak; grep -q shell.js www/$p.html; grep -q update.js www/$p.html; grep -q played.js www/$p.html
done
# the radio of the open world is on in the apps (radio.js asks for this)
sed -i.bak 's#<head>#<head><script>window.RADIO=true</script>#' www/index.html; rm -f www/index.html.bak; grep -q 'window.RADIO=true' www/index.html; test -f www/radio.js
npx cap sync
