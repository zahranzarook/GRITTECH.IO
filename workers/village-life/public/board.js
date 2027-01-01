// The leaderboard: a nickname nobody else has, a player code to carry the score to another phone, and the best of
// today, this week and all time. Without a connection the score simply waits on this phone.
import { site, online, STORES } from './net.js';
import { FACES, src, shrink } from './faces.js';

const $ = (i) => document.getElementById(i), NUMS = ['runs', 'balls', 'sixes', 'fours', 'matches', 'best'], num = (n) => n.toLocaleString('en-US');
const flag = (c) => /^[A-Z]{2}$/.test(c) && c !== 'XX' ? String.fromCodePoint(...Array.from(c, (x) => 127397 + x.charCodeAt(0))) : '';
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => n.toString(16).padStart(2, '0')).join('');
const less = (a, b) => Object.fromEntries(NUMS.map((k) => [k, k === 'best' ? a.best : Math.max(0, a[k] - b[k])]));
const plus = (a, b) => Object.fromEntries(NUMS.map((k) => [k, k === 'best' ? Math.max(a.best, b.best) : a[k] + b[k]]));
const NONE = Object.fromEntries(NUMS.map((k) => [k, 0]));
const WHY = {
  bad: 'Use 2 to 12 letters or numbers, with at least one letter.', number: 'Please do not use a phone number.', rude: 'Please choose another name.', taken: 'Somebody already has this name.',
  code: 'This player code is not right. Check it and try again.', hour: 'Too many tries. Please wait an hour.', day: 'The leaderboard is full for today. Your score is safe on this phone.', net: 'No connection. Your score is safe on this phone.',
  pic: 'This picture does not work. Try another one.', hidden: 'Your last photo was reported, so only the drawn faces work now.',
};

// the first three wear a medal in place of the number, and the very first a title as well
const METAL = [['#ffc928', '#fff0a8', '#b97a00'], ['#cfd8e2', '#ffffff', '#7b8794'], ['#e0935a', '#ffd0a6', '#8f4d1f']], TITLE = 'Master the Blaster';
const medal = (n) => { const [a, b, c] = METAL[n - 1]; return `<svg viewBox="0 0 34 40" role="img" aria-label="${n}, ${['gold', 'silver', 'bronze'][n - 1]} medal" stroke="#1b1a2b" stroke-width="2.4" stroke-linejoin="round"><path d="M7 2h8l5 14h-8z" fill="#ef3f34"/><path d="M27 2h-8l-5 14h8z" fill="#1fa595"/><circle cx="17" cy="25.5" r="12.6" fill="${a}"/><circle cx="17" cy="25.5" r="8.8" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M8.6 22.5a9 9 0 0 1 6-6" fill="none" stroke="${b}" stroke-width="2.4" stroke-linecap="round"/><text x="17" y="31" text-anchor="middle" font-family="Bangers" font-size="15.5" fill="#1b1a2b" stroke="none">${n}</text></svg>`; };

// bank: the totals on this phone, get() and put(). changed(): the numbers on the menu and end screen need drawing again
// app: this is the phone app, which asks once for a score from the website
export function leaderboard({ play, unlock, store, bank, changed, app }) {
  if (!online) return { on: false, rank: 0, name: '', sync() { }, ask() { return false; }, open() { }, close() { return false; }, hello() { } };
  const sheet = $('brd'), say = (t, bad) => { $('bSay').textContent = t; $('bSay').classList.toggle('bad', !!bad); };
  const read = () => store.get('board', null), write = (b) => store.set('board', b);
  let by = 'all', busy = false, sending = false, seen = {}, turn = 0, first = false, going = false;
  const api = { on: true, rank: 0, get name() { return read()?.name ?? ''; }, sync, ask, open, close, hello };

  async function call(what, body) {
    try {
      const r = await fetch(`${site}/board/${what}`, body ? { method: 'POST', body: JSON.stringify(body) } : {}); let j = {}; try { j = await r.json(); } catch { /* no words with it */ }
      return { ok: r.ok, status: r.status, ...j };
    } catch { return { ok: false, status: 0, why: 'net' }; }
  }
  const show = (s, title, text) => { sheet.dataset.s = s; $('bT').textContent = title; say(text); $('bX').setAttribute('aria-label', s === 'code' && first ? 'Not now' : 'Close'); sheet.classList.add('show'); };
  function close() { if (!sheet.classList.contains('show')) return false; sheet.classList.remove('show'); return true; }

  // one message for each finished match: what was batted since the last one. If the answer gets lost the same message
  // goes again with the same number, and the server counts it once
  async function sync() {
    const b = read(); if (!b || sending || (b.quiet ?? 0) > Date.now()) return;
    if (!b.wait) { const d = less(bank.get(), b.sent); if (!d.balls && !d.runs && d.best <= b.sent.best) return; b.wait = { n: token(), d }; write(b); }
    sending = true; const { n, d } = b.wait, r = await call('send', { name: b.name, code: b.code, n, d }); sending = false;
    const now = read(); if (now?.name !== b.name || now.wait?.n !== n) return;
    if (r.ok) { const rest = less(bank.get(), plus(now.sent, d)); bank.put(plus(r.totals, rest)); now.sent = r.totals; now.wait = null; api.rank = r.rank; seen = {}; }
    else if (r.status === 400) { now.sent = plus(now.sent, d); now.wait = null; }       // refused: it stays on this phone only
    else now.quiet = Date.now() + (r.why === 'day' ? 36e5 * 6 : r.status === 425 ? 6e4 : 3e5);
    write(now); changed();
  }

  async function join() {
    const name = $('bName').value.trim(); if (busy) return; if (!name) { say('Type a nickname first.', true); $('bName').focus(); return; } busy = true; say('Checking the name...'); $('bFree').replaceChildren();
    const n = store.get('boardTry', null) ?? token(); store.set('boardTry', n); const c = bank.get(), d = Object.fromEntries(NUMS.map((k) => [k, c[k]])), r = await call('join', { name, n, d }); busy = false;
    if (!r.ok) {
      say(WHY[r.why] ?? WHY.net, true); if (!r.free?.length) return; say(`${WHY.taken} These are free:`, true);
      for (const f of r.free) { const e = document.createElement('button'); e.textContent = f; e.onclick = () => { play('tap'); $('bName').value = f; join(); }; $('bFree').append(e); } return;
    }
    dispatchEvent(new Event('boardname')); store.set('boardTry', null); bank.put(plus(r.totals, less(bank.get(), d))); write({ name: r.name, code: r.code, sent: r.totals, wait: null }); after(r.name); api.rank = r.rank ?? 0; changed(); going ? move() : mine(true);
  }
  async function login() {
    const t = $('bCode').value.trim(), i = t.lastIndexOf('-'); if (busy) return; if (i < 1) return say('It looks like KAMAL-7K2M9Q.', true); busy = true; say('Looking for the player...');
    const was = read(), r = await call('login', { name: t.slice(0, i), code: t.slice(i + 1).trim().toUpperCase() }); busy = false; if (!r.ok) return say(WHY[r.why] ?? WHY.net, true);
    const extra = was ? NONE : bank.get(); bank.put(plus(r.totals, extra)); write({ name: r.name, code: t.slice(i + 1).trim().toUpperCase(), sent: r.totals, wait: null, pic: r.pic }); after(r.name); say(''); open(); sync();       // what this phone had batted without a name comes along
  }
  // from the website to the app: the app opens with the player code filled in, or the player gets it from the store first
  function move() { const b = read(); going = !b; if (!b) { named(); say('Pick a nickname first. Your score moves with it.'); return; } show('app', 'Take your score to the app', 'First get the app. Then come back here and tap the button below. Your name, runs and rank come with you.'); $('bYou').textContent = full(b); $('bOpen').href = `villagelife://score?c=${encodeURIComponent(full(b))}`; }
  // in the app: a score brought by that button, or the question on the very first visit
  function hello(code) {
    const b = read(); if (!app) return; if (code) { if (b && full(b) === code.toUpperCase()) return mine(false); first = true; $('bCode').value = code.slice(0, 24); return show('code', 'Bring your score', b ? `This phone plays as ${b.name} now. It will change to the player below.` : 'Your name, runs and rank come to this phone.'); }
    if (b || store.get('askedWeb', false) || bank.get().matches) return; store.set('askedWeb', true); first = true; $('bCode').value = ''; show('code', 'Played on our website?', 'Bring your score. On the website, open Leaderboard, tap My profile and copy your player code.');
  }
  function after(name) { try { if (!localStorage.getItem('lostball.name')) { localStorage.setItem('lostball.name', name); $('dName').value = name; } } catch { /* private mode */ } seen = {}; api.rank = 0; changed(); }

  const full = (b) => `${b.name.toUpperCase()}-${b.code}`;
  function mine(first) { const b = read(); show('mine', first ? `Welcome, ${b.name}!` : 'Your profile', 'Type this code on another phone or browser to keep the same score. Keep it to yourself.'); $('bBig').textContent = full(b); look($('bPic'), b.pic); $('bFace').textContent = b.pic ? 'Change picture' : 'Add a picture'; }
  const look = (e, pic) => { const u = src(pic ?? ''); e.classList.toggle('none', !u); e.replaceChildren(); if (u) { const i = document.createElement('img'); i.alt = ''; i.src = u; e.append(i); } };
  // the picture is optional: a drawn face, a photo, or none
  function faces() {
    const b = read(); show('face', 'Your picture', 'Everyone can see it on the leaderboard. Choose a face or your own photo.'); $('bOff').hidden = !b.pic;
    $('bFaces').replaceChildren(...FACES.map((u, i) => { const e = document.createElement('button'), m = document.createElement('img'); m.src = u; m.alt = `Face ${i + 1}`; e.setAttribute('aria-pressed', b.pic === 'f' + i); e.append(m); e.onclick = () => { play('tap'); wear('f' + i); }; return e; }));
  }
  async function wear(pic) {
    const b = read(); if (busy || !b) return; busy = true; say('Saving...'); const r = await call('face', { name: b.name, code: b.code, pic }); busy = false; if (!r.ok) return say(r.why === 'net' ? 'No connection. Please try again.' : r.why === 'day' ? 'Too many new pictures today. Please try tomorrow.' : WHY[r.why] ?? WHY.pic, true);
    const now = read(); now.pic = r.pic; write(now); seen = {}; mine(false);
  }
  async function photo(f) { if (!f) return; say('Making it small...'); let d; try { d = await shrink(f); } catch { return say(WHY.pic, true); } wear(d); }
  // another player, larger, with a way to report the name or photo. A reported player disappears from this phone at once
  let about = null; const hid = () => store.get('noPic', []);
  function see(q) { about = q; show('see', q.name, `${flag(q.c)} ${num(q.runs)} runs`.trim()); look($('bSee'), q.pic); }
  function bad() { store.set('noPic', [...hid(), about.name].slice(-200)); call('report', { about: about.name }); open(); say('Thank you. This name and photo are hidden for you now.'); }
  // deleting asks once more, on the same button
  let sure = 0;
  async function drop() {
    const b = read(); if (busy || !b) return; if (Date.now() - sure > 8000) { sure = Date.now(); return say('This deletes your name, picture and scores from the leaderboard for good. Press Delete my profile again to do it.', true); }
    sure = 0; busy = true; say('Deleting...'); const r = await call('remove', { name: b.name, code: b.code }); busy = false; if (!r.ok) return say(WHY[r.why === 'net' || !r.why ? 'net' : r.why].replace(' Your score is safe on this phone.', ' Please try again.'), true);
    write(null); seen = {}; api.rank = 0; changed(); await open(); say('Your profile is deleted.');
  }
  function named() { first = false; show('name', 'Leaderboard name', 'Pick a nickname. Everyone can see it with your country and scores, so do not use your full name. Keep it friendly: rude names and photos are removed.'); $('bFree').replaceChildren(); if (!$('bName').value) $('bName').value = store.name(); }
  // asked by itself only once, after the first match somebody bats
  function ask() { if (read() || store.get('askedName', false) || !bank.get().matches) return false; store.set('askedName', true); setTimeout(() => { if (document.getElementById('end').classList.contains('show') && !sheet.classList.contains('show') && !read()) named(); }, 1600); return true; }

  async function open(which = by) {
    by = which; const b = read(); show('top', 'Leaderboard', ''); first = false; $('bApp').hidden = app || !STORES.length; $('bJoin').hidden = !!b; $('bMine').hidden = !b; for (const t of $('bTabs').children) t.setAttribute('aria-pressed', t.value === by);
    const list = $('bList'), mineRow = $('bMe'), me = ++turn; let r = seen[by];
    if (!r || Date.now() - r.at > 6e4) { list.replaceChildren(); mineRow.hidden = true; say('Loading...'); r = await call(`top?by=${by}${b ? `&name=${encodeURIComponent(b.name)}` : ''}`); if (me !== turn) return; if (!r.ok) return say(r.why === 'day' ? 'The leaderboard is resting. Please come back tomorrow.' : 'No connection. Please try again.', true); r.at = Date.now(); seen[by] = r; }
    const no = hid(), row = (n, c, name, runs, own, pic) => { if (!own && no.includes(name)) { name = 'Player'; pic = ''; } const e = document.createElement('li'); if (own) e.className = 'me'; for (const [k, t] of [['i', n], ['span', `${flag(c)} ${name}`.trim()], ['b', num(runs)]]) { const x = document.createElement(k); x.textContent = t; e.append(x); } if (n >= 1 && n <= 3) e.children[0].innerHTML = medal(n); if (n === 1) { const t = document.createElement('small'); t.textContent = TITLE; e.children[1].append(t); e.classList.add('top'); } const f = document.createElement('button'); f.className = 'face'; f.setAttribute('aria-label', own ? 'Your picture' : `About ${name}`); look(f, pic); if (own) f.onclick = () => { play('tap'); faces(); }; else if (name !== 'Player') f.onclick = () => { play('tap'); see({ name, c, runs, pic: pic ?? '' }); }; else f.disabled = true; e.children[0].after(f); return e; };
    say(r.rows.length ? 'Runs with the bat' : by === 'all' ? 'Nobody is here yet. Be the first!' : 'No runs yet. Be the first!'); list.replaceChildren(...r.rows.map((q) => row(q.n, q.c, q.name, q.runs, b && q.n === r.me?.n, q.pic))); list.scrollTop = 0;
    const far = b && !(r.me?.n && r.me.n <= r.rows.length); mineRow.hidden = !far; if (far) mineRow.replaceChildren(row(r.me?.n || (by === 'all' && r.me && bank.get().runs ? '3000+' : '-'), '', b.name, r.me?.n ? r.me.runs : by === 'all' ? bank.get().runs : 0, true, b.pic));
  }

  const tap = (id, f) => { $(id).onclick = () => { unlock(); play('tap'); f(); }; };
  tap('allM', () => open()); tap('allE', () => read() ? open() : named()); tap('bJoin', () => { going = false; named(); }); tap('bApp', move); tap('bMine', () => mine(false)); tap('bSave', join); tap('bHave', () => show('code', 'Player code', 'Type the player code from your other phone or browser.')); tap('bGo', login);
  tap('bX', () => { const s = sheet.dataset.s; if (s === 'code' && first) { first = false; close(); } else if (s === 'face') mine(false); else if (['mine', 'code', 'see', 'app'].includes(s)) open(); else close(); });
  tap('bPic', faces); tap('bFace', faces); tap('bPho', () => $('bFile').click()); tap('bOff', () => wear('')); tap('bBad', bad); tap('bDel', drop); $('bFile').onchange = (e) => { photo(e.target.files[0]); e.target.value = ''; };
  for (const i of ['bCp', 'bCq']) tap(i, async () => { try { await navigator.clipboard.writeText(full(read())); say('Copied. Keep it somewhere safe.'); } catch { say('Write it down or take a screenshot.'); } });
  for (const [n, to] of STORES) { const a = document.createElement('a'); a.className = 'go b'; a.href = to; a.target = '_blank'; a.rel = 'noopener'; a.textContent = n; $('bGet').append(a); }
  $('bTabs').onclick = (e) => { const t = e.target.closest('button'); if (t) { play('tap'); open(t.value); } };
  for (const [i, f] of [['bName', join], ['bCode', login]]) $(i).onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); f(); } };
  return api;
}
