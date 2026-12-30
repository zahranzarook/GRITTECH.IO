// The neighbours. They are posed and drawn exactly like the players, and each one has something to do.
import * as THREE from './three.module.min.js';
import { Player, Extra, Prop, Hound, clip, run } from './rig.js';
import * as M from './moves.js';
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), any = a => a[Math.random() * a.length | 0];
const L = { loc: [1], grip: [0], hip: [0, -.015, 0], fL: [.10, 0, .02], fR: [-.10, 0, -.02], tL: [0, .25], tR: [0, -.25] };
const BEHIND = { hL: [.05, -.36, -.17], hR: [-.05, -.34, -.18], pL: [.9, 0, -.5], pR: [-.9, 0, -.5] };
// standing about
const behind = clip([[0, { ...L, ...BEHIND, spine: [-.03, 0, 0] }], [1.6, { hip: [.03, -.02, 0], hipR: [0, 0, .04], chest: [.02, .06, 0] }], [3.2, { hip: [0, -.015, 0], hipR: [0, 0, 0], chest: [0, 0, 0] }]], true);
const akimbo = clip([[0, { ...L, hL: [.20, -.24, .05], hR: [-.20, -.24, .05], pL: [1, .1, -.3], pR: [-1, .1, -.3], fL: [.14, 0, 0], fR: [-.14, 0, 0], spine: [-.02, 0, 0] }], [1.3, { hip: [-.03, -.02, 0], hipR: [0, 0, -.05] }], [2.8, { hip: [0, -.015, 0], hipR: [0, 0, 0] }]], true);
const shadeEyes = clip([[0, { ...L, hL: [.05, -.35, -.17], pL: [.9, 0, -.5], hR: [-.10, .43, .17], pR: [-1, .1, .3], spine: [.05, 0, 0], chest: [.04, .1, 0] }], [1.4, { hip: [.03, -.02, .02], chest: [.07, -.08, 0] }], [2.8, { hip: [0, -.015, 0], chest: [.04, .1, 0] }]], true);
const aiyo = clip([[0, { ...L }], [.22, { hL: [.13, .42, .04], hR: [-.13, .42, .04], pL: [1, .3, .1], pR: [-1, .3, .1], hip: [0, -.07, 0], spine: [.10, 0, 0] }], [.5, { chest: [.05, .25, 0] }], [.85, { chest: [.05, -.25, 0] }], [1.2, { chest: [.05, .2, 0] }], [1.55, { chest: [.05, -.15, 0] }], [1.9, { chest: [.05, .1, 0] }], [2.6, { chest: [.05, 0, 0] }]]);
const jump = clip([[0, { ...L, hip: [0, -.14, 0], hL: [.22, -.25, .15], hR: [-.22, -.25, .15], chest: [.12, 0, 0] }], [.18, { hip: [0, .10, 0], fL: [.10, .14, 0], fR: [-.10, .14, -.06], tL: [.6, .1], tR: [.6, -.1], hL: [.26, .58, .04], hR: [-.26, .58, .04], pL: [1, .1, 0], pR: [-1, .1, 0], chest: [-.05, 0, 0] }], [.36, { hip: [0, -.02, 0], fL: [.10, 0, 0], fR: [-.10, 0, 0], tL: [0, .2], tR: [0, -.2] }], [.50, { hip: [0, -.12, 0], hL: [.28, .44, .06], hR: [-.28, .44, .06] }]], true);
// the ice cream seller: a hand on the box, the other rings the bell now and then
const mind = clip([[0, { ...L, hL: [.26, -.22, .20], pL: [1, 0, -.3], hR: [-.22, -.12, .24], pR: [-.7, -.6, -.2] }], [1.4, { hip: [.03, -.02, 0], hipR: [0, 0, .04] }], [2.8, { hip: [0, -.015, 0], hipR: [0, 0, 0] }]], true);
const ring = []; for (let i = 0; i <= 9; i++) ring.push([.25 + i * .10, { hR: [-.24 + (i & 1 ? .07 : -.05), .12, .30], chest: [0, i & 1 ? .05 : -.03, 0] }]);
const bell = clip([[0, { ...L, hL: [.26, -.22, .20], pL: [1, 0, -.3], hR: [-.22, -.12, .24], pR: [-.7, -.6, -.2] }], ...ring, [1.5, { hR: [-.22, -.12, .24], chest: [0, 0, 0] }]]);
// sitting on the low wall, feet swinging
const SIT = { ...L, hip: [0, -.23, -.04], hipR: [-.08, 0, 0], spine: [.10, 0, 0], hL: [.24, -.30, .03], hR: [-.24, -.30, .03], pL: [.8, 0, -.7], pR: [-.8, 0, -.7], kL: [.10, .7, 1], kR: [-.10, .7, 1], fL: [.09, .12, .46], fR: [-.09, .12, .38] };
const sit = clip([[0, SIT], [.55, { fL: [.09, .13, .30], fR: [-.09, .13, .50] }], [1.1, { fL: [.09, .12, .46], fR: [-.09, .12, .38] }], [1.7, { fL: [.09, .13, .34], fR: [-.09, .13, .48], chest: [0, .08, 0] }], [2.3, SIT]], true);
// school children on the stands: straight backs, hands on their knees. Then clapping, both arms up, or hands on the head
const DESK = { ...L, hip: [0, -.44, -.10], hipR: [-.04, 0, 0], spine: [.05, 0, 0], hL: [.15, -.37, .33], hR: [-.15, -.37, .33], pL: [.8, 0, -.4], pR: [-.8, 0, -.4], kL: [.05, .4, 1], kR: [-.05, .4, 1], fL: [.09, 0, .36], fR: [-.09, 0, .36], tL: [0, .06], tR: [0, -.06] };
const desk = clip([[0, DESK], [1.2, { chest: [.02, .10, 0], head: [.03, .12, 0] }], [2.7, { chest: [0, -.06, .02], head: [0, -.10, 0] }], [4.1, DESK]], true);
const CLAP = { ...DESK, spine: [0, 0, 0], hL: [.035, .10, .34], hR: [-.035, .10, .34], pL: [.45, -1, -.1], pR: [-.45, -1, -.1] };
const clapping = clip([[0, CLAP], [.14, { hL: [.15, .12, .31], hR: [-.15, .12, .31] }], [.28, CLAP]], true);
const UP = { ...L, hip: [0, -.10, .06], spine: [-.04, 0, 0], hL: [.24, .54, .06], hR: [-.24, .54, .06], pL: [1, .1, 0], pR: [-1, .1, 0], fL: [.10, 0, .16], fR: [-.10, 0, .16] };
const upUp = clip([[0, UP], [.20, { hip: [0, .06, .06], fL: [.10, .10, .16], fR: [-.10, .10, .12], hL: [.30, .60, .02], hR: [-.18, .60, .08] }], [.40, UP], [.60, { hip: [0, -.02, .06], hL: [.18, .60, .08], hR: [-.30, .60, .02] }], [.80, UP]], true);
const ohNo = clip([[0, DESK], [.25, { hL: [.13, .42, .06], hR: [-.13, .42, .06], pL: [1, .3, .1], pR: [-1, .3, .1], spine: [.16, 0, 0], head: [.12, 0, 0] }], [1.0, { chest: [.04, .14, 0] }], [1.8, { chest: [.04, -.14, 0] }], [2.8, { chest: [.04, 0, 0] }]]);
const short = window.WORLD ? () => { } : (P, O) => { for (const f of [O.fL, O.fR]) { P[f + 2] *= .62; P[f + 1] *= .6; } };      // a sarong only allows small steps
const stroll = (P, O) => { P.set(BEHIND.hL, O.hL); P.set(BEHIND.hR, O.hR); P.set(BEHIND.pL, O.pL); P.set(BEHIND.pR, O.pR); P[O.chest + 1] *= .4; short(P, O); };
const WHITE = '#fff4e2', INK = '#2b2530';
const PAL = {
  tuk: ['#d8311f', '#2c2830', WHITE, '#2a2529', '#9aa3aa', '#7fb6c4', '#7a3b24', '#a9a08e', '#fff', '#ffcf3a', '#c9d2da', '#f06a8a', '#2fa9b8', '#c08a4a', '#5a9a3c', '#f28a2a'],
  stall: ['#d8311f', '#2c2830', WHITE, '#2a2529', '#9aa3aa', '#7fb6c4', '#7a3b24', '#a9a08e', '#fff', '#ffcf3a', '#c9d2da', '#f06a8a', '#2fa9b8', '#a8713c', '#c39a4e', '#f58a1c'],
  cart: ['#d8311f', '#3a3440', WHITE, '#2a2529', '#9aa3aa', '#7fb6c4', '#7a3b24', '#a9a08e', '#fff', '#ffcf3a', '#c9d2da', '#f2607f', '#7fd0dc', '#c08a4a', '#5a9a3c', '#dd9a4e'],
  dog: ['#d8311f', '#241a1c', '#f6e3c2', '#2a2529', '#9aa3aa', '#7fb6c4', '#7a3b24', '#a9a08e', '#fff', '#ffcf3a', '#c9d2da', '#ee7f86', '#7fd0dc', '#c98a4c', '#5a9a3c', '#dd9a4e'],
};
const LORRY = ['#2f7fa6', '#2c2830', WHITE, '#2a2529', '#9db3b8', '#8fc0cc', '#7d4a2e', '#f08a2c', '#fff', '#ffcf3a', '#c9d2da', '#e4503a', '#2f66c0', '#b9803f', '#3fa35c', '#9a4f2c'];
const GREEN = [...PAL.tuk]; GREEN[0] = '#1f8a5a';

// GRIT stickers for the tuk-tuks: a windscreen-style top banner, a flame stripe along the side and a badge on the hood
const LOGO = 'M1069 0 L1120 61 L1246 62 L1246 399 L1306 399 L1306 63 L1432 61 L1483 0Z M962 0 L961 399 L1022 399 L1023 0Z M481 0 L619 121 L591 61 L829 62 L525 248 L525 399 L586 354 L586 283 L665 234 L819 399 L901 399 L720 203 L891 96 L890 0Z M439 0 L382 0 L0 209 L350 399 L439 399 L438 176 L318 176 L260 208 L315 237 L378 238 L377 343 L127 208 L377 73 L379 114 L439 61Z';
const LIME = '#9cc858', NIGHT = '#101211', SUN = '#ffcf3a', FIRE = '#e8742e', PAPER = '#fff4e2';
const star = (x, X, Y, r, c) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i & 1 ? r * .45 : r; x.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } x.fill(); };
const words = (x, t, X, Y, px, wide, fill, edge, w, slant = 0) => { x.save(); x.translate(X, Y); x.transform(1, 0, slant, 1, 0, 0); x.font = `800 ${px}px GritSign, Bangers, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const k = Math.min(1.35, wide / x.measureText(t).width); x.scale(k, 1); x.lineJoin = 'round'; if (w) { x.lineWidth = w; x.strokeStyle = edge; x.strokeText(t, 0, 0); } x.fillStyle = fill; x.fillText(t, 0, 0); x.restore(); };
const DECALS = [
  { at: [-.13, 1.545, .672], w: 1.16, h: .235, px: [1160, 235], draw(x, W, H) {           // banner hanging from the roof
    const n = 13; x.fillStyle = SUN; x.beginPath(); x.rect(0, 0, W, H - 50); for (let i = 0; i < n; i++) x.arc((i + .5) * W / n, H - 50, W / n / 2, 0, Math.PI); x.fill();
    x.fillStyle = NIGHT; x.fillRect(0, 0, W, H - 62); x.fillStyle = LIME; x.fillRect(0, 0, W, 12); x.fillRect(0, H - 74, W, 12); for (const X of [52, W - 52]) star(x, X, (H - 62) / 2 + 2, 40, SUN); words(x, 'WWW.GRITTECH.IO', W / 2, (H - 62) / 2 + 6, 138, W - 215, PAPER, '', 0); } },
  { at: [-.075, .515, .628], w: 1.06, h: .235, px: [1060, 235], draw(x, W, H) {            // flames down the side
    const fl = (c, k, o) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, H * .5 - H * .5 * k); x.lineTo(W * .60, H * .5 - H * .5 * k); for (const [a, b, d, e] of [[.80, -.42, .995 - o, -.30], [.82, -.12, .74 - o, -.10], [.86, .0, .97 - o, .06], [.82, .16, .70 - o, .18], [.80, .34, .90 - o, .42]]) x.quadraticCurveTo(W * a, H * (.5 + b * k), W * d, H * (.5 + e * k)); x.lineTo(W * .5, H * .5 + H * .5 * k); x.lineTo(0, H * .5 + H * .5 * k); x.fill(); };
    fl(NIGHT, 1, 0); fl(FIRE, .88, .03); fl(SUN, .72, .08); fl(LIME, .56, .14); words(x, 'www.grittech.io', W * .425, H * .49, 150, W * .76, PAPER, NIGHT, 26, -.16); } },
  { at: [.845, 1.255, .655], w: .40, h: .58, px: [400, 580], draw(x, W, H) {               // badge on the hood
    x.save(); x.beginPath(); x.ellipse(W / 2, H / 2, W / 2 - 4, H / 2 - 4, 0, 0, 7); x.fillStyle = SUN; x.fill(); x.beginPath(); x.ellipse(W / 2, H / 2, W / 2 - 18, H / 2 - 18, 0, 0, 7); x.clip(); x.fillStyle = '#6b8f3d'; x.fillRect(0, 0, W, H); x.fillStyle = LIME; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; x.beginPath(); x.moveTo(W / 2, H / 2); x.lineTo(W / 2 + Math.cos(a) * H, H / 2 + Math.sin(a) * H); x.lineTo(W / 2 + Math.cos(a + .224) * H, H / 2 + Math.sin(a + .224) * H); x.fill(); } x.restore();
    star(x, W / 2, 112, 56, PAPER); star(x, 98, 150, 26, SUN); star(x, W - 98, 150, 26, SUN); x.fillStyle = NIGHT; x.fillRect(6, H / 2 - 74, W - 12, 148); x.fillStyle = SUN; x.fillRect(6, H / 2 - 74, W - 12, 9); x.fillRect(6, H / 2 + 65, W - 12, 9); x.save(); const k = 336 / 1483; x.translate((W - 336) / 2, H / 2 - 399 * k / 2); x.scale(k, k); x.fillStyle = PAPER; x.fill(new Path2D(LOGO), 'evenodd'); x.restore(); words(x, 'TECH', W / 2, H - 152, 92, 200, PAPER, NIGHT, 16); } }];
function stickers(S) {      // drawn once, shared by both tuk-tuks
  const mats = DECALS.map(d => { const c = document.createElement('canvas'); [c.width, c.height] = d.px; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const go = () => { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); d.draw(x, c.width, c.height); t.needsUpdate = true; }; go(); document.fonts?.load('800 40px GritSign', 'WGRITECHO.').then(go).catch(() => { }); return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); });
  return p => { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix = p.m; DECALS.forEach((d, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h), mats[i]); m.position.set(...d.at); m.renderOrder = 4; g.add(m); }); S.add(g); p.sticker = g; };
}

// a stadium has only its painted crowd (world.js). The dog can still get in
function stadium(S, F, place) {
  const H = F.hound = new Hound(S, PAL.dog); H.s.setScalar(1.06); H.off = true; let t = 0; const cheer = n => { t = n; place.cheer(true); };
  F.loose = b => { H.off = !b; }; F.lorry = () => false; F.react = happy => { if (happy) cheer(2.8); }; F.scene = (group, happy) => { if (happy) cheer(2.8); }; F.clap = () => cheer(1.2); F.view = group => ({ a: group ? .62 : -.62, up: 1.6 }); F.step = dt => { if (t > 0 && (t -= dt) <= 0) place.cheer(false); };
}

// the school ground has no sellers: only pupils sitting in their rows, and two teachers
function pupils(S, F, K, put, man, face, people, props, W_) {
  const kid = (girl, i) => ({ open: true, ...(W_ ? { style: girl ? 'pony' : 'short' } : { geo: [girl ? 'f_girl' : 'f_boy'] }), skin: ['#a56d44', '#b9805a', '#8f5a36', '#a86f48', '#c08a62', '#96603c'][i], shirt: '#fffaf0', trim: girl ? '#2c4f9a' : '#e4ecf0', shorts: girl ? '#f4efe4' : '#2c4f9a', hair: INK, sock: '#fffaf0', shoe: '#2c2830', scale: 1 });
  const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), UPV = new THREE.Vector3(0, 1, 0), N = 6, blocks = Array.from({ length: N }, () => K.map(() => [])), mid = []; let n = 0;
  K.forEach((s, j) => { mid.push(new THREE.Vector3(s.x, 1, s.z)); for (const p of s.seats) { const girl = s.girls ? 1 : 0, w = girl * 3 + (n * 7 + (n / 5 | 0)) % 3; n++; const k = p.k; M4.compose(new THREE.Vector3(p.x, p.y, p.z), q.setFromAxisAngle(UPV, s.ry + p.turn), new THREE.Vector3(k, k, k)); blocks[w][j].push(M4.clone()); } });
  const L = blocks.map((b, i) => { const p = new Extra(S, kid(i > 2, i), b); p.play(desk, 0, i * .7); p.busy = 0; return p; });
  const A = man('aunty', K[0].a - .125, 31.2, { skin: '#9c643c', shirt: '#2f8f7c', trim: '#ffcf3a', shorts: '#e8c23a', hair: '#3a3238', scale: .95 }), U = man('uncle', K[1].a + .125, 31.2, { skin: '#8f5a36', shirt: '#fffaf0', trim: '#dfe8ee', shorts: W_ ? '#3a3f4c' : '#fffaf0', hair: '#5a565c', scale: 1.02 }); A.play(akimbo, 0); U.play(behind, 0); A.busy = U.busy = 0;
  const H = F.hound = new Hound(S, PAL.dog); H.s.setScalar(1.06); H.off = true; props.push(H); F.loose = b => { H.off = !b; }; F.lorry = () => false; let clock = 0;
  const cheer = (p, c, e, t, at) => { p.later = at; p.next = [c, e, t]; };
  F.react = happy => { for (const p of L) happy ? cheer(p, Math.random() < .62 ? upUp : clapping, 1, rnd(2.2, 3), rnd(.35)) : cheer(p, ohNo, 3, 2.7, rnd(.4)); cheer(A, happy ? M.cheer : aiyo, happy ? 1 : 3, 2.4, .2); cheer(U, happy ? M.cheer : akimbo, happy ? 1 : 3, 2.4, .35); };
  F.clap = () => { for (const p of L) if (Math.random() < .7) cheer(p, clapping, 1, rnd(1.2, 2), rnd(.5)); };
  F.scene = (group, happy) => { F.react(happy); for (const p of L) p.later = rnd(.12); };
  F.view = group => K[group ? 0 : 1]; F.step = (dt, ball, live) => {
    clock += dt; for (const p of [...L, A, U]) {
      if (p.next && (p.later -= dt) <= 0) { const [c, e, t] = p.next; p.next = null; p.play(c, .2, rnd(.3)); p.expr.value = e; p.busy = t; } else if (p.busy > 0 && (p.busy -= dt) <= 0) { p.expr.value = 0; p.play(p === A ? akimbo : p === U ? behind : desk, .4, rnd(2)); }
      if (p === A || p === U) p.look = live ? ball : null; p.update(dt); }
  };
  const f = new THREE.Vector3(), d = new THREE.Vector3();
  F.cullStands = cam => { cam.getWorldDirection(f); const hor = Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.max(1, cam.aspect)); K.forEach((s, j) => { d.copy(mid[j]).sub(cam.position); const l = d.length(), on = l < 7 || Math.acos(Math.min(1, d.dot(f) / l)) < hor + 4 / l + .05; for (const p of L) p.stand(j, on, l); }); };
}

export function makeFolk(S, ring0, place) {
  // gap: where a road runs through the ground, the neighbours stand on both pavements instead of in the middle
  const gap = place?.gap || 0, warp = a => gap && Math.abs(a) < 1.3 ? a + Math.sign(a) * gap * Math.min(1, (1.3 - Math.abs(a)) / .9) : a;
  let turnBy = 0, near = 0; const ringFlat = (a, r) => ring0(a + turnBy, r - near), ringAt = (a, r) => ringFlat(warp(a), r);
  const F = { warp }, props = [], people = [], faceFlat = a => -(a + turnBy), face = a => faceFlat(warp(a));
  const put = (o, a, r, y = 0) => { const [x, z] = ringAt(a, r); o.pos.set(x, y, z); o.a = a; o.rr = r; return o; };
  const prop = (n, pal, a, r, turn = 0, sc = 1, shadow = true) => { const p = put(new Prop(S, n, pal, shadow), a, r); p.turn = turn; p.r.y = face(a) + turn; p.s.setScalar(sc); p.set(); props.push(p); return p; };
  const W_ = window.WORLD;      // the international game: no tuk-tuks, and the neighbours wear shirts and shorts
  const man = (n, a, r, o) => { const p = put(new Player(S, { open: true, ...(W_ ? { style: { aunty: 'long', girl: 'pony' }[n] || 'short', ...(n === 'seller' && { hat: 'cap' }) } : { geo: ['f_' + n] }), ...o, ...(W_ && o.scale < .8 && { sock: '#fffaf0' }), shoe: o.shoe || '#6a4a35', sock: o.sock || o.skin }), a, r); p.yaw = face(a); p.y = 0; p.expr.value = 0; p.busy = 0; people.push(p); return F[n] = p; };
  let H, D, cross = [], pass = () => { }; const K = place?.stands;
  if (place?.world) { stadium(S, F, place); props.push(H = F.hound); } else if (K) pupils(S, F, K, put, man, face, people, props, W_); else {
  if (!W_) { F.tuk = prop('p_tuk', PAL.tuk, -.215, 29.7, .22, 1.12); const tuk2 = prop('p_tuk', GREEN, -1.12, 30.4, -.3, 1.12), stick = stickers(S); stick(F.tuk); stick(tuk2); } prop('p_stall', PAL.stall, -.338, 29.9, .06, 1.02); F.cart = prop('p_cart', PAL.cart, .160, 28.9, .16, 1);
  if (!place?.score) for (const [a, r] of [[.045, 31.6], [-.66, 31.6], [1.22, 31.6]]) prop('p_lamp', PAL.tuk, a, r, 0, 1.05);
  for (const a of [.47, .92]) prop('p_bench', PAL.stall, a, 29, 0, 1.05); prop('p_wall', PAL.stall, .278, 28.95, 0, 1);
  // people
  const U = man('uncle', -.115, 28.0, { skin: '#8f5a36', shirt: WHITE, trim: '#efe2c8', shorts: '#4a6fb0', hair: '#c9c6c4', scale: 1.0 });
  const I = man('seller', .143, 28.75, { skin: '#7d4b2c', shirt: '#f2b632', trim: WHITE, shorts: '#8a3f5e', hair: INK, strap: '#ffcf3a', scale: 1.0 });
  const A = man('aunty', -.277, 29.0, { skin: '#9c643c', shirt: '#d6447a', trim: '#ffcf3a', shorts: '#2f8f7c', hair: '#4a4048', scale: .93 });
  const B = man('boy', .263, 29.0, { skin: '#8f5a36', shirt: '#fffaf0', trim: '#dfe8ee', shorts: '#2c4f9a', hair: INK, sock: '#fffaf0', shoe: '#2c2830', scale: .74 });
  const G = man('girl', .291, 29.0, { skin: '#a56d44', shirt: '#fffaf0', trim: '#2c4f9a', shorts: '#f2ece0', hair: INK, sock: '#fffaf0', shoe: '#2c2830', scale: .70 });
  U.play(behind, 0); I.play(mind, 0); A.play(akimbo, 0, .7); B.play(sit, 0); G.play(sit, 0, .8);
  // the dog is three pieces: body, a head that follows the ball, and a tail
  D = put({ pos: new THREE.Vector3(), hop: 0, ly: 0, lp: 0 }, -.066, 28.5); F.dog = D; D.b = prop('p_dog', PAL.dog, -.066, 28.5, 0, 1.15); D.h = prop('p_doghead', PAL.dog, -.066, 28.5, 0, 1.15, false); D.t = prop('p_dogtail', PAL.dog, -.066, 28.5, 0, 1.15, false);
  H = F.hound = new Hound(S, PAL.dog); H.s.setScalar(1.06); H.off = true; props.push(H);        // the same dog when it gets loose
  F.loose = b => { H.off = !b; for (const p of [D.b, D.h, D.t]) p.off = b; };
  // the ring road behind the flower bed. The scrap lorry crawls along it now and then.
  const ROAD = .02, RR = 35.8, TR = F.truck = { a: 0, dir: 1, on: false, t: 0, puff: 0, parts: ['p_lorry', 'p_lload', 'p_lwheel', 'p_lwheel'].map(n => { const q = prop(n, LORRY, 0, RR, 0, .92, false); q.off = true; return q; }) };
  const under = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: '#4a3c4c', transparent: true, opacity: .42, depthWrite: false })); under.scale.set(3.3, 1.35, 1); under.rotation.order = 'YXZ'; under.rotation.x = -Math.PI / 2; under.renderOrder = 0; under.visible = false; S.add(under);
  F.lorry = () => { if (TR.on) return false; TR.on = true; TR.dir = 1; TR.a = -.86; TR.t = 0; return true; };
  const driveLorry = dt => {
    if (TR.on) { TR.t += dt; TR.a += dt * 3.3 / RR; if (TR.a > .92) TR.on = false; }
    under.visible = TR.on; for (const q of TR.parts) q.off = !TR.on; if (!TR.on) return;
    const [x, z] = ringAt(TR.a, RR), y = face(TR.a), k = .92, c = Math.cos(y), s = Math.sin(y), t = TR.t, bump = Math.abs(Math.sin(t * 2.1)) * Math.sin(t * 17) * .018 + Math.sin(t * 31) * .006, roll = Math.sin(t * 2.7) * .012 + Math.sin(t * 9) * .004;
    const at = (q, lx, ly, rz) => { q.pos.set(x + lx * k * c, ROAD + ly * k, z - lx * k * s); q.a = TR.a; q.rr = RR; q.r.y = y; q.r.z = rz; q.set(); };
    at(TR.parts[0], 0, bump, roll); at(TR.parts[1], 0, bump * 1.6 + Math.max(0, Math.sin(t * 13)) * .012, roll * 1.9 + Math.sin(t * 11) * .005); at(TR.parts[2], 2.42, .47, -t * 7); at(TR.parts[3], -1.55, .47, -t * 7);
    const [ux, uz] = ringAt(TR.a, RR); under.position.set(ux, ROAD + .03, uz); under.rotation.y = y; TR.puff -= dt; if (TR.puff < 0) { TR.puff = rnd(.35, .7); F.onPuff?.(new THREE.Vector3(x - 3.0 * k * c, ROAD + .5, z + 3.0 * k * s)); }
  };

  // on the other grounds people also walk round the outside, and stray dogs trot about
  const WK = place?.walkers, passers = [], strays = [];
  if (WK) {
    const LOOK = WK.pupils ? [['boy', .76], ['girl', .72], ['boy', .80], ['girl', .76], ['aunty', .94]] : [['uncle', 1], ['aunty', .93], ['girl', .72], ['seller', .98], ['boy', .76], ['aunty', .95]], TOP = ['#5fae8a', '#e98a3a', '#fffaf0', '#7fa8d8', '#fffaf0', '#c95a8a'], LOW = ['#7a3b2c', '#4a3f7a', '#2c4f9a', '#3a3f4c', '#2c4f9a', '#2f8f7c'];
    for (let i = 0; i < WK.n; i++) { const [n, scale] = LOOK[i % 6], kid = scale < .85, a = -.52 + i * 2 * Math.PI / WK.n, held = F[n]; const p = man(n, a, WK.r + (i % 3 - 1) * .35, { skin: ['#8f5a36', '#a56d44', '#7d4b2c'][i % 3], shirt: kid ? '#fffaf0' : TOP[i], trim: kid ? '#dfe8ee' : '#ffe9c0', shorts: kid ? (n === 'girl' ? '#f2ece0' : '#2c4f9a') : LOW[i], hair: n === 'uncle' ? '#8d8988' : INK, ...(kid && { sock: '#fffaf0', shoe: '#2c2830' }), scale }); F[n] = held; p.dir = i & 1 ? -1 : 1; p.v = kid ? 1.25 : 1; p.a0 = a; p.play(run(1), 0); p.mod = n === 'uncle' ? stroll : n === 'aunty' || n === 'seller' ? short : null; p.ph = i * .37; passers.push(p); }
    for (let i = 0; i < (place.hounds || 0); i++) { const d = new Hound(S, i ? PAL.dog.map(c => ({ '#c98a4c': '#4a3f42', '#dd9a4e': '#6a5a55' })[c] || c) : PAL.dog); d.s.setScalar(.98); d.go = 0; d.t = i * 3; put(d, i ? -.62 : .42, 32.9); d.dir = i ? 1 : -1; props.push(d); strays.push(d); }
  }
  // in the flats the ground is also the way home: people cut across it, but nobody steps in front of a ball
   for (let i = 0; i < (place?.cross || 0); i++) { const [n, z, scale, shirt, low] = [['aunty', -11.2, .94, '#7fa8d8', '#8a3f5e'], ['uncle', -20.6, 1, '#cfe0c0', '#7a3b2c'], ['boy', -6.6, .78, '#fffaf0', '#2c4f9a']][i], held = F[n], p = man(n, 0, 0, { skin: ['#a56d44', '#7d4b2c', '#8f5a36'][i], shirt, trim: '#ffe9c0', shorts: low, hair: n === 'uncle' ? '#c9c6c4' : INK, ...(n === 'boy' && { sock: '#fffaf0', shoe: '#2c2830' }), scale }); F[n] = held; people.splice(people.indexOf(p), 1); p.x = -18 + i * 15; p.z0 = place.crossAt?.[i] ?? z; p.dir = i & 1 ? -1 : 1; p.wait = 0; p.mod = n === 'boy' ? null : short; p.play(run(1), 0); cross.push(p); }
  if (cross.length) F.clear = b => { F.held = b; if (b) for (const p of cross) if (Math.abs(p.x) < 9) p.x = p.x < 0 ? -9 : 9; };        // out of the way of the bread seller
  pass = dt => {
    for (const p of cross) { const ax = Math.abs(p.x), inward = p.x * p.dir < 0, stop = F.held || F.busyPitch && inward && ax > 3.4 && ax < 4.4, v = stop ? 0 : F.busyPitch && ax <= 3.4 ? 3.6 : 1.15; if ((p.wait -= dt) > 0) continue; p.x += p.dir * v * dt; if (p.x * p.dir > 29) { p.dir *= -1; p.wait = rnd(1, 7); } p.pos.set(p.x, 0, p.z0); p.play(v ? run(v) : akimbo, .25); if (v) p.mod = p.scale < .9 || v > 2 ? null : short; else p.mod = null; p.yaw += Math.atan2(Math.sin((v ? p.dir * Math.PI / 2 : Math.atan2(-p.x, 6)) - p.yaw), Math.cos((v ? p.dir * Math.PI / 2 : Math.atan2(-p.x, 6)) - p.yaw)) * (1 - Math.exp(-dt * 7)); p.update(dt); }
    for (const p of passers) { p.a += p.dir * dt * p.v / p.rr; const [x, z] = ringFlat(p.a, p.rr); p.pos.set(x, 0, z); p.yaw = p.dir * Math.PI / 2 + faceFlat(p.a); p.update(dt); }
    for (const d of strays) { d.t -= dt; if (d.t < 0) { d.go = d.go ? 0 : 1; d.t = d.go ? rnd(4, 9) : rnd(3, 7); if (d.go && Math.random() < .4) d.dir *= -1; } d.k += (d.go * .34 - d.k) * (1 - Math.exp(-dt * 6)); d.a += d.dir * dt * d.k * 5 / d.rr; const [x, z] = ringFlat(d.a, d.rr); d.pos.set(x, 0, z); d.r.y = d.dir * Math.PI / 2 + faceFlat(d.a); d.ph += dt * d.k * 4.2; d.wag = 1 - d.go; d.ly = d.go ? 0 : Math.sin(clock * .6 + d.rr) * .9; d.pose(clock); }
  };

  const turn = (p, y, dt, k = 5) => { let d = y - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); p.yaw += d * (1 - Math.exp(-dt * k)); };
  const mood = (p, c, e, t, at = 0) => { p.mod = null; p.rate = 1; p.play(c, .18, at); p.expr.value = e; p.busy = t; };
  let plan = { do: 'watch', t: 3 }, ringT = 9, clock = 0;
  F.react = happy => { if (happy) { mood(U, any([jump, M.baila, M.cheer]), 1, 2.6); mood(I, M.cheer, 1, 2.6, rnd(.5)); mood(A, M.cheer, 1, 2.6, rnd(.6)); for (const k of [B, G]) { mood(k, jump, 2, 2.6, rnd(.4)); k.down = 1; } D.hop = 2.6; } else { mood(U, aiyo, 3, 2.7); mood(A, aiyo, 3, 2.7, -.15); mood(I, akimbo, 3, 2.6); } };
  F.scene = (group, happy) => { put(U, -.122, 28.0); U.yaw = face(U.a); U.look = null; plan = { do: 'watch', t: 4, c: akimbo }; F.react(happy); for (const p of people) p.mix = 1; };
  F.step = (dt, ball, live) => {
    clock += dt; const look = live ? ball : null;
    for (const p of [U, I, A, B, G]) if (p.busy > 0 && (p.busy -= dt) <= 0) { p.expr.value = 0; p.play({ seller: mind }[p === I ? 'seller' : ''] || (p === A ? akimbo : p === U ? behind : sit), .35, p === G ? .8 : 0); if (p === U) plan = { do: 'watch', t: 2 }; }
    // the uncle strolls up and down with his hands behind him, and stops when something is happening
    if (U.busy <= 0) {
      plan.t -= dt; if (live && plan.do === 'walk') plan = { do: 'watch', t: 4, c: any([shadeEyes, akimbo, behind]) };
      if (plan.t <= 0 && !live) plan = plan.do === 'walk' ? { do: 'watch', t: rnd(3, 7), c: any([behind, akimbo, shadeEyes]) } : { do: 'walk', to: U.a > -.105 ? rnd(-.158, -.13) : rnd(-.09, -.04), t: 9 };
      if (plan.do === 'walk') { const d = Math.sign(plan.to - U.a), a = U.a + d * dt * .95 / U.rr; turn(U, (d > 0 ? 1 : -1) * Math.PI / 2 + face(U.a), dt); put(U, a, 28.0); U.play(run(1), .3); U.mod = stroll; U.ph += dt * .45; if ((plan.to - a) * d <= 0) plan.t = 0; }
      else { turn(U, face(U.a), dt); if (U.mod) U.mod = null; U.play(plan.c || behind, .4); }
    } else turn(U, face(U.a), dt, 9);
    if (I.busy <= 0) { ringT -= dt; if (ringT <= 0 && !live) { ringT = rnd(13, 24); I.play(bell, .2); I.ringing = 1.6; F.onBell?.(); } if (I.ringing > 0 && (I.ringing -= dt) <= 0) I.play(mind, .3); }
    for (const k of [B, G]) { const want = k.busy > 0 ? .36 : 0; k.off = (k.off || 0) + (want - (k.off || 0)) * (1 - Math.exp(-dt * 12)); put(k, k.a, 29.0 - k.off); }
    for (const p of [U, I, A, B, G]) { p.look = p.busy > 0 ? null : look; p.update(dt); }
    driveLorry(dt); pass(dt);
    // dog
    D.hop = Math.max(0, D.hop - dt); const h = D.hop > 0 ? Math.abs(Math.sin(D.hop * 8)) : 0, e = 1 - Math.exp(-dt * 7), T = look || U.pos; let ly = Math.atan2(T.x - D.pos.x, T.z - D.pos.z) - face(D.a); ly = Math.atan2(Math.sin(ly), Math.cos(ly)); D.ly += (Math.max(-1.2, Math.min(1.2, ly)) - D.ly) * e;
    const y0 = face(D.a), sc = 1.15, at = (p, x, y, z) => { p.pos.set(D.pos.x + (x * Math.cos(y0) + z * Math.sin(y0)) * sc, h * .22 + y * sc, D.pos.z + (-x * Math.sin(y0) + z * Math.cos(y0)) * sc); p.r.y = y0; };
    at(D.b, 0, 0, 0); at(D.h, 0, .655, .105); D.h.r.y = y0 + D.ly; D.h.r.x = -.08 + Math.sin(clock * 5) * .03 - h * .2; D.h.r.z = Math.sin(clock * .7) * .10; at(D.t, 0, .10, -.27); D.t.r.y = y0 + Math.sin(clock * (D.hop > 0 ? 22 : 9)) * .6; D.b.set(); D.h.set(); D.t.set();
  };
  // draw only what this camera can see, with fewer triangles when it is far away
  // when the player bowls, the street is behind the batter instead
  }
  F.side = back => { const t = back ? Math.PI : 0; if (t === turnBy) return; turnBy = t; lay(); }; F.inset = r => { near = r; lay(); };
  const lay = () => { for (const p of props) if (p !== H) { put(p, p.a, p.rr); p.r.y = face(p.a) + (p.turn || 0); p.set(); } if (D) put(D, D.a, D.rr); for (const p of people) { put(p, p.a, p.rr); p.yaw = face(p.a); p.warm = false; } };
  const f = new THREE.Vector3(), d = new THREE.Vector3();
  F.cull = cam => { F.cullStands?.(cam); cam.getWorldDirection(f); const hor = Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.max(1, cam.aspect)) + .12, c = Math.cos(Math.min(3, hor)); for (const o of [...props, ...people, ...cross]) { d.copy(o.pos).sub(cam.position); const l = d.length(); o.group.visible = (l < 5 || d.dot(f) / l > c) && !o.off; o.detail(l < 14); if (o.sticker) { o.sticker.visible = o.group.visible; o.sticker.matrixWorldNeedsUpdate = true; } } };
  F.people = people; F.props = props; return F;
}
export { PAL };
