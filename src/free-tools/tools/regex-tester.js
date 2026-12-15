// Regex tester for JavaScript regular expressions: highlighted matches, a match and group list, and a replace preview.
// Matching runs in a Web Worker with a time limit, so a pattern that backtracks forever cannot freeze the page: the
// worker is stopped and a fresh one started. Nothing is sent anywhere.
import { mount, store, copyText, esc, $, $$ } from '../ui.js';

const TIME_LIMIT = 1500; // ms
const MAX_MATCHES = 5000;
const FLAGS = [['g', 'global', 'Find all matches, not just the first'], ['i', 'ignore case', 'A matches a'], ['m', 'multiline', '^ and $ match at each line'],
  ['s', 'dotAll', '. also matches line breaks'], ['u', 'unicode', 'Full Unicode, \\p{…} classes'], ['y', 'sticky', 'Match only at lastIndex']];

const WORKER_SRC = `
self.onmessage = e => {
  const { id, pattern, flags, text, replace, doReplace, max } = e.data;
  let re;
  try { re = new RegExp(pattern, flags); } catch (err) { self.postMessage({ id, error: err.message }); return; }
  const matches = [];
  let capped = false;
  if (flags.includes('g') || flags.includes('y')) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      matches.push({ i: m.index, t: m[0], g: m.slice(1), n: m.groups ? { ...m.groups } : null });
      if (m[0] === '') re.lastIndex += (flags.includes('u') || flags.includes('v')) && text.codePointAt(re.lastIndex) > 0xffff ? 2 : 1;
      if (!flags.includes('g')) break;
      if (matches.length >= max) { capped = true; break; }
    }
  } else {
    const m = re.exec(text);
    if (m) matches.push({ i: m.index, t: m[0], g: m.slice(1), n: m.groups ? { ...m.groups } : null });
  }
  let replaced = null;
  if (doReplace) { re.lastIndex = 0; replaced = text.replace(re, replace); }
  self.postMessage({ id, matches, capped, replaced });
};`;

let opt = { pattern: '(\\w+)@(\\w+)\\.com', flags: 'g', text: 'Write to hello@example.com or sales@grit.com.\nNot: support@site.org', replace: '$1 at $2', ...store.get('regex-tester', {}) };

const root = mount(`
  <div class="space-y-4">
    <div class="ft-field"><span>Regular expression</span>
      <div class="flex items-stretch gap-2">
        <span class="ft-out text-softWhite/50 self-center text-lg" aria-hidden="true">/</span>
        <input class="mt-input ft-out flex-1 min-w-0" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Pattern" data-k="pattern" />
        <span class="ft-out text-softWhite/50 self-center text-lg" aria-hidden="true">/</span>
        <input class="mt-input ft-out !w-20 shrink-0" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Flags" data-k="flags" />
      </div>
    </div>
    <div class="flex flex-wrap gap-1" data-flags>
      ${FLAGS.map(([f, n, d]) => `<label class="mt-check !py-1" title="${esc(d)}"><input type="checkbox" data-flag="${f}" /> <span class="ft-out">${f}</span> <span class="text-xs text-softWhite/60">${n}</span></label>`).join('')}
    </div>
    <p class="text-sm min-h-[1.25em]" data-status aria-live="polite"></p>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <label class="ft-field"><span>Test text</span>
        <textarea class="mt-input ft-code min-h-[220px] !whitespace-pre-wrap" rows="10" spellcheck="false" data-k="text"></textarea>
      </label>
      <div class="ft-field"><span>Matches highlighted</span>
        <div class="mt-well p-3 ft-code text-softWhite/85 min-h-[220px] max-h-[420px] overflow-auto !whitespace-pre-wrap break-words" data-hl></div>
      </div>
    </div>

    <div class="mt-well p-4 space-y-2">
      <h2 class="mt-label">Match list</h2>
      <div class="overflow-x-auto max-h-[360px] overflow-y-auto" data-list></div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <label class="ft-field"><span>Replace with ($1, $&lt;name&gt;, $&amp;)</span>
        <input class="mt-input ft-out" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" data-k="replace" />
      </label>
      <div class="ft-field"><span>Result after replace</span>
        <div class="mt-well p-3 ft-code text-softWhite/85 min-h-[48px] max-h-[300px] overflow-auto !whitespace-pre-wrap break-words" data-replaced></div>
      </div>
    </div>
    <div class="flex flex-wrap gap-2">
      <button type="button" class="mt-btn mt-btn--sm" data-copy-re>Copy regex</button>
      <button type="button" class="mt-btn mt-btn--sm" data-copy-out>Copy result</button>
    </div>

    <details class="mt-well p-4">
      <summary class="mt-label cursor-pointer">Cheat sheet</summary>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1 mt-3 text-sm">
        ${[['.', 'any character except a line break'], ['\\d  \\D', 'digit / not a digit'], ['\\w  \\W', 'word character [A-Za-z0-9_] / not'],
    ['\\s  \\S', 'whitespace / not'], ['\\b', 'word boundary'], ['^  $', 'start / end (of line with m)'], ['[abc]', 'any of a, b or c'],
    ['[^abc]', 'anything except a, b, c'], ['[a-z]', 'a range'], ['a|b', 'a or b'], ['*  +  ?', '0+, 1+, 0 or 1'], ['{2,5}', '2 to 5 times'],
    ['*?  +?', 'lazy: as few as possible'], ['( … )', 'capture group, $1'], ['(?<name> … )', 'named group, $<name>'], ['(?: … )', 'group without capturing'],
    ['(?= … )  (?! … )', 'followed by / not followed by'], ['(?<= … )  (?<! … )', 'preceded by / not preceded by'], ['\\p{L}', 'any letter (with u flag)'],
    ['\\.  \\(  \\\\', 'escape special characters']].map(([a, b]) => `<p><code class="ft-out text-industrialLime">${esc(a)}</code> <span class="text-softWhite/70">${esc(b)}</span></p>`).join('')}
      </div>
    </details>
  </div>`);

const status = $('[data-status]', root);
let worker = null, pending = null, seq = 0, lastResult = null;

function newWorker() {
  if (worker) worker.terminate();
  const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
  worker = new Worker(url);
  URL.revokeObjectURL(url);
  worker.onmessage = e => {
    if (!pending || e.data.id !== pending.id) return;
    clearTimeout(pending.timer);
    pending = null;
    show(e.data);
  };
}

function syncForm() {
  $$('[data-k]', root).forEach(el => { el.value = opt[el.dataset.k]; });
  $$('[data-flag]', root).forEach(el => { el.checked = opt.flags.includes(el.dataset.flag); });
}

function run() {
  store.set('regex-tester', opt);
  const flags = opt.flags.replace(/\s/g, '');
  if (!opt.pattern) { show({ empty: true }); return; }
  if (/[^dgimsuvy]/.test(flags) || new Set(flags).size !== flags.length) { show({ error: `Invalid flags "${flags}". Use any of g i m s u y, once each.` }); return; }
  if (pending) { clearTimeout(pending.timer); newWorker(); } // a run is still busy: drop it
  const id = ++seq;
  pending = { id, timer: setTimeout(() => {
    pending = null;
    newWorker();
    show({ error: `Stopped after ${TIME_LIMIT / 1000} seconds. This pattern takes too long on this text, usually because of nested repeats like (a+)+ that backtrack. Try making it more specific.`, timeout: true });
  }, TIME_LIMIT) };
  worker.postMessage({ id, pattern: opt.pattern, flags, text: opt.text, replace: opt.replace, doReplace: true, max: MAX_MATCHES });
}

function highlight(text, matches) {
  let html = '', pos = 0;
  for (const m of matches) {
    if (m.i < pos) continue;
    html += esc(text.slice(pos, m.i));
    html += m.t ? `<mark class="rounded-sm px-0.5" style="background:rgb(var(--c-lime) / 0.35);color:inherit">${esc(m.t)}</mark>` : '<span class="inline-block w-px h-[1em] align-middle" style="background:rgb(var(--c-lime))"></span>';
    pos = m.i + m.t.length;
  }
  return html + esc(text.slice(pos));
}

function show(r) {
  lastResult = r;
  const hl = $('[data-hl]', root), list = $('[data-list]', root), rep = $('[data-replaced]', root);
  if (r.empty) {
    status.className = 'text-sm text-softWhite/60'; status.textContent = 'Type a pattern to start.';
    hl.textContent = opt.text; list.innerHTML = ''; rep.textContent = opt.text; return;
  }
  if (r.error) {
    status.className = 'text-sm text-red-300'; status.textContent = r.error;
    hl.textContent = opt.text; list.innerHTML = ''; rep.textContent = ''; return;
  }
  const n = r.matches.length;
  const flags = opt.flags;
  status.className = `text-sm ${n ? 'text-industrialLime' : 'text-softWhite/60'}`;
  status.textContent = n ? `${n.toLocaleString()}${r.capped ? '+' : ''} ${n === 1 ? 'match' : 'matches'}${r.capped ? ` (showing the first ${MAX_MATCHES.toLocaleString()})` : ''}${!flags.includes('g') && n ? '. Turn on g to find all matches.' : ''}` : 'No match.';
  hl.innerHTML = highlight(opt.text, r.matches);
  const groupCount = Math.max(0, ...r.matches.map(m => m.g.length));
  const named = r.matches.some(m => m.n);
  const shown = r.matches.slice(0, 500);
  list.innerHTML = n ? `<table class="ft-table"><thead><tr><th scope="col">#</th><th scope="col" class="!text-left">Match</th><th scope="col">Index</th>${Array.from({ length: groupCount }, (_, k) => `<th scope="col" class="!text-left">$${k + 1}</th>`).join('')}${named ? '<th scope="col" class="!text-left">Named</th>' : ''}</tr></thead>
    <tbody>${shown.map((m, i) => `<tr><td class="ft-out text-softWhite/60">${i + 1}</td><td class="ft-out text-softWhite !text-left break-all min-w-[7rem]">${m.t ? esc(m.t) : '<i class="text-softWhite/50">empty</i>'}</td><td class="ft-out text-softWhite/70">${m.i}</td>${Array.from({ length: groupCount }, (_, k) => `<td class="ft-out text-softWhite/85 !text-left break-all min-w-[4.5rem]">${m.g[k] === undefined || m.g[k] === null ? '<i class="text-softWhite/40">–</i>' : esc(m.g[k])}</td>`).join('')}${named ? `<td class="ft-out text-softWhite/85 !text-left break-all">${m.n ? Object.entries(m.n).map(([k, v]) => `${esc(k)}: ${v == null ? '–' : esc(v)}`).join('<br>') : ''}</td>` : ''}</tr>`).join('')}</tbody></table>
    ${n > shown.length ? `<p class="text-xs text-softWhite/60 mt-2">The first ${shown.length} matches are listed.</p>` : ''}`
    : '<p class="text-sm text-softWhite/60">Matches and their capture groups appear here.</p>';
  rep.textContent = r.replaced ?? '';
}

let timer;
root.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.k) {
    opt[el.dataset.k] = el.value;
    if (el.dataset.k === 'flags') $$('[data-flag]', root).forEach(c => { c.checked = el.value.includes(c.dataset.flag); });
  } else if (el.dataset.flag) {
    const f = el.dataset.flag;
    opt.flags = el.checked ? `${opt.flags.replace(f, '')}${f}`.split('').sort((a, b) => 'dgimsuvy'.indexOf(a) - 'dgimsuvy'.indexOf(b)).join('') : opt.flags.replace(f, '');
    $('[data-k="flags"]', root).value = opt.flags;
  } else return;
  clearTimeout(timer);
  timer = setTimeout(run, 120);
});
$('[data-copy-re]', root).addEventListener('click', e => copyText(`/${opt.pattern}/${opt.flags}`, e.currentTarget));
$('[data-copy-out]', root).addEventListener('click', e => { if (lastResult?.replaced != null) copyText(lastResult.replaced, e.currentTarget); });

newWorker();
syncForm();
run();
