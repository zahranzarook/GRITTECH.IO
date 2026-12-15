// CSV ↔ JSON converter. The CSV parser follows RFC 4180: quoted fields may hold commas, line breaks and doubled
// quotes (""). The delimiter is detected (comma, semicolon, tab or pipe) or chosen. JSON → CSV accepts an array of
// objects (keys become the header) or an array of arrays. Everything runs in the browser; nothing is sent.
import { mount, download, store, copyText, flash, baseName, $, $$ } from '../ui.js';

const DELIMS = [['auto', 'Auto-detect'], [',', 'Comma ,'], [';', 'Semicolon ;'], ['\t', 'Tab'], ['|', 'Pipe |']];
const NAMES = { ',': 'comma', ';': 'semicolon', '\t': 'tab', '|': 'pipe' };

// ---- CSV parsing ----------------------------------------------------------------------------------------
function parseCsv(text, d) {
  const rows = [];
  let row = [], field = '', i = 0, quoted = false, fieldStarted = false;
  const n = text.length;
  while (i < n) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
        quoted = false; i++; continue;
      }
      field += c; i++; continue;
    }
    if (c === '"' && !fieldStarted) { quoted = true; fieldStarted = true; i++; continue; }
    if (c === d) { row.push(field); field = ''; fieldStarted = false; i++; continue; }
    if (c === '\r' || c === '\n') {
      row.push(field); rows.push(row); row = []; field = ''; fieldStarted = false;
      i += c === '\r' && text[i + 1] === '\n' ? 2 : 1;
      continue;
    }
    field += c; fieldStarted = true; i++;
  }
  if (quoted) throw new Error('A quoted field is never closed. Check for a missing closing double quote (").');
  if (fieldStarted || field || row.length) { row.push(field); rows.push(row); }
  // Drop blank lines (a row with one empty field).
  return rows.filter(r => !(r.length === 1 && r[0] === ''));
}

// Pick the delimiter that splits the first lines into the most consistent number of columns (quotes respected).
function detect(text) {
  const sample = text.slice(0, 20000);
  let best = ',', bestScore = -1;
  for (const d of [',', ';', '\t', '|']) {
    let rows;
    try { rows = parseCsv(sample, d).slice(0, 20); } catch { continue; }
    if (rows.length > 1 && !/[\r\n]$/.test(sample) && sample.length === 20000) rows.pop(); // last row may be cut off
    const counts = rows.map(r => r.length);
    if (!counts.length || counts[0] < 2) continue;
    const same = counts.filter(c => c === counts[0]).length;
    const score = (same / counts.length) * 1000 + counts[0];
    if (score > bestScore) { bestScore = score; best = d; }
  }
  return best;
}

const NUM = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/;
function infer(v) {
  const t = v.trim();
  if (t === '') return null;
  if (NUM.test(t) && Number.isFinite(+t) && (Number.isSafeInteger(+t) || t.includes('.') || /e/i.test(t))) return +t;
  if (/^(true|false)$/i.test(t)) return t.toLowerCase() === 'true';
  if (/^null$/i.test(t)) return null;
  return v;
}

function csvToJson(text, o) {
  text = text.replace(/^\uFEFF/, '');
  const d = o.delim === 'auto' ? detect(text) : o.delim;
  const rows = parseCsv(text, d);
  if (!rows.length) return { json: '', rows: 0, cols: 0, d };
  const val = o.types ? infer : v => v;
  let data, cols;
  if (o.header) {
    const seen = new Map();
    const head = rows[0].map((h, k) => {
      let name = h.trim() || `column_${k + 1}`;
      const c = seen.get(name) || 0;
      seen.set(name, c + 1);
      if (c) name = `${name}_${c + 1}`;
      return name;
    });
    cols = head.length;
    data = rows.slice(1).map(r => {
      const obj = {};
      head.forEach((h, k) => { obj[h] = k < r.length ? val(r[k]) : (o.types ? null : ''); });
      for (let k = head.length; k < r.length; k++) obj[`column_${k + 1}`] = val(r[k]);
      return obj;
    });
  } else {
    cols = Math.max(...rows.map(r => r.length));
    data = rows.map(r => r.map(val));
  }
  const json = o.indent === 'min' ? JSON.stringify(data) : JSON.stringify(data, null, o.indent === '4' ? 4 : 2);
  return { json, rows: data.length, cols, d, ragged: rows.some(r => r.length !== rows[0].length) };
}

// ---- JSON → CSV -----------------------------------------------------------------------------------------
function cell(v, d) {
  if (v === null || v === undefined) return '';
  let s = typeof v === 'object' ? JSON.stringify(v) : String(v);
  if (s.includes(d) || s.includes('"') || s.includes('\n') || s.includes('\r') || /^\s|\s$/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}
function jsonToCsv(text, o) {
  let data;
  try { data = JSON.parse(text); } catch (e) { throw new Error(`The JSON is not valid: ${e.message}`); }
  if (data && !Array.isArray(data) && typeof data === 'object') {
    // { "items": [ … ] } → use the first array inside; a single object becomes one row.
    const arr = Object.values(data).find(Array.isArray);
    data = arr || [data];
  }
  if (!Array.isArray(data)) throw new Error('Paste a JSON array, like [{"name": "Sara", "age": 31}].');
  const d = o.delim === 'auto' ? ',' : o.delim;
  const eol = '\r\n';
  if (data.every(Array.isArray)) {
    return { csv: data.map(r => r.map(v => cell(v, d)).join(d)).join(eol), rows: data.length, cols: Math.max(0, ...data.map(r => r.length)), d };
  }
  const keys = [];
  const seen = new Set();
  data.forEach(r => { if (r && typeof r === 'object' && !Array.isArray(r)) Object.keys(r).forEach(k => { if (!seen.has(k)) { seen.add(k); keys.push(k); } }); });
  if (!keys.length) {
    return { csv: data.map(v => cell(v, d)).join(eol), rows: data.length, cols: 1, d };
  }
  const lines = [];
  if (o.header) lines.push(keys.map(k => cell(k, d)).join(d));
  data.forEach(r => { const obj = r && typeof r === 'object' ? r : { [keys[0]]: r }; lines.push(keys.map(k => cell(obj[k], d)).join(d)); });
  return { csv: lines.join(eol), rows: data.length, cols: keys.length, d };
}

// ---- UI -------------------------------------------------------------------------------------------------
let opt = { mode: 'csv2json', delim: 'auto', header: true, types: true, indent: '2', ...store.get('csv-json', {}) };
let fileName = 'data';
let result = ''; // kept separately: a textarea turns CRLF line ends into LF

const root = mount(`
  <div class="space-y-4">
    <div class="mt-seg" role="tablist" aria-label="Direction">
      <button type="button" role="tab" data-mode="csv2json">CSV → JSON</button>
      <button type="button" role="tab" data-mode="json2csv">JSON → CSV</button>
    </div>
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
      <label class="ft-field"><span>Delimiter</span>
        <select class="mt-input" data-k="delim">${DELIMS.map(([v, n]) => `<option value="${v === '\t' ? '\\t' : v}">${n}</option>`).join('')}</select>
      </label>
      <label class="ft-field" data-only="csv2json"><span>JSON indent</span>
        <select class="mt-input" data-k="indent"><option value="2">2 spaces</option><option value="4">4 spaces</option><option value="min">Minified</option></select>
      </label>
      <label class="mt-check"><input type="checkbox" data-k="header" /> <span data-header-label>First row is the header</span></label>
      <label class="mt-check" data-only="csv2json"><input type="checkbox" data-k="types" /> Detect numbers &amp; true/false</label>
    </div>
    <label class="ft-field" data-drop><span data-in-label>CSV</span>
      <textarea class="mt-input ft-code min-h-[220px]" rows="10" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" data-in></textarea>
    </label>
    <div class="flex flex-wrap gap-2">
      <label class="mt-btn mt-btn--sm cursor-pointer">Open file<input type="file" class="sr-only" accept=".csv,.tsv,.txt,.json,text/csv,text/plain,application/json" data-file /></label>
      <button type="button" class="mt-btn mt-btn--sm" data-swap>⇅ Use result as input</button>
      <button type="button" class="mt-btn mt-btn--sm" data-clear>Clear</button>
    </div>
    <p class="text-sm min-h-[1.25em]" data-status aria-live="polite"></p>
    <label class="ft-field"><span data-out-label>JSON</span>
      <textarea class="mt-input ft-code min-h-[220px]" rows="10" readonly spellcheck="false" wrap="off" data-out></textarea>
    </label>
    <div class="flex flex-wrap gap-2">
      <button type="button" class="mt-btn mt-btn--primary mt-btn--sm" data-download>Download</button>
      <button type="button" class="mt-btn mt-btn--sm" data-copy>Copy</button>
    </div>
  </div>`);

const inp = $('[data-in]', root), out = $('[data-out]', root), status = $('[data-status]', root);
const toJson = () => opt.mode === 'csv2json';
const delimVal = () => (opt.delim === '\\t' ? '\t' : opt.delim);

function syncForm() {
  $$('[data-mode]', root).forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === opt.mode)));
  $$('[data-k]', root).forEach(el => { if (el.type === 'checkbox') el.checked = !!opt[el.dataset.k]; else el.value = opt[el.dataset.k]; });
  $$('[data-only]', root).forEach(el => { el.hidden = el.dataset.only !== opt.mode; });
  $('[data-in-label]', root).textContent = toJson() ? 'CSV' : 'JSON';
  $('[data-out-label]', root).textContent = toJson() ? 'JSON' : 'CSV';
  $('[data-header-label]', root).textContent = toJson() ? 'First row is the header' : 'Include a header row';
  $('[data-download]', root).textContent = toJson() ? 'Download .json' : 'Download .csv';
  inp.placeholder = toJson() ? 'Paste CSV here, or open a .csv file.\nname,city,age\nSara,"Dubai, UAE",31' : 'Paste a JSON array here.\n[{"name": "Sara", "city": "Dubai, UAE", "age": 31}]';
}

function run() {
  status.textContent = '';
  status.className = 'text-sm';
  const text = inp.value;
  result = '';
  if (!text.trim()) { out.value = ''; return; }
  try {
    if (toJson()) {
      const r = csvToJson(text, { ...opt, delim: opt.delim === 'auto' ? 'auto' : delimVal() });
      result = r.json;
      out.value = result;
      status.className = 'text-sm text-industrialLime';
      status.textContent = `${r.rows.toLocaleString()} ${r.rows === 1 ? 'row' : 'rows'} · ${r.cols} ${r.cols === 1 ? 'column' : 'columns'} · ${NAMES[r.d]}-separated${opt.delim === 'auto' ? ' (detected)' : ''}${r.ragged ? ' · some rows have a different number of columns' : ''}`;
    } else {
      const r = jsonToCsv(text, { ...opt, delim: delimVal() });
      result = r.csv;
      out.value = result;
      status.className = 'text-sm text-industrialLime';
      status.textContent = `${r.rows.toLocaleString()} ${r.rows === 1 ? 'row' : 'rows'} · ${r.cols} ${r.cols === 1 ? 'column' : 'columns'} · ${NAMES[r.d]}-separated`;
    }
  } catch (e) {
    out.value = '';
    status.className = 'text-sm text-red-300';
    status.textContent = e.message;
  }
}

const save = () => store.set('csv-json', opt);
$('[role="tablist"]', root).addEventListener('click', e => {
  const b = e.target.closest('[data-mode]'); if (!b || b.dataset.mode === opt.mode) return;
  opt.mode = b.dataset.mode; save(); syncForm(); run();
});
root.addEventListener('change', e => {
  const el = e.target.closest('[data-k]'); if (!el) return;
  opt[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; save(); run();
});
let timer;
inp.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, inp.value.length > 200_000 ? 400 : 120); });

$('[data-swap]', root).addEventListener('click', () => {
  if (!result) { flash(status, 'There is no result to use yet.'); return; }
  inp.value = result;
  opt.mode = toJson() ? 'json2csv' : 'csv2json';
  save(); syncForm(); run();
});
$('[data-clear]', root).addEventListener('click', () => { inp.value = ''; fileName = 'data'; run(); inp.focus(); });
$('[data-copy]', root).addEventListener('click', e => { if (result) copyText(result, e.currentTarget); });
$('[data-download]', root).addEventListener('click', () => {
  if (!result) { flash(status, 'There is nothing to download yet.'); return; }
  if (toJson()) download(new Blob([result], { type: 'application/json' }), `${fileName}.json`);
  // A BOM helps Excel open UTF-8 CSV files with accents and other scripts correctly.
  else download(new Blob(['\uFEFF', result, '\r\n'], { type: 'text/csv' }), `${fileName}.csv`);
});

async function openFile(f) {
  if (!f) return;
  try {
    const text = (await f.text()).replace(/^\uFEFF/, '');
    fileName = baseName(f.name) || 'data';
    const isJson = /\.json$/i.test(f.name) || /^\s*[[{]/.test(text);
    if (isJson !== !toJson()) { opt.mode = isJson ? 'json2csv' : 'csv2json'; save(); syncForm(); }
    inp.value = text;
    run();
  } catch { flash(status, 'That file could not be read.'); }
}
$('[data-file]', root).addEventListener('change', e => { openFile(e.target.files[0]); e.target.value = ''; });
const drop = $('[data-drop]', root);
drop.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); inp.classList.add('!border-industrialLime'); } });
drop.addEventListener('dragleave', () => inp.classList.remove('!border-industrialLime'));
drop.addEventListener('drop', e => { inp.classList.remove('!border-industrialLime'); if (!e.dataTransfer.files.length) return; e.preventDefault(); openFile(e.dataTransfer.files[0]); });

syncForm();
run();
