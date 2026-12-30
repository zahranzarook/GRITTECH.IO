// The sheet for the ground. In the apps it also has the switch for the sounds, which is on the pause screen too.
const $ = (i) => document.getElementById(i);
const EAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="#1b1a2b"/><path d="M16.500 8.500a5 5 0 010 7M19 6a8.500 8.500 0 010 12" fill="none" stroke="#1b1a2b" stroke-width="2.400" stroke-linecap="round"/></svg>';
const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22q-7-8-7-13a7 7 0 0114 0q0 5-7 13z" fill="#ee4630" stroke="#1b1a2b" stroke-width="2.200" stroke-linejoin="round"/><circle cx="12" cy="9" r="2.600" fill="#fff6e4" stroke="#1b1a2b" stroke-width="1.800"/></svg>';
const WIND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h11a3 3 0 10-3-3M3 13h15a3 3 0 11-3 3M3 17h7a2.500 2.500 0 11-2.500 2.500" fill="none" stroke="#1b1a2b" stroke-width="2.400" stroke-linecap="round"/></svg>';
import { FORMATS, warn } from './warn.js';
const OWN = Object.entries(FORMATS).map(([k, f]) => [k, f.name]);
const PLACES = [['village', 'Village'], ['city', 'City car park'], ['flats', 'The flats'], ['school', 'School ground'], ['street', 'Main road']];
const STADIUMS = [['london', 'London'], ['melbourne', 'Melbourne'], ['capetown', 'Cape Town'], ['dharamshala', 'Dharamshala']];
export const LANKA = [['galle', 'Galle'], ['khettarama', 'Khettarama'], ['pallekele', 'Pallekele'], ['dambulla', 'Dambulla']];      // only in Village Life

// ground: where this page is playing now. quiet(on): silences the street. Returns close(), true when the sheet was open
// live: the real wind at the stadiums (serious.js), only when this page plays at one
export function settings({ store, ground, tap, quiet, stadiums, live }) {
  document.head.insertAdjacentHTML('beforeend', `<style>#gs h4{margin:14px 0 0;font:400 25px/1 Bangers;letter-spacing:.5px}#gs .sheet{touch-action:pan-y}#gs .gl button{touch-action:manipulation}#gs{background:#101b2ac9;justify-content:center;z-index:6}#gs .sheet{padding:16px 14px 4px;max-height:100%;overflow-y:auto;overscroll-behavior:contain}
.gl{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}.gl button{display:block;background:#fff;border:3.5px solid var(--ink);border-radius:16px;padding:0;overflow:hidden;font:800 16.5px/1 Baloo;color:var(--ink)}.gl img{display:block;width:100%;height:auto;aspect-ratio:3/2;object-fit:cover;border-bottom:3px solid var(--ink)}.gl b{display:block;padding:9px 2px 7px}.gl button:last-child:nth-child(odd){grid-column:1/-1}.gl button:last-child:nth-child(odd) img{aspect-ratio:3.1}.gl [aria-pressed=true]{background:var(--y);box-shadow:0 0 0 3.5px var(--t)}.gl button:focus-visible,.sw:focus-visible{outline:4px solid var(--t);outline-offset:2px}
.sw+.sw{margin-top:10px}.sw{pointer-events:auto;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;width:100%;background:#fff;border:3.5px solid var(--ink);border-radius:16px;padding:9px 12px;text-align:left;font:800 17px/1.15 Baloo;color:var(--ink)}.sw svg{width:28px;height:28px}.sw small{display:block;font:600 14px/1.25 Baloo;margin-top:2px}.sw i{position:relative;width:54px;height:31px;border:3px solid var(--ink);border-radius:17px;background:#cfc6b4}.sw i::after{content:"";position:absolute;left:2px;top:2px;width:21px;height:21px;border-radius:50%;background:#fff;box-shadow:0 0 0 2.5px var(--ink);transition:left .15s}.sw[aria-checked=true] i{background:var(--t)}.sw[aria-checked=true] i::after{left:25px}#paused .sw{width:min(330px,calc(100vw - 32px))}
.own2 button{position:relative}.own2 button::after{content:'Own rules';position:absolute;left:7px;top:7px;background:var(--r);color:#fff;border:2.5px solid var(--ink);border-radius:9px;font:400 16px/1 Bangers;letter-spacing:.4px;padding:5px 8px 2px;transform:rotate(-3deg)}.gl.own2 button:last-child:nth-child(odd){grid-column:auto}
@media(max-width:345px){.mine{gap:5px}.mine button{padding:0 9px;font-size:14.500px;gap:5px}}
@media(max-height:660px){.gl button:last-child:nth-child(odd) img{aspect-ratio:4.6}}
@media(max-height:480px){#gs .sheet{padding-top:10px}.gl{grid-template-columns:repeat(5,1fr);gap:8px;margin:8px 0}.gl button:last-child:nth-child(odd){grid-column:auto}.gl button:last-child:nth-child(odd) img{aspect-ratio:3/2}.gl button{font-size:13.500px}.gl b{padding:6px 2px 4px}.sw{padding:5px 12px}#gs .txt{padding:6px 22px;min-height:40px}}</style>`);
  const sw = (id, icon = EAR, name = 'Street sounds') => `<button id="${id}" class="sw" role="switch">${icon}<span>${name}<small></small></span><i></i></button>`;
  const tiles = (list) => list.map(([k, n]) => `<button value="${k}" aria-pressed="${k === ground}"><img src="art/ground-${k}.webp" alt="" width="360" height="240" loading="lazy"><b>${n}</b></button>`).join('');
  const title = quiet ? 'Ground and sounds' : 'Choose your ground';
  $('paused').insertAdjacentHTML('afterend', `<div id="gs" class="panel" role="dialog" aria-labelledby="gsH"><div class="sheet"><h3 id="gsH">${title}</h3>${stadiums ? `<div class="gl own2">${tiles(OWN)}</div><h4>Village grounds</h4>` : ''}<div class="gl">${tiles(PLACES)}</div>${stadiums ? `<h4>International stadiums</h4><div class="gl">${tiles(window.WORLD ? STADIUMS : [...STADIUMS, ...LANKA])}</div>` : ''}${live ? sw('gsW', WIND, 'Live wind') : ''}${quiet ? sw('gsS') : ''}<button id="gsX" class="txt">Close</button></div></div>`);
  if (quiet) $('quit').insertAdjacentHTML('beforebegin', sw('gsP'));
  const go = $('ownGo').cloneNode(); go.id = 'gsGo'; go.removeAttribute('aria-pressed'); go.innerHTML = `${PIN}<span>Ground</span>`; go.setAttribute('aria-label', title); $('ownGo').after(go);
  let off = store.get('quiet', false); const both = quiet ? [$('gsS'), $('gsP')] : [], draw = () => { const on = !off; for (const b of both) { b.setAttribute('aria-checked', on); b.querySelector('small').textContent = on ? 'Birds, traffic and cheers are on' : 'Only the bat and the ball'; } };
  for (const b of both) b.onclick = () => { off = !off; store.set('quiet', off); quiet(off); tap(); draw(); };
  if (live) { const b = $('gsW'), show = () => { b.setAttribute('aria-checked', live.on); b.querySelector('small').textContent = live.on ? 'The real wind at the stadium this hour' : 'The game makes its own wind'; }; b.onclick = () => { live.on = !live.on; tap(); show(); }; show(); }
  const close = () => { if (!$('gs').classList.contains('show')) return false; $('gs').classList.remove('show'); go.focus({ preventScroll: true }); return true; };
  go.onclick = () => { tap(); $('gs').classList.add('show'); }; $('gsX').onclick = () => { tap(); close(); }; $('gs').addEventListener('click', (e) => { if (e.target === $('gs')) close(); });
  $('gs').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  for (const b of document.querySelectorAll('.gl button')) b.onclick = () => { tap(); if (FORMATS[b.value] && b.value !== ground) return warn(b.value, { tap, done: () => pickGround(b) }); pickGround(b); };
  function pickGround(b) { if (b.value === ground && store.get('ground', ground) === ground) return close(); store.set('ground', b.value); if (store.get('ground') !== b.value) window.name = 'ground:' + b.value; $('load').classList.remove('gone'); setTimeout(() => location.reload(), 120); }
  draw(); return close;
}
