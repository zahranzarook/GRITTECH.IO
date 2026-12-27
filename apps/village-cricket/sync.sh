#!/bin/sh
# Copy the cricket game into the Village Cricket app: only the files the match needs, with the international look
# (window.WORLD: no Sri Lankan references). Needs Node 24. Run it after every change to the game.
set -e; cd "$(dirname "$0")"; rm -rf www; node pack.mjs "${1:-../../workers/village-life/public}"; cp ../village-life/shell.js www/
cp art/*.webp www/art/        # the five grounds drawn in the international look; the shared pictures show Colombo signs and tuk-tuks
sed -i.bak -e 's#<script type="module" src="played.js"></script>##' -e 's#</body>#<script defer src="shell.js"></script></body>#' -e '/application\/ld+json/d' -e '/^@font-face{font-family:\(Amma\|Gama\|Kiyana\);/d' -e 's#window.CRICKET=1;#window.CRICKET=1;window.WORLD=1;#' www/index.html
rm www/index.html.bak; grep -q shell.js www/index.html; grep -q 'window.WORLD=1;' www/index.html; ! grep -q played.js www/index.html
npx cap sync
