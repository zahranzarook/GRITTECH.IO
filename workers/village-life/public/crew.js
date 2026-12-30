// "3 a side": one person makes a team match and sends one link. Everyone types a name, picks a team and waits in the lobby.
// 2 to 6 players, any ground, and two ways to play. The match itself is in cricket.js.
import { worn, picture } from './extras.js';
import { site, online, makeTeam, findRoom, openRooms, join, mine } from './net.js';
import { windTo } from './serious.js';
import { LANKA } from './journey.js';
import { scorecard } from './scorecard.js';
import { show as openCard, teamSheet } from './scoresheet.js';

const $ = (i) => document.getElementById(i), WORLD = !!window.WORLD, COL = ['Teal', 'Red'];
const keep = (k, v) => { try { return v === undefined ? localStorage.getItem('lostball.' + k) : v === null ? localStorage.removeItem('lostball.' + k) : localStorage.setItem('lostball.' + k, v); } catch { return null; } };
const GROUNDS = [['village', 'Village'], ['city', 'City car park'], ['flats', 'The flats'], ['school', 'School ground'], ['street', 'Main road'], ['london', 'London'], ['melbourne', 'Melbourne'], ['capetown', 'Cape Town'], ['dharamshala', 'Dharamshala'], ...(WORLD ? [] : LANKA)], STADIUMS = ['london', 'melbourne', 'capetown', 'dharamshala', ...LANKA.map((g) => g[0])];
const FORMATS = { all: { name: 'Everyone bats', overs: [1, 2, 3], say: (n) => `Each player bats ${n === 1 ? 'one over' : n + ' overs'}. Out ends your turn, not the match.` }, inn: { name: 'Real innings', overs: [3, 5, 10], say: (n) => `${n} overs for each team. When you are out, the next player comes in.` } };
const SAY = { village: 'on the village ground', city: 'at the city car park', flats: 'at the flats', school: 'on the school ground', street: 'on the main road', khettarama: 'at Khettarama' }, on = (g) => SAY[g] ?? `in ${place(g)}`;
const place = (g) => GROUNDS.find((q) => q[0] === g)?.[1] ?? 'Village';
const WHY = { full: 'This match already has all its players.', off: 'The host cancelled this match.', moved: 'This match is open on another phone.', lost: 'The connection was lost. Check your internet and try again.', update: 'This match needs the newest version of the app. Please update, then join again.', removed: 'The host took you out of this match.', error: 'Something went wrong. Please try again.' };
const EDIT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z" fill="#ffc61e" stroke="#1b1a2b" stroke-width="2.4" stroke-linejoin="round"/></svg>';
export const teamName = (T, k) => T?.names?.[k] || COL[k];
const PEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="#1b1a2b" stroke-width="3.4" stroke-linecap="round"/></svg>';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

export function team({ photo, play, unlock, sys, store, ground, rules, home, begin, message, visit }) {
  document.head.insertAdjacentHTML('beforeend', `<style>
#crew{background:#101b2ac9;justify-content:center;z-index:5}#crew .sheet{padding:16px 16px 6px;max-height:100%;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y}#crew p{margin:2px 6px 8px}#crew p.bad{color:#b3230f;font-weight:800}#crew label{display:block;text-align:left;font-weight:800;margin:9px 4px 4px}#crew input,#crew select{width:100%;height:50px;border:3.5px solid var(--ink);border-radius:15px;background:#fff;color:var(--ink);font:800 20px/1 Baloo;padding:0 14px;user-select:text;-webkit-user-select:text;touch-action:auto}#crew .go{font-size:28px;padding:11px 20px 8px;width:100%;margin-top:14px}
.tm h4{display:flex;align-items:center;gap:6px}.tm h4 b{flex:1;min-width:0;font-weight:400;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tm h4 .long{font-size:.76em}.tm h4 button{flex:none;width:32px;height:32px;margin:-3px -5px 1px 0;border:2.5px solid var(--ink);border-radius:10px;background:var(--cream);display:grid;place-items:center;padding:0}.tm h4 svg{width:18px;height:18px}#crew .tm h4 input{height:34px;min-width:0;padding:0 8px;font:400 22px/1 Bangers,Kiyana,sans-serif;border-width:2.5px;border-radius:9px;margin:-3px 0 1px}.tm .rows{flex:1;display:flex;flex-direction:column}#cImg{display:block;width:min(100%,58vh);aspect-ratio:1;margin:4px auto 0;border:3px solid var(--ink);border-radius:14px;background:#101b2a}#cPs{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:10px}#crew #cSav{background:#fff}#crew #cPic{background:var(--y)}#crew #cFull{background:var(--t)}#crew[data-s=card] #cPic~#cAgain{background:#fff}
#crew [data-in]{display:none}#crew[data-s=new] [data-in~=new],#crew[data-s=join] [data-in~=join],#crew[data-s=lobby] [data-in~=lobby],#crew[data-s=card] [data-in~=card],#crew[data-s=pic] [data-in~=pic]{display:block}#crew [hidden]{display:none!important}
.sg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px}.sg button{height:46px;border:3px solid var(--ink);border-radius:13px;background:#fff;color:var(--ink);font:800 17px/1 Baloo}.sg [aria-pressed=true]{background:var(--t)}.sg button:disabled{opacity:.35;cursor:default}#crew small{display:block;font:600 15px/1.25 Baloo;margin:6px 4px 0;text-align:left}
#cCode{display:flex;align-items:center;gap:8px;background:#fff;border:3px solid var(--ink);border-radius:15px;padding:5px 6px 5px 14px;margin:0 0 10px}#cCode b{flex:1;font:400 31px/1.15 Bangers;letter-spacing:3px;text-align:left;user-select:text;-webkit-user-select:text}#cCode a,#cCode button{white-space:nowrap;height:42px;border:3px solid var(--ink);border-radius:12px;font:800 16px/38px Baloo;padding:0 10px;color:var(--ink);text-decoration:none}#cWa{background:#5fe08c}#cSh{background:var(--y)}
.tms{display:grid;grid-template-columns:1fr 1fr;gap:10px}.tm{border:3px solid var(--ink);border-radius:15px;background:#fff;overflow:hidden;text-align:left;padding:0;min-height:176px;display:flex;flex-direction:column;color:var(--ink)}.tm h4{margin:0;padding:6px 12px 2px;font:400 25px/1.1 Bangers;border-bottom:3px solid var(--ink)}.tm:first-child h4{background:#23d3c8}.tm:last-child h4{background:#ee4630;color:#fff}
.pl{display:flex;align-items:center;gap:6px;min-height:42px;padding:1px 6px 0 12px;font:800 17px/1.1 Baloo;border-bottom:1.5px solid #1b1a2b22}.pl img{width:24px;height:24px;object-fit:contain;margin:-3px -1px 0 -6px}.pl:has(button){gap:3px;font-size:15.5px;padding-right:3px}.pl:has(button) button{width:27px}.pl span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pl.me{background:#fff3c4}.pl.off{opacity:.5}.pl button{width:34px;height:34px;flex:none;border:2.5px solid var(--ink);border-radius:10px;background:var(--cream);display:grid;place-items:center;font:800 17px/1 Baloo;padding:0;color:var(--ink)}.pl svg{width:15px;height:15px}.pl em{font:800 12px/1 Baloo;background:var(--y);border-radius:7px;padding:4px 6px 2px}.tm .get{margin:auto 8px 8px;height:42px;border:3px dashed var(--ink);border-radius:12px;background:none;font:800 16px/1 Baloo;color:var(--ink)}
#cFmt{margin:10px 0 0}#cRow{display:grid;grid-template-columns:1fr 1.7fr;gap:10px;align-items:end}#crew #cRow .go{font-size:25px;padding:11px 6px 8px}#crew #cMix{background:#fff}
#cPub{display:flex;align-items:center;gap:10px;width:100%;margin-top:10px;background:#fff;border:3px solid var(--ink);border-radius:15px;padding:7px 10px 6px 14px;font:800 16px/1.2 Baloo;color:var(--ink);text-align:left}#cPub span{flex:1}#cPub i{position:relative;width:52px;height:30px;flex:none;border:3px solid var(--ink);border-radius:17px;background:#cfc6b4}#cPub i::after{content:'';position:absolute;left:2px;top:2px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 0 0 2.5px var(--ink)}#cPub[aria-pressed=true] i{background:var(--t)}#cPub[aria-pressed=true] i::after{left:24px}
#cOpen button{display:flex;align-items:center;gap:8px;width:100%;margin-top:7px;background:#fff;border:3px solid var(--ink);border-radius:14px;padding:7px 8px 6px 12px;font:800 16px/1.2 Baloo;color:var(--ink);text-align:left}#cOpen span{flex:1}#cOpen small{margin:1px 0 0;font-size:14px}#cOpen em{font:400 19px/1 Bangers;background:var(--t);border:2.5px solid var(--ink);border-radius:10px;padding:8px 12px 5px}.pub #sayF{display:none!important}
#cRes{width:100%;border-collapse:collapse;font:800 16px/1.2 Baloo;background:#fff;border:3px solid var(--ink)}#cRes th{font:400 21px/1 Bangers;text-align:left;padding:7px 9px 4px;border-top:3px solid var(--ink)}#cRes tr:first-child th{border-top:0}#cRes td{padding:5px 9px 3px;border-top:1.5px solid #1b1a2b22;text-align:left}#cRes td+td,#cRes th+th{text-align:right;white-space:nowrap}#cRes .t0 th{background:#23d3c8}#cRes .t1 th{background:#ee4630;color:#fff}
#cBar{display:none;width:max-content;max-width:calc(100vw - 170px);background:var(--cream);border:2.5px solid var(--ink);border-radius:13px;padding:3px 11px 1px;margin-top:7px;font:800 14px/1.35 Baloo;text-align:left}.team #cBar{display:block}#cBar small{font:600 13px/1.25 Baloo;display:block}#duoT{margin:2px 0 10px}
@media(max-height:480px){#crew .sheet{width:min(660px,96vw);padding-top:9px}.tm{min-height:128px}.pl{min-height:36px}#crew .go{margin-top:8px;font-size:24px;padding:8px 20px 5px}#crew input,#crew select,.sg button{height:42px}#crew label{margin-top:5px}#cNew{display:grid!important;grid-template-columns:1fr 1fr;gap:0 14px}#crew:not([data-s=new]) #cNew{display:none!important}}
#crew .ag{margin-top:13px}</style>`);
  $('duo').insertAdjacentHTML('afterend', `<div id="crew" class="panel" data-s="new" role="dialog" aria-labelledby="cT"><div class="sheet"><h3 id="cT">3 a side</h3><p id="cSay" role="status"></p>
<div data-in="new join"><label for="cName">Your name</label><input id="cName" maxlength="12" autocomplete="nickname" enterkeyhint="go"></div>
<div data-in="new" id="cNew"><div><label id="cNl">Players</label><div class="sg" role="group" aria-labelledby="cNl" id="cN"></div></div><div hidden><label for="cPl">Ground</label><select id="cPl"></select></div><div><label id="cFl">How you play</label><div class="sg" role="group" aria-labelledby="cFl" id="cF"></div></div><div><label id="cOl">Overs</label><div class="sg" role="group" aria-labelledby="cOl" id="cO"></div></div><div id="cRb"><label id="cRl">Rules</label><div class="sg" role="group" aria-labelledby="cRl" id="cR"><button value="village">Village</button><button value="international">International</button></div></div></div>
<div data-in="new"><small id="cHow"></small><button id="cGo" class="go">Make the match</button><div id="cOpen" hidden><label>Open matches</label></div></div>
<div data-in="join"><button id="cIn" class="go">Join the match</button></div>
<div data-in="lobby"><div id="cCode"><b></b><a id="cWa" target="_blank" rel="noopener">WhatsApp</a><button id="cSh">Copy link</button></div><div class="tms"><div class="tm" data-k="0"></div><div class="tm" data-k="1"></div></div><div id="cSz"><label id="cSl">Players</label><div class="sg" role="group" aria-labelledby="cSl"></div></div><small id="cFmt"></small><button id="cPub" aria-pressed="false"><span></span><i></i></button><div id="cRow"><button id="cMix" class="go">Shuffle</button><button id="cStart" class="go">Start</button></div></div>
<div data-in="card"><table id="cRes"></table><button id="cFull" class="go">Full score card</button><button id="cPic" class="go">Share the score card</button><button id="cAgain" class="go">Play again</button></div>
<div data-in="pic"><img id="cImg" alt="Score card of this match"><div id="cPs"><button id="cSnd" class="go">Share</button><button id="cSav" class="go">Save picture</button></div></div>
<div data-in="new join"><p class="ag">By playing you agree to the <a href="https://grittech.io/village-life/rules/" target="_blank" rel="noopener">player rules</a>.</p></div><button id="cX" class="txt">Back</button></div></div>`);
  const bar = el('div'); bar.id = 'cBar'; document.querySelector('#top>div').append(bar);
  const box = $('crew'), say = (t, bad) => { $('cSay').textContent = t; $('cSay').classList.toggle('bad', !!bad); }, show = (s, title, text = '') => { box.dataset.s = s; $('cT').textContent = title; say(text); box.classList.add('show'); }, hide = () => box.classList.remove('show');
  let line = null, code = '', T = null, busy = false, playing = false;
  const pick = { ground, format: 'all', overs: 1, size: 6, rules: rules(), ...store.get('crew', {}) }; if (!GROUNDS.some((g) => g[0] === pick.ground)) pick.ground = 'village'; pick.ground = GROUNDS.some((g) => g[0] === ground) ? ground : 'village';
  const link = () => `${site}/team?room=${code}${WORLD ? '&world' : ''}`, big = (g) => STADIUMS.includes(g), boss = () => T && (T.host === line?.p || !T.who.find((w) => w.p === T.host)?.on);
  const tidy = () => { if (location.search) history.replaceState(null, '', location.pathname); };

  // the numbers of players to pick from: 2 to 6, but never fewer than are in already
  const sizes = (now, least, set) => [2, 3, 4, 5, 6].map((q) => { const b = el('button', '', q); b.setAttribute('aria-pressed', q === now); b.disabled = q < least; b.onclick = () => { play('tap'); set(q); }; return b; });

  // ---------- making a match
  function draw() {
    const f = FORMATS[pick.format], n = f.overs.includes(pick.overs) ? pick.overs : f.overs[0]; pick.overs = n;
    for (const b of $('cF').children) b.setAttribute('aria-pressed', b.value === pick.format); for (const b of $('cR').children) b.setAttribute('aria-pressed', b.value === pick.rules);
    $('cO').replaceChildren(...f.overs.map((q) => { const b = el('button', '', pick.format === 'all' ? `${q} each` : `${q} overs`); b.setAttribute('aria-pressed', q === n); b.onclick = () => { play('tap'); pick.overs = q; draw(); }; return b; }));
    $('cN').replaceChildren(...sizes(pick.size, 2, (q) => { pick.size = q; draw(); }));
    $('cRb').hidden = big(pick.ground); $('cPl').value = pick.ground; $('cHow').textContent = f.say(n);
  }
  $('cPl').replaceChildren(...GROUNDS.map(([v, t]) => { const o = el('option', '', t); o.value = v; return o; })); $('cPl').onchange = () => { pick.ground = $('cPl').value; draw(); };
  $('cF').replaceChildren(...Object.entries(FORMATS).map(([k, f]) => { const b = el('button', '', f.name); b.value = k; b.onclick = () => { play('tap'); pick.format = k; draw(); }; return b; }));
  for (const b of $('cR').children) b.onclick = () => { play('tap'); pick.rules = b.value; draw(); };
  const name = () => { const n = $('cName').value.replace(/[<>]/g, '').trim().slice(0, 12); if (!n) { say('Type your name first.', true); $('cName').focus(); return ''; } keep('name', n); return n; };
  const first = () => { unlock(); show('new', '3 a side', 'Make the match, then send one link to everybody.'); $('cName').value = keep('name') || ''; draw(); open(); };
  // strangers' matches: one tap and you are in
  async function open() {
    let l = []; try { l = await openRooms(WORLD); } catch { /* no connection */ } if (box.dataset.s !== 'new') return; $('cOpen').hidden = !l.length;
    $('cOpen').replaceChildren($('cOpen').firstChild, ...l.map((m) => { const b = el('button'), s = el('span', '', `${m.name}'s match`); s.append(el('small', '', `${place(m.ground)}, ${m.players} of ${m.size ?? 6} in, ${m.left} min left`)); b.append(s, el('em', '', 'Join')); b.onclick = async () => { unlock(); play('tap'); if (busy || !name()) return; busy = true; say('Joining...'); let r = null; try { r = await findRoom(m.code); } catch { /* no connection */ } busy = false; if (!r || r.full || r.phase !== 'lobby') { say('That match has just started. Try another one.', true); return open(); } code = m.code; asked = r; go(); }; return b; }));
  }
  $('cGo').onclick = async () => {
    unlock(); play('tap'); if (busy || !name()) return; busy = true; say('Making your match...'); store.set('crew', { format: pick.format, overs: pick.overs, rules: pick.rules, size: pick.size });
    try { code = await makeTeam({ ...pick, world: WORLD }); mine(code, true); if (pick.ground !== ground) return visit(pick.ground, `?room=${code}`); enter(); } catch (e) { say(e.message === 'busy' ? 'Team matches are full today. Play a friend one to one, or try again tomorrow.' : 'No connection. Check your internet and try again.', true); } busy = false;
  };

  // ---------- joining
  let asked = null;
  function ask(c, r) {      // r: what the room says about itself
    if (WORLD && LANKA.some((g) => g[0] === r.ground)) { show('join', '3 a side', 'This ground is only in the Village Life app.'); $('cIn').hidden = true; return; }
    code = c; asked = r; if (mine(c)) return go(); $('cIn').hidden = r.full; $('cName').value = keep('name') || '';
    show('join', `${r.name || 'A friend'} invites you!`, r.full ? WHY.full : `3 a side ${on(r.ground)}: ${FORMATS[r.format].name.toLowerCase()}, ${r.overs} ${r.overs === 1 ? 'over' : 'overs'}${r.format === 'all' ? ' each' : ''}. ${r.players} of ${r.size ?? 6} players are in.`);
  }
  const go = () => { mine(code, true); if (asked && asked.ground !== ground) return visit(asked.ground, `?room=${code}`); enter(); };
  $('cIn').onclick = () => { unlock(); play('tap'); if (name()) go(); };
  $('cName').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('cName').blur(); } };

  function enter() {
    history.replaceState(null, '', `${location.pathname}?room=${code}`); T = null; playing = false; show('lobby', '3 a side', 'Joining...'); store.set('crewAt', { code, t: Date.now() });
    line = join(code, keep('name') || 'Friend', (m) => {
      if (m.t === 'you') { line.p = m.p; return; }
      if (m.t === 'no') return say(m.why === 'name' ? 'That team name can\'t be used. Try another one.' : m.why === 'wait' ? 'Not everyone is in yet.' : 'Each team needs at least one player.', true);
      if (m.t === 'over') { m.text = WHY[m.why] || WHY.error; line = null; T = null; tidy(); store.set('crewAt', null); hide(); if (playing) { playing = false; message(m); } else { first(); say(m.text, true); } return; }
      if (m.t === 'team') { const was = T; T = m; if (m.phase === 'lobby') { playing && message(m); lobby(was); return; } if (m.phase === 'play' && !playing) { playing = true; hide(); begin(m, line); return; } if (m.phase === 'end' && !playing) { card(m); return; } }
      if (playing) message(m); else if (m.t === 'down') say('Reconnecting...');
    }, 1);
  }

  // ---------- the lobby
  // the name of a team, with a pencil for its own players and the host. It stays in place while the rest is drawn again, so nobody loses what they type
  function head(col, k, may) {
    let h = col.querySelector('h4'); if (!h) { h = el('h4'); col.replaceChildren(h, el('div', 'rows')); } if (h.querySelector('input')) return;
    const b = el('button'); b.innerHTML = EDIT; b.setAttribute('aria-label', `Name the ${COL[k]} team`); b.hidden = !may; const t = teamName(T, k), n = el('b', t.length > 8 ? 'long' : '', t); h.replaceChildren(n, b);
    b.onclick = () => {
      play('tap'); const i = el('input'); i.maxLength = 12; i.value = T.names?.[k] || ''; i.placeholder = 'Team name'; i.setAttribute('aria-label', 'Team name'); i.enterKeyHint = 'done'; h.replaceChildren(i); i.focus(); let done = false;
      const end = (send) => { if (done) return; done = true; const v = i.value.replace(/\s+/g, ' ').trim(); i.remove(); if (send && v !== (T?.names?.[k] || '')) line?.send({ t: 'call', side: k, name: v }); if (T) head(col, k, may); };
      i.onblur = () => end(true); i.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); end(true); } else if (e.key === 'Escape') end(false); };
    };
  }
  function lobby(was) {
    const me = line.p, host = boss(), n = T.who.length, f = FORMATS[T.format], size = T.size ?? 6, left = size - n, away = T.who.some((w) => !w.on), sided = [0, 1].every((k) => T.who.some((w) => w.side === k)), ready = left < 1 && !away && sided; if (was && was.who.length < n) play('ping');
    show('lobby', '3 a side', left > 0 ? `${n} of ${size} players are in. ${n < 2 ? 'Send the link to your friends.' : `Waiting for ${left} more.`}` : away ? 'Waiting for a player to come back.' : !sided ? 'Each team needs at least one player.' : host ? 'Everyone is in. Start the match!' : 'Everyone is in. The host starts the match.');
    $('cCode').firstChild.textContent = code; $('cWa').href = `https://wa.me/?text=${encodeURIComponent(`${keep('name')} invites you to 3 a side in ${WORLD ? 'Village Cricket' : 'Village Life'}, ${on(T.ground)}! Tap to join: ${link()}`)}`; $('cSh').textContent = sys ? 'Share' : 'Copy link';
    for (const col of box.querySelectorAll('.tm')) {
      const k = +col.dataset.k, list = T.who.filter((w) => w.side === k), rows = list.map((w) => { const r = el('div', `pl${w.p === me ? ' me' : ''}${w.on ? '' : ' off'}`); const top = worn(w.wear).badge; if (top) { const i = el('img'); i.src = picture(top); i.alt = `${top.runs.toLocaleString('en-US')} runs`; r.append(i); } r.append(el('span', '', w.name)); if (w.p === T.host) r.append(el('em', '', 'HOST')); else if (!w.on) r.append(el('em', '', 'AWAY'));
        if (host && w.p !== me) { const s = el('button', '', k ? '←' : '→'), x = el('button'); s.setAttribute('aria-label', `Move ${w.name} to the other team`); s.onclick = () => { play('tap'); line.send({ t: 'side', p: w.p, side: 1 - k }); }; r.append(s); if (T.host === me) { x.innerHTML = PEN; x.setAttribute('aria-label', `Remove ${w.name}`); x.onclick = () => { play('tap'); line.send({ t: 'kick', p: w.p }); }; r.append(x); } } return r; });
      const get = el('button', 'get', 'Join this team'); get.hidden = T.who.find((w) => w.p === me)?.side === k; get.onclick = () => { play('tap'); line.send({ t: 'side', side: k }); }; head(col, k, host || T.who.find((w) => w.p === me)?.side === k); col.lastChild.replaceChildren(...rows, get);
    }
    const uneven = Math.abs(T.who.filter((w) => w.side).length * 2 - n) > 0 && n > 1;
    $('cFmt').textContent = `${T.ground === 'village' ? 'Village ground' : place(T.ground)}, ${T.rules} rules. ${f.say(T.overs)}${uneven ? ' The smaller team takes turns twice, so it stays fair.' : ''}`;
    const pub = T.open > Date.now(); $('cPub').hidden = T.host !== me || left < 1; $('cPub').setAttribute('aria-pressed', pub); $('cPub').firstChild.textContent = pub ? 'Anyone can join for the next 15 minutes' : 'Let anyone join'; document.body.classList.toggle('pub', !!T.pub);
    $('cRow').hidden = !host; $('cStart').disabled = !ready; $('cSz').hidden = !host; $('cSz').lastChild.replaceChildren(...sizes(size, Math.max(2, n), (q) => line.send({ t: 'set', size: q }))); $('cStart').style.opacity = $('cStart').disabled ? .45 : 1; $('cX').setAttribute('aria-label', T.host === me ? 'Cancel match' : 'Leave');
  }
  $('cPub').onclick = () => { play('tap'); line?.send({ t: 'open', on: !(T?.open > Date.now()) }); };
  $('cMix').onclick = () => { play('tap'); line?.send({ t: 'mix' }); }; $('cStart').onclick = () => { unlock(); play('tap'); line?.send({ t: 'start' }); };
  $('cWa').addEventListener('click', () => play('tap'));
  $('cSh').onclick = async () => { play('tap'); try { if (sys) await sys({ title: 'Village Cricket', text: `${keep('name')} invites you to 3 a side!`, url: link() }); else { await navigator.clipboard.writeText(link()); say('Link copied. Paste it to your friends.'); } } catch { /* closed */ } };

  // ---------- after the match
  function card(q) {
    const a = q.inn[0], b = q.inn[1], sum = (k) => q.inn.find((I) => I.side === k), d = b ? a.runs - b.runs : 0, me = q.who.find((w) => w.p === line?.p)?.side, w = d > 0 ? a.side : 1 - a.side;
    show('card', q.why === 'empty' || !b ? 'Match over' : !d ? "It's a tie!" : `${teamName(q, w)} win!`, q.why === 'empty' ? 'A whole team left, so the match ended early.' : b && d ? `${me === w ? 'Well played!' : 'Good fight!'} ${teamName(q, w)} won by ${Math.abs(d)} ${Math.abs(d) === 1 ? 'run' : 'runs'}.` : 'Both teams made the same score.');
    $('cRes').replaceChildren(...[a.side, 1 - a.side].flatMap((k) => { const I = sum(k), h = el('tr', 't' + k); h.append(el('th', '', teamName(q, k)), el('th', '', I ? `${I.runs} for ${I.wk}` : '-'), el('th', '', 'Bowling')); return [h, ...q.who.filter((p) => p.side === k).map((p) => { const c = q.card[p.p] ?? { r: 0, b: 0, w: 0, c: 0 }, r = el('tr'); r.append(el('td', '', p.name), el('td', '', c.b ? `${c.r} (${c.b})` : '-'), el('td', '', c.bb ? `${c.w} for ${c.c}` : '-')); return r; })]; }));
    end = q; $('cPic').hidden = q.why === 'empty' || !b || !!d && me !== w;
    const h = boss(); $('cAgain').hidden = !h; if (!h) say(`${$('cSay').textContent} The host can start another one.`); $('cX').setAttribute('aria-label', 'Leave');
  }
  // the winning team's picture for WhatsApp, Instagram and the rest
  let end = null, pic = null;
  $('cFull').onclick = () => { play('tap'); const q = end; if (q) openCard(() => teamSheet(q, [teamName(q, 0), teamName(q, 1)]), { tap: () => play('tap') }); };
  $('cPic').onclick = async () => {
    play('tap'); if (!end) return; const q = end, a = q.inn[0], b = q.inn[1], w = a.runs > b.runs ? a.side : 1 - a.side, d = Math.abs(a.runs - b.runs), app = WORLD ? 'Village Cricket' : 'Village Life', url = `${site}/cricket${WORLD ? '?world' : ''}`;
    const cv = await scorecard(q, { names: [teamName(q, 0), teamName(q, 1)], photo: photo?.(), ground: q.ground, place: q.ground === 'village' ? 'Village ground' : place(q.ground), address: site.replace(/^https?:\/\//, '') }), blob = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', .92)); if (!blob || box.dataset.s !== 'card') return;
    if (pic) URL.revokeObjectURL(pic.src); pic = { blob, src: URL.createObjectURL(blob), file: new File([blob], 'village-cricket-score.jpg', { type: 'image/jpeg' }), text: d ? `${teamName(q, w)} won by ${d} ${d === 1 ? 'run' : 'runs'} in ${app}! Can your team beat us? ${url}` : `What a match, a tie in ${app}! Can your team beat us? ${url}` };
    $('cImg').src = pic.src; $('cSnd').hidden = !(plugs?.Filesystem && plugs.Share || navigator.canShare?.({ files: [pic.file] })); $('cSav').hidden = !!plugs?.Filesystem; $('cX').setAttribute('aria-label', 'Back'); show('pic', 'Your score card');
  };
  const plugs = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins : null;
  $('cSnd').onclick = async () => {
    play('tap'); try {
      if (!plugs?.Filesystem) return void await navigator.share({ files: [pic.file], text: pic.text });
      const data = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(pic.blob); }), { uri } = await plugs.Filesystem.writeFile({ path: 'village-cricket-score.jpg', data, directory: 'CACHE' }); await plugs.Share.share({ text: pic.text, files: [uri] });
    } catch (e) { if (e.name !== 'AbortError' && !/cancel/i.test(e.message)) say('That did not work. Please try again.', true); }
  };
  $('cSav').onclick = () => { play('tap'); const a = el('a'); a.href = pic.src; a.download = 'village-cricket-score.jpg'; a.click(); say('Saved to your downloads.'); };
  $('cAgain').onclick = () => { play('tap'); line?.send({ t: 'lobby' }); };

  $('cX').onclick = () => { play('tap'); if (box.dataset.s === 'pic') return card(end); if (line && T?.phase === 'lobby' && T.host === line.p) line.send({ t: 'cancel' }); const on = !!line; hide(); if (!on) tidy(); home(); };
  // the strip under the score: who bats, who bowls, who is next
  function strip(q, v) {
    if (q.phase !== 'play') { bar.textContent = ''; return; } const n = (p) => p === v.p ? 'You' : q.who.find((w) => w.p === p)?.name ?? '-', I = q.inn[q.inn.length - 1], c = q.card[q.bat] ?? { r: 0 };
    bar.replaceChildren(el('span', '', `${n(q.bat)} ${c.r}, ${n(q.bowl)} ${q.bowl === v.p ? 'bowl' : 'bowls'}`), el('small', '', `${q.next ? `Next: ${n(q.next)}` : 'Last to bat'}${v.cond ? `. Wind ${Math.round(v.cond.wind.k)} km/h ${windTo(v.cond.wind)}` : ''}`));
  }
  const api = {
    on: online, first, ask, hide, card, bar: strip, draw,
    // someone who goes out in the middle of a match keeps their place: the link, or the next start of the game, brings them back in
    leave() { const l = line, on = playing && T?.phase === 'play'; line = null; T = null; playing = false; bar.textContent = ''; hide(); if (l) { l.leave(); if (!on) { mine(code, null); store.set('crewAt', null); } tidy(); } },
    // the app was closed in the middle of a match: offer the way back
    async back() { const s = store.get('crewAt', null); if (!s || Date.now() - s.t > 3 * 36e5 || !mine(s.code)) return; let r = null; try { r = await findRoom(s.code); } catch { return; } if (!r?.team || r.phase === 'end') { store.set('crewAt', null); return; } code = s.code; asked = r; show('join', 'Your team is waiting', `You were in a 3 a side match${r.name ? ` with ${r.name}` : ''}. Go back in?`); $('cName').value = keep('name') || ''; $('cIn').hidden = false; },
  };
  return api;
}
