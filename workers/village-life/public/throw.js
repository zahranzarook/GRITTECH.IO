// Throw and catch, the small ball game of the village: three friends, a ball, ten throws. cricket.html loads this file in place of cricket.js
// when "Throw and catch" was chosen from the grounds. throw-aim.js knows where a ball goes; here are the people, the buttons and the order of things.
import * as THREE from './three.module.min.js';
import { Player, world, clip } from './rig.js';
import * as M from './moves.js';
import { standAt } from './live.js';
import { buildScene } from './field.js';
import { play, unlock, hush, mute, quiet, snd } from './audio.js';
import { makePost } from './post.js';
import { Kit, solid } from './kit.js';
import { HAND, HAND_MIN, HAND_MAX, nearest, arm, plan, green, shoot, greenShot } from './throw-aim.js';

const $ = (i) => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const WORLD = window.WORLD = !!window.WORLD || new URLSearchParams(location.search).has('world'), si = (t) => WORLD ? '' : `<small lang="si">${t}</small>`;
const kept = {}, store = { get(k, d) { try { return JSON.parse(localStorage.getItem('lostball.' + k)) ?? d; } catch { return kept[k] ?? d; } }, set(k, v) { try { localStorage.setItem('lostball.' + k, JSON.stringify(v)); } catch { kept[k] = v; } } };
// the money is the same as in the open world
const purse = { get() { try { return JSON.parse(localStorage.getItem('gamelife.rs')) ?? 50; } catch { return kept.rs ?? 50; } }, add(n) { const v = purse.get() + n; try { localStorage.setItem('gamelife.rs', JSON.stringify(v)); } catch { kept.rs = v; } } };
const TOTAL = 10, PAY = 10, EXTRA = 5, PRIZE = 20, NAMES = WORLD ? ['Sam', 'Mia', 'Leo'] : ['Nimal', 'Kumari', 'Sunil'];
document.body.dataset.ground = 'throw'; document.title = 'Throw and catch: Village ' + (WORLD ? 'Cricket' : 'Life');

// ---------- what is on the screen. The cricket page brings its look and its loading picture, everything else is made here
document.head.insertAdjacentHTML('beforeend', `<style>
#ui{--k:1}#ui [lang=si]{font-family:Baloo,Kiyana,'Sinhala Sangam MN','Noto Sans Sinhala',sans-serif}
.tl2{position:absolute;left:calc(12px + var(--sl));top:calc(12px + var(--st))}.tl2 .pill{margin:0;min-height:36px;font-size:16px}.tl2 i{width:17px;height:17px;border-radius:50%;border:2px solid var(--ink);background:var(--y)}
#row{position:absolute;left:50%;top:calc(12px + var(--st));transform:translateX(-50%);background:var(--r);color:#fff;border:3px solid var(--ink);border-radius:14px;padding:5px 15px 2px;font:400 25px/1.1 Bangers;text-align:center;white-space:nowrap}#row small{display:block;font:800 14px/1.25 Baloo}#row.up{animation:flip .45s}
.tr2{position:absolute;right:calc(12px + var(--sr));top:calc(12px + var(--st))}
#sides{position:absolute;left:calc(12px + var(--sl));right:calc(12px + var(--sr));bottom:calc(282px + var(--sb));display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;pointer-events:none}
#sides button{pointer-events:auto;height:58px;display:flex;align-items:center;gap:8px;background:var(--cream);border:3px solid var(--ink);border-radius:16px;padding:0 7px;box-shadow:0 4px 0 #1b1a2baa;font:800 17px/1.1 Baloo;text-align:left}#sides [aria-pressed=true]{background:var(--y);box-shadow:0 0 0 3px #fff,0 6px 0 2px #1b1a2baa}#sides img{flex:none;width:42px;height:42px;border-radius:50%;border:2.5px solid var(--ink);background:#8fc3cf}#sides small{display:block;font:800 14px/1.3 Baloo}
#chal{display:none;position:absolute;left:50%;bottom:calc(282px + var(--sb));transform:translateX(-50%);background:var(--r);color:#fff;border:3px solid var(--ink);border-radius:16px;box-shadow:0 4px 0 #1b1a2baa;padding:5px 18px 4px;text-align:center;white-space:nowrap}#chal b{display:block;font:400 26px/1.1 Bangers;letter-spacing:.4px}#chal small{display:block;font:800 14px/1.3 Baloo}.chal #chal{display:block}.chal #sides{display:none}
#hand,#pull{position:absolute;bottom:calc(8px + var(--sb));pointer-events:auto;touch-action:none;cursor:pointer;background:none;padding:0;overflow:visible}#hand{left:calc(4px + var(--sl));width:170px;height:262px}#pull{right:calc(8px + var(--sr));width:186px;height:262px}#hand svg,#pull svg{display:block;width:100%;height:100%;overflow:visible;pointer-events:none}#hand:focus-visible,#pull:focus-visible{outline:4px solid #fff;border-radius:20px}
#handT{position:absolute;left:10px;top:0;background:var(--ink);color:var(--cream);border-radius:11px;padding:3px 11px;font:800 15px/1.3 Baloo;white-space:nowrap}
svg text{font-family:Bangers;fill:#1b1a2b}svg .s{font:800 14px Kiyana,'Sinhala Sangam MN','Noto Sans Sinhala',sans-serif}
#ctl{transition:opacity .25s}.busy #ctl{opacity:.3}.busy #ctl *{pointer-events:none!important}
#toast{white-space:normal;width:max-content;max-width:min(88vw,460px);text-align:center;top:calc(92px + var(--st))}#toast.big{font-size:42px;line-height:1.05;border:3px solid var(--ink);border-radius:16px;padding:9px 24px 5px}#toast small{display:block;font:800 16.500px/1.3 Baloo;letter-spacing:0;padding-bottom:3px}
#tip{position:absolute;right:calc(14px + var(--sr));bottom:calc(354px + var(--sb));max-width:250px;background:#fff;border:3px solid var(--ink);border-radius:15px;padding:6px 13px;font:800 16px/1.25 Baloo;text-align:center;opacity:0;transform:translateY(8px);transition:.25s}#tip.show{opacity:1;transform:none}#tip small{display:block;font-size:14.500px}
#keys2{display:none}@media(hover:hover) and (pointer:fine){#keys2{display:block;position:absolute;left:50%;bottom:10px;transform:translateX(-50%);background:#101b2ab8;color:var(--cream);border-radius:99px;padding:3px 15px;font-size:14.500px;white-space:nowrap}}@media(max-width:900px){#keys2{display:none}}
#end{background:#101b2a99;justify-content:center}#end .got{display:flex;gap:10px}#end .got b{display:block;background:var(--cream);border:3px solid var(--ink);border-radius:14px;padding:8px 14px 4px;font:400 32px/1 Bangers;min-width:92px}#end .got small{display:block;font:800 14px/1.3 Baloo}#end .wide{background:var(--y)}
@media(min-aspect-ratio:1/1){#sides{left:50%;right:auto;width:min(430px,calc(100% - 400px));min-width:330px;transform:translateX(-50%);bottom:calc(14px + var(--sb))}#chal{bottom:calc(14px + var(--sb))}#tip{bottom:calc(286px + var(--sb))}@media(hover:hover) and (pointer:fine){#sides,#chal{bottom:48px}}}
@media(max-height:480px){#hand,#pull{zoom:.74}#sides button{height:50px}#sides img{width:36px;height:36px}#tip{bottom:auto;top:66px}#toast{left:calc(12px + var(--sl));top:calc(60px + var(--st));transform:none;max-width:270px;font-size:22px;padding:5px 14px 2px}#toast.show{transform:rotate(-2deg)}#toast.big{font-size:30px;padding:6px 16px 3px}#toast small{font-size:14.500px}#row{font-size:21px}}
@media(max-width:360px){#sides img{display:none}#sides button{justify-content:center;text-align:center}}
@media(prefers-reduced-motion:reduce){#row.up{animation:none}}
</style>`);
const load = $('load'); load.querySelector('.ttl').innerHTML = '<b>Throw</b><span>and catch</span>';
$('ui').innerHTML = `<div class="game"><div class="tl2"><span class="pill"><i></i><span id="rs"></span></span></div><div id="row" role="status"></div><div class="tr2 ico"><button id="pause" aria-label="Pause"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke-width="4.5"/></svg></button></div>
<div id="ctl"><div id="chal" role="status"></div><div id="sides" role="group" aria-label="Throw to"></div><div id="hand" tabindex="0" role="slider" aria-label="Hand" aria-valuemin="${HAND_MIN}" aria-valuemax="${HAND_MAX}"><span id="handT"></span><svg viewBox="0 0 170 262" aria-hidden="true"></svg></div><button id="pull" aria-label="Pull back and let go"><svg viewBox="0 0 186 262" aria-hidden="true"></svg></button></div><div id="tip" role="status"></div><div id="keys2">1 2 3: side. Up, down: hand. Hold Space and let go: throw. A, D: turn</div></div><div id="toast" role="status"></div>
<div id="paused" class="panel"><h2>Paused</h2><button id="resume" class="go">Resume</button><button id="sndB" class="go b" role="switch"></button><button id="quit" class="go">Leave</button></div>
<div id="end" class="panel"><h2 id="endT"></h2><div class="got" id="got"></div><p id="endS"></p><button id="again" class="go">Play again</button><button id="home" class="go b">Home</button></div>`;

// ---------- the ground and the people
const R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, stencil: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.TEST });
const grass = await new Promise((ok, no) => new THREE.TextureLoader().load('art/grass.webp', (t) => { t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; ok(t); }, undefined, no)); $('bar').style.width = '60%';
standAt('village'); quiet(store.get('quiet', false)); const W = buildScene(R, { grass }, null), S = W.S, cam = new THREE.PerspectiveCamera(50, 1, .12, 900), coarse = matchMedia('(pointer:coarse)').matches;
let post = !coarse && R.extensions.has('EXT_color_buffer_float') ? makePost(R) : null, vw = 1, vh = 1, quality = 1; const dpr = Math.min(window.TEST ? 1 : coarse ? 1.6 : 2, devicePixelRatio || 1), fx = $('fx').getContext('2d');
function size() { vw = innerWidth; vh = innerHeight; R.setPixelRatio(dpr * quality); R.setSize(vw, vh, false); post?.size(vw * dpr * quality, vh * dpr * quality); cam.aspect = vw / vh; cam.updateProjectionMatrix(); const d = Math.min(2, devicePixelRatio || 1); $('fx').width = vw * d; $('fx').height = vh * d; fx.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', size); size();
W.aim.visible = W.spot.visible = false; for (const s of W.stumps) for (const a of s.all) a.o.visible = false; for (const f of W.flowers) f.visible = false;
// where it is played: across the ground, past the pitch
const AT = window.THROW_AT || { x: -12, z: -8, yaw: 1.57 }, ME = { x: AT.x, z: AT.z }, spot = (a, d) => ({ x: ME.x + Math.sin(AT.yaw + a) * d, z: ME.z + Math.cos(AT.yaw + a) * d }), FAN = [.2, 0, -.2], NEAR = [15, 14.4, 15.4], FAR = 24, GOAL = -.1;
const kid = (o) => { const p = new Player(S, { style: 'short', shoe: o.skin, sole: o.skin, sock: o.skin, hair: '#241a22', ...o }); p.soft = 22; p.play(M.idle, 0, Math.random() * 2); return p; };
const me = kid({ skin: '#a9673a', shirt: '#159a92', trim: '#ffcf4a', shorts: '#22304e' }); me.pos.set(ME.x, 0, ME.z);
const pals = [{ skin: '#7d4b2c', shirt: '#e8432e', trim: '#fff4dc', shorts: '#2b2438', scale: .97 }, { skin: '#b9713f', shirt: '#ffcf3a', trim: '#e8432e', shorts: '#35628f', style: 'pony', scale: .95 }, { skin: '#8f5a36', shirt: '#8a5fc0', trim: '#fff4dc', shorts: '#3a3440', style: 'curly', scale: .98 }].map((o, i) => Object.assign(kid(o), { i, name: NAMES[i] }));
const all = [me, ...pals], HANDR = V(-.555, .91, -.01);

// washing on a line in the middle, a young mango tree on the right. Both come later in the game
const LW = 1.1, TREE = 6.2, washing = (() => {
  const k = new Kit(), c = ['#e8432e', '#fff4dc', '#2f8fd0', '#ffc61e']; for (const x of [-LW, LW]) { k.tube([x, 0, 0], [x, 2.25, 0], .055, .045, '#a87a42', { seg: 7 }); k.tube([x, 2.05, 0], [x * 1.5, 0, 0], .018, .018, '#cdbb92', { seg: 4 }); } let was = null; for (let i = 0; i <= 8; i++) { const x = LW * (i / 4 - 1), y = 2.08 - .08 * (1 - (x / LW) ** 2), p = [x, y, 0]; if (was) k.tube(was, p, .013, .013, '#fff4dc', { seg: 4 }); was = p; }
  c.forEach((q, i) => { const x = -.75 + i * .5, w = .215, y = 2.01, h = [1.0, .75, 1.1, .7][i]; for (const s of [1, -1]) k.quad([x - w, y, .01 * s], [x + w, y, .01 * s], [x + w * .96, y - h, .05 * s], [x - w * .96, y - h, .05 * s], q, 3, [0, .2, s]); k.box(x, y - h + .09, .035, w * 1.86, .05, .03, i % 2 ? '#e8432e' : '#fff4dc', { line: false }); k.box(x - w * .7, y + .03, 0, .03, .1, .05, '#8a5630', { line: false }); k.box(x + w * .7, y + .03, 0, .03, .1, .05, '#8a5630', { line: false }); });
  return solid(S, k);
})(), tree = (() => {
  const k = new Kit(); k.path([[0, 0, 0], [.05, .8, .02], [-.03, 1.6, 0], [.04, 2.5, .03]], .21, .13, '#7a5236'); k.tube([0, 1.7, 0], [.7, 2.6, .2], .09, .05, '#7a5236'); k.tube([0, 1.8, 0], [-.7, 2.7, -.1], .09, .05, '#7a5236');
  k.puff(0, 3.5, 0, 1.35, .95, 1.3, '#3f8d3a', 60, .42); k.puff(.85, 3.1, .25, .85, .62, .85, '#4a9a3c', 34, .38); k.puff(-.9, 3.15, -.1, .85, .62, .85, '#37823a', 34, .38); for (const [x, y, z] of [[.6, 2.5, .75], [-.55, 2.55, .7], [.1, 2.6, 1.05], [1.2, 2.6, -.2], [-1.2, 2.65, -.5], [-.2, 2.55, -1]]) { k.tube([x, y + .1, z], [x, y + .32, z], .01, .01, '#6d7a34', { seg: 4 }); k.blob(x, y, z, .09, .12, .085, '#ffb52e'); }
  return solid(S, k);
})(), THINGS = { washing: null, tree: null };
{ const p = spot(FAN[1], 4.9), c = Math.cos(AT.yaw), s = Math.sin(AT.yaw); washing.position.set(p.x, 0, p.z); washing.rotation.y = AT.yaw; THINGS.washing = { what: 'washing', line: [p.x - c * LW, p.z + s * LW, p.x + c * LW, p.z - s * LW], low: .85, high: 2.1 }; const q = spot(FAN[2], TREE); tree.position.set(q.x, 0, q.z); tree.rotation.y = AT.yaw + .4; THINGS.tree = { what: 'tree', x: q.x, z: q.z, r: .32, crown: [2.35, 1.55] }; }
// the challenges: a tree to hit, tins to knock down, a clay pot to break, a basket to fill. What flies off is a small mesh of its own
const one = (f) => { const k = new Kit(); f(k); return solid(S, k); }, TINS = [[-.26, 0], [0, 0], [.26, 0], [-.13, 1], [.13, 1], [0, 2]], GOALS = {
  tree: { say: 'Hit the mango tree!', si: 'අඹ ගහට වද්දන්න', d: 13, win: 'Mangoes!', o: tree, bits: [0, 1, 2, 3].map(() => one((k) => k.blob(0, 0, 0, .1, .13, .095, '#ffb52e'))) },
  tins: { say: 'Knock down the tins!', si: 'ටින් ටික පෙරළන්න', d: 12, win: 'All down!', o: one((k) => { k.box(0, .76, 0, 1.1, .08, .5, '#a87a42'); for (const x of [-.46, .46]) for (const z of [-.17, .17]) k.box(x, .36, z, .08, .74, .08, '#7a5236'); k.box(0, .3, 0, .9, .06, .06, '#7a5236'); }), bits: TINS.map((_, i) => one((k) => { k.tube([0, -.15, 0], [0, .15, 0], .12, .12, ['#e8432e', '#2f8fd0', '#ffc61e'][i % 3], { seg: 10 }); k.tube([0, -.05, 0], [0, .05, 0], .124, .124, '#fff4dc', { seg: 10, line: false }); })) },
  pot: { say: 'Break the clay pot!', si: 'මුට්ටිය බිඳින්න', d: 12, win: 'Smashed!', o: one((k) => { for (const x of [-1, 1]) k.tube([x, 0, 0], [x, 2.9, 0], .06, .045, '#a87a42'); k.tube([-1.1, 2.82, 0], [1.1, 2.82, 0], .04, .04, '#a87a42', { seg: 6 }); k.tube([0, 2.82, 0], [0, 2.3, 0], .016, .016, '#fff4dc', { seg: 4 }); }), whole: one((k) => { k.blob(0, 1.93, 0, .34, .30, .34, '#c0623a', { detail: 2 }); k.tube([0, 2.16, 0], [0, 2.26, 0], .15, .15, '#a84f2d', { seg: 12 }); k.tube([0, 2.26, 0], [0, 2.32, 0], .21, .21, '#c0623a', { seg: 12 }); k.tube([0, 1.9, 0], [0, 1.96, 0], .352, .352, '#fff4dc', { seg: 16, line: false }); }), bits: [0, 1, 2, 3, 4, 5, 6].map((i) => one((k) => k.blob(0, 0, 0, .13, .035, .1, i % 3 ? '#c0623a' : '#a84f2d', { rough: .2 }))) },
  basket: { say: 'Into the basket!', si: 'කූඩයට දාන්න', d: 12, win: 'In the basket!', o: one((k) => { k.tube([0, 0, 0], [0, .42, 0], .42, .58, '#c98a4a', { seg: 16 }); k.tube([0, .42, 0], [0, .47, 0], .62, .62, '#8a5630', { seg: 16 }); k.tube([0, .16, 0], [0, .22, 0], .50, .52, '#e0b070', { seg: 16, line: false }); k.tube([0, .465, 0], [0, .48, 0], .54, .54, '#4a2f20', { seg: 16, line: false }); }), bits: [] },
};
for (const k in GOALS) { const g = GOALS[k]; g.kind = k; Object.assign(g, spot(GOAL, g.d)); if (k !== 'tree') { g.o.position.set(g.x, 0, g.z); g.o.rotation.y = AT.yaw; if (g.whole) { g.whole.position.copy(g.o.position); g.whole.rotation.y = AT.yaw; } } }
const soft = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: '#0d2a1c', transparent: true, opacity: .30, depthWrite: false })); soft.rotation.x = -Math.PI / 2; soft.renderOrder = 2; soft.scale.set(1.5, 1.2, 1); S.add(soft); 
const stand = (o, x, z) => { o.position.set(x, 0, z); if (o === tree) soft.position.set(x + .9, .013, z - .3); }, grown = new Map(), pop = (o) => { o.visible = true; grown.set(o, 0); o.scale.setScalar(.01); };
// before the throw everything of a challenge stands in its place, after a hit it flies
function dress(g) {
  for (const k in GOALS) { const q = GOALS[k]; if (q !== GOALS.tree) q.o.visible = false; if (q.whole) q.whole.visible = false; for (const b of q.bits) { b.visible = false; b.fly = null; } } if (!g) return;
  if (g === GOALS.tree) stand(tree, g.x, g.z); pop(g.o); if (g.whole) pop(g.whole); if (g.kind === 'tins') TINS.forEach(([x, y], i) => { const b = g.bits[i], c = Math.cos(AT.yaw), q = Math.sin(AT.yaw); b.position.set(g.x + x * 1.05 * c, .95 + y * .3, g.z - x * 1.05 * q); b.rotation.set(0, i, 0); pop(b); });
}
function burst(g, p) {
  const r = (a) => (Math.random() - .5) * a, f = [Math.sin(AT.yaw), Math.cos(AT.yaw)]; if (g.whole) g.whole.visible = false; if (g.kind === 'tree') shake = .7; grown.clear(); for (const o of [g.o, ...g.bits]) o.scale.setScalar(1);
  g.bits.forEach((b) => { b.visible = true; if (g.kind === 'tree') b.position.set(g.x + r(2), 2.5 + r(.3), g.z + r(1.6)); if (g.kind === 'pot') b.position.set(g.x + r(.4), 1.95 + r(.4), g.z + r(.4)); const k = g.kind === 'tree' ? .4 : 1; b.fly = [f[0] * (k > .5 ? 2.2 : 0) + r(3) * k, k > .5 ? 1.5 + r(2) : 0, f[1] * (k > .5 ? 2.2 : 0) + r(3) * k, r(12), r(12)]; });
}
let shake = 0; function props(dt) {
  for (const [o, k] of grown) { const q = Math.min(1, k + dt * 2.6); o.scale.setScalar(Math.max(.01, q < 1 ? 1 + 2.4 * (q - 1) ** 3 + 1.4 * (q - 1) ** 2 : 1)); q < 1 ? grown.set(o, q) : grown.delete(o); } soft.visible = tree.visible;
  if (shake > 0) { shake = Math.max(0, shake - dt); tree.rotation.z = Math.sin(shake * 34) * .05 * shake; } const g = now?.goal; if (!g) return;
  for (const b of g.bits) if (b.fly) { const v = b.fly; v[1] -= 9.8 * dt; b.position.x += v[0] * dt; b.position.y += v[1] * dt; b.position.z += v[2] * dt; b.rotation.x += v[3] * dt; b.rotation.z += v[4] * dt; if (b.position.y < .11) { b.position.y = .11; if (v[1] < -2) { v[1] *= -.35; v[0] *= .6; v[2] *= .6; v[3] *= .5; v[4] *= .5; } else b.fly = null; } }
}

// ---------- how the thrower stands and throws, for each hand
const P0 = { loc: [1], grip: [0] }, STAND = {
  over: { ...P0, hip: [0, -.08, .04], chest: [-.04, -.35, .05], hR: [-.24, .46, -.10], pR: [-1, .1, -.2], hL: [.22, .16, .36], fL: [.10, 0, .30], fR: [-.12, 0, -.12], tR: [.3, 0] },
  side: { ...P0, chest: [.05, -.5, -.12], spine: [.08, -.1, -.06], hip: [-.02, -.10, 0], fL: [.14, 0, .34], fR: [-.14, 0, -.14], hR: [-.56, .10, .02], pR: [-.3, -1, -.3], hL: [.26, .10, .34], tR: [.3, 0] },
  below: { ...P0, chest: [.10, -.3, 0], spine: [.14, 0, 0], hip: [0, -.14, .02], fL: [.12, 0, .36], fR: [-.12, 0, -.14], hR: [-.27, -.40, -.16], pR: [-.5, -.1, -1], hL: [.24, .12, .34], tR: [.35, 0] },
}, AFTER = {
  over: [{ chest: [.10, .30, 0], spine: [.15, .1, 0], hR: [-.12, .54, .36], hL: [.30, -.10, 0], hip: [0, -.10, .22], tR: [.6, 0] }, { chest: [.25, .75, 0], spine: [.32, .1, 0], hR: [.20, -.12, .42], hL: [.28, -.1, -.25], hip: [0, -.12, .32], tR: [1, 0], fR: [-.12, .06, .02] }],
  side: [{ chest: [.06, .35, -.10], spine: [.12, .1, -.05], hR: [-.34, .12, .46], hL: [.30, -.06, .02], hip: [0, -.12, .18], tR: [.6, 0] }, { chest: [.10, .95, 0], spine: [.16, .2, 0], hR: [.26, .06, .40], hL: [.30, -.1, -.22], hip: [0, -.12, .26], tR: [1, 0], fR: [-.12, .05, .02] }],
  below: [{ chest: [.04, .1, 0], spine: [.08, 0, 0], hR: [-.20, -.02, .48], hL: [.28, -.14, -.02], hip: [0, -.10, .18], tR: [.6, 0] }, { chest: [-.06, .2, 0], spine: [-.02, 0, 0], hR: [-.14, .52, .34], hL: [.28, -.2, -.1], hip: [0, -.05, .24], tR: [.9, 0], fR: [-.12, .04, .02] }],
}, LET = .15, AIMING = {}, THROWS = {};
for (const k in STAND) { const a = STAND[k]; AIMING[k] = Object.assign(clip([[0, a], [.9, { hip: [a.hip[0], a.hip[1] - .015, a.hip[2]] }], [1.8, a]], true)); THROWS[k] = clip([[0, a], [LET, AFTER[k][0]], [.32, AFTER[k][1]], [.8, { ...P0, hip: [0, -.03, .2], chest: [0, 0, 0], spine: [.05, 0, 0], hR: [-.25, -.34, .1], hL: [.25, -.34, .1], fL: [.1, 0, .25], fR: [-.1, 0, .12], tR: [0, 0] }]]); }
me.mod = (P, O) => { if (st !== 'aim' || !pulled) return; const s = pulled * .9; P[O.chest + 1] -= .30 * s; P[O.hR + 2] -= .15 * s; P[O.spine] -= .10 * s; P[O.hip + 2] -= .06 * s; };
// hands where the ball comes, h: its height
const takes = (h) => { const y = clamp(h, .32, 2.02), low = clamp((.95 - y) / .6, 0, 1), up = clamp((y - 1.55) / .45, 0, 1); return clip([[0, { ...P0, loc: [0], hip: [0, -.14 - .34 * low + .03 * up, -.06 * low], spine: [.06 + .45 * low - .08 * up, 0, 0], chest: [.15 * low, 0, 0], hL: [.085, y, .42], hR: [-.085, y, .42], pL: [.8, -.6, 0], pR: [-.8, -.6, 0], fL: [.2, 0, .06], fR: [-.2, 0, -.05], kL: [.35, 0, 1], kR: [-.35, 0, 1] }], [.16, { hL: [.085, lerp(y, 1.2, .25), .32], hR: [-.085, lerp(y, 1.2, .25), .32] }], [.5, { hL: [.085, lerp(y, 1.2, .6), .30], hR: [-.085, lerp(y, 1.2, .6), .30], hip: [0, -.10, 0], spine: [.05, 0, 0], chest: [0, 0, 0] }]]); };
const WAVE = clip([[0, { ...P0, hR: [-.30, .52, .10], pR: [-1, -.2, 0], hL: [.25, -.34, .08], hip: [.02, -.03, 0] }], [.24, { hR: [-.14, .56, .12] }], [.48, { hR: [-.30, .52, .10] }]], true);

// ---------- the state of the game
let st = 'menu', t = 0, clock = 0, n = 0, got = 0, row = 0, top = 0, cash = 0, side = 1, hand = HAND.over, pulled = 0, turn = 0, shaky = 0, held = null, key = false, now = null, paused = false, fix = null, seen = '', goal = null, games = 0, order = []; const ball = V(), from = V(), look = V(), eye = V(), B = { v: V(), live: false };
const level = () => n, reach = () => Math.max(.85, 1.45 - n * .06), blocks = () => goal ? [] : [n >= 3 && THINGS.washing, n >= 6 && THINGS.tree].filter(Boolean), friend = () => pals[side], aimed = (s) => goal ? shoot(ME, goal, hand, s, swing()) : plan(ME, friend().pos, friend().pos, hand, s, swing(), blocks(), reach()), sees = () => n < 4 ? 1 : n < 7 ? .78 : .58;
const pay = (b) => PAY + (b ? EXTRA : 0), strength = () => clamp(pulled + shaky, 0, 1), swing = () => turn * .22;
function place(p, snap) { const a = FAN[p.i] + (p.walk ? p.walk * Math.sin(clock * .95 + p.i) / p.d : 0), q = spot(a, p.d); p.to = q; if (snap) { p.pos.set(q.x, 0, q.z); } }
function stepBack(p) { p.d = Math.min(FAR, p.d + 2.2); }
function start() {
  n = got = row = top = cash = 0; side = 1; hand = HAND.over; pals.forEach((p, i) => { p.d = NEAR[i]; p.walk = 0; place(p, true); p.yaw = p.face(ME.x, ME.z); p.play(M.ready, .2, i * .4); }); washing.visible = tree.visible = soft.visible = false;
  // three challenges in a game: the tree always comes first in the first game, later the order changes
  order = ['tree', 'tins', 'pot', 'basket']; if (games++ || store.get('throw', null)) order.sort(() => Math.random() - .5); washing.visible = tree.visible = false; dress(null);
  for (const i of ['menu', 'end', 'paused']) $(i)?.classList.remove('show'); paused = false; document.body.classList.add('playing'); dispatchEvent(new Event('matchstart')); round(true); camera(0, true);
}
function round(first) {
  st = 'aim'; t = 0; pulled = turn = shaky = 0; held = null; key = false; B.live = false; now = null; fix = null; seen = ''; document.body.classList.remove('busy');
  me.yaw = AT.yaw; me.play(AIMING[nearest(hand)], first ? 0 : .25); me.look = null; for (const p of pals) { p.out = null; p.look = null; p.play(M.ready, .25, p.i * .4); }
  const turnOf = n % 3 === 2 && n < 9 ? GOALS[order[(n - 2) / 3]] : null, want = [!turnOf && n >= 3, !turnOf && n >= 6]; goal = turnOf; dress(null); document.body.classList.toggle('chal', !!goal);
  if (!want[0]) washing.visible = false; else if (!washing.visible) pop(washing); if (!want[1]) { if (goal !== GOALS.tree) tree.visible = false; } else { stand(tree, THINGS.tree.x, THINGS.tree.z); if (!tree.visible || n === 6) pop(tree); } if (goal) dress(goal);
  pals[0].walk = n >= 4 ? 1.3 : 0; $('chal').innerHTML = goal ? `<small>Challenge: ${WORLD ? PRIZE + ' points' : 'Rs ' + PRIZE}</small><b>${goal.say}</b>${si(goal.si)}` : ''; hud();
  if (goal) play('trumpet', .5); else if (n === 3) { side = 1; toast('Washing day!', 'Throw over the clothes, or round them', 'රෙදි වලට උඩින් විසි කරන්න', 3.6); } else if (n === 6) { side = 2; toast('A tree in the way!', 'Throw from the side, the ball bends', 'ගස වටේට පැත්තෙන් විසි කරන්න', 3.6); } else if (n === 4) { side = 0; toast(`${NAMES[0]} is moving!`, 'Wait for the right moment', 'හරි වෙලාව එනකම් ඉන්න', 2.8); }
  draws(); sides(); tips();
}
function tips() { const T = n === 0 && !held ? ['Pull the yellow button down, then let go', 'කහ බොත්තම පහළට ඇදලා අතහරින්න'] : n === 1 && !held ? ['Try another friend, or another hand', 'වෙන යාළුවෙකුට හරි වෙන විදිහකට හරි විසි කරන්න'] : !fix && seen && !held ? ['This hand cannot reach. Turn your hand', 'අත වෙන පැත්තකට හරවන්න'] : null; $('tip').classList.toggle('show', !!T && st === 'aim'); if (T) $('tip').innerHTML = T[0] + si(T[1]); }
function hud() { $('rs').textContent = WORLD ? `${cash} points` : 'Rs ' + purse.get(); $('row').innerHTML = `${row} in a row<small>Throw ${Math.min(TOTAL, n + 1)} of ${TOTAL}</small>`; }
let toastT = 0; function toast(a, b = '', c = '', d = 1.6, cls = '') { const e = $('toast'); e.className = 'show ' + cls; e.innerHTML = a + (b ? `<small>${b}</small>` : '') + (c ? si(c) : ''); toastT = d; }

// ---------- the throw
function letGo() {
  const s = strength(); held = null; key = false; if (s < .07) { pulled = turn = shaky = 0; draws(); tips(); return; }
  const p = friend(); now = aimed(s); now.goal = goal; now.p = goal ? null : p; now.s = s; now.over = nearest(hand); now.hard = goal ? true : side === 1 && n >= 3 || side === 2 && n >= 6; if (window.TEST) window.T.last = now;
  st = 'throw'; t = 0; document.body.classList.add('busy'); $('tip').classList.remove('show'); me.play(THROWS[now.over], .05); play('throw', 1, LET * .5);
}
const buzz = (ms) => { if (store.get('still', false)) return; try { const H = window.Capacitor?.isNativePlatform?.() && window.Capacitor.Plugins?.Haptics; if (H) H.impact({ style: ms > 20 ? 'HEAVY' : 'LIGHT' }); else navigator.vibrate?.(ms); } catch { /* no motor */ } };
const LINES = { short: ['Too short!', 'Pull a little more'], long: ['Too far!', 'Pull a little less'], wide: ['Too wide!', 'Turn it back to your friend'], washing: ['Into the washing!', 'Throw over the head to clear it'], tree: ['Into the tree!', 'Throw from the side to go round it'] };
function done(ok) {
  if (now.goal) return struck(ok);
  t = 0; n++; if (ok) { got++; row++; top = Math.max(top, row); const c = pay(now.hard); cash += c; if (!WORLD) purse.add(c); st = 'caught'; play('catch'); play('cheer', row > 2 ? .6 : .3, .1); play('coin', 1, .35); buzz(28); toast('Caught!', `${WORLD ? '+' + c + ' points' : '+ Rs ' + c}. ${now.p.d < FAR ? `${now.p.name} steps back` : 'What an arm!'}`, 'අල්ලගත්තා!', 1.7, 'good big'); for (const p of pals) if (p !== now.p) p.play(M.cheer, .15, Math.random() * .4); hud(); const e = $('row'); e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); }
  else { row = 0; st = 'missed'; const L = LINES[now.hit ? blockOf(now.hit.p) : now.miss]; toast(L[0], L[1], '', 1.8); buzz(10); hud(); now.p.play(M.gutted, .25); }
  if (n <= TOTAL) $('row').querySelector('small').textContent = `Throw ${Math.min(TOTAL, n)} of ${TOTAL}`;
}
// the end of a challenge
function struck(ok) {
  const g = now.goal; t = 0; n++; st = 'missed'; if (ok) { got++; row++; top = Math.max(top, row); cash += PRIZE; if (!WORLD) purse.add(PRIZE); burst(g, now.caught.p); play(g.kind === 'pot' ? 'glass' : g.kind === 'tins' ? 'stumps' : g.kind === 'tree' ? 'rustle' : 'catch'); play('cheer', .6, .1); play('coin', 1, .35); buzz(28); toast(g.win, WORLD ? `+${PRIZE} points` : `+ Rs ${PRIZE}`, 'නියමයි!', 1.7, 'good big'); for (const p of pals) p.play(M.cheer, .15, Math.random() * .4); }
  else { row = 0; const L = now.miss === 'close' ? ['So close!', 'Just a little off'] : LINES[now.miss]; toast(L[0], now.miss === 'wide' ? 'Keep the button straight' : L[1], '', 1.8); buzz(10); } hud(); if (ok) { const e = $('row'); e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); } $('row').querySelector('small').textContent = `Throw ${n} of ${TOTAL}`;
}
const blockOf = (p) => Math.hypot(p[0] - THINGS.tree.x, p[2] - THINGS.tree.z) < 2.2 && n >= 6 ? 'tree' : 'washing';
function finish() {
  st = 'end'; document.body.classList.remove('playing', 'busy'); $('fx').getContext('2d').clearRect(0, 0, vw, vh); const b = store.get('throw', { best: 0, n: 0 }), best = got > b.best; store.set('throw', { best: Math.max(got, b.best), n: b.n + 1 }); dispatchEvent(new CustomEvent('matchend', { detail: { win: got >= 7, more: false } }));
  $('endT').textContent = got === TOTAL ? 'All ten!' : got >= 7 ? 'Great arm!' : got >= 4 ? 'Well thrown!' : 'Good try!'; $('got').innerHTML = `<b>${got}/${TOTAL}<small>good throws</small></b><b>${top}<small>in a row</small></b><b class="wide">${WORLD ? cash : 'Rs ' + cash}<small>${WORLD ? 'points' : 'earned'}</small></b>`;
  $('endS').textContent = best ? 'Your best so far!' : `Your best: ${Math.max(got, b.best)} of ${TOTAL}`; $('toast').classList.remove('show'); $('end').classList.add('show'); play(got >= 7 ? 'win' : 'coin'); me.play(got >= 4 ? M.cheer : M.idle, .3); for (const p of pals) p.play(got >= 4 ? M.cheer : M.idle, .3, p.i * .2);
}

// ---------- the order of things
function step(dt) {
  clock += dt; world.time.value += dt; t += dt; if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('show');
  for (const p of pals) {      // the friends walk to where they should stand; while the ball flies, one of them runs for it
    if (!p.d) continue; place(p); if (p.out) { const k = ease((t - .1) / Math.max(.12, p.outT - .14)); p.pos.x = lerp(p.out[0].x, p.out[1].x, k); p.pos.z = lerp(p.out[0].z, p.out[1].z, k); continue; }
    if (st === 'aim' || st === 'back' || st === 'menu') { const dx = p.to.x - p.pos.x, dz = p.to.z - p.pos.z, d = Math.hypot(dx, dz), sp = Math.min(d / Math.max(dt, 1e-3), p.walk ? 2.4 : 2.1); if (d > .02) { p.pos.x += dx / d * sp * dt; p.pos.z += dz / d * sp * dt; } p.yaw += Math.atan2(Math.sin(p.face(ME.x, ME.z) - p.yaw), Math.cos(p.face(ME.x, ME.z) - p.yaw)) * Math.min(1, dt * 8); }
  }
  if (st === 'aim') {
    if (key) { pulled = clamp(pulled + dt * .42, 0, 1); draws(); } if (held || key) { tired += dt; const k = clamp((tired - 2.2) / 3, 0, 1) * .05; shaky = k * Math.sin(clock * 5.1) * (1 + .4 * Math.sin(clock * 2.3)); if (k) draws(); } else tired = shaky = 0;
    const k = nearest(hand); if (me.clip !== AIMING[k]) me.play(AIMING[k], .22);
    const T = friend(), sign = [side, hand | 0, n, turn.toFixed(2), T.pos.x.toFixed(1), T.pos.z.toFixed(1)].join(); if (sign !== seen) { seen = sign; fix = goal ? greenShot(ME, goal, hand, swing()) : green(ME, T.pos, T.pos, hand, swing(), blocks(), reach()); draws(); tips(); }
  } else if (st === 'throw') {
    if (t >= LET) { st = 'fly'; t = 0; from.copy(ball); B.live = true; const p = now.p; if (!p) for (const q of pals) q.look = ball; else { p.look = { get x() { return ball.x; }, get y() { return ball.y; }, get z() { return ball.z; } }; if (now.caught) { const c = now.caught.p, dx = ME.x - c[0], dz = ME.z - c[2], l = Math.hypot(dx, dz); p.outT = now.caught.t; p.out = [{ x: p.pos.x, z: p.pos.z }, { x: c[0] - dx / l * .42 * p.scale, z: c[2] - dz / l * .42 * p.scale }]; } else { const e = now.end, d = Math.hypot(e[0] - p.pos.x, e[2] - p.pos.z), r = Math.min(reach(), d) / (d || 1); p.outT = Math.max(.5, now.f.land * .8); p.out = [{ x: p.pos.x, z: p.pos.z }, { x: p.pos.x + (e[0] - p.pos.x) * r, z: p.pos.z + (e[2] - p.pos.z) * r }]; } } }
  } else if (st === 'fly') {
    const c = now.caught, p = now.p, a = now.f.at(t), k = ease(t / .14); ball.set(lerp(from.x, a[0], k), lerp(from.y, a[1], k), lerp(from.z, a[2], k)); if (p) p.yaw = p.face(ME.x, ME.z);
    if (c && p && !p.ready2 && t > c.t - .22) { p.ready2 = true; p.play(takes(c.p[1] / p.scale), .18); }
    if (c && t >= c.t) { if (p) B.live = false; else if (now.goal.kind === 'basket') { B.v.set(0, 0, 0); B.live = false; ball.set(now.goal.x, .5, now.goal.z); } else B.v.set(-now.f.dir[0] * 1.4, 1, -now.f.dir[1] * 1.4); done(true); } else if (now.hit && t >= now.hit.t) { B.v.set(-now.f.dir[0] * 1.2, .4, -now.f.dir[1] * 1.2); play(blockOf(now.hit.p) === 'tree' ? 'rustle' : 'bounce', .6); done(false); } else if (!c && t >= now.f.land) { const v = now.f, u = now.f.at(t - .02); B.v.set((a[0] - u[0]) / .02 * .55, Math.abs(v.vy - 9.8 * t) * .45, (a[2] - u[2]) / .02 * .55); ball.y = .06; play('bounce', .5); done(false); }
  } else if (st === 'missed') {
    if (B.live) B.v.y -= 9.8 * dt; if (B.live) ball.addScaledVector(B.v, dt); if (ball.y < .06) { ball.y = .06; if (B.v.y < -1) play('bounce', .2); B.v.y *= -.45; if (Math.abs(B.v.y) < .6) B.v.y = 0; B.v.x *= .8; B.v.z *= .8; } if (ball.y < .08) { B.v.x *= 1 - dt * 1.4; B.v.z *= 1 - dt * 1.4; }
    if (t > 1.75) { if (now.p) now.p.ready2 = false; for (const p of pals) p.look = null; if (n >= TOTAL) finish(); else round(); }
  } else if (st === 'caught') {
    const p = now.p; hands(p); if (t > 1.0 && !p.tossed) { p.tossed = true; p.play(M.toss, .12); p.look = null; me.play(takes(1.25), .25); play('throw', 1, .1); } if (t > 1.0 && t < 1.0 + M.THROW) p.bone('handR', ball, HANDR);
    if (t >= 1.0 + M.THROW) { st = 'back'; t = 0; from.copy(ball); B.live = true; stepBack(p); p.out = null; }
  } else if (st === 'back') {
    const T = clamp(now.p.d / 15, .6, 1.3), k = Math.min(1, t / T), h = V(); me.bone('handL', h); h.y = 1.2; const dx = Math.sin(AT.yaw), dz = Math.cos(AT.yaw); h.set(ME.x + dx * .42, 1.2, ME.z + dz * .42); ball.lerpVectors(from, h, k); ball.y += 4 * k * (1 - k) * (.5 + now.p.d * .07);
    if (k === 1) { play('catch', .6); now.p.tossed = now.p.ready2 = false; now.p.out = null; if (n >= TOTAL) finish(); else round(); }
  }
  for (const p of all) { p.detail(true); p.soft = p.clip?.loop ? 24 : 0; p.update(dt); }
  if (st === 'aim' || st === 'throw' || st === 'menu' || st === 'end') me.bone('handR', ball, HANDR);
  if (st === 'aim' && !B.live) { const k = clamp(t / .25, 0, 1); if (k < 1 && n) { /* the ball goes from the catching hands into the throwing hand */ const dx = Math.sin(AT.yaw), dz = Math.cos(AT.yaw); ball.lerp(V(ME.x + dx * .42, 1.2, ME.z + dz * .42), (1 - ease(k)) * (now ? 0 : 1)); } }
  props(dt); camera(dt); W.setBall(ball, cam, B.live); W.ball.scale.setScalar(Math.max(1.25, W.ball.scale.x)); W.folk.step(dt, ball, false); W.tick(dt); W.faceCards(cam); W.leaves.material.uniforms.c.value.copy(cam.position);
  const u = W.blades.material.uniforms.push.value; all.forEach((p, i) => u[i].set(p.pos.x, p.pos.z, 1)); over();
}
let tired = 0; const hands = (p) => { const a = V(), b = V(); p.bone('handR', a, HANDR); p.bone('handL', b, V(-HANDR.x, HANDR.y, HANDR.z)); ball.copy(a).lerp(b, .5); };
// behind the thrower, a little to the right; when the ball flies the picture goes after it
function camera(dt, snap) {
  const tall = vw < vh, low0 = tree.visible && !goal && side === 2, line0 = washing.visible, f = [Math.sin(AT.yaw), Math.cos(AT.yaw)], r = [-f[1], f[0]], go = st === 'fly' || st === 'caught' || st === 'missed', d = go ? Math.hypot(ball.x - ME.x, ball.z - ME.z) : 0, far = now?.goal ? now.goal.d : now?.p?.d || 15, held2 = go && low0, k = go ? Math.min(.7 * d, far - 4.5, held2 ? 2.6 : 99) : 0, sideways = nearest(hand) === 'side' ? (tall ? [0, .5, 1.7][side] : .3) : 0;
  const low = low0, high = line0 && !low, x = go && tree.visible && !goal && side === 1 ? -1.6 : (tall ? .62 : 1.0) + (low ? .5 : 0), up = low ? 2.15 : high ? 4.1 : 2.75, b = (tall ? 5 : 4.7) + (high ? .9 : low && tall && sideways ? 1.5 : 0);      // over the clothes, or under the leaves
  const e = V(ME.x + f[0] * (k - b) + r[0] * x, up + k * .02, ME.z + f[1] * (k - b) + r[1] * x), l = V(ME.x + f[0] * 8 + r[0] * (.35 + sideways), (tall ? -.12 : .75) - (high && !go ? tall ? .75 : 1.1 : 0), ME.z + f[1] * 8 + r[1] * (.35 + sideways)); if (go) l.lerp(V(ball.x, tall ? ball.y * .4 + .7 : .9 + ball.y * .3, ball.z), .55);
  const q = snap ? 1 : 1 - Math.exp(-dt * (go ? 4.2 : 3.4)); eye.lerp(e, q); look.lerp(l, q); cam.position.copy(eye); cam.lookAt(look); const fov = (tall ? 50 : 40) * (held2 ? .62 : goal && !go ? .9 : 1), was = cam.fov; cam.fov = Math.abs(fov - was) < .05 ? fov : lerp(was, fov, q); if (cam.fov !== was) { cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
}

// ---------- the arrow and the ring, drawn over the picture
const scr = (x, y, z) => { const v = V(x, y, z), d = v.distanceTo(cam.position); v.project(cam); return [(v.x + 1) / 2 * vw, (1 - v.y) / 2 * vh, d, v.z < 1]; };
function over() {
  fx.clearRect(0, 0, vw, vh); if (st !== 'aim' || paused) return; const p = goal ? { pos: goal } : friend(), rr = goal ? .95 : reach() + .3; fx.lineJoin = 'round';
  fx.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832, q = scr(p.pos.x + Math.cos(a) * rr, .03, p.pos.z + Math.sin(a) * rr); i ? fx.lineTo(q[0], q[1]) : fx.moveTo(q[0], q[1]); } fx.closePath(); fx.fillStyle = 'rgba(255,198,30,.25)'; fx.fill(); fx.strokeStyle = '#1b1a2b'; fx.lineWidth = 5.5; fx.stroke(); fx.strokeStyle = '#ffc61e'; fx.lineWidth = 3; fx.stroke();
  const pulling = pulled > .05, s = pulling ? strength() : fix ? (fix[0] + fix[1]) / 2 : .5, P = aimed(s), hit = P.hit && !P.caught, end = hit ? P.hit.t : goal && P.caught ? P.caught.t : Math.min(P.f.T * 1.0, P.f.land), stop = hit ? end : end * sees(), L = [], Q = [], N = 30, a = [], q0 = P.f.at(0); for (let i = 0; i <= N; i++) { const q = P.f.at(stop * i / N), k = 1 - ease(i / N * 4); a.push(scr(q[0] + (ball.x - q0[0]) * k, q[1] + (ball.y - q0[1]) * k, q[2] + (ball.z - q0[2]) * k)); }
  for (let i = 0; i < N; i++) { const b = a[i + 1], c = a[Math.max(0, i - 1)], dx = b[0] - c[0], dy = b[1] - c[1], m = Math.hypot(dx, dy) || 1, w = clamp(vh * .042 / a[i][2], 3, 11); L.push([a[i][0] - dy / m * w, a[i][1] + dx / m * w]); Q.unshift([a[i][0] + dy / m * w, a[i][1] - dx / m * w]); }
  const z = a[N], y = a[N - 2], m = Math.hypot(z[0] - y[0], z[1] - y[1]) || 1, ux = (z[0] - y[0]) / m, uy = (z[1] - y[1]) / m, h = clamp(vh * .2 / z[2], 11, 20), o = a[N - 1], path = [...L, [o[0] - uy * h, o[1] + ux * h], [o[0] + ux * h * 1.45, o[1] + uy * h * 1.45], [o[0] + uy * h, o[1] - ux * h], ...Q];
  fx.beginPath(); path.forEach((q, i) => i ? fx.lineTo(q[0], q[1]) : fx.moveTo(q[0], q[1])); fx.closePath(); fx.globalAlpha = pulling ? .96 : .82; fx.fillStyle = hit ? '#ee4630' : P.caught && pulling ? '#8fe066' : pulling ? '#ffc61e' : '#fffaf0'; fx.fill(); fx.strokeStyle = '#1b1a2b'; fx.lineWidth = 3; fx.stroke(); fx.globalAlpha = 1;
  if (hit) { fx.lineCap = 'round'; for (const [c, w] of [['#1b1a2b', 10], ['#fff', 5]]) { fx.strokeStyle = c; fx.lineWidth = w; fx.beginPath(); fx.moveTo(z[0] - 9, z[1] - 9); fx.lineTo(z[0] + 9, z[1] + 9); fx.moveTo(z[0] + 9, z[1] - 9); fx.lineTo(z[0] - 9, z[1] + 9); fx.stroke(); } }
}

// ---------- the buttons
const ink = '#1b1a2b', HC = [36, 158], HR = 92, PX = 74, PY = 62, WAY = 96, NOTE = { over: ['over the head', 'ඔළුවට උඩින්'], side: ['from the side', 'පැත්තෙන්'], below: ['from below', 'යටින්'] };
function draws() {
  const at = (d, r = HR) => [HC[0] + Math.cos(d * Math.PI / 180) * r, HC[1] - Math.sin(d * Math.PI / 180) * r].map((x) => x.toFixed(1)), k = at(hand), a = hand * Math.PI / 180, sx = HC[0] + 8, sy = HC[1] - 2, hx = sx + Math.cos(a) * 42, hy = sy - Math.sin(a) * 42, arc = `M${at(HAND_MAX)} A${HR} ${HR} 0 0 1 ${at(HAND_MIN)}`, w = nearest(hand);
  const H = $('hand').lastElementChild; H.innerHTML = `<path d="${arc}" fill="none" stroke="${ink}" stroke-width="42" stroke-linecap="round"/><path d="${arc}" fill="none" stroke="#fff4dc" stroke-width="35" stroke-linecap="round"/>${Object.values(HAND).map((d) => `<circle cx="${at(d)[0]}" cy="${at(d)[1]}" r="4.5" fill="${ink}"/>`).join('')}
<g stroke="${ink}" stroke-width="3" stroke-linejoin="round"><path d="M${HC[0] - 20} ${HC[1] + 34}V${HC[1] - 2}q0-12 12-12h${12}q12 0 12 12V${HC[1] + 34}z" fill="#159a92"/><circle cx="${HC[0] - 2}" cy="${HC[1] - 30}" r="15" fill="#3a2a30"/><path d="M${sx} ${sy}L${hx} ${hy}" stroke-width="15" stroke-linecap="round"/><path d="M${sx} ${sy}L${hx} ${hy}" stroke="#a9673a" stroke-width="9" stroke-linecap="round"/><circle cx="${hx + Math.cos(a) * 9}" cy="${hy - Math.sin(a) * 9}" r="9" fill="#e8432e"/></g>
<g transform="translate(${k}) rotate(${-hand})"><circle r="25" fill="#5fe0cf" stroke="${ink}" stroke-width="3.5"/><path d="M-4-13L0-17 4-13M-4 13L0 17 4 13" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M-9-3H3V-9L14 0 3 9V3H-9z" fill="${ink}"/></g>`;
  if ($('handT').dataset.w !== w) { $('handT').dataset.w = w; $('handT').innerHTML = `Hand: ${NOTE[w][0]}${si(NOTE[w][1])}`; $('handT').querySelector('small')?.style.setProperty('display', 'block'); } $('hand').setAttribute('aria-valuenow', Math.round(hand)); $('hand').setAttribute('aria-valuetext', NOTE[w][0]);
  const s = strength(), by = PY + pulled * WAY, bx = PX + turn * 26, on = pulled > .05, R1 = 46, band = `M${PX - 58} ${PY - 8}L${bx - R1 + 6} ${by + 10}M${PX + 58} ${PY - 8}L${bx + R1 - 6} ${by + 10}`, mx = 152, mt = 14, mh = 222;
  $('pull').firstElementChild.innerHTML = `<rect x="${PX - 60}" y="2" width="120" height="244" rx="60" fill="#16303f99" stroke="${ink}" stroke-width="8"/><rect x="${PX - 60}" y="2" width="120" height="244" rx="60" fill="none" stroke="#fff4dc" stroke-width="4"/>${on ? '' : `<path d="M${PX - 11} ${PY + 65}l11 11 11-11M${PX - 11} ${PY + 83}l11 11 11-11" fill="none" stroke="#fff4dc" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`}
<path d="${band}" stroke="${ink}" stroke-width="13" stroke-linecap="round"/><path d="${band}" stroke="#c98a4a" stroke-width="7.5" stroke-linecap="round"/>${[-1, 1].map((q) => `<circle cx="${PX + q * 60}" cy="${PY - 8}" r="9" fill="#8a5630" stroke="${ink}" stroke-width="3"/>`).join('')}
<circle cx="${bx}" cy="${by + 4}" r="${R1}" fill="${ink}"/><circle cx="${bx}" cy="${by}" r="${R1}" fill="#ffc61e" stroke="${ink}" stroke-width="4"/><circle cx="${bx}" cy="${by}" r="${R1 - 5}" fill="none" stroke="#fff4dc" stroke-width="4"/><text x="${bx}" y="${by + (WORLD ? 11 : 5)}" text-anchor="middle" font-size="29">${on ? 'Let go' : 'Pull'}</text>${WORLD ? '' : `<text class="s" x="${bx}" y="${by + 23}" text-anchor="middle">${on ? 'අතහරින්න' : 'අදින්න'}</text>`}
<rect x="${mx}" y="${mt}" width="24" height="${mh}" rx="12" fill="#fff4dc" stroke="${ink}" stroke-width="3.5"/><clipPath id="mc"><rect x="${mx + 2}" y="${mt + 2}" width="20" height="${mh - 4}" rx="10"/></clipPath><g clip-path="url(#mc)">${on ? `<rect x="${mx}" y="${mt + mh * (1 - s)}" width="24" height="${mh * s}" fill="#ffc61e"/>` : ''}${fix ? `<rect x="${mx}" y="${mt + mh * (1 - fix[1])}" width="24" height="${mh * (fix[1] - fix[0])}" fill="#6fce4a" opacity="${on ? .85 : 1}"/>` : ''}</g><rect x="${mx - 5}" y="${clamp(mt + mh * (1 - s), mt + 5, mt + mh - 6) - 5}" width="34" height="10" rx="5" fill="#ee4630" stroke="${ink}" stroke-width="3"/>`;
}
function sides() { for (const b of $('sides').children) b.setAttribute('aria-pressed', +b.value === side); seen = ''; }
function choose(i) { if (st !== 'aim' || held || goal) return; side = i; play('tap'); sides(); }
['Left', 'Middle', 'Right'].forEach((t2, i) => { const b = document.createElement('button'); b.value = i; b.innerHTML = `<img alt=""><span>${t2}${si(['වම', 'මැද', 'දකුණ'][i])}</span>`; b.setAttribute('aria-label', `${t2}: ${NAMES[i]}`); b.onclick = () => { unlock(); choose(i); }; $('sides').append(b); });
const H = $('hand'), U = $('pull'), ratio = (e, w) => e.getBoundingClientRect().width / w;
const turnHand = (e) => { const r = H.getBoundingClientRect(), k = ratio(H, 170), x = (e.clientX - r.left) / k - HC[0], y = HC[1] - (e.clientY - r.top) / k; let a = Math.atan2(y, x) * 180 / Math.PI; if (a > 150 || a < -150) return; hand = clamp(a, HAND_MIN, HAND_MAX); for (const d of Object.values(HAND)) if (Math.abs(hand - d) < 6) hand = d; draws(); };
H.onpointerdown = (e) => { unlock(); if (st !== 'aim') return; H.setPointerCapture(e.pointerId); H.on = e.pointerId; turnHand(e); }; H.onpointermove = (e) => { if (H.on === e.pointerId && st === 'aim') turnHand(e); }; H.onpointerup = H.onpointercancel = () => { if (H.on !== undefined) play('tap', .6); H.on = undefined; };
U.onpointerdown = (e) => { unlock(); if (st !== 'aim' || held) return; U.setPointerCapture(e.pointerId); held = { id: e.pointerId, x: e.clientX, y: e.clientY, k: ratio(U, 186) }; tired = 0; toastT = Math.min(toastT, .1); play('tap', .7); tips(); };
U.onpointermove = (e) => { if (held?.id !== e.pointerId) return; pulled = clamp((e.clientY - held.y) / held.k / WAY, 0, 1); turn = clamp((e.clientX - held.x) / held.k / 60, -1, 1); if (Math.abs(turn) < .12) turn = 0; else turn -= Math.sign(turn) * .12; draws(); };
U.onpointerup = (e) => { if (held?.id === e.pointerId && st === 'aim') letGo(); }; U.onpointercancel = () => { if (held) { held = null; pulled = turn = shaky = 0; draws(); } };
addEventListener('keydown', (e) => {
  if (e.repeat && e.code === 'Space') return e.preventDefault(); if ($('paused').classList.contains('show')) { if (e.key === 'Escape') pause(false); return; } if (st === 'end' || st === 'menu') return; unlock(); const k = e.key.toLowerCase();
  if (k === 'escape' || k === 'p') return pause(true); if (st !== 'aim') return; if ('123'.includes(k)) choose(+k - 1); else if (k === 'arrowleft') choose(Math.max(0, side - 1)); else if (k === 'arrowright') choose(Math.min(2, side + 1)); else if (k === 'arrowup' || k === 'arrowdown') { hand = clamp(hand + (k === 'arrowup' ? 6 : -6), HAND_MIN, HAND_MAX); draws(); } else if (k === 'a' || k === 'd') { turn = clamp(turn + (k === 'd' ? .08 : -.08), -1, 1); draws(); } else if (e.code === 'Space') { if (held) return; key = true; held = { id: 'key' }; tired = 0; tips(); } else return; e.preventDefault();
});
addEventListener('keyup', (e) => { if (e.code === 'Space' && key && st === 'aim') { e.preventDefault(); letGo(); } }); addEventListener('blur', () => { if (key) { key = false; held = null; pulled = turn = shaky = 0; draws(); } });
function pause(on) { if (on && st === 'end') return; paused = on; $('paused').classList.toggle('show', on); if (on) { held = null; key = false; if (st === 'aim') { pulled = turn = shaky = 0; draws(); } } play('tap'); }
const sound = () => { $('sndB').textContent = snd.on ? 'Sound on' : 'Sound off'; $('sndB').setAttribute('aria-checked', snd.on); }, leave = () => { play('tap'); window.name = ''; if (/[?&]throw\b/.test(location.search)) history.replaceState(null, '', location.pathname + (WORLD ? '?world' : '')); load.classList.remove('gone'); setTimeout(() => location.reload(), 120); };
if (store.get('mute', false)) mute(true); sound(); $('sndB').onclick = () => { unlock(); mute(snd.on); store.set('mute', !snd.on); sound(); play('tap'); }; $('pause').onclick = () => { unlock(); pause(true); }; $('resume').onclick = () => pause(false); $('quit').onclick = $('home').onclick = leave; $('again').onclick = () => { unlock(); play('tap'); start(); };
window.Capacitor?.isNativePlatform?.() && window.Capacitor.Plugins?.App?.addListener('backButton', () => { if (st === 'end') leave(); else pause(!paused); });
document.addEventListener('visibilitychange', () => { hush(document.hidden); if (document.hidden && document.body.classList.contains('playing')) pause(true); });

// ---------- pictures of the friends for the side buttons, then begin
function faces() {
  const c = document.createElement('canvas'), K = 132; c.width = c.height = K; const was = cam.aspect; R.setPixelRatio(1); R.setSize(K, K, false); cam.aspect = 1; cam.fov = 20; cam.updateProjectionMatrix();
  pals.forEach((p, i) => { p.update(.016); const h = p.bone('head', V()), a = p.yaw + .25; cam.position.set(h.x + Math.sin(a) * 1.55, h.y + .12, h.z + Math.cos(a) * 1.55); cam.lookAt(h.x, h.y + .08, h.z); cam.updateMatrixWorld(); for (const q of all) q.show(q === p); R.render(S, cam); const x = c.getContext('2d'); x.drawImage(R.domElement, 0, 0, K, K); $('sides').children[i].firstChild.src = c.toDataURL('image/jpeg', .9); }); for (const q of all) q.show(true); cam.aspect = was; size();
}
const drawAll = () => { Player.px.value = .0030 * Math.tan(cam.fov * Math.PI / 360) * (700 / Math.max(500, vh)) ** .3; if (post) { post.focus.set(60, .4); post.render(S, cam); } else R.render(S, cam); };
pals.forEach((p) => { p.d = 15; place(p, true); p.yaw = p.face(ME.x, ME.z); }); faces(); start(); step(.016); R.compile(S, cam); drawAll(); $('bar').style.width = '100%'; load.classList.add('gone');
let last = 0, slow = 0, frames = 0; function frame(now_) { requestAnimationFrame(frame); const raw = (now_ - last) / 1000; last = now_; if (window.HALT || paused) { if (paused) over(); return; } step(Math.min(.05, raw)); drawAll();
  if (raw < .2) { slow += raw; if (++frames === 70) { const a = slow / 70; if (a > .027 && quality > .5) { if (post) post = null; else quality = Math.max(.5, quality - .15); size(); } frames = slow = 0; } } }
if (window.TEST) window.T = { step, draw: drawAll, start, choose, letGo, green, plan, ME, pals, me, R, cam, AT, round, camera, get st() { return st; }, get n() { return n; }, get got() { return got; }, get fix() { return fix; }, get goal() { return goal?.kind; }, set order(v) { order = v; }, set hand(v) { hand = v; seen = ''; draws(); }, set n(v) { n = v; }, pull(s, k = 0) { pulled = s; turn = k; draws(); }, last: null };
requestAnimationFrame((x) => { last = x; frame(x); }); window.ready = true;
