// Phone apps only: the opening picture, links that open the app, the phone's back button and "One more over". There are no ads.
// Both apps, Village Life and Village Cricket (window.WORLD), use this one file; sync.sh adds it to the app's copy of the page. The website never loads it.
(() => {
  const C = window.Capacitor; if (!C?.isNativePlatform?.()) return;
  const $ = (i) => document.getElementById(i);
  if (C.getPlatform() === 'ios') document.body.classList.add('big');       // iPads, and Macs, which draw the iPad app at 77%: larger buttons (desk.css)
  // the opening picture stays until the game is drawn, so there is never an empty screen
  const ld = $('load'), hide = () => C.Plugins.SplashScreen?.hide({ fadeOutDuration: 250 }); let shown = false;
  const up = () => { if (shown || ld && !ld.classList.contains('gone')) return; shown = true; requestAnimationFrame(() => requestAnimationFrame(hide)); };
  if (ld) new MutationObserver(up).observe(ld, { attributes: true, attributeFilter: ['class'] }); up(); setTimeout(hide, 15000);

  // links that open the app. villagelife://score?c=NAME-CODE brings a score over from the website, villagelife://team?room=ABCDE is an
  // invitation to a team match. The match page shows what it is and asks before anything changes
  const bring = (u) => {
    const [, kind, c] = /^village(?:life|cricket):\/\/(score|team)\/?\?(?:c|room)=([^&#]+)/.exec(u || '') || []; if (!c || kind === 'team' && !/^[A-Za-z0-9]{5}$/.test(c)) return;
    const [was, at] = (sessionStorage.getItem('app-url') || '|0').split('|'); if (was === c && Date.now() - at < 15e3) return;
    sessionStorage.setItem('app-url', c + '|' + Date.now()); location.replace((window.WORLD ? './' : 'cricket.html') + (kind === 'team' ? '?room=' : '?score=') + c);
  };
  C.Plugins.App.addListener('appUrlOpen', (e) => bring(e.url)); if (!sessionStorage.getItem('app-url')) C.Plugins.App.getLaunchUrl().then((r) => bring(r?.url)).catch(() => { });

  // the village page: the phone's back button. The match page has its own
  if (!window.CRICKET) {
    const on = (i) => $(i)?.classList.contains('show');
    C.Plugins.App.addListener('backButton', () => { if (on('about')) $('abX').click(); else if (on('hp')) $('hpX').click(); else if (on('list')) $('back').click(); else if (on('choose')) $('unpick').click(); else if (on('menu')) C.Plugins.App.exitApp(); else $('menuB').click(); });
    return;
  }
  // after a lost match, once: six more balls. Throw and catch draws its own screens and has no such button
  if (/[?&]throw\b/.test(location.search) || document.body.dataset.ground === 'throw' || !$('again')) return;
  document.head.insertAdjacentHTML('beforeend', '<style>#moreB[hidden]{display:none}#moreB{background:var(--r);color:#fff;font-size:28px;padding:11px 26px 8px}</style>');
  $('again').insertAdjacentHTML('beforebegin', '<button id="moreB" class="go" hidden>One more over</button>');
  $('moreB').onclick = () => { window.cricket.tap(); $('moreB').hidden = true; window.cricket.more(); };
  addEventListener('matchend', (e) => { if ($('moreB')) $('moreB').hidden = !e.detail.more; });
})();
