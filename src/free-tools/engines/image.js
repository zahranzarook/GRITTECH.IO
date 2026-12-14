// Image tangerine engine: JPG, PNG, WebP, GIF, BMP, TIFF, ICO and PDF, all made in the browser.
// Reads anything the browser can decode, plus TIFF (via utif, MIT). GIF output uses gifenc (MIT); PDF uses pdf-lib.
import { loadImage, canvasBlob, canEncode, baseName } from '../ui.js';
import { pdfLib, pdfBlob } from '../pdf.js';

const EXT = { jpg: 'jpg', jpeg: 'jpg', jfif: 'jpg', png: 'png', webp: 'webp', gif: 'gif', bmp: 'bmp', tif: 'tiff', tiff: 'tiff', ico: 'ico', svg: 'svg', avif: 'avif' };
const TYPE = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/bmp': 'bmp', 'image/tiff': 'tiff',
  'image/x-icon': 'ico', 'image/vnd.microsoft.icon': 'ico', 'image/svg+xml': 'svg', 'image/avif': 'avif' };
const LABEL = { svg: 'SVG', avif: 'AVIF' };

export const imageEngine = {
  family: 'image',
  formats: [
    { key: 'jpg', label: 'JPG', note: 'JPEG photo' },
    { key: 'png', label: 'PNG', note: 'Lossless' },
    { key: 'webp', label: 'WEBP', note: 'Web' },
    { key: 'gif', label: 'GIF', note: 'Graphics' },
    { key: 'bmp', label: 'BMP', note: 'Bitmap' },
    { key: 'tiff', label: 'TIFF', note: 'Print' },
    { key: 'ico', label: 'ICO', note: 'Favicon' },
    { key: 'pdf', label: 'PDF', note: 'Document' },
  ],
  accept: 'image/*,.jpg,.jpeg,.jfif,.png,.webp,.gif,.bmp,.tif,.tiff,.ico,.svg,.avif',
  intro: `<p>Drag images straight onto a format, or tap the centre to choose them. The formats your image can become light up.</p>
    <p class="text-sm text-softWhite/65"><b class="text-softWhite/85">Opens</b> JPG/JPEG, PNG, WebP, GIF, BMP, TIFF, ICO, SVG and AVIF.<br/><b class="text-softWhite/85">Several files?</b> Drop them together and get one ZIP.</p>`,

  identify(f) {
    const ext = (f.name.match(/\.([^.]+)$/) || [, ''])[1].toLowerCase();
    return EXT[ext] || TYPE[f.type] || null;
  },
  canConvert: (from, to) => from !== to,

  async convert(f, to) {
    const from = this.identify(f);
    const { source, w, h } = await decode(f, from);
    const name = `${baseName(f.name)}.${to === 'jpg' ? 'jpg' : to}`;
    const size = `${w}×${h}`;
    if (to === 'jpg' || to === 'png' || to === 'webp') {
      if (to === 'webp' && !canEncode('image/webp')) {
        return { blob: await canvasBlob(draw(source, w, h), 'image/png'), name: `${baseName(f.name)}.png`, note: 'This browser cannot make WebP, so it was saved as PNG' };
      }
      const type = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[to];
      return { blob: await canvasBlob(draw(source, w, h, to === 'jpg' ? '#ffffff' : null), type, 0.92), name, note: size };
    }
    if (to === 'gif') return { blob: await gif(draw(source, w, h)), name, note: `${size} · 256 colours${from === 'gif' ? '' : ''}` };
    if (to === 'bmp') return { blob: bmp(draw(source, w, h)), name, note: size };
    if (to === 'tiff') return { blob: tiff(draw(source, w, h)), name, note: size };
    if (to === 'ico') return { ...(await ico(source, w, h)), name };
    if (to === 'pdf') return { blob: await pdf(source, w, h, from), name, note: '1 page' };
    throw new Error('Unsupported format.');
  },
};

// ---- Reading -----------------------------------------------------------------------
async function decode(f, from) {
  if (from === 'tiff') {
    const { default: UTIF } = await import('utif');
    const buf = await f.arrayBuffer();
    const ifds = UTIF.decode(buf);
    if (!ifds.length) throw new Error(`${f.name} could not be read as a TIFF.`);
    UTIF.decodeImage(buf, ifds[0]);
    const w = ifds[0].width, h = ifds[0].height;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(UTIF.toRGBA8(ifds[0]).buffer), w, h), 0, 0);
    return { source: c, w, h };
  }
  let img;
  try { img = await loadImage(f); } catch {
    throw new Error(`This browser can't open ${f.name}.${from === 'avif' ? ' Try Chrome, Edge or Safari for AVIF.' : ''}`);
  }
  let w = img.naturalWidth, h = img.naturalHeight;
  if (from === 'svg') { // SVGs often have no fixed size: render at up to 2048 px.
    w = w || 1024; h = h || 1024;
    const s = 2048 / Math.max(w, h);
    if (s > 1) { w *= s; h *= s; }
  }
  return { source: img, w: Math.round(w), h: Math.round(h) };
}

function draw(source, w, h, bg = null) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w); c.height = Math.max(1, h);
  const ctx = c.getContext('2d');
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height); }
  ctx.drawImage(source, 0, 0, c.width, c.height);
  return c;
}

const pixels = c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data;

// ---- Writers -----------------------------------------------------------------------
async function gif(c) {
  const { GIFEncoder, quantize, applyPalette } = await import('gifenc');
  const data = pixels(c);
  const palette = quantize(data, 256, { format: 'rgba4444', oneBitAlpha: true });
  const index = applyPalette(data, palette, 'rgba4444');
  const enc = GIFEncoder();
  const t = palette.findIndex(p => p[3] === 0);
  enc.writeFrame(index, c.width, c.height, { palette, transparent: t >= 0, transparentIndex: Math.max(t, 0) });
  enc.finish();
  return new Blob([enc.bytes()], { type: 'image/gif' });
}

function bmp(c) {
  const { width: w, height: h } = c, px = pixels(c);
  const row = Math.ceil((w * 3) / 4) * 4, size = 54 + row * h;
  const buf = new ArrayBuffer(size), v = new DataView(buf), out = new Uint8Array(buf);
  v.setUint16(0, 0x4d42, true); v.setUint32(2, size, true); v.setUint32(10, 54, true);
  v.setUint32(14, 40, true); v.setInt32(18, w, true); v.setInt32(22, h, true);
  v.setUint16(26, 1, true); v.setUint16(28, 24, true); v.setUint32(34, row * h, true);
  v.setInt32(38, 2835, true); v.setInt32(42, 2835, true);
  for (let y = 0; y < h; y++) {
    const o = 54 + (h - 1 - y) * row;
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4, a = px[p + 3] / 255; // flatten transparency onto white
      out[o + x * 3] = px[p + 2] * a + 255 * (1 - a);
      out[o + x * 3 + 1] = px[p + 1] * a + 255 * (1 - a);
      out[o + x * 3 + 2] = px[p] * a + 255 * (1 - a);
    }
  }
  return new Blob([buf], { type: 'image/bmp' });
}

// Baseline TIFF: uncompressed 8-bit RGBA, one strip. Opens in Photoshop, Preview, GIMP and print workflows.
function tiff(c) {
  const { width: w, height: h } = c, px = pixels(c);
  const tags = 12, ifd = 8, extra = ifd + 2 + tags * 12 + 4, bps = extra, xres = bps + 8, yres = xres + 8, data = yres + 8;
  const buf = new ArrayBuffer(data + px.length), v = new DataView(buf);
  v.setUint16(0, 0x4949, true); v.setUint16(2, 42, true); v.setUint32(4, ifd, true);
  v.setUint16(ifd, tags, true);
  const T = [
    [256, 4, 1, w], [257, 4, 1, h], [258, 3, 4, bps], [259, 3, 1, 1], [262, 3, 1, 2], [273, 4, 1, data],
    [277, 3, 1, 4], [278, 4, 1, h], [279, 4, 1, px.length], [282, 5, 1, xres], [283, 5, 1, yres], [338, 3, 1, 2],
  ];
  T.forEach(([tag, type, count, value], i) => {
    const o = ifd + 2 + i * 12;
    v.setUint16(o, tag, true); v.setUint16(o + 2, type, true); v.setUint32(o + 4, count, true);
    if (type === 3 && count === 1) v.setUint16(o + 8, value, true); else v.setUint32(o + 8, value, true);
  });
  v.setUint32(ifd + 2 + tags * 12, 0, true);
  [8, 8, 8, 8].forEach((b, i) => v.setUint16(bps + i * 2, b, true));
  v.setUint32(xres, 72, true); v.setUint32(xres + 4, 1, true); v.setUint32(yres, 72, true); v.setUint32(yres + 4, 1, true);
  new Uint8Array(buf, data).set(px);
  return new Blob([buf], { type: 'image/tiff' });
}

// Favicon .ico holding PNG images at the standard sizes up to the source size.
async function ico(source, w, h) {
  const sizes = [16, 32, 48, 64, 128, 256].filter((s, i) => i < 3 || s <= Math.max(w, h));
  const pngs = [];
  for (const s of sizes) {
    const c = document.createElement('canvas'); c.width = c.height = s;
    const k = Math.min(s / w, s / h), dw = w * k, dh = h * k;
    const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, (s - dw) / 2, (s - dh) / 2, dw, dh);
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

async function pdf(source, w, h, from) {
  const { PDFDocument } = await pdfLib();
  const doc = await PDFDocument.create();
  const photo = from === 'jpg';
  const c = draw(source, w, h, photo ? '#ffffff' : null);
  const bytes = new Uint8Array(await (await canvasBlob(c, photo ? 'image/jpeg' : 'image/png', 0.92)).arrayBuffer());
  const emb = photo ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
  const pw = w * 0.75, ph = h * 0.75; // 96 px per inch → points
  doc.addPage([pw, ph]).drawImage(emb, { x: 0, y: 0, width: pw, height: ph });
  return pdfBlob(await doc.save());
}

export { LABEL };
