// The choon paan tuk-tuk of the flats: a bakery on three wheels that plays Für Elise and drives right over the pitch.
// The international game has no tuk-tuks, so there it is a small bread van.
import * as THREE from './three.module.min.js';
import { Kit, solid, sign } from './kit.js';
import { Player } from './rig.js';
import { DRIVE } from './things.js';
import { car } from './grounds.js';
const W_ = !!window.WORLD, RED = '#d8311f', CREAM = '#fff4e2', SUN = '#ffcf3a', DARK = '#2b2830', CRUST = ['#c9803a', '#b86a2c', '#dc9a4a', '#a85f28'];
const board = (bg, fg, rows) => (x, W, H) => { x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = SUN; x.lineWidth = H * .07; x.strokeRect(H * .05, H * .05, W - H * .1, H - H * .1); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = fg; for (const [t, px, y, f] of rows) { x.font = `${f ? 800 : 400} ${H * px | 0}px ${f ? 'SinhalaV, Kiyana, Baloo' : 'Bangers'}, sans-serif`; x.fillText(t, W / 2, H * y, W * .9); } };

function wheel(r, w) { const k = new Kit(); k.tube([-w / 2, 0, 0], [w / 2, 0, 0], r, r, '#242128', { seg: 11 }); for (const s of [-1, 1]) { k.tube([s * w / 2, 0, 0], [s * (w / 2 + .015), 0, 0], r * .55, r * .5, '#c9cdd0', { seg: 8, line: false }); k.box(s * (w / 2 + .02), 0, 0, .02, r * .9, .05, '#77757a', { line: false }); } return k; }
// one shelf of bread: long loaves, round buns or crocodile buns
function shelf(k, x, y, z0, z1, kind) { const n = kind ? 5 : 4; for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * (i + .5) / n, c = CRUST[(i + kind) % 4]; if (kind === 2) k.box(x, y + .05, z, .20, .09, .17, c, { line: false }); else k.blob(x, y + .06, z, kind ? .10 : .12, .065, kind ? .085 : .10, c, { detail: 1, line: false }); } }

function tuk() {        // nose towards +z, about three metres long
  const k = new Kit();
  // floor, front shield, mudguard, lamp
  k.box(0, .46, -.10, 1.26, .12, 2.5, DARK); k.box(0, .82, 1.06, 1.02, .74, .14, RED, { rx: -.16, tx: .84 }); k.box(0, .60, 1.30, .36, .16, .56, RED, { tz: .7 }); k.tube([0, .98, 1.12], [0, .98, 1.24], .12, .13, '#fff3c4', { seg: 9 }); for (const s of [-1, 1]) { k.box(s * .40, .84, 1.13, .13, .09, .05, '#f2b632', { line: false }); k.box(s * .58, .62, .62, .08, .24, .84, RED); }
  // windscreen and the roof of the cab
  for (const s of [-1, 1]) { k.tube([s * .50, 1.18, 1.02], [s * .52, 1.98, .72], .035, .035, DARK, { seg: 6 }); k.tube([s * .56, .72, .12], [s * .56, 1.98, .06], .035, .035, DARK, { seg: 6 }); }
  k.box(0, 1.17, 1.03, 1.04, .06, .06, DARK, { line: false }); k.box(0, 2.02, .42, 1.30, .10, 1.02, RED, { tx: .92, tz: .92 }); k.box(0, .70, .02, .92, .16, .40, '#3a3f4c'); k.tube([0, .7, .92], [0, 1.13, .60], .035, .035, '#77757a', { seg: 5, line: false }); k.box(0, 1.15, .58, .66, .045, .045, DARK, { line: false });
  // the glass cupboard full of bread
  k.box(0, .70, -.78, 1.34, .42, 1.30, RED); k.box(0, .92, -.78, 1.40, .06, 1.36, SUN, { line: false }); k.box(0, 1.42, -.78, .62, .98, 1.10, '#ffeec4', { line: false }); k.box(0, 1.42, -.20, 1.22, .96, .05, CREAM, { line: false });
  for (const x of [-.63, .63]) for (const z of [-1.38, -.18]) k.box(x, 1.44, z, .06, 1.02, .06, CREAM); for (const y of [1.24, 1.56]) k.box(0, y, -.78, 1.24, .035, 1.20, '#e9dcc0', { line: false });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) shelf(k, s * .47, [.96, 1.27, 1.59][i], -1.34, -.22, i); { k.push(0, 0, -.80, Math.PI / 2); for (let i = 0; i < 3; i++) shelf(k, .47, [.96, 1.27, 1.59][i], -.52, .52, (i + 1) % 3); k.pop(); }
  k.box(0, 2.00, -.78, 1.44, .12, 1.38, RED, { tx: .95, tz: .95 });
  // two horn speakers and the plate at the back
  for (const s of [-1, 1]) { k.tube([s * .30, 2.10, .52], [s * .30, 2.28, .52], .03, .03, DARK, { seg: 5, line: false }); k.tube([s * .30, 2.32, .36], [s * .32, 2.34, .78], .06, .20, '#c9cdd0', { seg: 10 }); k.tube([s * .32, 2.34, .775], [s * .32, 2.34, .785], .15, .15, '#4a4550', { seg: 9, line: false }); }
  k.box(0, .56, -1.45, .44, .13, .03, '#fffaf0', { line: false }); for (const s of [-1, 1]) k.box(s * .52, .70, -1.44, .14, .12, .04, '#ff6a4a', { line: false });
  return k;
}
const SIDES = W_ ? board('#2f7fc0', CREAM, [['FRESH BREAD', .74, .54]]) : board('#7a1a12', CREAM, [['චූන් පාන්', .44, .30, 1], ['CHOON PAAN', .44, .74]]);

export function makePaan(S) {
  const root = new THREE.Group(); S.add(root); const body = solid(S, W_ ? car('#f4e6c0', true) : tuk()); root.add(body); const wheels = [];
  const put = (m, x, y, z, ry) => { m.position.set(x, y, z); m.rotation.y = ry; body.add(m); };
  if (W_) for (const s of [-1, 1]) put(sign(2.1, .42, 512, SIDES), s * .86, .80, -.1, s * Math.PI / 2);
  else {
    for (const s of [-1, 1]) { put(sign(1.36, .44, 620, SIDES), s * .74, 2.30, -.78, s * Math.PI / 2); put(sign(1.10, .20, 512, board(DARK, '#9cc858', [['www.grittech.io', .74, .54]])), s * .685, .70, -.78, s * Math.PI / 2); } put(sign(1.36, .44, 620, SIDES), 0, 2.30, -.02, 0); put(sign(1.36, .44, 620, SIDES), 0, 2.30, -1.54, Math.PI);
    { const k = new Kit(); k.box(0, 2.30, -.78, 1.44, .44, 1.50, '#7a1a12', { line: false }); body.add(solid(S, k)); }
    for (const [x, z] of [[0, 1.30], [-.56, -.86], [.56, -.86]]) { const w = solid(S, wheel(.29, .15)); w.position.set(x, .29, z); root.add(w); wheels.push(w); }
  }
  const under = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: '#4a3c4c', transparent: true, opacity: .42, depthWrite: false })); under.rotation.x = -Math.PI / 2; under.scale.set(1.0, 1.75, 1); under.position.y = .035; root.add(under);
  const man = W_ ? null : new Player(S, { hat: 'cap', style: 'short', skin: '#a9673a', shirt: '#2f7fc4', trim: '#ffcf3a', shorts: '#c2a26a', hair: '#241a22', shoe: '#2c2830', sock: '#a9673a', scale: 1.04 }); man?.play(DRIVE, 0);
  // in from the far road, round the bowler's stumps, over the pitch, and out past the batter's end
  const way = new THREE.CatmullRomCurve3([[.4, -46], [1.6, -36], [4.0, -26], [3.6, -17.5], [.2, -9.2], [-3.4, -3.6], [-5.4, 4], [-4.4, 14], [-1, 26]].map(([x, z]) => new THREE.Vector3(x, 0, z))), LEN = way.getLength(), half = (() => { let b = 0, d = 99; for (let i = 0; i <= 200; i++) { const p = way.getPointAt(i / 200), q = Math.abs(p.x) + Math.abs(p.z + 8.6); if (q < d) { d = q; b = i / 200; } } return b * LEN; })();
  const V = { pos: root.position, s: 0, v: 0, half, len: LEN, man, on: false, show(b) { V.on = root.visible = b; if (man) man.group.visible = b; },
    start() { V.s = 0; V.v = 6.4; V.show(true); V.step(0, 0); },
    step(dt, t) { V.s = Math.min(LEN, V.s + V.v * dt); const u = V.s / LEN, p = way.getPointAt(u), d = way.getTangentAt(u), h = Math.atan2(d.x, d.z), go = Math.min(1, V.v / 4), b = Math.sin(t * 31) * .008 + Math.abs(Math.sin(t * 7)) * .014 * go; root.position.set(p.x, 0, p.z); root.rotation.y = h; body.position.y = b; body.rotation.z = Math.sin(t * 5.3) * .014 * go; for (const w of wheels) w.rotation.x += V.v * dt / .29;
      if (man) { man.pos.set(p.x + d.x * .06, 0, p.z + d.z * .06); man.y = .12 + b; man.yaw = h; man.update(dt); } },
  }; V.show(false); return V;
}
