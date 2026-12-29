// The About page of both games: who made it, how to advertise, and how to have a game or website built.
const $ = (i) => document.getElementById(i);

// "Buy me a coffee". On the website and on Windows it opens our Ziina page in the browser. The iPhone and Android stores want a thank-you to the makers to go
// through them (Apple 3.1.1), so there it is a purchase of the store, with the store's own prices. It gives nothing in the game, and we never call it a donation.
const PHONE = ['ios', 'android'].includes(window.Capacitor?.getPlatform?.()), WEB = !window.Capacitor, SUMS = [3, 5, 10, 20];
const link = (n, text, own) => `<a${own ? ' class="own"' : ''} href="https://pay.grittech.io/coffee?g=village-life&a=${n}" target="_blank" rel="noopener">${text}</a>`;
const cup = (n, text, own) => `<button${own ? ' class="own"' : ''} data-n="${n}" hidden>${text}</button>`;
const coffee = `<section class="cof" id="abC"><h3>Buy me a coffee</h3><p>This game is free, with no ads. Buy me a coffee so we can keep building amazing games like this.</p><div>${SUMS.map((n) => (PHONE ? cup : link)(n, '$' + n)).join('')}${PHONE ? cup(50, 'I am generous', true) : link(25, 'I am generous, enter amount', true)}${PHONE ? '<button id="abR" class="own" hidden>Try again</button>' : ''}</div><small id="abS">A thank-you to the makers. It unlocks nothing. ${PHONE ? 'You can do it as often as you like.' : WEB ? 'Paid securely with Ziina, on a new page.' : 'Opens in your browser, paid securely with Ziina.'}</small></section>`;

// the store's side: the prices the store has in this country. The menu button is always there, so while the store has not answered we say so,
// ask again by ourselves, and let the player ask too
function cups() {
  const id = (n) => `${window.WORLD ? 'villagecricket' : 'villagelife'}_coffee_${n}`, all = [...$('abC').querySelectorAll('[data-n]')], again = $('abR'), say = (t) => { $('abS').textContent = t; }, thanks = $('abS').textContent; let busy = false, asking = false, ready = false;
  const ask = async () => {
    if (ready || asking) return; asking = true; again.hidden = true; say('Getting the prices from the store...');
    try {
      const { products } = await Promise.race([window.Capacitor.Plugins.NativePurchases.getProducts({ productIdentifiers: all.map((b) => id(b.dataset.n)), productType: 'inapp' }), new Promise((_, no) => setTimeout(no, 12000))]);
      for (const b of all) { const p = products.find((q) => q.identifier === id(b.dataset.n)); b.hidden = !p; if (p) { b.textContent = b.className === 'own' ? `I am generous, ${p.priceString}` : p.priceString; ready = true; } }
    } catch { /* no net, or no store on this phone */ } asking = false; again.hidden = ready; say(ready ? thanks : 'The store is not answering right now. Check your internet and try again.');
  };
  ask(); for (const s of [4, 15, 45]) setTimeout(ask, s * 1000); addEventListener('online', ask); document.addEventListener('visibilitychange', () => { if (!document.hidden) ask(); }); again.onclick = ask;
  for (const b of all) b.onclick = async () => {
    if (busy) return; busy = true; say('Opening the store...');
    try { const t = await window.Capacitor.Plugins.NativePurchases.purchaseProduct({ productIdentifier: id(b.dataset.n), productType: 'inapp', isConsumable: true }); say(t?.purchaseState && t.purchaseState !== '1' && window.Capacitor.getPlatform() === 'android' ? 'The store is still confirming it. Thank you!' : 'Thank you so much! You made our day.'); } catch { say('Nothing was paid. Thank you for playing!'); } busy = false;
  };
  return ask;
}

// name: of the game. button(): puts the button that opens it on the menu. Returns close(), true when it was open
export function about({ name, tap, brands }) {
  const mail = (subject) => `mailto:hello@grittech.io?subject=${encodeURIComponent(subject)}`, web = `https://grittech.io/?utm_source=${name.toLowerCase().replace(' ', '-')}`;
  document.head.insertAdjacentHTML('beforeend', `<style>#about{background:#101b2ae0;justify-content:center;z-index:7;padding:calc(12px + var(--st)) 12px calc(12px + var(--sb))}
#abt{width:min(430px,100%);max-height:100%;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;background:var(--cream);color:var(--ink);border:4px solid var(--ink);border-radius:24px;padding:20px 16px 6px;text-align:center;line-height:1.35;font-size:16.5px}
#abt h2,#abt h3{font-family:Bangers;font-weight:400;letter-spacing:.5px;line-height:1.05;margin:0;color:var(--ink);-webkit-text-stroke:0;transform:none;text-shadow:none}#abt h2{font-size:36px}#abt h3{font-size:27px}#abt p{margin:7px 4px 0;user-select:text;-webkit-user-select:text}
#abt section{border:3.5px solid var(--ink);border-radius:18px;padding:15px 12px 14px;margin-top:14px;background:var(--y)}#abt section+section{background:var(--t)}
#abt section a{display:inline-block;margin-top:12px;background:var(--ink);color:var(--cream);border-radius:13px;padding:12px 20px 9px;font:400 22px/1 Bangers;letter-spacing:.5px;text-decoration:none}
#abt section.cof{background:#ffb3da}#abt .cof div{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px}#abt .cof a,#abt .cof button{margin:0;padding:12px 2px 9px;background:#fff;color:var(--ink);border:3px solid var(--ink);border-radius:13px;font:400 20px/1 Bangers;letter-spacing:.5px}#abt [hidden]{display:none}#abt .cof .own{grid-column:1/-1;background:var(--ink);color:var(--cream)}
#menu .cup{pointer-events:auto;background:#ffd9b0;border:3px solid var(--ink);border-radius:14px;box-shadow:0 4px 0 var(--ink);font:800 16px/1 Baloo;color:var(--ink);height:44px;padding:0 20px}#abt .at{display:grid;margin-top:14px}#abt .at a{color:var(--ink);font-weight:800;font-size:19px;padding:8px}#abt small{display:block;font-size:14px;margin-top:6px}#abt small a{color:inherit;padding:6px}#abt .txt{color:var(--ink)}#abt a:focus-visible{outline:4px solid var(--r);outline-offset:2px}
@media(max-height:480px) and (orientation:landscape){#abt{width:min(760px,96vw)}#abt .duo{display:grid;grid-template-columns:1fr 1fr;gap:12px}#abt section{margin-top:12px}#abt .at{grid-template-columns:1fr 1fr;margin-top:8px}}</style>`);
  $('menu').insertAdjacentHTML('afterend', `<div id="about" class="panel" role="dialog" aria-labelledby="abT"><div id="abt" tabindex="-1"><h2 id="abT">${name}</h2><p>For everyone who ever played until it was too dark to see the ball.</p><p><b>Designed and developed by GRIT Technologies, UAE.</b></p>
<div class="duo"><section><h3>Put your brand in the game</h3><p>${brands} Your brand becomes part of the fun, and players remember it.</p><a href="${mail('Advertise in ' + name)}">Advertise with us</a></section>
<section><h3>Want your own game, app or website?</h3><p>We design and build games, mobile apps and websites, from the first idea to launch day. Tell us yours.</p><a href="${mail('I want to build a game, app or website')}">Start your project</a></section></div>
${coffee}
<div class="at"><a href="${web}" target="_blank" rel="noopener">www.grittech.io</a><a href="${mail(name)}">hello@grittech.io</a></div>
<small>&copy; 2026 GRIT Technologies FZE LLC, UAE. All rights reserved. <a href="https://grittech.io/village-life/privacy/" target="_blank" rel="noopener">Privacy</a> <a href="https://grittech.io/village-life/rules/" target="_blank" rel="noopener">Player rules</a></small><button id="abX" class="txt">Close</button></div></div>`);
  const close = () => { if (!$('about').classList.contains('show')) return false; $('about').classList.remove('show'); $('abGo').focus({ preventScroll: true }); return true; };
  $('abGo').onclick = () => { tap(); $('about').classList.add('show'); $('abt').scrollTop = 0; $('abt').focus({ preventScroll: true }); };
  // a way straight to it: under About in the village, and last on the match menu (menu.js makes the tile for it on a phone)
  const button = () => { const menu = $('abGo').classList.contains('txt'), at = menu ? $('abGo') : document.querySelector('#menu .bot .ex'); if (!at) return; at.insertAdjacentHTML('afterend', `<button id="cofGo" class="${menu ? $('abGo').className : 'cup'}">Buy me a coffee</button>`); $('cofGo').onclick = () => { ask?.(); $('abGo').click(); $('abt').scrollTop = $('abC').offsetTop - 60; }; dispatchEvent(new Event('resize')); };
  const ask = PHONE ? cups() : null; button();
  $('abX').onclick = () => { tap(); close(); };
  $('about').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  return close;
}
