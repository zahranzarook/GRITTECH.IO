// Image Color Picker: open a picture, tap anywhere to read the colour (HEX, RGB, HSL) and get its six main colours.
import { mount, dropzone, loadImage, copyText, flash, esc, $ } from '../ui.js';

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/svg+xml', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.svg'];
const MAX_SIDE = 2400;
const KEEP = 12; // picked colours remembered

const toHex = rgb => `#${rgb.map(v => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
function toHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, Math.round(l * 100)];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(h * 60), Math.round(s * 100), Math.round(l * 100)];
}
const formats = rgb => { const [h, s, l] = toHsl(rgb); return [['HEX', toHex(rgb)], ['RGB', `rgb(${rgb.join(', ')})`], ['HSL', `hsl(${h}, ${s}%, ${l}%)`]]; };
const ink = ([r, g, b]) => (0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#000000' : '#ffffff');

const root = mount(`
  <div class="space-y-5">
    <div data-drop></div>
    <div data-work hidden class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] items-start">
      <div class="mt-well p-2 sm:p-3 flex justify-center relative">
        <canvas class="block max-w-full h-auto cursor-crosshair rounded" style="max-height:70vh;touch-action:none" data-view aria-label="Your picture. Click or tap to pick a colour."></canvas>
      </div>
      <div class="space-y-4">
        <div class="mt-well p-4 space-y-3" aria-live="polite">
          <p class="mt-label">Picked colour</p>
          <div class="flex items-center gap-3">
            <span class="w-14 h-14 rounded-lg shrink-0 border border-black/20" data-cur-sw></span>
            <span class="text-sm text-softWhite/70" data-hint>Tap the picture to pick a colour.</span>
          </div>
          <div class="space-y-1.5" data-cur></div>
        </div>
        <div class="mt-well p-4 space-y-3">
          <p class="mt-label">Picked so far</p>
          <div class="flex flex-wrap gap-2" data-hist><span class="text-sm text-softWhite/50">None yet.</span></div>
        </div>
        <button type="button" class="mt-btn mt-btn--sm w-full" data-new>Change image</button>
      </div>
      <div class="lg:col-span-2 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="font-display font-bold text-softWhite text-base sm:text-lg">Main colours in this picture</h2>
          <button type="button" class="mt-btn mt-btn--sm" data-copy-all>Copy HEX codes</button>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3" data-palette></div>
      </div>
    </div>
  </div>`);

const work = $('[data-work]', root), view = $('[data-view]', root);
const ctx = view.getContext('2d', { willReadFrequently: true });
let pixels = null, palette = [], hist = [];

const dz = dropzone($('[data-drop]', root), { accept: ACCEPT, multiple: false, label: 'Choose an image', hint: 'JPG, PNG, WebP, GIF, BMP or SVG', onFiles: open });

async function open([f]) {
  let img;
  try { img = await loadImage(f); } catch { flash($('[data-drop]', root), 'This image could not be opened. It may be damaged or in a format your browser cannot read.'); return; }
  const iw = img.naturalWidth || 800, ih = img.naturalHeight || 800;
  const k = Math.min(1, MAX_SIDE / Math.max(iw, ih));
  view.width = Math.max(1, Math.round(iw * k)); view.height = Math.max(1, Math.round(ih * k));
  ctx.clearRect(0, 0, view.width, view.height);
  ctx.drawImage(img, 0, 0, view.width, view.height);
  pixels = ctx.getImageData(0, 0, view.width, view.height);
  $('[data-drop]', root).hidden = true;
  work.hidden = false;
  palette = dominant(pixels, 6);
  renderPalette();
}

// ---- Dominant colours: k-means on a small copy of the picture, biggest groups first ---------------------------
function dominant(data, k) {
  const step = Math.max(1, Math.floor(Math.sqrt(data.width * data.height / 12000)));
  const pts = [];
  for (let y = 0; y < data.height; y += step) for (let x = 0; x < data.width; x += step) {
    const p = (y * data.width + x) * 4;
    if (data.data[p + 3] > 125) pts.push([data.data[p], data.data[p + 1], data.data[p + 2]]);
  }
  if (!pts.length) return [];
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  // Start from spread-out colours (each next one is the point farthest from those chosen), so results do not change between runs.
  const cents = [pts[Math.floor(pts.length / 2)].slice()];
  const near = pts.map(p => d2(p, cents[0]));
  while (cents.length < k) {
    let bi = 0;
    for (let i = 1; i < pts.length; i++) if (near[i] > near[bi]) bi = i;
    if (!near[bi]) break;
    cents.push(pts[bi].slice());
    pts.forEach((p, i) => { near[i] = Math.min(near[i], d2(p, cents[cents.length - 1])); });
  }
  const label = new Int32Array(pts.length);
  for (let it = 0; it < 12; it++) {
    const sum = cents.map(() => [0, 0, 0, 0]);
    pts.forEach((p, i) => {
      let bi = 0, bd = Infinity;
      cents.forEach((c, j) => { const d = d2(p, c); if (d < bd) { bd = d; bi = j; } });
      label[i] = bi;
      const s = sum[bi]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++;
    });
    sum.forEach((s, j) => { if (s[3]) cents[j] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
    if (it === 11) return cents.map((c, j) => ({ rgb: c.map(Math.round), share: sum[j][3] / pts.length }))
      .filter(c => c.share > 0).sort((a, b) => b.share - a.share);
  }
  return [];
}

function renderPalette() {
  $('[data-palette]', root).innerHTML = palette.length ? palette.map(({ rgb, share }) => {
    const hex = toHex(rgb);
    return `<button type="button" class="ft-swatch !min-h-[110px] text-left" style="background:${hex};color:${ink(rgb)}" data-pick="${rgb.join(',')}" aria-label="Use ${hex}">
      <b class="font-display text-base">${hex}</b><span class="font-mono text-[11px] opacity-80">${Math.round(share * 100)}%</span></button>`;
  }).join('') : '<p class="text-sm text-softWhite/60">This picture is fully transparent, so it has no colours to list.</p>';
}

function pick(rgb, remember = true) {
  const hex = toHex(rgb);
  $('[data-cur-sw]', root).style.background = hex;
  $('[data-hint]', root).textContent = hex;
  $('[data-cur]', root).innerHTML = formats(rgb).map(([k, v]) => `
    <div class="flex items-center gap-2">
      <span class="mt-label w-9 shrink-0">${k}</span>
      <code class="ft-out text-sm text-softWhite flex-1 min-w-0 truncate">${esc(v)}</code>
      <button type="button" class="mt-btn mt-btn--sm" data-copy="${esc(v)}" aria-label="Copy ${k} ${esc(v)}">Copy</button>
    </div>`).join('');
  if (!remember) return;
  hist = [rgb, ...hist.filter(c => toHex(c) !== hex)].slice(0, KEEP);
  $('[data-hist]', root).innerHTML = hist.map(c => `<button type="button" class="w-9 h-9 rounded-md border border-black/20" style="background:${toHex(c)}" data-pick="${c.join(',')}" aria-label="Use ${toHex(c)}" title="${toHex(c)}"></button>`).join('');
}

const at = e => {
  const r = view.getBoundingClientRect();
  const x = Math.min(view.width - 1, Math.max(0, Math.floor((e.clientX - r.left) * view.width / r.width)));
  const y = Math.min(view.height - 1, Math.max(0, Math.floor((e.clientY - r.top) * view.height / r.height)));
  const p = (y * view.width + x) * 4, d = pixels.data;
  return [d[p], d[p + 1], d[p + 2]];
};
// Press and slide to look around; the colour under your finger shows live, and is kept when you let go.
let down = false;
view.addEventListener('pointerdown', e => { if (!pixels) return; down = true; view.setPointerCapture(e.pointerId); pick(at(e), false); });
view.addEventListener('pointermove', e => { if (pixels && (down || e.pointerType === 'mouse')) pick(at(e), false); });
view.addEventListener('pointerup', e => { if (!down) return; down = false; pick(at(e)); });
view.addEventListener('pointercancel', () => { down = false; });
view.addEventListener('pointerleave', () => { if (!down && hist[0]) pick(hist[0], false); });

root.addEventListener('click', e => {
  const c = e.target.closest('[data-copy]');
  if (c) { copyText(c.dataset.copy, c); return; }
  const p = e.target.closest('[data-pick]');
  if (p) { const rgb = p.dataset.pick.split(',').map(Number); pick(rgb); copyText(toHex(rgb)); }
});
$('[data-copy-all]', root).addEventListener('click', e => copyText(palette.map(c => toHex(c.rgb)).join(', '), e.currentTarget));
$('[data-new]', root).addEventListener('click', () => dz.open());
