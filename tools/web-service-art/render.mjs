// Website-service marketing art (package banners + category visuals).
// Every image is an HTML/CSS composition in art.html (styles in art.css), screenshotted
// with Playwright at deviceScaleFactor 1 and encoded to WebP by Chromium itself.
//
// Re-run:   node tools/web-service-art/render.mjs            (all images)
//           node tools/web-service-art/render.mjs pkg-launch (just some)
// Preview:  open tools/web-service-art/art.html in a browser (all scenes stacked),
//           or art.html#pkg-launch for one. ART_PNG_DIR=/some/dir also writes PNGs.
// Output:   public/media/services/websites/<name>.webp and <name>-800.webp
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const out = join(root, 'public/media/services/websites');
const src = pathToFileURL(join(here, 'art.html')).href;
const MAX_BYTES = 180 * 1024;

const PKG = { w: 1600, h: 900 }, CAT = { w: 1200, h: 900 };
const all = {
  'pkg-launch': PKG, 'pkg-growth': PKG, 'pkg-professional': PKG, 'pkg-enterprise': PKG,
  'cat-business': CAT, 'cat-ecommerce': CAT, 'cat-portfolio': CAT, 'cat-booking': CAT,
  'cat-realestate': CAT, 'cat-management': CAT, 'cat-webapp': CAT,
};
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(all);

mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const enc = await browser.newPage();

// PNG buffer -> WebP buffer (optionally downscaled), encoded by Chromium's canvas.
async function toWebp(png, width, quality) {
  const b64 = await enc.evaluate(async ({ data, width, quality }) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + data;
    await img.decode();
    const w = width || img.naturalWidth, h = Math.round(img.naturalHeight * w / img.naturalWidth);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, w, h);
    return c.toDataURL('image/webp', quality).split(',')[1];
  }, { data: png.toString('base64'), width, quality });
  return Buffer.from(b64, 'base64');
}

for (const name of names) {
  const size = all[name];
  if (!size) { console.error('unknown image:', name); continue; }
  const page = await browser.newPage({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: 1 });
  await page.goto(`${src}#${name}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  const png = await page.screenshot({ type: 'png' });
  await page.close();
  if (process.env.ART_PNG_DIR) writeFileSync(join(process.env.ART_PNG_DIR, `${name}.png`), png);

  let q = 0.82, full = await toWebp(png, 0, q);
  while (full.length > MAX_BYTES && q > 0.6) { q -= 0.04; full = await toWebp(png, 0, q); }
  const small = await toWebp(png, 800, 0.82);
  writeFileSync(join(out, `${name}.webp`), full);
  writeFileSync(join(out, `${name}-800.webp`), small);
  console.log(`${name}: ${size.w}x${size.h} q${q.toFixed(2)} ${(full.length / 1024).toFixed(0)} KB, 800w ${(small.length / 1024).toFixed(0)} KB`);
}
await browser.close();
