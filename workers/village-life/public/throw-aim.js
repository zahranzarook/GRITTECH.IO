// Throw and catch: where a ball goes for a hand, a strength and a turn, and whether a friend gets to it.
// Nothing here draws. The arrow on the screen, the green part of the strength bar and the real ball all use the same sums.
export const G = 9.8, DT = 1 / 60, RMIN = 3, RMAX = 30, CATCH_Y = 1.35;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// the dial under the left thumb, in degrees: 72 over the head, 18 from the side, -32 from below
export const HAND = { over: 72, side: 18, below: -32 }, HAND_MIN = -42, HAND_MAX = 82;
export const nearest = (a) => a > 45 ? 'over' : a > -7 ? 'side' : 'below';
export function arm(a) {
  const k = a >= HAND.side ? clamp((a - HAND.side) / (HAND.over - HAND.side), 0, 1) : clamp((HAND.side - a) / (HAND.side - HAND.below), 0, 1), up = a >= HAND.side;
  return { up: lerp(16, up ? 32 : 54, k) * Math.PI / 180, y: lerp(1.15, up ? 1.95 : .8, k), x: lerp(.62, up ? .22 : .34, k), z: .32, bow: .17 * clamp(1 - k * 1.1, 0, 1) };       // bow: how far a ball from the side swings out, as a part of its way
}
export const rangeOf = (s) => RMIN + (RMAX - RMIN) * clamp(s, 0, 1) ** 1.3;
// me: { x, z }, aim: the spot on the ground the throw is meant for, turn: radians to the right. Gives back at(t) => [x, y, z]
export function flight(me, aim, hand, s, turn = 0) {
  const A = arm(hand), d0 = Math.hypot(aim.x - me.x, aim.z - me.z) || 1, fx = (aim.x - me.x) / d0, fz = (aim.z - me.z) / d0, rx = -fz, rz = fx;      // r: to the right of the thrower
  const ox = me.x + fx * A.z + rx * A.x, oz = me.z + fz * A.z + rz * A.x, h = Math.atan2(aim.x - ox, aim.z - oz) - turn, ux = Math.sin(h), uz = Math.cos(h), qx = -uz, qz = ux;
  const R = rangeOf(s), c = Math.cos(A.up), v = Math.sqrt(G * R * R / (2 * c * c * Math.max(.2, R * Math.tan(A.up) + A.y - CATCH_Y))), vx = v * c, vy = v * Math.sin(A.up), T = R / vx, land = (vy + Math.sqrt(vy * vy + 2 * G * (A.y - .06))) / G;
  return { T, land, vx, vy, from: [ox, A.y, oz], dir: [ux, uz], at(t) { const q = t / T, w = A.bow * R * 4 * q * (1 - q), l = vx * t; return [ox + ux * l + qx * w, A.y + vy * t - G / 2 * t * t, oz + uz * l + qz * w]; } };
}
// things in the way: { line: [x1, z1, x2, z2], low, high } washing on a line, { x, z, r, crown: [y, r] } a tree
export function hits(p, blocks) {
  for (const b of blocks) {
    if (b.line) { const [a, c, d, e] = b.line, l = Math.hypot(d - a, e - c), ux = (d - a) / l, uz = (e - c) / l, s = (p[0] - a) * ux + (p[2] - c) * uz, n = Math.abs((p[0] - a) * -uz + (p[2] - c) * ux); if (s > -.08 && s < l + .08 && n < .22 && p[1] > b.low - .08 && p[1] < b.high + .08) return b; }
    else { const r = Math.hypot(p[0] - b.x, p[2] - b.z); if (r < b.r + .08 && p[1] < b.crown[0] + .3) return b; if (Math.hypot(r, (p[1] - b.crown[0] - b.crown[1] * .75) * 1.2) < b.crown[1]) return b; }
  }
  return null;
}
// the whole throw ahead of time. reach: how far the friend can run and stretch. friend: { x, z }
export function plan(me, aim, friend, hand, s, turn, blocks, reach) {
  const f = flight(me, aim, hand, s, turn); let best = null, hit = null, t = 0;
  for (; t < f.land; t += DT) {
    const p = f.at(t); if (hits(p, blocks)) { hit = { t, p }; break; }
    if (p[1] < .3 || p[1] > 2.25 || t < .25) continue; const need = Math.hypot(p[0] - friend.x, p[2] - friend.z), can = .35 + Math.min(reach, Math.max(0, t - .12) * 3.6), cost = need + Math.abs(p[1] - CATCH_Y) * .35;
    if (need <= can && (!best || cost < best.cost)) best = { t, p, cost, need };
  }
  const end = f.at(Math.min(t, f.land)), along = (end[0] - f.from[0]) * f.dir[0] + (end[2] - f.from[2]) * f.dir[1], far = Math.hypot(friend.x - f.from[0], friend.z - f.from[2]);
  return { f, caught: best && (!hit || best.t < hit.t) ? best : null, hit, end, miss: along < far - .9 ? 'short' : along > far + 1.6 ? 'long' : 'wide' };
}
// from which strength to which one the friend catches it. null: this hand or this turn can not do it
export function green(me, aim, friend, hand, turn, blocks, reach) {
  let lo = null, hi = null; for (let i = 2; i <= 50; i++) { const s = i / 50; if (plan(me, aim, friend, hand, s, turn, blocks, reach).caught) { lo ??= s; hi = s; } else if (lo !== null) break; } return lo === null ? null : [lo - .01, hi + .01];
}
// the challenges: something to hit instead of a friend. g: { x, z, kind: tree | tins | pot | basket }
const ON = { tree: (r, y) => r < .5 && y < 2.8 || Math.hypot(r, (y - 3.5) * 1.2) < 1.5, tins: (r, y) => r < .55 && y > .6 && y < 1.95, pot: (r, y) => Math.hypot(r, y - 1.95) < .52, basket: (r, y) => r < .8 && y < .5 };
export function shoot(me, g, hand, s, turn) {
  const f = flight(me, g, hand, s, turn); let t = 0, near = 9; for (; t < f.land; t += DT) { const p = f.at(t), r = Math.hypot(p[0] - g.x, p[2] - g.z); if (ON[g.kind](r, p[1])) return { f, caught: { t, p }, hit: null, end: p }; near = Math.min(near, r); }
  const end = f.at(f.land), D = Math.hypot(g.x - f.from[0], g.z - f.from[2]), along = (end[0] - f.from[0]) * f.dir[0] + (end[2] - f.from[2]) * f.dir[1]; return { f, caught: null, hit: null, end, miss: near < 1.3 ? 'close' : along < D ? 'short' : along > D + 2 ? 'long' : 'wide' };
}
export function greenShot(me, g, hand, turn) {
  let best = null, lo = null; for (let i = 4; i <= 101; i++) { const s = i / 100, ok = i < 101 && shoot(me, g, hand, s, turn).caught; if (ok) lo ??= s; else if (lo !== null) { const w = s - .01 - lo; if (!best || w > best[1] - best[0]) best = [lo, s - .01]; lo = null; } } return best && [best[0] - .005, best[1] + .005];
}
