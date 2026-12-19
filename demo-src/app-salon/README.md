# Glow Room: salon booking app theme

A tap-through salon and beauty booking marketplace in plain HTML, CSS and JavaScript. Open `index.html` through any web server.

## Edit
- `app.js`: `SALONS` holds the salons, `SVC` their services and prices, `STY` the stylists, `INS` the inspiration board, `CITIES` the six cities and currencies. Colours sit in the CSS variables at the end of the `<style>` block in `index.html` (Blush light theme and Evening dark theme).
- The panel on the left of the demo (jump to a screen, theme, city, restart) is only for showing the app. Remove `<aside id="pitch">` and `#strip` from `index.html` when you ship.
- `img/`: salon, stylist, category, inspiration and onboarding photos, listed in `img/manifest.json`. Images not in the manifest fall back to built-in artwork.

## Make it a real app
Sample data is kept in the browser (localStorage). Connect your own backend for accounts, salon calendars, deposits and chat, then wrap it with Capacitor for iOS and Android. Want us to build it, with a salon dashboard? hello@grittech.io
