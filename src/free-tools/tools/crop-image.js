// Crop Image: drag or resize a crop box over the picture (mouse or touch), with aspect presets, then save JPG, PNG or WebP.
import { mount, dropzone, download, loadImage, canvasBlob, canEncode, MIME_EXT, baseName, flash, busy, store, icon, $, $$ } from '../ui.js';

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'];
const WEBP_OK = canEncode('image/webp');
const RATIOS = [['free', 'Free'], ['1:1', '1:1'], ['4:5', '4:5'], ['16:9', '16:9'], ['9:16', '9:16'], ['3:2', '3:2']];
const FORMATS = [['jpeg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']];
const MIN = 8; // smallest crop, in image pixels

const saved = store.get('img-crop', {});
const state = {
  ratio: RATIOS.some(r => r[0] === saved.ratio) ? saved.ratio : 'free',
  fmt: FORMATS.some(f => f[0] === saved.fmt) ? saved.fmt : 'jpeg',
  q: Number.isFinite(saved.q) ? Math.min(100, Math.max(10, saved.q)) : 90,
};
const save = () => store.set('img-crop', state);

const seg = (name, label, opts, value) => `
  <div class="mt-seg self-start" role="tablist" aria-label="${label}" data-seg="${name}">
    ${opts.map(([v, l]) => `<button type="button" role="tab" data-v="${v}" aria-selected="${v === value}">${l}</button>`).join('')}
  </div>`;
const handle = pos => `<span data-h="${pos}" class="absolute w-7 h-7 -m-3.5 flex items-center justify-center" style="${pos.includes('n') ? 'top:0' : 'top:100%'};${pos.includes('w') ? 'left:0' : 'left:100%'};cursor:${pos === 'nw' || pos === 'se' ? 'nwse' : 'nesw'}-resize"><span class="block w-3.5 h-3.5 rounded-sm bg-white border-2 border-black/60 pointer-events-none"></span></span>`;

const root = mount(`
  <div class="space-y-5">
    <div data-drop></div>
    <div data-work hidden class="space-y-5">
      <div class="mt-well p-2 sm:p-3 flex justify-center">
        <div class="relative select-none overflow-hidden" style="touch-action:none" data-stage>
          <img alt="Image to crop" class="block max-w-full h-auto" style="max-height:70vh" draggable="false" data-img />
          <div class="absolute border-2 border-white" style="box-shadow:0 0 0 9999px rgb(0 0 0 / .55);cursor:move" data-box>
            <span class="absolute inset-0 pointer-events-none" style="background:linear-gradient(to right,transparent 33.2%,rgb(255 255 255/.45) 33.3%,transparent 33.4%,transparent 66.6%,rgb(255 255 255/.45) 66.7%,transparent 66.8%),linear-gradient(to bottom,transparent 33.2%,rgb(255 255 255/.45) 33.3%,transparent 33.4%,transparent 66.6%,rgb(255 255 255/.45) 66.7%,transparent 66.8%)"></span>
            ${['nw', 'ne', 'sw', 'se'].map(handle).join('')}
          </div>
        </div>
      </div>
      <div class="mt-well p-4 sm:p-5 space-y-5">
        <div class="ft-field"><span id="ft-ratio-label">Aspect ratio</span>${seg('ratio', 'Aspect ratio', RATIOS, state.ratio).replace('aria-label="Aspect ratio"', 'aria-labelledby="ft-ratio-label"')}</div>
        <div class="grid gap-5 sm:grid-cols-2">
          <div class="ft-field"><span id="ft-fmt-label">Output format</span>${seg('fmt', 'Output format', FORMATS, state.fmt).replace('aria-label="Output format"', 'aria-labelledby="ft-fmt-label"')}</div>
          <label class="ft-field" data-q-wrap>
            <span>Quality <b class="text-industrialLime ft-out" data-qv>${state.q}%</b></span>
            <input type="range" class="ft-range mt-2" min="10" max="100" step="1" value="${state.q}" data-q />
          </label>
        </div>
        <p class="text-sm text-softWhite/70" data-note aria-live="polite"></p>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p class="ft-out text-sm text-softWhite/80" data-size aria-live="polite"></p>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="mt-btn mt-btn--sm" data-new>Change image</button>
            <button type="button" class="mt-btn mt-btn--sm" data-reset>Reset</button>
            <button type="button" class="mt-btn mt-btn--primary mt-btn--sm" data-save>${icon('i-down')} Download</button>
          </div>
        </div>
      </div>
    </div>
  </div>`);

const work = $('[data-work]', root), stage = $('[data-stage]', root), imgEl = $('[data-img]', root), box = $('[data-box]', root);
const qInput = $('[data-q]', root), saveBtn = $('[data-save]', root);
let file = null, img = null, W = 0, H = 0, crop = { x: 0, y: 0, w: 0, h: 0 };

const dz = dropzone($('[data-drop]', root), { accept: ACCEPT, multiple: false, label: 'Choose an image', hint: 'JPG, PNG, WebP, GIF or BMP', onFiles: open });

async function open([f]) {
  try { img = await loadImage(f); } catch { flash($('[data-drop]', root), 'This image could not be opened. It may be damaged or in a format your browser cannot read.'); return; }
  file = f; W = img.naturalWidth; H = img.naturalHeight;
  if (imgEl.src) URL.revokeObjectURL(imgEl.src);
  imgEl.src = URL.createObjectURL(f);
  await imgEl.decode().catch(() => {});
  $('[data-drop]', root).hidden = true;
  work.hidden = false;
  fit();
}

const ratioNum = () => { if (state.ratio === 'free') return 0; const [a, b] = state.ratio.split(':').map(Number); return a / b; };

// The largest box with the chosen ratio, centred. Free starts from the whole image less a small margin.
function fit() {
  const r = ratioNum();
  if (!r) { const m = 0.05; crop = { x: W * m, y: H * m, w: W * (1 - 2 * m), h: H * (1 - 2 * m) }; }
  else { let w = W, h = w / r; if (h > H) { h = H; w = h * r; } crop = { x: (W - w) / 2, y: (H - h) / 2, w, h }; }
  draw();
}

function draw() {
  const k = imgEl.clientWidth / W || 0;
  Object.assign(box.style, { left: `${crop.x * k}px`, top: `${crop.y * k}px`, width: `${crop.w * k}px`, height: `${crop.h * k}px` });
  const o = out();
  $('[data-size]', root).textContent = `${o.w} × ${o.h} px`;
}
const out = () => ({ x: Math.round(crop.x), y: Math.round(crop.y), w: Math.max(1, Math.round(crop.w)), h: Math.max(1, Math.round(crop.h)) });

// ---- Dragging (pointer events cover mouse, pen and touch) ----------------------------------------
let drag = null;
const toImg = e => { const r = imgEl.getBoundingClientRect(), k = W / r.width; return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k }; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

box.addEventListener('pointerdown', e => {
  e.preventDefault();
  const h = e.target.closest('[data-h]')?.dataset.h;
  box.setPointerCapture(e.pointerId);
  drag = { h, start: toImg(e), crop: { ...crop } };
});
box.addEventListener('pointermove', e => {
  if (!drag) return;
  const p = toImg(e), c = drag.crop;
  if (!drag.h) {
    crop.x = clamp(c.x + p.x - drag.start.x, 0, W - c.w);
    crop.y = clamp(c.y + p.y - drag.start.y, 0, H - c.h);
  } else {
    // Resize from a corner: the opposite corner stays put.
    const dx = drag.h.includes('e') ? 1 : -1, dy = drag.h.includes('s') ? 1 : -1;
    const ax = dx > 0 ? c.x : c.x + c.w, ay = dy > 0 ? c.y : c.y + c.h;
    const maxW = dx > 0 ? W - ax : ax, maxH = dy > 0 ? H - ay : ay;
    let w = clamp((p.x - ax) * dx, MIN, maxW), h = clamp((p.y - ay) * dy, MIN, maxH);
    const r = ratioNum();
    if (r) {
      if (w / h > r) w = h * r; else h = w / r;
      if (w > maxW) { w = maxW; h = w / r; }
      if (h > maxH) { h = maxH; w = h * r; }
    }
    crop = { x: dx > 0 ? ax : ax - w, y: dy > 0 ? ay : ay - h, w, h };
  }
  draw();
});
const end = () => { drag = null; };
box.addEventListener('pointerup', end);
box.addEventListener('pointercancel', end);
window.addEventListener('resize', () => { if (img) draw(); });

// Keyboard: arrow keys move the box (Shift for bigger steps).
box.tabIndex = 0;
box.setAttribute('role', 'group');
box.setAttribute('aria-label', 'Crop area. Drag to move, drag the corners to resize, or use the arrow keys to move.');
box.addEventListener('keydown', e => {
  const step = (e.shiftKey ? 10 : 1) * Math.max(1, W / 200);
  const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (!d) return;
  e.preventDefault();
  crop.x = clamp(crop.x + d[0], 0, W - crop.w);
  crop.y = clamp(crop.y + d[1], 0, H - crop.h);
  draw();
});

// ---- Options & export ------------------------------------------------------------------------------
const outMime = () => (state.fmt === 'webp' && !WEBP_OK ? 'image/jpeg' : `image/${state.fmt}`);
function syncOptions() {
  const mime = outMime(), lossless = mime === 'image/png';
  qInput.disabled = lossless;
  $('[data-q-wrap]', root).classList.toggle('opacity-50', lossless);
  $('[data-qv]', root).textContent = `${state.q}%`;
  $('[data-note]', root).textContent = state.fmt === 'webp' && !WEBP_OK ? 'This browser cannot save WebP files, so the crop will be saved as JPG.'
    : mime === 'image/jpeg' ? 'JPG has no transparency: see-through areas become white. Choose PNG to keep them.' : '';
  save();
}

root.addEventListener('click', e => {
  const b = e.target.closest('[data-seg] button[data-v]'); if (!b) return;
  const segEl = b.closest('[data-seg]');
  $$('button', segEl).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  state[segEl.dataset.seg] = b.dataset.v;
  if (segEl.dataset.seg === 'ratio' && img) fit();
  syncOptions();
});
qInput.addEventListener('input', () => { state.q = +qInput.value; syncOptions(); });
$('[data-reset]', root).addEventListener('click', fit);
$('[data-new]', root).addEventListener('click', () => dz.open());

saveBtn.addEventListener('click', () => busy(saveBtn, 'Saving…', async () => {
  if (!img) return;
  const o = out(), mime = outMime();
  const c = Object.assign(document.createElement('canvas'), { width: o.w, height: o.h });
  const ctx = c.getContext('2d');
  if (mime === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, o.w, o.h); }
  ctx.drawImage(img, o.x, o.y, o.w, o.h, 0, 0, o.w, o.h);
  try { download(await canvasBlob(c, mime, mime === 'image/png' ? undefined : state.q / 100), `${baseName(file.name)}-cropped-${o.w}x${o.h}.${MIME_EXT[mime]}`); }
  catch (err) { flash(saveBtn.parentElement, err.message); }
}));

syncOptions();
