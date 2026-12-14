import { mount, dropzone, download, flash, busy, zip, parseRanges, fmtBytes, baseName, esc, $, $$ } from '../ui.js';
import { openPdf, pdfLib, pdfBlob } from '../pdf.js';

const root = mount(`
  <div class="space-y-5">
    <div data-drop></div>
    <div class="space-y-5" data-work hidden>
      <div class="mt-row !py-3 gap-3"><span class="min-w-0 flex-1 text-sm text-softWhite truncate" data-name></span><button type="button" class="mt-btn mt-btn--sm" data-change>Change file</button></div>
      <div class="mt-seg" role="tablist" aria-label="Split mode">
        <button type="button" role="tab" data-mode="ranges" aria-selected="true">Pick pages</button>
        <button type="button" role="tab" data-mode="each" aria-selected="false">Every page</button>
      </div>
      <label class="ft-field max-w-md" data-ranges><span>Pages to keep</span><input class="mt-input" type="text" inputmode="numeric" placeholder="e.g. 1-3, 5, 9-" /></label>
      <p class="text-sm text-softWhite/60 hidden" data-each-note>Each page becomes its own PDF, downloaded together as a ZIP.</p>
      <button type="button" class="mt-btn mt-btn--primary" data-split>Split PDF</button>
    </div>
  </div>`);

let file = null, doc = null, mode = 'ranges';
const work = $('[data-work]', root), drop = $('[data-drop]', root);
const dz = dropzone(drop, {
  accept: ['application/pdf', '.pdf'], multiple: false, label: 'Add a PDF file',
  onFiles: async ([f]) => {
    try {
      doc = await openPdf(f); file = f;
      $('[data-name]', root).innerHTML = `${esc(f.name)} <span class="font-mono text-[11px] text-softWhite/50">· ${doc.getPageCount()} pages · ${fmtBytes(f.size)}</span>`;
      work.hidden = false; drop.hidden = true;
    } catch (err) { flash(drop, err.message); }
  },
});
$('[data-change]', root).addEventListener('click', () => dz.open());
$$('[data-mode]', root).forEach(b => b.addEventListener('click', () => {
  mode = b.dataset.mode;
  $$('[data-mode]', root).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  $('[data-ranges]', root).hidden = mode !== 'ranges';
  $('[data-each-note]', root).classList.toggle('hidden', mode !== 'each');
}));

$('[data-split]', root).addEventListener('click', e => busy(e.currentTarget, 'Splitting…', async () => {
  try {
    const { PDFDocument } = await pdfLib();
    const name = baseName(file.name);
    const total = doc.getPageCount();
    if (mode === 'ranges') {
      const idx = parseRanges($('[data-ranges] input', root).value, total);
      const out = await PDFDocument.create();
      (await out.copyPages(doc, idx)).forEach(p => out.addPage(p));
      download(pdfBlob(await out.save()), `${name}-pages.pdf`);
      flash(work, `Saved ${idx.length} page${idx.length > 1 ? 's' : ''}.`, 'ok');
    } else {
      const files = [];
      for (let i = 0; i < total; i++) {
        const out = await PDFDocument.create();
        out.addPage((await out.copyPages(doc, [i]))[0]);
        files.push({ name: `${name}-page-${String(i + 1).padStart(String(total).length, '0')}.pdf`, data: await out.save() });
      }
      download(await zip(files), `${name}-pages.zip`);
      flash(work, `Split into ${total} files.`, 'ok');
    }
  } catch (err) { flash(work, err.message); }
}));
