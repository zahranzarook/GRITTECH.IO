import { mount, dropzone, fileList, download, flash, busy, loadImage, canvasBlob, $ } from '../ui.js';
import { pdfLib, pdfBlob } from '../pdf.js';

// Page sizes in PDF points (1/72 inch).
const SIZES = { a4: [595.28, 841.89], letter: [612, 792] };
const MARGINS = { none: 0, small: 18, large: 42 };

const root = mount(`
  <div class="space-y-4">
    <div data-drop></div>
    <ol class="space-y-2" data-list></ol>
    <div class="space-y-4" data-options hidden>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label class="ft-field"><span>Page size</span><select class="mt-input" data-size><option value="a4">A4</option><option value="letter">US Letter</option><option value="fit">Fit to image</option></select></label>
        <label class="ft-field"><span>Orientation</span><select class="mt-input" data-orient><option value="auto">Automatic</option><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label>
        <label class="ft-field"><span>Margins</span><select class="mt-input" data-margin><option value="none">None</option><option value="small" selected>Small</option><option value="large">Large</option></select></label>
      </div>
      <div class="flex flex-wrap gap-3">
        <button type="button" class="mt-btn mt-btn--primary" data-go>Create PDF</button>
        <button type="button" class="mt-btn" data-add>Add more images</button>
      </div>
    </div>
  </div>`);

const items = [];
const opts = $('[data-options]', root);
const refresh = () => { opts.hidden = items.length === 0; };
const fl = fileList($('[data-list]', root), items, refresh);
const dz = dropzone($('[data-drop]', root), {
  accept: ['image/jpeg', 'image/png', 'image/webp', '.jpg', '.jpeg', '.png', '.webp'], label: 'Add images',
  hint: 'JPG, PNG or WebP',
  onFiles: files => {
    items.push(...files.map(f => ({ name: f.name, size: f.size, file: f, thumb: URL.createObjectURL(f) })));
    fl.render(); refresh();
  },
});
$('[data-add]', root).addEventListener('click', () => dz.open());

// Re-encode through a canvas: this applies the photo's EXIF rotation (phone pictures) and handles WebP.
async function encode(file) {
  const img = await loadImage(file);
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const ctx = c.getContext('2d');
  const png = file.type === 'image/png';
  if (!png) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
  ctx.drawImage(img, 0, 0);
  const blob = await canvasBlob(c, png ? 'image/png' : 'image/jpeg', 0.92);
  const out = { png, bytes: new Uint8Array(await blob.arrayBuffer()), w: c.width, h: c.height };
  c.width = c.height = 0;
  return out;
}

$('[data-go]', root).addEventListener('click', e => busy(e.currentTarget, 'Creating…', async () => {
  try {
    const { PDFDocument } = await pdfLib();
    const pdf = await PDFDocument.create();
    const size = $('[data-size]', root).value, orient = $('[data-orient]', root).value;
    const m = MARGINS[$('[data-margin]', root).value];
    for (const it of items) {
      const img = await encode(it.file);
      const emb = img.png ? await pdf.embedPng(img.bytes) : await pdf.embedJpg(img.bytes);
      let [pw, ph] = size === 'fit' ? [img.w * 0.75 + m * 2, img.h * 0.75 + m * 2] : SIZES[size];
      const land = orient === 'landscape' || (orient === 'auto' && img.w > img.h);
      if (size !== 'fit' && land !== pw > ph) [pw, ph] = [ph, pw];
      const s = Math.min((pw - m * 2) / img.w, (ph - m * 2) / img.h);
      const w = img.w * s, h = img.h * s;
      pdf.addPage([pw, ph]).drawImage(emb, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
    }
    download(pdfBlob(await pdf.save()), 'images.pdf');
    flash(opts, `Created a ${items.length}-page PDF.`, 'ok');
  } catch (err) { flash(opts, err.message || 'This image could not be read.'); }
}));
