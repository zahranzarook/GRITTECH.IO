// Buses, tuk-tuks and bicycles that go along the roads by themselves, on the left, keep their distance and stop at the halts.
import * as THREE from './three.module.min.js';
import { solid, sign } from './kit.js';
import * as G from './map.js';
import { busKit, busWheel } from './things.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), lerp = (a, b, k) => a + (b - a) * k, ex = (dt, k) => 1 - Math.exp(-dt * k);
export function road(pts) {
  const n = pts.length, step = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), len = n * step, p = i => pts[((i % n) + n) % n];
  const near = (x, z) => { let m = 1e9, k = 0; for (let i = 0; i < n; i++) { const d = (pts[i][0] - x) ** 2 + (pts[i][1] - z) ** 2; if (d < m) { m = d; k = i; } } return [k, Math.sqrt(m)]; };
  const R = { n, step, len, near, halts: { 1: [], [-1]: [] }, at(s, side, dir = 1) { const u = (dir > 0 ? s : len - s) / step, i = Math.floor(u), f = u - i, a = p(i), b = p(i + 1), h = Math.atan2(b[0] - a[0], b[1] - a[1]) + (dir > 0 ? 0 : Math.PI); return { x: lerp(a[0], b[0], f) + Math.cos(h) * side, z: lerp(a[1], b[1], f) - Math.sin(h) * side, h }; } };
  for (const H of G.HALTS) { const [k, d] = near(H.x, H.z); if (d < 5) { R.halts[1].push({ s: k * step, H }); R.halts[-1].push({ s: len - k * step, H }); } } return R;
}
// A round trip made of pieces of roads: each piece runs along a road from the spot nearest to one point to the spot nearest to the other.
function trip(...legs) {
  const near = (a, x, z) => a.reduce((m, p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1], P = [];
  for (const [l, x0, z0, x1, z1] of legs) { const ring = l === G.LOOP || l === G.HIGH, n = l.length, a = near(l, x0, z0), b = near(l, x1, z1); let d = b - a; if (ring && Math.abs(d) > n / 2) d -= Math.sign(d) * n; const s = Math.sign(d), c = Math.min(6, Math.abs(d) / 4 | 0); for (let i = c; i <= Math.abs(d) - c; i += 3) P.push(l[((a + i * s) % n + n) % n]); }
  const c = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal'), n = Math.round(c.getLength() / 1.5), q = c.getSpacedPoints(n).map(p => [p.x, p.z]); q.pop(); return q;
}
// the village bus: out to the town, back through the coconut estate and past the lake; the other one goes to the brick makers and the paddy country
const WEST = () => trip([G.LINKS[0], -10, 62, -10, 426], [G.HIGH, -10, 430, -215, 420], [G.TRACKS[2], -215, 420, -270, 58], [G.LINKS[1], -270, 58, -84, 58], [G.LOOP, -84, 58, -10, 62]);
const EAST = () => trip([G.LINKS[0], -10, 62, 18, 262], [G.TRACKS[0], 18, 262, 250, 236], [G.TRACKS[1], 250, 236, 275, 6], [G.LINKS[3], 275, 6, 119, 18], [G.LOOP, 119, 18, -10, 62]);
export const DEST = [['ගම - නගරය', '7'], ['කොළඹ - නුවර', '1'], ['නගරය - වැව', '15'], ['මාතර - ගාල්ල', '32'], ['ගම - කුඹුරුගම', '9']];
export class Traffic {
  constructor(S, hooks) { this.S = S; this.hooks = hooks; this.list = []; this.HIGH = road(G.HIGH); this.LOOP = road(G.LOOP); this.ROUTE = road(WEST()); this.EAST = road(EAST()); this.kits = {}; }
  bus(rd, dir, s, st, dest) {
    const S = this.S, g = solid(S, this.kits[st] ||= busKit(st)), wk = this.kits.w ||= busWheel(), w = []; for (const z of [2.45, -2.45]) for (const x of [-1.08, 1.08]) { const q = solid(S, wk); S.remove(q); q.position.set(x, .47, z); g.add(q); w.push(q); }
    const [t, no] = DEST[dest], put = (m, x, y, z, ry) => { m.position.set(x, y, z); m.rotation.y = ry; g.add(m); }; const D = () => sign(2.0, .30, 640, (x, W, H) => { x.fillStyle = '#14202c'; x.fillRect(0, 0, W, H); x.textBaseline = 'middle'; x.fillStyle = '#ffd23c'; x.textAlign = 'left'; x.font = `400 ${H * .8 | 0}px Bangers`; x.fillText(no, 18, H * .54); x.textAlign = 'center'; x.fillStyle = '#fff4dc'; x.font = `800 ${H * .56 | 0}px SinhalaV`; x.fillText(t, W * .57, H * .52, W * .78); }); put(D(), 0, 2.47, 4.85, 0);
    const side = (txt, bg, fg, w, h) => sign(w, h, 900, (x, W, H) => { if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, H); } x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${H * .62 | 0}px SinhalaV, Baloo`; x.fillText(txt, W / 2, H * .54, W * .94); }); const name = st ? ['', 'රන් කුමරිය', 'සමනලී', 'නිල් දිය'][st] : 'ශ්‍රී ලංගම'; const fg = st === 2 ? '#d8311f' : '#fff4dc'; for (const s of [-1, 1]) put(side(name, '', fg, 3.4, .52), s * 1.236, 1.22, -.2, s * Math.PI / 2); put(side('www.grittech.io', '#101211', '#9cc858', 1.6, .26), -.35, 1.34, -4.73, Math.PI);
    const b = { type: 'bus', road: rd, dir, s, side: rd !== this.HIGH ? 1.35 : 1.95, max: rd !== this.HIGH ? 8.5 : 11, len: 9.6, wid: 2.5, g, w, roll: 0, v: 0, wait: 0, served: null, pos: g.position, h: 0, name: t }; g.rotation.order = 'YXZ'; const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 9.8), new THREE.MeshBasicMaterial({ color: '#0b2a28', transparent: true, opacity: .42, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.renderOrder = 1; S.add(b.sh = sh); this.list.push(b); this.place(b, 0); return b;
  }
  add(o) { const v = { v: 0, h: 0, pos: { x: 0, y: 0, z: 0 }, ...o }; this.list.push(v); this.place(v, 0); return v; }
  place(b, dt) {
    const L = b.type === 'bus' ? 3 : 1.2, a = b.road.at(b.s + L, b.side, b.dir), c = b.road.at(b.s - L, b.side, b.dir), h = Math.atan2(a.x - c.x, a.z - c.z); b.turn = dt ? wrap(h - b.h) / dt : 0; b.h = h; b.pos.x = (a.x + c.x) / 2; b.pos.z = (a.z + c.z) / 2;
    if (b.g) { b.roll += b.v * dt / .47; for (const w of b.w) w.rotation.x = b.roll; b.t = (b.t || 0) + dt; const on = b.v > .4 ? 1 : .6; b.pos.y = Math.abs(Math.sin(b.t * 9)) * .012 * on; b.g.rotation.set(((b.av || 0) - b.v) * .012, h, Math.sin(b.t * 23) * .0025 * on + Math.max(-.05, Math.min(.05, b.turn * b.v * .010))); b.av = lerp(b.av || 0, b.v, ex(dt, 2)); b.sh.position.set(b.pos.x + .5, .03, b.pos.z - .15); b.sh.rotation.z = h; }
  }
  // how much room there is ahead, counting everything that is on the road
  room(b, body) {
    let m = 99; const sn = Math.sin(b.h), cs = Math.cos(b.h), see = (x, z, len, wid, h) => { const dx = x - b.pos.x, dz = z - b.pos.z, f = dx * sn + dz * cs; if (f < .2 || f > 34) return; if (h !== undefined && Math.abs(wrap(h - b.h)) > 1.1) return; if (Math.abs(dx * cs - dz * sn) > (wid + b.wid) / 2 + .15) return; m = Math.min(m, f - (len + b.len) / 2); };
    for (const o of this.list) if (o !== b && !o.off) see(o.pos.x, o.pos.z, o.len, o.wid, o.h); for (const o of body) see(o.x, o.z, o.l || .8, o.w || .9); return m;
  }
  step(dt, cam, body, race) {
    for (const b of this.list) {
      b.off = race && b.road !== this.HIGH; const d = Math.hypot(b.pos.x - cam.position.x, b.pos.z - cam.position.z), vis = !b.off && d < (b.type === 'bus' ? 300 : 120); if (b.off) { this.hooks.draw(b, dt, false, d); if (b.g) b.g.visible = b.sh.visible = false; continue; }
      let go = b.max; let room = this.room(b, body); if (room < 6 && b.v < .3 && !(b.wait > 0)) b.stuck = (b.stuck || 0) + dt; else if (b.v > 3) b.stuck = 0; if (b.stuck > 8) room = this.room(b, []); if (room < 16) go = Math.min(go, Math.max(0, (room - 2) * .75)); if (b.type === 'bus') { const a = b.road.at(b.s + 13, 0, b.dir), t = Math.abs(wrap(a.h - b.h)); go *= 1 - Math.min(.55, t * .8); }
      if (room < 6 && go < .6 && body.length && this.blocker(b, body) && (b.horn = (b.horn || 0) - dt) < 0) { b.horn = 6; if (d < 45) this.hooks.horn(b, d); }
      if (b.type === 'bus') {
        if (b.wait > 0) { b.wait -= dt; go = 0; if (b.wait <= 0) b.halt = null; }
        else for (const q of b.road.halts[b.dir]) { let k = q.s - b.s; if (k < -b.road.len / 2) k += b.road.len; if (k > b.road.len / 2) k -= b.road.len; if (b.served === q) { if (k < -14 || k > 30) b.served = null; continue; } if (k > -1 && k < 40) { go = Math.min(go, Math.sqrt(Math.max(0, k) * 2 * 2.0) + .25); if (k < .5 || k < 13 && b.v < .3 && room < 7) { b.wait = 7; b.served = q; b.halt = q.H; b.v = 0; if (d < 40) this.hooks.brake(b, d); } } }
        if (b.drop) { go = 0; }
      }
      b.v = lerp(b.v, go, ex(dt, go < b.v ? 3.4 : b.type === 'bus' ? .55 : 1.1)); if (go === 0 && b.v < .15) b.v = 0; b.s = (b.s + b.v * dt + b.road.len) % b.road.len; this.place(b, dt); if (b.g) b.g.visible = b.sh.visible = vis; this.hooks.draw(b, dt, vis, d);
      if (b.type !== 'cycle' && b.v > 2) { if (d < 22 && !b.near) { b.near = true; this.hooks.pass(b, d); } if (d > 50) b.near = false; }
    }
  }
  blocker(b, body) { const sn = Math.sin(b.h), cs = Math.cos(b.h); return body.some(o => { const dx = o.x - b.pos.x, dz = o.z - b.pos.z, f = dx * sn + dz * cs; return f > 0 && f < 14 && Math.abs(dx * cs - dz * sn) < 2; }); }
  // a bus is solid: push the player out of it
  push(p, r) { for (const b of this.list) { if (b.off || b.type === 'cycle') continue; const dx = p.x - b.pos.x, dz = p.z - b.pos.z; if (dx * dx + dz * dz > 49) continue; const c = Math.cos(b.h), s = Math.sin(b.h), u = dx * c - dz * s, v = dx * s + dz * c, W = b.wid / 2 + r, L = b.len / 2 + r; if (Math.abs(u) < W && Math.abs(v) < L) { if (W - Math.abs(u) < L - Math.abs(v)) { const k = (Math.sign(u) || 1) * W - u; p.x += c * k; p.z -= s * k; } else { const k = (Math.sign(v) || 1) * L - v; p.x += s * k; p.z += c * k; } } } }
}
