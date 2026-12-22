// What brings people back: the Village Cup (three matches in a row), one challenge a day, and shirts and bats that
// come with the all-time score. Everything is kept on this phone.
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

// ---------- shirts and bats: runs = the all-time score that opens it, cups = trophies that open it
const SHIRTS = [
  { id: 'teal', name: 'Teal', runs: 0, shirt: '#159a92', trim: '#fff1d6', shorts: '#22304e' },
  { id: 'sky', name: 'Sky', runs: 60, shirt: '#2f7fd6', trim: '#fff1d6', shorts: '#22304e' },
  { id: 'leaf', name: 'Leaf', runs: 200, shirt: '#3f9a3a', trim: '#ffcf4a', shorts: '#2d2a24' },
  { id: 'mango', name: 'Mango', runs: 500, shirt: '#f2b21c', trim: '#22304e', shorts: '#22304e' },
  { id: 'rose', name: 'Rose', runs: 1200, shirt: '#ef7fb0', trim: '#fff1d6', shorts: '#3b2140' },
  { id: 'night', name: 'Night', cups: 1, shirt: '#252b45', trim: '#ffcf4a', shorts: '#14182a' },
];
const BATS = [
  { id: 'red', name: 'Red grip', runs: 0, wood: '#e9bf7c', gripc: '#d8412f', sticker: '#d8412f' },
  { id: 'blue', name: 'Blue grip', runs: 120, wood: '#e9bf7c', gripc: '#2456b8', sticker: '#2f7fd6' },
  { id: 'coco', name: 'Coconut', runs: 350, wood: '#8a5730', gripc: '#f4ead6', sticker: '#f4ead6' },
  { id: 'jungle', name: 'Jungle', runs: 800, wood: '#d9a86a', gripc: '#2f7a35', sticker: '#5fbf4a' },
  { id: 'black', name: 'Midnight', runs: 2000, wood: '#33343f', gripc: '#ee4630', sticker: '#ffcf4a' },
  { id: 'gold', name: 'Golden', cups: 3, wood: '#f0b82a', gripc: '#1b1a2b', sticker: '#fff4dc' },
];
const LOCK = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="3" fill="#1b1a2b"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#1b1a2b" stroke-width="3"/></svg>';
const shirtSvg = (k) => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 6l-12 7 5 10 5-2v21h20V21l5 2 5-10-12-7q-8 7-16 0z" fill="${k.shirt}" stroke="#1b1a2b" stroke-width="2.6" stroke-linejoin="round"/><path d="M16 6q8 9 16 0" fill="none" stroke="${k.trim}" stroke-width="3.4"/></svg>`;
const batSvg = (k) => `<svg viewBox="0 0 48 48" aria-hidden="true"><g transform="rotate(38 24 24)" stroke="#1b1a2b" stroke-width="2.4" stroke-linejoin="round"><rect x="21" y="0" width="6" height="16" rx="2.600" fill="${k.gripc}"/><path d="M17 19q0-4 7-5 7 1 7 5v25q0 4-7 4t-7-4z" fill="${k.wood}"/><path d="M18.500 25h11v8h-11z" fill="${k.sticker}" stroke="none"/></g></svg>`;

// play, unlock: sound. career(): the all-time score. start(event): begin a match. dress(): colours changed
export function extras({ play, unlock, store, career, start, dress }) {
  const cup = () => ({ r: 0, won: 0, ...store.get('cup', {}) }), day = () => ({ last: 0, row: 0, ...store.get('daily', {}) });
  const open = (k) => (k.cups ? cup().won >= k.cups : career().runs >= k.runs), pick = (l, id) => l.find((k) => k.id === id && open(k)) ?? l[0];
  const plan = () => DAYS[today() % DAYS.length], done = () => day().last === today(), streak = () => { const d = day(); return d.last >= today() - 1 ? d.row : 0; };
  const count = () => [...SHIRTS, ...BATS].filter(open).length;
  let fresh = false;

  const api = {
    get shirt() { return pick(SHIRTS, store.get('shirt')); }, get bat() { return pick(BATS, store.get('bat')); },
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
    close() { if (!$('kit').classList.contains('show')) return false; $('kit').classList.remove('show'); return true; },
  };
  function bag() {
    store.set('opened', count()); $('newK').hidden = true; api.draw(); const runs = career().runs; $('kSay').textContent = `All-time score: ${num(runs)}. Keep batting to open more.`;
    for (const [id, list, svg, key] of [['kShirts', SHIRTS, shirtSvg, 'shirt'], ['kBats', BATS, batSvg, 'bat']]) $(id).replaceChildren(...list.map((k) => {
      const b = document.createElement('button'), ok = open(k), need = k.cups ? (k.cups === 1 ? 'Win the Cup' : `Win ${k.cups} Cups`) : `${num(k.runs)} runs`; b.innerHTML = `${svg(k)}${ok ? '' : LOCK}<span></span>`; b.querySelector('span').textContent = ok ? k.name : need;
      b.setAttribute('aria-pressed', api[key].id === k.id); b.setAttribute('aria-label', ok ? k.name : `${k.name}, locked: ${need}`); if (!ok) b.setAttribute('aria-disabled', 'true');
      b.onclick = () => { play('tap'); if (!ok) { $('kSay').textContent = k.cups ? `${k.name}: ${need.toLowerCase()} to open it.` : `${k.name}: ${num(k.runs - runs)} more runs to open it.`; return; } store.set(key, k.id); dress(); bag(); }; return b;
    }));
    $('kit').classList.add('show');
  }
  const go = (f) => () => { unlock(); play('tap'); start(f()); };
  $('xCup').onclick = go(api.cup); $('xDay').onclick = go(api.day); for (const i of ['xKit', 'newK']) $(i).onclick = () => { unlock(); play('tap'); bag(); }; $('kX').onclick = () => { play('tap'); api.close(); };
  return api;
}
