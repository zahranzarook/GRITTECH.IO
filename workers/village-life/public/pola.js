// Games Pola: a lane of stalls, each stall is a game.
import { Kit, solid, sign, rnd } from './kit.js';
const PI = Math.PI, K = '#1b1a2b';
// Where makers send games and where the approved ones are. Games come from the internet when tapped, so Village Life stays small.
export const HOME = window.POLA_HOME || 'https://pola.grittech.io';
// The apps show the pola only when they say so: window.POLA = true (Apple and Google have their own rules for games inside an app).
export const ON = window.POLA ?? !(window.Capacitor || /Electron/i.test(navigator.userAgent));
const C = ['#2f6fd0', '#e8432e', '#29b5a8', '#8a4fd0', '#ffc61e', '#e8742e', '#d6447a', '#2f9f5a'];
export const GAMES = [{ id: 'boomer', n: 'Boomer Code', by: 'GRIT', from: 'Colombo', kind: 'Maze', t: 'Catch the grumpy coders before your tokens run out. Just for fun.', how: 'Hold an arrow to run. Bring every coder to the cage.', pic: 'art/pola/boomer.webp', url: 'https://boomercode.grittech.io/', own: true }];
export let STALLS_ALL = 100;
// the list is asked for while the game loads; a slow or missing answer never holds the village up
if (ON) try { const r = await fetch(HOME + '/list.json', { signal: AbortSignal.timeout(1800) }), d = await r.json(); STALLS_ALL = d.stalls; for (const g of d.games) if (/^\w+$/.test(g.id) && +g.v) GAMES.push({ ...g, pic: `${HOME}/c/${g.id}-${+g.v}.${g.pic}`, url: `${HOME}/g/${g.id}-${+g.v}/index.html` }); } catch { /* only our own stall today */ }
GAMES.forEach((g, i) => g.c = C[i % C.length]);
export const SPOTS = []; const X0 = 1.5, Z0 = 224, DZ = 6.1;
for (let i = 0; i < 8; i++) { const s = i & 1 ? 1 : -1; SPOTS.push({ x: X0 + s * 5.3, z: Z0 + (i >> 1) * DZ, ry: -s * PI / 2, g: GAMES[i], no: i + 1 }); }
const img = {}; const pic = (id, go) => { const i = img[id] ||= Object.assign(new Image(), { crossOrigin: 'anonymous', src: GAMES.find(g => g.id === id).pic }); if (i.complete && i.width) return i; i.addEventListener('load', go); };
const fit = (x, t, f, px, X, Y, W, c) => { x.font = f.replace('%', px | 0); x.fillStyle = c; x.fillText(t, X, Y, W); };
const BULB = ['#ffe27a', '#ff8f6b', '#8ff0e0', '#ffb3d6'];
function rope(k, a, b, sag, n, bulbs) { const P = i => { const u = i / n; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]; }; const F = ['#e8432e', '#ffc61e', '#29b5a8', '#fff4dc', '#f28ab0', '#2f8fd0'];
  for (let i = 0; i < n; i++) { const p = P(i), q = P(i + 1); k.tube(p, q, .018, .018, '#3a2a22', { seg: 4, line: false, cap: false }); const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], d = [(q[0] - p[0]) * .42, 0, (q[2] - p[2]) * .42];
    if (bulbs) k.blob(m[0], m[1] - .13, m[2], .10, .13, .10, BULB[i % 4], { detail: 1 }); else k.tri([m[0] - d[0], m[1], m[2] - d[2]], [m[0] + d[0], m[1], m[2] + d[2]], [m[0], m[1] - .48, m[2]], F[i % 6], 3); } }
function stall(S, h, wall, shadow) {
  const k = new Kit(), g = h.g, c = g ? g.c : '#b9a988', w = '#7a5230';
  for (const a of [-2.2, 2.2]) { k.tube([a, 0, 1.3], [a, 2.9, 1.3], .075, .065, w); k.tube([a, 0, -1.5], [a, 3.4, -1.5], .075, .065, w); }
  k.box(0, 1.5, -1.45, 4.4, 3.0, .1, g ? '#8a5f3a' : '#a98a5e'); for (let i = 0; i < 7; i++) k.box(-1.9 + i * .63, 1.35, -1.38, 0.05, 2.9, .03, '#6b472a', { line: false });
  for (let q = 0; q < 8; q++) { const a = -2.6 + q * .65, b = a + .65, C = q & 1 ? '#fff4dc' : c; k.quad([a, 3.5, -1.75], [a, 2.86, 1.95], [b, 2.86, 1.95], [b, 3.5, -1.75], C, 3, [0, .95, .3]); k.tri([a, 2.86, 1.95], [b, 2.86, 1.95], [(a + b) / 2, 2.58, 1.97], C, 3, [0, .3, .95]); }
  k.box(0, .52, 1.0, 4.1, .96, .7, g ? c : '#a98a5e'); k.box(0, .52, 1.36, 3.7, .6, .03, '#ffe9a8', { line: false }); k.box(0, 1.05, 1.0, 4.4, .12, .95, '#a8713c');
  if (g) { // a small arcade box with a stick and buttons
    k.box(-1.35, 1.2, 1.05, .95, .2, .55, K); k.tube([-1.6, 1.3, 1.05], [-1.6, 1.55, 1.05], .03, .03, '#cfd6de'); k.blob(-1.6, 1.62, 1.05, .1, .1, .1, '#ee4630'); for (const [a, d] of [[-1.3, '#ffc61e'], [-1.08, '#5fe0cf']]) k.tube([a, 1.3, 1.08], [a, 1.35, 1.08], .085, .085, d, { seg: 10 });
  } else k.box(.9, 1.25, 1.0, .9, .3, .5, '#c98a3f');
  rope(k, [-2.5, 2.96, 1.75], [2.5, 2.96, 1.75], .16, 9, true); solid(S, k, h);
  const put = (m, u, y, v, rx = 0) => { m.position.set(h.x + u * Math.cos(h.ry) + v * Math.sin(h.ry), y, h.z - u * Math.sin(h.ry) + v * Math.cos(h.ry)); m.rotation.order = 'YXZ'; m.rotation.y = h.ry; m.rotation.x = rx; S.add(m); return m; };
  // the name board on the roof, leaning a little to the lane
  const B = sign(4.7, 1.0, 940, (x, W, H) => { x.fillStyle = K; x.fillRect(0, 0, W, H); x.fillStyle = g ? c : '#f6ead0'; x.fillRect(12, 12, W - 24, H - 24); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; if (g) { x.font = `400 ${H * .60 | 0}px Bangers`; x.lineWidth = 20; x.strokeStyle = K; x.strokeText(g.n, W / 2, H * .44, W * .9); fit(x, g.n, '400 %px Bangers', H * .60, W / 2, H * .44, W * .9, '#fff4dc'); x.font = `800 ${H * .2 | 0}px Baloo`; const m = x.measureText('by ' + g.by).width + 40; x.fillStyle = '#fff4dc'; x.beginPath(); x.roundRect(W / 2 - m / 2, H * .73, m, H * .2, 14); x.fill(); fit(x, 'by ' + g.by, '800 %px Baloo', H * .19, W / 2, H * .84, W, K); } else { fit(x, 'Your game here', '400 %px Bangers', H * .5, W / 2, H * .5, W * .88, '#6b3f28'); } });
  put(B, 0, 3.78, 1.55, -.06);
  const arcade = put(sign(2.7, 1.8, 720, function d(x, W, H) { x.fillStyle = K; x.fillRect(0, 0, W, H); if (g) { const i = pic(g.id, () => d2()); if (i) x.drawImage(i, 14, 14, W - 28, H - 28); } else { x.fillStyle = '#f6ead0'; x.fillRect(14, 14, W - 28, H - 28); x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, 'Empty stall', '400 %px Bangers', 92, W / 2, H * .36, W * .8, '#3d5a4c'); fit(x, 'Made a fun game?', '800 %px Baloo', 46, W / 2, H * .60, W * .84, '#6b3f28'); fit(x, 'Open a stall', '800 %px Baloo', 46, W / 2, H * .74, W * .84, '#6b3f28'); } }), .62, 1.98, -1.34); function d2() { arcade.again(); }
  const a = h.x, z = h.z; wall(a, z, 4.5, 3.2, h.ry); shadow.push([a, z, 5.2, 3.7, h.ry, 2.9]);
}
export function buildPola(S, { wall, disc, shadowBoxes, dirtSpots }) {
  for (const h of SPOTS) stall(S, h, wall, shadowBoxes);
  for (let i = 0; i < 6; i++) dirtSpots.push([X0, 218 + i * 5.6, 8.5]);
  const k = new Kit(), gz = 217.6; for (const s of [-1, 1]) { k.tube([s * 3.7, 0, 0], [s * 3.7, 5.3, 0], .16, .13, '#7a5230'); k.box(s * 3.7, .25, 0, .7, .5, .7, '#b0a699'); k.blob(s * 3.7, 5.45, 0, .22, .22, .22, '#ffc61e'); disc(X0 + s * 3.7, gz, .3); } rope(k, [-3.7, 3.35, -.1], [3.7, 3.35, -.1], .22, 15, true); solid(S, k, { x: X0, z: gz });
  const b = sign(7.3, 1.75, 1400, (x, W, H) => { x.fillStyle = K; x.fillRect(0, 0, W, H); x.fillStyle = '#ee4630'; x.fillRect(14, 14, W - 28, H - 28); x.fillStyle = '#ffc61e'; for (let i = 0; i < 28; i++) for (const y of [34, H - 34]) { x.beginPath(); x.arc(44 + i * (W - 88) / 27, y, 8, 0, 7); x.fill(); } x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = K; x.lineWidth = 26; x.font = `400 ${H * .5 | 0}px Bangers`; x.strokeText('Games Pola', W / 2, H * .41); fit(x, 'Games Pola', '400 %px Bangers', H * .5, W / 2, H * .41, W * .9, '#ffc61e'); fit(x, 'ගේම්ස් පොළ', '800 %px SinhalaV', H * .21, W / 2, H * .765, W * .8, '#fff4dc'); });
  b.position.set(X0, 4.45, gz - .2); b.rotation.y = PI; S.add(b);
  const r = new Kit(); for (let i = 0; i < 4; i++) { const z = 221 + i * DZ; rope(r, [X0 - 3.5, 3.9, z], [X0 + 3.5, 3.9, z + (i & 1 ? -1.4 : 1.4)], .42, 12, i & 1); for (const s of [-1, 1]) r.tube([X0 + s * 3.5, 2.6, s < 0 ? z : z + (i & 1 ? -1.4 : 1.4)], [X0 + s * 3.5, 3.95, s < 0 ? z : z + (i & 1 ? -1.4 : 1.4)], .05, .045, '#7a5230'); } solid(S, r);
}
