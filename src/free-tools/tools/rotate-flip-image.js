// Rotate & Flip Image: turn pictures by 90, 180 or 270 degrees and mirror them, one or many at once, in the browser.
import { mount, dropzone, download, zip, loadImage, canvasBlob, canEncode, MIME_EXT, fmtBytes, baseName, flash, busy, esc, icon, $ } from '../ui.js';

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'];
const WEBP_OK = canEncode('image/webp');
const LABEL = { 'image/jpeg': 'JPG', 'image/png': 'PNG', 'image/webp': 'WebP' };

const state = { deg: 0, fh: false, fv: false };

const root = mount(`
  <div class="space-y-5">
    <div data-drop></div>
    <div class="mt-well p-4 sm:p-5 space-y-4">
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button type="button" class="mt-btn mt-btn--sm" data-act="left">↺ Rotate left</button>
        <button type="button" class="mt-btn mt-btn--sm" data-act="right">↻ Rotate right</button>
        <button type="button" class="mt-btn mt-btn--sm" data-act="fh" aria-pressed="false">⇋ Flip horizontal</button>
        <button type="button" class="mt-btn mt-btn--sm" data-act="fv" aria-pressed="false">⇵ Flip vertical</button>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="ft-out text-sm text-softWhite/80" data-state aria-live="polite"></p>
        <button type="button" class="mt-btn mt-btn--sm" data-act="reset">Reset</button>
      </div>
      <p class="text-sm text-softWhite/70">The same turn and flip apply to every image you add. Each file keeps its format (GIF and BMP are saved as PNG).</p>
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
const dz = dropzone($('[data-drop]', root), { accept: ACCEPT, label: 'Add images', hint: 'JPG, PNG, WebP, GIF or BMP', onFiles: add });

const outMime = type => {
  const m = ['image/jpeg', 'image/png', 'image/webp'].includes(type) ? type : 'image/png';
  return m === 'image/webp' && !WEBP_OK ? 'image/png' : m;
};

function syncState() {
  const parts = [state.deg ? `Rotate ${state.deg}°` : 'No rotation'];
  if (state.fh) parts.push('flipped horizontally');
  if (state.fv) parts.push('flipped vertically');
  $('[data-state]', root).textContent = parts.join(' · ');
  $('[data-act="fh"]', root).setAttribute('aria-pressed', String(state.fh));
  $('[data-act="fv"]', root).setAttribute('aria-pressed', String(state.fv));
  $('[data-act="fh"]', root).classList.toggle('mt-btn--primary', state.fh);
  $('[data-act="fv"]', root).classList.toggle('mt-btn--primary', state.fv);
}

root.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'left') state.deg = (state.deg + 270) % 360;
  else if (a === 'right') state.deg = (state.deg + 90) % 360;
  else if (a === 'fh') state.fh = !state.fh;
  else if (a === 'fv') state.fv = !state.fv;
  else Object.assign(state, { deg: 0, fh: false, fv: false });
  syncState();
  run();
});

// Turn first, then mirror the turned picture, so "flip horizontal" always mirrors left and right as you see it.
function transform(img, { deg, fh, fv }, bg) {
  const iw = img.naturalWidth, ih = img.naturalHeight, side = deg % 180 !== 0;
  const c = Object.assign(document.createElement('canvas'), { width: side ? ih : iw, height: side ? iw : ih });
  const ctx = c.getContext('2d');
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height); }
  ctx.translate(c.width / 2, c.height / 2);
  ctx.scale(fh ? -1 : 1, fv ? -1 : 1);
  ctx.rotate(deg * Math.PI / 180);
  ctx.drawImage(img, -iw / 2, -ih / 2);
  return c;
}

// ---- Batch ---------------------------------------------------------------------
let items = [], seq = 0, gen = 0;

function add(files) {
  for (const file of files) items.push({ id: ++seq, file, key: '', out: null, url: '', err: '' });
  run();
}
const drop = it => { if (it.url) URL.revokeObjectURL(it.url); };
function remove(id) { const it = items.find(i => i.id === id); if (!it) return; drop(it); items = items.filter(i => i !== it); render(); }
function clearAll() { items.forEach(drop); items = []; gen++; render(); }

async function run() {
  const g = ++gen, key = JSON.stringify(state), s = { ...state };
  render();
  for (const it of items.slice()) {
    if (it.key === key) continue;
    let out = null, err = '';
    try {
      const img = await loadImage(it.file).catch(() => { throw new Error('This image could not be opened. It may be damaged or in a format your browser cannot read.'); });
      const mime = outMime(it.file.type);
      const c = transform(img, s, mime === 'image/jpeg' ? '#ffffff' : null);
      out = { blob: await canvasBlob(c, mime, mime === 'image/png' ? undefined : 0.92), mime, w: c.width, h: c.height, name: `${baseName(it.file.name)}-${s.deg || s.fh || s.fv ? 'rotated' : 'copy'}.${MIME_EXT[mime]}` };
    } catch (e) { err = e?.message || 'Could not rotate this image.'; }
    if (g !== gen) return;
    if (!items.includes(it)) continue;
    drop(it);
    Object.assign(it, { out, err, key, url: out ? URL.createObjectURL(out.blob) : '' });
    render();
  }
}

function row(it) {
  const meta = it.err ? `<span class="text-red-300">${esc(it.err)}</span>`
    : !it.out ? `<span class="text-softWhite/60">${fmtBytes(it.file.size)} · Working…</span>`
    : `<span class="text-softWhite/70"><span class="text-industrialLime">${it.out.w}×${it.out.h}</span> · ${fmtBytes(it.out.blob.size)} · ${LABEL[it.out.mime]}</span>`;
  return `
    <li class="mt-row !py-2.5 gap-3">
      ${it.url ? `<img src="${it.url}" alt="" class="w-12 h-12 object-contain rounded-md shrink-0 bg-black/20" />` : '<span class="w-12 h-12 rounded-md shrink-0 bg-black/20"></span>'}
      <span class="min-w-0 flex-1">
        <span class="block text-sm text-softWhite truncate">${esc(it.file.name)}</span>
        <span class="block font-mono text-[11px] ft-out">${meta}</span>
      </span>
      <button type="button" class="mt-btn mt-btn--sm" data-dl="${it.id}" ${it.out ? '' : 'disabled'} aria-label="Download ${esc(it.file.name)}">${icon('i-down')}<span class="hidden sm:inline">Download</span></button>
      <button type="button" class="mt-btn mt-btn--sm !px-2" data-del="${it.id}" aria-label="Remove ${esc(it.file.name)}">${icon('i-close')}</button>
    </li>`;
}

function render() {
  work.hidden = !items.length;
  list.innerHTML = items.map(row).join('');
  const done = items.filter(i => i.out), pending = items.filter(i => !i.out && !i.err).length, n = items.length;
  allBtn.disabled = !done.length || pending > 0;
  sum.textContent = n ? `${n} image${n === 1 ? '' : 's'}${pending ? ` · working on ${n - pending + 1} of ${n}…` : ` · ${done.length} ready`}` : '';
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
  try { download(await zip(uniqueNames(done.map(i => ({ name: i.out.name, data: i.out.blob })))), 'rotated-images.zip'); }
  catch { flash(work, 'Could not build the ZIP file. Try downloading the images one by one.'); }
}));

syncState();
render();
