// Colour palette generator: five colours from a base colour and a colour-wheel harmony, or at random.
// Swatches can be locked; each shows HEX / RGB / HSL (click to copy) and WCAG AA checks for white and black text.
import { mount, download, canvasBlob, copyText, flash, esc, icon, $, $$ } from '../ui.js';

const HARMONIES = [
  ['complementary', 'Complementary'], ['analogous', 'Analogous'], ['triadic', 'Triadic'],
  ['split', 'Split-complementary'], ['tetradic', 'Tetradic'], ['mono', 'Monochromatic'],
];
const COUNT = 5;

// ---- colour maths -----------------------------------------------------------------------------------
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrapHue = h => ((h % 360) + 360) % 360;
const toHex = ([r, g, b]) => `#${[r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('')}`;
const hexToRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function normHex(v) {
  let s = String(v).trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) s = s.split('').map(c => c + c).join('');
  return /^[0-9a-f]{6}$/i.test(s) ? `#${s.toLowerCase()}` : null;
}
function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}
function hslToRgb([h, s, l]) {
  h = wrapHue(h) / 360; s = clamp(s, 0, 100) / 100; l = clamp(l, 0, 100) / 100;
  if (!s) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}
const hsl = (h, s, l) => toHex(hslToRgb([h, s, l]));
const luminance = hex => {
  const [r, g, b] = hexToRgb(hex).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// Lighter/darker step that stays inside a usable range: flips direction near white or black.
const shift = (l, d) => (l + d > 94 || l + d < 8 ? clamp(l - d, 8, 94) : l + d);

function harmony(base, kind) {
  const [h, s, l] = rgbToHsl(hexToRgb(base));
  switch (kind) {
    case 'complementary': return [base, hsl(h, s, shift(l, 18)), hsl(h, s * 0.85, shift(l, -22)), hsl(h + 180, s, l), hsl(h + 180, s, shift(l, 18))];
    case 'analogous': return [hsl(h - 40, s, shift(l, 6)), hsl(h - 20, s, l), base, hsl(h + 20, s, l), hsl(h + 40, s, shift(l, 6))];
    case 'triadic': return [base, hsl(h + 120, s, l), hsl(h + 240, s, l), hsl(h, s, shift(l, 22)), hsl(h + 120, s, shift(l, -18))];
    case 'split': return [base, hsl(h + 150, s, l), hsl(h + 210, s, l), hsl(h, s, shift(l, 22)), hsl(h, s * 0.8, shift(l, -22))];
    case 'tetradic': return [base, hsl(h + 90, s, l), hsl(h + 180, s, l), hsl(h + 270, s, l), hsl(h, s, shift(l, 24))];
    case 'mono': {
      // Five lightness steps 15 apart around the base, slid to stay between 10% and 92%.
      let start = l - 30;
      if (start < 10) start = 10;
      if (start + 60 > 92) start = 32;
      const ls = [0, 1, 2, 3, 4].map(i => start + i * 15);
      const nearest = ls.reduce((bi, v, i) => (Math.abs(v - l) < Math.abs(ls[bi] - l) ? i : bi), 0);
      return ls.map((v, i) => (i === nearest ? base : hsl(h, s, v)));
    }
  }
  return Array(COUNT).fill(base);
}

const randomBase = () => hsl(Math.random() * 360, 45 + Math.random() * 40, 38 + Math.random() * 28);

// ---- state & markup -----------------------------------------------------------------------------------
let base = randomBase();
let kind = 'complementary';
let swatches = harmony(base, kind).map(hex => ({ hex, locked: false }));

const root = mount(`
  <div class="space-y-5">
    <div class="flex flex-wrap items-end gap-3">
      <label class="ft-field w-24"><span>Base</span><input class="mt-input !p-1 h-11 cursor-pointer" type="color" data-base /></label>
      <label class="ft-field w-32"><span>HEX</span><input class="mt-input ft-out" type="text" maxlength="7" spellcheck="false" autocomplete="off" data-base-hex /></label>
      <label class="ft-field flex-1 min-w-[180px]"><span>Harmony</span>
        <select class="mt-input" data-kind>${HARMONIES.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
      </label>
      <button type="button" class="mt-btn mt-btn--primary h-11" data-gen>Generate</button>
    </div>
    <p class="text-xs text-softWhite/60">Press <kbd class="mt-tag !py-0.5">Space</kbd> to generate a new palette. Lock the colours you want to keep.</p>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3" data-swatches aria-live="polite"></div>

    <div class="flex flex-wrap gap-2" data-export>
      <button type="button" class="mt-btn mt-btn--sm" data-copy-hex>Copy HEX codes</button>
      <button type="button" class="mt-btn mt-btn--sm" data-copy-css>Copy CSS variables</button>
      <button type="button" class="mt-btn mt-btn--sm" data-png>${icon('i-down')} Download PNG</button>
    </div>
    <pre class="mt-well p-4 ft-code !resize-none text-softWhite/80 overflow-x-auto text-xs" data-css aria-label="CSS custom properties"></pre>
  </div>`);

const badge = (bgHex, txt, name) => {
  const r = contrast(bgHex, txt), ok = r >= 4.5;
  return `<span class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] leading-4" style="border-color:currentColor" title="${name} text: ${r.toFixed(2)}:1 ${ok ? 'passes' : 'fails'} WCAG AA (4.5:1)">
    <span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${txt};outline:1px solid currentColor"></span>${ok ? 'AA' : 'Fail'} ${r.toFixed(1)}</span>`;
};

function render() {
  $('[data-base]', root).value = base;
  const hexIn = $('[data-base-hex]', root);
  if (document.activeElement !== hexIn) hexIn.value = base;
  $('[data-kind]', root).value = kind;

  $('[data-swatches]', root).innerHTML = swatches.map((sw, i) => {
    const rgb = hexToRgb(sw.hex), [h, s, l] = rgbToHsl(rgb).map(Math.round);
    const ink = contrast(sw.hex, '#ffffff') >= contrast(sw.hex, '#000000') ? '#ffffff' : '#000000';
    const vals = [['HEX', sw.hex.toUpperCase()], ['RGB', `rgb(${rgb.join(', ')})`], ['HSL', `hsl(${h}, ${s}%, ${l}%)`]];
    return `
      <div class="ft-swatch gap-2 relative" style="background:${sw.hex};color:${ink}" data-i="${i}">
        <button type="button" class="absolute top-2.5 right-2.5 rounded-full p-2 transition-opacity ${sw.locked ? 'opacity-100' : 'opacity-60 hover:opacity-100'}"
          style="background:${ink === '#ffffff' ? 'rgb(0 0 0 / .22)' : 'rgb(255 255 255 / .35)'}" data-lock="${i}" aria-pressed="${sw.locked}"
          aria-label="${sw.locked ? 'Unlock' : 'Lock'} colour ${i + 1} (${sw.hex})" title="${sw.locked ? 'Locked' : 'Lock this colour'}">
          ${sw.locked ? icon('i-lock') : '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11h16v10H4z M8 11V6l2-3h4l2 2 M12 15v2"/></svg>'}
        </button>
        <div class="pt-10 space-y-0.5">
          ${vals.map(([k, v], j) => `<button type="button" class="block w-full text-left rounded px-1 -mx-1 hover:bg-black/10 focus-visible:outline focus-visible:outline-2 ${j === 0 ? 'font-display font-bold text-lg' : 'font-mono text-[11px] opacity-90'}"
            data-copy="${esc(v)}" aria-label="Copy ${k} ${esc(v)}" title="Click to copy">${esc(v)}</button>`).join('')}
        </div>
        <div class="flex flex-wrap gap-1.5">${badge(sw.hex, '#ffffff', 'White')}${badge(sw.hex, '#000000', 'Black')}</div>
      </div>`;
  }).join('');

  $('[data-css]', root).textContent = cssVars();
}

const cssVars = () => `:root {\n${swatches.map((s, i) => `  --color-${i + 1}: ${s.hex};`).join('\n')}\n}`;

// Recompute the unlocked swatches from the current base and harmony.
function regenerate() {
  const next = harmony(base, kind);
  swatches = swatches.map((s, i) => (s.locked ? s : { hex: next[i], locked: false }));
  render();
}
function randomise() {
  base = randomBase();
  regenerate();
}

// ---- events ---------------------------------------------------------------------------------------------
$('[data-base]', root).addEventListener('input', e => { base = e.target.value.toLowerCase(); regenerate(); });
$('[data-base-hex]', root).addEventListener('input', e => { const h = normHex(e.target.value); if (h) { base = h; regenerate(); } });
$('[data-base-hex]', root).addEventListener('blur', e => { e.target.value = base; });
$('[data-kind]', root).addEventListener('change', e => { kind = e.target.value; regenerate(); });
$('[data-gen]', root).addEventListener('click', randomise);

$('[data-swatches]', root).addEventListener('click', e => {
  const lock = e.target.closest('[data-lock]');
  if (lock) {
    const i = +lock.dataset.lock;
    swatches[i].locked = !swatches[i].locked;
    render();
    $(`[data-lock="${i}"]`, root).focus();
    return;
  }
  const c = e.target.closest('[data-copy]');
  if (c) copyText(c.dataset.copy, c);
});

// Space generates a new palette, unless the visitor is typing or on a control that uses Space itself.
document.addEventListener('keydown', e => {
  if (e.code !== 'Space' && e.key !== ' ') return;
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target;
  if (t.closest?.('input, textarea, select, button, a, summary, [contenteditable=""], [contenteditable="true"], [role="button"], [role="tab"], [role="checkbox"]')) return;
  const r = root.getBoundingClientRect();
  if (r.bottom < 0 || r.top > window.innerHeight) return; // the tool is scrolled out of view: let Space scroll the page
  e.preventDefault();
  randomise();
});

$('[data-copy-hex]', root).addEventListener('click', e => copyText(swatches.map(s => s.hex.toUpperCase()).join(', '), e.currentTarget));
$('[data-copy-css]', root).addEventListener('click', e => copyText(cssVars(), e.currentTarget));

$('[data-png]', root).addEventListener('click', async () => {
  const W = 300, H = 420, band = 90;
  const canvas = Object.assign(document.createElement('canvas'), { width: W * COUNT, height: H });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, H);
  swatches.forEach((s, i) => {
    ctx.fillStyle = s.hex;
    ctx.fillRect(i * W, 0, W, H - band);
    ctx.fillStyle = '#1c1c1e';
    ctx.font = 'bold 28px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.hex.toUpperCase(), i * W + 24, H - band / 2 - 12);
    ctx.font = '18px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillStyle = '#6b6b70';
    ctx.fillText(`rgb(${hexToRgb(s.hex).join(', ')})`, i * W + 24, H - band / 2 + 20);
  });
  try {
    download(await canvasBlob(canvas, 'image/png'), `palette-${swatches.map(s => s.hex.slice(1)).join('-')}.png`);
  } catch (err) { flash($('[data-export]', root), err.message); }
});

render();
