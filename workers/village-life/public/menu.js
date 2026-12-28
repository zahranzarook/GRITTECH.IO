// The first page on a phone: every choice is a tile of the same size, two in a row. Each tile presses the button it stands for,
// which stays in the page for big screens (desk.css has its own layout), so there is only one place where things happen.
const $ = (i) => document.getElementById(i), svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" stroke="#1b1a2b" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="none">${d}</svg>`;
const ICON = {
  play: svg('<path d="M14.500 3.500l6 6L10 20q-3 2-5-.5T4.500 14z" fill="#f4c27a"/><path d="M17 6l3-3" stroke-width="3.400"/>'),
  playB: svg('<circle cx="12" cy="12" r="8.500" fill="#ee4630"/><path d="M9 4.500q4 7.500 0 15M12.500 3.800q4 8.200 0 16.400" stroke="#fff4dc" stroke-width="1.600" stroke-dasharray="2 2"/>'),
  duoGo: svg('<circle cx="8.500" cy="8" r="3.500" fill="#ffc61e"/><path d="M2.500 20q0-7 6-7t6 7z" fill="#ffc61e"/><circle cx="16.500" cy="9" r="3" fill="#5fe0cf"/><path d="M14 13.700q7.500-1.700 7.500 6.300h-5" fill="#5fe0cf"/>'),
  allM: svg('<path d="M3 20V13h6v7zM9 20V6h6v14zM15 20v-9h6v9z" fill="#ffc61e"/><path d="M12 9v3" stroke-width="2.400"/>'),
  rules: svg('<path d="M5 3h11l3 3v15H5z" fill="#fff"/><path d="M8.500 9h7M8.500 13h7M8.500 17h4"/>'),
  cofGo: svg('<path d="M8 2.500q-1.500 1.500 0 3M12.500 2.500q-1.500 1.500 0 3"/><path d="M16.500 10.500h1.500a3 3 0 0 1 0 6.500h-2"/><path d="M3.500 8.500h13V16q0 5-5 5h-3q-5 0-5-5z" fill="#ee9a4d"/>'),
  abGo: svg('<circle cx="12" cy="12" r="9" fill="#5fe0cf"/><path d="M12 11v5.500M12 7.300v.1" stroke-width="3"/>'),
};

export function tiles({ ground, runs }) {
  document.head.insertAdjacentHTML('beforeend', `<style>#tiles{display:none}
@media not all and (min-width:900px) and (min-height:540px) and (min-aspect-ratio:1/1){#menu .bot>:not(#tiles){display:none!important}.pro #menu #abGo.shr{display:none}#tiles{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:62px;gap:11px 10px;width:min(100%,430px);pointer-events:auto}
#tiles button{display:grid;grid-template-columns:32px 1fr;align-items:center;gap:9px;min-width:0;padding:0 8px 0 11px;text-align:left;background:var(--cream);border:3.5px solid var(--ink);border-radius:16px;box-shadow:0 4px 0 var(--ink)}#tiles button:active{transform:translateY(3px);box-shadow:0 1px 0 var(--ink)}#tiles [hidden]{display:none}#tiles svg{width:32px;height:32px}
#tiles b{display:block;font:400 clamp(17px,5.1vw,22px)/1 Bangers;letter-spacing:.4px;white-space:nowrap}#tiles small{display:block;font:800 13px/1.15 Baloo;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#tiles span{min-width:0}#tiles .play{background:var(--y)}#tiles .playB{background:var(--t)}#tiles .duoGo{background:#ffa8d8}#tiles .goOn{grid-column:1/-1;grid-template-columns:1fr;text-align:center;background:#7fd45a}#tiles .cofGo{grid-column:1/-1;background:#ffd9b0}#tiles .new small{color:#b3230f}}
@media(max-height:480px){#tiles{grid-auto-rows:47px!important;gap:8px!important}#tiles b{font-size:19px!important}#tiles svg{width:26px!important;height:26px!important}}</style>`);
  const bot = document.querySelector('#menu .bot'), box = document.createElement('div'); box.id = 'tiles'; bot.append(box);
  const small = (i) => $(i)?.querySelector('small')?.textContent || '', pro = () => document.body.classList.contains('pro'), rules = () => document.querySelector('.pick [aria-pressed=false]');
  // name, title, the line under it, and when it is not there
  const LIST = [['goOn', () => $('goOn').textContent, () => '', () => $('goOn').hidden],
    ['play', () => pro() ? 'Play match' : 'Bat', () => small('play')], ['playB', () => 'Bowl', () => small('playB'), pro],
    ['duoGo', () => 'Friends', () => '1 to 1 or 3 a side', () => $('duoGo').hidden], ['allM', () => 'Leaderboard', () => runs() ? `${runs().toLocaleString('en-US')} runs` : 'See the best'],
    ['xCup', () => 'Village Cup', () => small('xCup'), pro], ['xDay', () => 'Daily', () => small('xDay'), pro],
    ['gsGo', () => 'Ground', () => ground], ['xKit', () => 'Bats, shirts', () => small('xKit')],
    ['ownGo', () => 'Target, overs', () => $('ownGo').getAttribute('aria-pressed') === 'true' ? $('ownT').textContent.replace('My match: ', '') : 'Set your own', pro], ['rules', () => 'Rules', () => document.body.classList.contains('intl') ? 'International' : 'Village', pro],
    ['abGo', () => 'About', () => 'The game and us', () => !pro()],
    // on the phones it comes only when the store offers one
    ['cofGo', () => 'Buy me a coffee', () => 'So we can build more games like this', () => !$('cofGo')]];
  const all = LIST.map(([id, title, sub, off]) => {
    const b = document.createElement('button'), s = document.createElement('span'), t = document.createElement('b'), u = document.createElement('small'), pic = ICON[id] || $(id)?.querySelector('svg')?.outerHTML; b.className = id; if (pic) b.innerHTML = pic; s.append(t, u); b.append(s); box.append(b);
    b.onclick = () => (id === 'rules' ? rules() : $(id))?.click();
    return () => { const T = title(), S = sub(), no = !!off?.(); if (t.textContent !== T) t.textContent = T; if (u.textContent !== S) u.textContent = S; u.hidden = !S; b.hidden = no; b.classList.toggle('new', !!$(id)?.classList.contains('new')); b.disabled = !!$(id)?.disabled; };
  });
  const draw = () => all.forEach((f) => f()); draw(); let due = 0; const later = () => { due ||= requestAnimationFrame(() => { due = 0; draw(); }); };
  const eye = new MutationObserver((l) => { if (l.some((m) => !box.contains(m.target))) later(); }); eye.observe(bot, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class', 'disabled', 'aria-pressed'] }); eye.observe(document.body, { attributes: true, attributeFilter: ['class'] });
}
