// Talking with the friends in a match. The room only introduces the phones to each other; the sound itself goes from phone to
// phone and is never recorded. The microphone is off until its button is tapped, and in matches that strangers may join there is no voice.
// Every message is { t: 'vc', ... }: older versions of the game do not know it and leave it alone.
const $ = (i) => document.getElementById(i), MIC = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>', CUT = '<path class="cut" d="M4 4l16 16"/>';
const STUN = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }], TRIES = 2;
// an app must have asked its store for the microphone before it may be touched (an iPhone closes the app otherwise), so an app says window.MIC
const inApp = !!window.Capacitor?.isNativePlatform?.() || location.origin === 'https://localhost';
export const able = () => (!inApp || !!window.MIC) && !!window.RTCPeerConnection && !!navigator.mediaDevices?.getUserMedia;

export function voice({ tap, say, duck }) {
  document.head.insertAdjacentHTML('beforeend', `<style>
.ico #mic{display:none;position:relative}.vs.vc .ico #mic{display:grid}#mic[aria-pressed=true]{background:#5fe08c}#mic[aria-pressed=true] .cut{display:none}#mic i{position:absolute;inset:-6px;border:4px solid #5fe08c;border-radius:17px;opacity:0;transition:opacity .15s}#mic.loud i{opacity:1}#mic.wait{opacity:.55}
#vcP{display:none;gap:5px}.vc #vcP{display:grid}#vcP div{display:flex;align-items:center;gap:8px;font:800 15px/1.2 Baloo;text-align:left}#vcP span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#vcP small{font:600 13px/1.2 Baloo}#says #vcP button{height:36px;min-width:86px;font-size:17px}#says #vcP [aria-pressed=true]{background:#ee4630;color:#fff}
#vcW{position:absolute;right:calc(10px + var(--sr));top:calc(62px + var(--st));display:none;align-items:center;gap:5px;max-width:46vw;background:#5fe08c;border:2.5px solid var(--ink);border-radius:12px;padding:2px 9px 0 6px;font:800 14px/1.5 Baloo;color:var(--ink);z-index:2;pointer-events:none}#vcW.show{display:flex}#vcW span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#vcW svg,.talk svg{width:17px;height:17px;flex:none;fill:none;stroke:var(--ink);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
#crew .talk{display:none;align-items:center;justify-content:center;gap:8px;width:100%;height:44px;margin-top:10px;background:#fff;border:3px solid var(--ink);border-radius:15px;font:800 16px/1 Baloo;color:var(--ink)}.vc #crew .talk{display:flex}#crew .talk[aria-pressed=true]{background:#5fe08c}#crew .talk[aria-pressed=true] .cut{display:none}
#says{max-height:calc(100% - 74px - var(--st) - var(--sb));overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y}@media(max-height:480px){#vcP{grid-template-columns:1fr 1fr;gap:5px 12px}}@media(max-width:360px){.vs.vc .ico{gap:5px}.vs.vc .ico button{width:33px}}</style>`);
  $('sayB').insertAdjacentHTML('beforebegin', `<button id="mic" aria-pressed="false" aria-label="Talk to your friends"><svg viewBox="0 0 24 24" aria-hidden="true">${MIC}${CUT}</svg><i></i></button>`);
  $('chat').insertAdjacentHTML('beforebegin', '<div id="vcP" aria-label="Voices"></div>'); $('top').insertAdjacentHTML('afterend', `<div id="vcW" class="game"><svg viewBox="0 0 24 24" aria-hidden="true">${MIC}</svg><span></span></div>`);
  for (const e of [$('cRow'), $('cAgain')]) e?.insertAdjacentHTML('beforebegin', `<button class="talk" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true">${MIC}${CUT}</svg><span></span></button>`);
  const talks = [...document.querySelectorAll('#crew .talk')];

  const peers = new Map(), my = Math.random().toString(36).slice(2, 10);       // peers: the others whose game can talk, by their place in the match. my: this visit; a page that loads again is somebody new
  let line = null, me = null, names = {}, pub = false, on = false, mic = null, busy = false, servers = null, asking = null, poll = 0, said = false;
  const send = (m) => line?.send({ t: 'vc', ...m }), name = (p) => names[p] || 'Your friend';
  const hello = (to) => send({ a: 'hi', id: my, on: on ? 1 : 0, ...(to === undefined ? { ask: 1 } : { to }) });

  // ---------- one line per friend. The one with the lower place always calls, so two phones never call each other at once.
  // Both sides open the line with nothing on it; turning the microphone on or off only puts a sound on it or takes it off
  const fetchIce = () => asking ??= new Promise((ok) => { const t = setTimeout(() => ok(STUN), 2500); servers = (s) => { clearTimeout(t); ok(s?.length ? s : STUN); }; send({ a: 'ice' }); });
  function hang(q) { clearTimeout(q.late); q.pc?.close(); q.pc = null; q.up = false; q.call = ''; q.early = []; if (q.el) q.el.srcObject = null; }
  function lost(q) { if (!peers.has(q.p) || !line) return; hang(q); if (++q.tries > TRIES) { q.bad = true; if (on || q.on) say(`Voice cannot reach ${name(q.p)} on this network`); return draw(); } q.late = setTimeout(() => connect(q), 600 * 2 ** (q.tries - 1)); draw(); }
  async function open(q, call) {
    hang(q); q.call = call; const s = await fetchIce(); if (q.call !== call || q.pc) return null;
    const pc = q.pc = new RTCPeerConnection({ iceServers: s, bundlePolicy: 'max-bundle' });
    pc.onicecandidate = (e) => { if (e.candidate && q.pc === pc) send({ a: 'ic', to: q.p, c: call, x: { candidate: e.candidate.candidate, sdpMid: e.candidate.sdpMid, sdpMLineIndex: e.candidate.sdpMLineIndex } }); };
    pc.ontrack = (e) => { const a = q.el ??= Object.assign(new Audio(), { autoplay: true }); a.playsInline = true; a.srcObject = e.streams[0] ?? new MediaStream([e.track]); a.muted = q.mute || document.hidden; start(a); };
    pc.onconnectionstatechange = () => { if (q.pc !== pc) return; const st = pc.connectionState; clearTimeout(q.late); if (st === 'connected') { q.up = true; q.bad = false; q.tries = 0; draw(); } else if (st === 'failed') lost(q); else if (st === 'disconnected') { q.up = false; q.late = setTimeout(() => lost(q), 5000); draw(); } };
    q.late = setTimeout(() => { if (q.pc === pc && !q.up) lost(q); }, 20000);
    return pc;
  }
  const start = (a) => a.play()?.catch(() => { if (a.srcObject) addEventListener('pointerup', () => start(a), { once: true, capture: true }); });      // some browsers want a tap first
  // ask for a line: the caller calls, the other one asks to be called
  async function connect(q, asked) {
    if (!peers.has(q.p) || !line || q.up || !(on || q.on || asked)) return; if (me > q.p) { send({ a: 'want', to: q.p }); clearTimeout(q.late); q.late = setTimeout(() => { if (!q.pc) lost(q); }, 12000); return; }
    const pc = await open(q, Math.random().toString(36).slice(2, 10)); if (!pc) return;
    try { q.tx = pc.addTransceiver(mic ?? 'audio', { direction: 'sendrecv' }).sender; await pc.setLocalDescription(await pc.createOffer()); if (q.pc === pc) send({ a: 'of', to: q.p, c: q.call, x: pc.localDescription.sdp }); } catch { if (q.pc === pc) lost(q); }
  }
  async function early(q, pc) { const l = q.early; q.early = []; for (const x of l) await pc.addIceCandidate(x).catch(() => { }); }
  async function heard(q, m) {
    if (m.a === 'want') { if (me < q.p && !(q.pc && !q.up && q.pc.connectionState !== 'failed')) { q.up = false; connect(q, true); } }
    else if (m.a === 'of') { const pc = await open(q, m.c); if (!pc) return; try { await pc.setRemoteDescription({ type: 'offer', sdp: m.x }); const v = pc.getTransceivers()[0]; v.direction = 'sendrecv'; q.tx = v.sender; if (mic) await q.tx.replaceTrack(mic); await early(q, pc); await pc.setLocalDescription(await pc.createAnswer()); if (q.pc === pc) send({ a: 'an', to: q.p, c: m.c, x: pc.localDescription.sdp }); } catch { if (q.pc === pc) lost(q); } }
    else if (m.a === 'an') { const pc = q.pc; if (!pc || q.call !== m.c) return; try { await pc.setRemoteDescription({ type: 'answer', sdp: m.x }); await early(q, pc); } catch { if (q.pc === pc) lost(q); } }
    else if (m.a === 'ic') { if (q.call !== m.c) return; if (q.pc?.remoteDescription) q.pc.addIceCandidate(m.x).catch(() => { }); else q.early.push(m.x); }
  }
  const drop = (p) => { const q = peers.get(p); if (!q) return; peers.delete(p); hang(q); if (on && line && !peers.size) off(); draw(); };      // nobody left to talk to: the microphone goes off

  // ---------- the microphone
  async function turn(want) {
    if (busy || want === on) return; tap();
    if (!want) { off(); return; }
    busy = true; draw(); let s = null;
    try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) { say(e.name === 'NotFoundError' ? 'No microphone found' : 'Allow the microphone to talk. You can still hear your friends'); }
    busy = false; const track = s?.getAudioTracks()[0]; if (!track || !line || pub) { s?.getTracks().forEach((t) => t.stop()); return draw(); }
    mic = track; on = true; mic.enabled = !document.hidden; mic.onended = () => { if (mic === track) off(); };        // a phone call, or the permission taken away
    for (const q of peers.values()) { q.tries = 0; q.bad = false; q.tx && q.pc ? q.tx.replaceTrack(mic).catch(() => lost(q)) : connect(q); }
    hello(); draw(); if (!said) { said = true; say(peers.size ? 'You are on air. Tap again to stop' : 'Microphone on'); }
  }
  function off() { on = false; if (mic) { mic.onended = null; mic.stop(); mic = null; } for (const q of peers.values()) if (q.pc) q.tx?.replaceTrack(null).catch(() => { }); hello(); draw(); }
  $('mic').onclick = () => turn(!on); for (const b of talks) b.onclick = () => turn(!on);
  // in the background nobody listens and nobody is heard
  document.addEventListener('visibilitychange', () => { if (mic) mic.enabled = !document.hidden; for (const q of peers.values()) if (q.el) { q.el.muted = q.mute || document.hidden; if (!document.hidden && q.el.srcObject) start(q.el); } });

  // ---------- what the player sees
  function draw() {
    const show = !!line && !pub && peers.size > 0; document.body.classList.toggle('vc', show); for (const b of [$('mic'), ...talks]) { b.setAttribute('aria-pressed', on); b.classList.toggle('wait', busy); }
    $('mic').setAttribute('aria-label', on ? 'Turn your microphone off' : 'Talk to your friends'); for (const b of talks) b.lastChild.textContent = on ? 'Microphone on, tap to stop' : 'Talk to the others';
    $('vcP').replaceChildren(...[...peers.values()].map((q) => { const d = document.createElement('div'), s = document.createElement('span'), i = document.createElement('small'), b = document.createElement('button'); s.textContent = name(q.p) + ' '; i.textContent = q.bad ? 'voice cannot connect' : (on || q.on) && !q.up ? 'connecting...' : q.on ? 'microphone on' : 'microphone off'; s.append(i); b.type = 'button'; b.textContent = q.mute ? 'Muted' : 'Mute'; b.setAttribute('aria-pressed', !!q.mute); b.setAttribute('aria-label', `Mute ${name(q.p)}`); b.onclick = () => { tap(); q.mute = !q.mute; if (q.el) q.el.muted = q.mute; draw(); }; d.append(s, b); return d; }));
    const live = show && (on || [...peers.values()].some((q) => q.on)); if (live && !poll) poll = setInterval(meter, 220); if (!live && poll) { clearInterval(poll); poll = 0; $('vcW').classList.remove('show'); $('mic').classList.remove('loud'); duck(false); }
  }
  // who is talking right now: their name is shown, and the game gets a little quieter
  const quietFor = { me: 9 };
  async function meter() {
    const now = []; for (const q of peers.values()) { const l = q.up && q.on && !q.mute ? q.pc.getReceivers()[0]?.getSynchronizationSources?.()[0]?.audioLevel ?? 0 : 0; q.still = l > .02 ? 0 : (q.still ?? 9) + 1; if (q.still < 4) now.push(name(q.p)); }
    $('vcW').lastChild.textContent = now.join(', '); $('vcW').classList.toggle('show', now.length > 0); duck(now.length > 0);
    const q = on && [...peers.values()].find((k) => k.up); if (!q) return $('mic').classList.remove('loud'); let l = 0; try { (await q.tx.getStats()).forEach((s) => { if (s.type === 'media-source') l = s.audioLevel ?? 0; }); } catch { /* it has just gone */ } quietFor.me = l > .02 ? 0 : quietFor.me + 1; $('mic').classList.toggle('loud', on && quietFor.me < 3);
  }

  function close() { for (const p of [...peers.keys()]) drop(p); if (mic) { mic.onended = null; mic.stop(); mic = null; } on = busy = said = pub = false; line = null; me = null; names = {}; asking = null; draw(); }
  return {
    // everything the room says passes here first (net.js). True: it was about voice, the match need not see it
    hear(m, l) {
      if (m.t === 'you') { if (line !== l) { close(); line = l; } me = m.i ?? m.p; if (m.names) m.names.forEach((n, i) => { names[i] = n; }); hello(); return false; }
      if (l !== line) return m.t === 'vc';
      if (m.t === 'go') { m.names.forEach((n, i) => { names[i] = n; }); draw(); return false; }
      if (m.t === 'bye') { drop(1 - me); return false; }
      if (m.t === 'team') { for (const w of m.who) names[w.p] = w.name; for (const p of [...peers.keys()]) { const w = m.who.find((k) => k.p === p); if (!w || w.left) drop(p); } if (m.pub && !pub) { pub = true; if (on) { off(); say('Voice is off: anyone can join this match'); } for (const p of [...peers.keys()]) drop(p); } draw(); return false; }
      if (m.t !== 'vc') return false; if (m.a === 'ice') { servers?.(m.x); return true; }
      const p = m.w ?? 1 - me; if (pub || p === me) return true; let q = peers.get(p);
      if (m.a === 'hi') {
        const was = q; if (q && q.id !== m.id) { hang(q); q = null; } if (!q) peers.set(p, q = { p, id: m.id, early: [], tries: 0, mute: was?.mute, el: was?.el }); const news = m.on && !q.on; q.on = !!m.on; if (m.ask) hello(p);
        if (news) { if (!on) say(`${name(p)} can talk now. Tap the microphone to answer`); q.tries = 0; q.bad = false; } if (!q.pc) connect(q); draw(); return true;
      }
      if (q) heard(q, m); return true;
    },
    close(l) { if (l === line) close(); },
    get state() { return { on, me, pub, peers: [...peers.values()].map((q) => ({ p: q.p, on: q.on, up: q.up, mute: !!q.mute, bad: !!q.bad, tries: q.tries, level: q.pc?.getReceivers()[0]?.getSynchronizationSources?.()[0]?.audioLevel, silent: q.el?.muted, played: q.el?.currentTime })) }; },
  };
}
