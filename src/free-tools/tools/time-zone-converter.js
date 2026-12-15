// Time Zone Converter: a date and time in one zone, shown in as many other zones as you like. Uses the time zone
// rules built into the browser (Intl), so daylight saving is applied for the exact date. Updates as you type.
import { mount, store, esc, $ } from '../ui.js';

const PICKS = [
  ['Dubai', 'Asia/Dubai'], ['London', 'Europe/London'], ['New York', 'America/New_York'], ['Los Angeles', 'America/Los_Angeles'],
  ['Mumbai', 'Asia/Kolkata'], ['Singapore', 'Asia/Singapore'], ['Sydney', 'Australia/Sydney'], ['Riyadh', 'Asia/Riyadh'],
  ['Berlin', 'Europe/Berlin'], ['Tokyo', 'Asia/Tokyo'],
];
const NAMES = Object.fromEntries(PICKS.map(([n, z]) => [z, n]));
const ok = z => { if (typeof z !== 'string' || !z) return false; try { new Intl.DateTimeFormat('en', { timeZone: z }); return true; } catch { return false; } };
const ZONES = (() => {
  let list = [];
  try { list = Intl.supportedValuesOf('timeZone'); } catch { /* older browser: quick picks only */ }
  return [...new Set(['UTC', ...list, ...PICKS.map(p => p[1])])].filter(ok);
})();
const local = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; } })();
const label = z => NAMES[z] || (z === 'UTC' ? 'UTC' : z.split('/').pop().replace(/_/g, ' '));
const region = z => (z.includes('/') ? z.split('/')[0].replace(/_/g, ' ') : '');

const pad = n => String(n).padStart(2, '0');
const partsCache = new Map();
function parts(t, zone) {
  let f = partsCache.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    partsCache.set(zone, f);
  }
  const o = {};
  for (const p of f.formatToParts(t)) o[p.type] = +p.value;
  return o;
}
// Minutes the zone is ahead of UTC at instant t (Dubai: +240).
function offset(t, zone) {
  const p = parts(t, zone);
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(t / 1000) * 1000) / 60000);
}
// Wall-clock time in a zone → the instant. Returns { t, gap } where gap is true when that time is skipped by a clock change.
function toInstant(y, mo, d, h, mi, zone) {
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  let t = wall - offset(wall, zone) * 60000;
  const o2 = offset(t, zone);
  t = wall - o2 * 60000;
  const p = parts(t, zone);
  const gap = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) !== wall;
  return { t, gap };
}
const offStr = m => `UTC${m < 0 ? '−' : '+'}${Math.floor(Math.abs(m) / 60)}${Math.abs(m) % 60 ? `:${pad(Math.abs(m) % 60)}` : ''}`;
const diffStr = m => {
  if (m === 0) return 'Same time';
  const h = Math.floor(Math.abs(m) / 60), mm = Math.abs(m) % 60;
  return `${m > 0 ? '+' : '−'}${h} h${mm ? ` ${mm} min` : ''} ${m > 0 ? 'ahead' : 'behind'}`;
};

const saved = store.get('tz-convert', {});
let from = ok(saved.from) ? saved.from : local;
let targets = Array.isArray(saved.targets) ? saved.targets.filter(ok).slice(0, 24) : [];
if (!targets.length) targets = ['Asia/Dubai', 'Europe/London', 'America/New_York', 'Asia/Tokyo'].filter(z => z !== from).slice(0, 3);

const options = sel => ZONES.map(z => `<option value="${esc(z)}" ${z === sel ? 'selected' : ''}>${esc(z.replace(/_/g, ' '))}${NAMES[z] ? ` (${NAMES[z]})` : ''}</option>`).join('');
const nowValue = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };

const root = mount(`
  <div class="space-y-5">
    <div class="grid gap-4 sm:grid-cols-[1.2fr_1fr_auto] items-end">
      <label class="ft-field min-w-0"><span>Date and time</span><input class="mt-input" type="datetime-local" data-when /></label>
      <label class="ft-field min-w-0"><span>In this time zone</span><select class="mt-input" data-from>${options(from)}</select></label>
      <button type="button" class="mt-btn mt-btn--sm" data-now>Now</button>
    </div>
    <p class="text-sm text-industrialLime" data-msg aria-live="polite"></p>
    <div class="mt-well p-4 space-y-3">
      <p class="mt-label">Add a city</p>
      <div class="flex flex-wrap gap-2" data-picks>
        ${PICKS.map(([n, z]) => `<button type="button" class="mt-btn mt-btn--sm" data-add="${z}">${n}</button>`).join('')}
      </div>
      <div class="flex flex-wrap items-end gap-2">
        <label class="ft-field min-w-0 flex-1"><span>Or any time zone</span><select class="mt-input" data-pick>${options('')}</select></label>
        <button type="button" class="mt-btn mt-btn--primary mt-btn--sm" data-addpick>Add</button>
      </div>
    </div>
    <ul class="grid gap-3 sm:grid-cols-2" data-list aria-live="polite"></ul>
  </div>`);

const whenIn = $('[data-when]', root), fromIn = $('[data-from]', root), list = $('[data-list]', root);
whenIn.value = nowValue();
$('[data-pick]', root).value = 'Europe/Paris';

const save = () => store.set('tz-convert', { from, targets });

function calc() {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(whenIn.value || '');
  let msg = '';
  if (!m) msg = 'Pick a date and time.';
  let inst = null;
  if (m) {
    inst = toInstant(+m[1], +m[2], +m[3], +m[4], +m[5], from);
    if (!Number.isFinite(inst.t)) { msg = 'That date is outside what this browser can convert.'; inst = null; }
    else if (inst.gap) msg = `The clocks go forward at that time in ${label(from)}, so ${m[4]}:${m[5]} does not exist there. Showing the time one clock change later.`;
  }
  $('[data-msg]', root).textContent = msg;
  if (!inst) { list.innerHTML = targets.map(z => card(z, null)).join(''); return; }
  const base = offset(inst.t, from);
  const fromDay = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  list.innerHTML = [from, ...targets.filter(z => z !== from)].map(z => card(z, inst.t, base, fromDay, z === from)).join('');
}

function card(z, t, base, fromDay, isFrom = false) {
  const remove = isFrom ? '' : `<button type="button" class="mt-btn mt-btn--sm !px-2 shrink-0" data-del="${esc(z)}" aria-label="Remove ${esc(label(z))}">✕</button>`;
  if (t === null) {
    return `<li class="mt-well p-4 min-w-0 flex items-start justify-between gap-3"><div class="min-w-0"><p class="mt-label">${esc(label(z))}</p><p class="ft-out mt-1 text-2xl text-softWhite">—</p></div>${remove}</li>`;
  }
  const off = offset(t, z), p = parts(t, z);
  const time = new Date(t).toLocaleTimeString(undefined, { timeZone: z, hour: 'numeric', minute: '2-digit' });
  const date = new Date(t).toLocaleDateString(undefined, { timeZone: z, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const dd = Math.round((Date.UTC(p.year, p.month - 1, p.day) - fromDay) / 864e5);
  const dayNote = dd === 0 ? '' : dd === 1 ? 'Next day' : dd === -1 ? 'Previous day' : `${dd > 0 ? '+' : '−'}${Math.abs(dd)} days`;
  return `
    <li class="mt-well p-4 min-w-0 flex items-start justify-between gap-3" data-zone="${esc(z)}">
      <div class="min-w-0">
        <p class="mt-label">${esc(label(z))}${region(z) ? ` · ${esc(region(z))}` : ''}${isFrom ? ' · from' : ''}</p>
        <p class="ft-out mt-1 text-2xl sm:text-3xl ${isFrom ? 'text-softWhite' : 'text-industrialLime'} break-words" data-time>${esc(time)}</p>
        <p class="text-sm text-softWhite/70 mt-1">${esc(date)}${dayNote ? ` · <span class="text-industrialLime">${dayNote}</span>` : ''}</p>
        <p class="ft-out text-xs text-softWhite/60 mt-1">${offStr(off)}${isFrom ? '' : ` · ${diffStr(off - base)}`}</p>
      </div>
      ${remove}
    </li>`;
}

function addZone(z) {
  if (!ok(z) || targets.includes(z)) { calc(); return; }
  targets.push(z);
  if (targets.length > 24) targets.shift();
  save(); calc();
}

root.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.add) addZone(b.dataset.add);
  else if (b.dataset.del) { targets = targets.filter(z => z !== b.dataset.del); save(); calc(); }
  else if ('addpick' in b.dataset) addZone($('[data-pick]', root).value);
  else if ('now' in b.dataset) { whenIn.value = nowValue(); fromIn.value = local; from = local; save(); calc(); }
});
// The zone you switch away from stays on the list, so your own city does not disappear.
fromIn.addEventListener('change', () => {
  if (!targets.includes(from)) targets.unshift(from);
  from = fromIn.value; save(); calc();
});
whenIn.addEventListener('input', calc);
whenIn.addEventListener('change', calc);
calc();
