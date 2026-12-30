// The download card: every time someone opens the web link, on Android (Google Play), on iPhone and iPad (App Store) and on Windows (Microsoft Store). Nobody else sees it.
// Never inside the apps, never when the game itself loads a page again, never in the middle of a match.
const from = encodeURIComponent('utm_source=website&utm_medium=popup'), OWN = 'lostball.own', ua = navigator.userAgent;
const IOS = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;       // an iPad calls itself a Mac. Only Village Cricket is on the App Store so far
const APP = IOS ? 'Village Cricket' : 'Village Life', ICON = IOS ? 'art/icon-cricket-192.png' : 'art/icon-192.png';
const STORE = IOS ? ['App Store', 'https://apps.apple.com/app/id6850894999'] : /Android/i.test(ua) ? ['Play Store', 'https://play.google.com/store/apps/details?id=io.grittech.villagelife&referrer=' + from] : /Windows NT/.test(ua) ? ['Microsoft Store', 'https://apps.microsoft.com/detail/9MTPNVTN6JCH?cid=website'] : null;
const $ = (i) => document.getElementById(i), q = new URLSearchParams(location.search), room = /^[A-Z0-9]{4,6}$/i.test(q.get('room') || '') ? q.get('room').toUpperCase() : '';
const playing = () => document.body.classList.contains('playing'), free = () => $('load')?.classList.contains('gone') && !playing() && (room || ($('menu')?.classList.contains('show') && !document.querySelector('.panel.show:not(#menu)')));
// A tap in the game that loads a page again (a new ground, back to the menu) is not a new visit; a refresh by the player is.
let own = false, tap = 0; try { own = performance.timeOrigin - (+sessionStorage.getItem(OWN) || 0) < 8000; sessionStorage.removeItem(OWN); } catch { /* private mode */ }
addEventListener('click', () => { tap = Date.now(); }, true); addEventListener('pagehide', () => { if (Date.now() - tap < 3000) try { sessionStorage.setItem(OWN, Date.now()); } catch { /* private mode */ } });

if (STORE && !window.Capacitor && !/Electron/i.test(ua) && window.top === window && !own && !q.has('kit') && !q.has('score')) {
  const t = setInterval(() => { if (free()) { clearInterval(t); show(); } }, 300);
}

function show() {
  document.head.insertAdjacentHTML('beforeend', `<style>#getapp{position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:14px;background:#101b2acc;pointer-events:auto;touch-action:none}
#getapp>div{position:relative;outline:0;width:min(400px,100%);max-height:100%;overflow-y:auto;touch-action:pan-y;background:var(--cream);color:var(--ink);border:4px solid var(--ink);border-radius:24px;box-shadow:0 7px 0 var(--ink);padding:22px 18px 10px;text-align:center;font:600 17px/1.35 Baloo,system-ui,sans-serif}
#getapp img{display:block;width:96px;height:96px;margin:0 auto 12px;border:3.5px solid var(--ink);border-radius:22px}#getapp h2{margin:0 26px;font:400 33px/1.05 Bangers;letter-spacing:.5px;color:var(--ink);-webkit-text-stroke:0;transform:none;text-shadow:none}#getapp p{margin:9px 2px 0}
#getapp .get{display:block;margin-top:16px;background:var(--y);color:var(--ink);border:4px solid var(--ink);border-radius:18px;box-shadow:0 5px 0 var(--ink);padding:14px 10px 10px;font:400 28px/1 Bangers;letter-spacing:.8px;text-decoration:none}#getapp .get:active{transform:translateY(4px);box-shadow:0 1px 0 var(--ink)}
#getapp .not{display:block;width:100%;min-height:46px;margin-top:10px;background:none;border:0;color:var(--ink);font:800 17px/1 Baloo;text-decoration:underline}#getapp .x{position:absolute;right:10px;top:10px;width:46px;height:46px;padding:0;background:#fff;border:3px solid var(--ink);border-radius:14px;display:grid;place-items:center}
#getapp a:focus-visible,#getapp button:focus-visible{outline:4px solid var(--r);outline-offset:2px}@media(max-height:480px) and (orientation:landscape){#getapp>div{width:min(620px,96vw);padding-top:16px}#getapp img{float:left;margin:4px 16px 8px 4px}#getapp .get{clear:both;margin-top:12px}#getapp .not{margin-top:4px}}</style>`);
  document.body.insertAdjacentHTML('beforeend', `<div id="getapp" role="dialog" aria-modal="true" aria-labelledby="gaT"><div tabindex="-1"><button class="x" aria-label="Close"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#1b1a2b" stroke-width="3.6" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
<img src="${ICON}" alt="" width="96" height="96"><h2 id="gaT">We are on the ${STORE[0]} now!</h2><p>Get the ${APP} app${window.CRICKET && !IOS ? ', with the whole cricket game inside,' : ''} for a better playing experience. ${STORE[0] !== 'Microsoft Store' ? 'It opens from your home screen, and' : 'It opens like any other program, and'} you can play solo without internet.</p><p><b>Free, with no ads.</b></p>${room ? `<p>Coming to a friend's match? In the app, open Friends and type <b>${room}</b>.</p>` : ''}
<a class="get" href="${STORE[1].replace(/&/g, '&amp;')}" target="_blank" rel="noopener">Get the app</a><button class="not">Keep playing here</button></div></div>`);
  const box = $('getapp'), close = () => { clearInterval(w); box.remove(); }, w = setInterval(() => { if (playing()) close(); }, 300);
  box.querySelector('.x').onclick = box.querySelector('.not').onclick = close; box.querySelector('.get').onclick = () => setTimeout(close, 300);
  box.firstElementChild.focus({ preventScroll: true });
}
