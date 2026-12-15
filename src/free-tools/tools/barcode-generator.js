// Barcode generator: Code 128, EAN-13, UPC-A and Code 39, encoded here in plain JavaScript. Each symbology turns
// the text into a row of bars (module widths); SVG is built from those bars and PNG is drawn on a canvas at a whole
// number of pixels per module so every bar stays sharp.
import { mount, download, canvasBlob, store, flash, busy, esc, $, $$ } from '../ui.js';

const disabledCls = 'disabled:opacity-40 disabled:cursor-not-allowed';

// ---- Code 128 -------------------------------------------------------------------------------------------
// Bar/space widths for symbol values 0–106 (106 = stop, which has a final 2-module bar).
const C128 = `212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222
123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323
131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113
213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214
112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112
421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232
2331112`.split(/\s+/);
const START_B = 104, START_C = 105, CODE_B = 100, CODE_C = 99;

// Code set B for text, switching to code set C (two digits per symbol) for runs of digits, which keeps codes short.
function code128(text) {
  if (!text) throw new Error('Type the text to encode.');
  for (const ch of text) { const c = ch.charCodeAt(0); if (c < 32 || c > 126) throw new Error(`Code 128 here supports plain ASCII letters, digits and symbols. "${ch}" is not supported.`); }
  const digitRun = i => { let n = 0; while (i + n < text.length && text[i + n] >= '0' && text[i + n] <= '9') n++; return n; };
  const vals = [];
  let set, i = 0;
  const first = digitRun(0);
  if (first >= 4) { set = 'C'; vals.push(START_C); } else { set = 'B'; vals.push(START_B); }
  while (i < text.length) {
    const run = digitRun(i);
    if (set === 'C') {
      if (run >= 2) { vals.push(+text.slice(i, i + 2)); i += 2; continue; }
      vals.push(CODE_B); set = 'B';
      continue;
    }
    // In B: switch to C for 4+ digits at the end, or 6+ digits in the middle (even count; an odd leading digit stays in B).
    const atEnd = i + run === text.length;
    if ((atEnd && run >= 4) || run >= 6) {
      if (run % 2) { vals.push(text.charCodeAt(i) - 32); i++; }
      vals.push(CODE_C); set = 'C';
      continue;
    }
    vals.push(text.charCodeAt(i) - 32); i++;
  }
  let sum = vals[0];
  for (let k = 1; k < vals.length; k++) sum += vals[k] * k;
  vals.push(sum % 103, 106);
  const widths = vals.map(v => C128[v]).join('');
  return { bars: widthsToBars(widths), text, quiet: 10 };
}

// "2122…" alternating bar/space widths, starting with a bar → [{ x, w }] bars in modules.
function widthsToBars(widths, x0 = 0) {
  const bars = [];
  let x = x0;
  [...widths].forEach((w, k) => { if (k % 2 === 0) bars.push({ x, w: +w }); x += +w; });
  return bars;
}
const width = bars => bars.reduce((m, b) => Math.max(m, b.x + b.w), 0);

// ---- EAN-13 / UPC-A -------------------------------------------------------------------------------------
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const R = L.map(p => [...p].map(b => (b === '1' ? '0' : '1')).join(''));
const G = R.map(p => [...p].reverse().join(''));
const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLL', 'LGLGGL', 'LGGLGL'];

// GS1 check digit: weights 3 and 1 from the right-most data digit.
function gs1Check(digits) {
  let sum = 0;
  [...digits].reverse().forEach((d, k) => { sum += +d * (k % 2 === 0 ? 3 : 1); });
  return (10 - (sum % 10)) % 10;
}

function gs1Digits(text, n, name) {
  const s = text.replace(/[\s-]/g, '');
  if (!/^\d+$/.test(s)) throw new Error(`${name} uses digits only.`);
  if (s.length === n - 1) return { digits: s + gs1Check(s), added: true };
  if (s.length === n) {
    const want = gs1Check(s.slice(0, -1));
    if (+s.at(-1) !== want) throw new Error(`The last digit should be ${want} (the check digit). Type ${n - 1} digits to have it worked out for you.`);
    return { digits: s, added: false };
  }
  throw new Error(`${name} needs ${n - 1} digits (the check digit is added) or all ${n}. You typed ${s.length}.`);
}

// Bit string → bars, marking guard bars as long.
function bitsToBars(bits, guards) {
  const bars = [];
  for (let x = 0; x < bits.length; x++) {
    if (bits[x] !== '1') continue;
    let w = 1;
    while (bits[x + w] === '1') w++;
    bars.push({ x, w, long: guards.some(([a, b]) => x >= a && x < b) });
    x += w - 1;
  }
  return bars;
}

function ean13(text) {
  const { digits, added } = gs1Digits(text, 13, 'EAN-13');
  const par = PARITY[+digits[0]];
  let bits = '101';
  for (let k = 1; k <= 6; k++) bits += (par[k - 1] === 'L' ? L : G)[+digits[k]];
  bits += '01010';
  for (let k = 7; k <= 12; k++) bits += R[+digits[k]];
  bits += '101';
  return { bars: bitsToBars(bits, [[0, 3], [45, 50], [92, 95]]), digits, added, ean: true, quiet: 11 };
}

function upca(text) {
  const { digits, added } = gs1Digits(text, 12, 'UPC-A');
  let bits = '101';
  for (let k = 0; k < 6; k++) bits += L[+digits[k]];
  bits += '01010';
  for (let k = 6; k < 12; k++) bits += R[+digits[k]];
  bits += '101';
  // In UPC-A the first and last digit's bars are drawn long too.
  return { bars: bitsToBars(bits, [[0, 10], [45, 50], [85, 95]]), digits, added, upc: true, quiet: 11 };
}

// ---- Code 39 --------------------------------------------------------------------------------------------
// n = narrow, w = wide; 9 elements, bar first. Wide is 3× narrow; a narrow gap separates characters.
const C39 = {
  0: 'nnnwwnwnn', 1: 'wnnwnnnnw', 2: 'nnwwnnnnw', 3: 'wnwwnnnnn', 4: 'nnnwwnnnw', 5: 'wnnwwnnnn', 6: 'nnwwwnnnn', 7: 'nnnwnnwnw',
  8: 'wnnwnnwnn', 9: 'nnwwnnwnn', A: 'wnnnnwnnw', B: 'nnwnnwnnw', C: 'wnwnnwnnn', D: 'nnnnwwnnw', E: 'wnnnwwnnn', F: 'nnwnwwnnn',
  G: 'nnnnnwwnw', H: 'wnnnnwwnn', I: 'nnwnnwwnn', J: 'nnnnwwwnn', K: 'wnnnnnnww', L: 'nnwnnnnww', M: 'wnwnnnnwn', N: 'nnnnwnnww',
  O: 'wnnnwnnwn', P: 'nnwnwnnwn', Q: 'nnnnnnwww', R: 'wnnnnnwwn', S: 'nnwnnnwwn', T: 'nnnnwnwwn', U: 'wwnnnnnnw', V: 'nwwnnnnnw',
  W: 'wwwnnnnnn', X: 'nwnnwnnnw', Y: 'wwnnwnnnn', Z: 'nwwnwnnnn', '-': 'nwnnnnwnw', '.': 'wwnnnnwnn', ' ': 'nwwnnnwnn', '*': 'nwnnwnwnn',
  $: 'nwnwnwnnn', '/': 'nwnwnnnwn', '+': 'nwnnnwnwn', '%': 'nnnwnwnwn',
};
function code39(text) {
  const s = text.toUpperCase();
  if (!s) throw new Error('Type the text to encode.');
  const bad = [...s].find(ch => !C39[ch] || ch === '*');
  if (bad) throw new Error(`Code 39 supports A–Z, 0–9, space and - . $ / + %. "${bad}" is not supported.`);
  const widths = [...`*${s}*`].map(ch => [...C39[ch]].map(e => (e === 'w' ? 3 : 1)).join('')).join('1');
  return { bars: widthsToBars(widths), text: s, quiet: 10 };
}

const TYPES = [
  ['code128', 'Code 128', code128, 'Hello-123', 'Letters, digits and symbols. Used for shipping labels and stock codes.'],
  ['ean13', 'EAN-13', ean13, '400638133393', '12 digits; the 13th (check digit) is added for you. Used on retail products worldwide.'],
  ['upca', 'UPC-A', upca, '03600029145', '11 digits; the 12th (check digit) is added for you. Used on retail products in North America.'],
  ['code39', 'Code 39', code39, 'GRIT-2026', 'A–Z, 0–9, space and - . $ / + %. Common in industry and on ID badges.'],
];

// ---- rendering ------------------------------------------------------------------------------------------
// Returns a drawing plan in modules: bars, total width, bar height, text lines.
function layout(code, o) {
  const m = o.module, h = o.height, showText = o.text;
  const fs = Math.max(10, Math.round(m * 9)); // text size in px
  const quiet = code.quiet * m;
  const shapes = code.bars.map(b => ({ x: quiet + b.x * m, w: b.w * m, h: h + (b.long && showText ? Math.round(fs * 0.6) : 0) }));
  const W = quiet * 2 + width(code.bars) * m;
  const texts = [];
  if (showText) {
    const y = h + fs + 2;
    if (code.ean) {
      const d = code.digits;
      texts.push([quiet - 2 * m, y, d[0], 'end'], [quiet + 24 * m, y, d.slice(1, 7), 'middle'], [quiet + 71 * m, y, d.slice(7), 'middle']);
    } else if (code.upc) {
      const d = code.digits;
      texts.push([quiet - 2 * m, y, d[0], 'end'], [quiet + 29 * m, y, d.slice(1, 6), 'middle'], [quiet + 66 * m, y, d.slice(6, 11), 'middle'], [W - quiet + 2 * m, y, d[11], 'start']);
    } else texts.push([W / 2, y, code.text, 'middle']);
  }
  const H = h + (showText ? fs + 6 + Math.round(fs * 0.15) : 0);
  return { shapes, W, H: Math.max(H, ...shapes.map(s => s.h)), texts, fs };
}

const FONT = 'ui-monospace, Menlo, Consolas, monospace';
function svgString(code, o) {
  const p = layout(code, o);
  const pad = o.pad;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${p.W}" height="${p.H + pad * 2}" viewBox="0 0 ${p.W} ${p.H + pad * 2}">`
    + `<rect width="100%" height="100%" fill="${o.bg}"/><g fill="${o.fg}">`
    + p.shapes.map(s => `<rect x="${s.x}" y="${pad}" width="${s.w}" height="${s.h}"/>`).join('')
    + p.texts.map(([x, y, t, a]) => `<text x="${x}" y="${y + pad}" text-anchor="${a}" font-family="${FONT}" font-size="${p.fs}">${esc(t)}</text>`).join('')
    + '</g></svg>';
}

function drawCanvas(code, o) {
  const p = layout(code, o);
  const pad = o.pad;
  const c = document.createElement('canvas');
  c.width = p.W; c.height = p.H + pad * 2;
  const ctx = c.getContext('2d');
  ctx.fillStyle = o.bg; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = o.fg;
  p.shapes.forEach(s => ctx.fillRect(s.x, pad, s.w, s.h));
  ctx.font = `${p.fs}px ${FONT}`;
  ctx.textBaseline = 'alphabetic';
  p.texts.forEach(([x, y, t, a]) => { ctx.textAlign = a === 'middle' ? 'center' : a === 'end' ? 'right' : 'left'; ctx.fillText(t, x, y + pad); });
  return c;
}

// ---- UI -------------------------------------------------------------------------------------------------
let opt = { type: 'code128', data: {}, module: 3, height: 110, text: true, fg: '#000000', bg: '#ffffff', ...store.get('barcode-gen', {}) };
if (!TYPES.some(t => t[0] === opt.type)) opt.type = 'code128';

const root = mount(`
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
    <div class="lg:col-span-6 space-y-5">
      <div class="mt-seg w-full" role="tablist" aria-label="Barcode type">
        ${TYPES.map(([k, n]) => `<button type="button" role="tab" data-type="${k}">${n}</button>`).join('')}
      </div>
      <label class="ft-field"><span>Text or number to encode</span>
        <input class="mt-input ft-out" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" data-in />
      </label>
      <p class="text-xs text-softWhite/60" data-hint></p>
      <div class="mt-well p-4 space-y-4">
        <label class="ft-field"><span>Bar width: <b class="ft-out text-softWhite" data-module-out></b></span>
          <input class="ft-range" type="range" min="1" max="8" step="1" data-k="module" />
        </label>
        <label class="ft-field"><span>Bar height: <b class="ft-out text-softWhite" data-height-out></b></span>
          <input class="ft-range" type="range" min="30" max="300" step="5" data-k="height" />
        </label>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 items-end">
          <label class="ft-field"><span>Bars</span><input class="mt-input !p-1 h-11 cursor-pointer" type="color" data-k="fg" /></label>
          <label class="ft-field"><span>Background</span><input class="mt-input !p-1 h-11 cursor-pointer" type="color" data-k="bg" /></label>
          <label class="mt-check col-span-2 sm:col-span-1"><input type="checkbox" data-k="text" /> Show text</label>
        </div>
        <p class="text-sm text-amber-300" data-warn hidden></p>
      </div>
    </div>
    <div class="lg:col-span-6 space-y-4">
      <div class="mt-well p-4 flex items-center justify-center min-h-[220px] overflow-hidden" data-preview aria-live="polite"></div>
      <p class="font-mono text-[11px] text-softWhite/60 text-center ft-out" data-meta></p>
      <div class="flex flex-wrap gap-2 justify-center" data-actions>
        <button type="button" class="mt-btn mt-btn--primary ${disabledCls}" data-png>Download PNG</button>
        <button type="button" class="mt-btn ${disabledCls}" data-svg>Download SVG</button>
      </div>
      <p class="text-xs text-softWhite/60 text-center">Print at 100% size and test-scan before printing a large batch.</p>
    </div>
  </div>`);

const input = $('[data-in]', root);
let current = null;
const typeOf = () => TYPES.find(t => t[0] === opt.type);
const opts = () => ({ module: +opt.module, height: +opt.height, text: opt.text, fg: opt.fg, bg: opt.bg, pad: +opt.module * 4 });

const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = h => { const [r, g, b] = hexRgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

function syncForm() {
  $$('[data-type]', root).forEach(b => b.setAttribute('aria-selected', String(b.dataset.type === opt.type)));
  $$('[data-k]', root).forEach(el => { if (el.type === 'checkbox') el.checked = !!opt[el.dataset.k]; else el.value = opt[el.dataset.k]; });
  const t = typeOf();
  input.value = opt.data[opt.type] ?? t[3];
  input.inputMode = opt.type === 'ean13' || opt.type === 'upca' ? 'numeric' : 'text';
  $('[data-hint]', root).textContent = t[4];
}

function render() {
  $('[data-module-out]', root).textContent = `${opt.module} px per bar`;
  $('[data-height-out]', root).textContent = `${opt.height} px`;
  const preview = $('[data-preview]', root), meta = $('[data-meta]', root), warn = $('[data-warn]', root);
  const fgL = lum(opt.fg), bgL = lum(opt.bg), ratio = (Math.max(fgL, bgL) + 0.05) / (Math.min(fgL, bgL) + 0.05);
  const msgs = [];
  if (ratio < 4) msgs.push(`Low contrast (${ratio.toFixed(1)}:1). Scanners need dark bars on a light background.`);
  else if (fgL > bgL) msgs.push('The bars are lighter than the background. Most scanners cannot read that.');
  warn.hidden = !msgs.length; warn.textContent = msgs.join(' ');

  current = null;
  $$('[data-actions] button', root).forEach(b => { b.disabled = true; });
  const t = typeOf();
  let code;
  try { code = t[2](input.value); } catch (err) {
    preview.innerHTML = `<p class="text-sm text-red-300 text-center px-4">${esc(err.message)}</p>`;
    meta.textContent = '';
    return;
  }
  current = code;
  const svg = svgString(code, opts());
  preview.innerHTML = svg.replace('<svg ', `<svg role="img" aria-label="${esc(`${t[1]} barcode for ${code.digits || code.text}`)}" style="max-width:100%;height:auto" `);
  const W = layout(code, opts()).W;
  meta.textContent = `${t[1]}${code.digits ? ` · ${code.digits}` : ''}${code.added ? ` · check digit ${code.digits.at(-1)} added` : ''} · ${W} px wide`;
  $$('[data-actions] button', root).forEach(b => { b.disabled = false; });
}

const save = () => store.set('barcode-gen', opt);
$('[role="tablist"]', root).addEventListener('click', e => {
  const b = e.target.closest('[data-type]'); if (!b) return;
  opt.type = b.dataset.type; save(); syncForm(); render();
});
input.addEventListener('input', () => { opt.data[opt.type] = input.value; save(); render(); });
root.addEventListener('input', e => {
  const el = e.target.closest('[data-k]'); if (!el) return;
  opt[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value;
  save(); render();
});

const fileBase = () => `barcode-${opt.type}-${(current.digits || current.text).replace(/[^\w-]+/g, '_').slice(0, 40)}`;
$('[data-png]', root).addEventListener('click', e => busy(e.currentTarget, 'Saving…', async () => {
  if (!current) return;
  try { download(await canvasBlob(drawCanvas(current, opts()), 'image/png'), `${fileBase()}.png`); }
  catch (err) { flash($('[data-actions]', root).parentElement, err.message); }
}));
$('[data-svg]', root).addEventListener('click', () => {
  if (!current) return;
  download(new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${svgString(current, opts())}\n`], { type: 'image/svg+xml' }), `${fileBase()}.svg`);
});

syncForm();
render();
