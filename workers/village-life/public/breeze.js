// The wind in every match that is not a full stadium match (serious.js has its own): the player's choice on the normal grounds, always there at a stadium.
import { conditions, windTo } from './serious.js';
const $ = (i) => document.getElementById(i);

// full: a stadium. live: its real wind, when it is switched on (serious.js)
export function breeze({ store, ground, full, live }) {
  let now = null;
  if (!$('wind')) document.querySelector('.rt').insertAdjacentHTML('beforeend', '<div class="wind" id="wind" role="img"></div>');
  document.head.insertAdjacentHTML('beforeend', `<style>.wind{width:88px;background:var(--cream);border:2.5px solid var(--ink);border-radius:14px;text-align:center;padding:4px 0 2px;font:800 13px/1.15 Baloo;display:none}.windy.playing .wind{display:block}.windy.playing #toast{top:calc(35% + var(--st))}.wind svg{display:block;width:44px;height:44px;margin:0 auto 1px}.wind b{font:400 19px/1 Bangers;display:block}@media(max-height:480px){.wind{position:absolute;right:112px;top:0;width:84px}}</style>`);
  const api = {
    get on() { return full || store.get('wind', false) === true; }, set on(v) { store.set('wind', !!v); },
    get now() { return now; },
    // a new match: today's wind, or none
    start() { now = api.on ? conditions(ground, Math.random, live?.now()) : null; if (now && !full) now.wind.k = 5 + Math.random() * 13; },
    stop() { now = null; document.body.classList.remove('windy'); },
    // the sign under the map, turned round for the bowler
    draw(bowling) {
      document.body.classList.toggle('windy', !!now); if (!now) return; const w = now.wind, to = windTo(w), e = $('wind');
      e.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#1f3f52" stroke="#1b1a2b" stroke-width="2.5"/><g transform="rotate(${(w.a + (bowling ? 180 : 0)).toFixed(0)} 24 24)"><path d="M24 7l9 13h-5.500v19h-7V20H15z" fill="#ffc61e" stroke="#1b1a2b" stroke-width="2" stroke-linejoin="round"/></g></svg><b>${Math.round(w.k)} km/h</b>${to.replace('to the', 'To')}${now.live ? '<em>Live</em>' : ''}`;
      e.was = null; e.setAttribute('aria-label', `${now.live ? 'Live wind' : 'Wind'} ${Math.round(w.k)} km/h ${to}`);
    },
  };
  return api;
}
