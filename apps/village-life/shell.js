// Phone app only: AdMob ads, the Pro purchase that removes them, and Google's consent form.
// Where ads may show: a small banner under the calm screens (menus, settings, pause, result, leaderboard), never during play;
// one full-screen ad when the player leaves the result of a finished match; and a video the player asks for. Pro removes them all.
// Both apps, Village Life and Village Cricket (window.WORLD), use this one file; sync.sh adds it to the app's copy of the page. The website never loads it.
(() => {
  const C = window.Capacitor; if (!C?.isNativePlatform?.()) return;
  // the opening picture stays until the game is drawn, so there is never an empty screen
  const ld = document.getElementById('load'), hide = () => C.Plugins.SplashScreen?.hide({ fadeOutDuration: 250 }); let shown = false;
  const up = () => { if (shown || ld && !ld.classList.contains('gone')) return; shown = true; requestAnimationFrame(() => requestAnimationFrame(hide)); };
  if (ld) new MutationObserver(up).observe(ld, { attributes: true, attributeFilter: ['class'] }); up(); setTimeout(hide, 15000);
  // the website's "Open the app with my score" button: villagelife://score?c=NAME-CODE. The match page shows the code and asks before it changes anything
  const bring = u => {
    const c = /^village(?:life|cricket):\/\/score\/?\?c=([^&#]+)/.exec(u || '')?.[1]; if (!c) return; const [was, at] = (sessionStorage.getItem('app-url') || '|0').split('|'); if (was === c && Date.now() - at < 15e3) return;
    sessionStorage.setItem('app-url', c + '|' + Date.now()); location.replace((window.WORLD ? './' : 'cricket.html') + '?score=' + c);
  };
  C.Plugins.App.addListener('appUrlOpen', e => bring(e.url)); if (!sessionStorage.getItem('app-url')) C.Plugins.App.getLaunchUrl().then(r => bring(r?.url)).catch(() => { });
  const ios = C.getPlatform() === 'ios', { AdMobPlus: Ads, NativePurchases: Shop } = C.Plugins, $ = i => document.getElementById(i);
  // our own AdMob units: one set for each app and phone. window.ADTEST=1 (test builds only) switches to Google's public test units
  const OURS = 'ca-app-pub-2187993901328616/', [full, reward, strip] = window.WORLD ? ios ? ['8926069993', '4986824982', '3388836119'] : ['8440365126', '4317800630', '1668560334'] : ios ? ['7881590796', '8656129768', '7559502068'] : ['5622630095', '8312885964', '6014999457'];
  const TEST = 'ca-app-pub-3940256099942544/', UNIT = window.ADTEST ? { full: TEST + '1033173712', reward: TEST + '5224354917', strip: TEST + (ios ? '2435281174' : '9214589741') } : { full: OURS + full, reward: OURS + reward, strip: OURS + strip };
  const get = k => localStorage.getItem('app-' + k), set = (k, v) => localStorage.setItem('app-' + k, v);
  let pro = get('pro') === '1', started, canAds = false, privacy = false;

  // consent first, then Apple's tracking question, then ads. It first runs after a finished match (or some minutes in the village), so nobody meets a form before playing
  async function begin(then) {
    if (started) return; started = true;
    try {
      await Ads.start(); await Ads.configRequest({ maxAdContentRating: 'PG' });
      let c = await Ads.requestConsentInfo({}); if (c.isConsentFormAvailable && c.status === 'REQUIRED') c = await Ads.showConsentForm();
      privacy = c.privacyOptionsRequirementStatus === 'REQUIRED'; canAds = c.canRequestAds; if ($('proV')) $('proV').hidden = !privacy;
      if (canAds && ios) { const s = await Ads.trackingAuthorizationStatus(); if (s.status === 0) await Ads.requestTrackingAuthorization(); }
    } catch { started = false; }
    if (canAds) loadStrip(); then?.();
  }

  // ---------- the banner. Upright phones only: sideways it would cover the game's buttons
  const CALM = ['menu', 'choose', 'list', 'about', 'end', 'paused', 'gs', 'pro', 'brd', 'kit'], BAN = { id: 3 }; let stripOk = false, stripUp = false, want = false, queue = Promise.resolve();
  Ads.addListener('banner.load', () => { stripOk = true; sessionStorage.setItem('app-strip', '1'); strip2(); });
  // the match menu is longer in the apps (Ground, Remove ads) and the banner takes its strip, so on a short phone its lower part shrinks to fit;
  // where that would make it too small, the three rule lines give way first
  function fit() {
    const m = $('menu'), b = m?.querySelector('.bot'), r = m?.querySelector('.rules'); if (!window.CRICKET || !b || !m.classList.contains('show')) return;
    b.style.zoom = ''; if (r) r.style.display = ''; if (innerWidth > innerHeight) return; const box = () => b.getBoundingClientRect(), end = m.getBoundingClientRect().bottom - parseFloat(getComputedStyle(m).borderBottomWidth) - 12;
    const k = () => (end - box().top) / box().height; if (k() >= 1) return; if (k() < .87 && r) r.style.display = 'none'; if (k() < 1) b.style.zoom = Math.max(.7, k() - .005);
  }
  async function loadStrip() {          // the phone keeps the banner when the game changes page, so it is made only once
    if (pro || stripOk) return; if (sessionStorage.getItem('app-strip')) { stripOk = true; return strip2(); }
    try { await Ads.adCreate({ ...BAN, cls: 'BannerAd', adUnitId: UNIT.strip, position: 'bottom' }); await Ads.adLoad({ ...BAN, adUnitId: UNIT.strip }); } catch { setTimeout(loadStrip, 60e3); }
  }
  function strip2() {
    fit();
    const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName), covered = $('load') && !$('load').classList.contains('gone');
    want = stripOk && !pro && canAds && !covered && !typing && innerWidth < innerHeight && CALM.some(i => $(i)?.classList.contains('show'));
    queue = queue.then(async () => { if (want === stripUp) return; const on = want; try { await Ads[on ? 'adShow' : 'adHide'](BAN); stripUp = on; if (ios) document.documentElement.classList.toggle('strip', on); fit(); } catch { if (on) { stripOk = false; sessionStorage.removeItem('app-strip'); setTimeout(loadStrip, 30e3); } } });
  }
  document.head.insertAdjacentHTML('beforeend', '<style>html.strip .panel{border-bottom:54px solid transparent;background-clip:border-box}</style>');
  Ads.adHide(BAN).catch(() => { }).finally(() => {          // a banner left from the page before
    const see = new MutationObserver(strip2); for (const i of [...CALM, 'load']) if ($(i)) see.observe($(i), { attributes: true, attributeFilter: ['class'] });
    for (const e of ['resize', 'focusin', 'focusout']) addEventListener(e, () => setTimeout(strip2, 60)); $('menu')?.addEventListener('click', () => setTimeout(fit, 0)); strip2();
  });
  if (get('met') === '1' && !pro) setTimeout(() => begin(() => window.CRICKET && fill()), 1500);
  let fill = () => { };

  // the village page: the phone's back button and the banner. The other ads and Pro live in the cricket match
  if (!window.CRICKET) {
    const at = i => document.getElementById(i), on = i => at(i)?.classList.contains('show');
    C.Plugins.App.addListener('backButton', () => { if (on('about')) at('abX').click(); else if (on('list')) at('back').click(); else if (on('choose')) at('unpick').click(); else if (on('menu')) C.Plugins.App.exitApp(); else at('menuB').click(); });
    if (get('met') !== '1') setTimeout(() => { set('met', '1'); const m = new MutationObserver(() => { if (on('list') || on('menu')) { m.disconnect(); begin(); } }); for (const i of ['list', 'menu']) m.observe(at(i), { attributes: true }); }, 240e3);
    return;
  }
  const PRO = window.WORLD ? 'villagecricket_pro' : 'villagelife_pro', GAP = 90e3;           // full-screen ads are at least 90 seconds apart
  let due = false, last = 0, price = '';

  // ---------- ads
  const ad = { full: { id: 1, cls: 'InterstitialAd', ev: 'interstitial' }, reward: { id: 2, cls: 'RewardedAd', ev: 'rewarded' } };
  async function load(k) { const a = ad[k]; if (pro && k === 'full' || !canAds || a.ready || a.busy) return; a.busy = true; try { if (!a.made) { await Ads.adCreate({ id: a.id, cls: a.cls, adUnitId: UNIT[k] }); a.made = true; } await Ads.adLoad({ id: a.id, adUnitId: UNIT[k] }); a.ready = true; } catch { } a.busy = false; offer(); }
  function show(k) {          // resolves true when the reward was earned; always resolves, so the game can never get stuck
    const a = ad[k]; if (!a.ready) return Promise.resolve(false); a.ready = false; last = Date.now(); window.cricket.hush(true);
    return new Promise(res => {
      let won = false, open = false; const hs = []; const done = () => { clearTimeout(t); hs.forEach(h => h.then?.(x => x.remove())); window.cricket.hush(false); res(won); setTimeout(() => load(k), 1500); };
      const t = setTimeout(() => { if (!open) done(); }, 6000); const on = (e, f) => hs.push(Ads.addListener(a.ev + '.' + e, f));
      on('show', () => { open = true; }); on('reward', () => { won = true; }); on('dismiss', () => setTimeout(done, 150)); on('showfail', done); Ads.adShow({ id: a.id }).catch(done);
    });
  }
  fill = () => { load('full'); load('reward'); };

  // ---------- Pro, bought once
  function setPro(v) { pro = v; set('pro', v ? '1' : '0'); document.body.classList.toggle('pro', v); $('proB').hidden = v; offer(); strip2(); }
  const owns = l => (l || []).some(t => t.productIdentifier === PRO && (ios || t.purchaseState === '1'));
  async function check() { try { const { purchases } = await Shop.getPurchases({ productType: 'inapp' }); setPro(owns(purchases)); return pro; } catch { return pro; } }
  async function prices() { try { const { products } = await Shop.getProducts({ productIdentifiers: [PRO], productType: 'inapp' }); price = products[0]?.priceString || ''; } catch { } $('proG').textContent = price ? 'Get Pro ' + price : 'Get Pro'; }
  const say = t => { $('proT').textContent = t; };
  async function buy() { say('Opening the store...'); try { const t = await Shop.purchaseProduct({ productIdentifier: PRO, productType: 'inapp' }); if (ios || t.purchaseState === '1') { setPro(true); close(); } else say('Payment is pending. Pro starts when the store confirms it.'); } catch { if (!await check()) say('Nothing was bought. You can try again any time.'); else close(); } }
  async function restore() { say('Checking the store...'); try { await Shop.restorePurchases(); } catch { } if (await check()) close(); else say('No Pro purchase was found on this store account.'); }
  const close = () => $('pro').classList.remove('show'), offer = () => { const b = $('moreB'); if (b) b.hidden = !(b.dataset.on === '1' && (pro || ad.reward.ready)); $('moreN').hidden = pro; };

  // ---------- its few buttons
  document.head.insertAdjacentHTML('beforeend', `<style>#proB{pointer-events:auto;background:var(--cream);border:3px solid var(--ink);border-radius:14px;box-shadow:0 4px 0 var(--ink);font-weight:800;font-size:16px;height:44px;padding:0 18px}#proB[hidden],#moreB[hidden],#proV[hidden],#moreN[hidden]{display:none}#moreB{background:var(--r);color:#fff;font-size:28px;padding:11px 26px 8px}#moreB small{display:block;font:800 14px/1.2 Baloo}#pro{background:#101b2ac9;justify-content:center;z-index:6}#proG{margin:2px auto 0;display:block;font-size:27px;padding:11px 26px 8px}#pro .row{display:flex;flex-wrap:wrap;justify-content:center}#pro .row .txt{padding:12px;font-size:16px}@media(max-height:700px) and (orientation:portrait){#proB{height:34px;font-size:14px}}@media(max-height:480px){#proB{height:46px;position:absolute;left:auto;right:calc(12px + var(--sr));top:calc(8px + var(--st));height:38px}}</style>`);
  document.querySelector('#menu .bot').insertAdjacentHTML('beforeend', '<button id="proB">Remove ads</button>');
  $('again').insertAdjacentHTML('beforebegin', '<button id="moreB" class="go" hidden>One more over<small id="moreN">Watch an ad for 6 more balls</small></button>');
  $('paused').insertAdjacentHTML('beforebegin', '<div id="pro" class="panel" role="dialog" aria-label="Pro"><div class="sheet"><h3>Play without ads</h3><p id="proT"></p><button id="proG" class="go">Get Pro</button><div class="row"><button id="proR" class="txt">Restore purchase</button><button id="proV" class="txt" hidden>Ad privacy choices</button><button id="proX" class="txt">Close</button></div></div></div>');
  const tap = f => () => { window.cricket.tap(); f(); };
  $('proB').onclick = tap(() => { say('Pay once, for life. You never see an ad again, and "One more over" is free every match.'); $('pro').classList.add('show'); prices(); });
  $('proG').onclick = tap(buy); $('proR').onclick = tap(restore); $('proX').onclick = tap(close); $('proV').onclick = tap(() => Ads.showPrivacyOptionsForm().catch(() => { }));
  $('moreB').onclick = tap(async () => { $('moreB').hidden = true; $('moreB').dataset.on = '0'; due = false; if (pro || await show('reward')) window.cricket.more(); });
  addEventListener('matchend', e => { const first = get('met') !== '1'; set('met', '1'); due = !first; $('moreB').dataset.on = e.detail.more ? '1' : '0'; offer(); if (!pro) begin(fill); });
  window.AppShell = { close: () => $('pro').classList.contains('show') && (close(), true), async beforeMatch() { if (ready()) { due = false; await show('full'); } } };
  // the first match of all has no full-screen ad after it
  function ready() { return due && !pro && Date.now() - last > GAP && ad.full.ready; }
  let through = false; document.addEventListener('click', async e => { const b = e.target.closest?.('#home'); if (!b || through || !ready()) return; e.stopPropagation(); e.preventDefault(); due = false; await show('full'); through = true; b.click(); through = false; }, true);
  setPro(pro); check(); Shop.addListener?.('transactionUpdated', check);
})();
