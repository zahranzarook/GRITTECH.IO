// Resize Image: change image dimensions by pixels, percent or a preset, in the browser.
import { mount, dropzone, download, zip, loadImage, canvasBlob, canEncode, MIME_EXT, fmtBytes, baseName, flash, busy, store, esc, icon, $, $$ } from '../ui.js';

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'];
const WEBP_OK = canEncode('image/webp');
const FORMATS = [['original', 'Original'], ['jpeg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']];
const LABEL = { 'image/jpeg': 'JPG', 'image/png': 'PNG', 'image/webp': 'WebP' };
const MAX_SIDE = 16384;
// Fixed presets crop to fill the frame from the centre; "web" has no height: it keeps the ratio and never enlarges unless asked.
const PRESETS = {
  'ig-post': { name: 'Instagram post', w: 1080, h: 1080 },
  'ig-story': { name: 'Instagram story', w: 1080, h: 1920 },
  'yt-thumb': { name: 'YouTube thumbnail', w: 1280, h: 720 },
  'fb-cover': { name: 'Facebook cover', w: 820, h: 312 },
  web: { name: 'Web image, 1920 wide', w: 1920, h: 0 },
};

const saved = store.get('img-resize', {});
const state = {
  mode: ['px', 'pct', 'preset'].includes(saved.mode) ? saved.mode : 'px',
  keep: saved.keep !== false,
  lead: 'w',
  pct: Number.isFinite(saved.pct) ? saved.pct : 50,
  preset: PRESETS[saved.preset] ? saved.preset : 'ig-post',
  up: false,
  fmt: FORMATS.some(f => f[0] === saved.fmt) ? saved.fmt : 'original',
  q: Number.isFinite(saved.q) ? Math.min(100, Math.max(10, saved.q)) : 90,
};
const save = () => store.set('img-resize', { mode: state.mode, keep: state.keep, pct: state.pct, preset: state.preset, fmt: state.fmt, q: state.q });

const seg = (name, label, opts, value) => `
  <div class="mt-seg self-start" role="tablist" aria-label="${label}" data-seg="${name}">
    ${opts.map(([v, l]) => `<button type="button" role="tab" data-v="${v}" aria-selected="${v === value}">${l}</button>`).join('')}
  </div>`;

const root = mount(`
  <div class="space-y-5">
    <div data-drop></div>
    <div class="mt-well p-4 sm:p-5 space-y-5">
      ${seg('mode', 'Resize by', [['px', 'Pixels'], ['pct', 'Percent'], ['preset', 'Preset']], state.mode)}
      <div data-panel="px">
        <div class="grid gap-4 grid-cols-2 sm:grid-cols-[1fr_1fr_auto] items-end">
          <label class="ft-field"><span>Width (px)</span><input class="mt-input" type="text" inputmode="numeric" autocomplete="off" data-w /></label>
          <label class="ft-field"><span>Height (px)</span><input class="mt-input" type="text" inputmode="numeric" autocomplete="off" data-h /></label>
          <label class="mt-check col-span-2 sm:col-span-1 sm:mb-1.5"><input type="checkbox" data-keep ${state.keep ? 'checked' : ''} /> Keep proportions</label>
        </div>
      </div>
      <div data-panel="pct">
        <div class="grid gap-4 sm:grid-cols-[160px_1fr] items-end">
          <label class="ft-field"><span>Scale (%)</span><input class="mt-input" type="text" inputmode="decimal" autocomplete="off" value="${state.pct}" data-pct /></label>
          <label class="ft-field"><span>Quick scale</span><input type="range" class="ft-range mb-3" min="5" max="200" step="5" value="${Math.min(200, Math.max(5, state.pct))}" data-pct-range /></label>
        </div>
      </div>
      <div data-panel="preset">
        <div class="grid gap-4 sm:grid-cols-2 items-end">
          <label class="ft-field"><span>Preset</span>
            <select class="mt-input" data-preset>
              ${Object.entries(PRESETS).map(([k, p]) => `<option value="${k}" ${k === state.preset ? 'selected' : ''}>${p.name} · ${p.h ? `${p.w}×${p.h}` : `${p.w} px wide`}</option>`).join('')}
            </select>
          </label>
          <div data-up-wrap><label class="mt-check sm:mb-1.5"><input type="checkbox" data-up /> Enlarge images narrower than 1920 px</label></div>
        </div>
      </div>
      <div class="grid gap-5 sm:grid-cols-2 pt-1">
        <div class="ft-field"><span id="ft-fmt-label">Output format</span>${seg('fmt', 'Output format', FORMATS, state.fmt).replace('aria-label="Output format"', 'aria-labelledby="ft-fmt-label"')}</div>
        <label class="ft-field" data-q-wrap>
          <span>Quality <b class="text-industrialLime ft-out" data-qv>${state.q}%</b></span>
          <input type="range" class="ft-range mt-2" min="10" max="100" step="1" value="${state.q}" data-q />
        </label>
      </div>
      <p class="text-sm text-softWhite/70" data-note aria-live="polite"></p>
    </div>
    <div data-work hidden>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-softWhite/70 ft-out" data-sum aria-live="polite"></p>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="mt-btn mt-btn--sm" data-add>Add more</button>
          <button type="button" class="mt-btn mt-btn--sm" data-clear>Clear all</button>
          <button type="button" class="mt-btn mt-btn--primary mt-btn--sm" data-all>${icon('i-down')} Download all</button>
        </div>
      </div>
      <ul class="space-y-2 mt-4" data-list></ul>
    </div>
  </div>`);

const work = $('[data-work]', root), list = $('[data-list]', root), sum = $('[data-sum]', root), allBtn = $('[data-all]', root);
const wIn = $('[data-w]', root), hIn = $('[data-h]', root), pctIn = $('[data-pct]', root), pctRange = $('[data-pct-range]', root);
const qInput = $('[data-q]', root);

const dz = dropzone($('[data-drop]', root), {
  accept: ACCEPT, label: 'Add images', hint: 'JPG, PNG, WebP, GIF or BMP', onFiles: add,
});

// ---- Options -------------------------------------------------------------------
const int = s => { const t = String(s).replace(/[\s,]/g, ''); return /^\d+$/.test(t) ? +t : NaN; };
const posNum = s => { const n = Number(String(s).replace(/[\s%]/g, '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : NaN; };

function outMime(fileType) {
  let fmt = state.fmt;
  if (fmt === 'original') fmt = { 'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp' }[fileType] || 'png';
  return fmt === 'webp' && !WEBP_OK ? 'image/jpeg' : `image/${fmt}`;
}

// Options for this run, or { invalid } with a message when the user has not typed a usable size yet.
function opts() {
  const o = { mode: state.mode, fmt: state.fmt, q: state.q };
  if (state.mode === 'px') {
    const w = int(wIn.value), h = int(hIn.value), has = Number.isFinite;
    o.keep = state.keep;
    // Keep proportions: one side drives (the one typed last); otherwise each typed side is used as is.
    const given = state.keep
      ? ((state.lead === 'w' ? has(w) : !has(h)) ? { w } : { h })
      : { ...(has(w) ? { w } : {}), ...(has(h) ? { h } : {}) };
    const vals = Object.values(given).filter(has);
    if (!vals.length) return { invalid: state.keep ? 'Type a width or a height in pixels.' : 'Type a width, a height or both in pixels.' };
    if (vals.some(v => v < 1)) return { invalid: 'Width and height must be at least 1 px.' };
    if (vals.some(v => v > MAX_SIDE)) return { invalid: `The largest size is ${MAX_SIDE.toLocaleString()} px per side.` };
    o.w = has(given.w) ? given.w : 0;
    o.h = has(given.h) ? given.h : 0;
  } else if (state.mode === 'pct') {
    const p = posNum(pctIn.value);
    if (!Number.isFinite(p)) return { invalid: 'Type a percentage above 0, for example 50.' };
    if (p > 1000) return { invalid: 'The largest scale is 1000%.' };
    o.pct = p;
  } else {
    o.preset = state.preset;
    o.up = state.up;
  }
  return o;
}

const r = x => Math.max(1, Math.round(x));
// Output size (and source crop) for one image.
function target(iw, ih, o) {
  if (o.mode === 'pct') return { w: r(iw * o.pct / 100), h: r(ih * o.pct / 100) };
  if (o.mode === 'preset') {
    const p = PRESETS[o.preset];
    if (!p.h) { const w = o.up ? p.w : Math.min(p.w, iw); return { w, h: r(ih * w / iw) }; }
    const s = Math.max(p.w / iw, p.h / ih), sw = p.w / s, sh = p.h / s;
    return { w: p.w, h: p.h, sx: (iw - sw) / 2, sy: (ih - sh) / 2, sw, sh };
  }
  if (o.keep) return o.w ? { w: o.w, h: r(ih * o.w / iw) } : { w: r(iw * o.h / ih), h: o.h };
  return { w: o.w || iw, h: o.h || ih };
}

// Draw a region of the image at w×h. Big reductions go in halving steps, which keeps the result sharp.
function draw(img, { sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight, w, h, bg }) {
  let src = img;
  while (sw / 2 >= w && sh / 2 >= h && sw >= 4 && sh >= 4) {
    const c = document.createElement('canvas');
    c.width = Math.round(sw / 2); c.height = Math.round(sh / 2);
    const x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
    src = c; sx = 0; sy = 0; sw = c.width; sh = c.height;
  }
  const out = document.createElement('canvas');
  out.width = w; out.height = h;
  const ctx = out.getContext('2d');
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
  return out;
}

function syncOptions() {
  $$('[data-panel]', root).forEach(p => { p.hidden = p.dataset.panel !== state.mode; });
  $('[data-up-wrap]', root).hidden = state.preset !== 'web';
  const mimes = new Set(items.length ? items.map(i => outMime(i.file.type)) : [outMime('image/png')]);
  const lossless = [...mimes].every(m => m === 'image/png');
  qInput.disabled = lossless;
  $('[data-q-wrap]', root).classList.toggle('opacity-50', lossless);
  $('[data-qv]', root).textContent = `${state.q}%`;
  const notes = [];
  if (state.mode === 'preset') notes.push(PRESETS[state.preset].h
    ? 'Fixed sizes crop to fill the frame from the centre, so nothing is stretched.'
    : 'Keeps the proportions. Smaller images keep their size unless you tick Enlarge.');
  if (state.mode === 'px' && state.keep && items.length > 1) notes.push('With Keep proportions on, each image keeps its own shape: the size you typed last is used and the other side follows.');
  if (state.mode === 'px' && !state.keep) notes.push('Keep proportions is off, so the image is stretched to exactly this size.');
  if (state.fmt === 'original') notes.push('GIF and BMP files are saved as PNG.');
  if (!WEBP_OK && (state.fmt === 'webp' || (state.fmt === 'original' && items.some(i => i.file.type === 'image/webp')))) notes.push('This browser cannot save WebP files, so those images will be saved as JPG instead.');
  if (mimes.has('image/jpeg')) notes.push('In JPG, see-through areas become white.');
  const o = opts();
  $('[data-note]', root).innerHTML = [o.invalid && items.length ? `<span class="text-industrialLime">${esc(o.invalid)}</span>` : '', ...notes.map(esc)].filter(Boolean).join(' ');
  save();
}

// With Keep proportions on, fill the other box from the first image's shape.
function syncDerived() {
  const first = items.find(i => i.iw);
  wIn.placeholder = first ? String(first.iw) : 'e.g. 1080';
  hIn.placeholder = first ? String(first.ih) : 'e.g. 720';
  if (!state.keep || !first) return;
  if (state.lead === 'w') { const w = int(wIn.value); hIn.value = Number.isFinite(w) && w > 0 ? String(r(first.ih * w / first.iw)) : ''; }
  else { const h = int(hIn.value); wIn.value = Number.isFinite(h) && h > 0 ? String(r(first.iw * h / first.ih)) : ''; }
}

let timer = 0;
const later = () => { clearTimeout(timer); timer = setTimeout(run, 300); };
const changed = (debounce = true) => { syncOptions(); debounce ? later() : run(); };

root.addEventListener('click', e => {
  const b = e.target.closest('[data-seg] button[data-v]'); if (!b) return;
  const segEl = b.closest('[data-seg]');
  $$('button', segEl).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  state[segEl.dataset.seg] = b.dataset.v;
  changed(false);
});
wIn.addEventListener('input', () => { state.lead = 'w'; syncDerived(); changed(); });
hIn.addEventListener('input', () => { state.lead = 'h'; syncDerived(); changed(); });
$('[data-keep]', root).addEventListener('change', e => { state.keep = e.target.checked; syncDerived(); changed(false); });
pctIn.addEventListener('input', () => {
  const p = posNum(pctIn.value);
  if (Number.isFinite(p)) { state.pct = p; pctRange.value = String(Math.min(200, Math.max(5, p))); }
  changed();
});
pctRange.addEventListener('input', () => { state.pct = +pctRange.value; pctIn.value = pctRange.value; changed(); });
$('[data-preset]', root).addEventListener('change', e => { state.preset = e.target.value; changed(false); });
$('[data-up]', root).addEventListener('change', e => { state.up = e.target.checked; changed(false); });
qInput.addEventListener('input', () => { state.q = +qInput.value; changed(); });

// ---- Batch ---------------------------------------------------------------------
let items = [], seq = 0, gen = 0;

function add(files) {
  for (const file of files) items.push({ id: ++seq, file, thumb: URL.createObjectURL(file), key: '', out: null, err: '' });
  syncOptions();
  run();
}
function remove(id) {
  const it = items.find(i => i.id === id); if (!it) return;
  URL.revokeObjectURL(it.thumb);
  items = items.filter(i => i !== it);
  syncOptions();
  render();
}
function clearAll() {
  items.forEach(i => URL.revokeObjectURL(i.thumb));
  items = [];
  gen++;
  syncOptions();
  render();
}

async function processOne(it, o) {
  const img = await loadImage(it.file).catch(() => { throw new Error('This image could not be opened. It may be damaged or in a format your browser cannot read.'); });
  const iw = img.naturalWidth, ih = img.naturalHeight;
  it.iw = iw; it.ih = ih;
  const t = target(iw, ih, o);
  if (t.w > MAX_SIDE || t.h > MAX_SIDE) throw new Error(`That would be ${t.w.toLocaleString()}×${t.h.toLocaleString()} px, above the ${MAX_SIDE.toLocaleString()} px limit. Choose a smaller size.`);
  const mime = outMime(it.file.type);
  const canvas = draw(img, { ...t, bg: mime === 'image/jpeg' ? '#ffffff' : null });
  const blob = await canvasBlob(canvas, mime, mime === 'image/png' ? undefined : o.q / 100);
  return { blob, mime, iw, ih, w: t.w, h: t.h, name: `${baseName(it.file.name)}-${t.w}x${t.h}.${MIME_EXT[mime]}` };
}

async function run() {
  const g = ++gen;
  const o = opts();
  if (o.invalid) {
    for (const it of items) { it.out = null; it.err = ''; it.key = ''; }
    render(o.invalid);
    // Read the sizes anyway, so the width and height boxes can show them and fill the other side.
    for (const it of items.slice()) {
      if (it.iw) continue;
      try { const img = await loadImage(it.file); it.iw = img.naturalWidth; it.ih = img.naturalHeight; } catch { /* shown once a size is typed */ }
      if (g !== gen) return;
      syncDerived();
      render(o.invalid);
    }
    return;
  }
  const key = JSON.stringify(o);
  for (const it of items) if (it.key !== key) { it.out = null; it.err = ''; }
  render();
  for (const it of items.slice()) {
    if (it.key === key) continue;
    let out = null, err = '';
    try { out = await processOne(it, o); } catch (e) { err = e?.message || 'Could not resize this image.'; }
    if (g !== gen) return;
    if (!items.includes(it)) continue;
    Object.assign(it, { out, err, key });
    if (it === items.find(i => i.iw)) syncDerived();
    render();
  }
}

function row(it, waiting) {
  let meta;
  if (it.err) meta = `<span class="text-red-300">${esc(it.err)}</span>`;
  else if (waiting) meta = `<span class="text-softWhite/60">${fmtBytes(it.file.size)}${it.iw ? ` · ${it.iw}×${it.ih}` : ''} · waiting for a size</span>`;
  else if (!it.out) meta = `<span class="text-softWhite/60">${fmtBytes(it.file.size)} · Resizing…</span>`;
  else meta = `<span class="text-softWhite/70">${it.out.iw}×${it.out.ih} → <span class="text-industrialLime">${it.out.w}×${it.out.h}</span> · ${fmtBytes(it.file.size)} → <span class="text-softWhite">${fmtBytes(it.out.blob.size)}</span> · ${LABEL[it.out.mime]}</span>`;
  return `
    <li class="mt-row !py-2.5 gap-3">
      <img src="${it.thumb}" alt="" class="w-12 h-12 object-cover rounded-md shrink-0" />
      <span class="min-w-0 flex-1">
        <span class="block text-sm text-softWhite truncate">${esc(it.file.name)}</span>
        <span class="block font-mono text-[11px] ft-out">${meta}</span>
      </span>
      <button type="button" class="mt-btn mt-btn--sm" data-dl="${it.id}" ${it.out ? '' : 'disabled'} aria-label="Download ${esc(it.file.name)}">${icon('i-down')}<span class="hidden sm:inline">Download</span></button>
      <button type="button" class="mt-btn mt-btn--sm !px-2" data-del="${it.id}" aria-label="Remove ${esc(it.file.name)}">${icon('i-close')}</button>
    </li>`;
}

function render(waiting = '') {
  work.hidden = !items.length;
  list.innerHTML = items.map(it => row(it, waiting)).join('');
  const done = items.filter(i => i.out);
  const pending = waiting ? 0 : items.filter(i => !i.out && !i.err).length;
  allBtn.disabled = !done.length || pending > 0;
  const n = items.length;
  if (!n) { sum.textContent = ''; return; }
  sum.textContent = `${n} image${n === 1 ? '' : 's'}${waiting ? '' : pending ? ` · resizing ${n - pending} of ${n}…` : ` · ${done.length} ready`}`;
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
  try {
    download(await zip(uniqueNames(done.map(i => ({ name: i.out.name, data: i.out.blob })))), 'resized-images.zip');
  } catch { flash(work, 'Could not build the ZIP file. Try downloading the images one by one.'); }
}));

syncOptions();
render();
