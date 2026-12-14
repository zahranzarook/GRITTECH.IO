import { mount, dropzone, download, flash, busy, zip, fmtBytes, baseName, canvasBlob, esc, $, $$ } from '../ui.js';
import { openRender, renderPage } from '../pdf.js';

const DPI = { standard: [150, 'Standard · 150 DPI'], high: [220, 'High · 220 DPI'], print: [300, 'Print · 300 DPI'] };

const root = mount(`
  <div class="space-y-5">
    <div data-drop></div>
    <div class="space-y-5" data-work hidden>
      <div class="mt-row !py-3 gap-3"><span class="min-w-0 flex-1 text-sm text-softWhite truncate" data-name></span><button type="button" class="mt-btn mt-btn--sm" data-change>Change file</button></div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <label class="ft-field"><span>Format</span><select class="mt-input" data-fmt><option value="image/jpeg">JPG</option><option value="image/png">PNG</option></select></label>
        <label class="ft-field"><span>Resolution</span><select class="mt-input" data-dpi>${Object.entries(DPI).map(([k, v]) => `<option value="${k}">${v[1]}</option>`).join('')}</select></label>
        <button type="button" class="mt-btn mt-btn--primary" data-all>Download all (ZIP)</button>
      </div>
      <p class="text-sm text-softWhite/60" data-progress></p>
      <ul class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3" data-pages></ul>
    </div>
  </div>`);

let file = null, doc = null;
const work = $('[data-work]', root), drop = $('[data-drop]', root), grid = $('[data-pages]', root);
const fmt = () => $('[data-fmt]', root).value;
const ext = () => (fmt() === 'image/png' ? 'png' : 'jpg');
const pad = n => String(n).padStart(String(doc.numPages).length, '0');

async function pageBlob(n) {
  const { canvas } = await renderPage(doc, n, DPI[$('[data-dpi]', root).value][0] / 72);
  const blob = await canvasBlob(canvas, fmt(), 0.9);
  canvas.width = canvas.height = 0;
  return blob;
}

async function thumbs() {
  grid.innerHTML = Array.from({ length: doc.numPages }, (_, i) => `
    <li class="mt-well p-2 space-y-2">
      <div class="aspect-[3/4] bg-white/5 rounded-md overflow-hidden flex items-center justify-center" data-thumb="${i + 1}"><span class="font-mono text-[11px] text-softWhite/40">Page ${i + 1}</span></div>
      <button type="button" class="mt-btn mt-btn--sm w-full" data-page="${i + 1}">Page ${i + 1} ↓</button>
    </li>`).join('');
  const current = doc;
  for (let n = 1; n <= doc.numPages && current === doc; n++) {
    const { canvas } = await renderPage(doc, n, 0.35);
    canvas.className = 'w-full h-full object-contain';
    canvas.setAttribute('aria-label', `Preview of page ${n}`);
    $(`[data-thumb="${n}"]`, grid)?.replaceChildren(canvas);
  }
}

const dz = dropzone(drop, {
  accept: ['application/pdf', '.pdf'], multiple: false, label: 'Add a PDF file',
  onFiles: async ([f]) => {
    try {
      const next = await openRender(f);
      if (doc) doc.destroy();
      doc = next; file = f;
      $('[data-name]', root).innerHTML = `${esc(f.name)} <span class="font-mono text-[11px] text-softWhite/50">· ${doc.numPages} pages · ${fmtBytes(f.size)}</span>`;
      work.hidden = false; drop.hidden = true;
      thumbs();
    } catch (err) { flash(drop, err.message); }
  },
});
$('[data-change]', root).addEventListener('click', () => dz.open());

grid.addEventListener('click', e => {
  const b = e.target.closest('[data-page]'); if (!b) return;
  const n = +b.dataset.page;
  busy(b, '…', async () => {
    try { download(await pageBlob(n), `${baseName(file.name)}-page-${pad(n)}.${ext()}`); } catch (err) { flash(work, err.message); }
  });
});

$('[data-all]', root).addEventListener('click', e => busy(e.currentTarget, 'Converting…', async () => {
  const progress = $('[data-progress]', root);
  try {
    const files = [];
    for (let n = 1; n <= doc.numPages; n++) {
      progress.textContent = `Page ${n} of ${doc.numPages}…`;
      files.push({ name: `${baseName(file.name)}-page-${pad(n)}.${ext()}`, data: await pageBlob(n) });
    }
    download(await zip(files), `${baseName(file.name)}-${ext()}.zip`);
  } catch (err) { flash(work, err.message); } finally { progress.textContent = ''; }
}));
