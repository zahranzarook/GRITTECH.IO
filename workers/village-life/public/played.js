// Counts players and play for the totals on /players: once a day after 10 seconds of real play, and now and then how long and what was played.
// It sends no name and no id, only sums. The website and all the apps use this same file.
import { site } from './net.js';
const C = window.Capacitor, app = !!C?.isNativePlatform?.(), KEY = 'lostball.played', on = (id) => document.getElementById(id)?.classList.contains('show');
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
const today = () => new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10), monday = (d) => new Date(Date.parse(d) - (new Date(d).getUTCDay() + 6) % 7 * 864e5).toISOString().slice(0, 10);      // Dubai's date, as on the players page
const where = app ? window.ON_MAC ? 'mac' : C.getPlatform() : matchMedia('(pointer:coarse)').matches ? 'web-m' : 'web-c';
// what is not sent yet waits on the phone, also over the night or without internet
const read = () => { try { return JSON.parse(get('lostball.count')) || {}; } catch { return {}; } }, change = (f) => { const c = read(); f(c); set('lostball.count', JSON.stringify(c)); };
const more = (k, n = 1) => change((c) => { c[k] = (c[k] || 0) + n; });
let t = 0, secs = 0, tries = 0, busy = false;

async function send() {
  const day = today(), was = get(KEY), first = was !== day, c = read(); if (busy) return; busy = true;
  // taken off before it is sent, and put back if it did not arrive
  const { sent, week, month, friends, ...sums } = c, keep = { week, month, friends, sent: first ? 0 : sent || 0 }, body = { v: 2, on: where, app: window.WORLD ? 'cricket' : 'life', first, fresh: first && !was, week: first && week !== monday(day), month: first && month !== day.slice(0, 7), friends: friends === 'new', ...sums };
  set('lostball.count', JSON.stringify(keep));
  try {
    const r = await fetch(site + '/played', { method: 'POST', body: JSON.stringify(body), keepalive: true }); if (!r.ok) throw 0;
    if (first) dispatchEvent(new CustomEvent('playerday', { detail: { fresh: body.fresh } })); set(KEY, day); change((q) => { q.sent = r.status === 202 ? 9 : keep.sent + (first ? 0 : 1); if (first) { q.week = monday(day); q.month = day.slice(0, 7); } if (friends === 'new') q.friends = day; });
  } catch { change((q) => { for (const k in sums) if (k === 'g' || k === 's') { q[k] ??= {}; for (const g in sums[k]) q[k][g] = (q[k][g] || 0) + sums[k][g]; } else q[k] = (q[k] || 0) + sums[k]; }); tries++; /* the game never depends on the counter */ }
  busy = false;
}

// tests are not counted, unless they ask for it
if (window.COUNT || (app ? !window.TEST : location.hostname === 'villagelife.grittech.io')) {
  setInterval(() => {
    if (document.hidden || !document.body.classList.contains('playing') || on('paused') || on('end')) return;
    if (++secs % 60 === 0) { more(window.CRICKET ? 'cricket' : 'world'); dispatchEvent(new Event('playminute')); } if (get(KEY) !== today() && ++t >= 10 && tries < 3) { t = 0; send(); }
  }, 1000);
  for (const [e, k] of [['matchstart', 's'], ['matchend', 'g']]) addEventListener(e, () => change((c) => { const g = document.body.dataset.ground || 'village'; (c[k] ??= {})[g] = (c[k][g] || 0) + 1; }));      // against the computer: started and played to the end, on which ground
  addEventListener('ball', ({ detail: d }) => { if (d.runs) change((c) => { c.runs = (c.runs || 0) + d.runs; if (d.sixes) c.sixes = (c.sixes || 0) + 1; }); });
  addEventListener('board', () => more('boards')); addEventListener('boardview', () => more('views'));      // the close look at a brand board, and every other time one is seen
  addEventListener('friendmatch', () => { const c = read(); if (c.friends === today() || c.friends === 'new') return; change((q) => { q.friends = 'new'; }); if (get(KEY) === today()) send(); });
  // when the game is put away: at most three times a day, and only when there is something to tell
  document.addEventListener('visibilitychange', () => { const c = read(); if (document.hidden && get(KEY) === today() && (c.sent || 0) < 3 && ((c.world || 0) + (c.cricket || 0) >= 5 || c.g || c.s)) send(); });
}
