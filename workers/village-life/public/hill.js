// The hill in the south-west, with a cave inside it. First the shape (plain sums, used by map.js for the ground, walls and camera), then what stands on it.
import * as THREE from './three.module.min.js';
import { Kit, solid, many, rnd, rr, pick, reseed } from './kit.js';
export const HILL = { x: -452, z: -452, r: 46, h: 17 };
const AX = .865, AZ = .502, MOUTH = 27, hyp = Math.hypot, sm = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// t = towards the road, w = across, both from the middle of the hill. The cave opens at t = 27 and goes in from there
export const at = (t, w) => ({ x: HILL.x + t * AX - w * AZ, z: HILL.z + t * AZ + w * AX });
const tw = (x, z) => { x -= HILL.x; z -= HILL.z; return [x * AX + z * AZ, z * AX - x * AZ]; };
export function hillY(x, z) {
  const [t, w] = tw(x, z), r = hyp(t, w); if (r > HILL.r) return 0; const k = 1 - sm(r, 5, HILL.r);
  return k * (HILL.h + 1.3 * Math.sin(t * .23 + 1) * Math.sin(w * .21)) * (1 - (1 - sm(Math.abs(w), 3.2, 5.2)) * sm(t, 26.2, 27.6));
}
export const HILL_GLSL = `float hillY(vec2 q){ q-=vec2(${HILL.x.toFixed(1)},${HILL.z.toFixed(1)}); float t=dot(q,vec2(${AX},${AZ})), w=q.y*${AX}-q.x*${AZ}, r=length(q); if(r>${HILL.r.toFixed(1)}) return 0.; return (1.-smoothstep(5.,${HILL.r.toFixed(1)},r))*(${HILL.h.toFixed(1)}+1.3*sin(t*.23+1.)*sin(w*.21))*(1.-(1.-smoothstep(3.2,5.2,abs(w)))*smoothstep(26.2,27.6,t)); }`;
// ---------- the cave: how far a point is from its walls (below 0 = inside)
const seg = (s, w, a, b, c, d, r) => { const x = c - a, y = d - b, k = Math.min(1, Math.max(0, ((s - a) * x + (w - b) * y) / (x * x + y * y))); return hyp(s - a - x * k, w - b - y * k) - r; };
const wide = (s, w) => Math.min(seg(s, w, -9, 0, 10, 0, 2.7), hyp(s - 16, w) - 7.8, seg(s, w, 19, 4, 26, 11, 2.3), hyp(s - 30, w - 14) - 7.4, seg(s, w, 18, -5, 22, -11, 2), hyp(s - 24, w + 13.5) - 4.6);
const near = (x, z) => Math.abs(x - HILL.x) < 40 && Math.abs(z - HILL.z) < 40;
export function cave(x, z) { if (!near(x, z)) return 9; const [t, w] = tw(x, z); return wide(MOUTH - t, w); }
export const deep = (x, z) => near(x, z) ? MOUTH - tw(x, z)[0] : -99;
export const roofAt = (x, z) => 2.55 * Math.sqrt(Math.max(0, -cave(x, z)));
export const hollow = (x, z) => near(x, z) && deep(x, z) > -.6 && cave(x, z) < .4;
// keeps a round body off the walls of the cave
export function caveWall(p, r) { if (!near(p.x, p.z) || deep(p.x, p.z) < -8.5) return 0; const d = cave(p.x, p.z); if (d > 1.3 || d < -r) return 0; const e = .05, gx = (cave(p.x + e, p.z) - d) / e, gz = (cave(p.x, p.z + e) - d) / e, l = hyp(gx, gz) || 1, k = d + r; p.x -= gx / l * k; p.z -= gz / l * k; return k; }
// ---------- places
const ring = (a, r) => at(Math.cos(a) * r, Math.sin(a) * r), P2 = p => [p.x, p.z];
const low_ = (t, w) => ({ ...at(t, w), y0: 0 });      // y0: 0 says: down in the cave, not on the hill above it
export const HALL = low_(MOUTH - 16, 0), INNER = low_(MOUTH - 31, 15), NOOK = low_(MOUTH - 24.5, -14), DOOR = low_(33, 0), FOOT = at(53, 1), TOP = at(0, 0);
export const TRAIL = [[-392, -414.5], P2(at(63, 3)), P2(FOOT), P2(at(42, 0)), P2(at(27, 0)), P2(HALL)];
export const CLIMB = [P2(FOOT), P2(ring(.24, 46)), ...Array.from({ length: 23 }, (_, i) => { const k = i / 22, a = .5 + k * 8.3; return P2(ring(a, a < 6.2 ? 43 - (a - .5) / 5.7 * 19.5 : 23.5 - (a - 6.2) / 2.6 * 19)); })];
export const TEA = []; { for (let r = 25; r < 43; r += 2.9) for (let a = -1.85; a < -.42; a += 1.9 / r) TEA.push({ ...ring(a, r), a }); }
export const GEMS = [at(MOUTH - 13, -5.6), at(MOUTH - 26.4, -15.6), at(MOUTH - 21.6, -14.6), at(MOUTH - 33.5, 9.6), at(MOUTH - 34.4, 17.6)];
export const PEG = at(-1.6, .8);
// ---------- plants. The trees of the hill go in with all the others, so they cost nothing extra
export function plantHill({ palms, trees, bushes, bed, disc, shadeTree, line }) {
  const old = (l, k) => { for (let i = l.length - 1; i >= 0; i--) if (hyp(l[i][0] - HILL.x, l[i][2] - HILL.z) < k && (l[i][1] < .01 || way(l[i][0], l[i][2]) < 2.6)) l.splice(i, 1); };
  const way = (x, z) => { let m = 1e9; for (const p of line) m = Math.min(m, hyp(p[0] - x, p[1] - z)); return m; }; for (const l of [...palms, ...trees, ...bushes]) old(l, HILL.r + 4); const set = [];
  const ok = (x, z, gap) => { const [t, w] = tw(x, z), a = Math.atan2(w, t), r = hyp(t, w); return way(x, z) > gap && cave(x, z) > 1.5 && !(t > 20 && Math.abs(w) < 10) && !(a > -2 && a < -.3 && r > 22 && r < 45) && r > 9 && set.every(p => hyp(p[0] - x, p[1] - z) > 4.6); };
  for (let i = 0; i < 900 && set.length < 52; i++) { const a = rnd() * 6.283, r = 9 + 37 * Math.sqrt(rnd()), p = ring(a, r); if (!ok(p.x, p.z, 3)) continue; const n = set.push([p.x, p.z]), y = bed(p.x, p.z) - .22, s = rr(.8, 1.25); if (n % 3 === 0) { palms[n % 3].push([p.x, y, p.z, rnd() * 6.28, s]); disc(p.x, p.z, .32); shadeTree(p.x, p.z, 2.4, 3); } else { trees[n % 3].push([p.x, y, p.z, rnd() * 6.28, s]); disc(p.x, p.z, .5 * s); shadeTree(p.x, p.z, 3 * s, 3 * s); } }
  for (let i = 0, n = 0; i < 700 && n < 74; i++) { const a = rnd() * 6.283, r = 7 + 40 * Math.sqrt(rnd()), p = ring(a, r), [t, w] = tw(p.x, p.z); if (way(p.x, p.z) < 1.9 || t > 24 && Math.abs(w) < 6 || a > 4.28 && a < 5.98 && r > 22 && r < 45) continue; n++; bushes[n % 4].push([p.x, bed(p.x, p.z) - .1, p.z, rnd() * 6, rr(.6, 1.2)]); }
}
// ---------- what is built
const STONE = ['#8d8478', '#9b9184', '#7d746b', '#877a70'];
export function buildHill(S, { bed, disc, sun }) {
  reseed(407); const k = new Kit(), rock = (t, w, y, a, b, c, col = pick(STONE)) => { const p = at(t, w); k.push(p.x, y, p.z, -Math.atan2(AZ, AX)).blob(0, 0, 0, a, b, c, col, { detail: 3, rough: .17 }).pop(); };
  // the door of the cave: great stones over and beside the opening. a = depth, c = width
  rock(27.3, 0, 6.3, 2.0, 2.0, 4.0, '#9b9184'); rock(27.6, 2.6, 7.2, 1.6, 1.5, 2.2); rock(27.5, -2.9, 7.0, 1.6, 1.6, 2.1); rock(27.8, .5, 8.1, 1.4, .9, 2.4, '#877a70');
  for (let i = -5; i <= 5; i++) { const w = i * .56, y = 2.55 * Math.sqrt(2.75 - Math.min(2.6, Math.abs(w))) + .55; rock(27.5 + (i & 1) * .25, w * 1.1, y, 1.0, .62, .62); rock(28.3, w * 1.25, y + .75, .9, .85, .8); } rock(27.2, 1.9, 5.1, 1.4, 1.0, 1.3, '#7d746b'); rock(27.2, -2.0, 5.0, 1.4, 1.1, 1.3, '#7d746b');
  for (const s of [-1, 1]) { rock(27.2, s * 4.5, 2.1, 1.9, 3.4, 1.9); rock(28.9, s * 4.9, 1.1, 1.5, 2.2, 1.5); rock(31.2, s * 4.8, .8, 1.5, 1.7, 1.2); rock(34, s * 4.6, .5, 1.3, 1.2, 1.0); rock(36.6, s * 4.4, .2, .9, .7, .8); } solid(S, k);
  { const q = new Kit(); for (const [t, w, s] of [[2.6, -3.6, 1.1], [-3.6, 3, 1.4], [-4.6, .4, .8], [14, 26, 1.6], [-22, 18, 1.8], [-30, -12, 1.5], [6, -20, 1.2], [44, 9, .9], [46.5, 11, .6], [47, -7.5, .7]]) { const p = at(t, w); q.push(p.x, bed(p.x, p.z) + s * .25, p.z, rnd() * 6).blob(0, 0, 0, s * 1.2, s * .8, s, pick(STONE), { detail: 2, rough: .12 }).pop(); disc(p.x, p.z, s * .95); } solid(S, q); }
  // the top: a pole for a flag and a bench that looks at the country
  { const q = new Kit(), p = PEG, y = bed(p.x, p.z), b = at(3.2, 1.6), c = bed(b.x, b.z); q.tube([p.x, y - .2, p.z], [p.x, y + 5.6, p.z], .07, .05, '#f3ead2'); q.blob(p.x, y + 5.65, p.z, .10, .10, .10, '#ffc61e', { detail: 1 }); q.blob(p.x, y, p.z, .5, .22, .5, '#9b9184', { detail: 1, rough: .1 }); q.push(b.x, c, b.z, Math.atan2(AX, AZ)).box(0, .42, 0, 1.9, .10, .46, '#a8713c').box(0, .74, -.22, 1.9, .34, .08, '#a8713c', { rx: -.15 }); for (const s of [-.75, .75]) q.box(s, .2, 0, .12, .42, .4, '#7a5230'); q.pop(); solid(S, q); disc(p.x, p.z, .3); disc(b.x, b.z, .55); }
  // a board where the path leaves the road
  // inside: a floor, and a roof that comes down to it at the walls
  const f = new Kit(), g = new Kit(), h2 = (a, b) => Math.sin(a * 1.9 + b * .7) * .5 + Math.sin(b * 2.3 - a * .8) * .5, V = (s, w) => { const d = wide(s, w), p = at(MOUTH - s, w), y = d > 0 ? -.25 : 2.55 * Math.sqrt(-d) + h2(s, w) * .22 * Math.min(1, -d); return { d, p: [p.x + h2(w, s) * .10, y, p.z + h2(s, w + 4) * .10], f: [p.x, .025 + Math.max(0, .12 - Math.max(0, -d) * .1) * (1 + h2(s, w)), p.z] }; };
  // smooth from stone to stone: every corner has its own direction and shade
  const tone = (s, w, y) => { const v = Math.sin(s * .9 + w * 1.7 + y) * Math.sin(w * .8 - s * 1.3 + y * .7) + .5 * Math.sin(s * 3.1 + y * 2.3) * Math.sin(w * 2.7), q = .5 + v * .30, a = [.115, .085, .075], b = [.215, .165, .135]; return a.map((c, i) => c + (b[i] - c) * q); };
  const corner = (s, w) => { const v = V(s, w), a = V(s + .2, w).p, b = V(s, w + .2).p, A = v.p, u = [a[0] - A[0], a[1] - A[1], a[2] - A[2]], q = [b[0] - A[0], b[1] - A[1], b[2] - A[2]], n = new THREE.Vector3(u[1] * q[2] - u[2] * q[1], u[2] * q[0] - u[0] * q[2], u[0] * q[1] - u[1] * q[0]).normalize(); if (n.y > 0) n.negate(); const l = n.dot(sun); if (l > -.1) n.addScaledVector(sun, -(l + .12)).normalize(); return { v, i: g.vert(A, n.toArray(), null, tone(s, w, A[1]), 0), j: f.vert(v.f, [0, 1, 0], null, tone(w * .7, s * .7, 2).map(c => c * 1.45), 0) }; };
  const N2 = .55, M1 = Math.ceil(40 / N2), M2 = Math.ceil(43 / N2), net = Array.from({ length: M1 }, (_, i) => Array.from({ length: M2 }, (_, j) => { const s = i * N2 - .8, w = j * N2 - 19.3; return wide(s, w) < N2 * 1.6 ? corner(s, w) : null; }));
  for (let i = 1; i < M1; i++) for (let j = 1; j < M2; j++) { const q = [net[i - 1][j - 1], net[i][j - 1], net[i][j], net[i - 1][j]]; if (q.some(e => !e) || q.every(e => e.v.d > .05)) continue; g.i.push(q[0].i, q[1].i, q[2].i, q[0].i, q[2].i, q[3].i); f.i.push(q[0].j, q[1].j, q[2].j, q[0].j, q[2].j, q[3].j); }
  const inside = []; inside.push(solid(S, g, { line: false }), solid(S, f, { line: false }));
  // stone teeth, crystals, old drawings on the wall, and light that falls through a hole
  const e = new Kit(), tooth = (s, w, h, r, up) => { const p = at(MOUTH - s, w), y = up ? 0 : roofAt(p.x, p.z) + .1; for (let i = 0; i < 4; i++) { const a = i / 4, b = (i + 1) / 4, q = up ? 1 : -1; e.tube([p.x, y + q * h * a, p.z], [p.x, y + q * h * b, p.z], r * (1 - a) + .03, r * (1 - b) + .02, i & 1 ? '#8a7a6c' : '#7a6b5f', { seg: 7, cap: false }); } if (up && r > .2) disc(p.x, p.z, r); };
  for (const [s, w, h, r] of [[11.4, 4.8, 1.5, .34], [12.2, 5.7, .9, .26], [20.6, -5.2, 1.7, .36], [21.4, .6, .8, .24], [27, 18.6, 1.6, .36], [35.4, 12.8, 1.2, .30], [34.8, 11.8, .7, .22], [25.6, -9.9, .8, .22]]) tooth(s, w, h, r, true); for (const [s, w, h, r] of [[13, 1.6, 1.6, .28], [15.4, -2.6, 2.3, .34], [17.6, 2.4, 1.3, .24], [18.4, -4, 1.7, .26], [14.4, 4.4, 1.1, .20], [29, 12, 1.9, .30], [32, 16.6, 2.2, .34], [28, 16.4, 1.2, .22], [33, 11.4, 1.3, .24], [24, -13, 1.2, .24], [7, 1.2, .8, .16], [4, -1, .6, .14]]) tooth(s, w, h, r, false); inside.push(solid(S, e));
  const gl = [], glow = new THREE.MeshBasicMaterial({ vertexColors: false, color: '#7ff0e4' }), G6 = new THREE.ConeGeometry(1, 1, 5), crystal = (s, w, n, c) => { const p = at(MOUTH - s, w), m = c ? new THREE.MeshBasicMaterial({ color: c }) : glow; for (let i = 0; i < n; i++) { const o = new THREE.Mesh(G6, m), h = .35 + (i * .37 % 1) * .55; o.scale.set(.10 + h * .08, h, .10 + h * .08); o.position.set(p.x + Math.cos(i * 2.4) * .14 * i * .6, h * .4, p.z + Math.sin(i * 2.4) * .14 * i * .6); o.rotation.set(Math.sin(i * 2) * .45, i, Math.cos(i * 3) * .45); o.renderOrder = 1; S.add(o); gl.push(o); } };
  crystal(22.3, 3.0, 5); crystal(10.6, -4.6, 5, '#ff9ae0'); crystal(36, 16.4, 6); crystal(24.4, 13.6, 4, '#ffc66a'); crystal(27.2, -16.2, 6, '#b79bff'); crystal(21.6, -12.8, 3);
  const beam = (s, w, r) => { const p = at(MOUTH - s, w), y = roofAt(p.x, p.z), o = new THREE.Mesh(new THREE.CylinderGeometry(r * .45, r, y, 18, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float y; varying vec3 n,v; void main(){ y=uv.y; vec4 w=modelMatrix*vec4(position,1.); n=normal; v=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying float y; varying vec3 n,v; void main(){ float e=abs(dot(normalize(n),normalize(v))); gl_FragColor=vec4(vec3(1.,.86,.55)*pow(e,1.6)*(.10+.34*y),1.); }' })); o.position.set(p.x, y / 2, p.z); o.renderOrder = 7; S.add(o); gl.push(o); const c = new THREE.Mesh(new THREE.CircleGeometry(r * 1.05, 22), new THREE.MeshBasicMaterial({ color: '#ffe2a0', transparent: true, opacity: .34, depthWrite: false })); c.rotation.x = -Math.PI / 2; c.position.set(p.x, .15, p.z); c.renderOrder = 2; S.add(c); gl.push(c); };
  beam(16.4, .4, 1.7); beam(31.4, 15.4, 1.35);
  // drawings of hunters, a deer and hands, as old as the hill
  const t = document.createElement('canvas'); t.width = 512; t.height = 256; { const x = t.getContext('2d'); x.strokeStyle = x.fillStyle = '#c8553a'; x.lineWidth = 9; x.lineCap = x.lineJoin = 'round'; const L = (...p) => { x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); }, man = (a, b) => { x.beginPath(); x.arc(a, b - 58, 11, 0, 7); x.fill(); L([a, b - 46], [a, b - 12], [a - 16, b + 26]); L([a, b - 12], [a + 18, b + 24]); L([a - 24, b - 20], [a, b - 38], [a + 30, b - 46]); L([a + 38, b - 78], [a + 46, b - 44], [a + 34, b - 10]); }; man(70, 150); man(160, 176); L([270, 130], [360, 124], [392, 84], [414, 88]); L([392, 84], [384, 48]); L([392, 84], [408, 50]); for (const a of [276, 292, 344, 358]) L([a, 130], [a - 8, 186]); L([270, 130], [256, 112]); x.fillStyle = '#e6c49a'; for (const [a, b] of [[440, 170], [478, 120], [300, 226]]) { x.beginPath(); x.ellipse(a, b, 14, 17, 0, 0, 7); x.fill(); x.lineWidth = 7; x.strokeStyle = '#e6c49a'; for (let i = 0; i < 5; i++) L([a + (i - 2) * 6, b - 10], [a + (i - 2) * 11, b - 34 + Math.abs(i - 2) * 5]); } }
  const pt = new THREE.CanvasTexture(t); pt.colorSpace = THREE.SRGBColorSpace; const pic = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.1), new THREE.MeshBasicMaterial({ map: pt, transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide })), pp = at(MOUTH - 22.2, 1.6), pc = at(MOUTH - 16, 0); pic.position.set(pp.x, 1.95, pp.z); pic.rotation.order = 'YXZ'; pic.rotation.set(.12, Math.atan2(pc.x - pp.x, pc.z - pp.z), 0); pic.renderOrder = 2; S.add(pic); gl.push(pic);
  return { inside: [...inside, ...gl], show(b) { for (const o of [...inside, ...gl]) o.visible = b; } };
}
// tea bushes in rows on the side that faces the road
export function teaRows(S, bed, disc) { const k = new Kit(); k.blob(0, .36, 0, .62, .42, .58, '#2f7f3a', { detail: 1, rough: .08, kind: 1 }); k.puff(0, .46, 0, .60, .36, .56, '#58a83c', 12, .24, { detail: 0 }); many(S, k, TEA.map((p, i) => [p.x, bed(p.x, p.z) - .06, p.z, i * 1.3, .9 + (i * .618 % 1) * .3]), { far: 150, inkFar: 34, cell: 24 }); }
