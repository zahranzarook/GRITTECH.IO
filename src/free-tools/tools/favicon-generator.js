// Favicon Generator: from an image, or a letter or emoji on a coloured background, make favicon.ico (16, 32, 48),
// PNG icons for Apple and Android, a site.webmanifest and the HTML to paste, all in one ZIP. Runs in the browser.
import { mount, dropzone, download, zip, loadImage, canvasBlob, copyText, flash, busy, store, esc, icon, $, $$ } from '../ui.js';

const ACCEPT = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/gif', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.gif'];
const FONTS = {
  sans: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
};
const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';
const hex6 = v => /^#[0-9a-f]{6}$/i.test(v);

const saved = store.get('favicon', {});
const state = {
  src: saved.src === 'image' ? 'image' : 'text',
  text: typeof saved.text === 'string' ? saved.text : 'G',
  font: FONTS[saved.font] ? saved.font : 'sans',
  fg: hex6(saved.fg) ? saved.fg : '#ffffff',
  bg: hex6(saved.bg) ? saved.bg : '#2563eb',
  fill: saved.fill === false ? false : true, // background colour on (text always has one)
  shape: ['square', 'rounded', 'circle'].includes(saved.shape) ? saved.shape : 'rounded',
  pad: Number.isFinite(saved.pad) ? saved.pad : 8,
  name: typeof saved.name === 'string' ? saved.name : 'My Website',
};
const save = () => store.set('favicon', state);
let srcImg = null;

const seg = (name, label, opts, value) => `
  <div class="mt-seg self-start" role="tablist" aria-label="${label}" data-seg="${name}">
    ${opts.map(([v, l]) => `<button type="button" role="tab" data-v="${v}" aria-selected="${v === value}">${l}</button>`).join('')}
  </div>`;
const PREVIEW = [16, 32, 48, 180, 192];

const root = mount(`
  <div class="space-y-5">
    ${seg('src', 'Make the icon from', [['text', 'Text or emoji'], ['image', 'Image']], state.src)}
    <div data-panel="image"><div data-drop></div></div>
    <div class="mt-well p-4 sm:p-5 space-y-5">
      <div data-panel="text" class="flex flex-wrap items-end gap-3">
        <label class="ft-field w-28"><span>Text</span><input class="mt-input" type="text" maxlength="3" value="${esc(state.text)}" data-text /></label>
        <label class="ft-field w-24"><span>Text colour</span><input class="mt-input !p-1 h-11 cursor-pointer" type="color" value="${state.fg}" data-fg /></label>
        <div class="ft-field"><span id="ft-font-label">Font</span>${seg('font', 'Font', [['sans', 'Sans'], ['serif', 'Serif'], ['mono', 'Mono']], state.font).replace('aria-label="Font"', 'aria-labelledby="ft-font-label"')}</div>
      </div>
      <div class="flex flex-wrap items-end gap-3">
        <label class="ft-field w-24"><span>Background</span><input class="mt-input !p-1 h-11 cursor-pointer" type="color" value="${state.bg}" data-bg /></label>
        <label class="mt-check mb-1" data-fill-wrap><input type="checkbox" data-fill ${state.fill ? 'checked' : ''} /> Fill background</label>
        <div class="ft-field"><span id="ft-shape-label">Shape</span>${seg('shape', 'Shape', [['square', 'Square'], ['rounded', 'Rounded'], ['circle', 'Circle']], state.shape).replace('aria-label="Shape"', 'aria-labelledby="ft-shape-label"')}</div>
      </div>
      <div class="grid gap-5 sm:grid-cols-2">
        <label class="ft-field"><span>Padding <b class="text-industrialLime ft-out" data-padv></b></span><input type="range" class="ft-range mt-2" min="0" max="30" step="1" value="${state.pad}" data-pad /></label>
        <label class="ft-field"><span>Site name (for the manifest)</span><input class="mt-input" type="text" maxlength="60" value="${esc(state.name)}" data-name /></label>
      </div>
    </div>
    <div class="mt-well p-4 sm:p-5 space-y-4">
      <p class="mt-label">Preview</p>
      <div class="flex flex-wrap items-end gap-4" data-previews>
        ${PREVIEW.map(s => `<figure class="flex flex-col items-center gap-1.5"><canvas width="${s}" height="${s}" style="width:${Math.min(s, 96)}px;height:${Math.min(s, 96)}px;image-rendering:${s < 64 ? 'pixelated' : 'auto'};background:repeating-conic-gradient(#cfcfcf 0 25%,#f4f4f4 0 50%) 0 0/10px 10px" class="rounded" data-pv="${s}"></canvas><figcaption class="ft-out text-[11px] text-softWhite/60">${s}×${s}</figcaption></figure>`).join('')}
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="mt-btn mt-btn--primary" data-zip>${icon('i-down')} Download favicon ZIP</button>
      </div>
      <p class="text-sm text-softWhite/70">The ZIP has favicon.ico (16, 32 and 48 px), favicon-16x16.png, favicon-32x32.png, apple-touch-icon.png (180), android-chrome-192x192.png, android-chrome-512x512.png, site.webmanifest and the HTML below as a text file.</p>
    </div>
    <div class="space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="font-display font-bold text-softWhite text-base sm:text-lg">Paste this in your page's &lt;head&gt;</h2>
        <button type="button" class="mt-btn mt-btn--sm" data-copy>Copy HTML</button>
      </div>
      <pre class="mt-well p-4 ft-code !resize-none text-softWhite/80 overflow-x-auto text-xs" data-html></pre>
    </div>
  </div>`);

dropzone($('[data-drop]', root), { accept: ACCEPT, multiple: false, label: 'Choose an image', hint: 'PNG, SVG, JPG or WebP, square works best', onFiles: async ([f]) => {
  try { srcImg = await loadImage(f); } catch { flash($('[data-drop]', root), 'This image could not be opened. Try a PNG, SVG or JPG file.'); return; }
  $('[data-drop] .ft-drop span.text-lg', root).textContent = f.name;
  draw();
} });

const HTML = `<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">`;
$('[data-html]', root).textContent = HTML;

// ---- Drawing: one 512 px master, then each size is stepped down from it for a sharp result -----------------
function shapePath(ctx, s) {
  ctx.beginPath();
  if (state.shape === 'circle') ctx.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2);
  else if (state.shape === 'rounded' && ctx.roundRect) ctx.roundRect(0, 0, s, s, s * 0.2);
  else ctx.rect(0, 0, s, s);
}
// solid: fill transparent areas (Apple icons are shown on black otherwise), and use a full square.
function master(solid = false) {
  const S = 512, c = Object.assign(document.createElement('canvas'), { width: S, height: S }), ctx = c.getContext('2d');
  const hasBg = state.src === 'text' || state.fill;
  if (solid) { ctx.fillStyle = hasBg ? state.bg : '#ffffff'; ctx.fillRect(0, 0, S, S); }
  else if (hasBg) { ctx.fillStyle = state.bg; shapePath(ctx, S); ctx.fill(); }
  const inner = S * (1 - 2 * state.pad / 100);
  if (state.src === 'image') {
    if (!srcImg) return c;
    const w = srcImg.naturalWidth || S, h = srcImg.naturalHeight || S, k = Math.min(inner / w, inner / h);
    ctx.save();
    if (!solid && hasBg) { shapePath(ctx, S); ctx.clip(); }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(srcImg, (S - w * k) / 2, (S - h * k) / 2, w * k, h * k);
    ctx.restore();
  } else {
    const t = state.text.trim(); if (!t) return c;
    const fam = `${FONTS[state.font]}, ${EMOJI}`;
    ctx.font = `700 100px ${fam}`;
    const m = ctx.measureText(t), tw = m.width, th = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) || 72;
    const px = Math.min(inner * 0.86 / (tw / 100), inner * 0.78 / (th / 100));
    ctx.font = `700 ${px}px ${fam}`;
    const mm = ctx.measureText(t);
    ctx.fillStyle = state.fg; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(t, S / 2, S / 2 + (mm.actualBoundingBoxAscent - mm.actualBoundingBoxDescent) / 2);
  }
  return c;
}
function scaled(src, s) {
  let cur = src;
  while (cur.width / 2 >= s) {
    const n = Object.assign(document.createElement('canvas'), { width: cur.width / 2, height: cur.height / 2 });
    const x = n.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, n.width, n.height);
    cur = n;
  }
  if (cur.width === s) return cur;
  const out = Object.assign(document.createElement('canvas'), { width: s, height: s });
  const x = out.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, s, s);
  return out;
}

function draw() {
  const m = master(), solid = master(true);
  $$('[data-pv]', root).forEach(cv => {
    const s = +cv.dataset.pv, ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, s, s);
    ctx.drawImage(scaled(s === 180 ? solid : m, s), 0, 0);
  });
}

const pngBytes = async c => new Uint8Array(await (await canvasBlob(c, 'image/png')).arrayBuffer());
// .ico holding PNG images (supported by every current browser and Windows Vista onwards).
function ico(pngs) {
  const head = new DataView(new ArrayBuffer(6 + 16 * pngs.length));
  head.setUint16(2, 1, true); head.setUint16(4, pngs.length, true);
  let off = head.byteLength;
  pngs.forEach(([s, bytes], i) => {
    const e = 6 + i * 16;
    head.setUint8(e, s >= 256 ? 0 : s); head.setUint8(e + 1, s >= 256 ? 0 : s);
    head.setUint16(e + 4, 1, true); head.setUint16(e + 6, 32, true);
    head.setUint32(e + 8, bytes.length, true); head.setUint32(e + 12, off, true);
    off += bytes.length;
  });
  return new Blob([head.buffer, ...pngs.map(p => p[1])], { type: 'image/x-icon' });
}

const zipBtn = $('[data-zip]', root);
zipBtn.addEventListener('click', () => busy(zipBtn, 'Preparing…', async () => {
  if (state.src === 'image' && !srcImg) { flash(zipBtn.parentElement, 'Choose an image first.'); return; }
  if (state.src === 'text' && !state.text.trim()) { flash(zipBtn.parentElement, 'Type a letter or emoji first.'); return; }
  try {
    const m = master(), solid = master(true);
    const p = {};
    for (const s of [16, 32, 48, 192, 512]) p[s] = await pngBytes(scaled(m, s));
    const apple = await pngBytes(scaled(solid, 180));
    const name = state.name.trim() || 'My Website';
    const manifest = JSON.stringify({
      name, short_name: name.slice(0, 12),
      icons: [{ src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' }, { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' }],
      theme_color: state.src === 'text' || state.fill ? state.bg : '#ffffff', background_color: '#ffffff', display: 'standalone',
    }, null, 2);
    const files = [
      { name: 'favicon.ico', data: ico([[16, p[16]], [32, p[32]], [48, p[48]]]) },
      { name: 'favicon-16x16.png', data: p[16] }, { name: 'favicon-32x32.png', data: p[32] },
      { name: 'apple-touch-icon.png', data: apple },
      { name: 'android-chrome-192x192.png', data: p[192] }, { name: 'android-chrome-512x512.png', data: p[512] },
      { name: 'site.webmanifest', data: new TextEncoder().encode(manifest) },
      { name: 'favicon-html.txt', data: new TextEncoder().encode(`${HTML}\n`) },
    ];
    download(await zip(files), 'favicon.zip');
  } catch (err) { flash(zipBtn.parentElement, err?.message || 'Could not make the favicons.'); }
}));
$('[data-copy]', root).addEventListener('click', e => copyText(HTML, e.currentTarget));

// ---- Options ----------------------------------------------------------------------------------------
function sync() {
  $$('[data-panel]', root).forEach(p => { p.hidden = p.dataset.panel !== state.src; });
  $('[data-fill-wrap]', root).hidden = state.src === 'text';
  $('[data-padv]', root).textContent = `${state.pad}%`;
  save();
  draw();
}
root.addEventListener('click', e => {
  const b = e.target.closest('[data-seg] button[data-v]'); if (!b) return;
  const segEl = b.closest('[data-seg]');
  $$('button', segEl).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  state[segEl.dataset.seg] = b.dataset.v;
  sync();
});
$('[data-text]', root).addEventListener('input', e => { state.text = e.target.value; sync(); });
$('[data-fg]', root).addEventListener('input', e => { state.fg = e.target.value; sync(); });
$('[data-bg]', root).addEventListener('input', e => { state.bg = e.target.value; sync(); });
$('[data-fill]', root).addEventListener('change', e => { state.fill = e.target.checked; sync(); });
$('[data-pad]', root).addEventListener('input', e => { state.pad = +e.target.value; sync(); });
$('[data-name]', root).addEventListener('input', e => { state.name = e.target.value; save(); });

sync();
if (document.fonts?.ready) document.fonts.ready.then(draw);
