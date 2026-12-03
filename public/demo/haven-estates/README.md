# Haven Estates: Real Estate HTML Theme

A premium, static real estate theme. No build step: open `index.html` in a browser, or upload the folder to any web host.

## What is included
- `index.html`, `listings.html`, `property.html`, `contact.html`, `404.html`
- `assets/css/style.css`: one stylesheet, all design tokens in a single `:root` block
- `assets/js/`: small vanilla modules (one per feature) plus GSAP, ScrollTrigger and Lenis loaded from a CDN
- `assets/img/`: 29 optimised WebP images
- `assets/icons/`: 43 SVG icons (the same set is inlined as a sprite by `icons.js`)

## Quick start
1. Unzip and open `index.html`. The pages work from `file://`; for best results use any static server.
2. Internet access is needed for the three CDN libraries and Google Fonts. Without them the site still works, just without smooth scroll and reveal animations.

## Rebranding
**Colours, fonts, radii, spacing:** edit the `:root` block at the top of `assets/css/style.css`.
- `--color-black`, `--color-charcoal`, `--color-offwhite`: the three core neutrals
- `--color-accent`: the single sand accent (used only for key buttons and active states)
- `--font-display`, `--font-body`, `--weight-display`, `--tracking-display`: typography
- `--radius`, `--radius-lg`: corner radii (14px and 20px)

Sections alternate dark and light. Add the class `theme-light` to any `<section>` to make it light; remove it to make it dark.

**Fonts:** the pages load Inter Tight and Inter from Google Fonts. To use Manrope instead, change the `<link>` in each page and set `--font-display`. To self-host, download the fonts, add `@font-face` rules to `style.css` and delete the Google Fonts `<link>` tags.

**Logo:** the mark is the `logo-mark` symbol in `assets/icons/`. Replace that file and the matching entry in `assets/js/icons.js`. The wordmark text is in the nav and footer of each page.

## Changing content
- **Listings, areas, agents, reviews, amenities:** edit `assets/js/data.js`. Cards, filters, the map, the property page and the agent grid all read from it.
- **Images:** replace files in `assets/img/` with the same name, or change the `img` and `gallery` names in `data.js`. Use WebP at roughly the same aspect ratios (cards 3:2, hero 16:9, agents 4:5).
- **Static copy** (headlines, services, process steps, FAQ, blog cards) is plain HTML in each page.
- **Property page:** `property.html?id=8` loads listing 8. The Floor Picker appears for apartments, the day/night slider for listings flagged `compare: true`, and the mortgage calculator for sales and off-plan.
- **Pagination size:** `PER_PAGE` at the top of `assets/js/listings.js`.
- **Floors in the tower:** `data-floors` on the `[data-floorpicker]` element.
- **Currency:** prices use `$`. Change `H.money` and `H.short` in `assets/js/core.js`.

## Signature components
| Component | Files |
|---|---|
| 3D property card (tilt, sheen, parallax, save heart) | `card.js` |
| Floor Picker with unit plans | `floorpicker.js` |
| Mortgage calculator | `mortgage.js` |
| Filters with FLIP animation | `listings.js` |
| Day/night compare slider | `compare.js` |
| Stylised SVG area map | `map.js` |

Saved homes (the heart) are kept in the visitor's browser with `localStorage`.

## Forms
All forms are front-end only: they validate, then show a success state. To send real submissions, add your endpoint in the submit handler in `assets/js/main.js` (`initForms`) or point the form's `action` at a form service.

## RTL / Arabic
Set `dir="rtl"` (and `lang="ar"`) on the `<html>` tag. The layout uses logical CSS properties, so it mirrors automatically. The day/night slider stays left-to-right on purpose. Use an Arabic font such as Noto Sans Arabic or IBM Plex Sans Arabic in `--font-display` and `--font-body`.

## Accessibility and performance
- Semantic landmarks, skip link, visible focus states, labelled controls, alt text.
- Keyboard: floor picker (arrow keys, Enter, Esc), compare slider (arrows, Home, End), lightbox (arrows, Esc), accordion, segmented control.
- `prefers-reduced-motion` turns off smooth scroll, tilt, reveals and the marquee.
- Images are lazy-loaded WebP with width and height attributes. The hero image is preloaded.

## Credits
- **Photography:** all 29 images in `assets/img/` are AI-generated for this demo. If you sell this theme, say so in your listing, or replace them with licensed photography (for example from Unsplash or Pexels) and list the credits here.
- **Fonts:** Inter and Inter Tight, SIL Open Font License 1.1 (Google Fonts).
- **GSAP and ScrollTrigger** 3.12.5, GreenSock "no charge" standard license (gsap.com/standard-license).
- **Lenis** 1.1.18, MIT license (github.com/darkroomengineering/lenis).
- **Icons:** custom line icons made for this theme.
