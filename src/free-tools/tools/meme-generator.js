// Meme Generator / add text to an image: classic outlined top and bottom text, plus extra text boxes you drag into place.
// Everything is drawn on a canvas in the browser and saved as PNG or JPG.
import { mount, dropzone, download, loadImage, canvasBlob, baseName, flash, busy, store, esc, icon, $, $$ } from '../ui.js';

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'];
const MAX_SIDE = 4096;
const FONTS = {
  impact: 'Impact, Haettenschweiler, "Arial Narrow Bold", "Anton", "Arial Black", sans-serif',
  sans: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
};

const saved = store.get('meme', {});
const opt = {
  font: FONTS[saved.font] ? saved.font : 'impact',
  stroke: /^#[0-9a-f]{6}$/i.test(saved.stroke) ? saved.stroke : '#000000',
  caps: saved.caps !== false,
  fmt: saved.fmt === 'jpeg' ? 'jpeg' : 'png',
};
const save = () => store.set('meme', opt);

// Each text: x and y are shares of the picture (0–1); anchor says whether y is the top, bottom or middle of the text.
let seq = 0;
const box = (label, text, y, anchor) => ({ id: ++seq, label, text, x: 0.5, y, anchor, size: 10, color: '#ffffff' });
let texts = [box('Top text', 'When the code works', 0.03, 'top'), box('Bottom text', 'on the first try', 0.97, 'bottom')];

const seg = (name, label, opts, value) => `
  <div class="mt-seg self-start" role="tablist" aria-label="${label}" data-seg="${name}">
    ${opts.map(([v, l]) => `<button type="button" role="tab" data-v="${v}" aria-selected="${v === value}">${l}</button>`).join('')}
  </div>`;

const root = mount(`
  <div class="space-y-5">
    <div data-start class="space-y-3">
      <div data-drop></div>
      <p class="text-sm text-softWhite/70 text-center">No picture? <button type="button" class="underline text-industrialLime" data-blank>Start with a blank white square</button></p>
    </div>
    <div data-work hidden class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] items-start">
      <div class="mt-well p-2 sm:p-3 flex justify-center">
        <canvas class="block max-w-full h-auto rounded" style="max-height:72vh;touch-action:none" data-view aria-label="Your picture with the text. Drag a text to move it."></canvas>
      </div>
      <div class="space-y-4">
        <div class="space-y-3" data-texts></div>
        <button type="button" class="mt-btn mt-btn--sm w-full" data-addtext>+ Add text box</button>
        <div class="mt-well p-4 space-y-4">
          <div class="ft-field"><span id="ft-font-label">Font</span>${seg('font', 'Font', [['impact', 'Meme'], ['sans', 'Sans'], ['serif', 'Serif']], opt.font).replace('aria-label="Font"', 'aria-labelledby="ft-font-label"')}</div>
          <div class="flex flex-wrap items-end gap-3">
            <label class="ft-field w-24"><span>Outline</span><input class="mt-input !p-1 h-11 cursor-pointer" type="color" value="${opt.stroke}" data-stroke /></label>
            <label class="mt-check mb-1"><input type="checkbox" data-caps ${opt.caps ? 'checked' : ''} /> ALL CAPS</label>
          </div>
          <p class="text-xs text-softWhite/60">Drag any text on the picture to move it.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          ${seg('fmt', 'Format', [['png', 'PNG'], ['jpeg', 'JPG']], opt.fmt)}
          <button type="button" class="mt-btn mt-btn--primary mt-btn--sm" data-save>${icon('i-down')} Download</button>
          <button type="button" class="mt-btn mt-btn--sm" data-new>Change image</button>
        </div>
      </div>
    </div>
  </div>`);

const work = $('[data-work]', root), view = $('[data-view]', root), saveBtn = $('[data-save]', root), list = $('[data-texts]', root);
const ctx = view.getContext('2d');
let img = null, name = 'meme', bounds = [];

const dz = dropzone($('[data-drop]', root), { accept: ACCEPT, multiple: false, label: 'Choose an image', hint: 'JPG, PNG, WebP, GIF or BMP', onFiles: async ([f]) => {
  try { img = await loadImage(f); } catch { flash($('[data-drop]', root), 'This image could not be opened. It may be damaged or in a format your browser cannot read.'); return; }
  name = baseName(f.name);
  start(img.naturalWidth, img.naturalHeight);
} });
$('[data-blank]', root).addEventListener('click', () => { img = null; name = 'meme'; start(1080, 1080); });

function start(w, h) {
  const k = Math.min(1, MAX_SIDE / Math.max(w, h));
  view.width = Math.round(w * k); view.height = Math.round(h * k);
  $('[data-start]', root).hidden = true;
  work.hidden = false;
  renderList();
  draw();
}

// ---- Drawing ----------------------------------------------------------------------------------------
// Impact has one weight. Where it is missing (most phones), the fallback is drawn extra bold to keep the meme look.
let impact = null;
function hasImpact() {
  if (impact === null) {
    const c = document.createElement('canvas').getContext('2d'), w = f => { c.font = f; return c.measureText('Meme text 123').width; };
    impact = w('72px Impact, monospace') !== w('72px monospace');
  }
  return impact;
}
function wrap(text, maxW) {
  const lines = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const t = line ? `${line} ${word}` : word;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = word; } else line = t;
    }
    lines.push(line);
  }
  return lines;
}

function draw() {
  const W = view.width, H = view.height;
  ctx.clearRect(0, 0, W, H);
  if (img) ctx.drawImage(img, 0, 0, W, H);
  else { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); }
  bounds = [];
  for (const t of texts) {
    const raw = opt.caps ? t.text.toUpperCase() : t.text;
    if (!raw.trim()) continue;
    const px = Math.max(8, Math.round(Math.min(W, H) * t.size / 100));
    ctx.font = `${opt.font === 'impact' && hasImpact() ? 400 : 800} ${px}px ${FONTS[opt.font]}`;
    const lines = wrap(raw, W * 0.92), lh = px * 1.12, bh = lh * lines.length;
    const top = t.anchor === 'top' ? t.y * H : t.anchor === 'bottom' ? t.y * H - bh : t.y * H - bh / 2;
    const cx = t.x * W;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.lineJoin = 'round'; ctx.miterLimit = 2;
    ctx.lineWidth = Math.max(2, px / 7); ctx.strokeStyle = opt.stroke; ctx.fillStyle = t.color;
    let bw = 0;
    lines.forEach((l, i) => {
      const y = top + i * lh + (lh - px) / 2;
      ctx.strokeText(l, cx, y); ctx.fillText(l, cx, y);
      bw = Math.max(bw, ctx.measureText(l).width);
    });
    bounds.push({ id: t.id, x: cx - bw / 2, y: top, w: bw, h: bh });
  }
}

// ---- Text list -----------------------------------------------------------------------------------------
function renderList() {
  list.innerHTML = texts.map((t, i) => `
    <div class="mt-well p-3 space-y-2" data-id="${t.id}">
      <div class="flex items-center justify-between gap-2">
        <span class="mt-label">${esc(t.label)}</span>
        ${i > 1 ? `<button type="button" class="mt-btn mt-btn--sm !px-2" data-del="${t.id}" aria-label="Remove ${esc(t.label)}">${icon('i-close')}</button>` : ''}
      </div>
      <textarea class="mt-input w-full !py-2 text-sm" rows="1" aria-label="${esc(t.label)}" data-f="text">${esc(t.text)}</textarea>
      <div class="flex items-center gap-3">
        <input class="mt-input !p-0.5 h-9 w-12 shrink-0 cursor-pointer" type="color" value="${t.color}" aria-label="${esc(t.label)} colour" data-f="color" />
        <label class="flex-1 flex items-center gap-2 text-xs text-softWhite/60">Size<input type="range" class="ft-range" min="3" max="25" step="0.5" value="${t.size}" aria-label="${esc(t.label)} size" data-f="size" /></label>
      </div>
    </div>`).join('');
}
list.addEventListener('input', e => {
  const f = e.target.dataset.f, card = e.target.closest('[data-id]'); if (!f || !card) return;
  const t = texts.find(x => x.id === +card.dataset.id);
  t[f] = f === 'size' ? +e.target.value : e.target.value;
  draw();
});
list.addEventListener('click', e => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  texts = texts.filter(t => t.id !== +b.dataset.del);
  renderList(); draw();
});
$('[data-addtext]', root).addEventListener('click', () => {
  const t = box(`Text ${texts.length - 1}`, 'Your text', 0.5, 'middle');
  t.size = 7;
  texts.push(t);
  renderList(); draw();
  $(`[data-id="${t.id}"] textarea`, root).select();
});

// ---- Dragging text on the canvas ----------------------------------------------------------------------
let drag = null;
const pt = e => { const r = view.getBoundingClientRect(); return { x: (e.clientX - r.left) * view.width / r.width, y: (e.clientY - r.top) * view.height / r.height }; };
const hit = p => [...bounds].reverse().find(b => { const m = view.width * 0.015; return p.x >= b.x - m && p.x <= b.x + b.w + m && p.y >= b.y - m && p.y <= b.y + b.h + m; });
view.addEventListener('pointerdown', e => {
  const p = pt(e), b = hit(p); if (!b) return;
  e.preventDefault();
  view.setPointerCapture(e.pointerId);
  const t = texts.find(x => x.id === b.id);
  drag = { t, sx: p.x, sy: p.y, x: t.x, y: t.y };
});
view.addEventListener('pointermove', e => {
  const p = pt(e);
  if (!drag) { view.style.cursor = hit(p) ? 'move' : 'default'; return; }
  drag.t.x = Math.min(1, Math.max(0, drag.x + (p.x - drag.sx) / view.width));
  drag.t.y = Math.min(1, Math.max(0, drag.y + (p.y - drag.sy) / view.height));
  draw();
});
const end = () => { drag = null; };
view.addEventListener('pointerup', end);
view.addEventListener('pointercancel', end);

// ---- Options & export ------------------------------------------------------------------------------------
root.addEventListener('click', e => {
  const b = e.target.closest('[data-seg] button[data-v]'); if (!b) return;
  const segEl = b.closest('[data-seg]');
  $$('button', segEl).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  opt[segEl.dataset.seg] = b.dataset.v;
  save(); draw();
});
$('[data-stroke]', root).addEventListener('input', e => { opt.stroke = e.target.value; save(); draw(); });
$('[data-caps]', root).addEventListener('change', e => { opt.caps = e.target.checked; save(); draw(); });
$('[data-new]', root).addEventListener('click', () => dz.open());
saveBtn.addEventListener('click', () => busy(saveBtn, 'Saving…', async () => {
  draw();
  const mime = `image/${opt.fmt}`;
  let c = view;
  if (opt.fmt === 'jpeg') {
    c = Object.assign(document.createElement('canvas'), { width: view.width, height: view.height });
    const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(view, 0, 0);
  }
  try { download(await canvasBlob(c, mime, 0.92), `${name}-meme.${opt.fmt === 'jpeg' ? 'jpg' : 'png'}`); }
  catch (err) { flash(saveBtn.parentElement, err.message); }
}));
if (document.fonts?.ready) document.fonts.ready.then(() => { if (!work.hidden) draw(); });
