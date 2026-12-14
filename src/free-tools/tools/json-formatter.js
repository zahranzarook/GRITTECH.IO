// JSON formatter and validator. Parsing is done by a small strict JSON parser that keeps the original tokens, so
// formatting never changes the data: big numbers keep every digit, keys keep their order (JSON.parse would move
// integer-like keys first) and duplicate keys are kept. The browser's JSON.parse is the final judge of validity;
// the parser here supplies the exact line and column and a plain-English reason. Nothing is stored or sent.
import { mount, download, store, copyText, flash, fmtBytes, baseName, $, $$ } from '../ui.js';

// ---- parser ---------------------------------------------------------------------------------------------
class JsonError extends Error { constructor(msg, pos) { super(msg); this.pos = pos; } }
const NUM = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const show = ch => (ch === undefined ? 'end of input' : ch === '\n' ? 'a line break' : ch === '\t' ? 'a tab' : ch === '"' ? 'a double quote (")' : `"${ch}"`);

function parse(src) {
  let i = 0;
  const ws = () => { while (i < src.length) { const c = src.charCodeAt(i); if (c === 32 || c === 9 || c === 10 || c === 13) i++; else break; } };
  const fail = (msg, pos = i) => { throw new JsonError(msg, pos); };

  function unexpected(context) {
    const ch = src[i];
    if (ch === undefined) fail(`The JSON ends too early${context ? ` (${context})` : ''}. Check for a missing closing bracket or quote.`);
    if (ch === "'") fail('Strings and keys must use double quotes ("), not single quotes.');
    if (ch === '/' && (src[i + 1] === '/' || src[i + 1] === '*')) fail('Comments are not allowed in JSON.');
    if (/[A-Za-z_$]/.test(ch)) {
      const word = /[A-Za-z_$][\w$]*/y; word.lastIndex = i;
      const w = word.exec(src)[0];
      if (['NaN', 'Infinity', 'undefined'].includes(w)) fail(`${w} is not allowed in JSON. Use null or a number instead.`);
      if (['True', 'False', 'None', 'Null', 'TRUE', 'FALSE', 'NULL'].includes(w)) fail(`Use lowercase true, false or null in JSON, not ${w}.`);
      fail(`Unexpected word "${w.length > 20 ? `${w.slice(0, 20)}…` : w}"${context ? ` ${context}` : ''}. Text values need double quotes.`);
    }
    fail(`Unexpected ${show(ch)}${context ? ` ${context}` : ''}.`);
  }

  function string() {
    const start = i;
    i++; // opening quote
    for (;;) {
      if (i >= src.length) fail('This string is never closed. Add the missing double quote (").', start);
      const c = src.charCodeAt(i);
      if (c === 34) { i++; return src.slice(start, i); }
      if (c < 0x20) fail(c === 10 ? 'Line breaks inside a string must be written as \\n.' : c === 9 ? 'Tabs inside a string must be written as \\t.' : 'Control characters inside a string must be escaped.');
      if (c === 92) {
        const e = src[i + 1];
        if (e === 'u') {
          if (!/^[0-9a-fA-F]{4}$/.test(src.slice(i + 2, i + 6))) fail('\\u must be followed by four hex digits, like \\u00e9.');
          i += 6;
        } else if (e !== undefined && '"\\/bfnrt'.includes(e)) i += 2;
        else fail(`"\\${e ?? ''}" is not a valid escape. Use \\\\ for a backslash.`);
        continue;
      }
      i++;
    }
  }

  function value(ctx) {
    ws();
    const ch = src[i];
    if (ch === '{') {
      const node = { t: 'o', e: [] };
      i++; ws();
      if (src[i] === '}') { i++; return node; }
      let lastComma = -1;
      for (;;) {
        ws();
        if (src[i] !== '"') {
          if (src[i] === '}' && node.e.length) fail('Trailing comma: remove the comma before }.', lastComma);
          if (src[i] && /[A-Za-z_$0-9]/.test(src[i]) && !['NaN', 'Infinity', 'undefined'].some(w => src.startsWith(w, i))) fail('Keys must be in double quotes, like "name".');
          unexpected('where a key in double quotes should be');
        }
        const raw = string();
        ws();
        if (src[i] !== ':') unexpected(`after the key ${raw.length > 30 ? `${raw.slice(0, 30)}…"` : raw}; expected a colon (:)`);
        i++;
        node.e.push([raw, value('after the colon')]);
        ws();
        if (src[i] === ',') { lastComma = i; i++; continue; }
        if (src[i] === '}') { i++; return node; }
        unexpected('in an object; expected a comma (,) or }');
      }
    }
    if (ch === '[') {
      const node = { t: 'a', v: [] };
      i++; ws();
      if (src[i] === ']') { i++; return node; }
      let comma = -1;
      for (;;) {
        ws();
        if (src[i] === ']' && comma >= 0) fail('Trailing comma: remove the comma before ].', comma);
        node.v.push(value('in the list'));
        ws();
        if (src[i] === ',') { comma = i; i++; continue; }
        if (src[i] === ']') { i++; return node; }
        unexpected('in a list; expected a comma (,) or ]');
      }
    }
    if (ch === '"') return { t: 'l', raw: string() };
    if (ch === '-' || (ch >= '0' && ch <= '9')) {
      NUM.lastIndex = i;
      const m = NUM.exec(src);
      if (!m) fail(ch === '-' ? 'A minus sign must be followed by a number.' : 'Invalid number.');
      const end = i + m[0].length;
      if (/[0-9]/.test(src[end] || '') && /^-?0$/.test(m[0])) fail('Numbers cannot start with a leading zero.', i);
      if (src[end] === '.' || /[eE]/.test(src[end] || '')) fail('Invalid number. Write numbers like 12, -3.5 or 1e6.', i);
      i = end;
      return { t: 'l', raw: m[0] };
    }
    for (const lit of ['true', 'false', 'null']) if (src.startsWith(lit, i)) { i += lit.length; return { t: 'l', raw: lit }; }
    return unexpected(ctx);
  }

  ws();
  if (i >= src.length) return null; // empty input
  const root = value('');
  ws();
  if (i < src.length) {
    if (src[i] === '}' || src[i] === ']') fail(`There is an extra ${src[i]} with nothing to close.`);
    if (src[i] === ',') fail('Unexpected comma after the end of the JSON.');
    fail('Unexpected text after the end of the JSON. Only one top-level value is allowed.');
  }
  return root;
}

// Error position from the browser's own message, for the rare case the parser above disagrees with JSON.parse.
// Chrome: "... at position 12 (line 2 column 3)" or "at position 12"; Firefox: "at line 2 column 3 of the JSON data".
function nativeErrorPos(msg, text) {
  let m = /line (\d+) column (\d+)/i.exec(msg);
  if (m) {
    let pos = 0;
    for (let l = 1; l < +m[1]; l++) { const n = text.indexOf('\n', pos); if (n < 0) break; pos = n + 1; }
    return Math.min(pos + +m[2] - 1, text.length);
  }
  m = /position (\d+)/i.exec(msg);
  return m ? Math.min(+m[1], text.length) : null;
}

// ---- formatting -----------------------------------------------------------------------------------------
function fmt(node, ind, nl = '\n', level = 0) {
  if (node.t === 'l') return node.raw;
  const pad = nl + ind.repeat(level + 1), close = nl + ind.repeat(level);
  if (node.t === 'a') return node.v.length ? `[${node.v.map(v => pad + fmt(v, ind, nl, level + 1)).join(',')}${close}]` : '[]';
  const colon = ind || nl ? ': ' : ':';
  return node.e.length ? `{${node.e.map(([k, v]) => pad + k + colon + fmt(v, ind, nl, level + 1)).join(',')}${close}}` : '{}';
}
const minify = node => fmt(node, '', '');

function sortNode(node) {
  if (node.t === 'a') return { t: 'a', v: node.v.map(sortNode) };
  if (node.t !== 'o') return node;
  const keyed = node.e.map(([k, v]) => [JSON.parse(k), k, sortNode(v)]);
  keyed.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)); // stable: duplicate keys keep their order
  return { t: 'o', e: keyed.map(([, k, v]) => [k, v]) };
}

function stats(node) {
  const s = { keys: 0, objects: 0, arrays: 0, values: 0, depth: 0 };
  const stack = [[node, 1]];
  while (stack.length) {
    const [n, d] = stack.pop();
    if (n.t === 'o') { s.objects++; s.keys += n.e.length; s.depth = Math.max(s.depth, d); n.e.forEach(([, v]) => stack.push([v, d + 1])); }
    else if (n.t === 'a') { s.arrays++; s.depth = Math.max(s.depth, d); n.v.forEach(v => stack.push([v, d + 1])); }
    else s.values++;
  }
  return s;
}

// Fallback node tree from a plain value (only used if the token parser cannot handle the input, e.g. extreme nesting).
function fromValue(v) {
  if (Array.isArray(v)) return { t: 'a', v: v.map(fromValue) };
  if (v && typeof v === 'object') return { t: 'o', e: Object.entries(v).map(([k, x]) => [JSON.stringify(k), fromValue(x)]) };
  return { t: 'l', raw: JSON.stringify(v) };
}

// Returns { empty } | { node } | { error, pos }
function check(text) {
  let nativeErr = null;
  try { JSON.parse(text); } catch (e) { nativeErr = e; }
  if (!text.trim()) return { empty: true };
  try {
    const node = parse(text);
    if (!nativeErr) return { node };
  } catch (e) {
    // JSON.parse is the final judge: if it accepts the text, use its result (e.g. nesting too deep for the parser).
    if (!nativeErr) return { node: fromValue(JSON.parse(text)) };
    if (e instanceof JsonError) return { error: e.message, pos: e.pos };
  }
  const pos = nativeErrorPos(nativeErr.message, text);
  return { error: nativeErr.message.replace(/^JSON\.parse: /, ''), pos };
}

const lineCol = (text, pos) => {
  const before = text.slice(0, pos);
  const line = (before.match(/\n/g) || []).length + 1;
  return { line, col: pos - before.lastIndexOf('\n') };
};

// ---- UI -------------------------------------------------------------------------------------------------
const INDENTS = [['2', '2 spaces', '  '], ['4', '4 spaces', '    '], ['tab', 'Tab', '\t']];
let indent = store.get('json-indent', '2');
if (!INDENTS.some(x => x[0] === indent)) indent = '2';
let fileName = 'formatted';

const root = mount(`
  <div class="space-y-4">
    <div class="flex flex-wrap items-center gap-2">
      <div class="mt-seg" role="tablist" aria-label="Indentation">
        ${INDENTS.map(([k, n]) => `<button type="button" role="tab" aria-selected="${k === indent}" data-indent="${k}">${n}</button>`).join('')}
      </div>
      <button type="button" class="mt-btn mt-btn--primary" data-act="format">Format</button>
      <button type="button" class="mt-btn" data-act="minify">Minify</button>
      <button type="button" class="mt-btn" data-act="sort">Sort keys</button>
    </div>
    <label class="ft-field" data-drop>
      <span>JSON</span>
      <textarea class="mt-input ft-code min-h-[320px]" rows="18" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off"
        placeholder='Paste JSON here, or drop a .json file. For example: {"name": "GRIT", "tools": 20}' data-text></textarea>
    </label>
    <div class="min-h-[44px] space-y-2" data-status aria-live="polite"></div>
    <div class="flex flex-wrap gap-2" data-actions>
      <label class="mt-btn mt-btn--sm cursor-pointer">Open .json file<input type="file" class="sr-only" accept=".json,application/json,.geojson,.txt,text/plain" data-file /></label>
      <button type="button" class="mt-btn mt-btn--sm" data-copy>Copy</button>
      <button type="button" class="mt-btn mt-btn--sm" data-download>Download .json</button>
      <button type="button" class="mt-btn mt-btn--sm" data-clear>Clear</button>
    </div>
  </div>`);

const ta = $('[data-text]', root);
const status = $('[data-status]', root);
let last = { empty: true };

function setText(out) {
  ta.focus();
  ta.select();
  // insertText keeps Ctrl+Z working; very large texts are set directly because insertText is slow.
  let ok = false;
  if (out.length < 500_000) { try { ok = document.execCommand('insertText', false, out); } catch { ok = false; } }
  if (!ok || ta.value !== out) ta.value = out;
  ta.setSelectionRange(0, 0);
  ta.scrollTop = 0;
  validate();
}

function goTo(pos) {
  ta.focus();
  ta.setSelectionRange(pos, Math.min(pos + 1, ta.value.length));
  const { line } = lineCol(ta.value, pos);
  const lh = parseFloat(getComputedStyle(ta).lineHeight) || 20;
  ta.scrollTop = Math.max(0, (line - 4) * lh);
}

function validate() {
  const text = ta.value;
  last = check(text);
  if (last.empty) {
    status.innerHTML = '<p class="text-sm text-softWhite/60">Paste JSON above to check and format it.</p>';
    return;
  }
  const size = new TextEncoder().encode(text).length;
  if (last.error) {
    const where = last.pos != null ? lineCol(text, last.pos) : null;
    status.innerHTML = `
      <p class="text-sm text-red-300"><b>Invalid JSON${where ? ` · line ${where.line}, column ${where.col}` : ''}.</b> <span data-msg></span></p>
      <div class="flex flex-wrap items-center gap-2">${where ? '<button type="button" class="mt-btn mt-btn--sm" data-goto>Go to error</button>' : ''}<span class="mt-tag">${fmtBytes(size)}</span></div>`;
    $('[data-msg]', status).textContent = last.error;
    return;
  }
  const s = stats(last.node), min = new TextEncoder().encode(minify(last.node)).length;
  const tags = [fmtBytes(size), `minified ${fmtBytes(min)}`, `${s.keys.toLocaleString()} ${s.keys === 1 ? 'key' : 'keys'}`,
    `${s.objects.toLocaleString()} ${s.objects === 1 ? 'object' : 'objects'}`, `${s.arrays.toLocaleString()} ${s.arrays === 1 ? 'array' : 'arrays'}`,
    `${s.values.toLocaleString()} values`, `depth ${s.depth}`];
  status.innerHTML = `<p class="text-sm text-industrialLime font-semibold">Valid JSON</p>
    <div class="flex flex-wrap gap-1.5 ft-out">${tags.map((t, k) => `<span class="mt-tag${k === 0 ? ' mt-tag--accent' : ''}">${t}</span>`).join('')}</div>`;
}

let timer;
ta.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(validate, ta.value.length > 200_000 ? 600 : 150); });
status.addEventListener('click', e => { if (e.target.closest('[data-goto]') && last.pos != null) goTo(last.pos); });

const indentStr = () => INDENTS.find(x => x[0] === indent)[2];
function act(kind) {
  clearTimeout(timer);
  validate();
  if (last.empty) { flash(status, 'Paste some JSON first.'); return; }
  if (last.error) { if (last.pos != null) goTo(last.pos); return; }
  let out;
  try {
    const node = kind === 'sort' ? sortNode(last.node) : last.node;
    out = kind === 'minify' ? minify(node) : fmt(node, indentStr());
  } catch { flash(status, 'This JSON is nested too deeply to format in the browser.'); return; }
  setText(out);
}
$$('[data-act]', root).forEach(b => b.addEventListener('click', () => act(b.dataset.act)));

$('[role="tablist"]', root).addEventListener('click', e => {
  const b = e.target.closest('[data-indent]');
  if (!b) return;
  indent = b.dataset.indent;
  store.set('json-indent', indent);
  $$('[data-indent]', root).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  // Re-indent straight away if the text is already formatted (multi-line) and valid.
  if (last.node && ta.value.includes('\n')) setText(fmt(last.node, indentStr()));
  ta.style.tabSize = indent === '4' ? '4' : '2';
});
ta.style.tabSize = indent === '4' ? '4' : '2';

async function openFile(file) {
  if (!file) return;
  if (!/\.(json|geojson|txt|jsonc|map)$/i.test(file.name) && !/json|text/.test(file.type)) { flash(status, 'Choose a .json or text file.'); return; }
  try {
    const text = (await file.text()).replace(/^\uFEFF/, '');
    fileName = baseName(file.name) || 'formatted';
    ta.value = text;
    ta.scrollTop = 0;
    validate();
  } catch { flash(status, 'That file could not be read.'); }
}
$('[data-file]', root).addEventListener('change', e => { openFile(e.target.files[0]); e.target.value = ''; });
const drop = $('[data-drop]', root);
drop.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); ta.classList.add('!border-industrialLime'); } });
drop.addEventListener('dragleave', () => ta.classList.remove('!border-industrialLime'));
drop.addEventListener('drop', e => {
  ta.classList.remove('!border-industrialLime');
  if (!e.dataTransfer.files.length) return; // dropped text: let the textarea handle it
  e.preventDefault();
  openFile(e.dataTransfer.files[0]);
});

$('[data-copy]', root).addEventListener('click', e => { if (ta.value) copyText(ta.value, e.currentTarget); });
$('[data-download]', root).addEventListener('click', () => {
  if (!ta.value.trim()) { flash(status, 'There is nothing to download yet.'); return; }
  download(new Blob([ta.value], { type: 'application/json' }), `${fileName}.json`);
  if (last.error) flash(status, 'Downloaded, but note that this JSON still has an error.');
});
$('[data-clear]', root).addEventListener('click', () => { ta.value = ''; fileName = 'formatted'; validate(); ta.focus(); });

validate();
