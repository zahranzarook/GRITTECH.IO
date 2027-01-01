// Short hits are made in code. The street (breeze, birds, tuk-tuks, voices) is recordings in snd/, loaded after the first tap.
import { makeBaila } from './baila.js';
let A, out, noise; export const snd = { on: true, life: null, birds: .26, hum: 0, voice: null };       // a ground can have its own mix: what is heard now and then, how loud the birds and the traffic are, a recording that never stops (bed: name and loudness), sounds to load for later (also), and a commentator
// inside a helmet there is no street: only your breath, the radio, a slow chord, and every knock comes dull through the suit
function space() {
  street = A.createGain(); street.gain.value = calm ? 0 : 1; street.connect(snd.g); load('cheer'); load('crack');
  const pad = A.createGain(), lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; pad.gain.value = .030; pad.connect(lp).connect(street); const C = [[73.42, 146.83, 220, 293.66, 369.99], [61.74, 123.47, 220, 293.66, 369.99], [98, 146.83, 196, 293.66, 493.88], [110, 164.81, 220, 277.18, 440]], V = C[0].flatMap((f, i) => [-1, 1].map(d => { const o = A.createOscillator(), g = A.createGain(); o.type = i ? 'sawtooth' : 'sine'; o.frequency.value = f; o.detune.value = d * 5; g.gain.value = i ? .34 : 1.6; o.connect(g).connect(pad); o.start(); return [o, i]; }));
  let c = 0; setInterval(() => { c = (c + 1) % 4; for (const [o, i] of V) o.frequency.setTargetAtTime(C[c][i], A.currentTime, 1.1); }, 9000);
  const on = () => A.state === 'running' && snd.on && !calm && !document.hidden, air = (t, f, d, v) => { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = .8; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d * .45); g.gain.linearRampToValueAtTime(.0001, t + d); s.connect(b).connect(g).connect(street); s.start(t, Math.random()); s.stop(t + d + .1); };
  const breathe = () => { if (on()) { const t = A.currentTime + .05; air(t, 1000, 1.2, .030); air(t + 1.6, 620, 1.5, .036); } setTimeout(breathe, 4600 + Math.random() * 1600); }; setTimeout(breathe, 1500);
  const beep = () => { if (on()) { const t = A.currentTime + .05, o = A.createOscillator(), g = A.createGain(); o.frequency.value = Math.random() < .5 ? 2525 : 2475; env(g, t, .005, .018, .24); o.connect(g).connect(street); o.start(t); o.stop(t + .3); air(t + .3, 1700, .7, .012); } setTimeout(beep, 14000 + Math.random() * 16000); }; setTimeout(beep, 5000);
}
export function unlock() {
  if (!A) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); out = A.createDynamicsCompressor(); const g = snd.g = A.createGain(); g.gain.value = snd.on ? .9 : 0; if (snd.space) { const q = A.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = 1500; out.connect(q).connect(g); } else out.connect(g); g.connect(A.destination);
    noise = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; snd.space ? space() : ambience(); }
  if (A.state !== 'running') A.resume?.();
}
let low = false; export function duck(b) { if (b !== low) dispatchEvent(new CustomEvent('voice:duck', { detail: low = b })); if (A && snd.on) snd.g.gain.setTargetAtTime(b ? .45 : .9, A.currentTime, .12); }      // a friend is talking
export const hush = b => { if (A) b ? A.suspend() : A.resume(); };      // app in the background, or an ad on screen
// calm: no birds, traffic, animals or shouting. In a match only the bat, the ball and the players' feet are left
let calm = false; const BARE = ['bat', 'edge', 'bounce', 'whoosh', 'tap', 'step', 'catch', 'throw', 'stumps', 'glass'];
export function quiet(b) { calm = b; if (A && street) street.gain.setTargetAtTime(b ? 0 : 1, A.currentTime, .08); }
export function mute(b) { snd.on = !b; if (A) snd.g.gain.setTargetAtTime(b ? 0 : .9, A.currentTime, .03); }
const env = (g, t, a, v, d) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function ns(t, { a = .002, d = .1, v = .3, f = 1000, q = 1, type = 'bandpass', to }) { const s = A.createBufferSource(); s.buffer = noise; s.loop = true; const b = A.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + a + d); b.Q.value = q; const g = A.createGain(); env(g, t, a, v, d); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + a + d + .05); }
function tone(t, { f = 440, to, a = .002, d = .1, v = .2, type = 'sine' }) { const o = A.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + a + d); const g = A.createGain(); env(g, t, a, v, d); o.connect(g).connect(out); o.start(t); o.stop(t + a + d + .05); }
// ---------- recordings
const NAMES = ['breeze', 'birds', 'koel', 'crow', ...(window.WORLD ? [] : ['tuktuk']), 'horn', 'bell', 'dog', 'cheer', 'crack', ...(window.CRICKET && !window.WORLD ? ['lorry'] : [])], clips = {}, MOVES = new Set(['tuktuk', 'bus', 'moto', 'car']); let street;
const load = n => fetch(`snd/${n}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => A.decodeAudioData(b, ok, no))).then(b => clips[n] = b).catch(() => { });
function clip(n, t, { v = 1, pan = 0, to, rate = 1, bus = out } = {}) {
  if (!clips[n]) return false; const s = A.createBufferSource(); s.buffer = clips[n]; s.playbackRate.value = rate; const g = A.createGain(); g.gain.value = v; let e = g;
  if (A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.setValueAtTime(pan, t); if (to !== undefined) p.pan.linearRampToValueAtTime(to, t + clips[n].duration / rate); g.connect(p); e = p; } s.connect(g); e.connect(bus); s.start(t); return true;
}
function loop(n, v) {       // fold the last second over the first, so the loop has no click or gap
  const b = clips[n]; if (!b) return; const r = b.sampleRate, d = b.getChannelData(0), s0 = r * .1 | 0, x = r | 0, len = d.length - 2 * s0 - x, o = A.createBuffer(1, len, r), q = o.getChannelData(0); for (let i = 0; i < len; i++) q[i] = d[s0 + i]; for (let i = 0; i < x; i++) { const k = i / x; q[i] = d[s0 + i] * Math.sqrt(k) + d[s0 + len + i] * Math.sqrt(1 - k); }
  const s = A.createBufferSource(); s.buffer = o; s.loop = true; const g = A.createGain(); g.gain.setValueAtTime(0, A.currentTime); g.gain.linearRampToValueAtTime(v, A.currentTime + 2); s.connect(g).connect(street); s.start(0, Math.random() * o.duration); return g;
}
// the city far away: a low rumble that comes and goes
function hum(v) { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(), o = A.createOscillator(), d = A.createGain(); s.buffer = noise; s.loop = true; b.type = 'lowpass'; b.frequency.value = 420; g.gain.value = v; o.frequency.value = .09; d.gain.value = v * .45; o.connect(d).connect(g.gain); s.connect(b).connect(g).connect(street); s.start(); o.start(); }
// the commentator on the loudspeaker: one recording holds all lines, snd.voice says where each begins and ends. He never talks over himself
let talkEnd = 0; const said = {};
export function comment(what, delay = 0, after = false) {       // after: say it when he has finished the line before
  const L = snd.voice?.[what], b = clips.commentary; if (!L || !b || !snd.on || calm || A.state !== 'running') return; let t = A.currentTime + delay; if (t < talkEnd) { if (!after) return; t = talkEnd + .25; }
  const q = L.length > 1 ? L.filter(l => l !== said[what]) : L, l = said[what] = q[Math.random() * q.length | 0], s = A.createBufferSource(), g = A.createGain(), d = l[1] - l[0]; s.buffer = b; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.42, t + .04); g.gain.setValueAtTime(.42, t + d - .25); g.gain.linearRampToValueAtTime(.0001, t + d); s.connect(g).connect(street); s.start(t, l[0], d); talkEnd = t + d;
}
async function ambience() {
  street = A.createGain(); street.gain.value = calm ? 0 : 1; street.connect(out); await Promise.all([...new Set([...NAMES, ...(snd.life || []), ...(snd.also || []), ...(snd.voice ? ['commentary'] : [])])].map(load)); const wind = loop('breeze', .06); loop('birds', snd.birds); if (snd.hum) hum(snd.hum); if (snd.bed) load(snd.bed[0]).then(() => loop(...snd.bed));
  const gust = () => { if (wind) wind.gain.setTargetAtTime(.03 + Math.random() * .06, A.currentTime, 1.8); setTimeout(gust, 3500 + Math.random() * 4000); }; setTimeout(gust, 3000);
  let last = ''; const life = () => { if (A.state === 'running' && snd.on && !calm && !document.hidden) { const side = Math.random() < .5 ? -1 : 1, all = (snd.life || ['koel', 'koel', 'tuktuk', 'tuktuk', 'crow', 'dog', 'horn']).filter(n => n !== last && clips[n]), n = last = all[Math.random() * all.length | 0], t = A.currentTime + .05;
      clip(n, t, { v: { koel: .26 * (snd.koel ?? 1), tuktuk: .42, crow: .22, bell: .10, dog: .16, horn: .10, bus: .34, toot: .13, moto: .16, car: .22 }[n], pan: MOVES.has(n) ? -side * .9 : side * (.3 + Math.random() * .5), to: MOVES.has(n) ? side * .9 : undefined, rate: .94 + Math.random() * .12, bus: street }); }
    setTimeout(life, (6500 + Math.random() * 8000) * (snd.often || 1)); }; setTimeout(life, 2500);
}
// a villager speaks. Tells back how loud every twentieth of a second is, so that the mouth can move with it. One voice at a time
let speaking = 0; export function speak(n, v, pan, on) {
  if (!A || !snd.on || calm || A.state !== 'running' || A.currentTime < speaking) return false; speaking = A.currentTime + 1;
  (clips[n] ? Promise.resolve() : load(n)).then(() => { const b = clips[n]; if (!b) { speaking = 0; return; } const d = b.getChannelData(0), k = b.sampleRate / 20 | 0, e = []; for (let i = 0; i < d.length; i += k) { let q = 0; for (let j = i; j < Math.min(d.length, i + k); j += 4) q = Math.max(q, Math.abs(d[j])); e.push(q); } speaking = A.currentTime + b.duration; clip(n, A.currentTime + .02, { v, pan }); on?.(e, b.duration); }); return true;
}
// the music on the bus. It waits for the first tap, like every other sound
let tape, riding = false; export function radioOn(b) { if (snd.radio === b) return; snd.radio = b; baila(riding); }      // the player's own radio is on: the driver stops his cassette
export function baila(b) { riding = b; b = b && !snd.radio; if (!A || !tape && !b) return; (tape ||= makeBaila(A, noise, out)).play(b); }
// a sound that belongs to somebody on the street
export const near = (n, v, pan = 0, to) => { if (A && street && snd.on && !calm && A.state === 'running') clip(n, A.currentTime + .03, { v, pan, to, rate: to === undefined ? .97 + Math.random() * .05 : 1, bus: street }); };
const vo = (t, f, d, v) => { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.35, t + d * .35); o.frequency.linearRampToValueAtTime(f * .95, t + d); const g = A.createGain(); env(g, t, d * .25, v, d * .75); for (const [F, q, k] of [[780, 7, 1], [1250, 9, .6]]) { const b = A.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = F * (1 + Math.random() * .1); b.Q.value = q; const h = A.createGain(); h.gain.value = k; o.connect(b).connect(h).connect(g); } g.connect(out); o.start(t); o.stop(t + d + .1); };
const S = {
  ufo: t => { for (const [f, d] of [[196, 0], [294, .05], [392, .1]]) { const o = A.createOscillator(), l = A.createOscillator(), k = A.createGain(), g = A.createGain(); o.frequency.setValueAtTime(f * .7, t); o.frequency.linearRampToValueAtTime(f * 1.25, t + 2.4); o.frequency.linearRampToValueAtTime(f * .8, t + 5); l.frequency.value = 6.5; k.gain.value = f * .05; l.connect(k).connect(o.frequency); env(g, t + d, 1.4, .045, 3.6); o.connect(g).connect(street); o.start(t); l.start(t); o.stop(t + 5.4); l.stop(t + 5.4); } },
  hiss: (t, k) => { ns(t, { f: 4200, to: 2200, q: .5, a: .02, d: .55, v: .16 * k }); ns(t + .1, { f: 900, q: 4, a: .05, d: .35, v: .05 * k }); },
  bus: (t, k) => { ns(t, { f: 130, to: 95, q: 1.2, a: 1.1, d: 1.9, v: .55 * k, type: 'lowpass' }); for (const f of [58, 87]) tone(t, { f: f * 1.15, to: f, a: 1.1, d: 1.9, v: .10 * k, type: 'sawtooth' }); ns(t + .2, { f: 1500, q: .6, a: .9, d: 1.4, v: .05 * k }); },
  bat: (t, k) => { clip('crack', t, { v: .9 * k, rate: .95 + Math.random() * .1 }); ns(t, { f: 1900, q: 1.2, d: .045, v: .5 * k }); tone(t, { f: 620, to: 310, d: .09, v: .35 * k, type: 'triangle' }); tone(t, { f: 1240, to: 900, d: .05, v: .10 * k, type: 'square' }); ns(t + .01, { f: 350, q: .7, d: .16, v: .22 * k }); },
  edge: t => { ns(t, { f: 3400, q: 3, d: .03, v: .5 }); tone(t, { f: 900, to: 600, d: .04, v: .2, type: 'triangle' }); },
  bounce: (t, k) => { tone(t, { f: 190, to: 85, d: .09, v: .5 * k }); ns(t, { f: 700, d: .05, v: .16 * k }); },
  whoosh: (t, k) => ns(t, { f: 500, to: 1700, q: .9, a: .05, d: .15, v: .20 * k }),
  scrape: (t, k) => { ns(t, { f: 2600, to: 3900, q: 1.6, a: .02, d: .13, v: .26 * k }); ns(t + .02, { f: 900, q: 2, a: .02, d: .10, v: .10 * k }); },
  echo: (t, k) => { for (let i = 0; i < 3; i++) vo(t + i * .34, 330 - i * 12, .42, .10 * k / (1 + i * 1.3)); },
  trumpet: (t, k) => { tone(t, { f: 330, to: 620, a: .10, d: .75, v: .13 * k, type: 'sawtooth' }); tone(t, { f: 334, to: 930, a: .12, d: .7, v: .07 * k, type: 'square' }); ns(t, { f: 1200, to: 2100, q: 2, a: .1, d: .8, v: .14 * k }); },
  tap: t => { tone(t, { f: 520, to: 760, d: .06, v: .16, type: 'triangle' }); },
  step: (t, k) => ns(t, { f: 420, q: .8, d: .05, v: .05 * k }),
  catch: t => { ns(t, { f: 900, q: .8, d: .06, v: .5 }); tone(t, { f: 240, to: 130, d: .08, v: .4 }); },
  throw: t => ns(t, { f: 900, to: 400, a: .03, d: .14, v: .12 }),
  stumps: t => { for (let i = 0; i < 7; i++) { const u = t + i * .035 + Math.random() * .02; tone(u, { f: 700 + Math.random() * 900, d: .07, v: .3 / (1 + i * .3), type: 'triangle' }); ns(u, { f: 2200, q: 3, d: .03, v: .25 / (1 + i * .4) }); } },
  cheer: (t, k) => { if (clip('cheer', t, { v: .25 + .55 * k, rate: .96 + Math.random() * .1 })) { if (k > .8) clip('cheer', t + .35, { v: .35, rate: .86, pan: .4 }); return; } ns(t, { f: 1100, q: .5, a: .22, d: 1.9 * k, v: .30 * k }); for (let i = 0; i < 9 * k; i++) vo(t + Math.random() * .5, 170 + Math.random() * 230, .6 + Math.random() * .9, .055); for (let i = 0; i < 40 * k; i++) ns(t + .25 + Math.random() * 1.8, { f: 1300 + Math.random() * 900, q: 1.5, d: .02, v: .07 }); },
  howzat: t => { for (let i = 0; i < 6; i++) { const f = 220 + i * 31, o = t + Math.random() * .06; vo(o, f, .28, .07); vo(o + .27, f * 1.35, .55, .08); } },
  glass: t => { for (let i = 0; i < 16; i++) tone(t + Math.random() * .4, { f: 2600 + Math.random() * 4200, d: .10 + Math.random() * .12, v: .06 }); ns(t, { f: 5200, q: .8, d: .22, v: .4 }); },
  horn: t => clip('horn', t, { v: .4, pan: -.4 }), dog: t => clip('dog', t, { v: .45, pan: .3 }), tuktuk: t => clip('tuktuk', t, { v: .6, pan: -.8, to: .8 }),
  bell: t => { if (clip('bell', t, { v: .55 })) return; for (let i = 0; i < 6; i++) for (const [f, v] of [[2090, .10], [3140, .05], [5230, .03]]) tone(t + i * .13, { f: f * (i % 2 ? 1 : 1.02), d: .28, v }); },
  ping: t => [[0, 988], [.13, 1319], [.55, 988], [.68, 1319]].forEach(([d, f]) => { tone(t + d, { f, d: .22, v: .22, type: 'triangle' }); tone(t + d, { f: f * 2, d: .12, v: .05 }); }),
  splash: (t, k) => { ns(t, { f: 1400, to: 380, q: .5, a: .01, d: .55, v: .5 * k, type: 'lowpass' }); ns(t + .04, { f: 3800, q: .6, d: .35, v: .16 * k }); for (let i = 0; i < 5; i++) tone(t + .15 + Math.random() * .4, { f: 500 + Math.random() * 700, to: 1100, d: .06, v: .05 * k }); },
  paddle: (t, k) => { ns(t, { f: 700, to: 420, q: .7, a: .06, d: .28, v: .14 * k }); tone(t + .1, { f: 420, to: 760, d: .06, v: .035 * k }); },
  ring: t => { for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) for (const [f, v] of [[2350, .07], [3710, .035]]) tone(t + j * .24 + i * .035, { f, d: .16, v }); },
  pluck: t => { ns(t, { f: 2600, q: .8, d: .07, v: .22 }); tone(t + .02, { f: 380, to: 640, d: .09, v: .22, type: 'triangle' }); },
  coin: t => { tone(t, { f: 988, d: .09, v: .15, type: 'triangle' }); tone(t + .08, { f: 1319, d: .3, v: .17, type: 'triangle' }); },
  count: t => tone(t, { f: 440, d: .16, v: .22, type: 'square' }), go: t => tone(t, { f: 880, d: .45, v: .22, type: 'square' }),
  chain: (t, k) => ns(t, { f: 3000, q: 4, d: .018, v: .035 * k }), rustle: t => { for (let i = 0; i < 5; i++) ns(t + i * .05, { f: 2200 + Math.random() * 1800, q: .7, a: .02, d: .09, v: .09 }); },
  boom: t => { tone(t, { f: 130, to: 40, d: .5, v: .7 }); ns(t, { f: 300, to: 90, q: .6, d: .4, v: .35, type: 'lowpass' }); tone(t, { f: 392, to: 392, d: .5, v: .12, type: 'sawtooth' }); tone(t, { f: 587, to: 587, d: .5, v: .10, type: 'sawtooth' }); },
  run: t => { tone(t, { f: 660, d: .06, v: .15, type: 'square' }); tone(t + .07, { f: 880, d: .08, v: .15, type: 'square' }); },
  win: t => [523, 659, 784, 1047].forEach((f, i) => tone(t + i * .12, { f, d: .3, v: .22, type: 'triangle' })),
  lose: t => [440, 392, 330].forEach((f, i) => tone(t + i * .18, { f, d: .35, v: .2, type: 'triangle' })),
};
export const play = (n, k = 1, delay = 0) => { if (calm && !BARE.includes(n)) return; if (A && snd.on && A.state === 'running') S[n](A.currentTime + delay, k); };
export const _test = { clips, get ctx() { return A; } };
