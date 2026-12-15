// Age Calculator: exact age in years, months and days, totals, the next birthday and the weekday of birth. Updates as you type.
import { mount, $ } from '../ui.js';

const DAY = 864e5;
const pad = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// "2026-12-15" → midnight UTC that day, so daylight saving never shifts a day. Anything else is NaN.
function day(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) return NaN;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(t);
  return d.getUTCDate() === +m[3] ? t : NaN;
}
const ymd = t => { const d = new Date(t); return [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()]; };
const daysIn = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
const isLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const fmt = n => (Number.isFinite(n) ? n.toLocaleString() : '—');
const plural = (n, w) => `${fmt(n)} ${w}${n === 1 ? '' : 's'}`;
const longDate = t => new Date(t).toLocaleDateString(undefined, { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const weekday = t => new Date(t).toLocaleDateString(undefined, { timeZone: 'UTC', weekday: 'long' });

// Move by whole months, keeping the day of the month or the last day of a shorter month (29 Feb + 12 months = 28 Feb).
function addMonths(t, n) {
  const [y, m, d] = ymd(t);
  return Date.UTC(y, m + n, Math.min(d, daysIn(y, m + n)));
}
// Whole years, months and days from a to b (a ≤ b), the way people count birthdays.
function diff(a, b) {
  const [y1, m1] = ymd(a), [y2, m2] = ymd(b);
  let mo = (y2 - y1) * 12 + m2 - m1;
  if (addMonths(a, mo) > b) mo -= 1;
  return { y: Math.floor(mo / 12), m: mo % 12, d: Math.round((b - addMonths(a, mo)) / DAY) };
}
// A 29 February birthday falls on 28 February in years that are not leap years.
const birthdayIn = (y, m, d) => Date.UTC(y, m, m === 1 && d === 29 && !isLeap(y) ? 28 : d);

const tile = (key, label, accent = false) => `
  <div class="mt-well p-4 min-w-0">
    <p class="mt-label">${label}</p>
    <p class="ft-out mt-1 text-xl sm:text-2xl ${accent ? 'text-industrialLime' : 'text-softWhite'} break-words" data-o="${key}">—</p>
  </div>`;

const today = isoOf(new Date());
const root = mount(`
  <div class="space-y-5">
    <div class="grid gap-4 sm:grid-cols-2">
      <label class="ft-field"><span>Date of birth</span><input class="mt-input" type="date" max="9999-12-31" value="1990-06-15" data-dob /></label>
      <label class="ft-field"><span>Age on this date</span><input class="mt-input" type="date" max="9999-12-31" value="${today}" data-on /></label>
    </div>
    <p class="text-sm text-industrialLime" data-msg aria-live="polite"></p>
    <div class="mt-well p-4 sm:p-5 min-w-0" aria-live="polite">
      <p class="mt-label">Exact age</p>
      <p class="ft-out mt-1 text-2xl sm:text-3xl text-industrialLime break-words" data-o="age">—</p>
      <p class="text-sm text-softWhite/70 mt-2" data-o="born"></p>
    </div>
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      ${tile('months', 'Total months')}${tile('weeks', 'Total weeks')}${tile('days', 'Total days')}${tile('hours', 'Total hours (approx.)')}
    </div>
    <div class="mt-well p-4 sm:p-5 min-w-0">
      <p class="mt-label">Next birthday</p>
      <p class="ft-out mt-1 text-xl sm:text-2xl text-softWhite break-words" data-o="next">—</p>
      <p class="text-sm text-softWhite/70 mt-2" data-o="nextline"></p>
    </div>
  </div>`);

function calc() {
  const a = day($('[data-dob]', root).value), b = day($('[data-on]', root).value);
  let msg = '';
  if (!Number.isFinite(a)) msg = 'Pick the date of birth.';
  else if (!Number.isFinite(b)) msg = 'Pick the date to count the age on.';
  else if (b < a) msg = 'The date of birth is after the other date. Swap them or pick another date.';
  $('[data-msg]', root).textContent = msg;
  const set = (k, v) => { $(`[data-o="${k}"]`, root).textContent = v; };
  if (msg) {
    ['age', 'months', 'weeks', 'days', 'hours', 'next'].forEach(k => set(k, '—'));
    set('born', ''); set('nextline', '');
    return;
  }
  const { y, m, d } = diff(a, b), days = Math.round((b - a) / DAY);
  set('age', `${plural(y, 'year')}, ${plural(m, 'month')}, ${plural(d, 'day')}`);
  set('born', `Born on ${longDate(a)}.`);
  set('months', `${fmt(y * 12 + m)}${d ? ` + ${plural(d, 'day')}` : ''}`);
  set('weeks', `${fmt(Math.floor(days / 7))}${days % 7 ? ` + ${plural(days % 7, 'day')}` : ''}`);
  set('days', fmt(days));
  set('hours', fmt(days * 24));

  const [by, bm, bd] = ymd(a), [ty] = ymd(b);
  let next = birthdayIn(ty, bm, bd);
  if (next < b) next = birthdayIn(ty + 1, bm, bd);
  const left = Math.round((next - b) / DAY), turning = ymd(next)[0] - by;
  if (left === 0) {
    set('next', turning === 0 ? 'The day of birth' : `Today: ${plural(turning, 'year')} old`);
    set('nextline', turning === 0 ? '' : `Happy birthday. It falls on a ${weekday(next)}.`);
  } else {
    set('next', `In ${plural(left, 'day')}`);
    set('nextline', `Turns ${fmt(turning)} on ${longDate(next)}.${bm === 1 && bd === 29 && !isLeap(ymd(next)[0]) ? ' Counted on 28 February, as this is not a leap year.' : ''}`);
  }
}

root.addEventListener('input', calc);
root.addEventListener('change', calc);
calc();
