// Remove White Background: make white, or any solid colour picked from the picture, transparent. Tolerance and a soft
// edge control how close a colour has to be. Saves a PNG. It works on plain backgrounds; it is not an AI cut-out.
import { mount, dropzone, download, loadImage, canvasBlob, baseName, flash, busy, store, icon, $, $$ } from '../ui.js';

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'];
const MAX_SIDE = 4096; // larger pictures are scaled down to this, to keep the sliders quick
const CHECKER = 'background:repeating-conic-gradient(#cfcfcf 0 25%,#f4f4f4 0 50%) 0 0/18px 18px';

const saved = store.get('img-nobg', {});
const state = {
  color: /^#[0-9a-f]{6}$/i.test(saved.color) ? saved.color : '#ffffff',
  tol: Number.isFinite(saved.tol) ? saved.tol : 12,
  soft: Number.isFinite(saved.soft) ? saved.soft : 8,
  mode: saved.mode === 'all' ? 'all' : 'edge',
};

const root = mount(`
  <div class="space-y-5">
    <div data-drop></div>
    <div data-work hidden class="space-y-5">
      <div class="mt-well p-2 sm:p-3 flex justify-center">
        <canvas class="block max-w-full h-auto cursor-crosshair rounded" style="max-height:70vh;${CHECKER}" data-view aria-label="Preview. Click or tap the background to pick the colour to remove."></canvas>
      </div>
      <div class="mt-well p-4 sm:p-5 space-y-5">
        <div class="flex flex-wrap items-end gap-3">
          <label class="ft-field w-24"><span>Colour</span><input class="mt-input !p-1 h-11 cursor-pointer" type="color" value="${state.color}" data-color /></label>
          <p class="text-sm text-softWhite/70 flex-1 min-w-[200px] pb-1">Tap the background in the picture to pick its colour, or choose one here. White is the default.</p>
        </div>
        <div class="grid gap-5 sm:grid-cols-2">
          <label class="ft-field"><span>Tolerance <b class="text-industrialLime ft-out" data-tolv></b></span><input type="range" class="ft-range mt-2" min="0" max="60" step="1" value="${state.tol}" data-tol /></label>
          <label class="ft-field"><span>Soft edge <b class="text-industrialLime ft-out" data-softv></b></span><input type="range" class="ft-range mt-2" min="0" max="40" step="1" value="${state.soft}" data-soft /></label>
        </div>
        <div class="ft-field"><span id="ft-mode-label">Remove</span>
          <div class="mt-seg self-start" role="tablist" aria-labelledby="ft-mode-label" data-mode>
            <button type="button" role="tab" data-v="edge" aria-selected="${state.mode === 'edge'}">Background only</button>
            <button type="button" role="tab" data-v="all" aria-selected="${state.mode === 'all'}">Every match</button>
          </div>
        </div>
        <p class="text-sm text-softWhite/70" data-note aria-live="polite"></p>
        <div class="flex flex-wrap items-center justify-end gap-2">
          <button type="button" class="mt-btn mt-btn--sm" data-new>Change image</button>
          <button type="button" class="mt-btn mt-btn--primary mt-btn--sm" data-save>${icon('i-down')} Download PNG</button>
        </div>
      </div>
    </div>
  </div>`);

const work = $('[data-work]', root), view = $('[data-view]', root), saveBtn = $('[data-save]', root);
const vctx = view.getContext('2d');
let file = null, src = null; // src: ImageData of the original (scaled to MAX_SIDE)

const dz = dropzone($('[data-drop]', root), { accept: ACCEPT, multiple: false, label: 'Choose an image', hint: 'JPG, PNG, WebP, GIF or BMP', onFiles: open });

async function open([f]) {
  let img;
  try { img = await loadImage(f); } catch { flash($('[data-drop]', root), 'This image could not be opened. It may be damaged or in a format your browser cannot read.'); return; }
  const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  src = ctx.getImageData(0, 0, w, h);
  view.width = w; view.height = h;
  file = f;
  $('[data-drop]', root).hidden = true;
  work.hidden = false;
  $('[data-note]', root).textContent = k < 1 ? `Large picture: it is worked on at ${w}×${h} px.` : '';
  apply();
}

// Alpha from the colour distance to the key colour: inside the tolerance is clear, the soft edge fades in, the rest stays.
// Faded pixels have the key colour taken back out, so a white halo does not remain around the edges.
function apply() {
  if (!src) return;
  const { width: w, height: h, data: s } = src;
  const out = new ImageData(w, h), d = out.data;
  const kr = parseInt(state.color.slice(1, 3), 16), kg = parseInt(state.color.slice(3, 5), 16), kb = parseInt(state.color.slice(5, 7), 16);
  const MAXD = 441.673, t0 = state.tol / 100 * MAXD, t1 = (state.tol + state.soft) / 100 * MAXD;
  const n = w * h, a = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const dist = Math.hypot(s[p] - kr, s[p + 1] - kg, s[p + 2] - kb);
    a[i] = dist <= t0 ? 0 : dist >= t1 ? 1 : (dist - t0) / (t1 - t0 || 1);
  }
  // Background only: keep the change to pixels joined to the picture's edges, so white inside the subject stays.
  let reach = null;
  if (state.mode === 'edge') {
    reach = new Uint8Array(n);
    const stack = [];
    const push = i => { if (!reach[i] && a[i] < 1) { reach[i] = 1; stack.push(i); } };
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    while (stack.length) {
      const i = stack.pop(), x = i % w;
      if (x > 0) push(i - 1);
      if (x < w - 1) push(i + 1);
      if (i >= w) push(i - w);
      if (i < n - w) push(i + w);
    }
  }
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const al = reach && !reach[i] ? 1 : a[i];
    if (al >= 1) { d[p] = s[p]; d[p + 1] = s[p + 1]; d[p + 2] = s[p + 2]; d[p + 3] = s[p + 3]; continue; }
    if (al <= 0) continue;
    const un = (v, k) => Math.max(0, Math.min(255, (v - k * (1 - al)) / al));
    d[p] = un(s[p], kr); d[p + 1] = un(s[p + 1], kg); d[p + 2] = un(s[p + 2], kb);
    d[p + 3] = Math.round(s[p + 3] * al);
  }
  vctx.putImageData(out, 0, 0);
}

function syncLabels() {
  $('[data-tolv]', root).textContent = `${state.tol}%`;
  $('[data-softv]', root).textContent = `${state.soft}%`;
  $('[data-color]', root).value = state.color;
  store.set('img-nobg', state);
}
let raf = 0;
const changed = () => { syncLabels(); cancelAnimationFrame(raf); raf = requestAnimationFrame(apply); };

$('[data-tol]', root).addEventListener('input', e => { state.tol = +e.target.value; changed(); });
$('[data-soft]', root).addEventListener('input', e => { state.soft = +e.target.value; changed(); });
$('[data-color]', root).addEventListener('input', e => { state.color = e.target.value.toLowerCase(); changed(); });
$('[data-mode]', root).addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  $$('button', b.parentElement).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  state.mode = b.dataset.v;
  changed();
});

// Pick the key colour from the original picture where it was tapped.
view.addEventListener('click', e => {
  if (!src) return;
  const r = view.getBoundingClientRect();
  const x = Math.min(src.width - 1, Math.max(0, Math.floor((e.clientX - r.left) * src.width / r.width)));
  const y = Math.min(src.height - 1, Math.max(0, Math.floor((e.clientY - r.top) * src.height / r.height)));
  const p = (y * src.width + x) * 4;
  state.color = `#${[0, 1, 2].map(k => src.data[p + k].toString(16).padStart(2, '0')).join('')}`;
  changed();
});

$('[data-new]', root).addEventListener('click', () => dz.open());
saveBtn.addEventListener('click', () => busy(saveBtn, 'Saving…', async () => {
  if (!src) return;
  apply();
  try { download(await canvasBlob(view, 'image/png'), `${baseName(file.name)}-transparent.png`); }
  catch (err) { flash(saveBtn.parentElement, err.message); }
}));

syncLabels();
