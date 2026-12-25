// Phone app only: AdMob ads, the Pro purchase that removes them, and Google's consent form.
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
  // the village page: only the phone's back button. Ads and Pro live in the cricket match
  if (!window.CRICKET) {
    const at = i => document.getElementById(i), on = i => at(i)?.classList.contains('show');
    C.Plugins.App.addListener('backButton', () => { if (on('about')) at('abX').click(); else if (on('list')) at('back').click(); else if (on('choose')) at('unpick').click(); else if (on('menu')) C.Plugins.App.exitApp(); else at('menuB').click(); });
    return;
  }
  const ios = C.getPlatform() === 'ios', { AdMobPlus: Ads, NativePurchases: Shop } = C.Plugins, $ = i => document.getElementById(i);
  // our own AdMob units: one set for each app and phone. window.ADTEST=1 (test builds only) switches to Google's public test units
  const OURS = 'ca-app-pub-2187993901328616/', [full, reward] = window.WORLD ? ios ? ['8926069993', '4986824982'] : ['8440365126', '4317800630'] : ios ? ['7881590796', '8656129768'] : ['5622630095', '8312885964'];
  const UNIT = window.ADTEST ? { full: 'ca-app-pub-3940256099942544/1033173712', reward: 'ca-app-pub-3940256099942544/5224354917' } : { full: OURS + full, reward: OURS + reward };
  const PRO = window.WORLD ? 'villagecricket_pro' : 'villagelife_pro', EVERY = 2, GAP = 90e3;           // a full-screen ad at most every 2nd match and 90 seconds apart
  const get = k => localStorage.getItem('app-' + k), set = (k, v) => localStorage.setItem('app-' + k, v);
  let pro = get('pro') === '1', started, canAds = false, privacy = false, ends = 0, last = Date.now(), price = '';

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
  // consent first, then Apple's tracking question, then ads. Runs after the first match, so nobody meets a form before playing
  async function begin() {
    if (started) return; started = true;
    try {
      await Ads.start(); await Ads.configRequest({ maxAdContentRating: 'PG' });
      let c = await Ads.requestConsentInfo({}); if (c.isConsentFormAvailable && c.status === 'REQUIRED') c = await Ads.showConsentForm();
      privacy = c.privacyOptionsRequirementStatus === 'REQUIRED'; canAds = c.canRequestAds; $('proV').hidden = !privacy;
      if (canAds && ios) { const s = await Ads.trackingAuthorizationStatus(); if (s.status === 0) await Ads.requestTrackingAuthorization(); }
    } catch { started = false; }
    load('full'); load('reward');
  }

  // ---------- Pro, bought once
  function setPro(v) { pro = v; set('pro', v ? '1' : '0'); document.body.classList.toggle('pro', v); $('proB').hidden = v; offer(); }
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
  $('moreB').onclick = tap(async () => { $('moreB').hidden = true; $('moreB').dataset.on = '0'; if (pro || await show('reward')) window.cricket.more(); });
  addEventListener('matchend', e => { ends++; $('moreB').dataset.on = e.detail.more ? '1' : '0'; offer(); if (!pro) begin(); });
  window.AppShell = { close: () => $('pro').classList.contains('show') && (close(), true), async beforeMatch() { if (!pro && ends >= EVERY && Date.now() - last > GAP && ad.full.ready) { ends = 0; await show('full'); } } };
  setPro(pro); check(); Shop.addListener?.('transactionUpdated', check);
})();
