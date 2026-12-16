// Builds the animated icon packs: a cover image, the live preview page and the buyer zip.
//   node tools/icon-packs/build.mjs
import { mkdirSync, writeFileSync, rmSync, cpSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { icons as travelIcons, pack as travel } from './travel.mjs';
import { icons as reIcons, pack as re } from './realestate.mjs';
import { icons as foodIcons, pack as food } from './food.mjs';
import { icons as fitIcons, pack as fit } from './fitness.mjs';
import { iconSvg, coverSvg, showcaseHtml, MOTIONS } from './engine.mjs';

const packs = [
  { ...travel, icons: travelIcons, cover: 'Travel' },
  { ...re, icons: reIcons },
  { ...food, icons: foodIcons },
  { ...fit, icons: fitIcons },
];
for (const p of packs) if (p.icons.length < 25) throw new Error(`${p.id}: needs at least 25 icons`);
const { MOTION_NAMES } = { MOTION_NAMES: Object.keys(MOTIONS) };
for (const p of packs) for (const ic of p.icons) if (!MOTION_NAMES.includes(ic.motion)) throw new Error(`${p.id}/${ic.name}: unknown motion ${ic.motion}`);
const LICENCE = p => `GRIT Market licence · ${p.title} v1.0

Use these icons in unlimited personal and commercial projects, for yourself or for clients.
You may change them. You may not resell or share the files as they are, or as an icon set,
or claim them as your own product. Full terms: https://grittech.io/licence/
`;

for (const p of packs) {
  const slug = p.id;
  p.cover = p.cover || p.title.replace(/ Animated Icons$/, '');
  // 1. Cover image for the product card
  mkdirSync('public/media/store', { recursive: true });
  writeFileSync(`public/media/store/${slug}-1.svg`, coverSvg(p.icons, p.cover));
  // 2. Live preview page (one big table of every icon moving)
  mkdirSync(`public/previews/${slug}`, { recursive: true });
  writeFileSync(`public/previews/${slug}/index.html`, showcaseHtml({ pack: p, icons: p.icons, buyHref: `/market/icons-assets/${slug}/` }));
  // 3. Buyer zip: one SVG per icon (motion built in), the preview page, licence
  const dir = `downloads/packages/${slug}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(`${dir}/svg`, { recursive: true });
  mkdirSync(`${dir}/animated`, { recursive: true });
  for (const ic of p.icons) {
    writeFileSync(`${dir}/svg/${ic.name}.svg`, iconSvg(ic, { inline: false }));
  }
  writeFileSync(`${dir}/LICENCE.txt`, LICENCE(p));
  writeFileSync(`${dir}/README.txt`, `${p.title}\n${p.icons.length} animated icons, 24×24 SVG.\nsvg/ — drop-in files; each animates on its own. Colour via currentColor.\nOpen animated/index.html for the full preview.\n`);
  cpSync(`public/previews/${slug}/index.html`, `${dir}/animated/index.html`);
  execSync(`cd downloads/packages && rm -f ${slug}.zip && zip -qr ${slug}.zip ${slug}`);
  rmSync(dir, { recursive: true, force: true });
  console.log(`built ${slug}: ${p.icons.length} icons, zip ${slug}.zip`);
}
