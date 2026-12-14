// File converter wheel: a round "tangerine" of format segments. Drop a file on a segment to convert it to that format,
// or drop it in the centre and tap a segment that lights up. Everything runs in the browser.
import { mount, download, flash, fmtBytes, baseName, loadImage, canvasBlob, canEncode, zip, esc, $, $$ } from '../ui.js';
import { pdfLib, openRender, renderPage, pdfBlob } from '../pdf.js';

const isImage = f => /^image\/(jpeg|png|webp|gif|bmp|avif|svg\+xml|x-icon|vnd\.microsoft\.icon)$/.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|avif|svg|ico)$/i.test(f.name);
const isPdf = f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
const isAudio = f => f.type.startsWith('audio/') || /\.(mp3|wav|ogg|oga|m4a|aac|flac|opus|weba)$/i.test(f.name);
const kindOf = f => (isPdf(f) ? 'pdf' : isImage(f) ? 'image' : isAudio(f) ? 'audio' : null);
const extOf = f => (f.name.match(/\.([^.]+)$/) || [, ''])[1].toLowerCase().replace('jpeg', 'jpg');

// The segments. `from` = which kinds of file each one accepts.
const FORMATS = [
  { key: 'jpg', label: 'JPG', from: ['image', 'pdf'], note: 'Photo' },
  { key: 'png', label: 'PNG', from: ['image', 'pdf'], note: 'Lossless' },
  { key: 'webp', label: 'WEBP', from: ['image'], note: 'Web' },
  { key: 'pdf', label: 'PDF', from: ['image'], note: 'Document' },
  { key: 'ico', label: 'ICO', from: ['image'], note: 'Favicon' },
  { key: 'bmp', label: 'BMP', from: ['image'], note: 'Bitmap' },
  { key: 'wav', label: 'WAV', from: ['audio'], note: 'Audio' },
];
const ACCEPT = 'image/*,application/pdf,.pdf,audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.opus,.ico,.svg,.avif';

// ---- Wheel geometry ---------------------------------------------------------------
const R = 190, r = 66, N = FORMATS.length, STEP = (Math.PI * 2) / N, START = -Math.PI / 2 - STEP / 2;
const pt = (rad, a) => [rad * Math.cos(a), rad * Math.sin(a)].map(v => v.toFixed(2)).join(' ');
const wedge = i => {
  const a0 = START + i * STEP, a1 = a0 + STEP;
  return `M ${pt(r, a0)} L ${pt(R, a0)} A ${R} ${R} 0 0 1 ${pt(R, a1)} L ${pt(r, a1)} A ${r} ${r} 0 0 0 ${pt(r, a0)} Z`;
};
const mid = (rad, i) => { const a = START + (i + 0.5) * STEP; return [rad * Math.cos(a), rad * Math.sin(a)]; };

const root = mount(`
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
    <div class="lg:col-span-7 flex justify-center">
      <div class="ft-wheel" data-wheel>
        <svg viewBox="-200 -200 400 400" role="group" aria-label="Formats: drop a file on a format, or choose a file and pick one">
          ${FORMATS.map((f, i) => {
            const [lx, ly] = mid(132, i), [nx, ny] = mid(132, i);
            return `<g class="ft-seg" data-seg="${i}" role="button" tabindex="0" aria-label="Convert to ${f.label}">
              <path d="${wedge(i)}" />
              <text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" class="ft-seg__label">${f.label}</text>
              <text x="${nx.toFixed(1)}" y="${(ny + 16).toFixed(1)}" class="ft-seg__note">${f.note}</text>
            </g>`;
          }).join('')}
          <g class="ft-core" data-core role="button" tabindex="0" aria-label="Choose a file">
            <circle r="${r - 8}" />
            <text y="-6" class="ft-core__main" data-core-main>Drop a file</text>
            <text y="14" class="ft-core__sub" data-core-sub>or tap to choose</text>
          </g>
        </svg>
        <input type="file" class="sr-only" accept="${ACCEPT}" data-input />
      </div>
    </div>
    <div class="lg:col-span-5 space-y-4" data-side>
      <div class="space-y-2" data-intro>
        <p class="text-softWhite/80">Drag a file straight onto a format, or tap the centre to choose one. The formats your file can become light up.</p>
        <ul class="text-sm text-softWhite/65 space-y-1">
          <li><b class="text-softWhite/85">Images</b> (JPG, PNG, WebP, GIF, BMP, SVG, AVIF, ICO) → JPG, PNG, WebP, PDF, ICO, BMP</li>
          <li><b class="text-softWhite/85">PDF</b> → JPG or PNG, one image per page</li>
          <li><b class="text-softWhite/85">Audio</b> (MP3, M4A, OGG, FLAC, WAV) → WAV</li>
        </ul>
      </div>
      <div class="mt-well p-5 space-y-3" data-file hidden></div>
      <div class="mt-well p-5 space-y-3" data-result hidden></div>
    </div>
  </div>`);

const wheel = $('[data-wheel]', root), svg = $('svg', wheel), input = $('[data-input]', root);
const segs = $$('[data-seg]', root);
let file = null, kind = null, result = null, pending = null;

function setFile(f) {
  const k = kindOf(f);
  if (!k) { flash($('[data-side]', root), `${f.name} is not a file type this converter handles yet.`); return false; }
  file = f; kind = k;
  $('[data-core-main]', root).textContent = extOf(f).toUpperCase() || k.toUpperCase();
  $('[data-core-sub]', root).textContent = 'tap a format';
  segs.forEach((s, i) => {
    const ok = FORMATS[i].from.includes(k) && FORMATS[i].key !== extOf(f);
    s.classList.toggle('is-off', !ok);
    s.setAttribute('aria-disabled', String(!ok));
  });
  const box = $('[data-file]', root);
  box.hidden = false;
  box.innerHTML = `<span class="mt-label block">Your file</span><p class="text-softWhite truncate">${esc(f.name)}</p><p class="font-mono text-[11px] text-softWhite/50">${fmtBytes(f.size)}</p>`;
  $('[data-result]', root).hidden = true;
  return true;
}

function ok(i) { return file && FORMATS[i].from.includes(kind) && FORMATS[i].key !== extOf(file); }

async function convert(i) {
  if (!file) { pending = i; input.click(); return; }
  if (!ok(i)) { flash($('[data-side]', root), `A ${kind === 'audio' ? 'sound' : kind.toUpperCase()} file can't become ${FORMATS[i].label} here.`); return; }
  const f = FORMATS[i];
  segs.forEach(s => s.classList.remove('is-active'));
  segs[i].classList.add('is-active', 'is-busy');
  const res = $('[data-result]', root);
  res.hidden = false;
  res.innerHTML = `<p class="text-softWhite/75">Converting to ${f.label}…</p>`;
  try {
    result = await ENGINES[kind](file, f.key, msg => { res.innerHTML = `<p class="text-softWhite/75">${esc(msg)}</p>`; });
    res.innerHTML = `
      <span class="mt-label text-industrialLime block">Ready</span>
      <p class="text-softWhite"><span class="text-softWhite/60">${esc(file.name)}</span> → <b>${esc(result.name)}</b></p>
      <p class="font-mono text-[11px] text-softWhite/50">${fmtBytes(result.blob.size)}${result.note ? ` · ${esc(result.note)}` : ''}</p>
      <div class="flex flex-wrap gap-3 pt-1"><button type="button" class="mt-btn mt-btn--primary" data-dl>Download ${esc(f.label)}</button><button type="button" class="mt-btn" data-again>Convert another file</button></div>`;
    $('[data-dl]', res).addEventListener('click', () => download(result.blob, result.name));
    $('[data-again]', res).addEventListener('click', () => input.click());
  } catch (err) {
    res.innerHTML = `<p class="text-red-300 text-sm">${esc(err.message || 'This file could not be converted.')}</p>`;
  } finally { segs[i].classList.remove('is-busy'); }
}

// ---- Events -------------------------------------------------------------------
input.addEventListener('change', () => {
  const f = input.files[0]; input.value = '';
  if (f && setFile(f) && pending !== null) { const p = pending; pending = null; convert(p); }
});
const core = $('[data-core]', root);
core.addEventListener('click', () => { pending = null; input.click(); });
segs.forEach((s, i) => {
  s.addEventListener('click', () => convert(i));
  s.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); convert(i); } });
});
core.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });

// Which segment is under the pointer while dragging (null = the centre or outside the wheel).
function segAt(e) {
  const b = svg.getBoundingClientRect();
  const x = ((e.clientX - b.left) / b.width) * 400 - 200, y = ((e.clientY - b.top) / b.height) * 400 - 200;
  const d = Math.hypot(x, y);
  if (d < r || d > R) return null;
  let a = Math.atan2(y, x) - START;
  a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return Math.floor(a / STEP);
}
let hover = null;
const setHover = i => { if (hover === i) return; hover = i; segs.forEach((s, j) => s.classList.toggle('is-hover', j === i)); };
wheel.addEventListener('dragover', e => { e.preventDefault(); wheel.classList.add('is-drag'); setHover(segAt(e)); });
wheel.addEventListener('dragleave', e => { if (!wheel.contains(e.relatedTarget)) { wheel.classList.remove('is-drag'); setHover(null); } });
wheel.addEventListener('drop', e => {
  e.preventDefault(); wheel.classList.remove('is-drag');
  const i = segAt(e); setHover(null);
  const f = e.dataTransfer.files[0];
  if (f && setFile(f) && i !== null) convert(i);
});
// Dropping a file anywhere else on the page shouldn't open it in the browser tab.
window.addEventListener('dragover', e => e.preventDefault());
window.addEventListener('drop', e => e.preventDefault());

// ---- Engines --------------------------------------------------------------------
const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

function toCanvas(img, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, bg = null) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const ctx = c.getContext('2d');
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height); }
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

// SVGs without a size draw at 0×0 or 300×150: give them a sensible size.
async function imageOf(f) {
  const img = await loadImage(f);
  if (/svg/.test(f.type) || /\.svg$/i.test(f.name)) {
    const w = img.naturalWidth || 1024, h = img.naturalHeight || 1024;
    const s = Math.max(1, 2048 / Math.max(w, h));
    return { img, w: w * s, h: h * s };
  }
  return { img, w: img.naturalWidth, h: img.naturalHeight };
}

function bmp(canvas) {
  const { width: w, height: h } = canvas;
  const px = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  const row = Math.ceil((w * 3) / 4) * 4, size = 54 + row * h;
  const buf = new ArrayBuffer(size), v = new DataView(buf), out = new Uint8Array(buf);
  v.setUint16(0, 0x4d42, true); v.setUint32(2, size, true); v.setUint32(10, 54, true);
  v.setUint32(14, 40, true); v.setInt32(18, w, true); v.setInt32(22, h, true);
  v.setUint16(26, 1, true); v.setUint16(28, 24, true); v.setUint32(34, row * h, true);
  v.setInt32(38, 2835, true); v.setInt32(42, 2835, true);
  for (let y = 0; y < h; y++) {
    const o = 54 + (h - 1 - y) * row;
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4, a = px[p + 3] / 255;
      // Flatten transparency onto white: BMP readers rarely support alpha.
      out[o + x * 3] = px[p + 2] * a + 255 * (1 - a);
      out[o + x * 3 + 1] = px[p + 1] * a + 255 * (1 - a);
      out[o + x * 3 + 2] = px[p] * a + 255 * (1 - a);
    }
  }
  return new Blob([buf], { type: 'image/bmp' });
}

// Favicon .ico with PNG images at the standard sizes up to the source size.
async function ico(img, w, h) {
  const sizes = [16, 32, 48, 64, 128, 256].filter((s, i) => i < 3 || s <= Math.max(w, h));
  const pngs = [];
  for (const s of sizes) {
    const c = document.createElement('canvas'); c.width = c.height = s;
    const k = Math.min(s / w, s / h), dw = w * k, dh = h * k;
    const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (s - dw) / 2, (s - dh) / 2, dw, dh);
    pngs.push(new Uint8Array(await (await canvasBlob(c, 'image/png')).arrayBuffer()));
  }
  const head = new DataView(new ArrayBuffer(6 + 16 * sizes.length));
  head.setUint16(2, 1, true); head.setUint16(4, sizes.length, true);
  let off = head.byteLength;
  sizes.forEach((s, i) => {
    const e = 6 + i * 16;
    head.setUint8(e, s >= 256 ? 0 : s); head.setUint8(e + 1, s >= 256 ? 0 : s);
    head.setUint16(e + 4, 1, true); head.setUint16(e + 6, 32, true);
    head.setUint32(e + 8, pngs[i].length, true); head.setUint32(e + 12, off, true);
    off += pngs[i].length;
  });
  return { blob: new Blob([head.buffer, ...pngs], { type: 'image/x-icon' }), note: `${sizes.join(', ')} px` };
}

const ENGINES = {
  async image(f, to) {
    const { img, w, h } = await imageOf(f);
    const name = `${baseName(f.name)}.${to}`;
    if (to === 'jpg' || to === 'png' || to === 'webp') {
      let type = MIME[to], outName = name, note = '';
      if (to === 'webp' && !canEncode('image/webp')) { type = 'image/png'; outName = `${baseName(f.name)}.png`; note = 'This browser cannot make WebP, so it was saved as PNG'; }
      const c = toCanvas(img, w, h, to === 'jpg' ? '#ffffff' : null);
      return { blob: await canvasBlob(c, type, 0.92), name: outName, note: note || `${c.width}×${c.height}` };
    }
    if (to === 'bmp') return { blob: bmp(toCanvas(img, w, h)), name, note: `${Math.round(w)}×${Math.round(h)}` };
    if (to === 'ico') return { ...(await ico(img, w, h)), name };
    if (to === 'pdf') {
      const { PDFDocument } = await pdfLib();
      const pdf = await PDFDocument.create();
      const png = /png|svg|gif|webp/.test(f.type) || /\.(png|svg|gif|webp)$/i.test(f.name);
      const c = toCanvas(img, w, h, png ? null : '#ffffff');
      const bytes = new Uint8Array(await (await canvasBlob(c, png ? 'image/png' : 'image/jpeg', 0.92)).arrayBuffer());
      const emb = png ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
      const pw = c.width * 0.75, ph = c.height * 0.75; // 96 px per inch → points
      pdf.addPage([pw, ph]).drawImage(emb, { x: 0, y: 0, width: pw, height: ph });
      return { blob: pdfBlob(await pdf.save()), name, note: '1 page' };
    }
    throw new Error('Unsupported format.');
  },

  async pdf(f, to, progress) {
    const doc = await openRender(f);
    const type = MIME[to];
    const pages = [];
    try {
      for (let n = 1; n <= doc.numPages; n++) {
        progress(`Page ${n} of ${doc.numPages}…`);
        const { canvas } = await renderPage(doc, n, 150 / 72);
        pages.push(await canvasBlob(canvas, type, 0.9));
        canvas.width = canvas.height = 0;
      }
    } finally { doc.destroy(); }
    if (pages.length === 1) return { blob: pages[0], name: `${baseName(f.name)}.${to}`, note: '150 DPI' };
    const pad = String(pages.length).length;
    const blob = await zip(pages.map((b, i) => ({ name: `${baseName(f.name)}-page-${String(i + 1).padStart(pad, '0')}.${to}`, data: b })));
    return { blob, name: `${baseName(f.name)}-${to}.zip`, note: `${pages.length} pages in a ZIP · 150 DPI` };
  },

  async audio(f, to) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    let audio;
    try {
      audio = await ctx.decodeAudioData(await f.arrayBuffer());
    } catch {
      throw new Error(`This browser can't read ${f.name}. Try Chrome or Edge, or a different audio format.`);
    } finally { ctx.close?.(); }
    if (to !== 'wav') throw new Error('Unsupported format.');
    return { blob: wav(audio), name: `${baseName(f.name)}.wav`, note: `${audio.sampleRate / 1000} kHz · 16-bit · ${audio.numberOfChannels === 1 ? 'mono' : 'stereo'}` };
  },
};

function wav(audio) {
  const ch = Math.min(audio.numberOfChannels, 2), rate = audio.sampleRate, len = audio.length;
  const data = Array.from({ length: ch }, (_, c) => audio.getChannelData(c));
  const bytes = len * ch * 2, buf = new ArrayBuffer(44 + bytes), v = new DataView(buf);
  const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + bytes, true); str(8, 'WAVE'); str(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, rate, true);
  v.setUint32(28, rate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, bytes, true);
  let o = 44;
  for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) {
    const s = Math.max(-1, Math.min(1, data[c][i]));
    v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2;
  }
  return new Blob([buf], { type: 'audio/wav' });
}
