// How the ball moves. Real values: a cricket ball weighs as much as the air holds it back at 123 km/h (Rod Cross, University
// of Sydney), spin bends its path (Magnus), and where it lands the ground grips it, takes pace off and turns the spin into sideways speed.
export const G = 9.8, STEP = 1 / 120, BALL_R = .06;
const AIR = G / 34.2 ** 2, GRIP = .5, ROLL = 2.7;

// b: p, v, bounces, rest (how lively the bounce is), u (speed of the ball's surface from its spin, a vector along the axis), side (swing before it lands), wind (only on the famous grounds).
// plain: the simpler ball of older versions, kept for a friend whose phone still has one, and for throws
export function stepBall(b, dt = STEP) {
  const v = b.v, u = b.u;
  if (!b.plain && !b.g) {
    // wind (metres a second) moves the air itself; near the ground there is less of it
    const w = b.wind, h = w ? Math.min(1, .3 + b.p.y / 7) : 0, rx = w ? v.x - w.x * h : v.x, rz = w ? v.z - w.z * h : v.z;
    const s = Math.sqrt(rx * rx + v.y * v.y + rz * rz), k = AIR * s; let ax = -k * rx, ay = -k * v.y, az = -k * rz;
    if (u) { ax += AIR * (u.y * v.z - u.z * v.y); ay += AIR * (u.z * v.x - u.x * v.z); az += AIR * (u.x * v.y - u.y * v.x); }
    if (b.side && !b.bounces) ax += b.side;
    v.x += ax * dt; v.y += ay * dt; v.z += az * dt;
  }
  v.y -= (b.g || G) * dt; b.p.x += v.x * dt; b.p.y += v.y * dt; b.p.z += v.z * dt; if (b.box) nets(b, b.box);
  if (b.p.y >= BALL_R || v.y >= 0) return;
  b.p.y = BALL_R;
  if (v.y < -1) {
    const e = b.rest ?? .56, push = GRIP * (1 + e) * -v.y; v.y *= -e; b.bounces++;
    if (b.plain) { v.x *= .80; v.z *= .80; return; }
    // the ground pulls at the skin of the ball until it stops slipping, or until the bounce is over
    const sx = v.x + (u?.z ?? 0), sz = v.z - (u?.x ?? 0), s = Math.sqrt(sx * sx + sz * sz), j = s > 0 ? Math.min(push, s * 2 / 7) / s : 0, dx = -sx * j, dz = -sz * j;
    v.x += dx; v.z += dz; if (u) { u.x -= 2.5 * dz; u.z += 2.5 * dx; u.y *= .7; }
  } else { v.y = 0; const s = Math.sqrt(v.x * v.x + v.z * v.z), k = s > 0 ? Math.max(0, s - ROLL * dt) / s : 0; v.x *= k; v.z *= k; }
}

// indoor cricket: the ball comes back off the nets, with less pace. b.net: what it hit first. 1 a side net near the batter, 2 one further away,
// 3 a side net and then the one behind the bowler, 4 straight into that one. The roof and the net behind the batter give nothing
function nets(b, q) {
  const v = b.v, p = b.p, x = q.x - BALL_R, z0 = q.z0 + BALL_R, z1 = q.z1 - BALL_R, h = q.h - BALL_R;
  if (Math.abs(p.x) > x) { p.x = Math.sign(p.x) * x; if (v.x * p.x > 0) { v.x *= -.34; v.z *= .78; v.y *= .8; } if (!b.net) b.net = p.z > -9.5 ? 1 : 2; }
  if (p.z < z0) { p.z = z0; if (v.z < 0) { v.z *= -.34; v.x *= .78; v.y *= .8; } b.net = b.net ? b.net < 3 ? 3 : b.net : 4; }
  if (p.z > z1) { p.z = z1; if (v.z > 0) { v.z *= -.30; v.x *= .75; v.y *= .8; } }
  if (p.y > h) { p.y = h; if (v.y > 0) v.y *= -.3; v.x *= .8; v.z *= .8; }
}

const vec = (x, y, z) => ({ x, y, z });
// a ball bowled from p0 at speed sp that lands on (bx, bz). turn: how fast the skin spins sideways (+ turns to the right after it lands),
// top: spin forwards (- backwards), side: swing. Gives at(t) and cross(z), both counted from the hand
export function delivery({ p0, sp, bx, bz, turn = 0, top = 0, side = 0, rest = .58, wind }) {
  const ball = (vx, vy) => ({ p: vec(p0.x, p0.y, p0.z), v: vec(vx, vy, sp), u: vec(top, -.5 * turn, -turn), side, rest, wind, bounces: 0 });
  let T = (bz - p0.z) / sp, vx = (bx - p0.x) / T, vy = (BALL_R - p0.y) / T + .5 * G * T;
  for (let n = 0; n < 9; n++) {
    const b = ball(vx, vy); let i = 0, q; do { q = [b.p.x, b.p.y, b.p.z]; stepBall(b); i++; } while (!b.bounces && i < 400);
    const f = b.v.y > 0 ? (q[1] - BALL_R) / Math.max(1e-6, STEP * b.v.y / rest) : 1, x = q[0] + (b.p.x - q[0]) * Math.min(1, f), z = q[2] + (b.p.z - q[2]) * Math.min(1, f); T = (i - 1 + Math.min(1, f)) * STEP;
    vx += (bx - x) / T; vy += (bz - z) / sp * (b.v.y / rest) / T;
  }
  const b = ball(vx, vy), path = [[b.p.x, b.p.y, b.p.z, vx, vy, sp]]; let land = 0;
  while (path.length < 480 && b.p.z < 3) { stepBall(b); path.push([b.p.x, b.p.y, b.p.z, b.v.x, b.v.y, b.v.z]); if (b.bounces && !land) land = (path.length - 1) * STEP; }
  const at = t => { const k = Math.min(path.length - 1.001, Math.max(0, t / STEP)), i = k | 0, f = k - i; return path[i].map((q, n) => q + (path[i + 1][n] - q) * f); };
  return { land, at, cross(z) { let i = 1; while (i < path.length - 1 && path[i][2] < z) i++; const t = (i - 1 + Math.min(1, Math.max(0, (z - path[i - 1][2]) / (path[i][2] - path[i - 1][2] || 1)))) * STEP, q = at(t); return { t, x: q[0], y: q[1] }; } };
}

// spin off the bat: a lofted ball spins backwards and hangs, a driven one rolls over, and hits square of the wicket curl
export function batSpin(v) {
  const h = Math.hypot(v.x, v.z) || 1, dx = v.x / h, dz = v.z / h, s = v.y / h > .12 ? -3.5 : 2; return vec(dz * s, -1.5 * dx, -dx * s);
}
// the speed a ball needs off the bat to come down so many metres away
export function carry(far, up, a = 0, g = 0) {
  let sp = Math.sqrt(far * (g || G) / Math.sin(2 * up)) * 1.08;
  for (let n = 0; n < 6; n++) {
    const h = Math.cos(up) * sp, b = { p: vec(0, .5, 0), v: vec(Math.sin(a) * h, Math.sin(up) * sp, -Math.cos(a) * h), g, bounces: 0 }; b.u = batSpin(b.v);
    for (let i = 0; i < 2400 && !b.bounces; i++) stepBall(b); sp *= Math.sqrt(far / Math.max(1, Math.hypot(b.p.x, b.p.z)));
  }
  return sp;
}
// what the ball's own pace adds: bat and ball meet, and a fifth of the pace comes back (collision efficiency .2)
export const pace = (sp, usual = 11.5) => .2 * (sp - usual);
