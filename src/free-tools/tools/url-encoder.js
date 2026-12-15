// URL encode and decode (percent-encoding) with encodeURIComponent / encodeURI, plus a breakdown of a link into its
// parts and query parameters. Everything runs in the browser; nothing is sent.
import { mount, store, copyText, esc, $, $$ } from '../ui.js';

let opt = { mode: 'encode', kind: 'component', plus: false, ...store.get('url-encoder', {}) };

const root = mount(`
  <div class="space-y-4">
    <div class="flex flex-wrap items-center gap-2">
      <div class="mt-seg" role="tablist" aria-label="Direction">
        <button type="button" role="tab" data-mode="encode">Encode</button>
        <button type="button" role="tab" data-mode="decode">Decode</button>
      </div>
      <select class="mt-input !py-2 !text-sm w-auto" aria-label="What to encode" data-k="kind">
        <option value="component">Part of a URL (encodeURIComponent)</option>
        <option value="uri">Whole URL (encodeURI)</option>
      </select>
      <label class="mt-check"><input type="checkbox" data-k="plus" /> <span data-plus-label>Spaces as +</span></label>
    </div>
    <p class="text-xs text-softWhite/60" data-note></p>
    <label class="ft-field"><span data-in-label>Text</span>
      <textarea class="mt-input ft-code min-h-[140px] !whitespace-pre-wrap" rows="6" spellcheck="false" autocapitalize="off" autocomplete="off" data-in></textarea>
    </label>
    <div class="flex flex-wrap gap-2">
      <button type="button" class="mt-btn mt-btn--sm" data-swap>⇅ Swap</button>
      <button type="button" class="mt-btn mt-btn--sm" data-clear>Clear</button>
    </div>
    <label class="ft-field"><span data-out-label>Result</span>
      <textarea class="mt-input ft-code min-h-[140px] !whitespace-pre-wrap break-all" rows="6" readonly spellcheck="false" data-out></textarea>
    </label>
    <div class="flex flex-wrap items-center gap-2">
      <button type="button" class="mt-btn mt-btn--primary mt-btn--sm" data-copy>Copy</button>
      <span class="text-sm" data-status aria-live="polite"></span>
    </div>

    <section class="mt-well p-4 space-y-3" aria-label="Break down a URL">
      <h2 class="mt-label">Break down a URL</h2>
      <input class="mt-input ft-out" type="url" inputmode="url" spellcheck="false" autocomplete="off" placeholder="https://example.com/search?q=red+shoes&amp;size=42#reviews" data-split />
      <div class="overflow-x-auto" data-parts></div>
    </section>
  </div>`);

const inp = $('[data-in]', root), out = $('[data-out]', root), status = $('[data-status]', root);

function syncForm() {
  $$('[data-mode]', root).forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === opt.mode)));
  $$('[data-k]', root).forEach(el => { if (el.type === 'checkbox') el.checked = !!opt[el.dataset.k]; else el.value = opt[el.dataset.k]; });
  const enc = opt.mode === 'encode';
  $('[data-k="kind"]', root).hidden = !enc;
  $('[data-plus-label]', root).textContent = enc ? 'Spaces as +' : 'Treat + as a space';
  $('[data-in-label]', root).textContent = enc ? 'Text to encode' : 'Encoded text';
  $('[data-out-label]', root).textContent = enc ? 'Encoded' : 'Decoded';
  inp.placeholder = enc ? 'Type or paste text, e.g. café & bar / 50%' : 'Paste encoded text, e.g. caf%C3%A9%20%26%20bar';
  $('[data-note]', root).textContent = !enc ? 'Turns %XX codes back into characters.'
    : opt.kind === 'uri' ? 'Keeps the characters that give a URL its structure (: / ? # & =) and encodes the rest. Use it on a full link.'
      : 'Encodes everything except letters, digits and - _ . ! ~ * \' ( ). Use it for a single query value or path part.';
}

function run() {
  const text = inp.value;
  status.textContent = '';
  status.className = 'text-sm';
  if (!text) { out.value = ''; return; }
  if (opt.mode === 'encode') {
    let s = opt.kind === 'uri' ? encodeURI(text) : encodeURIComponent(text);
    if (opt.plus) s = s.replace(/%20/g, '+');
    out.value = s;
    return;
  }
  try {
    out.value = decodeURIComponent(opt.plus ? text.replace(/\+/g, ' ') : text);
  } catch {
    // Decode what can be decoded, leave broken % sequences as they are, and say so.
    out.value = (opt.plus ? text.replace(/\+/g, ' ') : text).replace(/(%[0-9a-f]{2})+/gi, m => { try { return decodeURIComponent(m); } catch { return m; } });
    status.className = 'text-sm text-amber-300';
    status.textContent = 'Some % codes are not valid UTF-8 and were left as they are.';
  }
}

const dec = s => { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { return s; } };
function split() {
  const raw = $('[data-split]', root).value.trim();
  const box = $('[data-parts]', root);
  if (!raw) { box.innerHTML = '<p class="text-sm text-softWhite/60">Paste a link to see its parts and every query parameter, decoded.</p>'; return; }
  let u;
  try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`); } catch { box.innerHTML = '<p class="text-sm text-red-300">That is not a valid URL.</p>'; return; }
  const parts = [['Protocol', u.protocol], ['Host', u.host], ['Path', dec(u.pathname)], ['Fragment', u.hash ? dec(u.hash.slice(1)) : '']].filter(p => p[1]);
  const q = u.search.replace(/^\?/, '').split('&').filter(Boolean).map(p => { const i = p.indexOf('='); return i < 0 ? [dec(p), ''] : [dec(p.slice(0, i)), dec(p.slice(i + 1))]; });
  const row = (k, v) => `<tr><td class="text-softWhite/70 whitespace-nowrap align-top">${esc(k)}</td><td class="ft-out text-softWhite !text-left break-all">${esc(v)}</td></tr>`;
  box.innerHTML = `<table class="ft-table"><tbody>${parts.map(([k, v]) => row(k, v)).join('')}</tbody></table>
    ${q.length ? `<table class="ft-table mt-3"><thead><tr><th scope="col">Parameter</th><th scope="col" class="!text-left">Value (decoded)</th></tr></thead><tbody>${q.map(([k, v]) => `<tr><td class="ft-out text-softWhite break-all align-top">${esc(k)}</td><td class="ft-out text-softWhite/85 !text-left break-all">${esc(v)}</td></tr>`).join('')}</tbody></table>` : '<p class="text-sm text-softWhite/60 mt-2">This link has no query parameters.</p>'}`;
}

const save = () => store.set('url-encoder', opt);
$('[role="tablist"]', root).addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (!b) return; opt.mode = b.dataset.mode; save(); syncForm(); run(); });
root.addEventListener('change', e => {
  const el = e.target.closest('[data-k]'); if (!el) return;
  opt[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; save(); syncForm(); run();
});
inp.addEventListener('input', run);
$('[data-swap]', root).addEventListener('click', () => { inp.value = out.value; opt.mode = opt.mode === 'encode' ? 'decode' : 'encode'; save(); syncForm(); run(); });
$('[data-clear]', root).addEventListener('click', () => { inp.value = ''; run(); inp.focus(); });
$('[data-copy]', root).addEventListener('click', e => { if (out.value) copyText(out.value, e.currentTarget); });
$('[data-split]', root).addEventListener('input', split);

syncForm();
run();
split();
