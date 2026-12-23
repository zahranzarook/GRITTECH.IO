// Game development page (/services/game-development/): hero switcher, game builder, brand racer and the games shelf.
// Scroll reveals, the process line and the enquiry flow come from the shared service script.
import './websites-service.js';
import { mountRacer } from './brand-racer.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scrollTo = el => window.__lenis ? window.__lenis.scrollTo(el, { offset: -84 }) : el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
const press = (list, on, attr = 'aria-pressed') => list.forEach(b => b.setAttribute(attr, String(b === on)));
// Radio groups and tabs: arrow keys move and select, as the ARIA patterns expect.
const arrows = (list, pick) => list.forEach((b, i) => b.addEventListener('keydown', e => {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!d) return;
  e.preventDefault();
  const n = list[(i + d + list.length) % list.length];
  pick(n); n.focus();
}));

// ---- Hero: the background follows the chosen game, and moves on by itself until somebody picks ----
const hero = $('[data-hero]'), picks = $$('[data-hero-pick]', hero);
const showHero = b => { press(picks, b); $$('[data-hero-layer]', hero).forEach(l => l.classList.toggle('is-on', l.dataset.heroLayer === b.dataset.heroPick)); };
let turn = 0, timer = calm ? 0 : setInterval(() => { if (!document.hidden) showHero(picks[turn = (turn + 1) % picks.length]); }, 5000);
picks.forEach(b => b.addEventListener('click', () => { clearInterval(timer); timer = 0; showHero(b); }));

// ---- Builder ----------------------------------------------------------------------------------
const builder = $('[data-builder]'), boxes = $$('[data-type]', builder), who = $$('[data-who]', builder), where = $$('[data-where]', builder);
const on = (list, attr = 'aria-pressed') => list.find(b => b.getAttribute(attr) === 'true');
function brief() {
  const w = on(where).dataset.say, text = `${on(boxes, 'aria-checked').dataset.name} ${on(who).dataset.say}${w ? `, ${w}` : ''}`;
  $('[data-brief]', builder).textContent = `${text}.`;
  $('[data-brief-go]', builder).dataset.pickName = text;
}
const pickType = b => {
  press(boxes, b, 'aria-checked');
  boxes.forEach(x => { x.tabIndex = x === b ? 0 : -1; });
  $$('[data-type-info]', builder).forEach(p => { p.hidden = p.dataset.typeInfo !== b.dataset.type; });
  brief();
};
boxes.forEach(b => b.addEventListener('click', () => pickType(b)));
arrows(boxes, pickType);
for (const list of [who, where]) list.forEach(b => b.addEventListener('click', () => { press(list, b); brief(); }));
$$('[data-for]').forEach(a => a.addEventListener('click', () => {
  press(who, who.find(b => b.dataset.who === a.dataset.for));
  if (a.dataset.for === 'company') pickType(boxes.find(b => b.dataset.type === 'promo')); else brief();
}));

// ---- Our games: tabs, picture stage, gameplay clip -----------------------------------------------
const tabs = $$('[data-tab]'), games = $$('[data-game]');
document.documentElement.classList.add('gm-js');   // without the script every game stays visible, one under the other
const showGame = t => {
  press(tabs, t, 'aria-selected');
  tabs.forEach(x => { x.tabIndex = x === t ? 0 : -1; });
  games.forEach(g => {
    const hit = g.dataset.game === t.dataset.tab;
    g.hidden = !hit;
    if (!hit) $$('video', g).forEach(v => v.pause());
    else if ($('[data-shot="video"].is-on', g)) $('video', g).play().catch(() => {});
  });
};
tabs.forEach(t => t.addEventListener('click', () => showGame(t)));
arrows(tabs, showGame);
games.forEach(g => {
  const thumbs = $$('[data-show]', g);
  thumbs.forEach(b => b.addEventListener('click', () => {
    press(thumbs, b);
    $$('[data-shot]', g).forEach(f => f.classList.toggle('is-on', f.dataset.shot === b.dataset.show));
    const v = $('video', g);
    if (!v) return;
    if (b.dataset.show !== 'video') return v.pause();
    if (!v.src) v.src = v.dataset.src;
    v.play().catch(() => {});
  }));
});
// Links to one game (/services/game-development/#poop-break) open its tab.
const fromHash = () => { const t = tabs.find(x => `#${x.dataset.tab}` === location.hash); if (t) { showGame(t); setTimeout(() => scrollTo($('#games')), 60); } return t; };
if (!fromHash()) showGame(tabs[0]);
addEventListener('hashchange', fromHash);

mountRacer($('[data-racer]'));
