// GRIT UI library, batch 4: the Destination Button pack.
// One hover button per world destination: a local greeting on a pale pill; on hover the greeting lifts away,
// the sky turns to that place's dusk, the sun or moon rises and the skyline climbs into view under the place name.
// Original GRIT design. Every element is self-contained (it carries the shared base CSS) so it can ship on its own.

const W = 214, H = 52; // inner scene size; silhouettes are drawn on this grid, ground at y = 52

// Towers as [x, top, width]; draws each as a rectangle down to the ground.
const towers = list => list.map(([x, y, w]) => `M${x} ${H}V${y}h${w}V${H}z`).join('');

const BASE = `.gd-dest{position:relative;display:inline-block;width:220px;height:58px;padding:0;border:0;border-radius:999px;cursor:pointer;
background:linear-gradient(90deg,var(--a),var(--b));box-shadow:0 14px 28px -14px var(--a),inset 0 1px 0 rgba(255,255,255,.35);
isolation:isolate;-webkit-box-reflect:below 3px linear-gradient(transparent 58%,rgba(0,0,0,.22));
font:800 15px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;transition:box-shadow .35s,filter .2s,transform .2s;-webkit-tap-highlight-color:transparent}
.gd-dest:hover{box-shadow:0 18px 36px -12px var(--a),inset 0 1px 0 rgba(255,255,255,.35);filter:saturate(1.12)}
.gd-dest:active{transform:scale(.97);filter:saturate(1.35)}
.gd-dest:focus-visible{outline:3px solid var(--b);outline-offset:4px}
.gd-dest__scene{position:absolute;inset:3px;border-radius:999px;overflow:hidden;background:var(--pale)}
.gd-dest__sky{position:absolute;inset:0;background:linear-gradient(var(--sky1),var(--sky2));opacity:0;transition:opacity .5s}
.gd-dest__sun{position:absolute;left:var(--sx,74%);top:115%;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:var(--sun);box-shadow:0 0 14px 4px var(--sun);transition:top .6s cubic-bezier(.3,1.25,.5,1)}
.gd-dest__land{position:absolute;left:0;bottom:0;width:100%;height:100%;transform:translateY(var(--rest,56%));transition:transform .55s cubic-bezier(.3,1.15,.5,1);animation:gd-breathe 3.2s ease-in-out infinite}
.gd-dest__land .far{fill:var(--land);opacity:.38}.gd-dest__land .near{fill:var(--land)}.gd-dest__land .hi{fill:var(--detail,#fff)}
.gd-dest__land .line{fill:none;stroke:var(--land);stroke-width:1.6;stroke-linecap:round}
.gd-dest__hi,.gd-dest__name{position:absolute;inset:0;display:grid;place-items:center;letter-spacing:.24em;padding-left:.24em;pointer-events:none;transition:transform .45s cubic-bezier(.3,1.2,.5,1),opacity .35s}
.gd-dest__hi{color:transparent;background:linear-gradient(90deg,var(--a),var(--b));-webkit-background-clip:text;background-clip:text;transform:translateY(-14%)}
.gd-dest__name{color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.45),0 0 12px rgba(0,0,0,.25);transform:translateY(110%);opacity:0;font-weight:900}
.gd-dest:hover .gd-dest__sky,.gd-dest:focus-visible .gd-dest__sky{opacity:1}
.gd-dest:hover .gd-dest__sun,.gd-dest:focus-visible .gd-dest__sun{top:14%}
.gd-dest:hover .gd-dest__land,.gd-dest:focus-visible .gd-dest__land{transform:translateY(6%);animation:none}
.gd-dest:hover .gd-dest__hi,.gd-dest:focus-visible .gd-dest__hi{transform:translateY(-120%);opacity:0}
.gd-dest:hover .gd-dest__name,.gd-dest:focus-visible .gd-dest__name{transform:translateY(-22%);opacity:1}
@keyframes gd-breathe{50%{transform:translateY(calc(var(--rest,56%) - 4%))}}
@media (prefers-reduced-motion:reduce){.gd-dest *{transition-duration:.01s!important;animation:none!important}}`;

function dest({ id, place, hello, free = false, desc, vars, far = '', near = '', extra = '', stage = '#f4f2ee' }) {
  const cls = 'gd-dest--' + id;
  const v = Object.entries(vars).map(([k, val]) => `--${k}:${val}`).join(';');
  return {
    id: 'destination-' + id, ...(free ? { free: true } : {}), name: `${place} Destination Button`, industry: 'Destinations',
    tags: ['Button', 'Hover', 'Travel', 'Destination pack'], stage,
    desc: desc || `Hover and “${hello}” lifts away as the sky turns to ${place} at dusk and its skyline rises under the name.`,
    html: `<button class="gd-dest ${cls}" type="button" aria-label="Explore ${place}"><span class="gd-dest__scene" aria-hidden="true"><span class="gd-dest__sky"></span><span class="gd-dest__sun"></span><svg class="gd-dest__land" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax meet"><path class="far" d="${far}"/><path class="near" d="${near}"/>${extra}</svg><span class="gd-dest__hi">${hello}</span><span class="gd-dest__name">${place.toUpperCase()}</span></span></button>`,
    css: `${BASE}\n.${cls}{${v}}`,
    js: '',
  };
}

export const ELEMENTS4 = [
  dest({
    id: 'sahara', place: 'Sahara', hello: 'WELCOME', free: true,
    desc: 'Hover and “WELCOME” lifts away as the desert sky turns to sunset, the sun rises and the dunes roll up under the name.',
    vars: { a: '#e8472f', b: '#f58a1f', pale: '#fde6d8', sky1: '#ffc26b', sky2: '#f06a3a', land: '#8a2f12', sun: '#fff1c2', sx: '12%', rest: '40%' },
    far: 'M0 40Q34 22 78 34T150 28T214 32V52H0z',
    near: 'M0 46Q46 30 104 42T214 38V52H0z',
  }),
  dest({
    id: 'dubai', place: 'Dubai', hello: 'MARHABA',
    vars: { a: '#c9971c', b: '#6d3fd6', pale: '#f7efe1', sky1: '#f8b84e', sky2: '#6d3fd6', land: '#1d1747', sun: '#ffe7a3', sx: '22%' },
    far: towers([[4, 36, 10], [16, 30, 8], [26, 38, 12], [40, 28, 7], [60, 34, 10], [74, 26, 8], [118, 32, 9], [130, 24, 7], [170, 30, 9], [182, 36, 12], [198, 28, 8]]),
    near: towers([[0, 42, 14], [16, 36, 9], [30, 40, 11], [44, 32, 8], [86, 38, 10], [98, 30, 8], [160, 38, 10], [192, 40, 22]])
      // the spire
      + 'M140 52V28h2v-8h2v-9h1.5v-7h1V0h.8v4h1v7H150v9h2v8h2v24z'
      // the sail hotel
      + 'M60 52V22q12 10 14 30z M60 22l-1.5-4 1.5.6z',
  }),
  dest({
    id: 'paris', place: 'Paris', hello: 'BONJOUR',
    vars: { a: '#ef5fa7', b: '#8b5cf6', pale: '#fbe8f3', sky1: '#ffc6e2', sky2: '#9b7bf0', land: '#3a1b52', sun: '#fff4f8', sx: '78%' },
    far: towers([[0, 40, 16], [18, 36, 12], [32, 42, 14], [48, 38, 10], [140, 38, 12], [154, 42, 16], [172, 36, 12], [186, 40, 28]]),
    near: 'M87 52 99 31h2.2l3.2-15h1.5L107 1l1.1 15h1.5l3.2 15h2.2L127 52h-8q-11-12-22 0z'
      + towers([[0, 46, 30], [32, 44, 22], [146, 44, 24], [172, 46, 42]]),
    extra: '<path class="hi" d="M100.6 31h12.8v1.4h-12.8zM104 16h6v1.2h-6z" opacity=".55"/>',
  }),
  dest({
    id: 'tokyo', place: 'Tokyo', hello: 'YŌKOSO',
    vars: { a: '#e11d48', b: '#283f9e', pale: '#fde8ed', sky1: '#ffd1da', sky2: '#5b5fd6', land: '#13152b', sun: '#ef3b3b', sx: '12%' },
    far: 'M44 52 84 18q6-5 12 0l40 34z',
    near: towers([[0, 40, 10], [12, 34, 8], [22, 42, 12], [36, 38, 8], [150, 36, 9], [196, 38, 18]])
      // pagoda: stacked roofs
      + 'M164 52V44h2l-5-3h22l-5 3h2v8zM166 41v-5h1.5l-4.5-3h18l-4.5 3h1.5v5zM168 33v-5h1l-4-3h14l-4 3h1v5zM170 25v-4l-3-2.5h10l-3 2.5v4zM171.5 18.5h1v-6h1v6h1z',
    extra: '<path class="hi" d="M78.6 23 84 18q6-5 12 0l5.4 5-5-1.6-4.4 3-4-3-4.4 3z"/>',
  }),
  dest({
    id: 'new-york', place: 'New York', hello: 'HELLO',
    vars: { a: '#2563eb', b: '#f59e0b', pale: '#e6eefc', sky1: '#1f3a8a', sky2: '#f7a73b', land: '#0b1222', sun: '#ffe3a3', sx: '12%' },
    far: towers([[0, 30, 10], [12, 24, 9], [24, 34, 12], [40, 20, 8], [58, 28, 10], [130, 22, 9], [142, 32, 12], [160, 18, 8], [176, 28, 10], [190, 24, 9], [202, 34, 12]]),
    near: towers([[0, 38, 12], [14, 32, 9], [26, 40, 14], [44, 30, 10], [70, 36, 12], [84, 26, 9], [122, 34, 10], [136, 28, 12], [152, 40, 14], [170, 30, 9], [184, 36, 12], [200, 32, 14]])
      // stepped art-deco tower with a mast
      + 'M96 52V22h3v-5h3v-5h1.5V6h1V0h.6v6h1v6H107v5h3v5h3v30z',
  }),
  dest({
    id: 'london', place: 'London', hello: 'CHEERS',
    vars: { a: '#4a5a70', b: '#d92b2b', pale: '#eceff3', sky1: '#6b7a91', sky2: '#f2a8a0', land: '#171c26', sun: '#f4f6fa', sx: '86%' },
    far: towers([[0, 40, 18], [20, 36, 12], [34, 42, 16], [84, 38, 14], [100, 42, 16], [190, 40, 24]]),
    near: 'M58 52V14h-1.5l6.5-12 6.5 12H68v38z' + towers([[0, 46, 52], [72, 44, 40], [120, 48, 20], [186, 46, 28]])
      + 'M150 52l8-14h2l-8 14zM170 52l-8-14h-2l8 14z',
    extra: '<circle class="hi" cx="63" cy="20" r="3" opacity=".8"/><circle class="line" cx="160" cy="26" r="14"/><path class="line" d="M160 12v28M146 26h28M150 16l20 20M170 16l-20 20" stroke-width=".8"/>',
  }),
  dest({
    id: 'cairo', place: 'Cairo', hello: 'AHLAN',
    vars: { a: '#0f8f86', b: '#e0a30b', pale: '#fbf3dc', sky1: '#ffe08a', sky2: '#f08a2c', land: '#6b3410', sun: '#fff6cf', sx: '86%', rest: '48%' },
    far: 'M0 44Q50 34 110 42T214 40V52H0z',
    near: 'M18 52 60 14l42 38zM92 52l30-26 30 26zM146 52l22-18 22 18z',
    extra: '<path class="hi" d="M60 14l42 38H60zM122 26l30 26h-30zM168 34l22 18h-22z" opacity=".22"/>',
  }),
  dest({
    id: 'maldives', place: 'Maldives', hello: 'WELCOME',
    vars: { a: '#0ab3cf', b: '#12b886', pale: '#dcf8f4', sky1: '#bdf3fb', sky2: '#26c6da', land: '#0c4a58', sun: '#fffbd6', sx: '12%', rest: '42%' },
    far: 'M0 44q10-3 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 14 0V52H0z',
    near: 'M30 40h26l-13-9zM64 40h26l-13-9zM98 40h26l-13-9z'
      + 'M33 40h20v4H33zM67 40h20v4H67zM101 40h20v4h-20z'
      // palm
      + 'M172 52q-2-14 4-28h1.6q-5 14-3.6 28z'
      + 'M176.5 24q-10-6-20 2 9-2 19 0zM176.5 24q8-10 20-6-10 0-19 7zM176.5 24q2-10 12-14-6 6-10.5 15zM176.5 24q-8-8-18-6 8 2 17 7z',
    extra: '<path class="line" d="M35 44v8M51 44v8M69 44v8M85 44v8M103 44v8M119 44v8M30 44h94" stroke-width="1.2"/>',
  }),
  dest({
    id: 'swiss-alps', place: 'Swiss Alps', hello: 'GRÜEZI',
    vars: { a: '#3aa8e8', b: '#5b5fe0', pale: '#e8f4fd', sky1: '#c2e7fb', sky2: '#5f8fe8', land: '#1c3557', sun: '#ffffff', sx: '88%' },
    far: 'M0 52 28 26l18 14 30-30 34 30 22-16 34 28 24-18 24 18V52z',
    near: 'M0 52 40 20l26 22 36-34 40 36 24-14 48 22z',
    extra: '<path class="hi" d="M93.6 16 102 8l8.6 8-5-1.6-3.6 3-3.4-3zM34 25l6-5 6 5-3.4-1-2.6 2-2.6-2z"/>',
  }),
  dest({
    id: 'santorini', place: 'Santorini', hello: 'YASSOU',
    vars: { a: '#1d5fe0', b: '#3fb6f0', pale: '#e9f2ff', sky1: '#ffe3a1', sky2: '#5fa0f2', land: '#6e2b16', sun: '#fff5e8', detail: '#ffffff', sx: '88%', rest: '32%' },
    far: 'M0 46q30-6 60 0t60 0 60 0 34 0V52H0z',
    near: 'M0 52V30q30-6 60 2t70 4q40 2 84 10v6z',
    extra: '<path class="hi" d="M14 30h10v8H14zM28 28h12v10H28zM46 30h9v7h-9zM60 32h12v8H60zM78 33h10v7H78zM94 34h12v8H94z"/>'
      + '<path d="M28 28a6 6 0 0 1 12 0zM60 32a6 6 0 0 1 12 0zM94 34a6 6 0 0 1 12 0z" fill="#1d4ed8"/>',
  }),
  dest({
    id: 'sydney', place: 'Sydney', hello: "G'DAY",
    vars: { a: '#0b9fe0', b: '#f2752b', pale: '#e3f4fc', sky1: '#ffc58a', sky2: '#1aa3e8', land: '#082a40', sun: '#fff6e8', sx: '12%', rest: '44%' },
    far: towers([[150, 30, 9], [162, 24, 8], [172, 34, 10], [186, 26, 9], [198, 32, 16]]),
    near: 'M0 52V40h14v12zM118 52V40h14v12zM0 40h132v2.4H0z' + towers([[150, 40, 64]]),
    extra: '<path class="line" d="M14 40Q66 6 118 40M24 40V31M38 40V22M52 40V17M66 40V15M80 40V17M94 40V22M108 40V31" stroke-width="1.3"/>',
  }),
  dest({
    id: 'istanbul', place: 'Istanbul', hello: 'MERHABA',
    vars: { a: '#b8232b', b: '#0e7490', pale: '#fdecea', sky1: '#ffb3b8', sky2: '#16607a', land: '#1b1715', sun: '#ffe6a6', sx: '10%' },
    far: towers([[0, 40, 20], [24, 36, 14], [172, 38, 16], [192, 42, 22]]),
    near: 'M62 52V36h90v16z'
      + 'M80 36a27 22 0 0 1 54 0zM66 38a13 10 0 0 1 26 0zM122 38a13 10 0 0 1 26 0z'
      + 'M106.4 14h1.2v-4h-1.2z'
      // minarets
      + 'M54 52V12l2-6 2 6v40zM156 52V12l2-6 2 6v40zM40 52V20l1.6-5 1.6 5v32zM171 52V20l1.6-5 1.6 5v32z',
  }),
];
