// PDF engines for the free tools, loaded on demand so a page only downloads what it uses.
// pdf-lib (MIT) builds and edits PDFs; pdf.js (Apache-2.0, Mozilla) renders pages to images. Both run locally.

export const pdfLib = () => import('pdf-lib');

let pdfjsPromise;
export function pdfjs() {
  pdfjsPromise ||= Promise.all([
    import('pdfjs-dist/build/pdf.min.mjs'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]).then(([lib, worker]) => {
    lib.GlobalWorkerOptions.workerSrc = worker.default;
    return lib;
  });
  return pdfjsPromise;
}

// Opens a PDF with pdf-lib. Turns the library's errors into messages people understand.
export async function openPdf(file) {
  const { PDFDocument } = await pdfLib();
  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    return await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (e) {
    if (/encrypt/i.test(e.message)) throw new Error(`${file.name} is password-protected. Remove the password in your PDF reader first.`);
    throw new Error(`${file.name} could not be read as a PDF.`);
  }
}

// Opens a PDF with pdf.js for rendering.
export async function openRender(file) {
  const lib = await pdfjs();
  try {
    return await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  } catch (e) {
    if (e?.name === 'PasswordException') throw new Error(`${file.name} is password-protected. Remove the password in your PDF reader first.`);
    throw new Error(`${file.name} could not be read as a PDF.`);
  }
}

// Draws one page (1-based) at `scale` (1 = 72 DPI) onto a new canvas, on a white background.
export async function renderPage(doc, n, scale) {
  const page = await doc.getPage(n);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport }).promise;
  page.cleanup();
  return { canvas, width: page.view[2] - page.view[0], height: page.view[3] - page.view[1] };
}

export const pdfBlob = bytes => new Blob([bytes], { type: 'application/pdf' });
