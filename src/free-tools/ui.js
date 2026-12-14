// Shared helpers for the free tools. Everything here runs in the visitor's browser: files are read with the File API,
// processed in memory and handed back as downloads. Nothing is uploaded.

export const $ = (sel, el = document) => el.querySelector(sel);
export const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const icon = (id, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#${id}"/></svg>`;

// The tool's container on the page. Clears the "Loading the tool…" text and sets the tool's markup.
export function mount(html) {
  const root = document.getElementById('ft-root');
  root.innerHTML = html;
  return root;
}

export function fmtBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export const baseName = name => name.replace(/\.[^.]+$/, '');

export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function copyText(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
    if (btn) { const old = btn.textContent; btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = old; }, 1400); }
  } catch { /* clipboard blocked: the text is still on screen to copy by hand */ }
}

// A drop area plus a hidden file input. Calls onFiles(File[]) with the files that match `accept`.
// accept: list of MIME types or extensions, e.g. ['application/pdf', '.pdf'].
export function dropzone(el, { accept, multiple = true, label, hint = '', onFiles }) {
  const acceptAttr = accept.join(',');
  el.innerHTML = `
    <label class="ft-drop" tabindex="-1">
      <input type="file" class="sr-only" accept="${esc(acceptAttr)}" ${multiple ? 'multiple' : ''} />
      <span class="mt-key !w-12 text-industrialLime mx-auto">${icon('i-down', '')}</span>
      <span class="block font-display font-bold text-softWhite text-lg">${esc(label)}</span>
      <span class="block text-sm text-softWhite/60">or drop ${multiple ? 'files' : 'a file'} here${hint ? ` · ${esc(hint)}` : ''}</span>
      <span class="mt-btn mt-btn--primary mt-btn--sm mx-auto pointer-events-none">Choose ${multiple ? 'files' : 'file'}</span>
    </label>`;
  const drop = $('.ft-drop', el), input = $('input', el);
  const ok = f => accept.some(a => a.startsWith('.') ? f.name.toLowerCase().endsWith(a) : a.endsWith('/*') ? f.type.startsWith(a.slice(0, -1)) : f.type === a);
  const take = list => {
    const files = [...list].filter(ok);
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
    else if (list.length) flash(el, 'That file type is not supported here.');
  };
  input.addEventListener('change', () => { take(input.files); input.value = ''; });
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('is-over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('is-over'));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('is-over'); take(e.dataTransfer.files); });
  return { open: () => input.click() };
}

// A short message under an element (errors, results).
export function flash(el, msg, kind = 'error') {
  let box = el.querySelector(':scope > [data-ft-flash]');
  if (!box) { box = document.createElement('p'); box.dataset.ftFlash = ''; el.append(box); }
  box.className = `mt-2 text-sm ${kind === 'error' ? 'text-red-300' : 'text-industrialLime'}`;
  box.textContent = msg;
  clearTimeout(box._t);
  box._t = setTimeout(() => box.remove(), 6000);
}

// Busy state for an action button while work runs.
export async function busy(btn, label, work) {
  const old = btn.innerHTML;
  btn.disabled = true;
  btn.textContent = label;
  try { return await work(); } finally { btn.disabled = false; btn.innerHTML = old; }
}

// ---- Images -------------------------------------------------------------------
export async function loadImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  } finally { setTimeout(() => URL.revokeObjectURL(url), 0); }
}

export const canvasBlob = (canvas, type, quality) => new Promise((res, rej) =>
  canvas.toBlob(b => (b ? res(b) : rej(new Error('This browser could not encode the image.'))), type, quality));

export const MIME_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// Can this browser encode the type? (Older Safari cannot encode WebP and silently falls back to PNG.)
export function canEncode(type) {
  const c = document.createElement('canvas');
  c.width = c.height = 1;
  return c.toDataURL(type).startsWith(`data:${type}`);
}

// ---- ZIP (stored, no compression: the PDFs and images inside are already compressed) ----------
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
// files: [{ name, data: Uint8Array | Blob }]
export async function zip(files) {
  const enc = new TextEncoder();
  const parts = [], central = [];
  let offset = 0;
  const now = new Date();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  for (const f of files) {
    const data = f.data instanceof Blob ? new Uint8Array(await f.data.arrayBuffer()) : f.data;
    const name = enc.encode(f.name);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint16(6, 0x0800, true);
    local.setUint16(10, dosTime, true); local.setUint16(12, dosDate, true);
    local.setUint32(14, crc, true); local.setUint32(18, data.length, true); local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    parts.push(local.buffer, name, data);
    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true); cd.setUint16(8, 0x0800, true);
    cd.setUint16(12, dosTime, true); cd.setUint16(14, dosDate, true);
    cd.setUint32(16, crc, true); cd.setUint32(20, data.length, true); cd.setUint32(24, data.length, true);
    cd.setUint16(28, name.length, true); cd.setUint32(42, offset, true);
    central.push(cd.buffer, name);
    offset += 30 + name.length + data.length;
  }
  const cdSize = central.reduce((s, p) => s + (p.byteLength ?? p.length), 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
}

// ---- Sortable file list (used by the PDF and image-to-PDF tools) ------------------------
// items: array of { id, name, size, thumb? }. Re-renders on change; calls onChange(items) after reorder/remove.
export function fileList(el, items, onChange) {
  const render = () => {
    el.innerHTML = items.map((it, i) => `
      <li class="mt-row !py-2.5 gap-3" draggable="true" data-i="${i}">
        <span class="font-mono text-[11px] text-industrialSage w-6 shrink-0 text-right">${i + 1}</span>
        ${it.thumb ? `<img src="${it.thumb}" alt="" class="w-10 h-10 object-cover rounded-md shrink-0" />` : `<span class="mt-key !w-10 shrink-0 text-industrialLime">${icon('i-file', '')}</span>`}
        <span class="min-w-0 flex-1"><span class="block text-sm text-softWhite truncate">${esc(it.name)}</span><span class="block font-mono text-[11px] text-softWhite/50">${esc(it.meta || fmtBytes(it.size))}</span></span>
        <button type="button" class="mt-btn mt-btn--sm !px-2" data-up="${i}" aria-label="Move ${esc(it.name)} up" ${i === 0 ? 'disabled' : ''}>↑</button>
        <button type="button" class="mt-btn mt-btn--sm !px-2" data-down="${i}" aria-label="Move ${esc(it.name)} down" ${i === items.length - 1 ? 'disabled' : ''}>↓</button>
        <button type="button" class="mt-btn mt-btn--sm !px-2" data-del="${i}" aria-label="Remove ${esc(it.name)}">${icon('i-close')}</button>
      </li>`).join('');
  };
  const move = (from, to) => { if (to < 0 || to >= items.length) return; items.splice(to, 0, items.splice(from, 1)[0]); render(); onChange(items); };
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.up) move(+b.dataset.up, +b.dataset.up - 1);
    else if (b.dataset.down) move(+b.dataset.down, +b.dataset.down + 1);
    else if (b.dataset.del) { items.splice(+b.dataset.del, 1); render(); onChange(items); }
  });
  let dragFrom = null;
  el.addEventListener('dragstart', e => { dragFrom = +e.target.closest('li')?.dataset.i; e.dataTransfer.effectAllowed = 'move'; });
  el.addEventListener('dragover', e => { if (dragFrom !== null) e.preventDefault(); });
  el.addEventListener('drop', e => {
    const li = e.target.closest('li'); if (!li || dragFrom === null) return;
    e.preventDefault(); e.stopPropagation();
    move(dragFrom, +li.dataset.i); dragFrom = null;
  });
  el.addEventListener('dragend', () => { dragFrom = null; });
  render();
  return { render };
}

// Remember small form values on this device only (invoice details, tool settings).
export const store = {
  get(key, fallback) { try { const v = localStorage.getItem(`grit-ft:${key}`); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(`grit-ft:${key}`, JSON.stringify(value)); } catch { /* storage full or blocked */ } },
  del(key) { try { localStorage.removeItem(`grit-ft:${key}`); } catch { /* ignore */ } },
};

// Parse "1-3, 5, 9-" into zero-based page indexes, within 1..total. Throws a readable error.
export function parseRanges(text, total) {
  const out = [];
  for (const raw of text.split(',').map(s => s.trim()).filter(Boolean)) {
    const m = raw.match(/^(\d+)?\s*(?:-\s*(\d+)?)?$/);
    if (!m || (!m[1] && !m[2])) throw new Error(`"${raw}" is not a page number or range.`);
    const isRange = raw.includes('-');
    const a = m[1] ? +m[1] : 1;
    const b = isRange ? (m[2] ? +m[2] : total) : a;
    if (a < 1 || b > total || a > b) throw new Error(`"${raw}" is outside pages 1–${total}.`);
    for (let p = a; p <= b; p++) out.push(p - 1);
  }
  if (!out.length) throw new Error('Type at least one page, for example 1-3, 5.');
  return out;
}
