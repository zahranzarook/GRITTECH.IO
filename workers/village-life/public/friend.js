// "Play a friend": make a match, send the link, or join with a link or a code.
import { site, online, makeRoom, findRoom, join, known, book } from './net.js';

const $ = (i) => document.getElementById(i), LINK = site + (site === location.origin ? location.pathname : '/cricket'), WORLD = !!window.WORLD;
const keep = (k, v) => { try { return v === undefined ? localStorage.getItem('lostball.' + k) : localStorage.setItem('lostball.' + k, v); } catch { return null; } };
const WHY = { full: 'This match already has two players.', moved: 'This match is open in another tab.', lost: 'The connection was lost. Check your internet and try again.', error: 'Something went wrong. Please try again.' };

// The other grounds are only in the phone apps. STORES: [name, address] of each store page, shown once the apps can be downloaded
const PLACE = { city: 'the city car park', flats: 'the flats', school: 'the school ground' }, STORES = [];

// ground: where this page plays. visit(place, query): load the page again on another ground, for this match only. The website has no visit
export function friends({ rules, play, unlock, begin, message, home, sys, ground = 'village', visit }) {
  $('duoGo').hidden = !online; if (!online) return;
  const sheet = $('duo'), say = (t, bad) => { $('dSay').textContent = t; $('dSay').classList.toggle('bad', !!bad); };
  const show = (s, title, text) => { sheet.dataset.s = s; $('dT').textContent = title; say(text); sheet.classList.add('show'); };
  let line = null, code = '', invited = '', overs = 2, busy = false, started = false;
  const link = () => `${LINK}?room=${code}${WORLD ? '&world' : ''}`, tidy = () => { if (location.search) history.replaceState(null, '', location.pathname + (WORLD ? '?world' : '')); };
  const name = () => { const n = $('dName').value.replace(/[<>]/g, '').trim().slice(0, 12); if (!n) { say('Type your name first.', true); $('dName').focus(); return ''; } keep('name', n); return n; };
  const drop = () => { line?.leave(); line = null; started = false; };
  const each = (n) => `${n} over${n === 1 ? '' : 's'} each`, setOvers = (n) => { overs = Math.min(5, Math.max(1, n)); $('dN').textContent = each(overs); $('dLess').disabled = overs === 1; $('dMore').disabled = overs === 5; };
  const first = () => { invited = ''; show('new', 'Play a friend', PLACE[ground] ? `You are on ${PLACE[ground]}, so your friend needs the app too.` : 'One bats, one bowls, then you swap. Each on your own phone.'); };
  const far = (r) => PLACE[r.ground] && !visit, needApp = (r, c) => { invited = ''; show('app', 'You need the app', `${r.name || 'Your friend'} is waiting on ${PLACE[r.ground]}, which is only in our phone app. ${STORES.length ? 'Get it, tap' : 'In the app, tap'} Play a friend and type the code ${c}.`); tidy(); };
  const sameGround = (r, c) => { if (!visit || !r.ground || r.ground === ground) return true; book(c); visit(r.ground, `?room=${c}${WORLD ? '&world' : ''}`); return false; };

  // the room stays in the address, so a phone that reloads the page finds its way back into the match
  function enter() {
    started = false; history.replaceState(null, '', `${location.pathname}?room=${code}${WORLD ? '&world' : ''}`);
    const n = keep('name') || 'Friend';
    line = join(code, n, (m) => {
      if (m.t === 'you') { line.i = m.i; if (started) return; if (m.i === 0) wait(); else say('Joining...'); }
      else if (m.t === 'go') { sheet.classList.remove('show'); started = true; begin(m, line); }
      else if (m.t === 'over' && !started) { drop(); tidy(); first(); say(WHY[m.why] || WHY.error, true); }
      else if (started) { if (m.t === 'over') { m.text = WHY[m.why] || WHY.error; line = null; started = false; tidy(); } message(m); }
    }, !!visit);
  }
  function wait() {
    show('wait', 'Call your friend', PLACE[ground] ? `Send this code. Your friend types it in the app, under Play a friend.` : 'Send this link. The match starts when they open it.'); $('dBig').textContent = code;
    const text = invite(); $('dWa').href = `https://wa.me/?text=${encodeURIComponent(text + ' ' + link())}`; $('dMo').hidden = !sys;
  }
  const invite = () => `${keep('name')} challenges you to Village Cricket${PLACE[ground] ? ` on ${PLACE[ground]}! Open the app, tap Play a friend and type ${code}:` : '! Tap to play:'}`;
  async function make() {
    if (busy || !name()) return; busy = true; say('Making your match...');
    try { code = await makeRoom(overs, rules(), ground); enter(); } catch (e) { say(e.message === 'busy' ? 'Too many friends are playing today! Try again tomorrow, or play solo.' : 'No connection. Check your internet and try again.', true); } busy = false;
  }
  async function go(c) {
    if (busy || !name()) return; c = c.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 5) return say('The code has 5 letters or numbers.', true);
    busy = true; say('Looking for the match...');
    try { const r = await findRoom(c); if (r && far(r)) needApp(r, c); else if (r) { if (sameGround(r, c)) { code = c; enter(); } } else say('No match has this code. Ask your friend to send it again.', true); } catch { say('No connection. Check your internet and try again.', true); } busy = false;
  }

  for (const [n, to] of STORES) { const a = document.createElement('a'); a.className = 'go sto'; a.href = to; a.textContent = n; $('dX').before(a); }
  if (visit && PLACE[ground]) { const b = document.createElement('button'); b.className = 'txt n'; b.id = 'dVil'; b.textContent = 'Friend has no app? Tap here'; b.onclick = () => { play('tap'); visit('village', `?duo${WORLD ? '&world' : ''}`); }; $('dMake').after(b); }
  $('dName').value = keep('name') || '';
  $('duoGo').onclick = () => { unlock(); play('tap'); first(); };
  $('dLess').onclick = () => { play('tap'); setOvers(overs - 1); }; $('dMore').onclick = () => { play('tap'); setOvers(overs + 1); }; setOvers(2);
  $('dMake').onclick = () => { unlock(); play('tap'); make(); };
  $('dJoin').onclick = () => { unlock(); play('tap'); go(invited || $('dCode').value); };
  $('dName').onkeydown = $('dCode').onkeydown = (e) => { if (e.key !== 'Enter') return; e.preventDefault(); if (invited || e.target === $('dCode')) go(invited || $('dCode').value); else make(); };
  $('dCp').onclick = async () => { play('tap'); try { await navigator.clipboard.writeText(link()); say('Link copied. Paste it to your friend.'); } catch { say(link()); } };
  $('dMo').onclick = async () => { play('tap'); try { await sys({ title: 'Village Cricket', text: PLACE[ground] ? invite() : `${keep('name')} challenges you to Village Cricket!`, url: link() }); } catch { /* closed */ } };
  $('dWa').addEventListener('click', () => play('tap'));
  $('dX').onclick = () => { play('tap'); drop(); tidy(); sheet.classList.remove('show'); home(); };

  const query = new URLSearchParams(location.search), asked = query.get('room')?.toUpperCase(); if (query.has('duo')) { tidy(); first(); }
  if (asked && /^[A-Z0-9]{5}$/.test(asked)) (async () => {
    show('join', 'Play a friend', 'Looking for the match...'); if (known(asked)) { code = asked; return enter(); } invited = asked;
    try { const r = await findRoom(asked); if (!r) { first(); say('This match has ended. Make a new one and send the link.', true); tidy(); return; } if (far(r)) return needApp(r, asked); if (!sameGround(r, asked)) return; $('dT').textContent = `${r.name || 'A friend'} is waiting!`; say(`${each(r.overs)}, ${r.rules === 'international' ? 'international' : 'village'} rules. One bats, one bowls, then you swap.`); }
    catch { say('No connection. Check your internet and try again.', true); }
  })();
}
