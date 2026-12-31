// The radio of the open world: Sri Lankan FM stations, live. The sound comes straight from each station's own public stream to the player, nothing passes our server.
// Only https streams: a browser refuses the others on a secure page. Two addresses = the second is tried when the first does not answer.
// The phone and desktop apps show no radio until window.RADIO = true is set there: apps/village-life/sync.sh and desktop.js do that.
const LOTUS = 'https://radio.lotustechnologieslk.net:2020/stream/', MBC = 'https://mbc.thestreamtech.com:', VOA = 'https://srv0';
export const STATIONS = [
  ['Sinhala', [
    ['Hiru FM', LOTUS + 'hirufmgarden'], ['Shaa FM', LOTUS + 'shaafmgarden'], ['Neth FM', 'https://cp11.serverse.com/proxy/nethfm/stream'], ['Y FM', MBC + '7032/'],
    ['Siyatha FM', VOA + '1.onlineradio.voaplus.com/siyathafm'], ['Ran FM', 'https://a3.asurahosting.com/listen/ranfm/radio.mp3'], ['Lakhanda', 'https://cp12.serverse.com/proxy/itnfm?mp=/stream'], ['Kothmale FM', 'https://s11.myradiostream.com:25116/listen.mp3']]],
  ['English', [
    ['Sun FM', LOTUS + 'sunfmgarden'], ['Gold FM', LOTUS + 'goldfmgarden'], ['Kiss FM', VOA + '2.onlineradio.voaplus.com/kissfm', VOA + '1.onlineradio.voaplus.com/kissfm'],
    ['Lite 87.8', VOA + '2.onlineradio.voaplus.com/lite878'], ['Real Radio', VOA + '2.onlineradio.voaplus.com/realfm'], ['Legends 96.6', MBC + '8585/stream']]],
  ['Tamil', [
    ['Sooriyan FM', LOTUS + 'sooriyanfmgarden', 'https://radio.lotustechnologieslk.net:8006/'], ['Shakthi FM', MBC + '8086/stream'], ['Vasantham FM', 'https://cp12.serverse.com/proxy/vasanthamfm?mp=/stream']]],
  ['More', [['Radio Plus', 'https://altair.streamerr.co/stream/8036'], ['Radio Plus Hitz', 'https://altair.streamerr.co/stream/8054'], ['Star FM', 'https://stream.starfm.lk:12025/stream']]],
];
const WAIT = 12000;      // how long a station may take to answer
const able = () => window.RADIO || !(window.Capacitor || /Electron/i.test(navigator.userAgent));

const CSS = `#fmB{position:relative}#fmB.on{background:var(--y)}#fmB.busy svg{animation:fmb .7s infinite alternate}@keyframes fmb{to{opacity:.35}}
#fm{position:absolute;right:calc(12px + var(--sr));top:calc(188px + var(--st));width:min(300px,calc(100vw - 24px));max-height:calc(100% - 200px - var(--st) - var(--sb));display:none;flex-direction:column;background:var(--cream);border:3px solid var(--ink);border-radius:18px;overflow:hidden;pointer-events:auto;z-index:3}
#fm.show{display:flex}.cine #fm{visibility:hidden}#fmH{display:flex;align-items:center;gap:8px;background:var(--ink);color:var(--cream);padding:7px 7px 7px 14px}#fmH b{flex:1;font:400 23px/1 Bangers;letter-spacing:.5px;color:var(--y);padding-top:3px}
#fmH button{width:44px;height:44px;border-radius:12px;background:none;color:var(--cream);font:800 22px/1 Baloo}#fmN{margin:0;padding:7px 14px;font-weight:800;font-size:15px;line-height:1.25;background:#ffe7a6;border-bottom:2.5px solid var(--ink)}
#fmL{overflow:auto;touch-action:pan-y;padding:4px 8px 8px;min-height:0;overscroll-behavior:contain}#fmL h4{margin:8px 4px 4px;font-size:14px;line-height:1.2;font-weight:800}#fmL div{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#fmL button{min-height:44px;background:#fff;border:2.5px solid var(--ink);border-radius:12px;padding:3px 6px;font-weight:800;font-size:15px;line-height:1.1;touch-action:pan-y}#fmL .now{background:var(--y)}#fmL .dead{background:#e9e0cc}#fmL small{display:block;font-size:14px;font-weight:600}
#fmF{display:flex;align-items:center;gap:10px;padding:8px 10px;border-top:2.5px solid var(--ink)}#fmF label{flex:1;display:flex;align-items:center;gap:8px;font-weight:800;font-size:15px;min-width:0}#fmF input{flex:1;min-width:0;height:32px;accent-color:var(--r);touch-action:none}
#fmO{min-height:44px;padding:0 14px;border:2.5px solid var(--ink);border-radius:12px;background:var(--r);color:#fff;font-weight:800;font-size:15px}#fmO:disabled{background:#d5cbb6;color:var(--ink)}
@media(max-height:520px){#fm{top:calc(8px + var(--st));right:calc(184px + var(--sr));max-height:calc(100% - 16px - var(--st) - var(--sb));width:330px}}
@media (min-width:900px) and (min-height:540px) and (min-aspect-ratio:1/1){#fm{zoom:var(--g);top:calc(178px + var(--st))}}`;

// quiet(on): the bus switches its own cassette off while the radio plays
export function radio({ tap, toast, store, quiet }) {
  const none = { mute() { }, stop() { }, close() { }, get on() { return false; } }; if (!able()) return none;
  const $ = (i) => document.getElementById(i), a = new Audio(), all = STATIONS.flatMap(([, l]) => l), rows = new Map(), dead = new Set();
  a.preload = 'none'; let now = null, state = 'off', turn = 0, timer = 0, tries = 0, muted = false, low = false, vol = Math.min(1, Math.max(.1, +store.get('radioVol', .6) || .6));
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const b = document.createElement('button'); b.id = 'fmB'; b.setAttribute('aria-label', 'Radio'); b.setAttribute('aria-expanded', 'false'); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 8.500L17 3.500"/><rect x="3" y="8.500" width="18" height="12" rx="2.500"/><circle cx="8.700" cy="14.500" r="2.700"/><path d="M15 12.500h3M15 16.500h3"/></svg>'; document.querySelector('.ico').prepend(b);
  const p = document.createElement('section'); p.id = 'fm'; p.setAttribute('aria-label', 'Radio stations'); p.innerHTML = '<div id="fmH"><b>Radio</b><button id="fmX" aria-label="Close">✕</button></div><p id="fmN" role="status"></p><div id="fmL"></div><div id="fmF"><label>Volume<input id="fmV" type="range" min="10" max="100"></label><button id="fmO">Turn off</button></div>'; document.querySelector('.game').append(p);
  for (const [lang, l] of STATIONS) { const h = document.createElement('h4'), d = document.createElement('div'); h.textContent = lang; for (const s of l) { const r = document.createElement('button'); r.textContent = s[0]; r.onclick = () => { tap(); s === now && (state === 'on' || state === 'tuning') ? stop() : tune(s); }; rows.set(s, r); d.append(r); } $('fmL').append(h, d); }
  const level = () => { a.volume = vol * (low ? .3 : 1); a.muted = muted; };
  level(); a.volume = .37; if (Math.abs(a.volume - .37) > .01) $('fmF').querySelector('label').style.visibility = 'hidden'; level();      // an iPhone keeps the volume to its own buttons
  $('fmV').value = vol * 100;

  function paint() {
    b.className = state === 'on' ? 'on' : state === 'tuning' ? 'busy' : ''; $('fmO').disabled = state === 'off' || state === 'lost';
    $('fmN').textContent = state === 'on' ? `Playing ${now[0]}${muted ? ', but the sound is off' : ''}` : state === 'tuning' ? `Finding ${now[0]}...` : state === 'lost' ? `${now[0]} is not answering. Try another one.` : 'Pick a station. Live radio uses about 1 to 3\u00a0MB of data a minute.';
    for (const [s, r] of rows) { const on = s === now && state !== 'off' && state !== 'lost'; r.className = on ? 'now' : dead.has(s) ? 'dead' : ''; r.setAttribute('aria-pressed', on); r.replaceChildren(s[0]); if (dead.has(s) && !on) { const n = document.createElement('small'); n.textContent = 'No answer'; r.append(n); } }
    quiet(state === 'on');
  }
  const cut = () => { turn++; clearTimeout(timer); a.pause(); a.removeAttribute('src'); a.load(); };      // a paused stream would go on loading
  function stop() { cut(); state = 'off'; paint(); }
  function tune(s) { now = s; tries = 0; dead.delete(s); connect(); }
  function connect() {
    cut(); const me = turn, url = now[1 + tries % (now.length - 1)]; state = 'tuning'; paint(); level(); a.src = url; timer = setTimeout(() => fail(me), WAIT);
    a.play().catch((e) => { if (me !== turn) return; if (e.name === 'NotAllowedError') stop(); else fail(me); });
  }
  function fail(me = turn) { if (me !== turn || state === 'off' || state === 'lost') return; if (++tries < Math.max(2, now.length - 1)) return connect(); cut(); dead.add(now); state = 'lost'; paint(); if (!p.classList.contains('show')) toast(now[0], 'is not answering right now'); }
  a.onplaying = () => { if (state === 'off' || state === 'lost') return; clearTimeout(timer); const first = state !== 'on'; tries = 0; state = 'on'; paint(); if (first && !p.classList.contains('show')) toast(now[0], 'on the radio'); if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: now[0], artist: 'Village Life radio' }); };
  a.onerror = a.onended = () => { if (a.hasAttribute('src')) fail(); };
  a.onwaiting = () => { if (state !== 'on') return; clearTimeout(timer); const me = turn; timer = setTimeout(() => { if (me === turn && a.readyState < 3) connect(); }, WAIT); };      // the stream dried up: ring again

  const open = (on) => { p.classList.toggle('show', on); b.setAttribute('aria-expanded', on); if (on && now) rows.get(now).scrollIntoView({ block: 'nearest' }); };
  b.onclick = () => { tap(); open(!p.classList.contains('show')); }; $('fmX').onclick = () => { tap(); open(false); }; $('fmO').onclick = () => { tap(); stop(); };
  $('fmV').oninput = (e) => { vol = e.target.value / 100; level(); store.set('radioVol', vol); };
  addEventListener('pointerdown', (e) => { if (p.classList.contains('show') && !p.contains(e.target) && !b.contains(e.target)) open(false); }, true);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && p.classList.contains('show')) { e.stopImmediatePropagation(); open(false); b.focus(); } }, true);
  // another app or a locked phone: silence. Back in the game: the same station, live again
  let away = false; document.addEventListener('visibilitychange', () => { if (document.hidden) { away = state === 'on' || state === 'tuning'; if (away) stop(); } else if (away) { away = false; tries = 0; connect(); } });
  addEventListener('voice:duck', (e) => { low = !!e.detail; level(); });      // a friend is talking
  paint();
  return { mute(on) { muted = on; level(); paint(); }, stop, close: () => open(false), get on() { return state === 'on'; }, get state() { return state; }, get now() { return now?.[0]; }, el: a, tune: (n) => tune(all.find((s) => s[0] === n)) };
}
