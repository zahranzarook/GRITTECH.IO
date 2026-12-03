# Velo Drive: premium car rental HTML theme

Static HTML, CSS and vanilla JavaScript. No build step. Open `index.html` in a browser, or upload the folder to any web host.

Libraries load from CDN: GSAP 3.12.5 and ScrollTrigger (cdnjs), Lenis 1.1.18 (jsDelivr), and the Sora and Manrope fonts (Google Fonts). If a library fails to load, the site falls back to normal scrolling and static content.
To work fully offline, download those files into `assets/js/vendor/` and change the `<script>` and `<link>` URLs in each page.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home: hero with drive-in car, booking widget, category switcher, inertia carousel, scroll-driven "How it works", plans, chauffeur, why us, locations map, reviews, FAQ, CTA |
| `fleet.html` | Filters (category, price, transmission, seats, fuel), sort, grid/list toggle, FLIP re-ordering |
| `car.html?id=executive` | Colour and angle viewer (drag to rotate), specs, features, terms, price calculator, sticky reserve panel, similar cars |
| `booking.html` | Four-step booking flow with slide transitions, live summary and a front-end confirmation |
| `contact.html` | Form with validation, branches, hours, FAQ |
| `404.html` | The car drives away. Point your server's 404 handler at it |

## Folder structure

```
/index.html  /fleet.html  /car.html  /booking.html  /contact.html  /404.html
/assets/css/style.css          all styling, tokens in one :root block
/assets/js/fleet-data.js       THE FLEET (edit this to change cars, prices, categories, extras, locations)
/assets/js/icons.js            inline icon set (the same icons exist as files in /assets/icons)
/assets/js/main.js             header, smooth scroll, date picker, car rig + wheel physics, helpers
/assets/js/home.js | fleet.js | car.js | booking.js | contact.js | 404.js
/assets/img/cars/              transparent WebP cars (side, 3/4, front, rear)
/assets/img/wheels/            separate wheel layers used for rotation
/assets/img/editorial/         photography
/assets/icons/                 SVG icons (light and -dark variants), logo-mark.svg, favicon.svg
```

## Rebranding

1. **Colours, fonts, radii, spacing:** edit the `:root` block at the top of `assets/css/style.css`. Light sections use the `.is-light` class, which remaps the same semantic variables.
2. **Name and logo:** the logo is built in `chrome()` in `assets/js/main.js` (one place for header and footer), and as `assets/icons/logo-mark.svg`. Replace the text "Velo" and "Drive" there. Also update the `<title>` and meta tags in each HTML file.
3. **Footer, nav links, contact details:** `chrome()` in `main.js`.
4. **Copy:** plain HTML in each page. Home page reviews and FAQ answers live in `home.js`; contact FAQ in `contact.js`.
5. **Plan prices:** `data-base` attributes on the `.plan` cards in `index.html`, and the number inside the card.
6. **Fonts:** change `--ff-head` and `--ff-body`, and the Google Fonts link in the HTML `<head>`.

## Editing the fleet

Open `assets/js/fleet-data.js`. Each car is one object:

```js
{
  id: 'executive', name: 'Velo Executive', category: 'luxury',   // economy | suv | luxury | sports | electric
  price: 189, seats: 5, bags: 3, doors: 4, transmission: 'Automatic', fuel: 'Petrol',
  ratio: 3.1977,                      // width / height of the side image
  wheels: { src: 'assets/img/wheels/exec', geo: [[x, y, r], [x, y, r]] },
  colours: [{ name: 'Graphite', hex: '#3a3d42', images: { side: '...', 34: '...', front: '...', rear: '...' } }],
  features: [ ... ]
}
```

- Image values are file names without extension inside `assets/img/cars/`. Only `side` is required. Missing angles are hidden in the viewer.
- `wheels.geo` places each spinning wheel as fractions of the side image: `x` and `r` relative to image width, `y` relative to image height. Wheel files are `name-w0.webp` (rear) and `name-w1.webp` (front).
- Add a car: add an object, drop the images in `assets/img/cars/`, and it appears on every page.
- Extras (child seat, GPS and so on) and branch locations are defined at the bottom of the same file.

### Adding your own car images

Use a side view facing right with a transparent background, cropped tightly. For spinning wheels, crop each wheel as a square WebP with a circular alpha mask (about 88% of the tyre diameter works well) and measure `geo` from the image. If a car has no wheel files, delete its `wheels` block and the rig will simply not spin (keep `ratio`).

## RTL / Arabic

Set `<html lang="ar" dir="rtl">`. All layout uses logical CSS properties, and the JavaScript reads the direction: cars flip and drive in from the right, carousels and sliders reverse, and wheels spin the correct way.

## Motion and accessibility

- Smooth scroll uses Lenis. GSAP drives the hero, category switch, carousel parallax, scroll car, plans, FLIP and booking transitions. Animation is limited to transform and opacity.
- `prefers-reduced-motion` turns off Lenis, the marquee and all GSAP animation. Content shows in its final state.
- Keyboard: carousel (arrow keys, Home, End), date picker (arrows, PageUp/PageDown, Esc), accordion, tabs, the car viewer (arrow keys), and a skip link.

## Notes before you sell this theme

- **Car images:** they are AI-generated studio renders. Some body shapes and grille designs may resemble real models. Check them against the "no real trademarks" requirement of your marketplace and retouch or replace as needed.
- The silver Executive has side and 3/4 views only. Front and rear fall back to the 3/4 view for that colour.
- `fleet-data.js` image names, `build_*` templates and the testing harness are not part of the theme.
- The booking and contact forms are front-end only. Connect them to your own backend or a form service.

## Credits

- Car, wheel and editorial images: supplied by the theme author (AI-generated). Background removal and optimisation to WebP done during theme production. Add your own licence statement here before distribution.
- GSAP and ScrollTrigger: GreenSock (see their standard licence). Lenis: Studio Freight / darkroom.engineering (MIT).
- Fonts: Sora and Manrope, SIL Open Font License (Google Fonts).
- Icons: custom set, included in `/assets/icons`.
