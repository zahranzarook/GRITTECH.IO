// The line between two phones: joins a room, survives a lost connection, and measures the delay.
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
// the phone apps carry the game inside them, so they call the website's rooms by name
const app = !!window.Capacitor?.isNativePlatform?.();
export const site = app ? 'https://villagelife.grittech.io' : location.origin;
// the store pages, once the apps can be downloaded: [['App Store', 'https://...'], ['Google Play', 'https://...']]. While this
// is empty the website shows nothing about moving a score to the app
export const STORES = [];
const http = site, sock = http.replace(/^http/, 'ws');
// the preview inside claude.ai has no room server behind it
export const online = app || /^https?:$/.test(location.protocol) && /(^|\.)(grittech\.io|workers\.dev|localhost)$|^127\.0\.0\.1$/.test(location.hostname);

const me = (code) => {
  const k = 'lostball.room.' + code;
  try { const was = sessionStorage.getItem(k); if (was) return was; } catch { /* private mode */ }
  const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => n.toString(16).padStart(2, '0')).join('');
  try { sessionStorage.setItem(k, id); } catch { /* private mode */ }
  return id;
};

// a team match keeps a player's place on the phone itself, so that closing the app loses nothing. on: true remembers, null forgets
export function mine(code, on) {
  const k = 'lostball.team.' + code; try { if (on === null) localStorage.removeItem(k); else if (on && !localStorage.getItem(k)) { for (const o of Object.keys(localStorage)) if (o.startsWith('lostball.team.')) localStorage.removeItem(o); localStorage.setItem(k, Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => n.toString(16).padStart(2, '0')).join('')); } return localStorage.getItem(k); } catch { return null; }
}

export const known = (code) => { try { return !!sessionStorage.getItem('lostball.room.' + code); } catch { return false; } };

export async function makeRoom(overs, rules, ground) {
  const r = await fetch(`${http}/room?overs=${overs}&rules=${rules}${ground === 'village' ? '' : '&ground=' + ground}`, { method: 'POST' });
  if (!r.ok) throw new Error(r.status === 429 ? 'busy' : 'room'); dispatchEvent(new CustomEvent('roommade', { detail: { ground } })); return (await r.json()).code;
}
export async function makeTeam({ ground, format, overs, rules, size, world }) {
  const r = await fetch(`${http}/room?team=1&ground=${ground}&format=${format}&overs=${overs}&rules=${rules}&size=${size}${world ? '&world=1' : ''}`, { method: 'POST' });
  if (!r.ok) throw new Error(r.status === 429 ? 'busy' : 'room'); dispatchEvent(new CustomEvent('roommade', { detail: { team: true, ground } })); return (await r.json()).code;
}
// team matches that anyone may join
export async function openRooms(world) { const r = await fetch(`${http}/open${world ? '?world' : ''}`); return r.ok ? r.json() : []; }
export async function findRoom(code) {
  const r = await fetch(`${http}/room/${code}`); if (r.status === 404) return null;
  if (!r.ok) throw new Error('room'); return r.json();
}

// on(message) gets everything the room or the other phone says, plus { t: 'down' } and { t: 'over', why }
// remember this phone's place in a match without joining yet: the page loads again on the match's own ground
// what this player wears, told to the friends in a match (set by cricket.js)
export const dressed = { wear: () => undefined, voice: null };      // voice: talking with friends (voice.js)
export const book = (code) => { me(code); };
// team: the version of team matches this page can play, for a room with two teams
export function join(code, name, on, team) {
  const id = team ? mine(code, true) || me(code) : me(code); let ws = null, shut = false, tries = 0, heard = 0, beat = 0, lag = .08, first = true;
  const pings = new Map(); let n = 0;
  const drop = () => { if (!ws) return; const w = ws; ws = null; clearInterval(beat); w.onopen = w.onclose = w.onmessage = w.onerror = null; try { w.close(); } catch { /* gone */ } };
  const end = (why) => { if (shut) return; shut = true; drop(); dressed.voice?.close(api); on({ t: 'over', why }); };
  async function lost(code2) {
    drop(); if (shut) return;
    if (code2 === 4001) return end('full'); if (code2 === 4002) return end('moved'); if (code2 === 4003) return end('error'); if (code2 === 4005) return end('update'); if (code2 === 4006) return end('removed'); if (code2 === 4007) return end('off');
    if (!first) on({ t: 'down' });
    if (tries++ > 14) return end('lost');
    const mine = tries; await wait(Math.min(5000, 350 * 1.6 ** (tries - 1))); if (!shut && !ws && mine === tries) dial();
  }
  function dial() {
    const w = ws = new WebSocket(`${sock}/room/${code}`); heard = performance.now();
    const slow = setTimeout(() => { if (ws === w && w.readyState !== 1) lost(); }, 8000);
    w.onopen = () => { clearTimeout(slow); w.send(JSON.stringify({ t: 'hi', id, name, v: 2, grounds: 2, team, wear: dressed.wear() })); beat = setInterval(() => { if (performance.now() - heard > 22000) lost(); else if (w.readyState === 1) w.send('ping'); }, 8000); };
    w.onclose = (e) => { clearTimeout(slow); if (ws === w) lost(e.code); }; w.onerror = () => { };
    w.onmessage = (e) => {
      heard = performance.now(); if (e.data === 'pong') return; const m = JSON.parse(e.data);
      if (m.t === 'you') { tries = 0; first = false; }
      if (m.t === 'p') return api.send({ t: 'q', i: m.i });
      if (m.t === 'q') { const a = pings.get(m.i); pings.delete(m.i); if (a) { const l = Math.min(1, (heard - a) / 2000); lag += (l - lag) * (l > lag ? .5 : .3); } return; }
      if (dressed.voice?.hear(m, api)) return;
      if (m.t === 'go' || m.t === 'team' && m.phase === 'play') dispatchEvent(new CustomEvent('friendmatch', { detail: { code, team: !!team } })); on(m);        // for the player counter
    };
  }
  const wake = () => { if (document.hidden || shut) return; if (!ws) { tries = 0; dial(); } else if (performance.now() - heard > 12000) lost(); };
  document.addEventListener('visibilitychange', wake); addEventListener('online', wake);
  const api = {
    code, get lag() { return lag; }, get up() { return ws?.readyState === 1; },
    send(m) { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); },
    ping() { pings.set(++n, performance.now()); api.send({ t: 'p', i: n }); },
    leave() { shut = true; dressed.voice?.close(api); const w = ws; ws = null; clearInterval(beat); if (w) { w.onclose = w.onmessage = null; w.close(1000); } document.removeEventListener('visibilitychange', wake); removeEventListener('online', wake); },
  };
  dial(); return api;
}
