// The way there: every road as one net of points, so a line can be drawn along the roads to any place.
import * as THREE from './three.module.min.js';
import * as G from './map.js';
import { hollow, hillY, TRAIL } from './hill.js';
const N = [], hyp = Math.hypot;
{ const lines = [[G.LOOP, 1], [G.HIGH, 1], [G.LANE], ...G.LINKS.map(l => [l]), ...G.TRACKS.map(l => [l]), ...G.PATHS.map(l => [l])], ends = [];
  lines.forEach(([l, closed], id) => { const st = Math.max(1, Math.round(4.5 / hyp(l[1][0] - l[0][0], l[1][1] - l[0][1]))), pts = l.filter((_, i) => i % st === 0 || i === l.length - 1), a = N.length; pts.forEach(p => N.push({ x: p[0], z: p[1], id, e: [] })); const b = N.length - 1; for (let i = a; i < b; i++) join(i, i + 1); if (closed) join(b, a); else ends.push(a, b); });
  for (const i of ends) { if (N[i].id === lines.findIndex(l => l[0] === G.PATHS[4]) && hollow(N[i].x, N[i].z)) continue; let m = 14, k = -1; N.forEach((q, j) => { if (q.id === N[i].id) return; const d = hyp(q.x - N[i].x, q.z - N[i].z); if (d < m) { m = d; k = j; } }); if (k >= 0) join(i, k); }
}
function join(i, j) { const d = hyp(N[i].x - N[j].x, N[i].z - N[j].z); N[i].e.push([j, d]); N[j].e.push([i, d]); }
// the cost of leaving the road: slower, never through the river, and better not through a house or under the hill
function rough(ax, az, bx, bz) { let under = 0; const l = hyp(bx - ax, bz - az), n = Math.ceil(l / 2); for (let i = 1; i < n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (G.floorAt(x, z) < -.5 && !G.inBridge(x, z)) return l * 1.4 + 500; if (hollow(x, z)) under = 300; } return l * 1.4 + under + (l > 1.5 && G.blocked(ax, az, bx, bz) < .97 ? 14 : 0); }
const close = (x, z, n) => { const o = []; for (let i = 0; i < N.length; i++) { const d = hyp(N[i].x - x, N[i].z - z); if (o.length === n && d >= o[n - 1][0]) continue; let k = o.length; while (k > 0 && o[k - 1][0] > d) k--; o.splice(k, 0, [d, i]); if (o.length > n) o.pop(); } return o; };
// the path into the cave runs right under the top of the hill: a goal up there is reached by the path round the hill, never from below
const inside = n => hollow(n.x, n.z) && TRAIL.slice(3).some((p, i, a) => { const q = a[i + 1]; if (!q) return false; const u = Math.max(0, Math.min(1, ((n.x - p[0]) * (q[0] - p[0]) + (n.z - p[1]) * (q[1] - p[1])) / ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2))); return hyp(n.x - p[0] - u * (q[0] - p[0]), n.z - p[1] - u * (q[1] - p[1])) < 1.5; });
export function routeTo(g) {
  const D = new Float64Array(N.length).fill(1e9), next = new Int32Array(N.length).fill(-1), seen = new Uint8Array(N.length), high = g.y0 !== 0 && hillY(g.x, g.z) > 3, low = g.y0 === 0 && hollow(g.x, g.z), over = i => low && hollow(N[i].x, N[i].z) && !inside(N[i]); for (const [, i] of low ? N.map((n, i) => [0, i]).filter(([, i]) => inside(N[i])) : close(g.x, g.z, 10)) if (!(high && inside(N[i]))) D[i] = rough(g.x, g.z, N[i].x, N[i].z);
  const H = [], put = i => { let c = H.length; H.push([D[i], i]); while (c > 0) { const p = (c - 1) >> 1; if (H[p][0] <= H[c][0]) break; [H[p], H[c]] = [H[c], H[p]]; c = p; } }, take = () => { const t = H[0], l = H.pop(); if (H.length) { H[0] = l; for (let c = 0; ;) { let k = 2 * c + 1; if (k >= H.length) break; if (k + 1 < H.length && H[k + 1][0] < H[k][0]) k++; if (H[c][0] <= H[k][0]) break; [H[k], H[c]] = [H[c], H[k]]; c = k; } } return t; };
  for (let i = 0; i < N.length; i++) if (D[i] < 1e9) put(i); while (H.length) { const [m, k] = take(); if (seen[k]) continue; seen[k] = 1; for (const [j, d] of N[k].e) if (m + d < D[j]) { D[j] = m + d; next[j] = k; put(j); } }
  const to = { x: g.x, z: g.z };
  return { to, from(p) { const l = hyp(p.x - to.x, p.z - to.z); let m = l < (high ? 8 : 60) && (!low || hollow(p.x, p.z)) ? rough(p.x, p.z, to.x, to.z) : 1e8, k = -1; for (const [, i] of close(p.x, p.z, 10)) { if (over(i)) continue; const c = rough(p.x, p.z, N[i].x, N[i].z) + D[i]; if (c < m) { m = c; k = i; } } const out = [[p.x, p.z]]; for (; k >= 0; k = next[k]) out.push([N[k].x, N[k].z]); out.push([to.x, to.z]); return out; } };
}
export const length = p => { let l = 0; for (let i = 1; i < p.length; i++) l += hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
// the place d metres along; side > 0 is the left of the road
export function along(p, d, side = 0) { for (let i = 1; i < p.length; i++) { const dx = p[i][0] - p[i - 1][0], dz = p[i][1] - p[i - 1][1], l = hyp(dx, dz); if (l < .01) continue; if (d <= l || i === p.length - 1) { const k = Math.min(1, d / l), h = Math.atan2(dx, dz); return { x: p[i - 1][0] + dx * k + Math.cos(h) * side, z: p[i - 1][1] + dz * k - Math.sin(h) * side, h }; } d -= l; } return { x: p[0][0], z: p[0][1], h: 0 }; }
// arrows that run along the ground, the way to go
export function arrows(S) {
  const n = 13, g = new THREE.BufferGeometry(), v = []; for (const s of [-1, 1]) v.push(0, 0, .55, 0, 0, .05, s * .62, 0, -.55, 0, 0, .05, s * .62, 0, -1.0, s * .62, 0, -.55); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#ff4fa0', side: THREE.DoubleSide, transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), n); m.frustumCulled = false; m.renderOrder = 2; S.add(m); const o = new THREE.Object3D(); o.rotation.order = 'YXZ';
  return (path, t) => { m.visible = !!path; if (!path) return; const L = length(path); for (let i = 0; i < n; i++) { const d = 3 + ((i * 3.1 + t * 5) % (n * 3.1)), a = along(path, d), k = d > L - 1.5 ? 0 : Math.min(1, (d - 3) / 3, (3 + n * 3.1 - d) / 5); o.position.set(a.x, Math.max(G.floorAt(a.x, a.z), -.5) + .07, a.z); o.rotation.y = a.h; o.scale.setScalar(Math.max(.001, k * 1.35)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; };
}
