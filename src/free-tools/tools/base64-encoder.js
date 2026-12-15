// Base64 encode and decode. Text is converted to UTF-8 bytes first, so accents, Arabic and emoji round-trip
// correctly. Supports the URL-safe alphabet (- and _) and files (as Base64 or a data: URI). Nothing is sent.
import { mount, download, store, copyText, flash, fmtBytes, baseName, $, $$ } from '../ui.js';

const CHUNK = 0x8000;
function bytesToB64(bytes, urlSafe) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += CHUNK) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
  const s = btoa(bin);
  return urlSafe ? s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : s;
}
// Accepts standard or URL-safe Base64, with or without padding and with any whitespace or line breaks.
function b64ToBytes(text) {
  let s = text.trim().replace(/^data:[^,]*;base64,/i, '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (/[^A-Za-z0-9+/=]/.test(s)) {
    const bad = s.match(/[^A-Za-z0-9+/=]/)[0];
    throw new Error(`"${bad}" is not a Base64 character. Base64 uses A–Z, a–z, 0–9, + / (or - _) and = padding.`);
  }
  s = s.replace(/=+$/, '');
  if (s.includes('=')) throw new Error('The = padding can only appear at the end.');
  if (s.length % 4 === 1) throw new Error('This Base64 is the wrong length; part of it may be missing.');
  s += '='.repeat((4 - (s.length % 4)) % 4);
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

let opt = { mode: 'encode', urlSafe: false, wrap: false, ...store.get('base64', {}) };
let lastBytes = null; // decoded bytes that are not text, offered as a download
let fileName = 'decoded';

const root = mount(`
  <div class="space-y-4">
    <div class="flex flex-wrap items-center gap-2">
      <div class="mt-seg" role="tablist" aria-label="Direction">
        <button type="button" role="tab" data-mode="encode">Encode</button>
        <button type="button" role="tab" data-mode="decode">Decode</button>
      </div>
      <label class="mt-check"><input type="checkbox" data-k="urlSafe" /> URL-safe (- _ no padding)</label>
      <label class="mt-check" data-wrap-box><input type="checkbox" data-k="wrap" /> Line breaks every 76</label>
    </div>
    <label class="ft-field"><span data-in-label>Text</span>
      <textarea class="mt-input ft-code min-h-[180px] !whitespace-pre-wrap" rows="8" spellcheck="false" autocapitalize="off" autocomplete="off" data-in></textarea>
    </label>
    <div class="flex flex-wrap gap-2">
      <button type="button" class="mt-btn mt-btn--sm" data-swap>⇅ Swap</button>
      <label class="mt-btn mt-btn--sm cursor-pointer">File to Base64<input type="file" class="sr-only" data-file /></label>
      <button type="button" class="mt-btn mt-btn--sm" data-clear>Clear</button>
    </div>
    <label class="ft-field"><span data-out-label>Base64</span>
      <textarea class="mt-input ft-code min-h-[180px] !whitespace-pre-wrap break-all" rows="8" readonly spellcheck="false" data-out></textarea>
    </label>
    <div class="min-h-[24px]" data-status aria-live="polite"></div>
    <div class="flex flex-wrap gap-2" data-actions>
      <button type="button" class="mt-btn mt-btn--primary mt-btn--sm" data-copy>Copy</button>
      <button type="button" class="mt-btn mt-btn--sm" data-download>Download</button>
      <button type="button" class="mt-btn mt-btn--sm" data-copy-uri hidden>Copy as data: URI</button>
    </div>
  </div>`);

const inp = $('[data-in]', root), out = $('[data-out]', root), status = $('[data-status]', root);
let fileInfo = null; // { name, type, b64 } when a file was converted

const say = (msg, kind = 'info') => { status.innerHTML = ''; const p = document.createElement('p'); p.className = `text-sm ${kind === 'error' ? 'text-red-300' : 'text-softWhite/60'}`; p.textContent = msg; status.append(p); };
const wrap76 = s => (opt.wrap && !opt.urlSafe ? s.replace(/(.{76})(?=.)/g, '$1\n') : s);

function syncForm() {
  $$('[data-mode]', root).forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === opt.mode)));
  $$('[data-k]', root).forEach(el => { el.checked = !!opt[el.dataset.k]; });
  const enc = opt.mode === 'encode';
  $('[data-in-label]', root).textContent = enc ? 'Text' : 'Base64';
  $('[data-out-label]', root).textContent = enc ? 'Base64' : 'Text';
  inp.placeholder = enc ? 'Type or paste text to encode…' : 'Paste Base64 to decode…';
  $('[data-wrap-box]', root).hidden = !enc;
}

function run() {
  lastBytes = null;
  $('[data-copy-uri]', root).hidden = !fileInfo;
  if (fileInfo) {
    out.value = wrap76(opt.urlSafe ? fileInfo.b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : fileInfo.b64);
    say(`${fileInfo.name} · ${fmtBytes(fileInfo.size)} → ${out.value.replace(/\n/g, '').length.toLocaleString()} Base64 characters`);
    return;
  }
  const text = inp.value;
  if (!text) { out.value = ''; status.innerHTML = ''; return; }
  if (opt.mode === 'encode') {
    const bytes = new TextEncoder().encode(text);
    out.value = wrap76(bytesToB64(bytes, opt.urlSafe));
    say(`${bytes.length.toLocaleString()} bytes (UTF-8) → ${out.value.replace(/\n/g, '').length.toLocaleString()} characters`);
    return;
  }
  let bytes;
  try { bytes = b64ToBytes(text); } catch (e) { out.value = ''; say(e.message, 'error'); return; }
  try {
    out.value = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    say(`Decoded ${bytes.length.toLocaleString()} bytes of UTF-8 text.`);
  } catch {
    lastBytes = bytes;
    out.value = '';
    say(`This decodes to ${fmtBytes(bytes.length)} of binary data (not text), such as an image or file. Press Download to save it.`);
  }
}

function setMode(m) { opt.mode = m; store.set('base64', opt); syncForm(); run(); }
$('[role="tablist"]', root).addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) { fileInfo = null; setMode(b.dataset.mode); } });
inp.addEventListener('input', () => { fileInfo = null; run(); });
root.addEventListener('change', e => {
  const el = e.target.closest('[data-k]'); if (!el) return;
  opt[el.dataset.k] = el.checked; store.set('base64', opt); run();
});
$('[data-swap]', root).addEventListener('click', () => {
  if (fileInfo || lastBytes) { flash(status, 'Swap works with text. Download the file instead.'); return; }
  const o = out.value;
  inp.value = opt.mode === 'encode' ? o.replace(/\n/g, '') : o;
  setMode(opt.mode === 'encode' ? 'decode' : 'encode');
});
$('[data-clear]', root).addEventListener('click', () => { inp.value = ''; fileInfo = null; inp.disabled = false; run(); inp.focus(); });

$('[data-file]', root).addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  if (f.size > 50 * 1024 * 1024) { flash(status, 'Please choose a file under 50 MB. Base64 makes files about a third bigger.'); return; }
  const bytes = new Uint8Array(await f.arrayBuffer());
  fileInfo = { name: f.name, size: f.size, type: f.type || 'application/octet-stream', b64: bytesToB64(bytes, false) };
  fileName = baseName(f.name) || 'file';
  inp.value = '';
  if (opt.mode !== 'encode') { opt.mode = 'encode'; syncForm(); }
  inp.placeholder = `${f.name} is loaded. Type here to switch back to text.`;
  run();
});

$('[data-copy]', root).addEventListener('click', e => { if (out.value) copyText(out.value, e.currentTarget); });
$('[data-copy-uri]', root).addEventListener('click', e => { if (fileInfo) copyText(`data:${fileInfo.type};base64,${fileInfo.b64}`, e.currentTarget); });
$('[data-download]', root).addEventListener('click', () => {
  if (lastBytes) { download(new Blob([lastBytes], { type: 'application/octet-stream' }), `${fileName === 'decoded' ? 'decoded' : fileName}.bin`); return; }
  if (!out.value) { flash(status, 'There is nothing to download yet.'); return; }
  const name = opt.mode === 'encode' ? `${fileInfo ? fileName : 'encoded'}.b64.txt` : 'decoded.txt';
  download(new Blob([out.value], { type: 'text/plain' }), name);
});

syncForm();
run();
