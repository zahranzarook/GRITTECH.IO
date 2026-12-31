// Apps only: when the game is opened and its own store has a newer version for this device, a friendly card offers it. "Later" closes it until the next start.
// The store itself is asked (Google Play, App Store, Microsoft Store), so it never speaks of a version that is still in review. Without internet nothing shows.
(() => {
  const C = window.Capacitor, OK = 'lostball.fresh', NAME = window.WORLD ? 'Village Cricket' : 'Village Life', $ = (i) => document.getElementById(i);
  if (!C?.isNativePlatform?.() || new URLSearchParams(location.search).has('room')) return;
  const where = C.getPlatform(), shop = C.Plugins?.AppUpdate, appId = window.WORLD ? '6850894999' : '6850895328';
  const newer = async () => (where === 'windows' ? (await window.villageStore?.('new', 'villagelife_app'))?.status === 'new' : (await shop?.getAppUpdateInfo())?.updateAvailability === 2);
  const get = () => { if (where === 'windows') window.open('ms-windows-store://pdp/?ProductId=9MTPNVTN6JCH'); else Promise.resolve(shop.openAppStore(where === 'ios' ? { appId } : undefined)).catch(() => {}); };
  // only on the quiet home screen: not while loading, in a match or over another sheet
  const playing = () => document.body.classList.contains('playing'), free = () => $('load')?.classList.contains('gone') && !playing() && $('menu')?.classList.contains('show') && !document.querySelector('.panel.show:not(#menu)');
  const done = () => { try { return sessionStorage.getItem(OK); } catch { return 1; } }, mark = () => { try { sessionStorage.setItem(OK, 1); } catch { /* no storage */ } };
  let wait = 0, busy = false, left = 0;

  async function look() {
    if (busy || wait || $('newer') || done()) return;
    busy = true; let yes = false; try { yes = await newer(); if (!yes) mark(); } catch { /* no internet, or not from a store: ask again next time */ } busy = false;
    if (yes) wait = setInterval(() => { if (free()) { clearInterval(wait); wait = 0; mark(); show(); } }, 400);
  }
  look();
  // phones keep the game open for days: coming back after an hour counts as opening it
  document.addEventListener('visibilitychange', () => { if (document.hidden) left = Date.now(); else if (left && Date.now() - left > 36e5) { try { sessionStorage.removeItem(OK); } catch { /* no storage */ } look(); } });

  function show() {
    document.head.insertAdjacentHTML('beforeend', `<style>#newer{position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:14px;background:#101b2acc;pointer-events:auto;touch-action:none}
#newer>div{outline:0;width:min(400px,100%);max-height:100%;overflow-y:auto;touch-action:pan-y;background:var(--cream);color:var(--ink);border:4px solid var(--ink);border-radius:24px;box-shadow:0 7px 0 var(--ink);padding:22px 18px 10px;text-align:center;font:600 17px/1.35 Baloo,system-ui,sans-serif}
#newer img{display:block;width:96px;height:96px;margin:0 auto 12px;border:3.5px solid var(--ink);border-radius:22px}#newer h2{margin:0;font:400 33px/1.05 Bangers;letter-spacing:.5px;color:var(--ink);-webkit-text-stroke:0;transform:none;text-shadow:none}#newer p{margin:9px 2px 0}
#newer .get{display:block;width:100%;margin-top:16px;background:var(--y);color:var(--ink);border:4px solid var(--ink);border-radius:18px;box-shadow:0 5px 0 var(--ink);padding:14px 10px 10px;font:400 28px/1 Bangers;letter-spacing:.8px}#newer .get:active{transform:translateY(4px);box-shadow:0 1px 0 var(--ink)}
#newer .not{display:block;width:100%;min-height:46px;margin-top:10px;background:none;border:0;color:var(--ink);font:800 17px/1 Baloo,system-ui,sans-serif;text-decoration:underline}
#newer button:focus-visible{outline:4px solid var(--r);outline-offset:2px}@media(max-height:480px) and (orientation:landscape){#newer>div{width:min(620px,96vw);padding-top:16px}#newer img{float:left;margin:4px 16px 8px 4px}#newer .get{clear:both;margin-top:12px}#newer .not{margin-top:4px}}</style>`);
    document.body.insertAdjacentHTML('beforeend', `<div id="newer" role="dialog" aria-modal="true" aria-labelledby="nwT"><div tabindex="-1"><img src="art/icon-192.png" alt="" width="96" height="96"><h2 id="nwT">A new update is here!</h2><p>We made ${NAME} better, with more features and a smoother game. Update now and enjoy it.</p><p><b>Your runs, badges and jerseys stay safe.</b></p><button class="get">Update now</button><button class="not">Later</button></div></div>`);
    const box = $('newer'), close = () => { clearInterval(w); box.remove(); }, w = setInterval(() => { if (playing()) close(); }, 300);
    box.querySelector('.not').onclick = close; box.querySelector('.get').onclick = () => { get(); setTimeout(close, 300); };
    box.firstElementChild.focus({ preventScroll: true });
  }
})();
