// Compress Image: re-encode JPG, PNG, WebP, GIF and BMP files at a chosen quality and format, in the browser.
import { mount, dropzone, download, zip, loadImage, canvasBlob, canEncode, MIME_EXT, fmtBytes, baseName, flash, busy, store, esc, icon, $, $$ } from '../ui.js';

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'];
const WEBP_OK = canEncode('image/webp');
const FORMATS = [['jpeg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']];
const LABEL = { 'image/jpeg': 'JPG', 'image/png': 'PNG', 'image/webp': 'WebP' };
const outMime = fmt => (fmt === 'webp' && !WEBP_OK ? 'image/jpeg' : `image/${fmt}`);

const saved = store.get('img-compress', {});
const state = {
  fmt: FORMATS.some(f => f[0] === saved.fmt) ? saved.fmt : (WEBP_OK ? 'webp' : 'jpeg'),
  q: Number.isFinite(saved.q) ? Math.min(100, Math.max(10, saved.q)) : 80,
};

const root = mount(`
  <div class="space-y-5">
    <div data-drop></div>
    <div class="mt-well p-4 sm:p-5 grid gap-5 sm:grid-cols-2">
      <div class="ft-field">
        <span id="ft-fmt-label">Output format</span>
        <div class="mt-seg self-start" role="tablist" aria-labelledby="ft-fmt-label" data-fmt>
          ${FORMATS.map(([v, l]) => `<button type="button" role="tab" data-v="${v}" aria-selected="${v === state.fmt}">${l}</button>`).join('')}
        </div>
      </div>
      <label class="ft-field">
        <span>Quality <b class="text-industrialLime ft-out" data-qv>${state.q}%</b></span>
        <input type="range" class="ft-range mt-2" min="10" max="100" step="1" value="${state.q}" data-q />
      </label>
      <p class="sm:col-span-2 text-sm text-softWhite/70" data-note aria-live="polite"></p>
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

const work = $('[data-work]', root), list = $('[data-list]', root), sum = $('[data-sum]', root);
const qInput = $('[data-q]', root), allBtn = $('[data-all]', root);

const dz = dropzone($('[data-drop]', root), {
  accept: ACCEPT, label: 'Add images', hint: 'JPG, PNG, WebP, GIF or BMP', onFiles: add,
});

// ---- Options -------------------------------------------------------------------
function syncOptions() {
  const mime = outMime(state.fmt);
  const lossless = mime === 'image/png';
  qInput.disabled = lossless;
  qInput.closest('label').classList.toggle('opacity-50', lossless);
  $('[data-qv]', root).textContent = `${state.q}%`;
  let note = '';
  if (state.fmt === 'webp' && !WEBP_OK) note = 'This browser cannot save WebP files, so your images will be saved as JPG instead.';
  else if (lossless) note = 'PNG is lossless, so the quality slider does not apply and savings are small. For much smaller files choose WebP or JPG.';
  else if (mime === 'image/jpeg') note = 'JPG has no transparency: see-through areas become white.';
  else note = 'WebP gives the smallest files and works on all modern websites.';
  $('[data-note]', root).textContent = note;
  store.set('img-compress', state);
}

$('[data-fmt]', root).addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  $$('button', b.parentElement).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  state.fmt = b.dataset.v;
  syncOptions();
  run();
});
let timer = 0;
qInput.addEventListener('input', () => {
  state.q = +qInput.value;
  syncOptions();
  clearTimeout(timer);
  timer = setTimeout(run, 250);
});

// ---- Batch ---------------------------------------------------------------------
let items = [], seq = 0, gen = 0;

function add(files) {
  for (const file of files) items.push({ id: ++seq, file, thumb: URL.createObjectURL(file), key: '', out: null, err: '' });
  run();
}
function remove(id) {
  const it = items.find(i => i.id === id); if (!it) return;
  URL.revokeObjectURL(it.thumb);
  items = items.filter(i => i !== it);
  render();
}
function clearAll() {
  items.forEach(i => URL.revokeObjectURL(i.thumb));
  items = [];
  gen++;
  render();
}

async function processOne(it, o) {
  const img = await loadImage(it.file).catch(() => { throw new Error('This image could not be opened. It may be damaged or in a format your browser cannot read.'); });
  const w = img.naturalWidth, h = img.naturalHeight;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  if (o.mime === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h); }
  ctx.drawImage(img, 0, 0, w, h);
  const blob = await canvasBlob(c, o.mime, o.mime === 'image/png' ? undefined : o.q / 100);
  const ext = MIME_EXT[o.mime];
  // Same format and the new file is not smaller: hand back the original rather than a bigger copy.
  if (blob.size >= it.file.size && it.file.type === o.mime) return { blob: it.file, name: it.file.name, mime: o.mime, w, h, kept: true };
  return { blob, name: `${baseName(it.file.name)}-compressed.${ext}`, mime: o.mime, w, h, kept: false };
}

async function run() {
  const g = ++gen;
  const o = { mime: outMime(state.fmt), q: state.q };
  const key = JSON.stringify(o);
  for (const it of items) if (it.key !== key) { it.out = null; it.err = ''; }
  render();
  for (const it of items.slice()) {
    if (it.key === key) continue;
    let out = null, err = '';
    try { out = await processOne(it, o); } catch (e) { err = e?.message || 'Could not compress this image.'; }
    if (g !== gen) return;
    if (!items.includes(it)) continue;
    Object.assign(it, { out, err, key });
    render();
  }
}

const change = (before, after) => {
  if (!before) return '';
  const p = (after - before) / before * 100;
  if (Math.abs(p) < 0.5) return '<span class="mt-tag">Same size</span>';
  return p < 0
    ? `<span class="mt-tag mt-tag--accent">−${Math.round(-p)}%</span>`
    : `<span class="mt-tag" title="The new file is larger than the original">+${Math.round(p)}%</span>`;
};

function row(it) {
  let meta;
  if (it.err) meta = `<span class="text-red-300">${esc(it.err)}</span>`;
  else if (!it.out) meta = `<span class="text-softWhite/60">${fmtBytes(it.file.size)} · Compressing…</span>`;
  else if (it.out.kept) meta = `<span class="text-softWhite/70">${fmtBytes(it.file.size)} · already smaller than a new copy, original kept</span>`;
  else meta = `<span class="text-softWhite/70">${fmtBytes(it.file.size)} → <span class="text-softWhite">${fmtBytes(it.out.blob.size)}</span> · ${LABEL[it.out.mime]} · ${it.out.w}×${it.out.h}</span>`;
  return `
    <li class="mt-row !py-2.5 gap-3">
      <img src="${it.thumb}" alt="" class="w-12 h-12 object-cover rounded-md shrink-0" />
      <span class="min-w-0 flex-1">
        <span class="block text-sm text-softWhite truncate">${esc(it.file.name)}</span>
        <span class="block font-mono text-[11px] ft-out">${meta}</span>
      </span>
      ${it.out && !it.out.kept ? change(it.file.size, it.out.blob.size) : ''}
      <button type="button" class="mt-btn mt-btn--sm" data-dl="${it.id}" ${it.out ? '' : 'disabled'} aria-label="Download ${esc(it.file.name)}">${icon('i-down')}<span class="hidden sm:inline">Download</span></button>
      <button type="button" class="mt-btn mt-btn--sm !px-2" data-del="${it.id}" aria-label="Remove ${esc(it.file.name)}">${icon('i-close')}</button>
    </li>`;
}

function render() {
  work.hidden = !items.length;
  list.innerHTML = items.map(row).join('');
  const done = items.filter(i => i.out);
  const pending = items.filter(i => !i.out && !i.err).length;
  allBtn.disabled = !done.length || pending > 0;
  if (!items.length) { sum.textContent = ''; return; }
  const before = done.reduce((s, i) => s + i.file.size, 0), after = done.reduce((s, i) => s + i.out.blob.size, 0);
  const n = items.length;
  let text = `${n} image${n === 1 ? '' : 's'}`;
  if (pending) text += ` · compressing ${n - pending} of ${n}…`;
  else if (done.length && before) {
    const p = (before - after) / before * 100;
    text += ` · ${fmtBytes(before)} → ${fmtBytes(after)} · ${p >= 0.5 ? `saved ${Math.round(p)}%` : p <= -0.5 ? `${Math.round(-p)}% larger` : 'about the same size'}`;
  }
  sum.textContent = text;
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
    download(await zip(uniqueNames(done.map(i => ({ name: i.out.name, data: i.out.blob })))), 'compressed-images.zip');
  } catch { flash(work, 'Could not build the ZIP file. Try downloading the images one by one.'); }
}));

syncOptions();
render();
