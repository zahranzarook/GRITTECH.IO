// "We are on the Play Store now": a card for people who play in a browser on an Android phone, over the main menu only.
// Never inside the apps, never when they come to a friend's match, and at most once a day (a week after they tapped the store button).
const LINK = 'https://play.google.com/store/apps/details?id=io.grittech.villagelife&referrer=' + encodeURIComponent('utm_source=website&utm_medium=popup'), KEY = 'lostball.getapp', DAY = 864e5;
const get = () => { try { return +localStorage.getItem(KEY) || 0; } catch { return 0; } }, wait = (days) => { try { localStorage.setItem(KEY, Date.now() + days * DAY); } catch { /* private mode */ } };
const $ = (i) => document.getElementById(i), menu = () => $('load')?.classList.contains('gone') && $('menu')?.classList.contains('show') && !document.body.classList.contains('playing') && !document.querySelector('.panel.show:not(#menu)');

if (!window.Capacitor && /Android/i.test(navigator.userAgent) && window.top === window && !/[?&](room|duo|kit|score)\b/.test(location.search) && Date.now() > get()) {
  const t = setInterval(() => { if (menu()) { clearInterval(t); show(); } }, 700);
}

function show() {
  document.head.insertAdjacentHTML('beforeend', `<style>#getapp{position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:14px;background:#101b2acc;pointer-events:auto;touch-action:none}
#getapp>div{position:relative;outline:0;width:min(400px,100%);max-height:100%;overflow-y:auto;touch-action:pan-y;background:var(--cream);color:var(--ink);border:4px solid var(--ink);border-radius:24px;box-shadow:0 7px 0 var(--ink);padding:22px 18px 10px;text-align:center;font:600 17px/1.35 Baloo,system-ui,sans-serif}
#getapp img{display:block;width:96px;height:96px;margin:0 auto 12px;border:3.5px solid var(--ink);border-radius:22px}#getapp h2{margin:0 26px;font:400 33px/1.05 Bangers;letter-spacing:.5px;color:var(--ink);-webkit-text-stroke:0;transform:none;text-shadow:none}#getapp p{margin:9px 2px 0}
#getapp .get{display:block;margin-top:16px;background:var(--y);color:var(--ink);border:4px solid var(--ink);border-radius:18px;box-shadow:0 5px 0 var(--ink);padding:14px 10px 10px;font:400 28px/1 Bangers;letter-spacing:.8px;text-decoration:none}#getapp .get:active{transform:translateY(4px);box-shadow:0 1px 0 var(--ink)}
#getapp .not{display:block;width:100%;min-height:46px;margin-top:10px;background:none;border:0;color:var(--ink);font:800 17px/1 Baloo;text-decoration:underline}#getapp .x{position:absolute;right:10px;top:10px;width:46px;height:46px;padding:0;background:#fff;border:3px solid var(--ink);border-radius:14px;display:grid;place-items:center}
#getapp a:focus-visible,#getapp button:focus-visible{outline:4px solid var(--r);outline-offset:2px}@media(max-height:480px) and (orientation:landscape){#getapp>div{width:min(620px,96vw);padding-top:16px}#getapp img{float:left;margin:4px 16px 8px 4px}#getapp .get{clear:both;margin-top:12px}#getapp .not{margin-top:4px}}</style>`);
  document.body.insertAdjacentHTML('beforeend', `<div id="getapp" role="dialog" aria-modal="true" aria-labelledby="gaT"><div tabindex="-1"><button class="x" aria-label="Close"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#1b1a2b" stroke-width="3.6" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
<img src="art/icon-192.png" alt="" width="96" height="96"><h2 id="gaT">We are on the Play Store now!</h2><p>Get the Village Life app for a better playing experience. It opens from your home screen, and you can play solo without internet.</p><p><b>Free, with no ads.</b></p>
<a class="get" href="${LINK.replace(/&/g, '&amp;')}" target="_blank" rel="noopener">Get the app</a><button class="not">Keep playing here</button></div></div>`);
  const box = $('getapp'), close = (days) => { wait(days); box.remove(); };
  box.querySelector('.x').onclick = box.querySelector('.not').onclick = () => close(1); box.querySelector('.get').onclick = () => setTimeout(close, 300, 7);
  box.firstElementChild.focus({ preventScroll: true });
}
