// GPA Calculator: credit-weighted GPA on the 4.0 scale from letter grades or grade points, plus an optional
// cumulative GPA with earlier credits. Updates as you type.
import { mount, store, esc, $, $$ } from '../ui.js';

// "3,5" and "3.5" both read as numbers. Anything else is NaN.
function num(s) {
  let t = String(s ?? '').replace(/[^\d.,-]/g, '');
  if (!/\d/.test(t)) return NaN;
  const lc = t.lastIndexOf(','), ld = t.lastIndexOf('.');
  if (lc > -1 && ld > -1) t = lc > ld ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (lc > -1) t = /^-?\d{1,3}(,\d{3})+$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.');
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}
const fmt = (n, max = 2, min = 0) => (Number.isFinite(n)
  ? (Math.abs(n) < 0.5 * 10 ** -max ? 0 : n).toLocaleString(undefined, { minimumFractionDigits: min, maximumFractionDigits: max }).replace(/^-/, '−')
  : '—');

// The common US 4.0 scale. Some schools count A+ as 4.3: switch to points to enter that.
const GRADES = [['A+', 4], ['A', 4], ['A-', 3.7], ['B+', 3.3], ['B', 3], ['B-', 2.7], ['C+', 2.3], ['C', 2], ['C-', 1.7], ['D+', 1.3], ['D', 1], ['D-', 0.7], ['F', 0]];
const PTS = Object.fromEntries(GRADES);
// 4.0 maps back to A (not A+); only points above 4.0 become A+.
const nearest = p => (p > 4 ? 'A+' : GRADES.slice(1).reduce((best, g) => (Math.abs(g[1] - p) < Math.abs(best[1] - p) ? g : best))[0]);

const saved = store.get('calc-gpa', {});
let mode = saved.mode === 'points' ? 'points' : 'letters';
let rows = Array.isArray(saved.rows) && saved.rows.length ? saved.rows.slice(0, 40) : [
  { name: 'Maths', cr: '3', g: 'A' }, { name: 'English', cr: '3', g: 'B+' }, { name: 'Science', cr: '4', g: 'A-' }, { name: 'History', cr: '2', g: 'B' },
];

const root = mount(`
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="ft-field">
        <span id="ft-gpa-m">Enter grades as</span>
        <div class="mt-seg" role="tablist" aria-labelledby="ft-gpa-m" data-mode>
          <button type="button" role="tab" data-v="letters" aria-selected="${mode === 'letters'}">Letters</button>
          <button type="button" role="tab" data-v="points" aria-selected="${mode === 'points'}">Points (0–4)</button>
        </div>
      </div>
      <button type="button" class="mt-btn mt-btn--sm" data-clear>Clear all</button>
    </div>
    <div class="mt-well p-4 space-y-3">
      <div class="hidden sm:grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 mt-label" aria-hidden="true"><span>Course</span><span>Credits</span><span>Grade</span><span class="w-9"></span></div>
      <ul class="space-y-3 sm:space-y-2" data-rows></ul>
      <button type="button" class="mt-btn mt-btn--primary mt-btn--sm" data-addrow>+ Add course</button>
    </div>
    <p class="text-sm text-industrialLime" data-msg aria-live="polite"></p>
    <div class="grid gap-3 sm:grid-cols-3" aria-live="polite">
      <div class="mt-well p-4 min-w-0"><p class="mt-label">Semester GPA</p><p class="ft-out mt-1 text-2xl sm:text-3xl text-industrialLime" data-o="gpa">—</p></div>
      <div class="mt-well p-4 min-w-0"><p class="mt-label">Credits</p><p class="ft-out mt-1 text-xl sm:text-2xl text-softWhite" data-o="cr">—</p></div>
      <div class="mt-well p-4 min-w-0"><p class="mt-label">Grade points</p><p class="ft-out mt-1 text-xl sm:text-2xl text-softWhite" data-o="qp">—</p></div>
    </div>
    <div class="mt-well p-4 space-y-3">
      <p class="mt-label">Cumulative GPA (optional)</p>
      <div class="grid gap-4 grid-cols-2 sm:grid-cols-3 items-end">
        <label class="ft-field"><span>GPA so far</span><input class="mt-input" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. 3.2" data-pgpa /></label>
        <label class="ft-field"><span>Credits so far</span><input class="mt-input" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. 30" data-pcr /></label>
        <div class="col-span-2 sm:col-span-1 min-w-0"><p class="mt-label">New cumulative GPA</p><p class="ft-out mt-1 text-2xl text-industrialLime" data-o="cum">—</p></div>
      </div>
    </div>
    <details class="mt-well p-4">
      <summary class="cursor-pointer font-display font-bold text-softWhite">Letter grade to points (4.0 scale)</summary>
      <div class="grid grid-cols-3 sm:grid-cols-7 gap-2 mt-3 ft-out text-sm">
        ${GRADES.map(([l, p]) => `<span class="text-softWhite/80"><b class="text-softWhite">${l}</b> = ${p.toFixed(1)}</span>`).join('')}
      </div>
    </details>
  </div>`);

const list = $('[data-rows]', root);
const gradeField = (r, i) => (mode === 'letters'
  ? `<select class="mt-input" data-k="g" data-i="${i}" aria-label="Grade for course ${i + 1}">${GRADES.map(([l]) => `<option ${l === r.g ? 'selected' : ''}>${l}</option>`).join('')}</select>`
  : `<input class="mt-input" type="text" inputmode="decimal" autocomplete="off" value="${esc(r.g)}" data-k="g" data-i="${i}" aria-label="Grade points for course ${i + 1}" />`);

function render() {
  list.innerHTML = rows.map((r, i) => `
    <li class="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 items-center">
      <input class="mt-input col-span-3 sm:col-span-1" type="text" autocomplete="off" placeholder="Course ${i + 1}" value="${esc(r.name)}" data-k="name" data-i="${i}" aria-label="Course ${i + 1} name" />
      <input class="mt-input" type="text" inputmode="decimal" autocomplete="off" placeholder="Credits" value="${esc(r.cr)}" data-k="cr" data-i="${i}" aria-label="Credits for course ${i + 1}" />
      ${gradeField(r, i)}
      <button type="button" class="mt-btn mt-btn--sm !px-2 w-9" data-del="${i}" aria-label="Remove course ${i + 1}">✕</button>
    </li>`).join('');
  calc();
}

function calc() {
  let cr = 0, qp = 0, bad = '';
  rows.forEach((r, i) => {
    const c = num(r.cr);
    if (!String(r.cr).trim()) return; // empty row
    if (!Number.isFinite(c) || c < 0) { bad = bad || `Course ${i + 1}: credits must be a number, 0 or more.`; return; }
    const p = mode === 'letters' ? PTS[r.g] : num(r.g);
    if (!Number.isFinite(p) || p < 0 || p > 4.3) { bad = bad || `Course ${i + 1}: grade points must be between 0 and 4.3.`; return; }
    cr += c; qp += c * p;
  });
  const gpa = cr > 0 ? qp / cr : NaN;
  let msg = bad || (cr > 0 ? '' : 'Add credits and a grade for at least one course.');
  $('[data-o="gpa"]', root).textContent = fmt(gpa, 2, 2);
  $('[data-o="cr"]', root).textContent = cr > 0 ? fmt(cr, 2) : '—';
  $('[data-o="qp"]', root).textContent = cr > 0 ? fmt(qp, 2) : '—';

  const pgRaw = $('[data-pgpa]', root).value.trim(), pcRaw = $('[data-pcr]', root).value.trim();
  let cum = NaN;
  if (pgRaw || pcRaw) {
    const pg = num(pgRaw), pc = num(pcRaw);
    if (!Number.isFinite(pg) || pg < 0 || pg > 4.3) msg = msg || 'Type your GPA so far, between 0 and 4.3.';
    else if (!Number.isFinite(pc) || pc < 0) msg = msg || 'Type the credits you had before this semester.';
    else if (pc + cr > 0) cum = (pg * pc + qp) / (pc + cr);
  }
  $('[data-o="cum"]', root).textContent = fmt(cum, 2, 2);
  $('[data-msg]', root).textContent = msg;
  store.set('calc-gpa', { mode, rows });
}

list.addEventListener('input', e => {
  const el = e.target.closest('[data-k]'); if (!el) return;
  rows[+el.dataset.i][el.dataset.k] = el.value;
  calc();
});
list.addEventListener('change', e => {
  const el = e.target.closest('select[data-k]'); if (!el) return;
  rows[+el.dataset.i].g = el.value;
  calc();
});
root.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.del) { rows.splice(+b.dataset.del, 1); if (!rows.length) rows.push({ name: '', cr: '', g: mode === 'letters' ? 'A' : '' }); render(); }
  else if ('addrow' in b.dataset) {
    if (rows.length >= 40) return;
    rows.push({ name: '', cr: '', g: mode === 'letters' ? 'A' : '' }); render();
    $$('[data-k="name"]', list).pop()?.focus();
  } else if ('clear' in b.dataset) {
    rows = [{ name: '', cr: '', g: mode === 'letters' ? 'A' : '' }];
    $('[data-pgpa]', root).value = ''; $('[data-pcr]', root).value = '';
    render();
  } else if (b.closest('[data-mode]') && b.dataset.v && b.dataset.v !== mode) {
    mode = b.dataset.v;
    $$('button', b.parentElement).forEach(x => x.setAttribute('aria-selected', String(x === b)));
    // Carry each grade across: A- ⇄ 3.7.
    rows.forEach(r => {
      if (mode === 'points') r.g = r.g in PTS ? String(PTS[r.g]) : '';
      else { const p = num(r.g); r.g = Number.isFinite(p) ? nearest(p) : 'A'; }
    });
    render();
  }
});
$('[data-pgpa]', root).addEventListener('input', calc);
$('[data-pcr]', root).addEventListener('input', calc);
render();
