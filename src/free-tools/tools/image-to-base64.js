// Image to Base64: turn an image into a Base64 string (raw, data URI, CSS or an HTML img tag), or paste Base64 and get the
// image back as a download. Runs in the browser.
import { mount, dropzone, download, copyText, fmtBytes, baseName, flash, esc, icon, $, $$ } from '../ui.js';

const ACCEPT = ['image/*', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.svg', '.ico', '.avif'];
const OUTS = [['uri', 'Data URI'], ['raw', 'Base64 only'], ['css', 'CSS'], ['html', 'HTML <img>']];
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/bmp': 'bmp', 'image/svg+xml': 'svg', 'image/x-icon': 'ico', 'image/vnd.microsoft.icon': 'ico', 'image/avif': 'avif' };

const seg = (name, label, opts, value) => `
  <div class="mt-seg self-start" role="tablist" aria-label="${label}" data-seg="${name}">
    ${opts.map(([v, l]) => `<button type="button" role="tab" data-v="${v}" aria-selected="${v === value}">${esc(l)}</button>`).join('')}
  </div>`;

const root = mount(`
  <div class="space-y-5">
    ${seg('dir', 'Direction', [['enc', 'Image → Base64'], ['dec', 'Base64 → Image']], 'enc')}
    <div data-panel="enc" class="space-y-5">
      <div data-drop></div>
      <div data-enc-out hidden class="space-y-4">
        <div class="mt-row !py-2.5 gap-3">
          <img alt="" class="w-12 h-12 object-contain rounded-md shrink-0 bg-black/20" data-thumb />
          <span class="min-w-0 flex-1"><span class="block text-sm text-softWhite truncate" data-fname></span><span class="block font-mono text-[11px] text-softWhite/60 ft-out" data-fmeta></span></span>
        </div>
        ${seg('out', 'Output', OUTS, 'uri')}
        <textarea class="mt-input w-full ft-code !text-xs !whitespace-pre-wrap break-all" rows="8" readonly spellcheck="false" aria-label="Base64 output" data-enc-text></textarea>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="mt-btn mt-btn--primary mt-btn--sm" data-copy>Copy</button>
          <button type="button" class="mt-btn mt-btn--sm" data-txt>${icon('i-down')} Download .txt</button>
        </div>
      </div>
    </div>
    <div data-panel="dec" class="space-y-4" hidden>
      <label class="ft-field"><span>Paste Base64 or a data URI</span>
        <textarea class="mt-input w-full ft-code !text-xs !whitespace-pre-wrap break-all" rows="8" spellcheck="false" placeholder="data:image/png;base64,iVBORw0KGgo…" data-dec-in></textarea>
      </label>
      <p class="text-sm" data-dec-msg aria-live="polite"></p>
      <div data-dec-out hidden class="space-y-3">
        <div class="mt-well p-3 flex justify-center"><img alt="Decoded image" class="max-w-full h-auto rounded" style="max-height:50vh;background:repeating-conic-gradient(#cfcfcf 0 25%,#f4f4f4 0 50%) 0 0/16px 16px" data-dec-img /></div>
        <button type="button" class="mt-btn mt-btn--primary mt-btn--sm" data-dec-dl>${icon('i-down')} Download image</button>
      </div>
    </div>
  </div>`);

// ---- Image → Base64 ------------------------------------------------------------------------------------
let enc = null, out = 'uri';
const readUrl = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(f); });

dropzone($('[data-drop]', root), { accept: ACCEPT, multiple: false, label: 'Choose an image', hint: 'JPG, PNG, WebP, GIF, SVG, ICO and more', onFiles: async ([f]) => {
  let uri;
  try { uri = await readUrl(f); } catch { flash($('[data-drop]', root), 'This file could not be read.'); return; }
  // Some files (.ico, .avif on some systems) come without a type: read it from the first bytes.
  if (!/^data:image\//.test(uri)) {
    let type = '';
    try { type = sniff(atob(uri.slice(uri.indexOf(',') + 1, uri.indexOf(',') + 41))); } catch { /* not an image */ }
    if (!type) { flash($('[data-drop]', root), 'This file does not look like an image.'); return; }
    uri = uri.replace(/^data:[^;,]*/, `data:${type}`);
  }
  enc = { file: f, uri, raw: uri.slice(uri.indexOf(',') + 1) };
  $('[data-thumb]', root).src = uri;
  $('[data-fname]', root).textContent = f.name;
  $('[data-fmeta]', root).textContent = `${fmtBytes(f.size)} → ${enc.raw.length.toLocaleString()} characters of Base64 (${fmtBytes(enc.raw.length)})`;
  $('[data-enc-out]', root).hidden = false;
  showEnc();
} });

function encText() {
  if (!enc) return '';
  if (out === 'raw') return enc.raw;
  if (out === 'css') return `background-image: url("${enc.uri}");`;
  if (out === 'html') return `<img src="${enc.uri}" alt="${esc(baseName(enc.file.name))}" />`;
  return enc.uri;
}
const showEnc = () => { $('[data-enc-text]', root).value = encText(); };
$('[data-copy]', root).addEventListener('click', e => copyText(encText(), e.currentTarget));
$('[data-txt]', root).addEventListener('click', () => { if (enc) download(new Blob([encText()], { type: 'text/plain' }), `${baseName(enc.file.name)}-base64.txt`); });

// ---- Base64 → Image ------------------------------------------------------------------------------------
// The type comes from the data URI if there is one, otherwise from the file's first bytes.
function sniff(b) {
  const h = [...b.slice(0, 12)].map(c => c.charCodeAt(0));
  if (h[0] === 0x89 && b.slice(1, 4) === 'PNG') return 'image/png';
  if (h[0] === 0xff && h[1] === 0xd8) return 'image/jpeg';
  if (b.startsWith('GIF8')) return 'image/gif';
  if (b.startsWith('RIFF') && b.slice(8, 12) === 'WEBP') return 'image/webp';
  if (b.startsWith('BM')) return 'image/bmp';
  if (h[0] === 0 && h[1] === 0 && h[2] === 1 && h[3] === 0) return 'image/x-icon';
  if (b.slice(4, 12) === 'ftypavif' || b.slice(4, 12) === 'ftypavis') return 'image/avif';
  if (/^\s*(<\?xml|<svg)/i.test(b)) return 'image/svg+xml';
  return '';
}
let dec = null;
function decode() {
  const msg = $('[data-dec-msg]', root), outEl = $('[data-dec-out]', root);
  let text = $('[data-dec-in]', root).value.trim();
  dec = null; outEl.hidden = true; msg.textContent = '';
  if (!text) return;
  let type = '';
  const m = text.match(/^data:([^;,]*)(;[^,]*)?,/i);
  if (m) {
    if (!/;base64/i.test(m[2] || '')) { setMsg('This data URI is not Base64-encoded.'); return; }
    type = m[1].toLowerCase(); text = text.slice(m[0].length);
  }
  text = text.replace(/^url\(["']?|["']?\)\s*;?$/g, '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  let bin;
  try { bin = atob(text.padEnd(Math.ceil(text.length / 4) * 4, '=')); } catch { setMsg('That is not valid Base64. Check that you copied all of it.'); return; }
  type = sniff(bin) || type;
  if (!type.startsWith('image/')) { setMsg('This Base64 decodes fine, but it is not an image this tool recognises (PNG, JPG, GIF, WebP, BMP, ICO, AVIF or SVG).'); return; }
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  const blob = new Blob([bytes], { type });
  const img = $('[data-dec-img]', root);
  if (img.src) URL.revokeObjectURL(img.src);
  img.src = URL.createObjectURL(blob);
  img.onload = () => setMsg(`${(EXT[type] || 'image').toUpperCase()} · ${img.naturalWidth}×${img.naturalHeight} px · ${fmtBytes(blob.size)}`, true);
  img.onerror = () => setMsg('The data looks like an image but your browser could not show it. It may be cut off or damaged.');
  dec = { blob, type };
  outEl.hidden = false;
}
function setMsg(t, ok = false) { const el = $('[data-dec-msg]', root); el.textContent = t; el.className = `text-sm ${ok ? 'text-industrialLime ft-out' : 'text-red-300'}`; }
let timer = 0;
$('[data-dec-in]', root).addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(decode, 200); });
$('[data-dec-dl]', root).addEventListener('click', () => { if (dec) download(dec.blob, `image.${EXT[dec.type] || 'png'}`); });

// ---- Tabs ----------------------------------------------------------------------------------------------
root.addEventListener('click', e => {
  const b = e.target.closest('[data-seg] button[data-v]'); if (!b) return;
  const segEl = b.closest('[data-seg]');
  $$('button', segEl).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  if (segEl.dataset.seg === 'dir') $$('[data-panel]', root).forEach(p => { p.hidden = p.dataset.panel !== b.dataset.v; });
  else { out = b.dataset.v; showEnc(); }
});
