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
#vcW{position:absolute;right:calc(10px + var(--sr));top:calc(62px + var(--st));display:none;align-items:center;gap:5px;max-width:46vw;min-height:32px;background:var(--cream);border:2.5px solid var(--ink);border-radius:12px;padding:2px 9px 0 6px;font:800 14px/1.5 Baloo;color:var(--ink);z-index:2;pointer-events:auto}.vs.vc #vcW{display:flex}#vcW:after{content:'';position:absolute;inset:-8px -6px}#vcW.show{background:#5fe08c}#vcW.out{background:#cfc6b4}#vcW span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#vcW svg,.talk svg,.opt svg,#call .row svg{width:17px;height:17px;flex:none;fill:none;stroke:var(--ink);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
#call{position:fixed;inset:0;z-index:7;display:none;place-items:center;padding:12px;background:#101b2a99;pointer-events:auto}#call.show{display:grid}#call>div{position:relative;outline:0;width:min(390px,100%);max-height:100%;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;background:var(--cream);color:var(--ink);border:4px solid var(--ink);border-radius:24px;box-shadow:0 7px 0 var(--ink);padding:14px 14px 16px;text-align:left;font:600 15px/1.25 Baloo,system-ui,sans-serif}#call h3{margin:2px 50px 10px 4px;font:400 29px/1 Bangers;letter-spacing:.5px;color:var(--ink);-webkit-text-stroke:0;transform:none;text-shadow:none}
#call button{pointer-events:auto;height:42px;min-width:96px;border:3px solid var(--ink);border-radius:13px;background:#fff;color:var(--ink);font:400 20px/1 Bangers;padding:3px 10px 0}#call button:disabled{opacity:.4}#call .x{position:absolute;right:10px;top:10px;width:42px;min-width:0;padding:0;display:grid;place-items:center}#call .row{display:flex;align-items:center;gap:9px;padding:6px 8px 6px 11px;margin-top:6px;background:#fff;border:3px solid var(--ink);border-radius:15px}#call .row span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:800;font-size:17px}#call .row small{display:block;font:600 13.5px/1.2 Baloo}#call .row.loud{background:#c9f5d8;box-shadow:0 0 0 3px #5fe08c}#call .row [aria-pressed=true]{background:#ee4630;color:#fff}#call .row .on{background:#5fe08c}
#call label{display:flex;align-items:center;gap:10px;margin:12px 4px 0;font:800 15px/1.2 Baloo}#call label[hidden]{display:none}#call input{flex:1;min-width:0;height:32px;accent-color:#23b06a;touch-action:none}#call select{flex:1;min-width:0;height:40px;border:3px solid var(--ink);border-radius:12px;background:#fff;color:var(--ink);font:600 15px/1 Baloo;padding:0 8px}#call .two{display:grid;grid-template-columns:1fr 1fr;gap:9px;position:sticky;bottom:-16px;margin:5px 0 -16px;padding:9px 0 16px;background:var(--cream)}#call .leave{background:#ee4630;color:#fff}#call .leave.in{background:#5fe08c;color:var(--ink)}
@media(max-height:480px){#call>div{width:min(640px,100%);padding:10px 12px 12px}#callR{display:grid;grid-template-columns:1fr 1fr;gap:0 8px}#call h3{margin-bottom:4px}#call label{margin-top:8px}#call .two{bottom:-12px;margin-bottom:-12px;padding:7px 0 12px}}
.tk{display:none;grid-template-columns:1fr auto;gap:8px;margin-top:10px}.vc .tk{display:grid}#crew .opt{height:44px;width:48px;display:grid;place-items:center;background:#fff;border:3px solid var(--ink);border-radius:15px;padding:0}
#crew .talk{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:44px;background:#fff;border:3px solid var(--ink);border-radius:15px;font:800 16px/1 Baloo;color:var(--ink)}#crew .talk[aria-pressed=true]{background:#5fe08c}#crew .talk[aria-pressed=true] .cut{display:none}
@media(max-width:360px){.vs.vc .ico{gap:5px}.vs.vc .ico button{width:33px}}</style>`);
  $('sayB').insertAdjacentHTML('beforebegin', `<button id="mic" aria-pressed="false" aria-label="Talk to your friends"><svg viewBox="0 0 24 24" aria-hidden="true">${MIC}${CUT}</svg><i></i></button>`);
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, GEAR = '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/>';
  $('top').insertAdjacentHTML('afterend', `<button id="vcW" class="game" aria-haspopup="dialog">${svg(MIC)}<span></span></button>`);
  for (const e of [$('cRow'), $('cAgain')]) e?.insertAdjacentHTML('beforebegin', `<div class="tk"><button class="talk" aria-pressed="false">${svg(MIC + CUT)}<span></span></button><button class="opt" aria-label="Voice options">${svg(GEAR)}</button></div>`);
  document.body.insertAdjacentHTML('beforeend', `<div id="call" role="dialog" aria-modal="true" aria-labelledby="callT"><div tabindex="-1"><h3 id="callT">Voice chat</h3><button class="x" aria-label="Close">${svg('<path d="M5 5l14 14M19 5L5 19" fill="none" stroke="#1b1a2b" stroke-width="3.4" stroke-linecap="round"/>')}</button><div id="callR"></div><label id="callV">Volume<input type="range" min="0" max="100" step="5" aria-label="Volume of your friends"></label><label id="callO" hidden>Play on<select aria-label="Play your friends on"></select></label><div class="two"><button id="callA">Mute all</button><button id="callL" class="leave">Leave voice</button></div></div></div>`);
  const talks = [...document.querySelectorAll('#crew .talk')];

  const peers = new Map(), my = Math.random().toString(36).slice(2, 10);       // peers: the others whose game can talk, by their place in the match. my: this visit; a page that loads again is somebody new
  let line = null, me = null, names = {}, pub = false, on = false, mic = null, busy = false, servers = null, asking = null, poll = 0, said = false, out = false, sink = '';
  let vol = 1; try { vol = Math.min(1, Math.max(0, +(localStorage.getItem('lostball.voice') ?? 1))); } catch { /* private mode */ }
  const fixed = (() => { const a = new Audio(); a.volume = .5; return a.volume !== .5; })();       // an iPhone only knows its own volume buttons
  const send = (m) => line?.send({ t: 'vc', ...m }), name = (p) => names[p] || 'Your friend';
  const hello = (to) => send({ a: 'hi', id: my, on: on ? 1 : 0, out: out ? 1 : 0, ...(to === undefined ? { ask: 1 } : { to }) });

  // ---------- one line per friend. The one with the lower place always calls, so two phones never call each other at once.
  // Both sides open the line with nothing on it; turning the microphone on or off only puts a sound on it or takes it off
  const fetchIce = () => asking ??= new Promise((ok) => { const t = setTimeout(() => ok(STUN), 2500); servers = (s) => { clearTimeout(t); ok(s?.length ? s : STUN); }; send({ a: 'ice' }); });
  function hang(q) { clearTimeout(q.late); q.pc?.close(); q.pc = null; q.up = false; q.call = ''; q.early = []; if (q.el) q.el.srcObject = null; }
  function lost(q) { if (!peers.has(q.p) || !line) return; hang(q); if (++q.tries > TRIES) { q.bad = true; if (on || q.on) say(`Voice cannot reach ${name(q.p)} on this network`); return draw(); } q.late = setTimeout(() => connect(q), 600 * 2 ** (q.tries - 1)); draw(); }
  async function open(q, call) {
    hang(q); q.call = call; const s = await fetchIce(); if (q.call !== call || q.pc) return null;
    const pc = q.pc = new RTCPeerConnection({ iceServers: s, bundlePolicy: 'max-bundle' });
    pc.onicecandidate = (e) => { if (e.candidate && q.pc === pc) send({ a: 'ic', to: q.p, c: call, x: { candidate: e.candidate.candidate, sdpMid: e.candidate.sdpMid, sdpMLineIndex: e.candidate.sdpMLineIndex } }); };
    pc.ontrack = (e) => { const a = q.el ??= Object.assign(new Audio(), { autoplay: true }); a.playsInline = true; a.srcObject = e.streams[0] ?? new MediaStream([e.track]); a.muted = q.mute || document.hidden; a.volume = vol; if (sink) a.setSinkId?.(sink).catch(() => { }); start(a); };
    pc.onconnectionstatechange = () => { if (q.pc !== pc) return; const st = pc.connectionState; clearTimeout(q.late); if (st === 'connected') { q.up = true; q.bad = false; q.tries = 0; draw(); } else if (st === 'failed') lost(q); else if (st === 'disconnected') { q.up = false; q.late = setTimeout(() => lost(q), 5000); draw(); } };
    q.late = setTimeout(() => { if (q.pc === pc && !q.up) lost(q); }, 20000);
    return pc;
  }
  const start = (a) => a.play()?.catch(() => { if (a.srcObject) addEventListener('pointerup', () => start(a), { once: true, capture: true }); });      // some browsers want a tap first
  // ask for a line: the caller calls, the other one asks to be called
  async function connect(q, asked) {
    if (!peers.has(q.p) || !line || out || q.out || q.up || !(on || q.on || asked)) return; if (me > q.p) { send({ a: 'want', to: q.p }); clearTimeout(q.late); q.late = setTimeout(() => { if (!q.pc) lost(q); }, 12000); return; }
    const pc = await open(q, Math.random().toString(36).slice(2, 10)); if (!pc) return;
    try { q.tx = pc.addTransceiver(mic ?? 'audio', { direction: 'sendrecv' }).sender; await pc.setLocalDescription(await pc.createOffer()); if (q.pc === pc) send({ a: 'of', to: q.p, c: q.call, x: pc.localDescription.sdp }); } catch { if (q.pc === pc) lost(q); }
  }
  async function early(q, pc) { const l = q.early; q.early = []; for (const x of l) await pc.addIceCandidate(x).catch(() => { }); }
  async function heard(q, m) {
    if (out) return;      // not in the call: nobody can ring this phone
    if (m.a === 'want') { if (me < q.p && !(q.pc && !q.up && q.pc.connectionState !== 'failed')) { q.up = false; connect(q, true); } }
    else if (m.a === 'of') { const pc = await open(q, m.c); if (!pc) return; try { await pc.setRemoteDescription({ type: 'offer', sdp: m.x }); const v = pc.getTransceivers()[0]; v.direction = 'sendrecv'; q.tx = v.sender; if (mic) await q.tx.replaceTrack(mic); await early(q, pc); await pc.setLocalDescription(await pc.createAnswer()); if (q.pc === pc) send({ a: 'an', to: q.p, c: m.c, x: pc.localDescription.sdp }); } catch { if (q.pc === pc) lost(q); } }
    else if (m.a === 'an') { const pc = q.pc; if (!pc || q.call !== m.c) return; try { await pc.setRemoteDescription({ type: 'answer', sdp: m.x }); await early(q, pc); } catch { if (q.pc === pc) lost(q); } }
    else if (m.a === 'ic') { if (q.call !== m.c) return; if (q.pc?.remoteDescription) q.pc.addIceCandidate(m.x).catch(() => { }); else q.early.push(m.x); }
  }
  const drop = (p) => { const q = peers.get(p); if (!q) return; peers.delete(p); hang(q); if (on && line && !peers.size) off(); draw(); };      // nobody left to talk to: the microphone goes off

  // ---------- the microphone
  async function turn(want) {
    if (busy || want === on) return; tap(); if (out && want) rejoin();
    if (!want) { off(); return; }
    busy = true; draw(); let s = null;
    try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) { say(e.name === 'NotFoundError' ? 'No microphone found' : 'Allow the microphone to talk. You can still hear your friends'); }
    busy = false; const track = s?.getAudioTracks()[0]; if (!track || !line || pub) { s?.getTracks().forEach((t) => t.stop()); return draw(); }
    mic = track; on = true; mic.enabled = !document.hidden; mic.onended = () => { if (mic === track) off(); };        // a phone call, or the permission taken away
    for (const q of peers.values()) { q.tries = 0; q.bad = false; q.tx && q.pc ? q.tx.replaceTrack(mic).catch(() => lost(q)) : connect(q); }
    hello(); draw(); if (!said) { said = true; say(peers.size ? 'You are on air. Tap again to stop' : 'Microphone on'); }
  }
  // out of the call, but still in the match: every line is closed until the player comes back
  function leave() { if (on) off(); out = true; for (const q of peers.values()) hang(q); hello(); draw(); }
  function rejoin() { out = false; for (const q of peers.values()) { q.tries = 0; q.bad = false; } hello(); for (const q of peers.values()) connect(q); draw(); }
  function off() { on = false; if (mic) { mic.onended = null; mic.stop(); mic = null; } for (const q of peers.values()) if (q.pc) q.tx?.replaceTrack(null).catch(() => { }); hello(); draw(); }
  $('mic').onclick = () => turn(!on); for (const b of talks) b.onclick = () => turn(!on);
  // in the background nobody listens and nobody is heard
  document.addEventListener('visibilitychange', () => { if (mic) mic.enabled = !document.hidden; for (const q of peers.values()) if (q.el) { q.el.muted = q.mute || document.hidden; if (!document.hidden && q.el.srcObject) start(q.el); } });

  // ---------- what the player sees
  function draw() {
    const show = !!line && !pub && peers.size > 0; document.body.classList.toggle('vc', show); for (const b of [$('mic'), ...talks]) { b.setAttribute('aria-pressed', on); b.classList.toggle('wait', busy); }
    $('mic').setAttribute('aria-label', on ? 'Turn your microphone off' : 'Talk to your friends'); for (const b of talks) b.lastChild.textContent = on ? 'Microphone on, tap to stop' : 'Talk to the others';
    const n = [...peers.values()].filter((q) => !q.out).length; $('vcW').classList.toggle('out', out); if (!$('vcW').classList.contains('show')) idle(n); if (!show) shut(); else if ($('call').classList.contains('show')) rows();
    const live = show && (on || [...peers.values()].some((q) => q.on)); if (live && !poll) poll = setInterval(meter, 220); if (!live && poll) { clearInterval(poll); poll = 0; $('vcW').classList.remove('show'); idle(n); $('mic').classList.remove('loud'); duck(false); for (const e of $('callR').children) e.classList.remove('loud'); }
  }
  const idle = (n) => { $('vcW').lastChild.textContent = out ? 'Voice: left' : 'Voice options'; $('vcW').setAttribute('aria-label', `Voice options, ${n} ${n === 1 ? 'friend' : 'friends'} in the voice chat`); };
  // ---------- the call panel: everything a phone call has
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  function row(key, who, what, b) { const d = el('div', 'row'), s = el('span', '', who); d.dataset.p = key; s.append(el('small', '', what)); b.type = 'button'; d.append(s, b); return d; }
  function rows() {
    const held = document.activeElement?.closest?.('#callR .row')?.dataset.p, all = [...peers.values()], me1 = el('button', on ? 'on' : '', busy ? 'Wait...' : on ? 'Mute me' : out ? 'Join' : 'Unmute'); me1.disabled = busy; me1.onclick = () => { if (out) { tap(); rejoin(); } else turn(!on); };
    $('callR').replaceChildren(row('me', 'You', out ? 'not in the voice chat' : on ? 'microphone on' : 'microphone off, you can listen', me1), ...all.map((q) => { const b = el('button', '', q.mute ? 'Unmute' : 'Mute'); b.setAttribute('aria-pressed', !!q.mute); b.setAttribute('aria-label', `${q.mute ? 'Unmute' : 'Mute'} ${name(q.p)}`); b.onclick = () => { tap(); hush(q, !q.mute); draw(); }; b.disabled = out; return row(q.p, name(q.p), q.out ? 'left the voice chat' : out ? '' : q.mute ? 'muted by you' : q.bad ? 'cannot connect on this network' : (on || q.on) && !q.up ? 'connecting...' : q.on ? 'microphone on' : 'microphone off', b); }));
    if (held) document.querySelector(`#callR [data-p="${held}"] button`)?.focus({ preventScroll: true });
    $('callA').textContent = all.length && all.every((q) => q.mute) ? 'Unmute all' : 'Mute all'; $('callA').disabled = out; $('callL').textContent = out ? 'Join voice' : 'Leave voice'; $('callL').classList.toggle('in', out); $('callV').hidden = fixed || out; $('callV').lastChild.value = vol * 100;
  }
  const hush = (q, m) => { q.mute = m; if (q.el) q.el.muted = m || document.hidden; };
  // speaker, headphones, Bluetooth: only where the browser lets a page choose. Elsewhere the phone itself decides, as with every call
  async function outputs() {
    let l = []; try { if (HTMLMediaElement.prototype.setSinkId) l = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audiooutput' && d.label && !['default', 'communications'].includes(d.deviceId)); } catch { /* not allowed */ }
    const s = $('callO').lastChild; $('callO').hidden = l.length < 2; s.replaceChildren(...[{ deviceId: '', label: 'Automatic' }, ...l].map((d) => { const o = el('option', '', d.label); o.value = d.deviceId; return o; })); if (!l.some((d) => d.deviceId === sink)) sink = ''; s.value = sink;
  }
  $('callO').lastChild.onchange = (e) => { sink = e.target.value; for (const q of peers.values()) q.el?.setSinkId?.(sink).catch(() => { }); }; navigator.mediaDevices?.addEventListener?.('devicechange', () => { if ($('call').classList.contains('show')) outputs(); });
  $('callV').lastChild.oninput = (e) => { vol = e.target.value / 100; for (const q of peers.values()) if (q.el) q.el.volume = vol; try { localStorage.setItem('lostball.voice', vol); } catch { /* private mode */ } };
  $('callA').onclick = () => { tap(); const all = [...peers.values()], m = !all.every((q) => q.mute); all.forEach((q) => hush(q, m)); draw(); };
  $('callL').onclick = () => { tap(); out ? rejoin() : leave(); };
  let from = null; const shut = () => { if (!$('call').classList.contains('show')) return; $('call').classList.remove('show'); from?.focus?.({ preventScroll: true }); }, show1 = (b) => { tap(); from = b; $('says').classList.remove('show'); $('call').classList.add('show'); rows(); outputs(); $('call').firstChild.focus({ preventScroll: true }); };
  $('vcW').onclick = () => show1($('vcW')); for (const b of document.querySelectorAll('#crew .opt')) b.onclick = () => show1(b); $('call').querySelector('.x').onclick = () => { tap(); shut(); }; $('call').onclick = (e) => { if (e.target === $('call')) shut(); };
  addEventListener('keydown', (e) => { if (!$('call').classList.contains('show')) return; if (e.key === 'Escape') shut(); e.stopImmediatePropagation(); }, true);      // the game must not hear the keys
  // who is talking right now: their name is shown, and the game gets a little quieter
  const quietFor = { me: 9 };
  async function meter() {
    const now = []; for (const q of peers.values()) { const l = q.up && q.on && !q.mute ? q.pc.getReceivers()[0]?.getSynchronizationSources?.()[0]?.audioLevel ?? 0 : 0; q.still = l > .02 ? 0 : (q.still ?? 9) + 1; if (q.still < 4) now.push(name(q.p)); document.querySelector(`#callR [data-p="${q.p}"]`)?.classList.toggle('loud', q.still < 4); }
    $('vcW').classList.toggle('show', now.length > 0); if (now.length) $('vcW').lastChild.textContent = now.join(', '); else idle(peers.size); duck(now.length > 0);
    const q = on && [...peers.values()].find((k) => k.up); if (!q) return $('mic').classList.remove('loud'); let l = 0; try { (await q.tx.getStats()).forEach((s) => { if (s.type === 'media-source') l = s.audioLevel ?? 0; }); } catch { /* it has just gone */ } quietFor.me = l > .02 ? 0 : quietFor.me + 1; $('mic').classList.toggle('loud', on && quietFor.me < 3); document.querySelector('#callR [data-p=me]')?.classList.toggle('loud', on && quietFor.me < 3);
  }

  function close() { for (const p of [...peers.keys()]) drop(p); if (mic) { mic.onended = null; mic.stop(); mic = null; } on = busy = said = pub = out = false; shut(); line = null; me = null; names = {}; asking = null; draw(); }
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
        const was = q; if (q && q.id !== m.id) { hang(q); q = null; } if (!q) peers.set(p, q = { p, id: m.id, early: [], tries: 0, mute: was?.mute, el: was?.el }); const news = m.on && !q.on; q.on = !!m.on; if (m.out && !q.out) hang(q); q.out = !!m.out; if (m.ask) hello(p);
        if (news) { if (!on && !out) say(`${name(p)} can talk now. Tap the microphone to answer`); q.tries = 0; q.bad = false; } if (!q.pc) connect(q); draw(); return true;
      }
      if (q) heard(q, m); return true;
    },
    close(l) { if (l === line) close(); },
    get state() { return { on, me, pub, out, vol, peers: [...peers.values()].map((q) => ({ p: q.p, on: q.on, up: q.up, mute: !!q.mute, bad: !!q.bad, out: !!q.out, volume: q.el?.volume, tries: q.tries, level: q.pc?.getReceivers()[0]?.getSynchronizationSources?.()[0]?.audioLevel, silent: q.el?.muted, played: q.el?.currentTime })) }; },
  };
}
