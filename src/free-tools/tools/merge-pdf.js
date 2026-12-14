import { mount, dropzone, fileList, download, flash, busy, $ } from '../ui.js';
import { openPdf, pdfLib, pdfBlob } from '../pdf.js';

const root = mount(`
  <div class="space-y-4">
    <div data-drop></div>
    <ol class="space-y-2" data-list></ol>
    <div class="flex flex-wrap items-center gap-3" data-actions hidden>
      <button type="button" class="mt-btn mt-btn--primary" data-merge>Merge PDF</button>
      <button type="button" class="mt-btn" data-add>Add more files</button>
      <span class="text-sm text-softWhite/60" data-count></span>
    </div>
  </div>`);

let items = [];
const list = $('[data-list]', root), actions = $('[data-actions]', root);
const refresh = () => {
  actions.hidden = items.length === 0;
  $('[data-count]', root).textContent = items.length === 1 ? 'Add at least one more PDF to merge.' : `${items.length} files`;
  $('[data-merge]', root).disabled = items.length < 2;
};
const fl = fileList(list, items, refresh);
const dz = dropzone($('[data-drop]', root), {
  accept: ['application/pdf', '.pdf'], label: 'Add PDF files',
  onFiles: files => { items.push(...files.map(f => ({ name: f.name, size: f.size, file: f }))); fl.render(); refresh(); },
});
$('[data-add]', root).addEventListener('click', () => dz.open());

$('[data-merge]', root).addEventListener('click', e => busy(e.currentTarget, 'Merging…', async () => {
  try {
    const { PDFDocument } = await pdfLib();
    const out = await PDFDocument.create();
    for (const it of items) {
      const src = await openPdf(it.file);
      const pages = await out.copyPages(src, src.getPageIndices());
      pages.forEach(p => out.addPage(p));
    }
    download(pdfBlob(await out.save()), 'merged.pdf');
    flash(actions, `Merged ${items.length} files into ${out.getPageCount()} pages.`, 'ok');
  } catch (err) { flash(actions, err.message); }
}));
refresh();
