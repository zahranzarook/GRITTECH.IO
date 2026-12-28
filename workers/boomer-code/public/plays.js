// Counts games started. It sends only a number: no name, no id. The server adds the country.
// Plays wait on the phone and go together, at most every ten minutes and five times a day, to stay inside the free plan.
if (location.hostname === 'boomercode.grittech.io' || window.COUNT) {
  const read = () => { try { return JSON.parse(localStorage.getItem('bc_plays')) || {}; } catch { return {}; } };
  const keep = (c) => { try { localStorage.setItem('bc_plays', JSON.stringify(c)); } catch { /* private window */ } mem = c; };
  let mem = read(), busy = false;
  const send = async (soon) => {
    const day = new Date().toISOString().slice(0, 10), now = Date.now();
    if (mem.day !== day) keep({ ...mem, day, sent: 0, max: 5 });
    if (busy || !mem.n || mem.sent >= mem.max || (!soon && now - (mem.at || 0) < 6e5)) return;
    busy = true; const n = Math.min(mem.n, 50);
    keep({ ...mem, n: mem.n - n, sent: mem.sent + 1, at: now });      // taken off first, put back if it did not arrive
    try { const r = await fetch('/played', { method: 'POST', body: String(n), keepalive: true }); if (!r.ok) throw 0; if (r.status === 202) keep({ ...mem, max: 1 }); }
    catch { keep({ ...mem, n: (mem.n || 0) + n }); /* the game never depends on the counter */ }
    busy = false;
  };
  addEventListener('newgame', () => { keep({ ...mem, n: (mem.n || 0) + 1 }); send(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) send(true); });
}
