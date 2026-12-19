// Builds the paid downloads for the GRIT Market: one clean, working .zip per product.
//   node tools/build-packages.mjs            -> downloads/packages/<product-id>.zip  (+ the unzipped folder next to it)
// Run `node tools/build-ui-bundle.mjs` (and optionally `python3 tools/figma_export.py`) first for the UI Bundle
// and the Figma files. The zips are uploaded to the private R2 bucket by .github/workflows/product-files.yml.
//
// What buyers get (no GRIT demo bar, no obfuscation, readable code):
//   ember-restaurant, atlas-travel, bite-food-app  <- demo/<name>/ (ES modules, libraries bundled into vendor/)
//   haven-estates, velo-drive, lacquerie-nail-salon, grit-fit-app, rishta-matrimony-app, glow-room-salon-app <- demo-src/<name>/ (already clean themes)
//   grit-ui-bundle                                 <- downloads/grit-ui-bundle/
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execSync } from 'node:child_process';
import { build } from 'esbuild';
import { PRODUCTS } from '../src/data.js';

const OUT = 'downloads/packages';
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const pkgJson = n => JSON.parse(readFileSync(`node_modules/${n}/package.json`, 'utf8')).version;
const walk = d => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
const edit = (file, fn) => writeFileSync(file, fn(readFileSync(file, 'utf8')));
const product = id => PRODUCTS.find(p => p.id === id);
const LICENCE = p => `GRIT Market licence · ${p.title} v${p.version || '1.0'}

You may use this product in unlimited personal and commercial projects, for yourself or for clients,
and change it however you like. You may not resell or share the files themselves (as they are, or as a
template, theme or kit), or claim them as your own product.

Demo photos are for previewing the layout. Replace them with your own before publishing.
Full terms: https://grittech.io/licence/
Questions and updates: hello@grittech.io · My Purchases at https://grittech.io/account/
`;

// ---- libraries, bundled once into small ES modules that ship inside each theme --------------------
const vendor = {};
async function lib(name, contents) {
  if (vendor[name]) return vendor[name];
  const r = await build({ stdin: { contents, resolveDir: process.cwd(), loader: 'js' }, bundle: true, format: 'esm', minify: true, legalComments: 'inline', write: false, target: 'es2020' });
  return (vendor[name] = r.outputFiles[0].text);
}
const MOTION_LIBS = () => lib('motion-libs', "export { gsap } from 'gsap'; export { ScrollTrigger } from 'gsap/ScrollTrigger'; export { default as Lenis } from 'lenis';");
const THREE = () => lib('three', "export * from 'three';");
const TOPO = () => lib('topojson', "export { feature } from 'topojson-client';");

async function addMotion(dir) {
  mkdirSync(`${dir}/lib`, { recursive: true }); mkdirSync(`${dir}/vendor`, { recursive: true });
  writeFileSync(`${dir}/vendor/motion-libs.js`, `// GSAP ${pkgJson('gsap')} + ScrollTrigger + Lenis ${pkgJson('lenis')}, bundled for this theme.\n` + await MOTION_LIBS());
  cpSync('node_modules/lenis/dist/lenis.css', `${dir}/vendor/lenis.css`);
  writeFileSync(`${dir}/lib/motion.js`, readFileSync('src/demo/motion.js', 'utf8')
    .replace(/import Lenis from 'lenis';\nimport 'lenis\/dist\/lenis.css';\nimport \{ gsap \} from 'gsap';\nimport \{ ScrollTrigger \} from 'gsap\/ScrollTrigger';/, "import { gsap, ScrollTrigger, Lenis } from '../vendor/motion-libs.js';")
    .replace('Shared smooth-motion layer for GRIT demos', 'Smooth scrolling and reveal animations'));
  cpSync('src/demo/i18n.js', `${dir}/lib/i18n.js`);
  edit(`${dir}/index.html`, s => s.replace('<link rel="stylesheet" href="./style.css">', '<link rel="stylesheet" href="./vendor/lenis.css">\n  <link rel="stylesheet" href="./style.css">'));
}
// Shared clean-up for the module themes: drop the demo bar, point paths at the package.
function clean(dir, name) {
  for (const f of walk(dir).filter(f => /\.(html|js|css)$/.test(f) && !f.includes('/vendor/'))) edit(f, s => s
    .replace(/^import \{ demobar \} from '[^']+';\n/m, '')
    .replace(/^demobar\(\{[^\n]*\}\);\n/m, '')
    .replace(/'\.\.\/\.\.\/src\/demo\/motion\.js'/g, "'./lib/motion.js'")
    .replace(/'\.\.\/\.\.\/src\/demo\/i18n\.js'/g, "'./lib/i18n.js'")
    .replace(/\/demo\/restaurant\/img\//g, name === 'restaurant' ? 'img/' : 'img/ember/')
    .replace(new RegExp(`/demo/${name}/img/`, 'g'), 'img/'));
}
function check(dir) {
  const bad = [];
  for (const f of walk(dir).filter(f => /\.(html|js|css)$/.test(f) && !f.includes('/vendor/'))) {
    const s = readFileSync(f, 'utf8');
    for (const m of s.matchAll(/(?:src|href)=["'](\/[^"'/][^"']*)["']|["'](\/(?:demo|media|store|services)\/[^"']*)["']|demobar|\.\.\/\.\.\/src\//g)) bad.push(`${f}: ${m[0]}`);
  }
  if (bad.length) throw new Error('Site-only paths left in the package:\n' + bad.join('\n'));
}
function readme(dir, text) { writeFileSync(`${dir}/README.md`, text.trim() + '\n'); }
const SERVE = `## Quick start
1. Unzip.
2. The theme uses modern JavaScript modules, so open it through a web server rather than by double-clicking:
   - **VS Code:** install "Live Server", right-click \`index.html\` → Open with Live Server.
   - **Terminal:** in this folder run \`npx serve\` (or \`python3 -m http.server\`) and open the address it prints.
3. To go live, upload the whole folder to any web host (Netlify, Vercel, Cloudflare Pages, cPanel, Hostinger…). No build step.

Everything the theme needs is in the folder: GSAP, ScrollTrigger and Lenis are in \`vendor/\`. Only Google Fonts load from the internet.`;
const FIGMA = `## Figma
\`figma/\` holds the designs as SVG (drag into Figma: text, shapes and colours arrive as editable layers) and @2x PNG references.`;

async function moduleTheme(id, name, extra) {
  const p = product(id), dir = `${OUT}/${id}`;
  cpSync(`demo/${name}`, dir, { recursive: true });
  cpSync(`public/demo/${name}/img`, `${dir}/img`, { recursive: true });
  await addMotion(dir);
  if (extra) await extra(dir);
  clean(dir, name);
  const figma = `downloads/themes/${id}/figma`;
  if (existsSync(figma)) cpSync(figma, `${dir}/figma`, { recursive: true });
  return { p, dir, figma: existsSync(figma) };
}

// ---- Ember & Salt --------------------------------------------------------------------------------
{
  const { p, dir, figma } = await moduleTheme('ember-restaurant', 'restaurant');
  readme(dir, `# ${p.title} v${p.version}

A restaurant, café and cloud-kitchen website: interactive menu with categories, search and diet filters, dish details with add-ons,
a live basket with delivery or pick-up and an order tracker, table booking, and an English / Arabic switch.

${SERVE}

## Change the menu
Everything on the menu lives in \`menu.js\`: categories (\`CATS\`), diet tags (\`DIET\`) and dishes (\`MENU\`: name, price, description,
image, tags, add-ons). Arabic names are in the same file (\`AR\`, \`CATS_AR\`, \`DIET_AR\`). Dish photos are in \`img/\`, named by dish id.

## Text, colours and fonts
- Page text: \`index.html\`. Arabic text: \`ar.js\`.
- Colours, fonts and spacing: the \`:root\` block at the top of \`style.css\`.
- Logo and restaurant name: the header and footer of \`index.html\`.

## Orders and bookings
The basket, checkout and booking work in the browser and show a confirmation. To receive them, connect the forms in \`main.js\`
to WhatsApp (\`https://wa.me/<number>?text=...\`), your email service or your POS. In \`main.js\`, search \`#checkout\` (orders) and \`#bookForm\` (bookings).

## Files
- \`index.html\` the page · \`style.css\` all styles · \`main.js\` behaviour · \`menu.js\` menu data · \`ar.js\` Arabic text
- \`lib/\` smooth scrolling, reveal animations and the language switch · \`vendor/\` bundled libraries · \`img/\` photos
${figma ? '\n' + FIGMA : ''}

Respects "reduce motion" settings. Need it customised, or connected to online payments? hello@grittech.io
`);
  writeFileSync(`${dir}/LICENCE.txt`, LICENCE(p));
}

// ---- Atlas ---------------------------------------------------------------------------------------
{
  const { p, dir, figma } = await moduleTheme('atlas-travel', 'travel', async d => {
    writeFileSync(`${d}/vendor/three.js`, `// three.js ${pkgJson('three')} (MIT), bundled for this theme.\n` + await THREE());
    writeFileSync(`${d}/vendor/topojson.js`, `// topojson-client ${pkgJson('topojson-client')} (ISC), bundled for this theme.\n` + await TOPO());
    mkdirSync(`${d}/data`, { recursive: true });
    cpSync('node_modules/world-atlas/land-110m.json', `${d}/data/land-110m.json`);
    edit(`${d}/globe.js`, s => s
      .replace("import * as THREE from 'three';", "import * as THREE from './vendor/three.js';")
      .replace("import { feature } from 'topojson-client';", "import { feature } from './vendor/topojson.js';")
      .replace("import landTopo from 'world-atlas/land-110m.json';", "const landTopo = await (await fetch(new URL('./data/land-110m.json', import.meta.url))).json();"));
  });
  readme(dir, `# ${p.title} v${p.version}

A travel and visa agency website with a 3D globe you can spin (three.js), flight routes from your city, a visa checker by
passport and destination, destination cards, a document checklist, enquiry forms and an English / Arabic switch.

${SERVE}

## Change destinations and visas
\`data.js\` holds everything: destinations (\`DEST\`: city, country, image, price, coordinates), passports (\`NATIONS\`),
visa-free pairs (\`FREE\`), visa types (\`TYPES\`) and document checklists (\`CHECK\`). Arabic versions are in \`ar.js\`.
The globe reads its routes from the same data. Photos are in \`img/\`.

## Your home city on the globe
Set \`HOME\` at the top of \`data.js\` to your city and its coordinates ([longitude, latitude]): flight paths start there.

## Text, colours and fonts
Page text in \`index.html\`, colours and fonts in the \`:root\` block of \`style.css\`.

## Enquiries
The forms validate and show a thank-you message. Connect them to your email, CRM or WhatsApp in \`main.js\` (search \`#lead\`).

## Files
\`index.html\` · \`style.css\` · \`main.js\` · \`globe.js\` (the 3D globe) · \`data.js\` · \`ar.js\` · \`data/land-110m.json\` (world map)
· \`lib/\` motion and language switch · \`vendor/\` three.js, topojson, GSAP and Lenis · \`img/\`
${figma ? '\n' + FIGMA : ''}

Respects "reduce motion" settings. Need it customised? hello@grittech.io
`);
  writeFileSync(`${dir}/LICENCE.txt`, LICENCE(p));
}

// ---- bite. ---------------------------------------------------------------------------------------
{
  const p = product('bite-food-app'), dir = `${OUT}/bite-food-app`;
  cpSync('demo/app-food', dir, { recursive: true });
  cpSync('public/demo/app-food/img', `${dir}/img`, { recursive: true });
  cpSync('public/demo/restaurant/img', `${dir}/img/ember`, { recursive: true });
  cpSync('demo/restaurant/menu.js', `${dir}/ember-menu.js`);
  edit(`${dir}/data.js`, s => s.replace("'../restaurant/menu.js'", "'./ember-menu.js'"));
  edit(`${dir}/index.html`, s => s
    .replace(/<title>[^<]*<\/title>/, '<title>bite. — Food ordering app</title>')
    .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="Order food from your favourite restaurants: browse, customise, check out and track your rider.">')
    .replace(/\s*<div class="pitch__cta">[\s\S]*?<\/div>/, '')
    .replace(/\s*<p class="pitch__note">[\s\S]*?<\/p>/, '')
    .replace('<p class="pitch__tag">App demo · iOS &amp; Android</p>', '<p class="pitch__tag">iOS &amp; Android</p>'));
  clean(dir, 'app-food');
  readme(dir, `# ${p.title} v${p.version}

A complete food delivery app built as working screens: home with promos and categories, search, restaurant pages with
menus, a dish customiser with extras, a live basket and checkout, animated rider tracking, orders and profile tabs.

${SERVE.replace('The theme uses', 'The app uses').replace('GSAP, ScrollTrigger and Lenis are in `vendor/`. ', '')}

On a phone it fills the screen like a native app. On a computer it shows inside a phone frame with a short intro on the left
(the \`.pitch\` block in \`index.html\`: change or delete it).

## Change restaurants and dishes
- Restaurants, categories and promos: \`data.js\` (\`RESTAURANTS\`, \`CATS\`, \`PROMOS\`). Restaurant photos: \`img/rest-<id>.webp\`.
- The "Ember & Salt" menu comes from \`ember-menu.js\`, with dish photos in \`img/ember/\`. Add your own menus the same way.

## Brand
Colours and fonts are in the \`:root\` block of \`style.css\` (\`--acc\` is the accent). The app name "bite." is in \`index.html\` and \`main.js\`.

## Make it a real app
Wrap the folder with Capacitor (\`npx cap init\`, \`npx cap add ios android\`) to publish to the App Store and Google Play, and connect
checkout to your ordering backend in \`main.js\` (search \`checkout\`). Want us to build the full app with payments and an admin?
hello@grittech.io

## Files
\`index.html\` · \`style.css\` · \`main.js\` (screens and behaviour) · \`data.js\` · \`ember-menu.js\` · \`img/\`
`);
  writeFileSync(`${dir}/LICENCE.txt`, LICENCE(p));
}

// ---- Haven Estates, Velo Drive, Lacquerie, GRIT Fit (Expo app): already clean ------------------------------------------------------
for (const [id, name] of [['haven-estates', 'haven-estates'], ['velo-drive', 'velo-drive'], ['lacquerie-nail-salon', 'lacquerie-nail-salon'], ['grit-fit-app', 'grit-fit-app'], ['nexus-saas-theme', 'nexus-saas'], ['rishta-matrimony-app', 'app-matrimony'], ['glow-room-salon-app', 'app-salon']]) {
  const dir = `${OUT}/${id}`;
  cpSync(`demo-src/${name}`, dir, { recursive: true });
  writeFileSync(`${dir}/LICENCE.txt`, LICENCE(product(id)));
}

// ---- UI Bundle -----------------------------------------------------------------------------------
if (existsSync('downloads/grit-ui-bundle/index.html')) {
  cpSync('downloads/grit-ui-bundle', `${OUT}/grit-ui-bundle`, { recursive: true });
  writeFileSync(`${OUT}/grit-ui-bundle/LICENCE.txt`, LICENCE(product('grit-ui-bundle')));
} else console.warn('build-packages: run tools/build-ui-bundle.mjs first to include the UI Bundle.');

// ---- check + zip ---------------------------------------------------------------------------------
for (const id of readdirSync(OUT)) {
  const dir = `${OUT}/${id}`;
  if (!statSync(dir).isDirectory()) continue;
  if (!id.startsWith('grit-ui')) check(dir);
  const p = product(id), file = `${id}-v${p?.version || '1.0'}.zip`;
  execSync(`cd ${OUT} && zip -qr -X ${file} ${id} -x '*.DS_Store'`);
  console.log(`build-packages: ${file} (${(statSync(`${OUT}/${file}`).size / 1048576).toFixed(1)} MB)`);
}
