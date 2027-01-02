// The same numbers as /players, counted a second time by Google Analytics, so that a sponsor can check them with Google.
// The website and the Windows app use Google's web tag; the iPhone, iPad, Mac and Android apps hand the same events to Google's own part
// inside the app (Firebase Analytics, which is off until start() below). The test copy counts only with ?ga in the address, for trying it out.
// In the EU, the EEA, the UK and Switzerland, nothing goes to Google before a yes. Everywhere it can be switched off under About.
const ID = window.GA_ID || 'G-4FZLLD2HC4';       // the website in the property "Village Life" in Google Analytics
const ASK = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH AX GF GP MF MQ RE YT GI GG JE IM'.split(' '));
const CODE = { street: 'ROAD', melbourne: 'MELB', capetown: 'CAPE', dharamshala: 'DHARAM', khettarama: 'KHETT', pallekele: 'PALLE', dambulla: 'DAMB' }, SIDE = { straight: 'S', back: 'S', left: 'L', right: 'R' };      // the board codes of the billboard list; the one behind the batter copies the straight one
const KEY = 'lostball.google', $ = (i) => document.getElementById(i), get = () => { try { return localStorage.getItem(KEY); } catch { return null; } }, set = (v) => { try { localStorage.setItem(KEY, v); } catch { /* private mode */ } };
const ground = () => document.body.dataset.ground || 'village', board = (place) => `${CODE[ground()] || ground().toUpperCase()}-${SIDE[place] || 'S'}`;
const TRY = location.hostname.endsWith('.workers.dev') && /[?&]ga\b/.test(location.search), CAP = window.Capacitor, WIN = CAP?.getPlatform?.() === 'windows', APP = !WIN && CAP?.isNativePlatform?.() && CAP.Plugins?.FirebaseAnalytics;       // APP: older apps do not have Google's part and count nothing there
const live = APP || WIN || !CAP && !/Electron/i.test(navigator.userAgent) && window.top === window && (window.GA_ID || TRY || location.hostname === 'villagelife.grittech.io');
// a match code or a player code in the address is nobody else's business: only the page itself and where an advert sent the player. Google would take the
// whole address by itself whenever the game changes it, so every event carries this one
const PAGE = (() => { const u = new URL(location.href), keep = new URLSearchParams([...u.searchParams].filter(([k]) => k.startsWith('utm_'))); return (WIN ? 'https://windows.villagelife.grittech.io' : u.origin) + u.pathname + (keep.size ? '?' + keep : ''); })(), FROM = document.referrer.split(/[?#]/)[0];
let state = 'wait', early = [];       // wait: the country is not known yet. ask: no answer yet. on, off

window.dataLayer = window.dataLayer || []; function gtag() { window.dataLayer.push(arguments); }
function start() {
  state = 'on'; if (APP) { quiet(APP.setEnabled({ enabled: true })); for (const e of early) send(...e); early = []; return; }
  window['ga-disable-' + ID] = false; if (start.done) return; start.done = true;
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });       // counting only, never for ads
  gtag('set', { page_location: PAGE, page_referrer: FROM });
  gtag('js', new Date()); gtag('config', ID, { page_location: PAGE, page_referrer: FROM, ...(TRY && { debug_mode: true }), ...(WIN ? { client_storage: 'none', client_id: winId() } : { cookie_domain: location.hostname }), allow_google_signals: false, allow_ad_personalization_signals: false });
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID; document.head.append(s);
  for (const e of early) send(...e); early = [];
}
// the Windows app keeps no cookies, so it has a random number of its own instead
function winId() { const k = 'lostball.gaid'; try { let v = localStorage.getItem(k); if (!v) localStorage.setItem(k, v = `${Math.floor(Math.random() * 2147483647)}.${Math.floor(Date.now() / 1000)}`); return v; } catch { return undefined; } }
const quiet = (p) => { p?.catch?.(() => { /* counting must never disturb the game */ }); }, send = (name, params) => { if (APP) quiet(APP.logEvent({ name, params })); else gtag('event', name, { ...params, page_location: PAGE, page_referrer: FROM }); };
function stop() { state = 'off'; early = []; if (APP) { quiet(APP.setEnabled({ enabled: false })); quiet(APP.resetAnalyticsData()); return; } try { localStorage.removeItem('lostball.gaid'); } catch { /* private mode */ }
  window['ga-disable-' + ID] = true; for (const c of document.cookie.split('; ')) { const n = c.split('=')[0]; if (/^_ga/.test(n)) for (const d of ['', '; domain=.grittech.io', '; domain=' + location.hostname]) document.cookie = `${n}=; max-age=0; path=/${d}`; } }
const tell = (name, more = {}) => { const p = { game: window.CRICKET ? 'Cricket' : 'Open world', ...more }; if (state === 'on') send(name, p); else if (state === 'wait' && early.length < 50) early.push([name, p]); };

if (live) {
  addEventListener('playerday', () => tell('player_today'));
  addEventListener('playminute', () => tell('minute_played'));
  addEventListener('matchstart', () => tell('match_started', { ground: ground() })); addEventListener('matchend', () => tell('match_finished', { ground: ground() }));
  addEventListener('ball', ({ detail: d }) => { if (!d.runs) return; tell('runs_hit', { runs: d.runs }); if (d.sixes) tell('six_hit', { ground: ground() }); });
  const seen = (d, close) => { const p = { board: board(d?.place), brand: d?.brand || 'none', ground: ground() }; tell('board_seen', p); if (close) tell('board_close_up', p); };       // board_seen is every view, the close-ups among them
  addEventListener('board', (e) => seen(e.detail, true)); addEventListener('boardview', (e) => seen(e.detail));
  addEventListener('roommade', ({ detail: d }) => tell(d.team ? 'group_match_created' : 'friend_match_created', { ground: d.ground || 'village' }));
  const met = new Set(); addEventListener('friendmatch', ({ detail: d }) => { const k = 'lostball.ga.' + d?.code; try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, 1); } catch { if (met.has(k)) return; met.add(k); } tell(d?.team ? 'group_match_played' : 'friend_match_played', { ground: ground() }); });       // once for each player in the match, also when the line drops
  addEventListener('houseday', ({ detail: d }) => tell('house_day_done', { day: d.n }));
  addEventListener('boardname', () => tell('leaderboard_name_added'));

  const said = get(); if (said === 'no') stop(); else if (said === 'yes') start(); else country().then((c) => { if (state !== 'wait') return; if (c && !ASK.has(c)) start(); else { state = 'ask'; early = []; ask(); } });
  const t = setInterval(() => {       // the About page is made by the game, a moment later
    const about = $('abX'); if (!about) return; clearInterval(t);
    const b = document.createElement('button'); b.className = 'txt'; b.id = 'gaSet'; $('abt').append(b); const name = () => { b.textContent = state === 'on' ? 'Google visitor counting: on' : 'Google visitor counting: off'; }; name();
    b.onclick = () => { if (state === 'on') { set('no'); stop(); } else { set('yes'); start(); } $('gaAsk')?.remove(); name(); }; $('abGo')?.addEventListener('click', name);
  }, 500);
}
// two letters, from the network that delivers the game. Not known: we ask, as in Europe
async function country() { if (window.GA_COUNTRY) return window.GA_COUNTRY; try { return (await (await fetch((CAP ? 'https://villagelife.grittech.io' : '') + '/cdn-cgi/trace', { signal: AbortSignal.timeout(6000) })).text()).match(/^loc=([A-Z]{2})$/m)?.[1]; } catch { return null; } }

// a small card on the menu, never during play and never on top of the download card. Both answers are equally easy
function ask() {
  const free = () => $('load')?.classList.contains('gone') && !document.body.classList.contains('playing') && !$('getapp') && $('menu')?.classList.contains('show') && !document.querySelector('.panel.show:not(#menu)');
  document.head.insertAdjacentHTML('beforeend', `<style>#gaAsk{position:fixed;z-index:19;left:50%;top:31%;transform:translateX(-50%);width:min(460px,calc(100% - 24px));background:var(--cream);color:var(--ink);border:3.5px solid var(--ink);border-radius:18px;box-shadow:0 5px 0 var(--ink);padding:12px 14px;font:600 16px/1.3 Baloo,system-ui,sans-serif;text-align:center;pointer-events:auto}#gaAsk[hidden]{display:none}#gaAsk p{margin:0}#gaAsk a{color:inherit}#gaAsk div{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}#gaAsk button{min-height:46px;background:#fff;color:var(--ink);border:3px solid var(--ink);border-radius:13px;font:800 17px/1 Baloo,system-ui,sans-serif}#gaAsk :focus-visible{outline:4px solid var(--r);outline-offset:2px}@media(min-aspect-ratio:1/1){#gaAsk{left:auto;right:calc(12px + env(safe-area-inset-right,0px));top:auto;bottom:calc(12px + env(safe-area-inset-bottom,0px));transform:none;width:min(430px,37vw);font-size:14px;line-height:1.2;padding:8px 12px 10px}#gaAsk div{margin-top:7px}#gaAsk button{min-height:44px}}</style>`);
  document.body.insertAdjacentHTML('beforeend', `<div id="gaAsk" role="region" aria-label="Visitor counting" hidden><p>May Google Analytics count your visit? ${CAP ? 'It keeps a random number on your device.' : 'It uses cookies.'} We use it only to see how many people play, never for ads. <a href="https://grittech.io/village-life/privacy/" target="_blank" rel="noopener">Privacy</a></p><div><button data-a="no">No, thanks</button><button data-a="yes">Yes, count me</button></div></div>`);
  const box = $('gaAsk'), t = setInterval(() => { if (!box.isConnected) return clearInterval(t); box.hidden = !free(); }, 300);
  for (const b of box.querySelectorAll('button')) b.onclick = () => { set(b.dataset.a); b.dataset.a === 'yes' ? start() : stop(); box.remove(); };
}
