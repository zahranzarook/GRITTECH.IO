// Draws the AI Skills covers (matte card stack, brand paint accents) and saves them as WebP.
// Run: NODE_PATH=$(npm root -g) node tools/ai-skill-covers.mjs   (needs Playwright + Chromium)
// Output: public/media/store/<id>-1.webp (1600x900) and <id>-1-800.webp (800x450)
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { SKILL_SETS, SKILL_BUNDLE, SKILL_COUNT } from '../src/ai-skills.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(fileURLToPath(import.meta.url), '../..');
import { readFileSync } from 'node:fs';
// Fonts are embedded as data URLs: a page set with setContent can't load file:// fonts.
const font = (pkg, file) => `data:font/woff2;base64,${readFileSync(`${root}/node_modules/@fontsource/${pkg}/files/${file}`).toString('base64')}`;

// 24x24 line icons, drawn for these covers.
const GLYPHS = {
  play: '<rect x="2.5" y="5" width="19" height="14" rx="1"/><path d="M10 9.2v5.6l4.8-2.8z"/>',
  pen: '<path d="M4 20l1.2-4.6L15.6 5a2 2 0 012.8 0l.6.6a2 2 0 010 2.8L8.6 18.8z"/><path d="M13.8 6.8l3.4 3.4"/><path d="M4 20h7"/>',
  plane: '<path d="M2.5 13.5l19-8.5-6 15-3.5-5.5z"/><path d="M12 14.5L21.5 5"/>',
  scale: '<path d="M12 3v18M7 21h10M4 7h16"/><path d="M6.5 7L3.5 13.5h6zM17.5 7l-3 6.5h6z"/>',
  cross: '<path d="M9 3.5h6v5.5h5.5v6H15v5.5H9V15H3.5V9H9z"/>',
  chart: '<path d="M3.5 20.5h17"/><path d="M6 17v-4M10.5 17V9M15 17v-6M19.5 17V5"/>',
  bag: '<path d="M4.5 8h15l-1.2 12.5H5.7z"/><path d="M8.5 8V6.5a3.5 3.5 0 017 0V8"/>',
  ledger: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  house: '<path d="M3.5 11L12 4l8.5 7"/><path d="M6 9.5v11h12v-11"/><path d="M10 20.5v-5h4v5"/>',
  all: '<rect x="3.5" y="3.5" width="7" height="7"/><rect x="13.5" y="3.5" width="7" height="7"/><rect x="3.5" y="13.5" width="7" height="7"/><path d="M17 13.5v7M13.5 17h7"/>',
};
const icon = (g, size, color, w = 1.6) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="square" stroke-linejoin="miter">${GLYPHS[g]}</svg>`;

const css = `
@font-face{font-family:M;font-weight:800;src:url(${font('manrope', 'manrope-latin-800-normal.woff2')})}
@font-face{font-family:M;font-weight:600;src:url(${font('manrope', 'manrope-latin-600-normal.woff2')})}
@font-face{font-family:J;font-weight:600;src:url(${font('jetbrains-mono', 'jetbrains-mono-latin-600-normal.woff2')})}
*{box-sizing:border-box;margin:0}
body{width:1600px;height:900px;background:#101211;overflow:hidden;position:relative;font-family:M}
.grid{position:absolute;inset:0;background-image:radial-gradient(#252a26 1.6px,transparent 1.7px);background-size:24px 24px;opacity:.9}
.grain{position:absolute;inset:0;opacity:.05;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)'/%3E%3C/svg%3E")}
.light{position:absolute;inset:0;background:radial-gradient(1100px 700px at 8% -10%,rgba(233,236,231,.06),transparent 60%)}
.txt{position:absolute;left:96px;top:0;bottom:0;width:760px;display:flex;flex-direction:column;justify-content:center;gap:34px;z-index:5}
.lbl{font:600 22px J;letter-spacing:.22em;color:#83a94b;text-transform:uppercase;display:flex;align-items:center;gap:14px}
.lbl i{width:34px;height:14px;background:#83a94b;clip-path:polygon(0 0,100% 0,100% 55%,75% 100%,0 100%)}
h1{font:800 96px/.94 M;letter-spacing:-.025em;color:#e9ecE7;text-transform:uppercase}
h1 em{font-style:normal;color:#83a94b}
ul{list-style:none;padding:0;display:flex;flex-direction:column;gap:18px}
li{display:flex;align-items:center;gap:20px;font:600 34px M;color:#e9ece7}
li b{width:46px;height:46px;border-radius:50%;background:#83a94b;display:grid;place-items:center;flex:none}
.card{position:absolute;width:420px;height:540px;background:#171c18;border:1px solid #252a26;
  clip-path:polygon(0 0,calc(100% - 44px) 0,100% 44px,100% 100%,0 100%);
  box-shadow:0 2px 0 rgba(233,236,231,.04) inset}
.shadow{position:absolute;width:420px;height:540px;background:#000;filter:blur(28px);opacity:.55}
.face{position:absolute;inset:0;padding:44px 40px;display:flex;flex-direction:column;gap:26px}
.face .k{font:600 17px J;letter-spacing:.2em;color:#788078;text-transform:uppercase}
.rule{height:1px;background:#252a26}
.bar{height:12px;background:#252a26}
.tape{position:absolute;z-index:4}
.count{position:absolute;z-index:6;background:#83a94b;color:#101211;font:800 30px M;padding:16px 26px;letter-spacing:.02em;
  clip-path:polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)}
.count small{display:block;font:600 14px J;letter-spacing:.2em;margin-top:4px}
.neon{position:absolute;z-index:7;width:30px;height:18px;background:#a6ff4d}
`;
const check = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#101211" stroke-width="3.2" stroke-linecap="square"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

function stack(set) {
  // Three skill cards: two behind (tilted), one in front with the icon.
  const front = `<div class="face">
      <span class="k">SKILL.md</span>
      ${icon(set.glyph, 150, '#83a94b', 1.5)}
      <div class="rule"></div>
      <span class="k" style="color:#e9ece7;font-size:19px;line-height:1.5">${set.skills[0]}</span>
      <div class="bar" style="width:86%"></div><div class="bar" style="width:64%"></div><div class="bar" style="width:74%"></div>
    </div>`;
  const back = i => `<div class="face"><span class="k">SKILL.md</span><div class="rule"></div><div class="bar" style="width:${70 - i * 8}%"></div><div class="bar" style="width:${52 + i * 6}%"></div></div>`;
  return `
  <div class="shadow" style="left:1010px;top:230px;transform:rotate(9deg)"></div>
  <div class="card" style="left:1060px;top:150px;transform:rotate(9deg)">${back(1)}</div>
  <div class="shadow" style="left:960px;top:200px;transform:rotate(-1deg)"></div>
  <div class="card" style="left:990px;top:170px;transform:rotate(-1deg)">${back(0)}</div>
  <div class="shadow" style="left:880px;top:230px;transform:rotate(-9deg)"></div>
  <div class="card" style="left:900px;top:200px;transform:rotate(-9deg);z-index:3">${front}</div>
  <div class="tape" style="left:1180px;top:150px;width:170px;height:46px;background:${set.accent};transform:rotate(-9deg)"></div>
  <div class="count" style="left:1260px;top:640px">${set.skills.length} SKILLS<small>READY TO USE</small></div>
  <div class="neon" style="left:1428px;top:618px"></div>`;
}

function bundleStack() {
  // A fan of all nine collection cards, each with its icon and accent.
  return SKILL_SETS.map((s, i) => {
    const col = i % 3, row = Math.floor(i / 3), r = [-6, 2, 7][col] + row - 1;
    const x = 880 + col * 210, y = 110 + row * 230;
    return `<div class="shadow" style="width:190px;height:240px;left:${x - 8}px;top:${y + 24}px;transform:rotate(${r}deg)"></div>
      <div class="card" style="width:190px;height:240px;left:${x}px;top:${y}px;transform:rotate(${r}deg);clip-path:polygon(0 0,calc(100% - 22px) 0,100% 22px,100% 100%,0 100%)">
        <div class="face" style="padding:22px 20px;gap:14px">${icon(s.glyph, 64, '#83a94b', 1.6)}<span class="k" style="font-size:12px;letter-spacing:.14em;color:#e9ece7;line-height:1.35">${s.short}</span>
        <div style="height:8px;width:56px;background:${s.accent}"></div></div></div>`;
  }).join('') + `<div class="count" style="left:1300px;top:740px;font-size:34px">${SKILL_COUNT} SKILLS<small>ALL ${SKILL_SETS.length} INDUSTRIES</small></div><div class="neon" style="left:1486px;top:720px"></div>`;
}

const doc = (title, checks, art) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
<div class="grid"></div><div class="light"></div>
<div class="txt"><span class="lbl"><i></i>GRIT · AI Skills</span><h1>${title}</h1>
<ul>${checks.map(c => `<li><b>${check}</b>${c}</li>`).join('')}</ul></div>
${art}<div class="grain"></div></body></html>`;

const jobs = [
  { id: SKILL_BUNDLE.id, html: doc(`Complete<br><em>AI Skills</em><br>Collection`, [`${SKILL_COUNT} specialised skills`, `${SKILL_SETS.length} industry collections`, 'Claude · ChatGPT · Gemini'], bundleStack()) },
  ...SKILL_SETS.map(s => ({ id: s.id, html: doc(`${s.name.replace(' & ', '<br>&amp; ')}<br><em>AI Skills</em>`, [`${s.skills.length} specialised skills`, 'Claude · ChatGPT · Gemini', 'Ready to use'], stack(s)) })),
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
let sharp = null; try { sharp = require('sharp'); } catch { /* PNG fallback */ }
for (const j of jobs) {
  await page.setContent(j.html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  // Long names: shrink the headline until it fits beside the cards.
  await page.evaluate(() => { const h = document.querySelector('h1'); let s = 96; while (h.scrollWidth > 780 && s > 60) { s -= 4; h.style.fontSize = s + 'px'; } });
  const png = await page.screenshot({ type: 'png' });
  const out = `${root}/public/media/store/${j.id}-1`;
  if (sharp) {
    await sharp(png).webp({ quality: 86 }).toFile(`${out}.webp`);
    await sharp(png).resize(800, 450).webp({ quality: 84 }).toFile(`${out}-800.webp`);
  } else {
    const { writeFileSync } = await import('node:fs'); writeFileSync(`${out}.png`, png);
  }
  console.log('cover', j.id);
}
await browser.close();
