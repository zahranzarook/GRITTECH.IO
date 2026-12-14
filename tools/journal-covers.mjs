// Draws the branded Journal covers: 1200x630 WebP, matte black, headline in soft white, the topic or tool
// name in silver, a small GRIT mark and a thin green accent (no glow). One per post, from its front matter:
//   cover_headline (optional, defaults to the title) and cover_topic (the tool's or topic's name).
// Run: node tools/journal-covers.mjs [slug ...]   (needs Playwright + Chromium, and ImageMagick for WebP)
// Output: public/media/journal/<slug>/cover.webp   (commit the result; the build reads it)
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import yaml from 'js-yaml';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(fileURLToPath(import.meta.url), '../..');
const font = (pkg, file) => `data:font/woff2;base64,${readFileSync(`${root}/node_modules/@fontsource/${pkg}/files/${file}`).toString('base64')}`;
const logo = readFileSync(`${root}/index.html`, 'utf8').match(/<symbol id="grit-logo" viewBox="([^"]+)">([\s\S]*?)<\/symbol>/);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const only = process.argv.slice(2);
const dir = `${root}/src/journal/posts`;
const posts = readdirSync(dir).filter(f => f.endsWith('.md')).map(f => yaml.load(readFileSync(`${dir}/${f}`, 'utf8').split('\n---\n')[0].replace(/^---\n/, '')))
  .filter(p => !only.length || only.includes(p.slug));

const html = p => {
  const head = p.cover_headline || p.title;
  const size = head.length > 70 ? 58 : head.length > 48 ? 66 : 76;
  return `<!doctype html><html><head><style>
  @font-face { font-family: Manrope; font-weight: 300; src: url(${font('manrope', 'manrope-latin-300-normal.woff2')}); }
  @font-face { font-family: Manrope; font-weight: 600; src: url(${font('manrope', 'manrope-latin-600-normal.woff2')}); }
  @font-face { font-family: JBM; font-weight: 500; src: url(${font('jetbrains-mono', 'jetbrains-mono-latin-500-normal.woff2')}); }
  * { margin: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; background: rgb(16 18 17); color: rgb(233 236 231); font-family: Manrope; overflow: hidden; position: relative; }
  .grain { position: absolute; inset: 0; background:
      radial-gradient(1200px 600px at 85% -10%, rgba(255,255,255,0.045), transparent 60%),
      repeating-linear-gradient(0deg, rgba(255,255,255,0.012) 0 1px, transparent 1px 3px); }
  .plate { position: absolute; inset: 36px; border-radius: 28px; background: rgb(23 28 24);
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.06), inset 0 -2px 0 rgba(0,0,0,0.35), 0 24px 48px rgba(0,0,0,0.45); }
  .wrap { position: absolute; inset: 36px; padding: 56px 64px; display: flex; flex-direction: column; }
  .top { display: flex; align-items: center; justify-content: space-between; }
  .label { font-family: JBM; font-size: 17px; letter-spacing: 0.18em; text-transform: uppercase; color: rgb(131 169 75); }
  .logo { width: 112px; height: auto; color: rgb(233 236 231); opacity: 0.9; }
  h1 { margin-top: auto; font-weight: 300; font-size: ${size}px; line-height: 1.06; letter-spacing: -0.025em; max-width: 960px; }
  .rule { margin-top: 34px; width: 72px; height: 3px; background: rgb(131 169 75); border-radius: 2px; }
  .topic { margin-top: 18px; font-family: JBM; font-size: 20px; letter-spacing: 0.08em; text-transform: uppercase; color: rgb(178 184 178); }
</style></head><body>
  <div class="grain"></div><div class="plate"></div>
  <div class="wrap">
    <div class="top"><span class="label">GRIT Journal · ${esc(p.type === 'news' ? 'AI, Actually' : p.category)}</span>
      <svg class="logo" viewBox="${logo[1]}" fill="currentColor">${logo[2]}</svg></div>
    <h1>${esc(head)}</h1>
    <div class="rule"></div>
    <div class="topic">${esc(p.cover_topic || p.category)}</div>
  </div>
</body></html>`;
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const p of posts) {
  await page.setContent(html(p), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const out = `${root}/public/media/journal/${p.slug}`;
  mkdirSync(out, { recursive: true });
  const png = `${out}/cover.png`;
  writeFileSync(png, await page.screenshot({ type: 'png' }));
  execFileSync('convert', [png, '-quality', '86', `${out}/cover.webp`]);
  rmSync(png);
  console.log(`journal-covers: ${p.slug}/cover.webp`);
}
await browser.close();
