# Village Life for Windows

The same game files as the website and the phone apps, in an Electron window. No ads. "Buy me a coffee" opens our Ziina page in the browser;
it gives nothing in return, because the Microsoft Store only lets games sell through its own purchase system.

- `npm ci && npm run pack` makes `out/Village Life-win32-x64/` (works on Mac and Linux too). Zip that folder to hand out a test.
- `npm start` opens the game from this folder.
- Every page is served from `https://localhost`, the same address as the Android app, so the game server needs no change. Do not change it: saved games are tied to it.
- `node check.mjs` (Windows) starts the packed game by itself; `.github/workflows/village-windows.yml` does this on every push.
- F11 or Alt+Enter: full screen.
- `npm run msix` makes `out/VillageLife.msix` for the Microsoft Store (unsigned, Microsoft signs it). `store.json` holds the identity from Partner Center, Product identity. Raise `version` in package.json for every upload.
- The $2.99 unlock (all jerseys and bats, add-on `villagelife_all_kit`, durable) goes through the Microsoft Store: `preload.js` → `main.js` → `store/VillageStore.exe`. After a change in `store/Program.cs`: `dotnet build -c Release -o /tmp/store-out store` (any system), then copy the new `VillageStore.exe` into `store/`.
