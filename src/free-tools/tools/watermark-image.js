// Watermark Image: put a text or logo watermark on one picture or many, in one of nine spots or tiled across, in the browser.
import { mount, dropzone, download, zip, loadImage, canvasBlob, canEncode, MIME_EXT, fmtBytes, baseName, flash, busy, store, esc, icon, $, $$ } from '../ui.js';

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'];
const LOGO_ACCEPT = 'image/png,image/webp,image/svg+xml,image/jpeg,.png,.webp,.svg,.jpg,.jpeg';
const WEBP_OK = canEncode('image/webp');
const LABEL = { 'image/jpeg': 'JPG', 'image/png': 'PNG', 'image/webp': 'WebP' };
const SPOTS = ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br'];
const SPOT_NAME = { tl: 'Top left', tc: 'Top centre', tr: 'Top right', ml: 'Middle left', mc: 'Centre', mr: 'Middle right', bl: 'Bottom left', bc: 'Bottom centre', br: 'Bottom right', tile: 'Tiled' };
const FONT = '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

const saved = store.get('img-watermark', {});
const state = {
  kind: saved.kind === 'logo' ? 'logo' : 'text',
  text: typeof saved.text === 'string' ? saved.text : '© Your Name',
  color: /^#[0-9a-f]{6}$/i.test(saved.color) ? saved.color : '#ffffff',
  shadow: saved.shadow !== false,
  pos: SPOT_NAME[saved.pos] ? saved.pos : 'br',
  size: Number.isFinite(saved.size) ? saved.size : 5,
  opacity: Number.isFinite(saved.opacity) ? saved.opacity : 70,
};
const save = () => { const { kind, text, color, shadow, pos, size, opacity } = state; store.set('img-watermark', { kind, text, color, shadow, pos, size, opacity }); };
let logo = null; // HTMLImageElement

const root = mount(`
  <div class="space-y-5">
    <div data-drop></div>
    <div class="mt-well p-4 sm:p-5 space-y-5">
      <div class="mt-seg self-start" role="tablist" aria-label="Watermark type" data-kind>
        <button type="button" role="tab" data-v="text" aria-selected="${state.kind === 'text'}">Text</button>
        <button type="button" role="tab" data-v="logo" aria-selected="${state.kind === 'logo'}">Logo</button>
      </div>
      <div data-panel="text" class="flex flex-wrap items-end gap-3">
        <label class="ft-field flex-1 min-w-[200px]"><span>Watermark text</span><input class="mt-input" type="text" maxlength="120" value="${esc(state.text)}" data-text /></label>
        <label class="ft-field w-24"><span>Colour</span><input class="mt-input !p-1 h-11 cursor-pointer" type="color" value="${state.color}" data-color /></label>
        <label class="mt-check mb-1"><input type="checkbox" data-shadow ${state.shadow ? 'checked' : ''} /> Shadow</label>
      </div>
      <div data-panel="logo" class="flex flex-wrap items-center gap-3">
        <label class="mt-btn mt-btn--sm cursor-pointer"><input type="file" class="sr-only" accept="${LOGO_ACCEPT}" data-logo /> Choose logo</label>
        <span class="text-sm text-softWhite/70" data-logo-name>A PNG with a transparent background works best.</span>
      </div>
      <div class="grid gap-5 sm:grid-cols-[auto_1fr]">
        <div class="ft-field">
          <span id="ft-pos-label">Position</span>
          <div class="flex items-start gap-3">
            <div class="grid grid-cols-3 gap-1.5 p-1.5 rounded-xl" style="background:var(--mt-bg-lo)" role="radiogroup" aria-labelledby="ft-pos-label" data-pos>
              ${SPOTS.map(s => `<button type="button" role="radio" class="w-9 h-9 rounded-lg border flex items-center justify-center" data-v="${s}" aria-checked="${state.pos === s}" aria-label="${SPOT_NAME[s]}"><span class="w-2.5 h-2.5 rounded-full pointer-events-none"></span></button>`).join('')}
            </div>
            <button type="button" class="mt-btn mt-btn--sm" role="radio" data-tile aria-checked="${state.pos === 'tile'}">Tiled</button>
          </div>
        </div>
        <div class="space-y-4">
          <label class="ft-field"><span>Size <b class="text-industrialLime ft-out" data-sizev></b></span><input type="range" class="ft-range mt-2" min="2" max="40" step="1" value="${state.size}" data-size /></label>
          <label class="ft-field"><span>Opacity <b class="text-industrialLime ft-out" data-opv></b></span><input type="range" class="ft-range mt-2" min="5" max="100" step="1" value="${state.opacity}" data-op /></label>
        </div>
      </div>
    </div>
    <div data-work hidden class="space-y-4">
      <div class="mt-well p-2 sm:p-3 flex justify-center"><canvas class="block max-w-full h-auto rounded" style="max-height:60vh" data-preview aria-label="Preview of the first image with the watermark"></canvas></div>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-softWhite/70 ft-out" data-sum aria-live="polite"></p>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="mt-btn mt-btn--sm" data-add>Add more</button>
          <button type="button" class="mt-btn mt-btn--sm" data-clear>Clear all</button>
          <button type="button" class="mt-btn mt-btn--primary mt-btn--sm" data-all>${icon('i-down')} Download all</button>
        </div>
      </div>
      <ul class="space-y-2" data-list></ul>
    </div>
  </div>`);

const work = $('[data-work]', root), list = $('[data-list]', root), sum = $('[data-sum]', root), allBtn = $('[data-all]', root), preview = $('[data-preview]', root);
const dz = dropzone($('[data-drop]', root), { accept: ACCEPT, label: 'Add images', hint: 'JPG, PNG, WebP, GIF or BMP', onFiles: add });

const outMime = type => {
  const m = ['image/jpeg', 'image/png', 'image/webp'].includes(type) ? type : 'image/png';
  return m === 'image/webp' && !WEBP_OK ? 'image/png' : m;
};

// ---- Drawing ----------------------------------------------------------------------------------------
// Size is a share of the picture's width: the text height for text, the logo width for a logo.
function stamp(ctx, W, H) {
  const s = state, short = Math.min(W, H), pad = Math.round(short * 0.03);
  let mw, mh, paint;
  if (s.kind === 'logo') {
    if (!logo) return;
    const lw = logo.naturalWidth || 300, lh = logo.naturalHeight || 300;
    mw = Math.max(1, W * s.size / 100 * 2.5); mh = mw * lh / lw;
    paint = (x, y) => ctx.drawImage(logo, x, y, mw, mh);
  } else {
    const text = s.text.trim(); if (!text) return;
    const px = Math.max(8, Math.round(W * s.size / 100));
    ctx.font = `700 ${px}px ${FONT}`;
    mw = ctx.measureText(text).width; mh = px;
    paint = (x, y) => {
      ctx.font = `700 ${px}px ${FONT}`; ctx.textBaseline = 'middle'; ctx.fillStyle = s.color;
      if (s.shadow) { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = px * 0.18; ctx.shadowOffsetY = px * 0.05; }
      ctx.fillText(text, x, y + mh / 2);
      ctx.shadowColor = 'transparent';
    };
  }
  ctx.save();
  ctx.globalAlpha = s.opacity / 100;
  if (s.pos === 'tile') {
    ctx.translate(W / 2, H / 2); ctx.rotate(-Math.PI / 6);
    const gx = mw + Math.max(mw * 0.6, short * 0.08), gy = mh + Math.max(mh * 2, short * 0.1), R = Math.hypot(W, H) / 2;
    for (let y = -R, row = 0; y < R; y += gy, row++) for (let x = -R - (row % 2 ? gx / 2 : 0); x < R; x += gx) paint(x, y);
  } else {
    const col = s.pos[1], line = s.pos[0];
    const x = col === 'l' ? pad : col === 'c' ? (W - mw) / 2 : W - mw - pad;
    const y = line === 't' ? pad : line === 'm' ? (H - mh) / 2 : H - mh - pad;
    paint(x, y);
  }
  ctx.restore();
}

function render(img, maxSide, bg) {
  const iw = img.naturalWidth, ih = img.naturalHeight, k = Math.min(1, maxSide / Math.max(iw, ih));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(iw * k), height: Math.round(ih * k) });
  const ctx = c.getContext('2d');
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height); }
  ctx.drawImage(img, 0, 0, c.width, c.height);
  stamp(ctx, c.width, c.height);
  return c;
}

// ---- Options -------------------------------------------------------------------------------------------
function syncOptions() {
  $$('[data-panel]', root).forEach(p => { p.hidden = p.dataset.panel !== state.kind; });
  $$('[data-pos] button', root).forEach(b => {
    const on = b.dataset.v === state.pos;
    b.setAttribute('aria-checked', String(on));
    b.style.borderColor = on ? 'rgb(var(--c-lime))' : 'var(--mt-rim)';
    b.firstElementChild.style.background = on ? 'rgb(var(--c-lime))' : 'var(--mt-sub)';
  });
  const tile = $('[data-tile]', root);
  tile.setAttribute('aria-checked', String(state.pos === 'tile'));
  tile.classList.toggle('mt-btn--primary', state.pos === 'tile');
  $('[data-sizev]', root).textContent = `${state.size}%`;
  $('[data-opv]', root).textContent = `${state.opacity}%`;
  save();
}
let timer = 0;
const changed = () => { syncOptions(); drawPreview(); clearTimeout(timer); timer = setTimeout(run, 350); };

$('[data-kind]', root).addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  $$('button', b.parentElement).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  state.kind = b.dataset.v; changed();
});
$('[data-pos]', root).addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) { state.pos = b.dataset.v; changed(); } });
$('[data-tile]', root).addEventListener('click', () => { state.pos = 'tile'; changed(); });
$('[data-text]', root).addEventListener('input', e => { state.text = e.target.value; changed(); });
$('[data-color]', root).addEventListener('input', e => { state.color = e.target.value; changed(); });
$('[data-shadow]', root).addEventListener('change', e => { state.shadow = e.target.checked; changed(); });
$('[data-size]', root).addEventListener('input', e => { state.size = +e.target.value; changed(); });
$('[data-op]', root).addEventListener('input', e => { state.opacity = +e.target.value; changed(); });
$('[data-logo]', root).addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try { logo = await loadImage(f); $('[data-logo-name]', root).textContent = f.name; }
  catch { flash($('[data-panel="logo"]', root), 'This logo could not be opened. Try a PNG or SVG file.'); return; }
  changed();
});

// ---- Batch -------------------------------------------------------------------------------------------
let items = [], seq = 0, gen = 0, first = null;

async function drawPreview() {
  const it = items[0];
  if (!it) return;
  if (!first || first.id !== it.id) { try { first = { id: it.id, img: await loadImage(it.file) }; } catch { return; } }
  const c = render(first.img, 1400, null);
  preview.width = c.width; preview.height = c.height;
  preview.getContext('2d').drawImage(c, 0, 0);
}

function add(files) {
  for (const file of files) items.push({ id: ++seq, file, thumb: URL.createObjectURL(file), key: '', out: null, err: '' });
  drawPreview();
  run();
}
function remove(id) { const it = items.find(i => i.id === id); if (!it) return; URL.revokeObjectURL(it.thumb); items = items.filter(i => i !== it); drawPreview(); renderList(); }
function clearAll() { items.forEach(i => URL.revokeObjectURL(i.thumb)); items = []; first = null; gen++; renderList(); }

async function run() {
  const g = ++gen, key = JSON.stringify(state) + (logo ? logo.src : '');
  for (const it of items) if (it.key !== key) it.out = null;
  renderList();
  for (const it of items.slice()) {
    if (it.key === key) continue;
    let out = null, err = '';
    try {
      const img = await loadImage(it.file).catch(() => { throw new Error('This image could not be opened. It may be damaged or in a format your browser cannot read.'); });
      const mime = outMime(it.file.type);
      const c = render(img, 16384, mime === 'image/jpeg' ? '#ffffff' : null);
      out = { blob: await canvasBlob(c, mime, mime === 'image/png' ? undefined : 0.92), mime, name: `${baseName(it.file.name)}-watermarked.${MIME_EXT[mime]}` };
    } catch (e) { err = e?.message || 'Could not watermark this image.'; }
    if (g !== gen) return;
    if (!items.includes(it)) continue;
    Object.assign(it, { out, err, key });
    renderList();
  }
}

function row(it) {
  const meta = it.err ? `<span class="text-red-300">${esc(it.err)}</span>`
    : !it.out ? `<span class="text-softWhite/60">${fmtBytes(it.file.size)} · Working…</span>`
    : `<span class="text-softWhite/70">${fmtBytes(it.out.blob.size)} · ${LABEL[it.out.mime]}</span>`;
  return `
    <li class="mt-row !py-2.5 gap-3">
      <img src="${it.thumb}" alt="" class="w-12 h-12 object-cover rounded-md shrink-0" />
      <span class="min-w-0 flex-1"><span class="block text-sm text-softWhite truncate">${esc(it.file.name)}</span><span class="block font-mono text-[11px] ft-out">${meta}</span></span>
      <button type="button" class="mt-btn mt-btn--sm" data-dl="${it.id}" ${it.out ? '' : 'disabled'} aria-label="Download ${esc(it.file.name)}">${icon('i-down')}<span class="hidden sm:inline">Download</span></button>
      <button type="button" class="mt-btn mt-btn--sm !px-2" data-del="${it.id}" aria-label="Remove ${esc(it.file.name)}">${icon('i-close')}</button>
    </li>`;
}
function renderList() {
  work.hidden = !items.length;
  list.innerHTML = items.map(row).join('');
  const done = items.filter(i => i.out), pending = items.filter(i => !i.out && !i.err).length, n = items.length;
  allBtn.disabled = !done.length || pending > 0;
  sum.textContent = n ? `${n} image${n === 1 ? '' : 's'}${pending ? ` · working…` : ` · ${done.length} ready`}` : '';
}
function uniqueNames(files) {
  const seen = new Map();
  return files.map(f => {
    const k = f.name.toLowerCase(), n = seen.get(k) || 0;
    seen.set(k, n + 1);
    return n ? { ...f, name: f.name.replace(/(\.[^.]+)?$/, m => ` (${n + 1})${m}`) } : f;
  });
}

list.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.del) remove(+b.dataset.del);
  else if (b.dataset.dl) { const it = items.find(i => i.id === +b.dataset.dl); if (it?.out) download(it.out.blob, it.out.name); }
});
$('[data-clear]', root).addEventListener('click', clearAll);
$('[data-add]', root).addEventListener('click', () => dz.open());
allBtn.addEventListener('click', () => busy(allBtn, 'Preparing…', async () => {
  const done = items.filter(i => i.out);
  if (!done.length) return;
  if (done.length === 1) { download(done[0].out.blob, done[0].out.name); return; }
  try { download(await zip(uniqueNames(done.map(i => ({ name: i.out.name, data: i.out.blob })))), 'watermarked-images.zip'); }
  catch { flash(work, 'Could not build the ZIP file. Try downloading the images one by one.'); }
}));

syncOptions();
renderList();
