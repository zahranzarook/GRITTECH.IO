// Date Calculator: days, weeks and working days between two dates, or add and subtract days, weeks, months and
// years from a date. Updates as you type.
import { mount, store, $, $$ } from '../ui.js';

const DAY = 864e5;
const pad = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// "2026-12-15" → midnight UTC that day, so daylight saving never shifts a day. Anything else is NaN.
function day(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) return NaN;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  return new Date(t).getUTCDate() === +m[3] ? t : NaN;
}
// Whole numbers only: "1,000" and "30" read as numbers. Anything else is NaN.
function int(s) {
  const t = String(s ?? '').replace(/[\s,]/g, '');
  return /^\d+$/.test(t) ? Number(t) : NaN;
}
const fmt = n => (Number.isFinite(n) ? n.toLocaleString().replace(/^-/, '−') : '—');
const plural = (n, w) => `${fmt(n)} ${w}${Math.abs(n) === 1 ? '' : 's'}`;
const longDate = t => new Date(t).toLocaleDateString(undefined, { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const dow = t => new Date(t).getUTCDay(); // 0 = Sunday … 6 = Saturday
const MAX = Date.UTC(9999, 11, 31), MIN = Date.UTC(1, 0, 1);

const WEEKENDS = { 'sat-sun': [6, 0], 'fri-sat': [5, 6] };
const saved = store.get('calc-date', {});
let mode = saved.mode === 'add' ? 'add' : 'between';
let weekend = saved.weekend === 'fri-sat' ? 'fri-sat' : 'sat-sun';
let sign = 1;

// Working days in the n days that start on `from`.
function workdays(from, n) {
  const off = WEEKENDS[weekend];
  let count = Math.floor(n / 7) * 5;
  for (let i = 0; i < n % 7; i++) if (!off.includes((dow(from) + i) % 7)) count++;
  return count;
}
// Move by whole months, keeping the day of the month or the last day of a shorter month (31 Jan + 1 month = 28 Feb).
function addMonths(t, n) {
  const d = new Date(t), y = d.getUTCFullYear(), m = d.getUTCMonth() + n;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return Date.UTC(y, m, Math.min(d.getUTCDate(), last));
}
function addWorkdays(t, n, dir) {
  const off = WEEKENDS[weekend];
  let left = n;
  while (left > 0) { t += dir * DAY; if (!off.includes(dow(t))) left--; }
  return t;
}

const tile = (key, label, accent = false) => `
  <div class="mt-well p-4 min-w-0">
    <p class="mt-label">${label}</p>
    <p class="ft-out mt-1 text-xl sm:text-2xl ${accent ? 'text-industrialLime' : 'text-softWhite'} break-words" data-o="${key}">—</p>
  </div>`;

const now = new Date(), today = isoOf(now), later = isoOf(new Date(now.getFullYear(), now.getMonth() + 3, now.getDate()));
const root = mount(`
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="mt-seg" role="tablist" aria-label="What do you want to work out?" data-mode>
        <button type="button" role="tab" data-v="between" aria-selected="${mode === 'between'}">Days between dates</button>
        <button type="button" role="tab" data-v="add" aria-selected="${mode === 'add'}">Add or subtract</button>
      </div>
      <div class="ft-field">
        <span id="ft-dc-we">Weekend</span>
        <div class="mt-seg self-start" role="tablist" aria-labelledby="ft-dc-we" data-weekend>
          <button type="button" role="tab" data-v="sat-sun" aria-selected="${weekend === 'sat-sun'}">Sat–Sun</button>
          <button type="button" role="tab" data-v="fri-sat" aria-selected="${weekend === 'fri-sat'}">Fri–Sat</button>
        </div>
      </div>
    </div>

    <div class="space-y-5" data-only="between">
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="ft-field"><span>Start date</span><input class="mt-input" type="date" max="9999-12-31" value="${today}" data-start /></label>
        <label class="ft-field"><span>End date</span><input class="mt-input" type="date" max="9999-12-31" value="${later}" data-end /></label>
      </div>
      <label class="mt-check w-fit"><input type="checkbox" data-incl /> Include the end date (count both days)</label>
      <p class="text-sm text-industrialLime" data-msg="between" aria-live="polite"></p>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-live="polite">
        ${tile('days', 'Days', true)}${tile('work', 'Working days')}${tile('weeks', 'Weeks')}${tile('months', 'Months')}
      </div>
      <p class="text-sm text-softWhite/70" data-o="note"></p>
    </div>

    <div class="space-y-5" data-only="add">
      <div class="grid gap-4 sm:grid-cols-[1.2fr_auto_0.8fr_1fr] items-end">
        <label class="ft-field"><span>Start date</span><input class="mt-input" type="date" max="9999-12-31" value="${today}" data-from /></label>
        <div class="ft-field">
          <span id="ft-dc-sign">Add or subtract</span>
          <div class="mt-seg self-start" role="tablist" aria-labelledby="ft-dc-sign" data-sign>
            <button type="button" role="tab" data-v="1" aria-selected="true">Add</button>
            <button type="button" role="tab" data-v="-1" aria-selected="false">Subtract</button>
          </div>
        </div>
        <label class="ft-field"><span>Amount</span><input class="mt-input" type="text" inputmode="numeric" autocomplete="off" value="30" data-n /></label>
        <label class="ft-field"><span>Unit</span>
          <select class="mt-input" data-unit>
            <option value="d">Days</option><option value="wd">Working days</option><option value="w">Weeks</option>
            <option value="m">Months</option><option value="y">Years</option>
          </select>
        </label>
      </div>
      <p class="text-sm text-industrialLime" data-msg="add" aria-live="polite"></p>
      <div class="mt-well p-4 sm:p-5 min-w-0" aria-live="polite">
        <p class="mt-label">Result</p>
        <p class="ft-out mt-1 text-2xl sm:text-3xl text-industrialLime break-words" data-o="result">—</p>
        <p class="text-sm text-softWhite/70 mt-2" data-o="resultline"></p>
      </div>
    </div>
  </div>`);

const set = (k, v) => { $(`[data-o="${k}"]`, root).textContent = v; };

function between() {
  let a = day($('[data-start]', root).value), b = day($('[data-end]', root).value);
  const incl = $('[data-incl]', root).checked;
  let msg = '';
  if (!Number.isFinite(a)) msg = 'Pick the start date.';
  else if (!Number.isFinite(b)) msg = 'Pick the end date.';
  $('[data-msg="between"]', root).textContent = msg;
  if (msg) { ['days', 'work', 'weeks', 'months'].forEach(k => set(k, '—')); set('note', ''); return; }
  const back = b < a;
  if (back) [a, b] = [b, a];
  const n = Math.round((b - a) / DAY) + (incl ? 1 : 0);
  // Calendar months and days, counted the way people count: 15 Jan to 20 Mar is 2 months and 5 days.
  const end = incl ? b + DAY : b;
  const da = new Date(a), de = new Date(end);
  let mo = (de.getUTCFullYear() - da.getUTCFullYear()) * 12 + de.getUTCMonth() - da.getUTCMonth();
  if (addMonths(a, mo) > end) mo -= 1;
  const rest = Math.round((end - addMonths(a, mo)) / DAY);
  set('days', fmt(n));
  set('work', fmt(workdays(a, n)));
  set('weeks', `${fmt(Math.floor(n / 7))}${n % 7 ? ` + ${plural(n % 7, 'day')}` : ''}`);
  set('months', `${fmt(mo)}${rest ? ` + ${plural(rest, 'day')}` : ''}`);
  set('note', `${back ? 'The end date is before the start date, so the dates are counted from the earlier one. ' : ''}`
    + `${incl ? 'Both the start and the end date are counted.' : 'The end date is not counted.'} Working days skip ${weekend === 'sat-sun' ? 'Saturdays and Sundays' : 'Fridays and Saturdays'}; public holidays are not taken off.`);
}

function add() {
  const t = day($('[data-from]', root).value), n = int($('[data-n]', root).value), unit = $('[data-unit]', root).value;
  let msg = '';
  if (!Number.isFinite(t)) msg = 'Pick the start date.';
  else if (!Number.isFinite(n)) msg = 'Type a whole number, for example 30.';
  else if (n > 1e6) msg = 'That is too far. Type a smaller number.';
  let r = NaN;
  if (!msg) {
    if (unit === 'd') r = t + sign * n * DAY;
    else if (unit === 'w') r = t + sign * n * 7 * DAY;
    else if (unit === 'm') r = addMonths(t, sign * n);
    else if (unit === 'y') r = addMonths(t, sign * n * 12);
    else r = n > 300000 ? NaN : addWorkdays(t, n, sign);
    if (!Number.isFinite(r) || r > MAX || r < MIN) { msg = 'The result is outside the years 1 to 9999.'; r = NaN; }
  }
  $('[data-msg="add"]', root).textContent = msg;
  set('result', Number.isFinite(r) ? longDate(r) : '—');
  const words = { d: 'day', wd: 'working day', w: 'week', m: 'month', y: 'year' };
  const gap = Math.round((r - t) / DAY);
  set('resultline', Number.isFinite(r)
    ? `${longDate(t)} ${sign > 0 ? 'plus' : 'minus'} ${plural(n, words[unit])}. That is ${plural(Math.abs(gap), 'calendar day')} ${gap < 0 ? 'earlier' : 'later'}.`
      + (unit === 'm' || unit === 'y' ? ' When the month is shorter, the last day of that month is used.' : '')
      + (unit === 'wd' ? ` Weekends (${weekend === 'sat-sun' ? 'Sat–Sun' : 'Fri–Sat'}) are skipped; public holidays are not.` : '')
    : '');
}

function calc() {
  $$('[data-only]', root).forEach(el => { el.hidden = el.dataset.only !== mode; });
  if (mode === 'between') between(); else add();
}

const seg = (sel, fn) => $(sel, root).addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  $$('button', b.parentElement).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  fn(b.dataset.v);
  store.set('calc-date', { mode, weekend });
  calc();
});
seg('[data-mode]', v => { mode = v; });
seg('[data-weekend]', v => { weekend = v; });
seg('[data-sign]', v => { sign = +v; });
root.addEventListener('input', calc);
root.addEventListener('change', calc);
calc();
