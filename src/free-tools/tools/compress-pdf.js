import { mount, dropzone, download, flash, busy, fmtBytes, baseName, canvasBlob, esc, $, $$ } from '../ui.js';
import { openPdf, openRender, renderPage, pdfLib, pdfBlob } from '../pdf.js';

// Strong mode presets: page resolution and JPEG quality.
const LEVELS = { high: [150, 0.8, 'Better quality'], medium: [120, 0.65, 'Balanced'], low: [96, 0.5, 'Smallest file'] };

const root = mount(`
  <div class="space-y-5">
    <div data-drop></div>
    <div class="space-y-5" data-work hidden>
      <div class="mt-row !py-3 gap-3"><span class="min-w-0 flex-1 text-sm text-softWhite truncate" data-name></span><button type="button" class="mt-btn mt-btn--sm" data-change>Change file</button></div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Compression">
        <label class="mt-well p-4 flex gap-3 cursor-pointer"><input type="radio" name="ft-mode" value="light" checked class="mt-1 accent-[rgb(var(--c-lime))]" />
          <span><b class="block font-display text-softWhite">Light</b><span class="text-sm text-softWhite/65">Keeps text selectable and searchable. Best for documents made on a computer.</span></span></label>
        <label class="mt-well p-4 flex gap-3 cursor-pointer"><input type="radio" name="ft-mode" value="strong" class="mt-1 accent-[rgb(var(--c-lime))]" />
          <span><b class="block font-display text-softWhite">Strong</b><span class="text-sm text-softWhite/65">Turns pages into optimised images. Much smaller for scans and photos; text is no longer selectable.</span></span></label>
      </div>
      <div class="mt-seg" role="tablist" aria-label="Strong compression level" data-levels hidden>
        ${Object.entries(LEVELS).map(([k, v], i) => `<button type="button" role="tab" data-level="${k}" aria-selected="${i === 1}">${v[2]}</button>`).join('')}
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <button type="button" class="mt-btn mt-btn--primary" data-go>Compress PDF</button>
        <span class="text-sm text-softWhite/60" data-progress></span>
      </div>
      <div class="mt-well p-5 space-y-3" data-result hidden></div>
    </div>
  </div>`);

let file = null, level = 'medium', result = null;
const work = $('[data-work]', root), drop = $('[data-drop]', root), res = $('[data-result]', root);
const mode = () => $('input[name="ft-mode"]:checked', root).value;
const dz = dropzone(drop, {
  accept: ['application/pdf', '.pdf'], multiple: false, label: 'Add a PDF file',
  onFiles: ([f]) => {
    file = f; res.hidden = true;
    $('[data-name]', root).innerHTML = `${esc(f.name)} <span class="font-mono text-[11px] text-softWhite/50">· ${fmtBytes(f.size)}</span>`;
    work.hidden = false; drop.hidden = true;
  },
});
$('[data-change]', root).addEventListener('click', () => dz.open());
$$('input[name="ft-mode"]', root).forEach(r => r.addEventListener('change', () => { $('[data-levels]', root).hidden = mode() !== 'strong'; }));
$$('[data-level]', root).forEach(b => b.addEventListener('click', () => {
  level = b.dataset.level;
  $$('[data-level]', root).forEach(x => x.setAttribute('aria-selected', String(x === b)));
}));

async function light() {
  const doc = await openPdf(file);
  return doc.save({ useObjectStreams: true });
}

async function strong(progress) {
  const [dpi, q] = LEVELS[level];
  const { PDFDocument } = await pdfLib();
  const src = await openRender(file);
  const out = await PDFDocument.create();
  for (let n = 1; n <= src.numPages; n++) {
    progress(`Page ${n} of ${src.numPages}…`);
    const { canvas, width, height } = await renderPage(src, n, dpi / 72);
    const jpg = await out.embedJpg(new Uint8Array(await (await canvasBlob(canvas, 'image/jpeg', q)).arrayBuffer()));
    canvas.width = canvas.height = 0; // free the pixels straight away
    out.addPage([width, height]).drawImage(jpg, { x: 0, y: 0, width, height });
  }
  await src.destroy();
  return out.save({ useObjectStreams: true });
}

$('[data-go]', root).addEventListener('click', e => busy(e.currentTarget, 'Compressing…', async () => {
  const progress = msg => { $('[data-progress]', root).textContent = msg; };
  try {
    const bytes = mode() === 'light' ? await light() : await strong(progress);
    result = pdfBlob(bytes);
    const saved = 1 - result.size / file.size;
    res.hidden = false;
    res.innerHTML = saved > 0.01 ? `
      <p class="ft-out text-softWhite text-lg">${fmtBytes(file.size)} → <b class="text-industrialLime">${fmtBytes(result.size)}</b> <span class="text-softWhite/60 text-sm">(${Math.round(saved * 100)}% smaller)</span></p>
      <button type="button" class="mt-btn mt-btn--primary" data-dl>Download compressed PDF</button>` : `
      <p class="text-softWhite/80">This PDF is already well compressed: the result would not be smaller${mode() === 'light' ? '. Try Strong for scanned or photo-heavy files.' : '. Try the Smallest file level, or keep the original.'}</p>`;
    $('[data-dl]', res)?.addEventListener('click', () => download(result, `${baseName(file.name)}-compressed.pdf`));
  } catch (err) { flash(work, err.message); } finally { progress(''); }
}));
