// Draws the AI Workflows covers (matte node graph, brand paint accents) and saves them as WebP.
// Run: NODE_PATH=$(npm root -g) node tools/ai-workflow-covers.mjs   (needs Playwright + Chromium, and sharp for WebP)
// Output: public/media/store/<product id>-1.webp (1600x900) and <product id>-1-800.webp (800x450)
// Same look as tools/ai-skill-covers.mjs.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
import { WORKFLOW_PACKS, WORKFLOW_BUNDLE, WORKFLOW_COUNT, packProductId } from '../src/ai-workflows.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(fileURLToPath(import.meta.url), '../..');
const font = (pkg, file) => `data:font/woff2;base64,${readFileSync(`${root}/node_modules/@fontsource/${pkg}/files/${file}`).toString('base64')}`;

// 24x24 line icons, drawn for these covers.
const GLYPHS = {
  house: '<path d="M3.5 11L12 4l8.5 7"/><path d="M6 9.5v11h12v-11"/><path d="M10 20.5v-5h4v5"/>',
  wrench: '<path d="M14.5 4.5a4.5 4.5 0 00-4.2 6.1L4 16.9 7.1 20l6.3-6.3a4.5 4.5 0 006.1-4.2l-2.6 2.6-3-1-1-3z"/>',
  cross: '<path d="M9 3.5h6v5.5h5.5v6H15v5.5H9V15H3.5V9H9z"/>',
  fork: '<path d="M7 3v7a2.5 2.5 0 005 0V3M9.5 3v18"/><path d="M17 3c-2 1.5-2.5 4-2.5 7h2.5v11"/>',
  scissors: '<circle cx="6.5" cy="17.5" r="3"/><circle cx="17.5" cy="17.5" r="3"/><path d="M8.5 15.3L18 3.5M15.5 15.3L6 3.5"/>',
  bag: '<path d="M4.5 8h15l-1.2 12.5H5.7z"/><path d="M8.5 8V6.5a3.5 3.5 0 017 0V8"/>',
  chart: '<path d="M3.5 20.5h17"/><path d="M6 17v-4M10.5 17V9M15 17v-6M19.5 17V5"/>',
  play: '<rect x="2.5" y="5" width="19" height="14" rx="1"/><path d="M10 9.2v5.6l4.8-2.8z"/>',
  ledger: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  scale: '<path d="M12 3v18M7 21h10M4 7h16"/><path d="M6.5 7L3.5 13.5h6zM17.5 7l-3 6.5h6z"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20.5c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.8a3.3 3.3 0 010 6.4M18 14.8c2 .8 3.5 2.8 3.5 5.7"/>',
  plane: '<path d="M2.5 13.5l19-8.5-6 15-3.5-5.5z"/><path d="M12 14.5L21.5 5"/>',
  bolt: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>',
  spark: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="1"/><path d="M3.5 6.5L12 13l8.5-6.5"/>',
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
.node{position:absolute;background:#171c18;border:1px solid #2c332d;display:flex;align-items:center;gap:18px;padding:0 26px;z-index:3;
  clip-path:polygon(0 0,calc(100% - 22px) 0,100% 22px,100% 100%,0 100%)}
.node .k{font:600 15px J;letter-spacing:.18em;color:#788078;text-transform:uppercase;display:block}
.node .t{font:700 22px M;color:#e9ece7;display:block;margin-top:6px;white-space:nowrap}
.node .bar{position:absolute;left:0;top:0;bottom:0;width:10px}
.shadow{position:absolute;background:#000;filter:blur(26px);opacity:.55;z-index:2}
svg.wires{position:absolute;inset:0;z-index:2}
.count{position:absolute;z-index:6;background:#83a94b;color:#101211;font:800 30px M;padding:16px 26px;letter-spacing:.02em;
  clip-path:polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)}
.count small{display:block;font:600 14px J;letter-spacing:.2em;margin-top:4px}
.neon{position:absolute;z-index:7;width:30px;height:18px;background:#a6ff4d}
.tape{position:absolute;z-index:4}
`;
const check = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#101211" stroke-width="3.2" stroke-linecap="square"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

// A node box: x, y, w, h, kind label, title, glyph, bar colour.
const node = (x, y, w, h, k, t, g, color, big = false) => `
  <div class="shadow" style="left:${x + 10}px;top:${y + 18}px;width:${w}px;height:${h}px"></div>
  <div class="node" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><i class="bar" style="background:${color}"></i>
    <span style="margin-left:8px">${icon(g, big ? 74 : 44, color, 1.6)}</span><span><span class="k">${k}</span><span class="t" style="${big ? 'font-size:30px' : ''}">${t}</span></span></div>`;
const wire = (x1, y1, x2, y2, color = '#4a524b') => { const mx = (x1 + x2) / 2; return `<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}" stroke="${color}" stroke-width="4" fill="none"/><circle cx="${x2}" cy="${y2}" r="7" fill="${color}"/>`; };
// Top-to-bottom wire (from a node's bottom edge to another node's top edge).
const drop = (x1, y1, x2, y2, color = '#4a524b') => { const my = (y1 + y2) / 2; return `<path d="M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}" stroke="${color}" stroke-width="4" fill="none"/><circle cx="${x2}" cy="${y2}" r="7" fill="${color}"/>`; };

function graph(pack) {
  // Trigger -> the pack's main workflow (big) -> two outputs, like a real n8n canvas.
  const [first, second] = pack.workflows;
  const short = (s, n) => (s.length > n ? s.slice(0, n - 1).trim() + '…' : s);
  return `<svg class="wires" width="1600" height="900">${drop(1110, 246, 1110, 300)}${drop(1080, 470, 985, 610, pack.accent)}${drop(1200, 470, 1365, 610, '#83a94b')}</svg>
  ${node(900, 150, 420, 96, 'Trigger', 'New enquiry', 'bolt', '#83a94b')}
  ${node(860, 300, 620, 170, 'Workflow 01', short(first, 30), pack.glyph, pack.accent, true)}
  ${node(800, 610, 370, 96, 'AI step', 'Writes the reply', 'spark', '#e8742e')}
  ${node(1190, 610, 370, 96, 'Workflow 02', short(second, 24), 'mail', '#3e9a8c')}
  <div class="tape" style="left:1250px;top:282px;width:150px;height:40px;background:${pack.accent};transform:rotate(-6deg)"></div>
  <div class="count" style="left:1220px;top:760px">${pack.workflows.length} WORKFLOWS<small>READY TO RUN IN N8N</small></div>
  <div class="neon" style="left:1478px;top:740px"></div>`;
}

function bundleGraph() {
  // Twelve industry nodes wired into one hub.
  const cols = 3, w = 210, h = 74;
  let wires = '', boxes = '';
  WORKFLOW_PACKS.forEach((p, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = 860 + col * 240, y = 100 + row * 150;
    boxes += `<div class="shadow" style="left:${x + 8}px;top:${y + 14}px;width:${w}px;height:${h}px"></div>
      <div class="node" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;padding:0 16px;gap:12px"><i class="bar" style="background:${p.accent};width:8px"></i>
      <span style="margin-left:6px">${icon(p.glyph, 34, '#83a94b', 1.7)}</span><span class="k" style="font-size:12px;letter-spacing:.1em;color:#e9ece7;line-height:1.3">${p.name.split(/,| &/)[0]}</span></div>`;
    if (col < cols - 1) wires += wire(x + w, y + h / 2, x + 240, y + h / 2);
  });
  return `<svg class="wires" width="1600" height="900">${wires}</svg>${boxes}
  <div class="count" style="left:1250px;top:740px;font-size:34px">${WORKFLOW_COUNT} WORKFLOWS<small>ALL ${WORKFLOW_PACKS.length} INDUSTRIES</small></div><div class="neon" style="left:1500px;top:720px"></div>`;
}

const doc = (title, checks, art) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
<div class="grid"></div><div class="light"></div>
<div class="txt"><span class="lbl"><i></i>GRIT · AI Workflows</span><h1>${title}</h1>
<ul>${checks.map(c => `<li><b>${check}</b>${c}</li>`).join('')}</ul></div>
${art}<div class="grain"></div></body></html>`;

const jobs = [
  { id: WORKFLOW_BUNDLE.id, html: doc(`Complete<br><em>AI Workflows</em><br>Collection`, [`${WORKFLOW_COUNT} n8n workflows`, `${WORKFLOW_PACKS.length} industry packs`, 'Cloud or local AI'], bundleGraph()) },
  ...WORKFLOW_PACKS.map(p => ({ id: packProductId(p.id), html: doc(`${p.name.replace(' & ', ' &amp; ')}<br><em>AI Workflows</em>`, [`${p.workflows.length} ready-to-run workflows`, 'Import into n8n', 'Cloud or local AI'], graph(p)) })),
];

const only = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
let sharp = null; try { sharp = require('sharp'); } catch { /* PNG fallback */ }
for (const j of jobs) {
  if (only.length && !only.includes(j.id)) continue;
  await page.setContent(j.html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  // Long names: shrink the headline until it fits beside the graph.
  await page.evaluate(() => { const h = document.querySelector('h1'); let s = 96; while ((h.scrollWidth > 740 || h.offsetHeight > 470) && s > 56) { s -= 4; h.style.fontSize = s + 'px'; } });
  const png = await page.screenshot({ type: 'png' });
  const out = `${root}/public/media/store/${j.id}-1`;
  if (sharp) {
    await sharp(png).webp({ quality: 86 }).toFile(`${out}.webp`);
    await sharp(png).resize(800, 450).webp({ quality: 84 }).toFile(`${out}-800.webp`);
  } else writeFileSync(`${out}.png`, png);
  console.log('cover', j.id);
}
await browser.close();
