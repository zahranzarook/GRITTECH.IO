// Hash generator: MD5 (implemented below in plain JavaScript) and SHA-1, SHA-256, SHA-384 and SHA-512 (the browser's
// Web Crypto API) of text or a file, all at once, with a compare box. Text is hashed as UTF-8. Nothing is sent.
import { mount, copyText, flash, fmtBytes, esc, $, $$ } from '../ui.js';

// ---- MD5 (RFC 1321) -------------------------------------------------------------------------------------
const S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);

function md5(bytes) {
  const len = bytes.length;
  const total = (((len + 8) >> 6) + 1) * 64;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[len] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(total - 8, (len * 8) >>> 0, true);
  dv.setUint32(total - 4, Math.floor(len / 0x20000000), true);
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  const M = new Uint32Array(16);
  for (let off = 0; off < total; off += 64) {
    for (let j = 0; j < 16; j++) M[j] = dv.getUint32(off + j * 4, true);
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F, g;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) & 15; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) & 15; }
      else { F = C ^ (B | ~D); g = (7 * i) & 15; }
      F = (F + A + K[i] + M[g]) | 0;
      A = D; D = C; C = B;
      B = (B + ((F << S[i]) | (F >>> (32 - S[i])))) | 0;
    }
    a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
  }
  const out = new DataView(new ArrayBuffer(16));
  [a0, b0, c0, d0].forEach((v, i) => out.setUint32(i * 4, v >>> 0, true));
  return new Uint8Array(out.buffer);
}

const ALGOS = [['MD5', null], ['SHA-1', 'SHA-1'], ['SHA-256', 'SHA-256'], ['SHA-384', 'SHA-384'], ['SHA-512', 'SHA-512']];
const toHex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

async function hashAll(bytes) {
  const out = {};
  out.MD5 = toHex(md5(bytes));
  for (const [name, algo] of ALGOS) if (algo) out[name] = toHex(await crypto.subtle.digest(algo, bytes));
  return out;
}

const root = mount(`
  <div class="space-y-4">
    <div class="mt-seg" role="tablist" aria-label="Input">
      <button type="button" role="tab" aria-selected="true" data-src="text">Text</button>
      <button type="button" role="tab" aria-selected="false" data-src="file">File</button>
    </div>
    <label class="ft-field" data-panel="text"><span>Text</span>
      <textarea class="mt-input ft-code min-h-[140px] !whitespace-pre-wrap" rows="6" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Type or paste text. It is hashed as UTF-8, exactly as typed (spaces and line breaks count)." data-text></textarea>
    </label>
    <div data-panel="file" hidden></div>
    <div class="flex flex-wrap items-center gap-2">
      <label class="mt-check"><input type="checkbox" data-upper /> Uppercase</label>
      <span class="text-xs text-softWhite/60" data-info aria-live="polite"></span>
    </div>
    <ul class="space-y-2" data-results></ul>
    <label class="ft-field"><span>Compare with an expected hash</span>
      <input class="mt-input ft-out" type="text" spellcheck="false" autocomplete="off" placeholder="Paste the checksum from the download page" data-expect />
    </label>
    <p class="text-sm min-h-[1.5em]" data-match aria-live="polite"></p>
  </div>`);

const ta = $('[data-text]', root), results = $('[data-results]', root);
let src = 'text', file = null, hashes = null, runId = 0;

function showRows() {
  const upper = $('[data-upper]', root).checked;
  results.innerHTML = ALGOS.map(([name]) => {
    const h = hashes ? (upper ? hashes[name].toUpperCase() : hashes[name]) : '';
    return `<li class="mt-row !py-2.5 gap-3 !items-start" data-algo="${name}">
      <span class="mt-label w-16 shrink-0 pt-1">${name}</span>
      <code class="ft-out text-[13px] text-softWhite break-all flex-1 min-w-0" data-h>${h ? esc(h) : '<span class="text-softWhite/40">—</span>'}</code>
      <button type="button" class="mt-btn mt-btn--sm shrink-0" data-copy="${name}" ${h ? '' : 'disabled'}>Copy</button>
    </li>`;
  }).join('');
  compare();
}

function compare() {
  const want = $('[data-expect]', root).value.trim().toLowerCase().replace(/^[a-z0-9-]+[:=]\s*/i, '').replace(/\s+/g, '');
  const box = $('[data-match]', root);
  $$('[data-algo]', root).forEach(li => li.classList.remove('!border-industrialLime', 'ring-1', 'ring-industrialLime'));
  if (!want) { box.textContent = ''; return; }
  if (!hashes) { box.className = 'text-sm text-softWhite/60'; box.textContent = 'Add text or a file to compare.'; return; }
  const hit = ALGOS.find(([n]) => hashes[n] === want);
  if (hit) {
    box.className = 'text-sm text-industrialLime font-semibold';
    box.textContent = `✓ Match: the ${hit[0]} hash is identical.`;
    $(`[data-algo="${hit[0]}"]`, root).classList.add('ring-1', 'ring-industrialLime');
  } else {
    box.className = 'text-sm text-red-300 font-semibold';
    const lens = { 32: 'MD5', 40: 'SHA-1', 64: 'SHA-256', 96: 'SHA-384', 128: 'SHA-512' };
    box.textContent = `✗ No match.${lens[want.length] ? ` It looks like a ${lens[want.length]} hash, and it is different.` : ' Check that you pasted the whole hash.'}`;
  }
}

async function run() {
  const id = ++runId;
  const info = $('[data-info]', root);
  let bytes;
  if (src === 'text') {
    if (!ta.value) { hashes = null; info.textContent = ''; showRows(); return; }
    bytes = new TextEncoder().encode(ta.value);
    info.textContent = `${bytes.length.toLocaleString()} bytes`;
  } else {
    if (!file) { hashes = null; info.textContent = ''; showRows(); return; }
    info.textContent = `Hashing ${file.name}…`;
    try { bytes = new Uint8Array(await file.arrayBuffer()); } catch { flash(root, 'That file could not be read.'); return; }
    if (id !== runId) return;
  }
  try {
    const h = await hashAll(bytes);
    if (id !== runId) return;
    hashes = h;
    if (src === 'file') info.textContent = `${file.name} · ${fmtBytes(file.size)}`;
  } catch {
    flash(root, 'Your browser could not compute SHA hashes here. Open this page over https in an up-to-date browser.');
    return;
  }
  showRows();
}

// File panel uses a simple picker so the chosen file name stays visible.
$('[data-panel="file"]', root).innerHTML = `
  <label class="ft-drop" data-drop>
    <input type="file" class="sr-only" data-file />
    <span class="block font-display font-bold text-softWhite text-lg" data-file-name>Choose a file to hash</span>
    <span class="block text-sm text-softWhite/60">or drop it here · any type · it stays on your device</span>
    <span class="mt-btn mt-btn--primary mt-btn--sm mx-auto pointer-events-none">Choose file</span>
  </label>`;
const pickFile = f => { if (!f) return; file = f; $('[data-file-name]', root).textContent = f.name; run(); };
$('[data-file]', root).addEventListener('change', e => { pickFile(e.target.files[0]); e.target.value = ''; });
const drop = $('[data-drop]', root);
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('is-over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('is-over'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('is-over'); pickFile(e.dataTransfer.files[0]); });

$('[role="tablist"]', root).addEventListener('click', e => {
  const b = e.target.closest('[data-src]'); if (!b) return;
  src = b.dataset.src;
  $$('[data-src]', root).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  $$('[data-panel]', root).forEach(p => { p.hidden = p.dataset.panel !== src; });
  run();
});
let timer;
ta.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, ta.value.length > 100_000 ? 300 : 60); });
$('[data-upper]', root).addEventListener('change', showRows);
$('[data-expect]', root).addEventListener('input', compare);
results.addEventListener('click', e => {
  const b = e.target.closest('[data-copy]'); if (!b || !hashes) return;
  const h = hashes[b.dataset.copy];
  copyText($('[data-upper]', root).checked ? h.toUpperCase() : h, b);
});

showRows();
