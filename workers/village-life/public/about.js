// The About page of both games: who made it, how to advertise, and how to have a game or website built.
const $ = (i) => document.getElementById(i);

// "Buy me a coffee" is only in the Windows version: the phone stores want tips to go through them. It opens our Ziina page in the
// browser and gives nothing in the game, as Microsoft's rules ask (10.8.2). Never call it a donation.
const COFFEE = window.Capacitor?.getPlatform?.() === 'windows' ? 'https://pay.grittech.io/coffee?g=village-life' : '';
const link = (n, text, own) => `<a${own ? ' class="own"' : ''} href="${COFFEE}&a=${n}" target="_blank" rel="noopener">${text}</a>`;
const coffee = COFFEE && `<section class="cof" id="abC"><h3>Buy me a coffee</h3><p>This game is free, with no ads. Buy me a coffee so we can keep building amazing games like this.</p><div>${[3, 5, 10, 20].map((n) => link(n, '$' + n)).join('')}${link(25, 'I am generous, enter amount', true)}</div><small>A thank-you to the makers. It unlocks nothing. Opens in your browser, paid securely with Ziina.</small></section>`;

// name: of the game. button(): puts the button that opens it on the menu. Returns close(), true when it was open
export function about({ name, tap, brands }) {
  const mail = (subject) => `mailto:hello@grittech.io?subject=${encodeURIComponent(subject)}`, web = `https://grittech.io/?utm_source=${name.toLowerCase().replace(' ', '-')}`;
  document.head.insertAdjacentHTML('beforeend', `<style>#about{background:#101b2ae0;justify-content:center;z-index:7;padding:calc(12px + var(--st)) 12px calc(12px + var(--sb))}
#abt{width:min(430px,100%);max-height:100%;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;background:var(--cream);color:var(--ink);border:4px solid var(--ink);border-radius:24px;padding:20px 16px 6px;text-align:center;line-height:1.35;font-size:16.5px}
#abt h2,#abt h3{font-family:Bangers;font-weight:400;letter-spacing:.5px;line-height:1.05;margin:0;color:var(--ink);-webkit-text-stroke:0;transform:none;text-shadow:none}#abt h2{font-size:36px}#abt h3{font-size:27px}#abt p{margin:7px 4px 0;user-select:text;-webkit-user-select:text}
#abt section{border:3.5px solid var(--ink);border-radius:18px;padding:15px 12px 14px;margin-top:14px;background:var(--y)}#abt section+section{background:var(--t)}
#abt section a{display:inline-block;margin-top:12px;background:var(--ink);color:var(--cream);border-radius:13px;padding:12px 20px 9px;font:400 22px/1 Bangers;letter-spacing:.5px;text-decoration:none}
#abt section.cof{background:#ffb3da}#abt .cof div{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px}#abt .cof a{margin:0;padding:12px 4px 9px;background:#fff;color:var(--ink);border:3px solid var(--ink)}#abt .cof .own{grid-column:1/-1;background:var(--ink);color:var(--cream)}
#abt .at{display:grid;margin-top:14px}#abt .at a{color:var(--ink);font-weight:800;font-size:19px;padding:8px}#abt small{display:block;font-size:14px;margin-top:6px}#abt small a{color:inherit;padding:6px}#abt .txt{color:var(--ink)}#abt a:focus-visible{outline:4px solid var(--r);outline-offset:2px}
@media(max-height:480px) and (orientation:landscape){#abt{width:min(760px,96vw)}#abt .duo{display:grid;grid-template-columns:1fr 1fr;gap:12px}#abt section{margin-top:12px}#abt .at{grid-template-columns:1fr 1fr;margin-top:8px}}</style>`);
  $('menu').insertAdjacentHTML('afterend', `<div id="about" class="panel" role="dialog" aria-labelledby="abT"><div id="abt" tabindex="-1"><h2 id="abT">${name}</h2><p>For everyone who ever played until it was too dark to see the ball.</p><p><b>Designed and developed by GRIT Technologies, UAE.</b></p>
<div class="duo"><section><h3>Put your brand in the game</h3><p>${brands} Your brand becomes part of the fun, and players remember it.</p><a href="${mail('Advertise in ' + name)}">Advertise with us</a></section>
<section><h3>Want your own game, app or website?</h3><p>We design and build games, mobile apps and websites, from the first idea to launch day. Tell us yours.</p><a href="${mail('I want to build a game, app or website')}">Start your project</a></section></div>
${coffee}
<div class="at"><a href="${web}" target="_blank" rel="noopener">www.grittech.io</a><a href="${mail(name)}">hello@grittech.io</a></div>
<small>&copy; 2026 GRIT Technologies FZE LLC, UAE. All rights reserved. <a href="https://grittech.io/village-life/privacy/" target="_blank" rel="noopener">Privacy</a> <a href="https://grittech.io/village-life/rules/" target="_blank" rel="noopener">Player rules</a></small><button id="abX" class="txt">Close</button></div></div>`);
  const close = () => { if (!$('about').classList.contains('show')) return false; $('about').classList.remove('show'); $('abGo').focus({ preventScroll: true }); return true; };
  $('abGo').onclick = () => { tap(); $('about').classList.add('show'); $('abt').scrollTop = 0; $('abt').focus({ preventScroll: true }); }; if (coffee && $('abGo').classList.contains('txt')) { $('abGo').insertAdjacentHTML('afterend', '<button id="cofGo" class="' + $('abGo').className + '">Buy me a coffee</button>'); $('cofGo').onclick = () => { $('abGo').click(); $('abt').scrollTop = $('abC').offsetTop - 60; }; } $('abX').onclick = () => { tap(); close(); };
  $('about').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  return close;
}
