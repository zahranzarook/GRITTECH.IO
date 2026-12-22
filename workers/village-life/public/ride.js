// Things that happen on the way, so that a ride is never empty: coins, jumps, a dog that gives chase, close shaves with the traffic.
import * as T from './things.js';
import * as G from './map.js';
import { solid, Kit } from './kit.js';
import { play } from './audio.js';
import { along, length } from './nav.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot;
export function makeRide(c) {
  const { S, P, dog, have, toast, hud, traffic } = c, coins = []; let wait = 2.5, turn = 0, run = 0, runT = 0, near = 0, ramp = null, chase = 0;
  { const k = new Kit(); k.tube([0, 0, -.045], [0, 0, .045], .30, .30, '#ffc61e', { seg: 18 }); k.tube([0, 0, -.06], [0, 0, .06], .19, .19, '#ffe27a', { seg: 14 }); for (let i = 0; i < 18; i++) { const g = solid(S, k); g.visible = false; coins.push({ g, on: false }); } }
  const wood = (() => { const k = new Kit(); k.box(0, .46, 0, 1.9, .10, 2.7, '#e0a458', { rx: -.34 }); for (const [z, y] of [[-.8, .20], [0, .48], [.8, .76]]) k.box(0, y + .045, z, 1.92, .05, .34, '#ee4630', { rx: -.34, line: false }); for (const s of [-.75, .75]) { k.box(s, .42, 1.1, .16, .84, .16, '#8a5630'); k.box(s, .2, .2, .14, .4, .14, '#8a5630'); } k.box(0, .3, 1.12, 1.5, .12, .08, '#8a5630'); const g = solid(S, k); g.visible = false; return g; })();
  const coin = (a, y) => { const q = coins.find(q => !q.on); if (!q) return; q.on = true; q.t = 0; q.g.visible = true; q.g.position.set(a.x, Math.max(0, G.floorAt(a.x, a.z)) + y, a.z); };
  const earn = (n, t, s) => { have.rs += n; hud(); toast(t, (s ? s + ' ' : '') + '+Rs ' + n, 'good'); play('coin'); };
  const X = {
    get ramp() { return ramp; }, get chase() { return chase; }, coins,
    body: () => ramp ? [{ x: ramp.x, z: ramp.z, l: 2.6, w: 1.9 }] : [],
    clear() { for (const q of coins) { q.on = false; q.g.visible = false; } ramp = null; wood.visible = false; chase = 0; wait = 2.5; },
    make(kind, path) {
      const L = length(path), at = (d, s) => along(path, d, s), straight = d => L > d + 16 && Math.abs(wrap(at(d + 8).h - at(d - 9).h)) < .3 && !G.inBridge(at(d).x, at(d).z, 7); let D = 0; if (kind === 'ramp') { for (let d = 28; d < 72 && !D; d += 4) if (straight(d)) D = d; if (!D || ramp) { kind = 'coins'; turn--; } } if (kind === 'dog' && L < 60) kind = 'coins';
      if (kind === 'coins') { if (L < 34) return; const f = turn % 2 ? 1 : -1; for (let i = 0; i < 7 && 20 + i * 2.4 < L - 4; i++) coin(at(20 + i * 2.4, 1.2 + f * Math.sin(i * .9) * 1.0), .75); }
      if (kind === 'ramp') { const a = at(D, 1.3); ramp = { ...a, t: 0 }; wood.visible = true; wood.position.set(a.x, 0, a.z); wood.rotation.y = a.h; for (let i = 0; i < 4; i++) coin(at(D - 11 + i * 2.4, 1.3), .75); for (let i = 0; i < 3; i++) coin(at(D + 4.5 + i * 2.6, 1.3), 2.2 - Math.abs(i - 1) * .3); }
      if (kind === 'dog') { chase = 8; dog.pos.set(P.x - Math.sin(P.h) * 10 + Math.cos(P.h) * 1.5, 0, P.z - Math.cos(P.h) * 10 - Math.sin(P.h) * 1.5); dog.h = P.h; play('dog', 1); toast('A dog!', 'Sprint! Do not let it catch you'); }
    },
    step(dt, path) {
      const on = P.mode === 'bike' || P.mode === 'tuk'; near -= dt; runT -= dt; if (runT < 0) run = 0;
      for (const q of coins) if (q.on) { q.t += dt; q.g.rotation.y += dt * 3.4; const d = hyp(q.g.position.x - P.x, q.g.position.z - P.z); if (d < (P.mode === 'tuk' ? 1.9 : 1.25) && Math.abs(q.g.position.y - P.y - .8) < 1.5) { q.on = false; q.g.visible = false; run++; runT = 2.5; have.rs += 2; hud(); play('coin', 1 + run * .06); T.puff(q.g.position.x, q.g.position.y, q.g.position.z, 5, ['#ffc61e', '#fff4b0'], { sp: 1.6, up: 1.6, s: .05, g: 3, l: .5 }); if (run === 7) { earn(10, 'All seven!'); run = 0; } } else if (q.t > 25 || d > 80) { q.on = false; q.g.visible = false; } }
      if (ramp) { ramp.t += dt; const dx = P.x - ramp.x, dz = P.z - ramp.z, f = dx * Math.sin(ramp.h) + dz * Math.cos(ramp.h), u = dx * Math.cos(ramp.h) - dz * Math.sin(ramp.h); if (P.mode === 'bike' && !P.fly && Math.abs(u) < 1.35 && f > -1.2 && f < 1.2 && P.sp > 3.5 && Math.abs(wrap(P.h - ramp.h)) < .8) c.jump(); if (ramp.t > 18 || !P.fly && (f > 14 || hyp(dx, dz) > 80)) { ramp = null; wood.visible = false; } }
      if (chase > 0) { chase -= dt; const d = hyp(dog.pos.x - P.x, dog.pos.z - P.z); X.bark = (X.bark ?? 0) - dt; if (X.bark < 0) { X.bark = 1.7; play('dog', Math.min(1, 6 / (d + 1))); } if (P.mode !== 'bike') chase = 0; else if (d < 1.5) { chase = 0; P.sp *= .35; toast('Got your heel!', 'Only a little nip'); play('lose'); T.puff(P.x, .4, P.z, 8, '#e6dcc4', { sp: 1.2, up: 1.2, s: .07, g: 1 }); } else if (chase <= 0) earn(10, 'You got away!'); }
      if (!on || !path || P.sp < 3.5) return;
      if (near < 0 && P.sp > 6) for (const b of traffic.list) { if (b.off || b.type === 'cycle') continue; const dx = P.x - b.pos.x, dz = P.z - b.pos.z, f = dx * Math.sin(b.h) + dz * Math.cos(b.h), u = Math.abs(dx * Math.cos(b.h) - dz * Math.sin(b.h)) - b.wid / 2; if (Math.abs(f) < b.len / 2 && u > .2 && u < 1.15) { near = 7; earn(5, 'Close one!'); play('horn', .6); break; } }
      if ((wait -= dt) < 0 && !coins.some(q => q.on) && !ramp && chase <= 0) { wait = 4.5; X.make(P.mode === 'tuk' ? 'coins' : ['ramp', 'coins', 'ramp', 'dog', 'ramp', 'coins'][(turn % 6 + 6) % 6], path); turn++; }
    },
  }; return X;
}
