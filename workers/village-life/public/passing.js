// The traffic of the main road. Most of the time it goes round the corner over the junction, behind the bowler.
// Every two overs a few vehicles come down the road itself, right past the pitch, and the players wait on the pavement.
import * as THREE from './three.module.min.js';
import { Kit, solid } from './kit.js';
import { Player, Prop, clip } from './rig.js';
import { DRIVE } from './things.js';
import { car, bike, cityBus } from './grounds.js';
const W_ = !!window.WORLD, PI = Math.PI, SKIN = ['#8f5a36', '#a56d44', '#7d4b2c', '#b9805a'];
const RIDE = clip([[0, { loc: [0], grip: [0], hip: [0, -.10, -.10], hipR: [.10, 0, 0], spine: [.16, 0, 0], hL: [.28, 1.02, .40], hR: [-.28, 1.02, .40], pL: [.8, -.4, -.3], pR: [-.8, -.4, -.3], kL: [.45, .5, 1], kR: [-.45, .5, 1], fL: [.17, .30, .10], fR: [-.17, .30, .10] }], [1.3, { hip: [0, -.095, -.10] }], [2.6, { hip: [0, -.10, -.10] }]], true);
const TUK = c => [c, '#2c2830', '#fff4e2', '#2a2529', '#9aa3aa', '#7fb6c4', '#7a3b24', '#a9a08e', '#fff', '#ffcf3a', '#c9d2da', '#f06a8a', '#2fa9b8', '#c08a4a', '#5a9a3c', '#f28a2a'];

function lorry(c, box) {        // nose towards +z: a short cab, wooden sides, and sacks and crates on top
  const k = new Kit(), D = '#2b2830', G = '#2b3f4c'; k.box(0, .62, -.2, 1.1, .2, 5.6, D, { line: false }); k.box(0, 1.35, 2.15, 2.0, 1.5, 1.5, c); k.box(0, 2.2, 2.05, 1.9, .3, 1.4, c, { tz: .85 }); k.box(0, 1.72, 2.90, 1.7, .62, .08, G, { line: false }); k.box(0, 1.02, 2.92, 1.5, .36, .06, '#d5d4cd', { line: false }); k.box(0, .62, 2.95, 2.05, .24, .2, '#fff4e2');
  for (const s of [-1, 1]) { k.box(s * 1.005, 1.72, 2.2, .04, .56, .86, G, { line: false }); k.tube([s * .76, 1.02, 2.93], [s * .76, 1.02, 3.0], .15, .15, '#fff3c4', { seg: 9 }); k.box(s * 1.2, 1.8, 2.85, .16, .34, .08, D, { line: false }); k.box(s * .8, .86, -2.98, .2, .16, .05, '#ff6a4a', { line: false }); }
  k.box(0, .92, -.8, 2.16, .16, 4.3, '#7d5a3a'); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box(s * 1.05, 1.16 + i * .3, -.8, .07, .22, 4.3, i % 2 ? '#fff4e2' : box); for (const z of [-2.92, 1.3]) for (let i = 0; i < 3; i++) k.box(0, 1.16 + i * .3, z, 2.1, .22, .07, i % 2 ? '#fff4e2' : box); for (const s of [-1, 1]) for (const z of [-2.9, -1.5, -.1, 1.28]) k.box(s * 1.09, 1.45, z, .09, 1.0, .1, '#6a4a30', { line: false });
  for (let i = 0; i < 12; i++) k.blob(-.62 + i % 3 * .62, 1.55 + (i > 8 ? .42 : 0), -2.4 + (i / 3 | 0) % 3 * .95, .40, .26, .46, ['#d9c08e', '#c9ad78', '#e3cfa2'][i % 3], { detail: 1 }); for (let i = 0; i < 3; i++) k.box(-.6 + i * .6, 1.75, .75, .54, .5, .8, ['#3f7fc0', '#e4503a', '#5fae6a'][i]);
  return k; }
const round = (r, w) => { const k = new Kit(); k.tube([-w / 2, 0, 0], [w / 2, 0, 0], r, r, '#242128', { seg: 12 }); for (const s of [-1, 1]) { k.tube([s * w / 2, 0, 0], [s * (w / 2 + .015), 0, 0], r * .55, r * .5, '#c9cdd0', { seg: 8, line: false }); k.box(s * (w / 2 + .02), 0, 0, .02, r * .9, .06, '#77757a', { line: false }); } return k; };

// one vehicle: go(x, z, heading, speed, dt) puts it on the road, off() takes it away. half: half its length
function vehicle(S, half, { body, wheels = [], r = .4, tuk, man, seat = .16, wide = 1, lean = 1 }) {
  const root = new THREE.Group(); S.add(root); if (body) root.add(body); for (const w of wheels) if (!w.parent || w.parent === S) root.add(w);
  const under = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: '#241f2c', transparent: true, opacity: .46, depthWrite: false })); under.rotation.x = -PI / 2; under.scale.set(wide * 1.12, half * 1.12, 1); under.position.y = .03; root.add(under); let t = half * 3;
  const V = { root, half, on: true, pos: root.position, off() { V.on = root.visible = false; if (man) man.group.visible = false; if (tuk) tuk.group.visible = false; },
    go(x, z, h, v, dt) { t += dt; V.on = root.visible = true; const b = Math.abs(Math.sin(t * 6.5)) * .014 + Math.sin(t * 29) * .004; root.position.set(x, 0, z); root.rotation.y = h; if (body) { body.position.y = b; body.rotation.z = Math.sin(t * 4.7) * .010 * lean; } for (const w of wheels) w.rotation.x += v * dt / r;
      if (tuk) { tuk.pos.set(x, b, z); tuk.r.y = h + PI / 2; tuk.r.z = Math.sin(t * 5.3) * .010; tuk.set(); tuk.group.visible = true; }
      if (man) { man.group.visible = true; man.pos.set(x, 0, z); man.y = seat + b; man.yaw = h; man.update(dt); } } }; V.off(); return V; }
const driver = (S, i, o) => { const p = new Player(S, { style: 'short', skin: SKIN[i % 4], shirt: ['#2f7fc4', '#fff4e2', '#5fae6a', '#e98a3a'][i % 4], trim: '#ffcf3a', shorts: '#3a3f4c', hair: '#241a22', shoe: '#2c2830', sock: SKIN[i % 4], ...o }); return p; };

export function makePassing(S) {
  const set = (g, r, w, list) => list.map(([x, z]) => { const q = solid(S, round(r, w)); q.position.set(x, r, z); g.add(q); return q; });
  const bus = st => { const { g, w } = cityBus(S, st); return vehicle(S, 4.8, { body: g, wheels: w, r: .47, wide: 1.3 }); };
  const truck = () => { const g = solid(S, lorry(W_ ? '#2f7f8f' : '#e4a02c', W_ ? '#c0452f' : '#2f66a8')); return vehicle(S, 3, { body: g, wheels: set(g, .45, .26, [[-.92, 2.0], [.92, 2.0], [-.92, -1.9], [.92, -1.9]]), r: .45, wide: 1.1 }); };
  const auto = (c, van) => vehicle(S, 2, { body: solid(S, car(c, van)), wide: .9 });
  const tuk = (c, i) => { if (W_) return auto(i ? '#f2b632' : '#3f8f7a', i); const p = new Prop(S, 'p_tuk', TUK(c)); p.s.setScalar(1.12); const m = driver(S, i); m.play(DRIVE, 0); return vehicle(S, 1.4, { tuk: p, man: m, wide: .01 }); };
  const moto = (c, i) => { const g = solid(S, bike(c)); g.scale.setScalar(1.15); const m = driver(S, i, { hat: 'helmet' }); m.play(RIDE, 0); return vehicle(S, 1, { body: g, man: m, seat: .16, wide: .45, lean: .4 }); };
  const A = { bus: bus(0), bus2: bus(2), truck: truck(), tuk: tuk('#d8311f', 0), tuk2: tuk('#1f8a5a', 1), car: auto('#b9322a'), van: auto('#e9e6dc', true), moto: moto('#c0302a', 2), moto2: moto('#2b4a86', 3) }, all = Object.values(A);
  // what comes past, two overs after two overs: [vehicle, 1 towards the batter or -1 away from him, metres behind the first one, speed]
  const RUNS = [[['bus', 1, 0, 9.6], ['tuk', -1, 2, 8.2], ['moto', 1, 17, 10.4]], [['truck', 1, 0, 9.4], ['car', -1, 0, 9.4], ['tuk2', 1, 14, 9]], [['tuk', 1, 0, 9.2], ['van', -1, 3, 9], ['moto2', -1, 12, 10], ['tuk2', 1, 9, 9.2]], [['car', 1, 0, 10], ['bus2', -1, 4, 9], ['moto', 1, 11, 10]]];
  const SAY = W_ ? ['Bus! Off the road!', 'Lorry! Off the road!', 'Cars! Wait, wait!', 'Car! Wait, wait!'] : ['Bus! Off the road!', 'Lorry! Off the road!', 'Tuk-tuks! Wait, wait!', 'Car! Wait, wait!'], HEAR = ['bus2', 'truck', W_ ? 'car' : 'tuktuk', 'car'], PEAK = [3.6, 3.4, W_ ? 3.2 : 2.6, 3.2];
  const LANE = 3.35, FAR = -47, END = 43;
  // over the junction: every vehicle that isn't busy takes its turn, a few seconds apart. They keep left
  const order = ['tuk', 'car', 'bus', 'moto', 'van', 'tuk2', 'truck', 'moto2', 'bus2'].map(n => A[n]), cross = []; let next = 0, gap = 0, n = 0;
  const V = { on: false, pos: new THREE.Vector3(), all, say: '', hear: '', cue: 0, near: 3.4,
    // k: which two overs. The first vehicle reaches the batter after about five seconds
    start(k) { const i = k % RUNS.length; cross.length = 0; for (const o of all) o.off(); V.on = true; V.t = 0; V.say = SAY[i]; V.hear = HEAR[i]; V.run = RUNS[i].map(([name, dir, back, v]) => ({ u: A[name], dir, v, z: dir > 0 ? FAR - back : 27 + back })); V.cue = Math.max(0, (-FAR - 1) / RUNS[i][0][3] - PEAK[i]); V.step(0); },
    step(dt) { V.t += dt; for (const o of V.run) { o.z += o.dir * o.v * dt; if (o.z * o.dir > 60) { o.u.off(); continue; } o.u.go(o.dir * LANE, o.z, o.dir > 0 ? 0 : PI, o.v, dt); } V.pos.set(LANE, 1.2, V.run[0].z); return V.t < 7.4; },
    show(b) { if (b || !V.on) return; V.on = false; for (const o of all) o.off(); gap = .5; },
    tick(dt) { if (V.on) return; gap -= dt; if (gap <= 0) { const u = order[next++ % order.length]; if (!u.on) { const dir = n++ % 5 < 3 ? 1 : -1; cross.push({ u, dir, v: 7.2, x: -dir * END }); } gap = 2.6 + (n * 7 % 5) * .7; }
      for (let i = cross.length - 1; i >= 0; i--) { const o = cross[i]; o.x += o.dir * o.v * dt; if (o.x * o.dir > END) { o.u.off(); cross.splice(i, 1); } else o.u.go(o.x, -42.2 - o.dir * 1.95, o.dir * PI / 2, o.v, dt); } } };
  for (let i = 0; i < 260; i++) V.tick(.05);      // the road is busy from the first picture
  return V;
}
