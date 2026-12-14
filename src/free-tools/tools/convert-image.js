// Convert Image: JPG, PNG, WebP, GIF or BMP in; JPG, PNG or WebP out. Runs in the browser.
import { mount, dropzone, download, zip, loadImage, canvasBlob, canEncode, MIME_EXT, fmtBytes, baseName, flash, busy, store, esc, icon, $, $$ } from '../ui.js';

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'];
const WEBP_OK = canEncode('image/webp');
const FORMATS = [['jpeg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']];
const LABEL = { 'image/jpeg': 'JPG', 'image/png': 'PNG', 'image/webp': 'WebP' };
const outMime = fmt => (fmt === 'webp' && !WEBP_OK ? 'image/jpeg' : `image/${fmt}`);
const HEX = /^#[0-9a-f]{6}$/i;

// Source format label from the MIME type, or the extension when the browser gives none.
function srcLabel(file) {
  const t = { 'image/jpeg': 'JPG', 'image/png': 'PNG', 'image/webp': 'WebP', 'image/gif': 'GIF', 'image/bmp': 'BMP', 'image/x-ms-bmp': 'BMP' }[file.type];
  if (t) return t;
  const ext = (file.name.match(/\.([^.]+)$/) || [])[1] || '';
  return ext.toLowerCase() === 'jpeg' ? 'JPG' : ext.toUpperCase() || 'Image';
}

const saved = store.get('img-convert', {});
const state = {
  fmt: FORMATS.some(f => f[0] === saved.fmt) ? saved.fmt : 'jpeg',
  q: Number.isFinite(saved.q) ? Math.min(100, Math.max(10, saved.q)) : 92,
  bg: HEX.test(saved.bg) ? saved.bg : '#ffffff',
};

const root = mount(`
  <div class="space-y-5">
    <div data-drop></div>
    <div class="mt-well p-4 sm:p-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <div class="ft-field">
        <span id="ft-fmt-label">Convert to</span>
        <div class="mt-seg self-start" role="tablist" aria-labelledby="ft-fmt-label" data-fmt>
          ${FORMATS.map(([v, l]) => `<button type="button" role="tab" data-v="${v}" aria-selected="${v === state.fmt}">${l}</button>`).join('')}
        </div>
      </div>
      <label class="ft-field" data-q-wrap>
        <span>Quality <b class="text-industrialLime ft-out" data-qv>${state.q}%</b></span>
        <input type="range" class="ft-range mt-2" min="10" max="100" step="1" value="${state.q}" data-q />
      </label>
      <div data-bg-wrap>
        <div class="ft-field">
          <span id="ft-bg-label">Background for transparent areas</span>
          <div class="flex items-center gap-2">
            <input type="color" class="mt-input !w-14 !h-11 !p-1 cursor-pointer shrink-0" value="${state.bg}" aria-labelledby="ft-bg-label" data-bg />
            <input type="text" class="mt-input ft-out !w-28" value="${state.bg}" maxlength="7" spellcheck="false" aria-label="Background colour as a hex code" data-bg-hex />
            <button type="button" class="mt-btn mt-btn--sm" data-bg-reset>White</button>
          </div>
        </div>
      </div>
      <p class="sm:col-span-2 lg:col-span-3 text-sm text-softWhite/70" data-note aria-live="polite"></p>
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
const qInput = $('[data-q]', root), bgIn = $('[data-bg]', root), bgHex = $('[data-bg-hex]', root);

const dz = dropzone($('[data-drop]', root), {
  accept: ACCEPT, label: 'Add images', hint: 'JPG, PNG, WebP, GIF or BMP', onFiles: add,
});

// ---- Options -------------------------------------------------------------------
function syncOptions() {
  const mime = outMime(state.fmt);
  const lossless = mime === 'image/png';
  qInput.disabled = lossless;
  $('[data-q-wrap]', root).classList.toggle('opacity-50', lossless);
  $('[data-qv]', root).textContent = `${state.q}%`;
  $('[data-bg-wrap]', root).hidden = mime !== 'image/jpeg';
  let note;
  if (state.fmt === 'webp' && !WEBP_OK) note = 'This browser cannot save WebP files, so your images will be saved as JPG instead. Transparent areas use the background colour.';
  else if (mime === 'image/jpeg') note = 'JPG cannot store transparency, so see-through areas are filled with the background colour.';
  else if (lossless) note = 'PNG keeps every pixel and any transparency. Files can be larger than JPG or WebP.';
  else note = 'WebP keeps transparency and gives small files that work on all modern websites.';
  $('[data-note]', root).textContent = `${note} GIF animations are saved as their first frame.`;
  store.set('img-convert', state);
}

let timer = 0;
const later = () => { clearTimeout(timer); timer = setTimeout(run, 250); };

$('[data-fmt]', root).addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  $$('button', b.parentElement).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  state.fmt = b.dataset.v;
  syncOptions();
  run();
});
qInput.addEventListener('input', () => { state.q = +qInput.value; syncOptions(); later(); });
const setBg = hex => { state.bg = hex.toLowerCase(); bgIn.value = state.bg; bgHex.value = state.bg; syncOptions(); later(); };
bgIn.addEventListener('input', () => setBg(bgIn.value));
bgHex.addEventListener('input', () => {
  const v = bgHex.value.trim().replace(/^#?/, '#');
  if (HEX.test(v)) { state.bg = v.toLowerCase(); bgIn.value = state.bg; syncOptions(); later(); }
});
bgHex.addEventListener('blur', () => { bgHex.value = state.bg; });
$('[data-bg-reset]', root).addEventListener('click', () => setBg('#ffffff'));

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
  if (o.mime === 'image/jpeg') { ctx.fillStyle = o.bg; ctx.fillRect(0, 0, w, h); }
  ctx.drawImage(img, 0, 0, w, h);
  const blob = await canvasBlob(c, o.mime, o.mime === 'image/png' ? undefined : o.q / 100);
  return { blob, mime: o.mime, w, h, name: `${baseName(it.file.name)}.${MIME_EXT[o.mime]}` };
}

async function run() {
  const g = ++gen;
  const mime = outMime(state.fmt);
  const o = { mime, q: state.q, bg: mime === 'image/jpeg' ? state.bg : '' };
  const key = JSON.stringify(o);
  for (const it of items) if (it.key !== key) { it.out = null; it.err = ''; }
  render();
  for (const it of items.slice()) {
    if (it.key === key) continue;
    let out = null, err = '';
    try { out = await processOne(it, o); } catch (e) { err = e?.message || 'Could not convert this image.'; }
    if (g !== gen) return;
    if (!items.includes(it)) continue;
    Object.assign(it, { out, err, key });
    render();
  }
}

function row(it) {
  let meta;
  if (it.err) meta = `<span class="text-red-300">${esc(it.err)}</span>`;
  else if (!it.out) meta = `<span class="text-softWhite/60">${srcLabel(it.file)} · ${fmtBytes(it.file.size)} · Converting…</span>`;
  else meta = `<span class="text-softWhite/70">${srcLabel(it.file)} → <span class="text-industrialLime">${LABEL[it.out.mime]}</span> · ${fmtBytes(it.file.size)} → <span class="text-softWhite">${fmtBytes(it.out.blob.size)}</span> · ${it.out.w}×${it.out.h}</span>`;
  return `
    <li class="mt-row !py-2.5 gap-3">
      <img src="${it.thumb}" alt="" class="w-12 h-12 object-cover rounded-md shrink-0" />
      <span class="min-w-0 flex-1">
        <span class="block text-sm text-softWhite truncate">${esc(it.file.name)}</span>
        <span class="block font-mono text-[11px] ft-out">${meta}</span>
      </span>
      <button type="button" class="mt-btn mt-btn--sm" data-dl="${it.id}" ${it.out ? '' : 'disabled'} aria-label="Download ${esc(it.out ? it.out.name : it.file.name)}">${icon('i-down')}<span class="hidden sm:inline">Download</span></button>
      <button type="button" class="mt-btn mt-btn--sm !px-2" data-del="${it.id}" aria-label="Remove ${esc(it.file.name)}">${icon('i-close')}</button>
    </li>`;
}

function render() {
  work.hidden = !items.length;
  list.innerHTML = items.map(row).join('');
  const done = items.filter(i => i.out);
  const pending = items.filter(i => !i.out && !i.err).length;
  allBtn.disabled = !done.length || pending > 0;
  const n = items.length;
  if (!n) { sum.textContent = ''; return; }
  const after = done.reduce((s, i) => s + i.out.blob.size, 0);
  sum.textContent = `${n} image${n === 1 ? '' : 's'}${pending ? ` · converting ${n - pending} of ${n}…` : done.length ? ` · ${done.length} ready · ${fmtBytes(after)} in total` : ''}`;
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
    download(await zip(uniqueNames(done.map(i => ({ name: i.out.name, data: i.out.blob })))), 'converted-images.zip');
  } catch { flash(work, 'Could not build the ZIP file. Try downloading the images one by one.'); }
}));

syncOptions();
render();
