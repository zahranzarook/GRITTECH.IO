# Rishta: matrimony app theme

A tap-through matrimony and marriage proposal app in plain HTML, CSS and JavaScript. Open `index.html` through any web server (the watercolour textures use CSS masks, which browsers block on `file://`).

## Edit
- `app.js`: `RAW` holds the 20 sample profiles, `ED` the four editions (name, colours), `PRICES` the premium plans per currency.
- The panel on the left of the demo (edition, name, colour, free limit, currency) shows what each setting changes. Remove `<aside id="pitch">` from `index.html` when you ship.
- `img/`: portraits (`f1-f10`, `m1-m10`), blurred copies in `img/b/`, scenes, logo and the watercolour textures in `img/ui/`. Missing images fall back to built-in illustrations.

## Make it a real app
Sample data is kept in the browser (localStorage). Connect your own backend for accounts, phone codes, payments and moderation, then wrap it with Capacitor for iOS and Android. Want us to build it, with an admin dashboard? hello@grittech.io
