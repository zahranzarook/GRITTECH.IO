// UUID generator: version 4 (random) and version 7 (time-ordered, RFC 9562), up to 1,000 at a time.
// Randomness comes from crypto.getRandomValues; nothing is stored or sent.
import { mount, download, store, copyText, flash, $, $$ } from '../ui.js';

const MAX = 1000;
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
const fmt = h => `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;

function v4() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  return fmt(hex(b));
}

// v7: 48-bit Unix time in ms, then 12 bits used as a counter within the same millisecond (seeded at random) so a
// batch made in one millisecond still sorts in the order it was made, then 62 random bits.
let lastMs = -1, seq = 0;
function v7() {
  let ms = Date.now();
  if (ms <= lastMs) {
    ms = lastMs;
    seq++;
    if (seq > 0xfff) { ms = ++lastMs; seq = crypto.getRandomValues(new Uint16Array(1))[0] & 0x7ff; }
  } else seq = crypto.getRandomValues(new Uint16Array(1))[0] & 0x7ff;
  lastMs = ms;
  const b = crypto.getRandomValues(new Uint8Array(16));
  for (let i = 0; i < 6; i++) b[i] = Math.floor(ms / 2 ** (8 * (5 - i))) & 0xff;
  b[6] = 0x70 | (seq >> 8);
  b[7] = seq & 0xff;
  b[8] = (b[8] & 0x3f) | 0x80;
  return fmt(hex(b));
}

let opt = { ver: '4', count: 10, upper: false, hyphens: true, braces: false, ...store.get('uuid-gen', {}) };

const root = mount(`
  <div class="space-y-5">
    <div class="flex flex-wrap items-end gap-3">
      <div class="mt-seg" role="tablist" aria-label="UUID version">
        <button type="button" role="tab" data-ver="4">Version 4</button>
        <button type="button" role="tab" data-ver="7">Version 7</button>
      </div>
      <label class="ft-field w-28"><span>How many</span><input class="mt-input" type="number" inputmode="numeric" min="1" max="${MAX}" step="1" data-k="count" /></label>
      <button type="button" class="mt-btn mt-btn--primary" data-gen>Generate</button>
    </div>
    <div class="flex flex-wrap gap-1">
      <label class="mt-check"><input type="checkbox" data-k="upper" /> Uppercase</label>
      <label class="mt-check"><input type="checkbox" data-k="hyphens" /> Hyphens</label>
      <label class="mt-check"><input type="checkbox" data-k="braces" /> Braces { }</label>
    </div>
    <p class="text-xs text-softWhite/60" data-ver-note></p>
    <label class="ft-field"><span>Your UUIDs <b class="ft-out text-softWhite" data-n></b></span>
      <textarea class="mt-input ft-code min-h-[260px]" rows="12" readonly spellcheck="false" wrap="off" data-out></textarea>
    </label>
    <div class="flex flex-wrap gap-2" data-actions>
      <button type="button" class="mt-btn mt-btn--sm" data-copy>Copy all</button>
      <button type="button" class="mt-btn mt-btn--sm" data-download>Download .txt</button>
    </div>

    <div class="mt-well p-4 space-y-3">
      <h2 class="mt-label">Check a UUID</h2>
      <input class="mt-input ft-out" type="text" spellcheck="false" autocomplete="off" placeholder="Paste a UUID to see its version" data-inspect />
      <p class="text-sm text-softWhite/70 ft-out break-all" data-inspect-out aria-live="polite"></p>
    </div>
  </div>`);

const out = $('[data-out]', root);
const NOTES = {
  4: 'Version 4 is fully random (122 random bits). The most widely used kind.',
  7: 'Version 7 starts with the current time, so new IDs sort in creation order. Good for database keys.',
};

function syncForm() {
  $$('[data-ver]', root).forEach(b => b.setAttribute('aria-selected', String(b.dataset.ver === opt.ver)));
  $$('[data-k]', root).forEach(el => { if (el.type === 'checkbox') el.checked = !!opt[el.dataset.k]; else el.value = opt[el.dataset.k]; });
  $('[data-ver-note]', root).textContent = NOTES[opt.ver];
}

function shape(u) {
  let s = opt.hyphens ? u : u.replace(/-/g, '');
  if (opt.upper) s = s.toUpperCase();
  return opt.braces ? `{${s}}` : s;
}

function generate() {
  let n = Math.floor(+opt.count);
  if (!(n >= 1)) n = 1;
  if (n > MAX) { n = MAX; flash($('[data-actions]', root), `Up to ${MAX} at a time.`, 'info'); }
  opt.count = n;
  $('[data-k="count"]', root).value = n;
  const make = opt.ver === '7' ? v7 : v4;
  const ids = Array.from({ length: n }, () => shape(make()));
  out.value = ids.join('\n');
  $('[data-n]', root).textContent = `(${n.toLocaleString()})`;
  store.set('uuid-gen', opt);
}

function inspect() {
  const s = $('[data-inspect]', root).value.trim().replace(/^\{|\}$/g, '').replace(/^urn:uuid:/i, '');
  const el = $('[data-inspect-out]', root);
  if (!s) { el.textContent = ''; return; }
  const h = s.replace(/-/g, '').toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(h) || (s.includes('-') && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s))) {
    el.className = 'text-sm text-red-300 ft-out break-all'; el.textContent = 'Not a valid UUID. A UUID has 32 hex digits, usually as 8-4-4-4-12.'; return;
  }
  el.className = 'text-sm text-softWhite/70 ft-out break-all';
  if (/^0{32}$/.test(h)) { el.textContent = 'The nil UUID (all zeros).'; return; }
  if (/^f{32}$/.test(h)) { el.textContent = 'The max UUID (all ones).'; return; }
  const ver = parseInt(h[12], 16), variant = parseInt(h[16], 16);
  const varName = variant < 8 ? 'NCS (old)' : variant < 12 ? 'RFC 9562 / 4122' : variant < 14 ? 'Microsoft' : 'reserved';
  let line = `Version ${ver} · variant ${varName}`;
  if (ver === 7 || ver === 6 || ver === 1) {
    let ms;
    if (ver === 7) ms = parseInt(h.slice(0, 12), 16);
    else {
      const ts = ver === 1 ? BigInt(`0x${h.slice(13, 16)}${h.slice(8, 12)}${h.slice(0, 8)}`) : BigInt(`0x${h.slice(0, 12)}${h.slice(13, 16)}`);
      ms = Number((ts - 122192928000000000n) / 10000n);
    }
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) line += ` · created ${d.toISOString().replace('T', ' ').replace('Z', ' UTC')}`;
  }
  el.textContent = line;
}

$('[role="tablist"]', root).addEventListener('click', e => {
  const b = e.target.closest('[data-ver]'); if (!b) return;
  opt.ver = b.dataset.ver; syncForm(); generate();
});
root.addEventListener('change', e => {
  const el = e.target.closest('[data-k]'); if (!el) return;
  opt[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value;
  generate();
});
$('[data-k="count"]', root).addEventListener('keydown', e => { if (e.key === 'Enter') { opt.count = e.target.value; generate(); } });
$('[data-gen]', root).addEventListener('click', () => { opt.count = $('[data-k="count"]', root).value; generate(); });
$('[data-copy]', root).addEventListener('click', e => copyText(out.value, e.currentTarget));
$('[data-download]', root).addEventListener('click', () => download(new Blob([`${out.value}\n`], { type: 'text/plain' }), `uuids-v${opt.ver}.txt`));
$('[data-inspect]', root).addEventListener('input', inspect);

syncForm();
generate();
