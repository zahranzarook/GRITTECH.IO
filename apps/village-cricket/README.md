# Village Cricket phone app
The cricket match only, for players in every country (`window.WORLD`: English, no Sri Lankan references), wrapped with Capacitor 9 for Android and iPhone. The Sri Lankan game with the open world is `apps/village-life`.
- `npm ci && ./sync.sh` copies only the files the match needs out of `workers/village-life/public` (`pack.mjs`) and updates both projects (Node 24). Run it after every change to the game. `shell.js` is shared: it lives in `apps/village-life`.
- App id `io.grittech.villagecricket`, coffee product ids `villagecricket_coffee_3`, `_5`, `_10`, `_20`, `_50`. Builds: see `apps/village-life/README.md`.
