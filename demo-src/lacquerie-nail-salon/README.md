# Lacquerie: Nail Salon HTML Theme

A calm, creative one-page theme for nail salons. A photographed hand takes the colour you pick, changes pose as you scroll, and the whole page follows the shade.

## Files
- `index.html`: the full site (hero story, menu, 3D bottle, set builder, gallery, studio, team, memberships, booking, reviews)
- `404.html`
- `assets/css/style.css`: one stylesheet, tokens in `:root`
- `assets/js/`: `core.js` (shades and colour state), `hand.js`, `bottle.js`, `builder.js`, `booking.js`, `main.js`, `icons.js`, `hand-data.js`
- `assets/img/`: 39 optimised images, `assets/icons/`: SVG icons, `tools/make_hand_assets.py`: rebuild the hand from your own photos

## Quick start
Open `index.html`. No build step. Internet is needed for Google Fonts, Three.js and Lenis (CDN). Without them the site still works: the bottle shows a flat fallback and scrolling is native.

## Rebrand
- **Colours and type:** `:root` in `assets/css/style.css` (`--cream`, `--ink`, `--font-display`, radii, spacing). `--polish` is the live colour and is set by the visitor, so leave it.
- **Shades:** the list in `assets/js/core.js` (`L.shades`). Add or remove entries; the dock, builder and booking ticket update automatically.
- **Name and copy:** plain HTML in `index.html`. Search for "Lacquerie".
- **Services, prices, stylists, time slots:** `booking.js` (`SERVICES`, `STYLISTS`, `TIMES`) and the menu and team cards in `index.html`. Closed days are set in `open()`.
- **Reviews:** `REVIEWS` in `main.js`.
- **RTL:** set `dir="rtl"` on `<html>`.

## How the colour-changing hand works
Each pose is a cut-out photo with nude nails plus a hidden shading map (`hand-data.js`, embedded so it works from `file://`). When a shade is picked, the nails are repainted pixel by pixel while keeping the real highlights and shadows. Gloss, Matte and Chrome change how the highlights behave. The page tint, buttons, bottle liquid and nail-set preview all read the same colour.

**Use your own hands:** photograph or generate six poses of the same hand with nails painted flat magenta (#FF00FF), then run `python tools/make_hand_assets.py path/to/images`. Needs `rembg`, `onnxruntime`, `pillow`, `numpy`, `scipy`. Replace the six photos in the same order and the site updates.

## Scroll story
The hero is a tall sticky section (`.story`). Six chapters map to six poses. Change the number of chapters by editing the `.chap` blocks and the pose list in `hand.js`, and adjust `.story { block-size }` (about 100vh per chapter).

## Booking and forms
Front-end only: the widget validates, requires a day and time, and shows a success state. Availability is simulated. Connect a real calendar or send the form to your own endpoint in `main.js` (`initForms`).

## Accessibility and performance
Skip link, keyboard-friendly swatches, dock and lightbox, labelled controls, alt text, `prefers-reduced-motion` support (no smooth scroll, tilt, reveals, cursor or marquees). Images are lazy-loaded WebP with dimensions.

## Credits
- **Photography:** all images are AI-generated for this demo. Say so in your listing or replace them with licensed photos and credit them here.
- **Fonts:** Fraunces and DM Sans, SIL Open Font License (Google Fonts).
- **Three.js** r128 and **Lenis** 1.1.18, MIT license.
- **Icons:** custom line icons made for this theme.
