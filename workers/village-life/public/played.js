// Counts a player once a day, after 10 seconds of real play. Sends no name, no id and nothing about the match.
const WAIT = 10, KEY = 'lostball.played', on = (id) => document.getElementById(id)?.classList.contains('show');
const today = () => new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10); // Dubai's date, as on the players page
const last = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let t = 0, tries = 0;
const timer = location.hostname === 'villagelife.grittech.io' || window.TEST ? setInterval(async () => {
  if (document.hidden || !document.body.classList.contains('playing') || on('paused') || on('end') || ++t < WAIT) return;
  t = 0; const day = today(), was = last();
  if (was === day || ++tries > 3) return clearInterval(timer);
  try {
    const r = await fetch('/played' + (was ? '' : '?new'), { method: 'POST', keepalive: true });
    if (r.ok) { clearInterval(timer); localStorage.setItem(KEY, day); }
  } catch { /* the game never depends on the counter */ }
}, 1000) : 0;
