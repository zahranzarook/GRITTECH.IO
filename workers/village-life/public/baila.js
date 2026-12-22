// The bus driver's cassette: an original baila tune in 6/8, played live by the browser. No recording, so nothing to load.
// Sixteen bars: a verse and a chorus, then round again. One step is an eighth note, six steps are a bar.
const STEP = 60 / 128 / 3, hz = (m) => 440 * 2 ** ((m - 69) / 12);
const BARS = ['C', 'C', 'F', 'G', 'C', 'F', 'G', 'C', 'F', 'C', 'G', 'C', 'F', 'C', 'G', 'C'], ROOT = { C: 36, F: 41, G: 43 }, CH = { C: [60, 64, 67], F: [60, 65, 69], G: [59, 62, 67] };
// notes of the tune, a dot is a rest and a dash holds the note
const TUNE = `67 . 67 72 - 72 | 76 - 74 72 - 67 | 69 . 69 72 - 69 | 71 - 72 74 - . | 76 . 76 76 74 72 | 77 - 76 74 - 72 | 71 - 74 71 69 67 | 72 - - 72 . .
  | 81 - 81 81 79 77 | 79 - 76 72 - . | 74 - 74 77 76 74 | 76 - - 79 . . | 81 - 81 81 79 77 | 79 - 76 72 - 76 | 74 - 77 76 74 71 | 72 - - 72 . 72`.split(/[\s|]+/).filter(Boolean);
const LEN = BARS.length * 6;

export function makeBaila(A, noise, out) {
  const bus = A.createGain(), tin = A.createBiquadFilter(), low = A.createBiquadFilter(); bus.gain.value = 0; tin.type = 'lowpass'; tin.frequency.value = 5200; low.type = 'highpass'; low.frequency.value = 95; bus.connect(low).connect(tin).connect(out);
  let on = false, n = 0, at = 0, timer = 0;
  const env = (t, v, a, d) => { const g = A.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(bus); return g; };
  const osc = (t, type, f, g, end, to, det = 0) => { const o = A.createOscillator(); o.type = type; o.detune.value = det; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + .09); o.connect(g); o.start(t); o.stop(end); };
  const drum = (t, f, v, d) => osc(t, 'sine', f * 1.5, env(t, v, .002, d), t + d + .05, f);
  const hiss = (t, f, q, v, d) => { const s = A.createBufferSource(), b = A.createBiquadFilter(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(env(t, v, .001, d)); s.start(t, Math.random()); s.stop(t + d + .05); };
  // the accordion holds its note and shakes a little; the second voice sings a third below in the chorus
  const reed = (t, m, d, v) => { const g = A.createGain(), f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .025); g.gain.setValueAtTime(v * .8, t + Math.max(.03, d - .05)); g.gain.linearRampToValueAtTime(.0001, t + d); f.connect(g).connect(bus); osc(t, 'sawtooth', hz(m), f, t + d + .02, 0, -7); osc(t, 'square', hz(m), f, t + d + .02, 0, 7); };
  const pluck = (t, m, v) => { const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3400, t); f.frequency.exponentialRampToValueAtTime(500, t + .16); f.connect(env(t, v, .002, .2)); osc(t, 'sawtooth', hz(m), f, t + .26); };
  function step(k, t) {
    const i = k % 6, bar = k / 6 | 0, c = BARS[bar], chorus = bar > 7;
    if (i === 0 || i === 3) drum(t, 62, i ? .32 : .5, .13); if (i === 2 || i === 5) drum(t, 208, .26, .08); if (i === 4) drum(t, 150, .26, .12); if (i === 1 && bar % 2) drum(t, 240, .16, .06); if (bar % 4 === 3 && i > 2) drum(t + STEP / 2, 180 + i * 22, .2, .07);
    hiss(t, 7600, 1.2, i % 3 ? .05 : .1, .035); if (chorus && i === 3) for (const u of [0, .012, .021]) hiss(t + u, 1500, 1.4, .2, .06);
    if (i === 0) osc(t, 'triangle', hz(ROOT[c]), env(t, .5, .005, .36), t + .5); if (i === 3) osc(t, 'triangle', hz(ROOT[c] + 7), env(t, .38, .005, .2), t + .3); if (i === 5) osc(t, 'triangle', hz(ROOT[c] + 12), env(t, .26, .005, .1), t + .2);
    if (i === 2 || i === 3 || i === 5) CH[c].forEach((m, j) => pluck(t + j * .007, m, .085));
    const m = TUNE[k]; if (m !== '.' && m !== '-') { let d = 1; while (TUNE[k + d] === '-') d++; reed(t, +m, d * STEP * .94, .075); if (chorus) reed(t, +m - (['F', 'G'].includes(c) ? 4 : 3), d * STEP * .94, .035); }
  }
  const pump = () => { while (at < A.currentTime + .35) { step(n, at); n = (n + 1) % LEN; at += STEP; } };
  return {
    get on() { return on; }, LEN, STEP, step, bus,
    play(b) { if (b === on) return; on = b; clearInterval(timer); bus.gain.setTargetAtTime(b ? .5 : 0, A.currentTime, b ? .25 : .35); if (b) { n = 0; at = A.currentTime + .1; pump(); timer = setInterval(() => { if (A.state === 'running') pump(); }, 120); } },
  };
}
