// UTM link builder: adds utm_source, utm_medium, utm_campaign, utm_term and utm_content to a link, keeping any query
// parameters and #anchor the link already has. Shows a QR code of the result (qrcode-generator). Nothing is sent.
import qrcode from 'qrcode-generator';
import { mount, download, store, copyText, flash, esc, $, $$ } from '../ui.js';

qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

const PARAMS = [
  ['source', 'Source', 'utm_source', 'Where the traffic comes from: google, facebook, newsletter', true],
  ['medium', 'Medium', 'utm_medium', 'The type of traffic: cpc, social, email', true],
  ['campaign', 'Campaign', 'utm_campaign', 'The campaign name: summer_sale', true],
  ['term', 'Term (optional)', 'utm_term', 'Paid keywords: running_shoes', false],
  ['content', 'Content (optional)', 'utm_content', 'Tells ads or links apart: banner_a', false],
];
const PRESETS = [
  ['Google Ads', { source: 'google', medium: 'cpc' }],
  ['Facebook', { source: 'facebook', medium: 'social' }],
  ['Instagram', { source: 'instagram', medium: 'social' }],
  ['LinkedIn', { source: 'linkedin', medium: 'social' }],
  ['Newsletter', { source: 'newsletter', medium: 'email' }],
  ['WhatsApp', { source: 'whatsapp', medium: 'social' }],
];

let state = { url: '', source: '', medium: '', campaign: '', term: '', content: '', lower: true, spaces: '_', ...store.get('utm-builder', {}) };

const root = mount(`
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
    <div class="lg:col-span-7 space-y-5">
      <label class="ft-field"><span>Website link</span>
        <input class="mt-input" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://example.com/landing-page" data-k="url" />
      </label>
      <div class="space-y-2">
        <p class="mt-label">Quick fill</p>
        <div class="flex flex-wrap gap-2">
          ${PRESETS.map(([n], i) => `<button type="button" class="mt-btn mt-btn--sm" data-preset="${i}">${n}</button>`).join('')}
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${PARAMS.map(([k, label, , ph]) => `<label class="ft-field${k === 'campaign' ? ' sm:col-span-2' : ''}"><span>${label}</span><input class="mt-input" type="text" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="${esc(ph.split(': ')[1])}" data-k="${k}" /><small class="text-xs text-softWhite/50">${esc(ph.split(':')[0])}</small></label>`).join('')}
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <label class="mt-check"><input type="checkbox" data-k="lower" /> Lowercase values</label>
        <label class="ft-field w-44"><span>Spaces become</span>
          <select class="mt-input" data-k="spaces"><option value="_">Underscore _</option><option value="-">Hyphen -</option><option value="%20">%20 (keep spaces)</option></select>
        </label>
      </div>
    </div>

    <div class="lg:col-span-5 space-y-4">
      <div class="mt-well p-4 space-y-3">
        <p class="mt-label">Your link</p>
        <p class="ft-out text-sm text-softWhite break-all min-h-[3em]" data-out aria-live="polite"></p>
        <p class="text-sm" data-msg></p>
        <div class="flex flex-wrap gap-2" data-actions>
          <button type="button" class="mt-btn mt-btn--primary mt-btn--sm" data-copy>Copy link</button>
          <a class="mt-btn mt-btn--sm" target="_blank" rel="noopener noreferrer" data-open>Open link</a>
          <button type="button" class="mt-btn mt-btn--sm" data-clear>Clear</button>
        </div>
      </div>
      <div class="mt-well p-4 space-y-3 text-center">
        <div class="mx-auto w-44 h-44 flex items-center justify-center" data-qr></div>
        <div class="flex flex-wrap gap-2 justify-center">
          <button type="button" class="mt-btn mt-btn--sm" data-qr-svg>Download QR (SVG)</button>
          <a class="mt-btn mt-btn--sm" href="/free-tools/qr-code-generator/">More QR options →</a>
        </div>
      </div>
    </div>
  </div>`);

let result = '';

function clean(v) {
  let s = v.trim();
  if (state.lower) s = s.toLowerCase();
  if (state.spaces !== '%20') s = s.replace(/\s+/g, state.spaces);
  return s;
}
const enc = s => encodeURIComponent(s);

// Returns { url } or { error }.
function build() {
  const raw = state.url.trim();
  if (!raw) return { error: '' };
  let u;
  try {
    u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch { return { error: 'That does not look like a web address. Try https://example.com/page' }; }
  if (!/^https?:$/.test(u.protocol)) return { error: 'Use a link that starts with http:// or https://' };
  if (!u.hostname.includes('.') && u.hostname !== 'localhost') return { error: 'Check the web address: the domain needs a dot, like example.com' };
  const ours = PARAMS.filter(([k]) => clean(state[k] || ''));
  const setKeys = new Set(ours.map(p => p[2]));
  // Keep the existing query exactly as written, minus any utm_ keys we are about to set.
  const kept = u.search.replace(/^\?/, '').split('&').filter(Boolean).filter(part => {
    let key = part.split('=')[0];
    try { key = decodeURIComponent(key.replace(/\+/g, ' ')); } catch { /* keep as written */ }
    return !setKeys.has(key);
  });
  const add = ours.map(([k, , p]) => `${p}=${enc(clean(state[k]))}`);
  const query = [...kept, ...add].join('&');
  const base = `${u.origin}${u.pathname}`;
  return { url: `${base}${query ? `?${query}` : ''}${u.hash}`, missing: PARAMS.filter(p => p[4] && !clean(state[p[0]] || '')).map(p => p[1].toLowerCase()) };
}

function qrSvg(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text, 'Byte');
  qr.make();
  const n = qr.getModuleCount(), q = 4, t = n + q * 2;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + q} ${r + q}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${t}" width="512" height="512" shape-rendering="crispEdges"><rect width="${t}" height="${t}" fill="#ffffff"/><path d="${d}" fill="#000000"/></svg>`;
}

function render() {
  const r = build();
  const out = $('[data-out]', root), msg = $('[data-msg]', root), qrBox = $('[data-qr]', root);
  result = r.url || '';
  out.textContent = result || 'Add your link and campaign details to build the URL.';
  out.classList.toggle('text-softWhite/60', !result);
  if (r.error) { msg.className = 'text-sm text-red-300'; msg.textContent = r.error; }
  else if (r.missing?.length) { msg.className = 'text-sm text-amber-300'; msg.textContent = `Add a ${r.missing.join(', ')} too: analytics tools expect source, medium and campaign together.`; }
  else { msg.className = 'text-sm'; msg.textContent = ''; }
  const open = $('[data-open]', root);
  if (result) open.href = result; else open.removeAttribute('href');
  $$('[data-copy], [data-qr-svg]', root).forEach(b => { b.disabled = !result; });
  if (result) {
    try { qrBox.innerHTML = qrSvg(result).replace('width="512" height="512"', 'role="img" aria-label="QR code of your link" class="w-full h-full rounded-md"'); }
    catch { qrBox.innerHTML = '<p class="text-xs text-softWhite/60">This link is too long for a QR code.</p>'; }
  } else qrBox.innerHTML = '<p class="text-xs text-softWhite/60">A QR code of your link appears here.</p>';
}

function fill() {
  $$('[data-k]', root).forEach(el => { if (el.type === 'checkbox') el.checked = !!state[el.dataset.k]; else el.value = state[el.dataset.k] ?? ''; });
  render();
}
const save = () => store.set('utm-builder', state);

root.addEventListener('input', e => {
  const el = e.target.closest('[data-k]'); if (!el) return;
  state[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value;
  save(); render();
});
root.addEventListener('click', e => {
  const b = e.target.closest('[data-preset]'); if (!b) return;
  Object.assign(state, PRESETS[+b.dataset.preset][1]);
  save(); fill();
  $('[data-k="campaign"]', root).focus();
});
$('[data-copy]', root).addEventListener('click', e => { if (result) copyText(result, e.currentTarget); });
$('[data-clear]', root).addEventListener('click', () => {
  PARAMS.forEach(([k]) => { state[k] = ''; }); state.url = '';
  save(); fill();
});
$('[data-qr-svg]', root).addEventListener('click', () => {
  if (!result) return;
  try { download(new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${qrSvg(result)}\n`], { type: 'image/svg+xml' }), 'utm-link-qr.svg'); }
  catch { flash($('[data-qr]', root).parentElement, 'This link is too long for a QR code.'); }
});

fill();
