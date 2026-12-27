// What brings people back: the Village Cup (three matches in a row), one challenge a day, and shirts and bats that
// come with the all-time score. Everything is kept on this phone.
import { unlockAll } from './unlock.js';
const $ = (i) => document.getElementById(i), num = (n) => n.toLocaleString('en-US');

// ---------- the Cup: r = the round to play next, 0 to 2. won = trophies
export const TEAMS = [
  { name: 'River Village', shirt: '#e8791f', trim: '#fff1d6', shorts: '#3a2a22' },
  { name: 'Hill Village', shirt: '#7a3fb0', trim: '#ffcf4a', shorts: '#2b2438' },
  { name: 'Lake Town', shirt: '#d93a26', trim: '#1b1a2b', shorts: '#1b1a2b' },
];
const ROUND = ['Quarter-final', 'Semi-final', 'Final'];

// ---------- the challenge of the day: the same for everybody, chosen by the date
const DAYS = [
  { t: 'Chase 28 from 12 balls', target: 28, done: (s) => s.win },
  { t: 'Take 2 wickets with the ball', bowl: true, target: 30, done: (s) => s.wk >= 2 },
  { t: 'Hit 2 sixes in one match', target: 40, done: (s) => s.six >= 2 },
  { t: 'Win without losing a wicket', target: 20, done: (s) => s.win && !s.wk },
  { t: 'Keep them under 22', bowl: true, target: 22, done: (s) => s.win },
  { t: 'Hit 3 fours in one match', target: 40, done: (s) => s.four >= 3 },
  { t: 'Chase 24 with 2 balls to spare', target: 24, done: (s) => s.win && s.left >= 2 },
  { t: 'Bowl 5 dot balls in one match', bowl: true, target: 30, done: (s) => s.dot >= 5 },
  { t: 'Chase 32 from 12 balls', target: 32, done: (s) => s.win },
];
const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };

// ---------- shirts, bats and badges: runs = the all-time score that opens it. The pictures are in art/kit; cloth-* is the same picture flat, for the players in the match.
// The colours are used until the picture is there, and for the shorts.
const WORLD = !!globalThis.window?.WORLD;             // Village Cricket: the same blue shirt without a country on it
const S = (id, name, runs, shirt, trim, shorts, art = id) => ({ id, name, runs, shirt, trim, shorts, art: `shirt-${art}` });
const B = (id, name, runs, wood, gripc, sticker) => ({ id, name, runs, wood, gripc, sticker, art: `bat-${id}` });
export const SHIRTS = [
  S('teal', 'Village Teal', 0, '#159a92', '#fff1d6', '#22304e'),
  S('retro', 'Retro 90s', 1000, '#e9dcc0', '#7a1f33', '#3a2a22'),
  S('whites', 'All Whites', 2500, '#efece6', '#d9d4ca', '#e6e2da'),
  S('jungle', 'Jungle Green', 5000, '#2f7a3f', '#173b22', '#1d2b20'),
  S('stripes', 'Super Stripes', 10000, '#2a4fb0', '#e23b2a', '#1c2c66'),
  S('sunset', 'Sunset Orange', 15000, '#f07a1c', '#1b1a1e', '#1b1a1e'),
  S('purple', 'Royal Purple', 20000, '#6a2bb0', '#f2b21c', '#2b1846'),
  S('ten', 'Number 10', 27500, '#1c1c22', '#f4f4f4', '#141418'),
  S('king', 'Village King', 35000, '#22335c', '#efe9dc', '#18233f'),
  WORLD ? S('blue', 'Ocean Blue', 45000, '#1559c9', '#f6d13a', '#0f2f73', 'ocean') : S('blue', 'Sri Lanka Blue', 45000, '#1559c9', '#f6d13a', '#0f2f73', 'sl'),
  S('thunder', 'Neon Thunder', 60000, '#b6e61a', '#1b1c1a', '#1b1c1a'),
  S('cup', 'Golden Cup', 75000, '#f5b50f', '#3a2c10', '#2c2413'),
  S('champion', 'Champion', 100000, '#1b1a1c', '#f0b82a', '#141315'),
];
export const BATS = [
  B('start', 'Red Grip', 0, '#e9bf7c', '#d8412f', '#d8412f'),
  B('kashmir', 'Kashmir Willow', 1500, '#dcae72', '#d8412f', '#c5321f'),
  B('english', 'English Willow', 3500, '#ecc88a', '#1f4fa8', '#1f4fa8'),
  B('vintage', 'Vintage Bat', 7500, '#d9a868', '#7a4526', '#8c2f22'),
  B('sweep', 'Reverse Sweep', 12500, '#ecc88a', '#d92a2a', '#d92a2a'),
  B('coconut', 'Coconut Bat', 17500, '#cf9a58', '#8a5730', '#f4ead6'),
  B('six', 'Six Machine', 22500, '#efe2cb', '#1c4aa6', '#1c4aa6'),
  B('heli', 'Helicopter Bat', 30000, '#e6b878', '#22222a', '#d92a2a'),
  B('power', 'Power Hitter', 40000, '#e9bf7c', '#1c5fd0', '#2fa8f0'),
  B('flame', 'Flame Bat', 52500, '#f2a21c', '#1b1a1e', '#e2401c'),
  B('neon', 'Neon Bat', 67500, '#9fe01c', '#8fd61c', '#1b1c1a'),
  B('golden', 'Golden Bat', 85000, '#f0b82a', '#e0a51c', '#f0b82a'),
  B('diamond', 'Diamond Bat', 100000, '#e6c998', '#6a6fd0', '#4a55b8'),
];
const BADGES = [1000, 2500, 5000, 10000, 15000, 20000, 25000, 50000, 60000, 75000, 100000].map((runs, i) => ({ runs, art: `badge-${i}` }));
export const picture = (k) => `art/kit/${k.art}.webp`, cloth = (k) => `art/kit/cloth-${k.art}.webp`;
// what somebody else wears, by the names their game sent. Unknown names (an older or newer game) give nothing
export const worn = (w) => ({ shirt: SHIRTS.find((k) => k.id === w?.shirt), bat: BATS.find((k) => k.id === w?.bat), badge: BADGES[(w?.badge | 0) - 1] });
const LOCK = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="3" fill="#1b1a2b"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#1b1a2b" stroke-width="3"/></svg>';

// play, unlock: sound. career(): the all-time score. start(event): begin a match. dress(): colours changed
export function extras({ play, unlock, store, career, start, dress }) {
  const cup = () => ({ r: 0, won: 0, ...store.get('cup', {}) }), day = () => ({ last: 0, row: 0, ...store.get('daily', {}) });
  // earned: by runs. open: earned, or everything was bought. Badges have only 'earned'
  const earned = (k) => career().runs >= k.runs, open = (k) => earned(k) || all.on, pick = (l, id) => l.find((k) => k.id === id && open(k)) ?? l[0];
  const plan = () => DAYS[today() % DAYS.length], done = () => day().last === today(), streak = () => { const d = day(); return d.last >= today() - 1 ? d.row : 0; };
  const count = () => [...SHIRTS, ...BATS].filter(open).length;
  let fresh = false;
  // bought: wear the one they tapped, and show the bag with everything open
  const all = unlockAll({ store, tap: () => play('tap'), bought(item) { if (item && all.on) store.set(item.what === 'bat' ? 'bat' : 'shirt', item.k.id); dress(); if (all.on) bag('All jerseys and bats are open. Thank you!'); else api.draw(); } }); all.note = (t) => bag(t);

  const api = {
    get shirt() { return pick(SHIRTS, store.get('shirt')); }, get bat() { return pick(BATS, store.get('bat')); },
    // sent to the friends in a match: the names of the shirt and bat, and how many badges
    get wear() { return { shirt: api.shirt.id, bat: api.bat.id, badge: BADGES.filter(earned).length }; },
    cup() { const { r, won } = cup(); return { kind: 'cup', r, bowl: r === 1, level: 1 + r + Math.min(5, won), team: TEAMS[r], intro: `${ROUND[r]} against ${TEAMS[r].name}` }; },
    day() { const d = plan(); return { kind: 'day', bowl: !!d.bowl, level: 4, target: d.target, plan: d, at: today(), intro: d.t }; },
    // the end of a cup or challenge match: what the end screen says. s = { win, runs, wk, six, four, dot, left }
    finish(ev, s) {
      if (ev.kind === 'cup') {
        const c = cup(); if (!s.win) { store.set('cup', { r: 0, won: c.won }); return { good: false, t: 'Out of the Cup!', s: `${ev.team.name} go through. ${s.text}`, go: 'New Cup' }; }
        if (ev.r < 2) { store.set('cup', { r: ev.r + 1, won: c.won }); return { good: true, t: 'You are through!', s: `${s.text} Next: ${TEAMS[ev.r + 1].name}.`, go: ROUND[ev.r + 1] }; }
        store.set('cup', { r: 0, won: c.won + 1 }); return { good: true, champion: true, t: 'Champions!', s: `You won the Village Cup${c.won ? `. That is ${c.won + 1} trophies` : ''}!`, go: 'New Cup', brag: 'I won the Village Cup in Village Cricket. Can you?' };
      }
      const ok = ev.plan.done(s); if (!ok) return { good: false, t: 'So close!', s: `Today: ${ev.plan.t}.`, go: 'Try again' };
      const d = day(); if (d.last !== ev.at) store.set('daily', { last: ev.at, row: d.last === ev.at - 1 ? d.row + 1 : 1 });
      const n = day().row; return { good: true, t: 'Challenge done!', s: n > 1 ? `${n} days in a row. A new one comes tomorrow.` : 'A new one comes tomorrow.', go: 'Next match', brag: `I did today's Village Cricket challenge: ${ev.plan.t}. Can you?`, over: true };
    },
    draw() {
      const { r, won } = cup(), n = streak(); $('xCup').querySelector('small').textContent = r ? ROUND[r] : won ? `${won} won` : '3 matches';
      $('xDay').querySelector('small').textContent = done() ? (n > 1 ? `Done, ${n} days` : 'Done today') : n ? `${n} in a row` : 'New today'; $('xDay').classList.toggle('done', done());
      $('xKit').querySelector('small').textContent = `${count()} of ${SHIRTS.length + BATS.length}`;
      const was = store.get('opened', null); if (was === null) store.set('opened', count()); fresh = count() > store.get('opened', 0); $('xKit').classList.toggle('new', fresh);
    },
    // after a match: is there something new in the bag?
    news() { api.draw(); $('newK').hidden = !fresh; },
    close() { if (all.close()) return true; if (!$('kit').classList.contains('show')) return false; $('kit').classList.remove('show'); return true; },
  };
  const tab = (t) => { $('kit').dataset.tab = t; for (const b of $('kTabs').children) b.setAttribute('aria-pressed', b.value === t); };
  function bag(say) {
    store.set('opened', count()); $('newK').hidden = true; api.draw(); const runs = career().runs, list = [...SHIRTS, ...BATS, ...BADGES], next = (all.on ? BADGES : list).filter((k) => !earned(k)).sort((a, b) => a.runs - b.runs)[0], from = Math.max(0, ...list.filter(earned).map((k) => k.runs));
    $('kRuns').textContent = num(runs); $('kNext').textContent = say || (next ? `${next.name ?? 'Next badge'} opens at ${num(next.runs)}` : 'You have opened everything'); $('kBar').style.width = `${next ? 100 * (runs - from) / (next.runs - from) : 100}%`;
    for (const [id, list, key] of [['kShirts', SHIRTS, 'shirt'], ['kBats', BATS, 'bat']]) $(id).replaceChildren(...list.map((k) => {
      const b = document.createElement('button'), ok = open(k), on = api[key].id === k.id; b.innerHTML = `<img src="${picture(k)}" alt="" loading="lazy">${ok ? '' : LOCK}<b></b><small></small>`; b.querySelector('b').textContent = k.name; b.querySelector('small').textContent = ok ? (on ? 'Wearing' : 'Tap to pick') : `${num(k.runs)} runs`; if (on && key === 'bat') b.querySelector('small').textContent = 'In your hands';
      b.setAttribute('aria-pressed', on); if (!ok) b.setAttribute('aria-disabled', 'true');
      b.onclick = () => { play('tap'); if (!ok) return all.show(k, key === 'bat' ? 'bat' : 'jersey', picture(k), runs); store.set(key, k.id); dress(); bag(); }; return b;
    }));
    $('kBadges').replaceChildren(...BADGES.map((k) => { const d = document.createElement('div'); d.innerHTML = `<img src="${picture(k)}" alt="" loading="lazy"><b></b>`; d.querySelector('b').textContent = num(k.runs); d.className = earned(k) ? 'got' : ''; return d; }));
    all.mine(); tab($('kit').dataset.tab); $('kit').classList.add('show'); $('kit').querySelector('.sheet').scrollTop = 0;
  }
  for (const b of $('kTabs').children) b.onclick = () => { play('tap'); tab(b.value); $('kit').querySelector('.sheet').scrollTop = 0; };
  const go = (f) => () => { unlock(); play('tap'); start(f()); };
  $('xCup').onclick = go(api.cup); $('xDay').onclick = go(api.day); for (const i of ['xKit', 'newK']) $(i).onclick = () => { unlock(); play('tap'); bag(); }; $('kX').onclick = () => { play('tap'); api.close(); };
  all.begin(); return api;
}
