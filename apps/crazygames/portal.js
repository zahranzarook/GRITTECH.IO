// CrazyGames only: tells the portal when play starts and stops, and obeys its mute button. The match runs in a frame inside the
// village page, so the match only reports to the village page, and the village page talks to the portal.
import { mute, snd } from './audio.js';

const $ = (i) => document.getElementById(i), body = document.body, shown = (...ids) => ids.some((i) => $(i)?.classList.contains('show')), inner = !!window.CRICKET;
const playing = () => body.classList.contains('playing') && !(inner ? shown('paused', 'end', 'menu', 'fld') : shown('menu', 'choose', 'list', 'shop'));
let was = null, match = null, forced = false;

// the portal's mute wins over the game's own sound button
const obey = () => { if (forced && snd.on) mute(true); };
const force = (on) => { const back = forced && !on; forced = on; if (on) mute(true); else if (back) mute($('snd').classList.contains('off')); if (!inner) $('game')?.contentWindow?.postMessage({ village: 'mute', on }, '*'); };
addEventListener('click', () => setTimeout(obey, 0));

const watch = (f) => { const m = new MutationObserver(f), o = { attributes: true, attributeFilter: ['class'] }; m.observe(body, o); for (const i of ['menu', 'choose', 'list', 'shop', 'paused', 'end', 'fld']) if ($(i)) m.observe($(i), o); f(); };
if (inner) {
  addEventListener('message', (e) => { if (e.source === parent && e.data?.village === 'mute') force(!!e.data.on); });
  parent.postMessage({ village: 'ready' }, '*'); watch(() => { const p = playing(); if (p !== was) parent.postMessage({ village: 'play', on: was = p }, '*'); });
} else {
  let game = null; const tell = () => { const p = $('game') ? !!match : playing(); if (!game || p === was) return; was = p; try { p ? game.gameplayStart() : game.gameplayStop(); } catch { /* not on the portal */ } };
  addEventListener('message', (e) => { if (e.source !== $('game')?.contentWindow) { if (e.data === 'village:home') { match = null; tell(); } return; } if (e.data?.village === 'play') { match = e.data.on; tell(); } else if (e.data?.village === 'ready') force(forced); else if (e.data === 'village:home') { match = null; setTimeout(tell, 0); } });
  watch(tell);
  (async () => {
    const sdk = window.CrazyGames?.SDK; if (!sdk) return;
    try { await sdk.init(); if (sdk.environment === 'disabled') return; game = sdk.game; force(!!game.settings?.muteAudio); game.addSettingsChangeListener?.((s) => force(!!s.muteAudio)); was = false; tell(); } catch { /* the game plays without the portal too */ }
  })();
}
