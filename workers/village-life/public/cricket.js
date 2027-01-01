import './letters.js';
import * as THREE from './three.module.min.js';
import { Player, world, run } from './rig.js';
import * as M from './moves.js';
import { standAt, hanging } from './live.js';
import { buildScene, lightAt, C0, R_LINE, R_FENCE, FLAG_H, Z_BOWL } from './field.js';
import { play, near, comment, unlock, hush, duck, mute, quiet as calmStreet, snd } from './audio.js';
import { makePost } from './post.js';
import { journey, STEP as HOP, go as load, forget } from './journey.js';
import { friends } from './friend.js';
import { team, teamName } from './crew.js';
import * as full from './scoresheet.js';
import { dressed } from './net.js';
import { voice, able } from './voice.js';
import { leaderboard } from './board.js';
import { about } from './about.js';
import { extras, cloth, worn, picture } from './extras.js';
import { G, STEP, BALL_R, stepBall, delivery, batSpin, carry, pace } from './physics.js';
import { site } from './net.js';
import { serious, liveWind, windVec, legBefore, paintPitch, conditions, PITCH } from './serious.js';
import { FIELDS, fielding, fieldOf, fullTeam, presetOf } from './fielding.js';
import { runX, handX, seamHold, usedTo, tries, sideButton } from './round.js';

const $ = i => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// WORLD: the international game (the Village Cricket app, or ?world): English only, a neutral village, nothing from one country
const WORLD = window.WORLD = !!window.WORLD || new URLSearchParams(location.search).has('world'); document.body.classList.toggle('world', WORLD);
const kept = {}, store = { get(k, d) { try { return JSON.parse(localStorage.getItem('lostball.' + k)) ?? d; } catch { return kept[k] ?? d; } }, set(k, v) { try { localStorage.setItem('lostball.' + k, JSON.stringify(v)); } catch { kept[k] = v; } } };       // kept: for a page that may not save anything

// ---------- start-up
const R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, stencil: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.TEST });
const names = ['grass'], tex = {}; let got = 0;
await Promise.all(names.map(n => new Promise(ok => new THREE.TextureLoader().load(`art/${n}.webp`, t => { t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; tex[n] = t; $('bar').style.width = 10 + 80 * ++got / names.length + '%'; ok(); }))));
// everyone picks a ground. EXTRAS: the phone apps (window.EXTRAS: the same on a test page)
const EXTRAS = !!window.EXTRAS || !!window.Capacitor?.isNativePlatform?.(), VISIT = (() => { try { return /[?&](room|duo)\b/.test(location.search) && sessionStorage.getItem('lostball.visit'); } catch { return null; } })(), GROUND = VISIT || HOP.g || 'village', PLACE = GROUND === 'village' ? null : (await import(GROUND === 'moon' ? './moon.js' : './grounds.js'))[GROUND];
standAt(GROUND); if (PLACE) Object.assign(snd, PLACE.mix, { life: WORLD ? PLACE.sounds.filter(n => n !== 'tuktuk') : PLACE.sounds }); calmStreet(store.get('quiet', false));
// the famous grounds: a full team in the field, stadium rules, and sixes only for perfect timing
const FULL = !!PLACE?.world, SAVED = PLACE?.own ? 'field-' + PLACE.own : FULL ? 'field11' : 'field', HALL = !!PLACE?.hall, OWN = PLACE?.own || ''; if (FULL) fullTeam(PLACE.men, HALL);        // OWN: indoor cricket or a Test match, which have their own rules (ownrules.js)
document.body.dataset.ground = GROUND; if (OWN) document.body.classList.add('own'); const live = FULL ? liveWind({ store, ground: GROUND, site }) : null, pro = FULL ? serious({ store, ground: GROUND, live, own: OWN && (await import('./ownrules.js'))[OWN], tap() { unlock(); play('tap'); } }) : null, TOUCH = OWN ? (await import('./shots.js')).shots(OWN) : null, PRO = () => !!pro?.on, played = () => shot.on && shot.kind !== 'leave';        // toss, pitch, wind, two innings: only there, and not against a friend
const LUNA = !!PLACE?.moon, W = buildScene(R, tex, LUNA ? PLACE.stage : PLACE), S = W.S, cam = new THREE.PerspectiveCamera(50, 1, .12, 900);
const paan = GROUND === 'flats' ? (await import('./paan.js')).makePaan(S) : null, road = GROUND === 'street' ? (await import('./passing.js')).makePassing(S) : null;
let vw = 1, vh = 1, dpr = Math.min(window.TEST ? 1 : 2, devicePixelRatio || 1), quality = 1; const coarse = matchMedia('(pointer:coarse)').matches; let post = !coarse && R.extensions.has('EXT_color_buffer_float') ? makePost(R, LUNA ? PLACE.sun : null) : null; if (coarse) dpr = Math.min(dpr, 1.6);
const fx = $('fx').getContext('2d');
const rtA = new THREE.WebGLRenderTarget(8, 8, { depthBuffer: true, stencilBuffer: true }), rtB = new THREE.WebGLRenderTarget(8, 8);
function size() { vw = innerWidth; vh = innerHeight; R.setPixelRatio(dpr * quality); R.setSize(vw, vh, false); post?.size(vw * dpr * quality, vh * dpr * quality); cam.aspect = vw / vh; const d = Math.min(1.5, dpr); $('fx').width = vw * d; $('fx').height = vh * d; fx.setTransform(d, 0, 0, d, 0, 0); rtA.setSize(Math.max(8, vw / 4 | 0), Math.max(8, vh / 4 | 0)); rtB.setSize(rtA.width, rtA.height); }
addEventListener('resize', size); size();
// split screen: pane 1 follows the ball, pane 2 follows the batters running
const split = { k: 0, on: false, hold: 0, cut: null }, cam2 = new THREE.PerspectiveCamera(46, 1, .12, 900), P1 = [0, 0, 1, 1], P2 = [0, 0, 1, 1];
function panes() { const k = split.k, w = vw > vh * .9; if (w) { const x = Math.round(lerp(vw, vw * .5, k)); P1.splice(0, 4, 0, 0, x, vh); P2.splice(0, 4, x, 0, Math.max(1, vw - x), vh); } else { const y = Math.round(lerp(vh, vh * .45, k)); P1.splice(0, 4, 0, 0, vw, y); P2.splice(0, 4, 0, y, vw, Math.max(1, vh - y)); } cam.aspect = P1[2] / P1[3]; }
const blurS = new THREE.Scene(), blurC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), blurM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() }, last: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 u; uniform sampler2D t; uniform vec2 d; uniform float last; void main(){ if(last>.5){ vec3 c=texture2D(t,u).rgb; gl_FragColor=vec4(c*.82,1.);
  #include <colorspace_fragment>
  } else { vec3 c=vec3(0.); float w=0.; for(int i=-6;i<=6;i++){ float k=exp(-float(i*i)/16.); c+=texture2D(t,u+d*float(i)).rgb*k; w+=k; } gl_FragColor=vec4(c/w,1.); } }` }); blurS.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blurM));

// ---------- the two teams
const TEAL = { shirt: '#159a92', trim: '#fff1d6', shorts: '#22304e' }, RED = { shirt: '#d93a26', trim: '#ffcf4a', shorts: '#2b2438', shoe: '#f4ead6', sock: '#d93a26' };
const mk = o => { const p = new Player(S, o); p.name = o.name; p.sp = 0; p.group.traverse(m => m.layers.enable(1)); p.play(M.idle, 0); return p; };
const bat = [mk({ ...TEAL, name: 'Kavi', bat: 1, pads: 1, hat: 'cap', trim: '#ffcf4a', style: 'short', skin: '#a9673a', shoe: '#fff6e6' }), mk({ ...TEAL, name: 'Maya', bat: 1, pads: 1, style: 'pony', skin: '#c98552', hair: '#3a1f18', shoe: '#ffcf4a' })];
let bowler = mk({ ...RED, name: 'Leo', style: 'curly', skin: '#6f4027' });
// a bowler and four fielders, who stand where the bowling side puts them (fielding.js). A friend with an older version still has six, in fixed places
let spots = FIELDS[0].p, older = false, walk = false;
const HOME = [[12.5, -12], [-12, -11], [8.5, -27], [-9.5, -25.5], [-15, 1.5], [15.5, 0]], home = i => { const k = R_LINE / 26, [x, z] = older ? HOME[i] : spots[i]; return [C0.x + (x - C0.x) * k, C0.z + (z - C0.z) * k]; };
const crew = [mk({ ...RED, name: 'Nina', style: 'bun', skin: '#b9713f' }), mk({ ...RED, name: 'Sam', style: 'short', hair: '#c4572a', skin: '#efbd95' }), mk({ ...RED, name: 'Ravi', hat: 'cap', style: 'short', skin: '#8f5530' }), mk({ ...RED, name: 'Lily', style: 'pony', hair: '#d9a441', skin: '#f0c19c' }), mk({ ...RED, name: 'Tomo', style: 'short', skin: '#dfa877' }), mk({ ...RED, name: 'Zara', style: 'long', skin: '#a9673a' })];
if (FULL) { crew.unshift(mk({ ...RED, name: 'Omar', pads: 1, hat: 'cap', style: 'short', skin: '#a9673a' })); crew.push(mk({ ...RED, name: 'Finn', style: 'short', hair: '#d9a441', skin: '#f0c19c' }), mk({ ...RED, name: 'Devi', style: 'bun', skin: '#8f5530' }), mk({ ...RED, name: 'Jonah', hat: 'cap', style: 'short', skin: '#6f4027' })); }        // the keeper comes first
const bench = FULL ? [mk({ ...TEAL, name: 'Arjun', bat: 1, pads: 1, style: 'curly', skin: '#7a4a2c', shoe: '#fff6e6' }), mk({ ...TEAL, name: 'Elena', bat: 1, pads: 1, style: 'bun', skin: '#e8b48c', hair: '#8a4a22', shoe: '#ffcf4a' })] : [], bodies = [...bat, ...bench];        // more batters, for a full innings
const all = [...bodies, bowler, ...crew], seeBats = () => { for (const p of bodies) p.group.visible = bat.includes(p); }; seeBats(); let field, reds;
if (LUNA) { await PLACE.dress(W, R, { Player, world, M }); addEventListener('ufo', () => play('ufo')); [...bodies, bowler, ...crew].forEach(p => S.add(p.group) && PLACE.suit(p, bodies.includes(p) ? 0 : 1, bodies.includes(p))); }        // the moon (moon.js) has its own land, sky, light and clothes
function version(old) { older = B.plain = old; field = crew.slice(0, FULL ? PLACE.side || 10 : old ? 6 : 4); reds = [bowler, ...field]; crew.forEach(p => p.group.visible = field.includes(p)); }
function takeBall(name) { const i = crew.findIndex(p => p.name === name); if (i < 0) return; const p = crew[i]; crew[i] = bowler; bowler = p; version(older); }
function setField(f) { f = fieldOf(f); if (!f || older) return; spots = f; walk = true; }
const myField = () => fieldOf(store.get(SAVED, null)) ?? FIELDS[0].p;

// ---------- small effects drawn like ink on top
const fxs = [], _p = V(); const project = v => { const two = split.k > .5 && Math.abs(v.x) < 3.2 && v.z < 1.6 && v.z > -18.8, q = two ? P2 : P1; _p.copy(v).project(two ? cam2 : cam); return [q[0] + (_p.x + 1) / 2 * q[2], q[1] + (1 - _p.y) / 2 * q[3], _p.z < 1]; };
function burst(at, r, cols = ['#fff', '#ffcf2e', '#f2512c'], life = .34) { if (LUNA) return; const n = 22, a = Array.from({ length: n }, (_, i) => [i / n * 6.283 + rnd(-.1, .1), rnd(.45, 1), rnd(.05, .11)]); fxs.push({ t: 0, life, draw(k) { const [x, y, ok] = at.isVector3 ? project(at) : [...at, true]; if (!ok) return; const o = 1 - (1 - k) ** 3; for (let L = cols.length - 1; L >= 0; L--) { fx.fillStyle = cols[L]; const q = 1 - L * .18 + .1; for (const [an, l, w] of a) { const r1 = r * l * q * o, r0 = r1 * clamp(k * 1.5 - .3, 0, 1); fx.beginPath(); fx.moveTo(x + Math.cos(an - w) * r0, y + Math.sin(an - w) * r0); fx.lineTo(x + Math.cos(an) * r1 * 1.15, y + Math.sin(an) * r1 * 1.15); fx.lineTo(x + Math.cos(an + w) * r0, y + Math.sin(an + w) * r0); fx.fill(); } } fx.lineWidth = 3 * (1 - k); fx.strokeStyle = '#2a1420'; fx.beginPath(); fx.arc(x, y, r * .55 * o, 0, 7); fx.stroke(); } }); }
function dust(at, s = 1, col = '214,170,110') { if (LUNA) return W.moon.puff(at, s * 1.6); const q = Array.from({ length: 7 }, () => [rnd(-1, 1), rnd(-.2, 1), rnd(.5, 1)]), a = at.clone(); fxs.push({ t: 0, life: .5, draw(k) { const [x, y, ok] = project(a); if (!ok) return; const z = 90 * s / Math.max(1, cam.position.distanceTo(a)) * 2; fx.fillStyle = `rgba(${col},${.55 * (1 - k)})`; for (const [u, v, w] of q) { fx.beginPath(); fx.arc(x + u * z * (.3 + k), y - v * z * .7 * k, z * .26 * w * (.5 + k), 0, 7); fx.fill(); } } }); }
let lines = 0, linesK = 0;
function drawFx(dt) {
  fx.clearRect(0, 0, vw, vh);
  linesK += (lines - linesK) * (1 - Math.exp(-dt * 16));
  if (linesK > .02) { fx.fillStyle = `rgba(14,20,34,${.80 * linesK})`; fx.fillRect(0, 0, vw, vh); const D = Math.hypot(vw, vh) * .6; for (let i = 0; i < 54; i++) { const a = i / 54 * 6.283 + Math.sin(i * 7.7 + Math.floor(clock * 14)) * .05, r = D * (.30 + .25 * Math.abs(Math.sin(i * 3.1 + Math.floor(clock * 14) * 1.7))); fx.fillStyle = i % 4 ? 'rgba(255,244,220,.5)' : lineCol; const w = i % 4 ? .004 : .016; fx.globalAlpha = linesK; fx.beginPath(); fx.moveTo(vw / 2 + Math.cos(a) * r, vh * .46 + Math.sin(a) * r); fx.lineTo(vw / 2 + Math.cos(a - w) * D * 1.4, vh * .46 + Math.sin(a - w) * D * 1.4); fx.lineTo(vw / 2 + Math.cos(a + w) * D * 1.4, vh * .46 + Math.sin(a + w) * D * 1.4); fx.fill(); } fx.globalAlpha = 1; }
  if (split.k > .02) { const w = wide(), [x, y] = P2; fx.lineCap = 'butt'; for (const [c, t] of [['#1b1a2b', 17], ['#fff4dc', 8]]) { fx.strokeStyle = c; fx.lineWidth = t; fx.beginPath(); if (w) { fx.moveTo(x + 7, -9); fx.lineTo(x - 7, vh + 9); } else { fx.moveTo(-9, y + 5); fx.lineTo(vw + 9, y - 5); } fx.stroke(); } }
  for (let i = fxs.length - 1; i >= 0; i--) { const f = fxs[i]; f.t += dt; if (f.t > f.life) fxs.splice(i, 1); else f.draw(f.t / f.life); }
  if (timing?.btn) { const b = $('pad').querySelector('button'), k = clamp((timing.t - now) / .9, 0, 1); if (b) { const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, r = q.width / 2, hot = Math.abs(timing.t - now) < .12; fx.lineWidth = hot ? 12 : 8; fx.strokeStyle = '#1b1a2b'; fx.beginPath(); fx.arc(x, y, r + 5 + k * 105, 0, 7); fx.stroke(); fx.lineWidth = hot ? 8 : 5; fx.strokeStyle = hot ? '#fff' : '#ffc61e'; fx.beginPath(); fx.arc(x, y, r + 5 + k * 105, 0, 7); fx.stroke(); } }
  else if (timing) { const [x, y, ok] = project(timing.at), k = clamp((timing.t - now) / .62, 0, 1); if (ok && k > 0 && k < 1) { fx.lineWidth = 5; fx.strokeStyle = `rgba(255,207,46,${(1 - k) * .95})`; fx.beginPath(); fx.arc(x, y, 20 + k * 80, 0, 7); fx.stroke(); fx.lineWidth = 3; fx.strokeStyle = 'rgba(255,255,255,.85)'; fx.beginPath(); fx.arc(x, y, 20, 0, 7); fx.stroke(); } }
}
let lineCol = '#e8432e', timing = null;
function bubble(who, text, cls = '', life = 1.1) { const e = document.createElement('div'); e.className = 'bub ' + cls; e.textContent = text; $('ui').append(e); const at = V(); const b = { e, t: 0, life, step(dt) { b.t += dt; if (who.isVector3) at.copy(who); else who.bone('head', at).y += .42; let [x, y, ok] = project(at); b.w ||= e.offsetWidth / 2 + 6; x = clamp(x, b.w, vw - b.w); y = clamp(y, vh * .17, vh - 60); e.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%) scale(${ok ? Math.min(1, b.t * 9) * (1 + .25 * Math.max(0, 1 - Math.abs(b.t - .13) * 12)) : 0})`; if (b.t > life) { e.remove(); bubs.splice(bubs.indexOf(b), 1); } } }; bubs.push(b); b.step(0); }
const bubs = [];
let toastT; const toastOff = () => { clearTimeout(toastT); $('toast').className = ''; }; function toast(t, cls = '') { const e = $('toast'); e.textContent = t; e.className = 'show ' + cls; clearTimeout(toastT); toastT = setTimeout(() => e.className = '', 1300); }

// ---------- game state
let clock = 0, now = 0, slow = 1, slowT = 0, shake = 0, kick = 0, mode = 'menu';
const m = { level: store.get('level', 1), runs: 0, wk: 0, balls: 0, target: 20, total: 12, wkts: 3, on: 0, best: store.get('best', 0) };
// ---------- the player's all-time batting, kept on this phone. Saved after every ball, so a match left early counts too.
// id and v are for a later online table: it can take these totals over without starting again
const NUMS = ['runs', 'balls', 'sixes', 'fours', 'matches', 'best'], count = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
let mem = null, newBest = false;
function career() {
  const c = store.get('career', null) ?? mem ?? {}, o = { ...c, v: 1, id: typeof c.id === 'string' ? c.id : Array.from(crypto.getRandomValues(new Uint8Array(12)), n => n.toString(16).padStart(2, '0')).join('') };
  for (const k of NUMS) o[k] = count(c[k]); o.best = Math.max(o.best, count(m.best)); return o;
}
// r: what the ball was worth, before it is added to the score in m. A friend match that reconnects can play the same ball again: the later one stands
function scored(r) {
  const c = career(), runs = r.wide ? 1 : r.runs || 0, first = vs?.team ? vs.new : !m.balls && !m.runs && !m.wk, total = (vs?.team ? vs.mine : m.runs) + runs, ball = vs?.team ? `${vs.line.code}.${vs.ek}` : vs ? [vs.line.code, vs.go.game, vs.s.inn, m.balls, m.runs, m.wk].join('.') : '';
  if (ball && c.last?.ball === ball) for (const k of NUMS) if (k !== 'best') c[k] = count(c[k] - count(c.last[k]));
  const d = { runs, balls: r.wide ? 0 : 1, sixes: !r.wide && !r.out && runs === 6 ? 1 : 0, fours: !r.wide && !r.out && runs === 4 ? 1 : 0, matches: first ? 1 : 0 };
  for (const k in d) c[k] += d[k]; if (first) newBest = false; if (total > c.best) { newBest ||= c.best > 0; c.best = total; }
  dispatchEvent(new CustomEvent('ball', { detail: d })); if (ball) c.last = { ball, ...d }; else delete c.last; mem = c; store.set('career', c);
}
const num = n => n.toLocaleString('en-US'), some = (n, one, many) => `${num(n)} ${n === 1 ? one : many}`;
function showCareer() {
  const c = career(); $('allE').hidden = !c.matches; $('allM').disabled = $('allE').disabled = !board.on;
  $('allM').querySelector('small').textContent = !board.on ? 'Needs internet' : c.runs ? some(c.runs, 'run', 'runs') : 'See the best';
  $('allE').textContent = `${newBest ? `New best: ${num(c.best)}! ` : ''}All-time score: ${num(c.runs)}${board.rank ? `, rank ${num(board.rank)}` : ''}`;
  if (board.on) $('allE').innerHTML += (board.name ? '' : '<u>Put my name on the leaderboard</u>');
}
let way = null, board = { on: false, rank: 0, name: '', sync() { }, ask() { return false; } };
let bowling = false;                               // true while the player is the bowling side
const tgt = { x: 0, y: 0 };                        // where the bowler wants the ball to land: x right, y up the pitch, -1..1
const aim = { a: 0, p: .5 };                       // a: 0 straight, + off side (right); p: how hard
const B = { p: V(0, .06, -16), v: V(), live: false, bounces: 0, hit: false, spin: V(1, 0, 0), u: V(), held: null };
version(false);
const other = () => bat[1 - m.on], striker = () => bat[m.on];
let intl = false;                                  // international rules: over the flags is six, and a catch must be clean
const RULES = () => FULL || LUNA || store.get('rules', 'village') === 'international';
const bounceOut = () => intl ? 0 : 1;              // how many bounces a catch may have

// ---------- a match against a friend (net.js carries the messages, versus() tells the match)
// Each phone decides its own player's part and tells the other: the bowler's phone the delivery; the batter's phone the
// shot, the fielder who goes for it, every call for a run, the throw, and the result of the ball.
let vs = null;
let ev = null, more = null;                        // ev: the cup match or challenge being played, null for a plain match. more: cup, challenge, shirts and bats
const tally = { six: 0, four: 0, dot: 0 };
const KEY = () => vs.team ? vs.ek : `${vs.go.epoch}.${vs.s.inn}.${vs.b}`;                                   // which ball a message belongs to
const tell = (t, o) => { if (!vs.watch) vs.line.send({ t, k: KEY(), ...o }); };
const box = () => vs.box[KEY()] ??= [];
const heard = (t, ok) => box().find(q => q.t === t && (!ok || ok(q)));
const take = (t, ok) => { const a = box(), i = a.findIndex(q => q.t === t && (!ok || ok(q))); return i < 0 ? null : a.splice(i, 1)[0]; };
// chance that falls the same way on both phones
const luck = (a = 1, b) => { let u; if (vs) { let t = vs.u = vs.u + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; u = ((t ^ t >>> 14) >>> 0) / 4294967296; } else u = Math.random(); return b === undefined ? u * a : a + u * (b - a); };
const friend = () => vs.team ? nameOfP(bowling ? vs.team.bat : vs.team.bowl) : vs.go.names[1 - vs.i] || 'Your friend';
// is a good shot good news here? In a team match that depends on the team, not on who holds the bat
const forBat = () => vs?.team ? vs.side === vs.I.side : !bowling;

// ---------- where the batter stands. x: -1 leg side, 0 normal, 1 covering the wicket. y: -1 back, 1 forward
const spot0 = { x: 0, y: 0 }, one = v => Math.sign(Number(v) || 0);
const standX = () => [-.30, 0, .50][spot0.x + 1], standZ = () => [.30, 0, -.55][spot0.y + 1];
const standName = () => [['On the leg side', '', 'Covering the wicket'][spot0.x + 1], ['back', '', 'forward'][spot0.y + 1]].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()) || 'Normal stance';
function setStand(x, y) { spot0.x = one(x); spot0.y = one(y); if (del && mode === 'bowl' && !del.done) meet(); standShow(); }
function moveStand(x, y) {
  if (bowling || (mode !== 'ready' && mode !== 'runup')) return; const nx = clamp(spot0.x + x, -1, 1), ny = clamp(spot0.y + y, -1, 1); if (nx === spot0.x && ny === spot0.y) return;
  setStand(nx, ny); play('step', 2); toast(standName()); store.set('stood', 1); if (vs) tell('pos', { p: [nx, ny] });
}
// the computer's batters move about too, more as they get better
function aiStand() { const last = seen[seen.length - 1], u = rnd(), k = .16 + Math.min(.12, m.level * .015); setStand(u < k ? 1 : u < k * 1.6 ? -1 : 0, last && rnd() < .55 ? (last.bz < -6.4 ? -1 : last.bz > -3.8 ? 1 : 0) : 0); }
// how well this ball suits where the batter stands: under 1 it is harder to time
function feel(kind) {
  const r = del.xc - RX - standX(), full = del.bz > -4.6, fast = del.sp > 16.5;
  let k = r > 1.05 ? lerp(1, .5, clamp((r - 1.05) / .6, 0, 1)) : r < .18 ? lerp(1, .72, clamp((.18 - r) / .35, 0, 1)) : r > .35 && r < .9 ? 1.1 : 1;
  if (spot0.y > 0) k *= (full ? 1.16 : .86) * (fast ? .94 : 1); else if (spot0.y < 0) k *= (full ? .84 : 1.14) * (fast ? 1.06 : 1); if (PRO()) { k *= pro.ease(); if (del.yc > 1.12 && !(kind === 'smash' && aim.a < -.5)) k *= .72; } return k;        // a bouncer is for the pull shot
}

const rad = p => Math.hypot(p.x - C0.x, p.z - C0.z);
function lineDist(a) { const dx = Math.sin(a), dz = -Math.cos(a), ox = 0 - C0.x, oz = -1.2 - C0.z, b = ox * dx + oz * dz; return -b + Math.sqrt(b * b - (ox * ox + oz * oz) + R_LINE * R_LINE); }

// ---------- moving players about
function go(p, x, z, sp, dt, faceTo) {
  const dx = x - p.pos.x, dz = z - p.pos.z, d = Math.hypot(dx, dz), want = d > .06 ? Math.min(sp, d * 5 + .4) : 0;
  p.sp += clamp(want - p.sp, -22 * dt, 15 * dt);
  if (d > .02) { const s = Math.min(d, p.sp * dt); p.pos.x += dx / d * s; p.pos.z += dz / d * s; }
  let y = p.yaw; if (p.sp > .8 && d > .1) { y = Math.atan2(dx, dz); p.play(run(Math.max(1.5, p.sp)), .16); } else if (faceTo) y = Math.atan2(faceTo.x - p.pos.x, faceTo.z - p.pos.z);
  turn(p, y, dt, 11); return d < .15;
}
function turn(p, y, dt, k = 10) { let d = y - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); p.yaw += d * (1 - Math.exp(-dt * k)); }
const stand = p => { if (p.clip?.run) p.play(M.ready, .2); };

// ---------- running between the wickets
// indoors a run is shorter: only to the line half way down, as in the real game
const PICK = HALL ? .62 : .48, ZA = -1.0, ZB = HALL ? -11.6 : -16.0, LEN = ZA - ZB, JOG = 4.5, FAST = 8.4;
const run2 = { n: 0, p: 0, going: false, back: false, side: 0, v: 0, dive: 0, lock: 0, arr: -9, taps: 0 };
const left2 = () => (run2.back ? run2.p : 1 - run2.p) * LEN;                     // metres still to run
const safe = () => !run2.going || left2() < (run2.dive && now - run2.dive > .10 ? 1.55 : .55);     // bat over the line
function callRun() {        // first press sets off, every press after that is a stride: keep tapping to sprint
  if (mode !== 'play' || ball0.dead) return;
  if (run2.going) { if (run2.dive) return; if (run2.back) { run2.back = false; run2.v *= .4; return; } run2.v += (FAST - run2.v) * .42; run2.taps++; play('step', 4); return; }
  if (now < run2.lock || ball0.wait) return;
  Object.assign(run2, { going: true, back: false, p: 0, dive: 0, v: now - run2.arr < .9 ? Math.max(2, run2.v * .5) : 1.8 }); bubble(striker(), run2.n ? 'AGAIN!' : 'RUN!', 'y'); play('run');
  const t = store.get('ran', 0); if (t < 4 && !bowling) { toast('Keep tapping to sprint!'); store.set('ran', t + 1); }
}
function callBack() {       // early in the run: turn round. Near the line: dive for it
  if (mode !== 'play' || !run2.going || run2.dive) return;
  if (left2() < LEN * .45) { run2.dive = now; run2.v = Math.max(run2.v, 5.6) * 1.2; striker().play(M.slide, .07); striker().rate = 1; bubble(striker(), 'DIVE!', 'y'); play('whoosh'); return; }
  if (!run2.back) { run2.back = true; run2.v = .8; bubble(striker(), 'GO BACK!', 'r'); play('tap'); }
}
function stepRun(dt) {
  if (!run2.going) return; const st = striker();
  if (run2.dive) { if (now - run2.dive > .36) run2.v = Math.max(1.0, run2.v - 16 * dt); if (now - run2.dive > .28 && !run2.dust) { run2.dust = 1; dust(st.pos.clone().setY(.05), 1.4); play('bounce', .5); } }
  else { run2.dust = 0; run2.v += run2.v < JOG ? 9 * dt : (JOG - run2.v) * 1.1 * dt; }
  run2.p += (run2.back ? -1 : 1) * run2.v * dt / LEN;
  const done = run2.back ? run2.p <= 0 : run2.p >= 1, u = clamp(run2.p, 0, 1), f = run2.side ? 1 - u : u;
  [st, other()].forEach((p, i) => { const q = i ? 1 - f : f; p.pos.z = lerp(ZA, ZB, q); p.pos.x += ((i ? 1.15 : -1.05) - p.pos.x) * (1 - Math.exp(-dt * 6)); if (!i && !run2.n) p.pos.z += standZ() * (1 - Math.min(1, run2.p * 6)); const dir = (run2.side ? -1 : 1) * (run2.back ? -1 : 1) * (i ? -1 : 1); turn(p, dir > 0 ? Math.PI : 0, dt, 14); p.rate = 1; p.mod = null; p.look = null; if (!i && run2.dive) return; p.play(run(Math.max(2, i ? Math.min(run2.v, 6.6) : run2.v)), .18); });
  if (done) {
    run2.going = false; run2.arr = now; run2.lock = now + (run2.dive ? .85 : .38);
    if (!run2.back) { run2.n++; run2.side ^= 1; if (!ball0.dead) toast(run2.n === 1 ? '1 run' : run2.n + ' runs', forBat() ? 'good' : ''); play('run'); }
    run2.p = 0; for (const p of bat) { if (p === st && run2.dive) continue; p.play(M.lean, .25); p.look = B.p; }
  }
}
// seconds until the ball could be at the stumps, from where the ball and fielder really are
function ballEta() {
  const c = ball0.chase, T = now - ball0.t0; if (!c || ball0.state === 'done') return 99; const f = c.f, far = (x, z) => Math.min(Math.hypot(x, z), Math.hypot(x, z - Z_BOWL)) / 16 + .05;
  if (ball0.state === 'chase') return c.never ? 99 : Math.max(0, c.t - T) + PICK + M.THROW + far(c.x, c.z);
  if (ball0.state === 'pick') return Math.max(0, PICK - (now - ball0.tp)) + M.THROW + far(f.pos.x, f.pos.z);
  if (ball0.state === 'aim') return Math.max(0, M.THROW - f.t) + far(f.pos.x, f.pos.z);
  return Math.max(0, ball0.T - (now - ball0.tp));
}
const youEta = () => run2.going ? left2() / Math.max(3.5, run2.v) : LEN / 6.6;
let face2 = -1; const L2 = V();
function splitStep(dt) {
  const c = ball0.chase, play1 = mode === 'play' && B.hit && !ball0.dead;
  const want = (play1 && now - ball0.hitT > .16 && (run2.going || run2.n > 0 || (c && !c.never && !ball0.wait && (c.b > bounceOut() || c.dropped || ball0.state !== 'chase')))) || clock < split.hold;
  if (want && !split.on) { L2.set(0, 0, 0); split.cut = null; } split.on = want && !hero; split.k += ((split.on ? 1 : 0) - split.k) * (1 - Math.exp(-dt * 13)); if (split.k < .004 || hero || (shotCam && clock > split.hold)) split.k = 0; if (split.k > .996) split.k = 1; panes();
  $('race').classList.toggle('show', split.k > .6 && play1 && ball0.state !== 'done');
  if (!split.k) return;
  const st = striker(), dir = (run2.side ? 1 : -1) * (run2.back ? -1 : 1), snap = L2.lengthSq() === 0; face2 = snap ? dir : face2 + (dir - face2) * (1 - Math.exp(-dt * 5)); const w = wide();
  if (split.cut) { cam2.position.lerp(split.cut[0], snap ? 1 : 1 - Math.exp(-dt * 9)); L2.lerp(split.cut[1], 1 - Math.exp(-dt * 9)); }
  else { const e = snap ? 1 : 1 - Math.exp(-dt * 9), low = run2.dive ? .7 : 0; cam2.position.lerp(_h.set(st.pos.x - 1.35 * Math.sign(face2 || 1) * -1 * .9, 1.95 - low, st.pos.z - face2 * 3.7), e); L2.lerp(_h.set(st.pos.x * .55, .72 - low * .4, st.pos.z + face2 * 2.4), e); }
  cam2.fov = w ? 46 : 44; cam2.aspect = P2[2] / P2[3]; cam2.setViewOffset(P2[2], P2[3], P2[2] * (w ? .06 : .13), P2[3] * (w ? .03 : .15), P2[2], P2[3]); cam2.lookAt(L2); cam2.updateProjectionMatrix();
  // the race: whoever fills the bar first wins
  const y = youEta(), b = ballEta(), d = b - y, bar = t => clamp(1 - t / 3.8, .03, 1) * 100 + '%'; $('ry').style.width = bar(y); $('rb').style.width = bar(b);
  const v = run2.dive ? ['DIVING!', 1] : run2.going ? (d > .55 ? ['Safe', 2] : left2() < 3.6 && d < .12 ? ['DIVE!', 0] : d > 0 ? ['Tight, sprint!', 1] : ['SPRINT!', 0]) : now < run2.lock ? ['Home!', 2] : d > .75 ? ['Easy run', 2] : d > .05 ? ['Tight run', 1] : ['Too risky', 0], ve = $('verd'); if (!forBat()) { v[0] = !run2.going ? 'Get it in!' : d > .3 ? 'They are safe' : d > -.1 ? 'Run out chance!' : 'RUN OUT!'; v[1] = !run2.going ? 1 : d > .3 ? 0 : 2; } if (ve.textContent !== v[0]) { ve.textContent = v[0]; ve.className = ['bad', 'mid', 'ok'][v[1]]; }
  const r = $('race').style; r.left = P2[0] + 12 + 'px'; r.top = P2[1] + (w ? 14 : 12) + 'px';
}

// ---------- fielding
const ball0 = { dead: true, path: null, chase: null, state: '' };
function predict() { const b = { p: B.p.clone(), v: B.v.clone(), u: B.u.clone(), wind: B.wind, g: B.g, plain: B.plain, bounces: B.bounces, rest: B.rest, box: B.box, net: B.net }, o = []; for (let i = 0; i < 960; i++) { stepBall(b); if (!(i % 4)) o.push([i * STEP, b.p.x, b.p.y, b.p.z, b.bounces]); if (rad(b.p) > R_FENCE + 1) break; } return o; }
let PACE = HALL ? .52 : OWN ? .80 : .64, REACT = HALL ? .52 : OWN ? .32 : .40, EASE = HALL ? .80 : OWN ? .76 : .88;        // ten fielders cover the ground between them, so each one covers less of it and the gaps stay open
function plan(delay = 0) {
  const path = predict(); ball0.t0 = now; let best = null; const hard = bowling || vs ? .5 : Math.min(1, m.level / 8);
  for (const f of reds) { const react = (f === bowler ? .55 : FULL ? REACT : .30) + delay, sp = older ? 4.4 + hard * 1.1 : (5.3 + hard * .9) * (FULL ? PACE : 1); for (const [t, x, y, z, b] of path) { if (y > 2.25 || Math.hypot(x - C0.x, z - C0.z) > R_LINE - .2) continue; const d = Math.max(0, Math.hypot(x - f.pos.x, z - f.pos.z) - .55), need = react + d / sp; if (need <= t) { if (!best || t < best.t) best = { f, t, x, y, z, b, slack: t - need, sp, react }; break; } } }
  if (!best) { const e = path[path.length - 1]; let f = reds[0], d = 1e9; for (const q of reds) { const k = Math.hypot(e[1] - q.pos.x, e[3] - q.pos.z); if (k < d) { d = k; f = q; } } best = { f, t: 99, x: e[1], z: e[3], y: 0, b: 9, sp: 5.6, react: .3, never: true }; }
  ball0.pn++; if (vs && !bowling) { const { f, ...b } = best; tell('pl', { n: ball0.pn, c: { ...b, i: reds.indexOf(f) } }); } else if (vs) samePlan(best);
  ball0.chase = best; ball0.state = 'chase'; ball0.off = Math.abs(best.x - best.f.pos.x);
  if (!best.never && best.b <= bounceOut() && best.t > .9) bubble(best.f, best.b ? 'ONE BOUNCE!' : 'MINE!', 'r', 1.2);
}
// the bowler's phone sends the same fielder to the same place
function samePlan(c) { const p = take('pl', q => q.n === ball0.pn); if (p && reds[p.c.i]) { const { i, ...b } = p.c; Object.assign(c, b, { f: reds[i], never: !!b.never }); } }
const _h = V();
function reach(p, w) { return (P, O) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), dx = B.p.x - p.pos.x, dz = B.p.z - p.pos.z, lx = dx * c - dz * s, lz = dx * s + dz * c, y = B.p.y, k = clamp(1.4 - Math.hypot(lx, lz) * .35, 0, 1) * w; const low = clamp((1.0 - y) / 1.0, 0, 1);
  P[O.loc] = lerp(P[O.loc], 0, k); const t = [clamp(lx, -.7, .7), clamp(y, .08, 2.15), clamp(lz, .18, .75)]; for (const [h, o] of [['hL', .075], ['hR', -.075]]) { P[O[h]] = lerp(P[O[h]], t[0] + o, k); P[O[h] + 1] = lerp(P[O[h] + 1], t[1], k); P[O[h] + 2] = lerp(P[O[h] + 2], t[2], k); }
  P[O.hip + 1] -= low * .34 * k; P[O.spine] += low * .55 * k; P[O.chest] += low * .25 * k; P[O.hipR] += low * .3 * k; }; }
function stepField(dt) {
  const c = ball0.chase; if (!c) return; const T = now - ball0.t0, f = c.f;
  for (const p of reds) { p.look = B.p; if (p === f || p.busy) continue; if (T > .35) { const h = p === bowler ? [runX(rw) + .28 * (rw ? -1 : 1), -18.2] : home(field.indexOf(p)), near = .16; go(p, lerp(h[0], c.x, near), lerp(h[1], c.z, near), 3.6, dt, B.p); } stand(p); }
  if (ball0.state === 'chase') {
    if (T < c.react) { turn(f, f.face(c.x, c.z), dt, 8); return; }
    const left = c.t - T, sx = B.v.x, sz = B.v.z, sv = Math.hypot(sx, sz) || 1, tx = c.x + sx / sv * .30, tz = c.z + sz / sv * .30;
    if (!c.dive && left < 2) { const there = go(f, c.never ? B.p.x + B.v.x * .4 : tx, c.never ? B.p.z + B.v.z * .4 : tz, c.sp, dt, B.p); if (there || left < .22) { if (c.b <= bounceOut() && c.y > .5) f.play(M.catching, .15); else stand(f); } } else if (!c.dive) go(f, tx, tz, c.sp, dt, B.p);
    if (left < .45) f.mod = reach(f, clamp(1 - left / .45, 0, 1)); 
    // nobody could cut this ball off, but it stopped inside the ground: whoever stands over it picks it up, or the ball would never end
    const still = c.never && Math.hypot(B.v.x, B.v.z) < 1.5 && B.p.y < .5 && Math.hypot(B.p.x - f.pos.x, B.p.z - f.pos.z) < .6 && rad(B.p) < R_LINE;
    if (left <= 0 && !c.never || still) {
      const catchable = c.b <= bounceOut() && B.p.y > .13 && !c.dropped;
      const good = c.b === 0 ? (c.slack > .35 ? .94 : .66) : (c.slack > .35 ? .80 : .5);
      if (catchable && luck() < good) return caught(f, c.b);
      if (catchable) { play('edge'); bubble(f, 'DROPPED!', 'y'); f.mod = null; B.v.multiplyScalar(.22); B.v.y = 1.8; B.bounces = 5; plan(.7); ball0.chase.dropped = true; return; }
      ball0.state = 'pick'; ball0.tp = now; B.live = false; B.held = f; f.mod = null; f.busy = true; f.sp = 0; f.play(M.pickup, .08, B.p.y > .5 ? .16 : .04); play('catch', .5);
    }
  } else if (ball0.state === 'pick') {
    const end = run2.going ? (Math.abs(f.pos.z - ZA) < Math.abs(f.pos.z - ZB) ? 0 : 1) : 1; ball0.end = end; turn(f, f.face(0, end ? Z_BOWL : 0), dt, 12);
    if (now - ball0.tp > PICK) { ball0.state = 'aim'; ball0.tp = now; f.play(M.toss, .08); }
  } else if (ball0.state === 'aim') {
    turn(f, f.face(0, ball0.end ? Z_BOWL : 0), dt, 14);
    if (f.t >= M.THROW) { const t = V(0, .45, ball0.end ? Z_BOWL : 0); f.bone('handR', B.p, HANDR); const d = Math.hypot(t.x - B.p.x, t.z - B.p.z), T2 = d / (run2.going ? 16 : 13) + .05; B.held = null; B.g = 0; B.live = true; B.box = null; B.v.set((t.x - B.p.x) / T2, (t.y - B.p.y) / T2 + .5 * G * T2, (t.z - B.p.z) / T2); B.bounces = 0; B.plain = true; ball0.state = 'throw'; ball0.tp = now; ball0.T = T2; play('throw'); }
  } else if (ball0.state === 'throw') {
    if (now - ball0.tp >= ball0.T) {
      const said = vs && bowling ? take('th') : null; if (vs && bowling && !said) { B.live = false; return; }       // the batter's phone knows who won the race
      const w = W.stumps[ball0.end], out = said ? said.out : !safe(), close = run2.going && left2() < 3, hits = said ? said.hit : run2.going && luck() < (bowling || vs ? .80 : Math.min(.92, .74 + m.level * .03));
      ball0.state = 'done'; if (vs && !bowling) tell('th', { hit: hits, out });
      if (hits) { split.cut = [V(3.1, 1.15, w.z + (ball0.end ? 3.0 : -3.0)), V(-.1, .45, w.z)]; if (close) { slow = .3; slowT = .7; } if (!out) bubble(V(0, 1.2, w.z), 'SAFE!', 'y', 1.2); w.hit(B.v.x, B.v.z); play('stumps'); burst(V(0, .5, w.z), 90); B.v.multiplyScalar(-.1); if (out) { ball0.res = { out: 'RUN OUT', runs: run2.n, who: f }; ball0.dead = true; split.hold = clock + 1.25; return; } }
      else { if (run2.going) bubble(V(0, 1.2, w.z), 'MISSED!', 'y', 1); B.v.set(0, 0, 0); B.live = false; B.p.y = BALL_R; }
      ball0.wait = true;
    }
  }
}
function caught(f, bounced) { play('catch'); f.mod = null; B.live = false; B.held = f; ball0.state = 'caught'; ball0.dead = true; burst(B.p.clone(), 110, ['#fff', '#ff8f3a', '#d93a26']); dust(V(f.pos.x, 0, f.pos.z)); ball0.res = { out: bounced ? 'ONE BOUNCE, ONE HAND' : 'CAUGHT', runs: 0, who: f }; }

// ---------- batting
const HANDR = V(-.555, .91, -.01), RX = -.62, RZ = -.95, ZC = -1.2;
const shot = { on: false };
const trick = a => Math.abs(a) > 2.15 ? ['scoop', 'Scoop', 'RAMP IT!'] : a < -.6 ? ['sweep', 'Sweep', 'SWEEP!'] : a > .6 ? ['reverse', 'Reverse', 'REVERSE SWEEP!'] : ['heli', 'Heli', 'HELICOPTER!'];
function swing(kind, r) {
  if (mode !== 'bowl' || shot.on || !del) return; const p = striker(); if (TOUCH) kind = TOUCH.real(kind, aim.a); shot.on = true; shot.kind = kind;
  const left = del.tc - now, err = -(left - M.CONTACT * .8); shot.err = err; const a = Math.abs(err), T = kind === 'trick' ? trick(aim.a) : null, ease = (m.level < 3 ? 1.25 : 1) * (T ? .82 : 1) * feel(kind) * (TOUCH ? TOUCH.ease(kind, aim.a, del, bowling) : 1); shot.trick = T;
  shot.q = a < .048 * ease ? 3 : a < .10 * ease ? 2 : a < .165 * ease ? 1 : 0; if (left > .55 || left < .015 || kind === 'leave') shot.q = 0; shot.v = null;
  if (r) { shot.q = r.q; shot.err = r.err; shot.edge = r.edge; shot.v = V(...r.v); }
  else if (vs) { shot.v = launch(); tell('sw', { kind, left, q: shot.q, err, a: aim.a, p: aim.p, edge: shot.edge, v: shot.v.toArray() }); }
  const d = aim.a * 180 / Math.PI, c = TOUCH ? TOUCH.clip(kind, aim.a, del) : T ? M[T[0]] : kind === 'tap' ? M.block : d < -38 && d > -150 ? M.pull : d > 46 && d < 150 ? M.cut : kind === 'smash' ? M.loft : M.drive;
  p.play(c, .05); p.rate = shot.q || kind === 'leave' ? clamp(M.CONTACT / Math.max(.05, left), .4, 3) : 1.05; play('whoosh', kind === 'tap' || TOUCH?.soft(kind) ? .4 : 1);
  if (shot.q) { const K = M.CONTACT, O = 'bat', lx = RZ - ZC, ly = del.yc, lz = del.xc - RX - standX(); const tmp = new Float32Array(80); c(K, tmp); shot.d = null; const amt = kind === 'tap' ? .3 : clamp(-aim.a, -1, 1) * .45;
    p.mod = (P, OF) => { if (!shot.d) { const o = OF.bat, q = OF.dir, n = Math.hypot(tmp[q], tmp[q + 1], tmp[q + 2]); shot.d = [lx - tmp[o] - tmp[q] / n * .64, ly - tmp[o + 1] - tmp[q + 1] / n * .64, lz - tmp[o + 2] - tmp[q + 2] / n * .64].map((v, i) => clamp(v, -.42, i === 1 ? .55 : .42)); } const w = Math.exp(-(((p.t - K) / .085) ** 2)); for (let i = 0; i < 3; i++) P[OF.bat + i] += shot.d[i] * w; if (c === M.drive || c === M.loft || c === M.block) { const f = clamp((p.t - K * .6) / .2, 0, 1); P[OF.chest + 1] += amt * f; } }; }
}
// on the famous grounds only a full ball or a very short one can be hit all the way; a good length one falls to the men in the deep
const ripe = () => del.bz > -4.1 || del.bz < -7.3 ? 1 : .80, might = () => ripe() * (PRO() ? pro.power() : 1);

// where the ball goes off the bat
function launch() {
  const k = shot.kind, q = shot.q; if (!q) return V();
  const lim = k === 'trick' || k === 'turn' ? 3.2 : k === 'smash' ? 2.0 : 2.5, tk = k === 'trick' && shot.trick[0], a0 = TOUCH ? TOUCH.aim(k, aim.a) : tk === 'sweep' ? clamp(aim.a, -2.2, -.95) : tk === 'reverse' ? clamp(aim.a, .95, 2.2) : aim.a;
  let a = clamp(a0 + shot.err * (q === 3 ? 1.2 : 3.4) + rnd(-.05, .05) * (4 - q), -lim, lim), sp, el; const D = lineDist(a), add = older || tk === 'reverse' || tk === 'sweep' ? 0 : pace(del.pace) * (tk === 'scoop' ? 1.5 : 1) * [0, .3, .8, 1][q], loft = (far, up) => older ? Math.sqrt(far * G / Math.sin(2 * up)) * .985 : carry(far, up, a, PLACE?.pull) + (LUNA ? add * .4 : add);      // the batter picks how hard to swing, the ball's own pace comes on top
  const own = TOUCH?.fly(k, aim.a, aim.p, q, del, add, EASE, rnd);
  if (TOUCH ? rnd() < TOUCH.edge(k, q, aim.a, del) * (bowling ? .4 : 1) : q === 1 && rnd() < .45) { a = rnd() < .5 ? rnd(1.3, 2.4) : rnd(-2.4, -1.2); el = rnd(-.1, .5); sp = rnd(8, 13); shot.edge = true; const nick = TOUCH?.nick(del, rnd); if (nick) [a, el, sp] = nick; }
  else if (own) [el, sp] = own;
  else if (HALL && (k === 'smash' || tk === 'heli' || tk === 'scoop')) { el = tk === 'scoop' ? .75 : q === 3 ? rnd(.05, .15) : q === 2 ? rnd(.12, .34) : rnd(.45, .95); sp = (tk === 'scoop' ? 9 + 4 * aim.p : 17 + 9 * aim.p) * [0, .55, .85, 1][q]; }        // under the roof there is no way to hit a six
  else if (tk === 'heli') { const want = D * (FULL ? (.72 + .38 * aim.p) * might() : .90 + .34 * aim.p) * (q === 3 ? rnd(.98, 1.03) : q === 2 ? rnd(.72, .92) : rnd(.35, .6)); el = q === 1 ? rnd(.9, 1.2) : .43 + rnd(-.03, .04); sp = loft(want, el); }     // flat and hard: stays under the flags, but only if timed
  else if (tk === 'scoop') { const want = D * (FULL ? (.62 + .46 * aim.p) * might() : .74 + .42 * aim.p) * (q === 3 ? rnd(.97, 1.04) : q === 2 ? rnd(.70, .9) : rnd(.3, .45)); el = q === 1 ? 1.3 : .92 + rnd(-.05, .06); sp = loft(want, el); }
  else if (tk) { el = q === 3 ? rnd(-.04, .03) : q === 2 ? rnd(-.02, .20) : rnd(.35, .7); sp = (17 + 10 * aim.p) * [0, .5, .84, 1][q]; }
  else if (k === 'smash' || k === 'lift') { const want = D * (FULL ? (.52 + .62 * aim.p) * might() : .70 + .95 * aim.p) * (q === 3 ? rnd(.97, 1.03) : q === 2 ? rnd(.80, .96) : rnd(.42, .70)); el = q === 1 ? rnd(.85, 1.1) : (older ? .66 : .625) + rnd(-.04, .05); sp = loft(want, el); }
  else if (k === 'drive') { el = q === 3 ? -.05 : q === 2 ? rnd(-.04, FULL ? .08 : .17) : rnd(.05, .30); sp = ((17.5 + 11 * aim.p) * [0, .55, .86, 1][q] + add) * (FULL ? EASE : 1); }
  else { el = -.18; sp = [0, 4, 5, 5.5][q] + aim.p * 2.5; }
  if (LUNA && el > 0 && (shot.edge || !(k === 'smash' || k === 'lift' || tk === 'heli' || tk === 'scoop'))) el *= .34;        // with so little weight every small lift would sail over the line
  return V(Math.sin(a) * Math.cos(el) * sp, Math.sin(el) * sp, -Math.cos(a) * Math.cos(el) * sp);
}
// what a commentator would call it. + is the off side
function shotName(k) {
  const a = Math.atan2(B.v.x, -B.v.z), w = Math.abs(a); if (TOUCH) { TOUCH.pulled = TOUCH.short(del); return TOUCH.name(k, a); } if (k === 'tap') return a < -.9 ? 'LEG GLANCE!' : a > .9 ? 'LATE CUT!' : 'SOFT HANDS!';
  return a > 1.9 ? 'LATE CUT!' : a > 1.05 ? 'SQUARE CUT!' : w < .22 ? k === 'smash' ? 'OVER THE TOP!' : 'STRAIGHT DRIVE!' : a > 0 ? k === 'smash' ? 'OVER COVER!' : 'COVER DRIVE!' : a > -.75 ? k === 'smash' ? 'LOFTED ON DRIVE!' : 'ON DRIVE!' : a > -1.9 ? k === 'smash' ? 'PULL SHOT!' : 'FLICK!' : 'LEG GLANCE!';
}
let shotA = 0; const GUST = 2.2;        // the ground is smaller than a real one, so a hit ball feels more of the wind
function contact() {
  const k = shot.kind, q = shot.q, tk = k === 'trick' && shot.trick[0]; B.hit = true; B.side = 0; B.bounces = 0; B.p.set(del.xc, del.yc, del.zc); B.rest = .52; B.g = PLACE?.pull; B.net = 0; B.box = HALL ? PLACE.box : null; striker().rate = 1;
  B.v.copy(shot.v || launch()); B.u.copy(batSpin(B.v)); B.live = true; shotA = Math.atan2(B.v.x, -B.v.z); if (PRO() || vs?.cond) { const w = windVec((vs?.cond || pro.P.c).wind); B.wind = { x: w.x * GUST, z: w.z * GUST }; } if (!bowling && !vs) { sent.push(Math.atan2(B.v.x, -B.v.z)); if (sent.length > 6) sent.shift(); }
  play(shot.edge ? 'edge' : 'bat', k === 'tap' || TOUCH?.soft(k) ? .4 : .5 + q * .17); buzz(q === 3 ? 35 : 15);
  const at = B.p.clone(); if (q === 3 && k !== 'tap' && !TOUCH?.soft(k)) { burst(at, Math.min(vw, vh) * .34); slow = .12; slowT = .13; kick = 1; shake = calm ? 0 : .5; } else burst(at, 60);
  bubble(V(.75 + Math.max(0, standX()), 1.75, del.zc), shot.edge ? 'EDGE!' : bowling ? (q === 3 ? 'CRACK!' : q === 2 ? 'NICE!' : 'MISTIMED!') : FULL && q > 1 && !tk ? shotName(k) : q === 3 ? 'PERFECT!' : shot.err < 0 ? (q === 2 ? 'BIT EARLY' : 'EARLY') : (q === 2 ? 'BIT LATE' : 'LATE'), q === 3 ? 'y' : '', .9);
  if (bowling) { W.folk.side(false); C.p.set(.35, 2.7, 3.9); C.l.set(0, .9, -5); C.f = wide() ? 44 : 58; }          // the picture cuts to the camera behind the batter
  if (tk && q > 1 && !bowling) setTimeout(() => mode === 'play' && toast(shot.trick[2], 'good'), 260);
  mode = 'play'; timing = null; ball0.hitT = now; ball0.dead = false; ball0.res = null; ball0.wait = false; ball0.pn = 0; plan(); buttons();
}

// ---------- over or round the wicket (round.js). rw: this ball, 1 is round. mine: what the player chose, kept until changed
let rw = 0, mine = 0, swapped = false, overAt = -1; const eyes = usedTo(), canRound = () => !vs || !older && !!vs.rw;
function sides() {
  swapped = false; if (bowling) { if (!vs && !m.balls && !m.runs) { mine = 0; eyes.reset(); } rw = canRound() ? mine : 0; return; } if (vs) return;
  if (!m.balls) { rw = 0; overAt = -1; } else if (m.balls % 6 === 0 && overAt !== m.balls) { overAt = m.balls; const was = rw; rw = tries(rw, m.level, PRO() ? pro.striker.set : .4); swapped = rw !== was; }
}
const sideShow = sideButton(r => { if (mode !== 'bset' || !canRound() || r === rw) return; unlock(); buzz(8); play('tap'); rw = mine = r; toast(r ? 'Round the wicket' : 'Over the wicket', 'good'); standShow(); });
// between two balls the bowler walks across; in the run-up they close in on their line
function sideStep(dt) { const d = Math.abs(bowler.pos.x - runX(rw)); if (d > .08) { go(bowler, runX(rw), -23.6, 3.4, dt); striker().look = bowler.pos.clone().setY(1.5); } else if (bowler.clip?.run) { bowler.sp = 0; bowler.play(M.idle, .2); } else turn(bowler, 0, dt); }
function toLine() { bowler.pos.x += (runX(rw) - bowler.pos.x) * Math.min(1, dtG * 5); turn(bowler, 0, dtG); }

// ---------- one delivery
let del = null;
const HAND0 = [.72, 1.77, -15.55];                        // where the ball leaves the hand, the same on both phones
function bowlBall(o) {
  const L = m.level, hard = clamp((L - 1) / 8, 0, 1); bowler.bone('handR', B.p, HANDR); if (vs) B.p.set(handX(rw), HAND0[1], HAND0[2]);
  const slowOne = rnd() < .25; let sp = lerp(14.2, 19.5, hard) * (slowOne ? .82 : rnd(.94, 1.05)), bz = rnd(-6.2, -3.4), xc = rnd(-.16, .30) * (rnd() < .3 ? .3 : 1), turnX = (rnd(-1, 1)) * lerp(.15, .75, hard), bx = clamp(xc + turnX, -.75, .75);
  if (!o && (spot0.x || spot0.y) && rnd() < .35 + .35 * hard) {          // a good bowler looks where the batter stands
    if (spot0.x > 0) { if (rnd() < .5) { xc = rnd(-.10, .08); turnX *= .3; } else xc = rnd(.55, .72); } else if (spot0.x < 0) xc = rnd() < .5 ? rnd(.45, .70) : rnd(-.08, .08);
    if (spot0.y > 0) bz = rnd(-6.9, -5.6); else if (spot0.y < 0) bz = rnd(-3.6, -2.4); bx = clamp(xc + turnX, -.75, .75);
  }
  if (PRO() && !bowling) o = theirBall({ xc, bz, hard });
  if (o) { sp = o.sp; bz = o.bz; bx = o.bx; const ta = (bz - B.p.z) / sp, tb = (ZC - bz) / (sp * .88); xc = bx + (bx - B.p.x) / ta * .30 * tb + o.turn; }
  const T1 = (bz - B.p.z) / sp;
  if (!older) {
    const p0 = B.p.clone(), near = seamHold(rw) * (bx - p0.x) / T1, make = turn => delivery({ p0, sp, bx, bz, turn, wind: B.wind, top: o ? KINDS[o.kind].top : sp > 16 ? -4 : 2, side: o ? o.side ?? 0 : side, rest: o ? o.rest ?? .58 : bounce }), side = sp > 16 ? rnd(-.9, .9) : 0, bounce = rnd(.54, .61);
    let turn = o ? o.turn * SPIN + near : near, f = make(turn);          // near: the seam holds it in line, or every ball would slide down the leg side
    if (!o) for (let i = 0; i < 3; i++) { const c = f.cross(ZC); turn = clamp(turn + 3.5 * (xc - c.x) / Math.max(.15, c.t - f.land), -8, 8); f = make(turn); }
    del = { sp, kind: o?.kind, bx, bz, fly: f, t0: now, t1: now + f.land, done: false, xw: f.cross(ZC).x };
  } else { const v0 = V((bx - B.p.x) / T1, (BALL_R - B.p.y) / T1 + .5 * G * T1, sp), vy = Math.abs(v0.y - G * T1), T2 = (ZC - bz) / (sp * .88), yw = o ? clamp(.30 + (-2 - bz) * .125, .22, 1.25) : clamp(rnd(.42, .85), .3, .95), up = clamp((yw - BALL_R) / T2 + .5 * G * T2, 1.2, vy * .9);
  const at = t => t < T1 ? [p.x + v0.x * t, p.y + v0.y * t - .5 * G * t * t, p.z + v0.z * t, v0.x, v0.y - G * t, sp] : (t -= T1, [bx + (xc - bx) / T2 * t, Math.max(BALL_R, BALL_R + up * t - .5 * G * t * t), bz + sp * .88 * t, (xc - bx) / T2, up - G * t, sp * .88]), p = B.p.clone();
  del = { sp, kind: o?.kind, bx, bz, t0: now, t1: now + T1, done: false, xw: xc, fly: { at, cross(z) { const t = z > bz ? T1 + (z - bz) / (sp * .88) : (z - p.z) / sp, q = at(t); return { t, x: q[0], y: q[1] }; } } }; }
  meet();
  W.spot.position.x = bx; W.spot.position.z = bz; W.spot.scale.setScalar(.85); B.live = true; B.hit = false; B.held = null; B.g = 0; B.bounces = 0; B.plain = older; B.u.set(0, 0, 0); shot.on = false; shot.edge = false; shot.q = 0; play('throw');
  if (vs ? !bowling : PRO() ? !bowling && L < 9 : L < 5 && !o) ringAt();
  mode = 'bowl'; buttons(); del.nb = OWN === 'test' && PRO() && (bowling ? !!o && o.q === 0 && (!del2.tap || del2.tap > del2.at) && rnd() < .45 : rnd() < .008); if (del.nb) bubble(V(1.6, 1.9, -15.8), 'NO BALL!', 'r', 1.2); if (PRO()) film.begin(); if (o && !vs && bowling) readBall(o);
}

// where and when the ball reaches the bat, which depends on where the batter stands
function meet() {
  const d = del, z = d.zc = ZC + standZ(), c = d.fly.cross(z), v = d.fly.at(c.t);
  d.tc = d.t0 + c.t; d.xc = c.x; d.yc = Math.max(.10, c.y); d.pace = Math.hypot(v[3], v[5]);
}
const ringAt = () => { timing = { at: V(del.xc, del.yc, del.zc), t: del.tc - M.CONTACT * .8 }; };
// the ball has hit the batter: would it have hit the stumps?
function pads() {
  const d = del, full = now < d.t1, { x, y } = d.fly.cross(0), at = B.p.x; if (PRO()) return appeal(d, legBefore({ x, y, at, bx: d.bx, full, shot: played(), hall: HALL }));
  const why = !full && d.bx < -.18 ? 'outside leg' : Math.abs(at) > .22 && (at < 0 || shot.on) ? 'outside the line' : Math.abs(x) > .20 ? 'missing' : y > .80 ? 'going over' : '';
  d.past = true; mode = 'past'; timing = null; play('edge', 1); burst(B.p.clone(), 60); B.v.set(rnd(-.8, .8), 1.1, -1.8); B.bounces = 0; B.rest = .4; B.live = true;
  if (!why) { shake = calm ? 0 : .3; slow = .3; slowT = .3; ball0.res = { out: 'LBW', runs: 0, who: bowler }; return; }
  if (Math.abs(x) < .5) { bubble(bowler, 'HOWZAT?', 'r', 1); toast(`Not out: ${why}`); } else bubble(V(.7, 1.7, -1), 'OFF THE PADS', '', .9); ball0.res = { runs: 0 };
}

// ---------- when the player bowls
const KINDS = { fast: { name: 'FAST', sp: 19.5, turn: 0, top: -4 }, off: { name: 'OFF SPIN', sp: 13.6, turn: -.52, top: 1 }, leg: { name: 'LEG SPIN', sp: 13.2, turn: .56, top: 2.5 }, slow: { name: 'SLOWER BALL', sp: 12.6, turn: .04, top: 1.5 },
  inn: { name: 'INSWINGER', sp: 18.8, turn: 0, top: -4, swing: -1 }, out: { name: 'OUTSWINGER', sp: 18.8, turn: 0, top: -4, swing: 1 }, york: { name: 'YORKER', sp: 19.6, turn: 0, top: -3, swing: -.3 }, bounce: { name: 'BOUNCER', sp: 19.8, turn: 0, top: -4, swing: 0 }, goog: { name: 'GOOGLY', sp: 13.2, turn: -.46, top: 2.5 }, slide: { name: 'SLIDER', sp: 15.4, turn: .10, top: -1 } }, SPIN = 3.5 / .36;       // turn: metres to the side for a ball on a good length. The shorter it lands, the further it turns
const spotX = () => -tgt.x * .72 - (mode === 'brun' ? KINDS[del2.kind].turn * .55 * (older ? 1 : clamp((ZC - spotZ()) / (KINDS[del2.kind].sp * .26), .3, 1.7)) : 0),        // a spinner pitches it to one side and turns it back in
   spotZ = () => del2.kind === 'york' && mode === 'brun' ? -1.95 + tgt.y * .35 : del2.kind === 'bounce' && mode === 'brun' ? -8.7 + tgt.y * .5 : tgt.y > 0 ? lerp(-4.7, -1.6, tgt.y) : lerp(-4.7, -9.6, -tgt.y);      // seen from behind the bowler, right is -x
const del2 = { kind: '', tap: 0, at: 0 }, ai = { t: 0, on: false }, seen = [];
function pickBall(k) { if (mode !== 'bset') return; del2.kind = k; del2.tap = 0; mode = 'brun'; play('tap'); toast(KINDS[k].name, 'good'); buttons(); }
function letGo() { if (mode !== 'brun' || del2.tap || del2.at === Infinity) return; del2.tap = now; play('whoosh', .6); }
// serious cricket: what the bowler, the ball and the pitch make of a delivery. q: how well it left the hand, 0 to 3
function shape(kind, q, bx, bz) {
  const k = KINDS[kind], c = pro.ball(), part = [.15, .55, .85, 1][q], o = { kind, q, sp: k.sp * c.sp * [.88, .94, .98, 1.02][q], side: (k.swing || 0) * 2.6 * c.swing * part + (k.swing !== undefined ? rnd(-.3, .3) : 0), turn: k.turn * c.turn * [.25, .6, .85, 1][q] * rnd(.9, 1.1) + (k.swing !== undefined ? rnd(-.09, .09) * c.seam : 0), rest: .58 + c.rest + rnd(-.025, .025), bx, bz };
  if (kind === 'bounce') o.rest = .98 + c.rest; return o;
}
// the computer's bowler, against the player's batter. xc: where the ball should pass the bat
function theirBall({ xc, bz, hard }) {
  const fast = pro.ball().type === 'fast', late = m.balls > m.total * .75, u = rnd(), kind = fast ? u < .34 ? 'out' : u < .62 ? 'inn' : u < (late ? .84 : .72) ? 'york' : u < .88 ? 'bounce' : 'slow' : u < .40 ? 'off' : u < .74 ? 'leg' : u < .88 ? 'goog' : 'slide', miss = pro.ball().miss;
  if (kind === 'york') bz = rnd(-2.5, -1.5) - (rnd() < .3 ? 1.2 : 0); else if (kind === 'bounce') bz = rnd(-9.3, -8.2); else bz += rnd(-.7, .7) * (miss - 1);
  if (rnd() < .035 * miss) xc = rnd() < .75 ? rnd(.80, .98) : -.95; else xc += rnd(-.10, .10) * miss;
  const o = shape(kind, 3, clamp(xc, -.8, .9), bz); o.sp *= lerp(.79, .97, hard); const p0 = B.p.clone();
  for (let i = 0; i < 3; i++) { const T1 = (bz - p0.z) / o.sp, near = seamHold(rw) * (o.bx - p0.x) / T1, c = delivery({ p0, sp: o.sp, bx: o.bx, bz, turn: o.turn * SPIN + near, top: KINDS[kind].top, side: o.side, rest: o.rest, wind: B.wind }).cross(ZC); o.bx = clamp(o.bx + (xc - c.x) * .9, -1.3, 1.3); }
  return o;
}
function* bowlRun() {
  let far = 0;
  mode = 'bset'; buttons(); const first = !store.get('seenB'); if (first) { $('hint').innerHTML = '<p>Push the stick to choose where the ball lands.</p><p>Pick a ball. Then tap again when the yellow ring closes.</p>'; $('hint').classList.add('show'); }
  if (!older && !HALL && !first && !store.get('seenF')) { store.set('seenF', 1); toast('Tap Field to place your fielders', 'good'); }
  else if (!first && canRound() && !store.get('seenR')) { store.set('seenR', 1); toast('New: bowl over or round the wicket', 'good'); }
  // a Test: 60 seconds between two overs. Two warnings, then five runs for the batting side
  let left = OWN === 'test' && PRO() && pro.rest() ? 60 : 0; yield () => { if (left > 0 && !document.querySelector('#fld.show,#chg.show,#own3.show,#full.show')) { left -= dtG; if (Math.ceil(left) !== Math.ceil(pro.clock) && left < 16) { pro.clock = left; pro.draw(); } if (left <= 0) { const n = pro.slow(); toast(n > 2 ? 'Too slow: 5 runs to them' : `Too slow: warning ${n} of 2`, 'bad'); follow(); hud(); pro.clock = 99; pro.draw(); } } return mode === 'brun'; };
  if (PRO() && OWN) { pro.clock = 99; pro.draw(); } $('hint').classList.remove('show'); store.set('seenB', 1);
  if (vs) { del2.at = Infinity; yield () => heard('set'); far = clamp(vs.line.lag - .15, 0, .3); tell('pk', { f: spots, rw }); const t = performance.now() + 1000 * (vs.line.lag + .15 + far); yield () => performance.now() >= t; }      // the batter's phone runs a little ahead, so the shot is known here in time.
  // friends far from the server get a longer lead, and an earlier ring for the bowler to match
  const T0 = -17.3; bowler.sp = 1; { let z = bowler.pos.z, v = 1, t = 0; while (z < T0) { v = Math.min(5, v + 7 / 120); z += v / 120; t += 1 / 120; } del2.at = now + t + M.RELEASE - (vs ? .48 + 2 * far : .10); }
  timing = { btn: true, t: del2.at };
  while (bowler.pos.z < T0) { bowler.sp = Math.min(5.0, bowler.sp + 7 * dtG); bowler.pos.z += bowler.sp * dtG; toLine(); bowler.play(run(bowler.sp), .15); if (bowler.pos.z > -19.2 && striker().clip === M.batStance) striker().play(M.batLift, .1); yield 0; }
  bowler.pos.z = T0; bowler.play(M.bowl, .09); yield () => bowler.t >= M.RELEASE; timing = null; if (vs && !vs.o) letFly();
  const { e, q, o } = vs ? vs.o : aimed();
  bubble(bowler, q === 3 ? 'PERFECT!' : !del2.tap ? 'TOO LATE' : (e < 0 ? 'EARLY' : 'LATE'), q === 3 ? 'y' : '', .8); if (q === 3) buzz(25);
  bowlBall(o);
}
// what the bowler's aim and timing make of the ball
function aimed() {
  const px = spotX(), pz = spotZ(), e = del2.tap ? del2.tap - del2.at : .4, a = Math.abs(e), q = a < .055 ? 3 : a < .12 ? 2 : a < .22 ? 1 : 0, k = KINDS[del2.kind], sc = [.50, .24, .10, .03][q] * (PRO() ? pro.ball().miss : 1), g = () => rnd(-1, 1) + rnd(-1, 1) * .5;
  if (PRO()) return { e, q, o: shape(del2.kind, q, px + g() * sc, clamp(pz + g() * sc * 3.2 + (q === 0 ? 1.2 : 0), -10.5, -1.35)) };
  return { e, q, o: { kind: del2.kind, q, sp: k.sp * [.86, .93, .98, 1.03][q], turn: k.turn * [.25, .6, .85, 1][q] * rnd(.9, 1.1), side: del2.kind === 'fast' ? rnd(-.9, .9) * [0, .4, .8, 1][q] : 0, bx: px + g() * sc, bz: clamp(pz + g() * sc * 3.2 + (q === 0 ? 1.2 : 0), -10.5, -1.45) } };
}
function letFly() { vs.o = aimed(); if (vs.cond) { const q = PITCH[vs.cond.pitch], o = vs.o.o; o.turn *= q.turn; o.rest = .58 + q.rest + rnd(-.025, .025); } tell('del', { o: vs.o.o }); }
// the computer's captain sets a field every over: closes the side the player keeps hitting to, attacks when there are runs to spare
const sent = [], needNow = () => PRO() ? pro.need() : (m.target - m.runs) / Math.max(1, m.total - m.balls);
function aiField() {
  if (HALL) { spots = FIELDS[0].p; return false; } if (m.balls % 6) return false; if (OWN === 'test' && PRO()) { const was = spots, n = sent.length, leg = sent.filter(a => a < -.35).length / Math.max(1, n), id = pro.age < .3 || pro.striker.set < .3 ? 'even' : needNow() > .9 && isFinite(m.target) ? 'deep' : n > 4 && leg > .65 ? 'leg' : n > 4 && leg < .15 ? 'off' : 'spin'; spots = FIELDS.find(f => f.id === id).p; return m.balls > 0 && spots !== was; } const n = sent.length, side = s => sent.filter(a => Math.sign(a) === s && Math.abs(a) > .35).length / Math.max(1, n), need = needNow(), was = spots;
  const id = !m.balls ? 'even' : n > 2 && side(-1) > .6 ? 'leg' : n > 2 && side(1) > .6 ? 'off' : need < 1 ? 'attack' : need > 2.2 || m.total - m.balls <= 6 ? 'deep' : pick('captain', ['even', 'spin', 'attack']);
  spots = FIELDS.find(f => f.id === id).p; return m.balls > 0 && spots !== was;
}
// how hard this ball is to play decides how well the batter times it
function readBall(o) {
  const L = clamp((m.level - 1) / 9, 0, 1), z = o.bz, off = Math.abs(del.xc), last = seen[seen.length - 1], same = last && last.kind === o.kind && Math.hypot((last.bx - o.bx) * 2, (last.bz - z) * .5) < .7;
  let h = z > -2.35 ? (o.sp > 16 ? .95 : .30) : z > -3.6 ? .22 : z > -6.4 ? .62 : z > -7.6 ? .38 : .12;      // yorker, half volley, good length, back of a length, long hop
  h += Math.abs(o.turn) * .42 + (o.kind === 'fast' ? .10 : 0) + (o.q - 2) * .10; const seam = KINDS[o.kind].swing !== undefined; if (seam) h += .08 + Math.abs(o.side) * .10; if (o.kind === 'bounce') h += .42; if (last && (o.kind === 'goog' && last.kind === 'leg' || o.kind === 'slide' && last.kind === 'off')) h += .34;
  if (last && (last.kind === 'fast' || KINDS[last.kind].swing !== undefined) && o.kind === 'slow') h += .42; else if (o.kind === 'slow') h -= .10; if (same) h -= .28; if (off > .45) h -= .12; h += .14 * eyes.see(rw);
  seen.push(o); if (seen.length > 4) seen.shift(); const sig = Math.max(.022, .030 + .092 * h) * lerp(1.12, .78, L) * (PRO() ? 1.22 : 1) * (OWN === 'test' && PRO() ? needNow() < 1 ? .60 : .74 : 1) / feel(), need = needNow(), press = clamp((need - 1.2) * .22, -.12, .35);
  let kind, p; const u = rnd(); if (z > -3.6 && z < -2.35 || z < -7.6) kind = u < .45 + press + L * .15 ? 'smash' : 'drive'; else if (h > .75) kind = u < .50 - press ? 'tap' : u < .82 ? 'drive' : 'smash'; else kind = u < .24 - press ? 'tap' : u < .74 - press ? 'drive' : 'smash';
  const four = HALL && PRO() && rnd() < .30 + press * .5; if (four) kind = rnd() < .6 ? 'smash' : 'drive';        // indoors: straight into the net behind the bowler
  if (OWN === 'test' && PRO() && kind === 'smash' && need < 1 && rnd() < .75) kind = rnd() < .6 ? 'drive' : 'tap';
  if (FULL && !HALL && kind === 'smash' && rnd() < .62) kind = rnd() < .7 ? 'drive' : 'tap';        // with ten fielders waiting, a good batter keeps it on the ground
  p = kind === 'smash' ? intl ? rnd(.35, .85) : rnd(.30, .72) + (rnd() < .16 ? .25 : 0) : rnd(.35, 1); aim.a = z < -7.6 ? rnd(-1.9, -.7) : del.xc > .25 ? rnd(.2, 1.6) : del.xc < -.15 ? rnd(-1.7, -.2) : rnd(-1.3, 1.3); aim.p = clamp(p, .1, 1); if (OWN === 'test' && PRO() && kind === 'drive' && need < 1) aim.p = rnd(.10, .75); if (four) { aim.a = rnd(-.24, .24); aim.p = rnd(.7, 1); }
  if (PRO() && kind === 'smash' && B.wind.x * aim.a < 0 && rnd() < .45) aim.a *= -1;        // a big hit goes with the wind
  if (TOUCH) { kind = TOUCH.think(kind, aim.a, o, four); if (kind === 'sweep' || kind === 'turn') aim.a = TOUCH.aim(kind, aim.a); }
  ai.on = off < .95 && !(off > .62 && rnd() < .7); if (OWN === 'test' && PRO() && del.xc > .34 && need < 1 && rnd() < .35) { ai.on = true; kind = 'leave'; } ai.kind = kind; ai.wide = off > .70; ai.t = del.tc - M.CONTACT * .8 + (rnd(-1, 1) + rnd(-1, 1) + rnd(-1, 1)) * sig; ai.next = 0; ai.nerve = HALL ? rnd(-.05, .35) - (pro.I?.dots >= 2 ? .5 : 0) : rnd(.05, .6) - press * .5;
}
function aiRun() {            // the batters judge a run the way a player would, and sometimes get it wrong
  if (mode !== 'play' || ball0.dead || !B.hit || now - ball0.hitT < .3) return; const d = ballEta() - youEta();
  if (!run2.going) { if (!ball0.wait && now > run2.lock && d > ai.nerve && run2.n < 3 && ball0.chase && (ball0.chase.b > bounceOut() || ball0.chase.never || ball0.state !== 'chase')) { callRun(); ai.next = now + .2; } return; }
  if (now > ai.next) { if (left2() < 3.4 && d < .1 && !run2.dive) callBack(); else callRun(); ai.next = now + rnd(.24, .36); }
}
function flyIn() {          // ball coming down the pitch follows an exact curve until bat or stumps
  const t = now - del.t0, d = del;
  const q = d.fly.at(t); B.p.set(q[0], q[1], q[2]);
  if (now < d.t1) W.spot.material.uniforms.t.value = clamp(t / (d.t1 - d.t0), 0, 1); else if (!d.bn) { d.bn = true; play('bounce'); dust(V(d.bx, .02, d.bz), .8); }
  if (vs && bowling) { const r = vs.sw; if (r && !shot.on && now >= d.tc - Math.max(0, r.left)) { aim.a = r.a; aim.p = r.p; swing(r.kind, r); } }
  else if (bowling && ai.on && !shot.on && now >= ai.t) swing(ai.kind);
  if (!d.done && now >= d.tc) { d.done = true; timing = null; if (vs) { const f = d.sp > 17; toast(`${KINDS[d.kind]?.name || 'BALL'}, ${Math.round(d.sp * 3.6)} km/h`); if (f) { play('whoosh', .8); if (!calm) shake = Math.max(shake, .22); } } if (vs && !bowling && !shot.on) tell('no'); if (shot.on && shot.q) return contact(); }
  if (d.done && !d.past && B.p.z >= RZ + standZ() && B.p.z < -.02 && Math.abs(B.p.x - RX - standX() - (PRO() && !spot0.x && played() && shot.kind !== 'trick' ? .36 : 0)) < .20 && B.p.y < (PRO() ? 1.05 : 1.35)) return pads();
  if (d.done && !d.past && B.p.z >= -.02) { d.past = true; if (Math.abs(B.p.x) < .175 && B.p.y < .80) { W.stumps[0].hit(q[3] * 3, 9); play('stumps'); burst(V(0, .5, 0), 150, ['#fff', '#ff8f3a', '#d93a26']); shake = calm ? 0 : .5; slow = .25; slowT = .3; B.v.set(rnd(-1, 1), 1.5, 3); mode = 'past'; ball0.res = { out: 'BOWLED', runs: 0, who: bowler }; B.live = true; } else { const wd = vs ? Math.abs(d.xw) > .70 : bowling && ai.wide || PRO() && !shot.on && (d.xw > .78 || d.xw < -.62); bubble(V(.7, 1.7, -1), wd ? 'WIDE!' : shot.on ? 'MISSED!' : 'LEFT IT', wd ? 'r' : '', .9); mode = 'past'; B.v.set(q[3], q[4], q[5]); ball0.res = wd ? { wide: true, runs: 1 } : { runs: 0 }; } }
}

// the keeper takes what goes past the bat, and is out of the picture when the camera stands there
function gather() { const k = field[0], q = B.p; if (B.held || ball0.res?.out || q.z < .4 || q.z > k.pos.z + .3) return; k.pos.x += clamp(q.x - k.pos.x, -.03, .03); k.look = q; const left = (k.pos.z - .35 - q.z) / Math.max(4, B.v.z); if (left < .3) { k.mod = reach(k, clamp(1 - left / .3, 0, 1)); if (left <= .01) { B.live = false; B.held = k; k.mod = null; k.play(M.catching, .1); play('catch', .5); } } }

// ---------- camera
const C = { p: V(3, 2.4, 5), l: V(0, 1.1, -6), f: 50, tp: V(), tl: V(), tf: 50, k: 6 }; let shotCam = null, hero = null, folP = V();
const VIEW = () => { const s = Math.max(0, standX()) * 1.2; if (LUNA) return wide() ? [[.42 + s, 2.1, 4.1], [.12, 1.35, -7]] : [[.10 + s, 2.35, 4.6], [-.12, .55, -7]]; return wide() ? [[.42 + s, 2.35, 3.55], [.12, .8, -7]] : [[.10 + s, 2.55, 4.0], [-.12, -.35, -7]]; };      // round the batter who covers the wicket, so the ball stays in sight
const wide = () => vw / vh > .9;
function camera(dt) {
  C.k = 5; const st = striker();
  upright(null); if (shotCam) shotCam(dt);
  else if (bowling && ['ready', 'bset', 'brun', 'bowl', 'past'].includes(mode)) { const z = Math.min(bowler.pos.z, -17.3), w = wide(); C.tp.set(rw ? w ? -.10 : -.38 : w ? -.55 : -.16, w ? 2.7 : 3.1, z - (w ? 3.8 : 5.2)); C.tl.set(rw ? w ? .1 : .06 : w ? -.1 : .02, w ? .6 : -.5, -5.2); C.tf = w ? 36 : 50; C.k = 6; }
  else if (mode === 'menu') { const a = clock * .10; C.tp.set(.5 + Math.sin(a) * .6, 1.45, -1.0); C.tl.set(wide() ? 1.5 : .42, wide() ? 1.15 : vh / vw > 2 ? (document.body.classList.contains('played') ? 1.0 : .74) : .60, -5.6); C.tf = wide() ? 34 : 46; }
  else if (mode === 'play' || mode === 'after') { const q = B.p; const b = clamp(rad(q) / R_LINE, 0, 1); C.tp.set(.35 + q.x * .30, 2.7 + b * 1.6 + clamp(q.y - 3, 0, 8) * .10, 3.7 + (q.z > -2 ? 3.4 + Math.max(0, q.z) * .5 : 0) - b * 5.5 * clamp(-q.z / 20, 0, 1)); C.tl.set(q.x, clamp(q.y * .8 + .3, .4, 9), q.z); const d = C.tp.distanceTo(q); const wd = cam.aspect > .9; C.tf = clamp((wd ? 46 : 62) - d * .7, wd ? 26 : 32, 62); C.k = 5.5; }
  else { C.tp.set(...VIEW()[0]); C.tl.set(...VIEW()[1]); C.tf = LUNA ? wide() ? 46 : 62 : wide() ? 42 : 58; C.k = 7; }
  const e = 1 - Math.exp(-dt * C.k), e2 = 1 - Math.exp(-dt * C.k * 1.5); C.p.lerp(C.tp, e); C.l.lerp(C.tl, e2); C.f += (C.tf - C.f) * e;
  shake = Math.max(0, shake - dt * 1.6); kick = Math.max(0, kick - dt * 5);
  cam.position.copy(C.p); if (shake) cam.position.add(_h.set(Math.sin(clock * 71) * shake * .06, Math.sin(clock * 83 + 1) * shake * .06, 0)); cam.fov = C.f - kick * 4; cam.lookAt(C.l); cam.updateProjectionMatrix(); if (FULL && !older) field[0].group.visible = field[0].pos.distanceTo(cam.position) > 2.6 || !!hero;
}
const cutTo = (p, l, f) => { C.p.copy(p); C.l.copy(l); C.f = f; C.tp.copy(p); C.tl.copy(l); C.tf = f; };
function closeup(p, side = 1, dist = 2.7) { hero = p; const f = () => { const y = p.yaw + .32 * side; const h = 1.22; C.tp.set(p.pos.x + Math.sin(y) * dist, h + .12, p.pos.z + Math.cos(y) * dist); C.tl.set(p.pos.x, h, p.pos.z); C.tf = wide() ? 38 : 44; C.k = 2; }; f(); cutTo(C.tp.clone().multiplyScalar(1).add(V(0, -.15, 0)), C.tl, C.tf + 5); shotCam = f; }

// ---------- the match, told as a script. "yield 0.5" waits half a second, "yield () => x" waits until x.
let skip = false;
const wait = (t, can) => { const e = clock + t; skip = false; return () => clock >= e || (can && skip); };
function setup() {
  if (!bowling) { aim.a = 0; aim.p = .5; sid = null; setKnob(); } walk = false; B.plain = older; if (pro) { B.wind = PRO() ? windVec(pro.P.c.wind) : vs?.cond ? windVec(vs.cond.wind) : null; if (PRO()) seeBats(); }       // every ball starts with the arrow in the middle
  paan?.show(false); road?.show(false); W.folk.clear?.(false);
  mode = 'ready'; ball0.dead = true; ball0.wait = false; ball0.chase = null; ball0.state = ''; ball0.res = null; hero = null; shotCam = null; del = null; timing = null; Object.assign(run2, { n: 0, p: 0, going: false, back: false, side: 0, dive: 0, lock: 0, arr: -9, v: 0 }); Object.assign(split, { k: 0, on: false, hold: 0, cut: null }); panes(); $('race').classList.remove('show'); mate = null;
  W.stumps.forEach(s => s.reset()); W.flowers.forEach(f => f.visible = false); W.trail.visible = true; W.folk.side(bowling); const p = striker(), o = other();
  for (const q of all) { q.mod = null; q.rate = 1; q.busy = false; q.sp = 0; q.y = 0; q.expr.value = 0; q.look = null; q.warm = false; }
  W.flags.visible = !intl; standShow(); p.pos.set(RX + standX(), 0, RZ + standZ()); p.yaw = Math.PI / 2; p.play(M.batStance, 0); p.look = bowler.pos.clone().setY(1.5);
  o.pos.set(1.95, 0, ZB - .2); o.yaw = -.35; o.play(M.lean, 0); o.look = p.pos.clone().setY(1.2);
  bowler.pos.set(runX(rw), 0, -23.6); bowler.yaw = 0; bowler.play(M.idle, 0); field.forEach((f, i) => { const h = home(i); f.pos.set(h[0] + luck(-1, 1), 0, h[1] + luck(-1, 1)); f.yaw = f.face(0, 0); f.play(M.ready, 0, rnd(1.8)); f.look = V(0, 1, 0); });
  B.held = bowler; B.live = false; B.hit = false; shot.on = false; hud(); buttons(); if (bowling) { camera(9); cutTo(C.tp.clone(), C.tl.clone(), C.tf); }
}
// Rarely, the uncle's dog gets loose: across the pitch, a stop to admire itself, and off again with a fielder behind
let dogNow = false;
function* dogScene() {
  const H = W.folk.hound, Z = -5.6, side = luck() < .5 ? 1 : -1, f = field[side > 0 ? 1 : 0], st = striker(); mode = 'dog'; buttons(); W.folk.side(false); W.folk.loose(true);
  H.pos.set(-side * 13, 0, Z); H.r.y = side * Math.PI / 2; H.k = 1; H.wag = 0; H.ly = H.lp = H.lz = 0; let v = 9, t = 0, stop = 0, turn = 0, at = side * .15, barked = false;
  f.pos.set(-side * 18, 0, Z - .5); f.yaw = side * Math.PI / 2; f.mod = null; f.look = H.pos; f.expr.value = 2; st.pos.set(side * 2.0, 0, Z - 1.9); st.yaw = -side * .75; st.play(M.lean, 0); st.expr.value = 2; st.look = bowler.look = H.pos; for (const p of field) p.look = H.pos;
  shotCam = () => { const near = stop > 0 && v < 1; C.tp.set(H.pos.x * .45, near ? .95 : 1.35, Z + (near ? 3.1 : wide() ? 5.4 : 6.6)); C.tl.set(H.pos.x + (near ? 0 : side * .5), near ? .55 : .75, Z); C.tf = wide() ? 38 : 50; C.k = near ? 3 : 6; }; shotCam(); cutTo(C.tp.clone(), C.tl.clone(), C.tf); wipe(false); play('dog', 1, .15);
  while (H.pos.x * side < 14 && t < 12) {
    const dt = dtG; t += dt; const gap = (at - H.pos.x) * side;
    if (!stop && gap < 2.2) { v = Math.max(gap > .05 ? 1.2 : 0, 9 * gap / 2.2); if (gap <= .06) { v = 0; stop = .001; bubble(st, 'OI!', 'r', 1.1); } }
    else if (stop && stop < 1.75) { v = 0; stop += dt; if (!barked && stop > .5) { barked = true; play('dog'); toast('Dog on the pitch!'); } if (stop >= 1.75) play('cheer', .3); }
    else if (stop) v = Math.min(10, v + 26 * dt);
    turn += ((v === 0 ? 1 : 0) - turn) * (1 - Math.exp(-dt * 9)); H.wag = turn; H.ly = -side * 1.15 * turn; H.lz = Math.sin(t * 3) * .28 * turn; H.k += (clamp(v / 7, 0, 1) - H.k) * (1 - Math.exp(-dt * 14));
    H.pos.x += side * v * dt; H.ph += dt * (v ? 1.1 + v * .17 : 0); H.pose(t); if (v > 6 && Math.floor(H.ph) !== Math.floor(H.ph - dt * (1.1 + v * .17))) { dust(V(H.pos.x - side * .3, .03, Z), .8); play('step', 1.5); }
    const fg = (H.pos.x - f.pos.x) * side, fv = fg > 2 ? 6.6 : 0; f.pos.x += side * fv * dt; f.play(fv ? run(fv) : M.ready, .18); yield 0;
  }
  wipe(true); yield wait(.30); W.folk.loose(false); shotCam = null; for (const p of all) p.look = null;
}
// In the flats the bread seller drives straight over the pitch, once every two overs. The players step aside and watch him go
let paanNow = false; const paanDue = () => (paan || road) && (paanNow || m.balls % 12 === 6);
function* paanScene() {
  const T = paan, st = striker(), o = other(), f = field[1]; paanNow = false; mode = 'dog'; buttons(); W.folk.side(false); W.folk.clear?.(true); T.start(); T.s = 12; let t = 0;
  st.pos.set(6.4, 0, -10.5); st.play(M.lean, 0); o.pos.set(-3.3, 0, -10.4); o.play(M.idle, 0); bowler.pos.set(-1.3, 0, -14.2); f.pos.set(-8.5, 0, -9.4); f.mod = null;
  for (const p of all) { p.look = T.pos; if (p === f || p === st || p === o || p === bowler) continue; if (Math.abs(p.pos.x) < 7 && p.pos.z > -42) p.pos.x = p.pos.x < -1 ? -8 : 8; }
  shotCam = () => { const k = clamp((T.s - 14) / 20, 0, 1), out = clamp((T.s - T.half - 1) / 8, 0, 1); C.tp.set(lerp(lerp(.6, wide() ? 3.6 : 3.9, k), 2.2, out), lerp(1.5, 1.75, k), lerp(-1.6, wide() ? -3.2 : -1.6, k)); C.tl.set(T.pos.x, 1.25, T.pos.z); C.tf = lerp(wide() ? 34 : 44, wide() ? 46 : 56, k); C.k = 4; }; T.step(0, 0); shotCam(); cutTo(C.tp.clone(), C.tl.clone(), C.tf); wipe(false); near('elise', .30, -.15); if (!WORLD) near('tuktuk', .20, -.5, .5); skip = false;
  const end = Math.min(T.half + 22, T.len - 4); T.v = (end - T.s) / 7.6;
  while (T.s < end && !(skip && t > 1)) { const dt = dtG; t += dt; T.step(dt, t); for (const p of [st, o, bowler, f]) p.yaw = p.face(T.pos.x, T.pos.z); yield 0; }
  wipe(true); yield wait(.30); T.show(false); W.folk.clear?.(false); shotCam = null; for (const p of all) p.look = null;
}
// On the main road the traffic comes through instead: "Bus!", everyone waits on the pavement, and the match goes on
function* roadScene() {
  const T = road, st = striker(), o = other(), f = field[1]; paanNow = false; mode = 'dog'; buttons(); W.folk.side(false); W.folk.clear?.(true); T.start(Math.max(0, m.balls / 12 - .5) | 0); let t = 0, heard = false;
  st.pos.set(-8.3, 0, -6.6); st.play(M.lean, 0); o.pos.set(-8.7, 0, -8.6); o.play(M.idle, 0); bowler.pos.set(-8.4, 0, -14.6); f.pos.set(8.6, 0, -13.5); f.mod = null;
  for (const p of all) { p.look = T.pos; if (p === f || p === st || p === o || p === bowler) continue; if (Math.abs(p.pos.x) < 8.2 && p.pos.z > -46) p.pos.x = p.pos.x < 0 ? -8.8 : 8.8; }
  shotCam = () => { const k = clamp(t / 7, 0, 1); if (wide()) { C.tp.set(lerp(7.7, 7.2, k), lerp(1.7, 1.95, k), lerp(4.6, 5.4, k)); C.tl.set(lerp(.8, -1.8, k), 1.15, -12); C.tf = 46; } else { C.tp.set(lerp(6.3, 6.0, k), lerp(1.9, 2.2, k), lerp(6.4, 7.2, k)); C.tl.set(lerp(1.6, -.6, k), 1.2, -12); C.tf = 58; } C.k = 3; }; shotCam(); cutTo(C.tp.clone(), C.tl.clone(), C.tf); wipe(false); toast(T.say); skip = false;
  while (T.step(dtG) && !(skip && t > 1)) { t += dtG; if (!heard && t >= T.cue) { heard = true; near(T.hear, .5, -.3, .8); } for (const p of [st, o, bowler, f]) p.yaw = p.face(T.pos.x, clamp(T.pos.z, -40, 12)); yield 0; }
  wipe(true); yield wait(.30); T.show(false); W.folk.clear?.(false); shotCam = null; for (const p of all) p.look = null;
}
function* overs() {
  let dogs = 0, bread = -1, news = false; if (!vs?.team) boardAt = -12;
  while (PRO() ? !pro.done() : m.balls < m.total && m.wk < m.wkts && (m.runs < m.target || vs?.team)) {
    if (vs) yield* nextBall(); else if (bowling) aiStand(); else if (aiField()) news = true; if (PRO() && pro.rest()) newOver(); sides(); setup(); if (paanDue() && bread !== m.balls) { bread = m.balls; yield* (road ? roadScene() : paanScene()); setup(); } else if (m.balls && !dogs && (vs ? luck() < .035 : !PLACE?.tidy && (dogNow || !store.get('dog') || rnd() < .035)) && !LUNA) { dogs = 1; dogNow = false; store.set('dog', 1); yield* dogScene(); setup(); } if (!bowling) cutTo(V(VIEW()[0][0] + .18, VIEW()[0][1] + .25, VIEW()[0][2] + .85), V(...VIEW()[1]), wide() ? 42 : 58); wipe(false);
    const need = m.target - m.runs, left = m.total - m.balls; if (m.balls === 0) comment('start', .3); else if (OWN && left > 12) { if (rnd() < .06) comment('bowler', .2); } else if (left === 1) comment('last', .2); else if (need > 0 && need <= 8 && rnd() < .5) comment('close', .2); else if (need / left > 1.7 && m.balls * 2 > m.total && rnd() < .35) comment('faster', .2); else if (rnd() < .15) comment('bowler', .2); if (vs) yield wait(.25); else if (m.balls === 0) { yield wait(.4); if (ev) { toast(ev.intro, 'good'); yield wait(1.5); } toast(PRO() ? isFinite(m.target) ? bowling ? `They need ${m.target} to win` : `You need ${m.target} to win` : pro.P.inn.length > 1 ? bowling ? 'You bowl' : 'You bat' : bowling ? 'You bowl first' : 'You bat first' : bowling ? `Stop them reaching ${m.target}` : m.own ? `Score ${m.target} in ${overS(m.own.o)}` : `Score ${m.target} from ${m.total} balls`); yield wait(1.1); }
    else { yield wait(.35); if (news) { toast(`New field: ${presetOf(spots).name.toLowerCase()}`); yield wait(.6); } else if (PRO() && m.balls % 6 === 0 && isFinite(m.target) && !OWN) { toast(`${bowling ? 'They need' : 'Need'} ${need} from ${left} balls`); yield wait(.7); } if (swapped) { toast(`Bowler comes ${rw ? 'round' : 'over'} the wicket`); yield wait(.8); } } news = false;
    if (!bowling && m.balls === 0 && (m.level === 1 || vs) && !store.get(TOUCH ? 'seenT' : 'seen')) { $('hint').innerHTML = TOUCH ? TOUCH.hint.map(t => `<p>${t}</p>`).join('') : HINT; $('hint').classList.add('show'); yield wait(3.2, true); $('hint').classList.remove('show'); store.set(TOUCH ? 'seenT' : 'seen', 1); }
    else if (!bowling && !store.get('seenS')) { $('hint').innerHTML = '<p>New! The arrows move your batter: cover the wicket, step back or come forward.</p><p>Cover the wicket and miss, and you can be out LBW.</p>'; $('hint').classList.add('show'); yield wait(3.6, true); $('hint').classList.remove('show'); store.set('seenS', 1); }
    // run up and bowl
    lorry(); if (bowling && !vs?.watch) yield* bowlRun(); else {
    if (vs) { tell('set'); yield () => heard('pk'); setField(heard('pk').f); rw = heard('pk').rw === 1 ? 1 : 0; if (vs.watch) yield wait(.35); }      // whoever watches runs a little behind, so that every answer is there in time
    bowler.sp = 1; mode = 'runup'; buttons(); if (FULL && !bowling && !vs && !store.get('seenG')) { store.set('seenG', 1); toast('Find the gaps and run!', 'good'); } else if (PRO() && !HALL && !bowling && !store.get('seenW')) { store.set('seenW', 1); toast('Hit with the wind to go further', 'good'); } const T0 = -17.3;
    while (bowler.pos.z < T0) { bowler.sp = Math.min(5.0, bowler.sp + 7 * dtG); bowler.pos.z += bowler.sp * dtG; toLine(); bowler.play(run(bowler.sp), .15); if (bowler.pos.z > -19.2 && striker().clip === M.batStance) striker().play(M.batLift, .1); yield 0; }
    bowler.pos.z = T0; bowler.play(M.bowl, .09); yield () => bowler.t >= M.RELEASE; if (vs) { bowler.rate = 0; yield () => heard('del'); bowler.rate = 1; } bowlBall(vs && take('del').o); }
    striker().look = B.p;
    let fin = false, late = 0; while (!ball0.res && !(ball0.wait && !run2.going) && late < 1.2) { if (vs && bowling && heard('res')) late += dtG;
      if (bowler.clip === M.bowl && bowler.t > 1.05) { bowler.pos.z += M.BOWL_TRAVEL * Math.cos(bowler.yaw); bowler.play(M.ready, 0); fin = true; }
      yield 0;
    }
    if (bowler.clip === M.bowl) { bowler.pos.z += M.BOWL_TRAVEL * clamp(bowler.t, 0, 1); bowler.play(M.ready, .05); }
    let r = ball0.res || { runs: run2.n }; if (vs) r = yield* agree(r); if (del?.nb && PRO()) { r = { ...r, nb: true, lbw: undefined, out: r.out === 'RUN OUT' ? r.out : undefined }; } if (r.lbw) r = yield* decide(r); if (HALL && !r.wide) r = pro.settle({ ...r, net: r.net || B.hit && B.net || 0 }); ball0.dead = true; if (PRO()) { film.end(r); pro.record({ ...r, hit: B.hit, beaten: !B.hit && played(), care: shot.on && (shot.kind === 'def' || shot.kind === 'leave') }, B.hit && !bowling ? shotA : undefined); } if (!bowling) scored(r.nb ? { ...r, runs: r.runs + 1 } : r.runs < 0 ? { ...r, runs: 0 } : r); if (!r.wide) { if (!r.nb) m.balls++; if (r.out) buzz([60, 50, 60]); else if (r.runs === 6) tally.six++; else if (r.runs === 4) tally.four++; if (!r.runs) tally.dot++; } keep(r); describe(r); timing = null; if (mode === 'play') mode = 'after'; buttons();
    if (r.wide) { m.runs++; hud(); toast('Wide: 1 run, bowl it again'); yield wait(1.1); }
    else if (r.nb && !r.out && !r.runs) { m.runs++; hud(); toast('No ball: 1 run, bowl it again'); yield wait(1.1); }
    else if (r.out) { m.wk++; m.runs += r.runs; hud(); yield* outScene(r); if (r.out !== 'RUN OUT' && 0) m.on ^= 1; if (m.wk < m.wkts && !PRO()) { m.on ^= 1; } }
    else if (r.runs === 6) { m.runs += 6; yield* sixScene(); }
    else if (HALL ? r.net === 4 : r.runs === 4) { m.runs += 4; yield* (HALL ? netScene() : fourScene(r.at)); }
    else { if (!r.runs === !forBat()) W.folk.clap?.(); m.runs += r.runs; hud(); if (r.runs) { toast(r.bonus ? `${r.ran} + ${r.bonus} bonus = ${r.runs} runs` : (r.nb ? 'No ball and ' : '') + (r.runs === 1 ? '1 run' : r.runs + ' runs'), forBat() ? 'good' : ''); if (forBat()) play('cheer', .35); if (r.runs & 1) m.on ^= 1; } else if (!forBat()) toast('Dot ball!', 'good'); else if (B.hit) toast('No run'); yield wait(1.0); }
    if (vs && !vs.team) sameScore(); keep(); if (PRO()) follow(); hud(); wipe(true); yield wait(.30); if (vs?.team) return; if (OWN && PRO() && (ownAct || pro.due?.() || bowling && pro.wise?.())) return;
  }
}
// ---------- serious cricket: a full match at a famous ground
const toBat = () => { const I = pro.I; I.at.forEach((w, k) => { bat[k] = bodies[I.men[w].g]; }); m.on = I.on; seeBats(); };
// the score that counts is in pro.I; this brings the picture in line with it, between two balls
function follow() { const I = pro.I; Object.assign(m, { runs: I.runs, wk: HALL ? 0 : I.wk, balls: I.balls, total: pro.total }); if (HALL || I.wk < m.wkts) toBat(); }
let ownAct = null;                                 // something to do between two balls: declare, skip ahead, shake hands
function between(f) { ownAct = f; if (['ready', 'runup', 'bset'].includes(mode)) { paused = false; script = match(); waiting = null; wipe(true); } }
function newOver() { pro.over(); takeBall(pro.bowler().p); }
function* match() {
  if (!PRO()) {
    if (OWN && pro.saved()) { let a = null; pro.again ? pro.again(v => a = v) : a = 'new'; yield () => a !== null; if (a === 'old') { startPro(pro.saved()); return; } if (a !== 'new') { menu(); way.match(); return; } }
    let go = null; pro.toss((...a) => go = a); yield () => go; if (go[1] === 'x') { menu(); way.match(); return; } film.list.length = 0; pro.open(...go); dispatchEvent(new Event('matchstart')); document.body.classList.add('playing'); wipe(true); yield wait(.3); hero = null; shotCam = null;
  }
  while (true) {
    const I = pro.I; bowling = pro.bowling; intl = true; m.wkts = 10; m.own = null; m.level = pro.level(); m.total = pro.total; m.target = pro.target; follow(); if (I.now >= 0) takeBall(pro.bowler().p);
    spots = bowling ? myField() : FIELDS[0].p; version(false); sent.length = seen.length = 0; aim.a = 0; aim.p = .5; tgt.x = tgt.y = 0; setKnob(); setStand(0, 0); kits(); pitchLook(pro.P.c.pitch); setup();
    if (ownAct) { const f = ownAct; ownAct = null; f(); if (pro.P.time || pro.done()) { follow(); hud(); } else if (pro.I !== I || pro.I.balls !== m.balls) continue; }
    if (bowling && !pro.done() && pro.wise?.()) { pro.declare(); wipe(false); toast(`They declare at ${I.runs} for ${I.wk}`, 'good'); yield wait(2.2, true); wipe(true); yield wait(.3); }
    if (pro.pause && !pro.done()) { const b = pro.pause(); if (b && !pro.P.time) { if (yield* interval(b)) return; continue; } }
    if (!m.balls) cutTo(V(VIEW()[0][0] + 1.2, 3.4, 7), V(...VIEW()[1]), 50); wipe(false); yield* overs();
    if (!pro.done()) continue; if (pro.ended()) break;
    const t = I.wk >= 10 && !HALL ? 'All out' : I.dec ? 'Innings declared' : 'End of the innings'; setup(); wipe(false); mode = 'after'; buttons(); W.score?.(I.runs, I.wk, '-'); toast(HALL ? `${t}: ${pro.shown(I.runs)} runs` : `${t}: ${I.runs} for ${I.wk}`, bowling ? '' : 'good'); play('cheer', .5); yield wait(2.4, true); wipe(true); yield wait(.3);
    if (pro.mayFollow) { let yes = null; if (pro.P.first === 'me') { pro.followAsk(v => yes = !!v); yield () => yes !== null; } else { yes = pro.theyEnforce(); if (yes) { wipe(false); toast('They make you follow on', 'bad'); yield wait(2, true); } } pro.follow(yes); }
    const b = pro.between?.(); if (pro.ended()) break; pro.next(); if (b) { bowling = pro.bowling; follow(); setup(); if (yield* interval(b)) return; }
  }
  const r = pro.result(); pro.shut?.(); pro.P.over = true; pro.forget(); if (r.win && !pro.P.set) store.set('plevel', Math.min(12, pro.level() + 1)); mode = 'end'; setup(); mode = 'end'; buttons();
  const h = bowling === r.win ? bowler : striker(); h.pos.set(0, 0, -6); h.yaw = 0; h.play(pick(h === bowler ? 'field' : 'bat', h === bowler ? M.FIELD_PARTY : M.BAT_PARTY), 0); h.expr.value = 1; h.look = null; closeup(h, 1, wide() ? 3.2 : 3.4); wipe(false); play(r.win || r.tie || r.draw ? 'win' : 'lose'); if (r.win || r.tie) play('cheer', 1, .2);
  showCareer(); toastOff(); yield wait(1.6, true); const side = pro.P.inn.find(q => q.side === 'me' && !q.set); brag = !side ? r.win ? `I kept them to ${pro.I.runs} in Village Cricket. Can you?` : INVITE : r.win ? `${r.title.replace('You', 'I')} in Village Cricket. Can you?` : `I made ${side.runs} for ${side.wk} in Village Cricket. Can you beat me?`; if (pro.line && !pro.P.set) brag = pro.line();
  board.sync(); dispatchEvent(new CustomEvent('matchend', { detail: { win: r.win, more: false } })); yield* after();
}
// lunch, tea and stumps: the score card on the screen, and a good moment to leave
function* interval(b) { mode = 'after'; buttons(); wipe(false); play('cheer', .4); let a = ''; pro.interval(b, v => a = v); yield () => a; if (a === 'leave') { goHome(true); return true; } wipe(true); yield wait(.3); return false; }
// indoor cricket: straight into the net behind the bowler
function* netScene() { if (forBat()) play('cheer', .9); W.folk.react(forBat()); yield wait(.5); banner('four', 'Straight into the net!'); yield wait(1.2, true); hud(); if (rnd() < .3) { party(1, rnd() < .4); unban(); yield wait(1.7, true); } else unban(); }
// the button under the score: the new ball
function ownButton(a) {
  unlock(); play('tap'); if (a === 'ball' && mode === 'bset' && pro.mayNew) { pro.newBall(); toast('New ball!', 'good'); }
}
// the full score card. Alone, the match waits while it is open. With friends it goes on, and the card closes when this player is needed
let tapSign = null; const hasCard = () => PRO() || !!vs?.team, busyNow = () => vs && !vs.watch && ['runup', 'bowl', 'brun', 'play'].includes(mode);
const mayCard = () => hasCard() && document.body.classList.contains('playing') && mode !== 'end' && mode !== 'menu' && !busyNow();
function scoreCard() {
  if (!mayCard()) return; if (vs) return full.show(() => vs?.team && full.teamSheet(vs.team, [side(0), side(1)]), { tap: () => play('tap') });
  const was = paused; paused = true; const back = () => { paused = was || $('paused').classList.contains('show'); };
  full.show(() => pro.full(), { tap: () => play('tap'), shut: back, acts: pro.acts, act: v => { if (v === 'declare') pro.sure(y => { back(); if (y) between(() => pro.declare()); }); else if (v === 'skip') pro.skips(k => { back(); if (k) between(() => pro.sim(k)); }); else if (v === 'shake') { back(); if (pro.shake()) between(() => { }); else toast('They want to play on', 'bad'); } else back(); } });
}
tapSign = full.onScore(hasCard, mayCard, () => { unlock(); play('tap'); scoreCard(); });
if (OWN) $('mk').addEventListener('click', e => { const b = e.target.closest('button'); if (b) ownButton(b.dataset.a); });
function* after() {
  while (true) {
    let to = ''; pro.summary({ films: film.list.length ? () => to = 'film' : null, again: () => to = 'again', menu: () => to = 'menu', share: () => shareSheet(brag), card: () => full.show(() => pro.full(), { tap: () => play('tap') }) }); yield () => to;
    if (to === 'film') { yield* film.show(); continue; } if (to === 'menu') return goHome(true); mode = 'ready'; waiting = null; return start();
  }
}
let pitchLook = () => { }; if (pro && !PLACE.hall) pitchLook = paintPitch(THREE, S); if (PLACE?.hall) document.body.classList.add('hall');

// ---------- leg before: the fielders ask, the umpire decides and is not always right, and each side can ask for a review
function appeal(d, v) {
  d.past = true; mode = 'past'; timing = null; play('edge', 1); burst(B.p.clone(), 60); const at = B.p.clone(), t = now - d.t0; B.v.set(rnd(-.8, .8), 1.1, -1.8); B.bounces = 0; B.rest = .4; B.side = 0; B.live = true;
  if (!v.close && !v.out) { bubble(V(.7, 1.7, -1), at.y > .8 ? 'OFF THE BODY' : 'OFF THE PADS', '', .9); ball0.res = { runs: 0 }; return; }
  play('howzat'); bubble(bowler, 'HOWZAT?', 'r', 1.2); for (const f of [bowler, field[0]]) f.play(M.howzat, .15);
  const sure = v.stumps === "Umpire's call" ? .5 : v.close && v.stumps !== 'Hitting' ? .16 : v.out ? .82 : .10; ball0.res = { runs: 0, lbw: { v, given: rnd() < sure, at, t, fly: d.fly, land: d.t1 - d.t0 } };
}
function* decide(r) {
  const { v, given } = r.lbw, me = bowling ? !given : given, side = me ? 'me' : 'they', left = pro.I.rev[side]; yield wait(1.0); toast(given ? 'Umpire: OUT' : 'Umpire: not out', given === bowling ? 'good' : ''); yield wait(.8);
  let ask = false; const truth = v.out || (v.stumps === "Umpire's call" && v.ok && given);
  if (left > 0) {
    if (me) {
      let a = 0; const e = $('ask'), T = 7, t0 = clock; e.innerHTML = `<h3>${given ? 'You are given out' : 'Umpire said not out'}</h3><p>${left} review${left === 1 ? '' : 's'} left</p><div class="g2"><button class="go" value="1">Review it</button><button class="go b" value="2">${given ? 'Walk off' : 'Play on'}</button></div><u><i></i></u>`;
      for (const b of e.querySelectorAll('button')) b.onclick = () => { play('tap'); a = +b.value; }; document.body.classList.add('film'); e.classList.add('show'); const bar = e.querySelector('u i'); yield () => { bar.style.width = 100 - (clock - t0) / T * 100 + '%'; return a || clock - t0 > T; }; e.classList.remove('show'); document.body.classList.remove('film'); ask = a === 1;
    } else { ask = truth !== given ? rnd() < .75 : rnd() < .12; if (ask) { toast('They ask for a review'); yield wait(1.0); } }
  }
  if (!ask) return given ? { out: 'LBW', runs: 0, who: bowler } : { runs: 0 };
  toastOff(); const q = yield* replayPath(r.lbw); if (q.same && !q.call) { pro.I.rev[side]--; } return q.out ? { out: 'LBW', runs: 0, who: bowler } : { runs: 0 };
}
function* replayPath({ v, given, at, fly, land, t: end }) {
  wipe(true); yield wait(.3); const was = mode; mode = 'review'; buttons(); toastOff(); document.body.classList.add('film'); B.live = false; B.held = null; B.p.set(9, -9, 9); const seen = all.map(p => p.group.visible); for (const p of all) p.group.visible = false; striker().group.visible = true; W.stumps.forEach(s => s.reset());
  const w = wide(), pos = w ? V(-2.7, 3.0, -17.5) : V(-2.5, 3.3, -18.5), eye = w ? V(-1.5, .1, -2.6) : V(.1, -1.0, -2.6); shotCam = () => { C.tp.copy(pos); C.tl.copy(eye); C.tf = w ? 27 : 36; C.p.copy(pos); C.l.copy(eye); C.f = C.tf; }; shotCam(); cutTo(pos, eye, w ? 27 : 36);
  const q = pro.review(v, given), box = $('lbw'), svg = box.firstChild; box.classList.add('show'); wipe(false); yield wait(.35);
  const P3 = (x, y, z) => { _h.set(x, y, z).project(cam); return [(_h.x + 1) / 2 * vw, (1 - _h.y) / 2 * vh]; }, str = a => a.map(p => p.map(n => n.toFixed(1)).join()).join(' '), pts = [], cross = fly.cross(0).t, N = 90; for (let i = 0; i <= N; i++) { const t = cross * i / N, k = fly.at(t); pts.push([t, ...P3(k[0], k[1], k[2])]); }
  const strip = str([P3(-.115, .01, -16), P3(.115, .01, -16), P3(.115, .01, 0), P3(-.115, .01, 0)]), g = fly.at(land), b = P3(g[0], .03, g[2]), hit = P3(at.x, at.y, at.z), last = pts[N], line = (a, c, wd, d = '') => a.length > 1 ? `<polyline points="${str(a.map(p => p.slice(1)))}" fill="none" stroke="${c}" stroke-width="${wd}" stroke-linecap="round" stroke-linejoin="round" ${d}/>` : '', dot = p => `<circle cx="${p[0]}" cy="${p[1]}" r="8.5" fill="#ee4630" stroke="#1b1a2b" stroke-width="3"/>`;
  const stumps = [-.115, 0, .115].map(x => { const a = P3(x, 0, 0), d = P3(x, .71, 0); return `<path d="M${a}L${d}" stroke="#1b1a2b" stroke-width="7" stroke-linecap="round"/><path d="M${a}L${d}" stroke="#ffe9b0" stroke-width="3.5" stroke-linecap="round"/>`; }).join('');
  const paint = k => { const t = cross * k, A = pts.filter(p => p[0] <= Math.min(t, end)), D = pts.filter(p => p[0] >= end - cross / N && p[0] <= t); svg.innerHTML = `<polygon points="${strip}" fill="#5fe0cf" opacity=".38"/>${stumps}${line(A, '#1b1a2b', 13)}${line(A, '#ee4630', 8)}${t > end ? line(D, '#1b1a2b', 13) + line(D, '#ffc61e', 8) : ''}${t > land && land < end ? `<ellipse cx="${b[0]}" cy="${b[1]}" rx="13" ry="6" fill="none" stroke="#fff" stroke-width="4"/>` : ''}${t >= end ? dot(hit) : ''}${k >= 1 ? dot(last.slice(1)) : ''}`; };
  const rows = [...box.querySelectorAll('em')], show = i => { rows[i].classList.add('on'); play('tap'); }; let k = 0, sp = .55; paint(0); play('whoosh', .6); while (k < end / cross) { k = Math.min(end / cross, k + dtG * sp); paint(k); if (!rows[0].classList.contains('on') && cross * k > Math.min(land, end * .98)) show(0); yield 0; }
  if (!rows[0].classList.contains('on')) show(0); yield wait(.7); show(1); yield wait(.9); while (k < 1) { k = Math.min(1, k + dtG * .35); paint(k); yield 0; } show(2); yield wait(1.0); const say = box.querySelector('.say'); say.classList.add('on'); play(q.out ? 'boom' : 'ping'); if (q.out === bowling) play('cheer', .8); yield wait(2.4, true);
  wipe(true); yield wait(.3); box.classList.remove('show'); document.body.classList.remove('film'); all.forEach((p, i) => p.group.visible = seen[i]); shotCam = null; mode = was; for (const f of reds) f.mod = null; B.held = bowler; wipe(false); return q;
}

// ---------- highlights: the best balls are kept as they were played and shown again from the bowler's end
const film = {
  list: [], now: null, t: 0,
  begin() { this.now = { f: [], b: bowling, bat: [...bat], bowler }; this.t = 1; },
  take(dt) { const n = this.now; if (!n || n.f.length > 190 || !['bowl', 'play', 'past'].includes(mode)) return; this.t += dt; if (this.t < .045) return; this.t = 0; n.f.push({ t: now, b: B.p.toArray(), hit: B.hit, p: all.map(q => q.group.visible || q === field[0] ? [q.pos.x, q.y, q.pos.z, q.yaw, q.clip, q.t, q.rate, q.mod] : null) }); },
  end(r) {
    const n = this.now; this.now = null; if (!n || r.wide || n.f.length < 12 || !(r.out || r.runs >= 4)) return; const s = pro.striker, I = pro.I; n.say = r.out ? 'OUT!' : r.runs === 6 ? 'SIX!' : 'FOUR!'; n.who = r.out ? `${s.n}, ${{ LBW: 'leg before', BOWLED: 'bowled', CAUGHT: 'caught', 'RUN OUT': 'run out' }[r.out] || 'out'}` : s.n; n.over = `Over ${(I.balls / 6 | 0) + 1}`; n.worth = r.out ? 3 : r.runs === 6 ? 2.5 : 1;
    this.list.push(n); if (this.list.length > 6) { let k = 0; this.list.forEach((q, i) => { if (q.worth < this.list[k].worth) k = i; }); this.list.splice(k, 1); }
  },
  *show() {
    const side = bowling, pair = [...bat], who = bowler.name; document.body.classList.add('film'); hero = mate = null; skip = false;
    for (const h of [...this.list]) {
      wipe(true); yield wait(.3); bowling = h.b; h.bat.forEach((p, i) => bat[i] = p); takeBall(h.bowler.name); setup(); kits(); seeBats(); mode = 'replay'; buttons(); B.held = null; B.live = true; W.folk.side(false); const f = h.f, L = V(), end = f[f.length - 1].t - f[0].t; let t = 0, i = 0, fov = 17;
      for (const p of all) p.look = null; $('tape').innerHTML = `${h.say}<small>${h.over}: ${h.who}</small>`; $('tape').classList.add('show');
      shotCam = () => { const b = B.p, hit = f[i].hit, far = Math.hypot(b.x - 1.4, b.z + 27), want = hit ? clamp(62 - far * 1.1, wide() ? 24 : 34, 60) : wide() ? 16 : 24; if (!i) L.set(0, .8, -3); else { _h.set(hit ? b.x : b.x * .4, hit ? Math.max(.7, b.y * .8) : .8, hit ? b.z : -3); L.lerp(_h, 1 - Math.exp(-dtG * (hit ? 7 : 3))); } fov += (want - fov) * (1 - Math.exp(-dtG * 4)); C.tp.set(1.4, 4.2, HALL ? -24.2 : -27); C.tl.copy(L); C.tf = fov; C.p.copy(C.tp); C.l.copy(L); C.f = fov; };
      const put = () => { const a = f[i], b = f[Math.min(f.length - 1, i + 1)], k = b.t > a.t ? clamp((t + f[0].t - a.t) / (b.t - a.t), 0, 1) : 0; B.p.set(...a.b.map((v, n) => lerp(v, b.b[n], k))); all.forEach((p, n) => { const u = a.p[n], w = b.p[n] || u; p.group.visible = !!u; if (!u) return; p.pos.set(lerp(u[0], w[0], k), 0, lerp(u[2], w[2], k)); p.y = lerp(u[1], w[1], k); let d = w[3] - u[3]; d = Math.atan2(Math.sin(d), Math.cos(d)); p.yaw = u[3] + d * k; if (u[4] && (p.clip !== u[4] || !u[4].run && !u[4].loop && u[5] < p.t - .3)) p.play(u[4], i ? .08 : 0, u[5]); if (!u[4]?.run) p.t = u[5] + (w[4] === u[4] && w[5] > u[5] ? (w[5] - u[5]) * k : 0); p.rate = 0; p.mod = u[7]; }); };
      put(); shotCam(); cutTo(C.tp.clone(), C.tl.clone(), C.tf); wipe(false); let done = 0;
      while (done < .7 && !(skip && t > .4)) { const near = f[Math.min(f.length - 1, i + 2)].hit && !f[Math.max(0, i - 4)].hit; t += dtG * (near ? .3 : .85); if (t >= end) { t = end; done += dtG; } while (i < f.length - 2 && f[i + 1].t - f[0].t <= t) { if (!f[i].hit && f[i + 1].hit) { play('bat', 1); burst(B.p.clone(), 70); } i++; } put(); yield 0; } skip = false;
    }
    wipe(true); yield wait(.3); $('tape').classList.remove('show'); document.body.classList.remove('film'); bowling = side; pair.forEach((p, i) => bat[i] = p); takeBall(who); shotCam = null; mode = 'end'; setup(); mode = 'end'; kits(); seeBats(); buttons(); const h = striker(); h.pos.set(0, 0, -6); h.yaw = 0; h.play(M.lean, 0); closeup(h, 1, 3.4); wipe(false);
  },
};
function* innings() {
  yield* overs();
  const got = m.runs >= m.target, win = bowling ? !got : got; if (m.own) store.set('going', null); mode = 'end'; setup(); mode = 'end'; buttons();
  const h = got ? striker() : bowler; h.pos.set(0, 0, -6); h.yaw = 0; h.play(pick(got ? 'bat' : 'field', got ? M.BAT_PARTY : M.FIELD_PARTY), 0); h.expr.value = 1; h.look = null; closeup(h, 1, wide() ? 3.2 : 3.4); wipe(false); play(win ? 'win' : 'lose'); if (win) play('cheer', 1, .2); comment(got ? 'won' : 'over', .9);
  showCareer(); $('endT').textContent = win ? 'You win!' : m.wk >= m.wkts ? 'All out!' : 'So close!'; $('endS').textContent = win ? `Chased ${m.target} with ${m.total - m.balls} ball${m.total - m.balls === 1 ? '' : 's'} left.` : `You made ${m.runs}. You needed ${m.target}.`; $('again').textContent = win ? 'Next match' : 'Try again';
  if (bowling) { $('endT').textContent = win ? 'You win!' : 'They did it!'; $('endS').textContent = win ? (m.wk >= m.wkts ? `All out for ${m.runs}. They needed ${m.target}.` : `Held to ${m.runs}. They needed ${m.target}.`) : `They reached ${m.target} with ${m.total - m.balls} ball${m.total - m.balls === 1 ? '' : 's'} left.`; }
  const e = ev && more.finish(ev, { win, wk: m.wk, left: m.total - m.balls, text: $('endS').textContent, ...tally }), good = e ? e.good : win;
  if (e) { $('endT').textContent = e.t; $('endS').textContent = e.s; $('again').textContent = e.go; if (e.over) ev = null; } else if (m.own) $('again').textContent = 'Play again'; else if (win) { m.level++; store.set(bowling ? 'blevel' : 'level', m.level); }
  more.news(); toastOff(); $('end').className = 'panel show ' + (good ? 'win' : 'lose') + (e?.champion ? ' cup' : ''); if (!board.ask()) askShare(win); if (e?.brag) brag = e.brag; board.sync(); dispatchEvent(new CustomEvent('matchend', { detail: { win, more: !e && !win && !bowling && m.wk < m.wkts && m.total === 12 } }));
}
// ---------- the match against a friend
function beginVs(go, line) {
  way.friends = false; way.shut(); $('note').hidden = true; runs0 = career().runs;
  ev = null; m.own = null; board.close?.(); more.close(); W.resize(false);
  const again = vs && vs.go.game === go.game; if (line.i === undefined) line.i = 0;
  vs = { line, i: line.i, go, b: 0, box: vs?.box ?? {}, u: 0, s: go.s ? structuredClone(go.s) : { inn: 0, on: 0, sc: [[0, 0, 0], [0, 0, 0]] }, sw: null, no: false, o: null, away: '', since: 0 };
  for (const k in vs.box) if (!k.startsWith(go.epoch + '.')) delete vs.box[k];
  unban(); W.folk.loose(false); paan?.show(false); road?.show(false); W.folk.clear?.(false); paused = false; for (const i of ['paused', 'says', 'share', 'soc', 'menu']) $(i).classList.remove('show'); $('end').className = 'panel'; $('again').disabled = false;
  { const w = worn(go.wear?.[1 - line.i]), i = $('foe').firstChild; $('foe').lastChild.textContent = friend(); i.hidden = !w.badge; if (w.badge) { i.src = picture(w.badge); i.alt = `${w.badge.runs.toLocaleString('en-US')} runs`; } }
  slow = 1; slowT = 0; document.body.classList.add('playing', 'vs'); if (again) toast('Same ball again!', 'good'); script = versus(); waiting = null; mode = 'ready'; for (let i = 0; i < 5; i++) setTimeout(() => line.ping(), i * 350);       // how far apart are we?
}
// news from the friend's phone or the room
function fromFriend(q) {
  if (!vs) return; if (vs.team) return fromTeam(q);
  if (q.k) { (vs.box[q.k] ??= []).push(q); return; }
  if (q.t === 'say') { if (SAYS[q.n] && !quiet) chat(said(q.n), false); }
  else if (q.t === 'txt') { if (!quiet && typeof q.x === 'string') chat(q.x.slice(0, 80), false); }
  else if (q.t === 'gone' || q.t === 'down') { if (!vs.left) vs.away = q.t === 'down' ? 'Reconnecting...' : `${friend()} lost the connection. Waiting...`; }
  else if (q.t === 'again') { if (mode === 'end') $('endS').textContent = `${friend()} wants a rematch!`; }
  else if (q.t === 'bye' || q.t === 'over') {
    if (vs.left) return; vs.left = true; vs.away = ''; const t = q.t === 'bye' ? `${friend()} left the match.` : q.text; if (mode === 'end') { $('endS').textContent = t; $('again').hidden = true; return; }
    showCareer(); script = null; unban(); wipe(false); setup(); mode = 'end'; buttons(); closeup(striker(), 1, 3.2); $('endT').textContent = 'Match over'; $('endS').textContent = t; $('again').hidden = true; $('end').className = 'panel show lose';
  }
}
function leaveVs() { lobby?.leave(); if (!vs) return; vs.line.leave(); vs = null; pitchLook?.(null); W.resize(true); history.replaceState(null, '', location.pathname + (WORLD ? '?world' : '')); document.body.classList.remove('vs', 'team'); $('chat').replaceChildren(); $('sayB').classList.remove('new'); for (const i of ['says', 'vsw', 'talk']) $(i).classList.remove('show'); $('again').hidden = $('again').disabled = false; }
function* versus() {
  const { go, s } = vs, me = friend();
  while (s.inn < 2) {
    bowling = (s.inn ? 1 - go.first : go.first) !== vs.i; spots = bowling ? myField() : FIELDS[0].p; kits(); aim.a = 0; aim.p = .5; tgt.x = tgt.y = 0; setKnob();
    setStand(0, 0); intl = go.rules === 'international'; m.wkts = go.wkts ?? 3; m.level = 5; m.total = go.overs * 6; m.target = s.inn ? s.sc[0][0] + 1 : Infinity; [m.runs, m.wk, m.balls] = s.sc[s.inn]; m.on = s.on;
    setup(); if (m.balls < m.total && m.wk < m.wkts && m.runs < m.target) {
      cutTo(V(VIEW()[0][0] + 1.2, 3.4, 7), V(...VIEW()[1]), 50); wipe(false); play('ping');
      if (!m.balls) { toast(s.inn ? (bowling ? `${me} needs ${m.target} to win` : `You need ${m.target} to win`) : bowling ? `${me} won the toss and bats` : 'You won the toss and bat', 'good'); yield wait(1.9); toast(`${bowling ? 'You bowl!' : 'You bat!'} ${intl ? 'International' : 'Village'} rules`); yield wait(1.3); }
      yield* overs();
    }
    s.inn++; s.on = 0; vs.b = 0;
  }
  const [a, b] = [s.sc[0][0], s.sc[1][0]], mine = go.first === vs.i ? a : b, his = go.first === vs.i ? b : a, win = mine > his, tie = mine === his;
  setup(); mode = 'end'; buttons(); const h = bowling === win ? bowler : striker(); h.pos.set(0, 0, -6); h.yaw = 0; h.play(tie ? M.cheer : pick(h === bowler ? 'field' : 'bat', h === bowler ? M.FIELD_PARTY : M.BAT_PARTY), 0); h.expr.value = 1; h.look = null; closeup(h, 1, wide() ? 3.2 : 3.4); wipe(false); play(win ? 'win' : 'lose'); if (win || tie) play('cheer', 1, .2);
  brag = win ? `I beat ${me} ${mine} to ${his} in Village Cricket. Who is next?` : INVITE;
  showCareer(); $('endT').textContent = tie ? "It's a tie!" : win ? 'You win!' : `${me} wins!`; $('endS').textContent = `You ${mine}, ${me} ${his}`; $('again').textContent = 'Rematch'; $('end').className = 'panel show ' + (win || tie ? 'win' : 'lose'); board.ask(); board.sync();
}
// both phones start a ball together, with the same luck
function* nextBall() {
  if (vs.team) return yield* nextTeamBall();
  vs.b++; for (const k in vs.box) if (k !== KEY() && +k.split('.')[2] < vs.b && k.startsWith(`${vs.go.epoch}.${vs.s.inn}.`)) delete vs.box[k];
  vs.sw = vs.o = null; vs.no = false; vs.u = (vs.go.seed ^ Math.imul(vs.s.inn * 1000 + m.balls * 37 + vs.b + vs.go.epoch * 7919, 0x9E3779B1)) | 0; vs.line.ping(); tell('rd', { p: [spot0.x, spot0.y], v: 2, rw: 1, f: bowling ? spots : 0 }); yield () => heard('rd'); version(heard('rd').v !== 2); vs.rw = heard('rd').rw === 1; if (!bowling) setField(heard('rd').f); if (bowling) { const p = heard('rd').p; if (p) setStand(...p); }
}
// the batter's phone says what the ball was worth, and the room keeps the score
function* agree(r) {
  if (vs.team && !bowling) { tell('res', { r: { runs: r.runs, out: r.out, wide: r.wide, who: reds.indexOf(r.who), at: r.at?.toArray() } }); return r; }
  if (bowling) { yield () => heard('res'); const q = take('res'); vs.next = q.s; const o = q.r; return { ...o, who: reds[o.who], at: o.at && V(...o.at) }; }
  const n = structuredClone(vs.s), c = n.sc[n.inn]; let on = m.on;
  if (r.wide) c[0]++; else { c[2]++; c[0] += r.runs; if (r.out) { if (++c[1] < m.wkts) on ^= 1; } else if (r.runs < 4 && r.runs & 1) on ^= 1; }
  n.on = on; vs.next = n; tell('res', { game: vs.go.game, epoch: vs.go.epoch, s: n, r: { runs: r.runs, out: r.out, wide: r.wide, who: reds.indexOf(r.who), at: r.at?.toArray() } }); return r;
}
function sameScore() { Object.assign(vs.s, vs.next); [m.runs, m.wk, m.balls] = vs.s.sc[vs.s.inn]; m.on = vs.s.on; }
// every frame: take in what the friend did, and hold the ball if their answer is still on its way
function vsFrame(dt) {
  if (vs.team) { teamLate(dt); if (busyNow()) full.close(); }
  const pill = $('vsw'), stuck = mode !== 'end' && (typeof waiting === 'function' && waitingFor() || vs.held); vs.since = stuck ? vs.since + dt : 0;
  const t = vs.away || (stuck && vs.since > (mode === 'bset' ? 9 : 1.1) ? stuck : ''); if (pill.textContent !== t && t) pill.textContent = t; pill.classList.toggle('show', !!t); pill.classList.toggle('big', !!vs.away);
  vs.held = ''; if (vs.watch) for (let q; (q = take('fd'));) setField(q.f);
  if (!bowling) { for (let q; (q = take('fd'));) setField(q.f); return dt; }
  for (let q; (q = take('pos'));) if (Array.isArray(q.p)) setStand(...q.p);
  if (mode === 'brun' && !vs.o && del2.at < Infinity && (del2.tap || now > del2.at + .23)) letFly();
  if (mode === 'bowl' && del) {
    vs.sw ??= take('sw'); if (!vs.no) vs.no = !!take('no');
    if (!vs.sw && !vs.no && !del.done) { if (del.tc - now < .2) dt *= .4; if (now + dt > del.tc - .004) { dt = 0; vs.held = `Waiting for ${friend()}...`; } }
  }
  if (mode === 'play' && B.hit) {
    if (ball0.state === 'chase' && ball0.chase) samePlan(ball0.chase);
    for (let q; (q = take('rn', x => now - ball0.hitT >= x.at));) { if (q.a === 'run') callRun(); else callBack(); const [n, p, v, back, side] = q.r; Object.assign(run2, { n, p, v, back, side, going: true, dive: q.d ? run2.dive || now : 0 }); }
  }
  return dt;
}
const waitingFor = () => { if (vs.team) return teamWait(); const k = KEY(), has = t => (vs.box[k] || []).some(q => q.t === t); return mode === 'brun' && del2.at === Infinity && !has('set') ? `Waiting for ${friend()}...` : mode === 'bset' || mode === 'brun' || mode === 'end' ? '' : !vs.b ? '' : has('rd') || ['bowl', 'play', 'after', 'past'].includes(mode) ? (!bowling && mode === 'ready' && !has('pk') ? `${friend()} is choosing a ball` : bowling && (mode === 'play' || mode === 'past') && ball0.res && !has('res') ? `Waiting for ${friend()}...` : '') : `Waiting for ${friend()}...`; };
// a call for a run goes to the friend's screen with the exact place of the runners
function runCall(a) { (a === 'run' ? callRun : callBack)(); if (vs && mode === 'play' && run2.going) tell('rn', { a, at: now - ball0.hitT, r: [run2.n, run2.p, run2.v, run2.back, run2.side], d: !!run2.dive }); }
// what can be shouted with one tap. The first six belong to older versions of the page, which may still be open on the friend's phone
const SAYS = [['OH NO!'], ['SUPER!'], ['WHAT A SHOT!'], ['COME ON, MATE!'], ['LUCKY!'], ['HA HA HA!'], ['BOWL IT SLOW!', 'හෙමින් දාපන්!'], ['THINK YOU ARE SANATH?', 'සනත් කියලා ද හිතේ?', 'THINK YOU ARE A LEGEND?'], ['WOW! WOW! SANGA!', 'අමො.. අමො.. සංගා!', 'WOW! WOW! CHAMPION!'], ['NO CHEATING!', 'හොර කරන්න එපා!']];
const said = n => { const [en, si, intl_] = SAYS[n]; return WORLD ? intl_ || en : si || en; };
let talkT, quiet = false; function talk(t, mine) { const e = $('talk'); e.textContent = t; e.className = 'show' + (mine ? ' me' : ''); play('tap'); clearTimeout(talkT); talkT = setTimeout(() => e.className = mine ? 'me' : '', Math.max(2200, t.length * 75)); }
// the last messages stay in the box until the match is over. Nothing is kept anywhere
function chat(t, mine, by) { const p = document.createElement('p'), c = $('chat'); p.className = mine ? 'me' : ''; p.textContent = `${mine ? 'You' : by || friend()}: ${t}`; c.append(p); while (c.children.length > 30) c.firstChild.remove(); c.scrollTop = 1e6; talk(mine ? t : p.textContent, mine); if (!mine && !$('says').classList.contains('show')) $('sayB').classList.add('new'); }
(WORLD ? [0, 1, 2, 4, 6, 9] : [6, 7, 8, 9]).forEach(n => { const b = document.createElement('button'); if (WORLD) b.textContent = said(n); else { const a = document.createElement('span'), q = document.createElement('small'); a.lang = 'si'; a.textContent = SAYS[n][1]; q.textContent = { 6: 'Bowl it slow!', 7: 'Think you are Sanath?', 8: 'Wow! Wow! Sanga!', 9: 'No cheating!' }[n]; b.append(a, q); } b.onclick = () => { $('says').classList.remove('show'); if (vs) { vs.line.send({ t: 'say', n }); chat(said(n), true); } }; $('quick').append(b); });
$('sayB').onclick = () => { play('tap'); $('sayB').classList.remove('new'); $('says').classList.toggle('show'); $('chat').scrollTop = 1e6; };
let lastSay = 0; $('sayF').onsubmit = e => { e.preventDefault(); const t = $('sayT').value.trim(); if (!t || !vs || performance.now() - lastSay < 700) return; lastSay = performance.now(); vs.line.send({ t: 'txt', x: t }); chat(t, true); $('sayT').value = ''; $('sayT').blur(); $('says').classList.remove('show'); };
$('sayM').onclick = () => { quiet = !quiet; play('tap'); $('sayM').textContent = quiet ? "Show friend's messages" : "Hide friend's messages"; };
// reporting a friend: their messages are hidden at once, and an email to us opens with what they wrote (the server keeps no messages)
$('sayR').onclick = () => { play('tap'); if (!quiet) $('sayM').click(); const said = [...$('chat').children].filter(p => p.className !== 'me').slice(-10).map(p => p.textContent).join('\n'); location.href = `mailto:hello@grittech.io?subject=${encodeURIComponent('Report messages from ' + (vs?.team ? 'a team match' : friend()))}&body=${encodeURIComponent('What happened:\n\n\nTheir last messages:\n' + said)}`; };
// ---------- a team match (crew.js has the lobby, the room says who plays). Two phones play a ball exactly like a match between
// two friends; every other phone gets the same messages and shows the same ball a moment later
let lobby = null; const nameOfP = p => vs.team.who.find(w => w.p === p)?.name || 'A player', side = k => teamName(vs.team, k);
const hash = (a, b, c) => (a ^ Math.imul(b * 1000 + c * 7919 + 37, 0x9E3779B1)) | 0;
function dice(seed) { let u = seed | 0; return () => { let t = u = u + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function beginTeam(T, line) { way.friends = false; way.shut(); $('note').hidden = true; runs0 = career().runs;
  if (vs?.team) return fromTeam(T); ev = null; m.own = null; board.close?.(); more.close(); W.resize(false); version(false);
  vs = { team: T, line, p: line.p, go: { names: [] }, s: { inn: 0, on: 0 }, box: {}, b: 1, u: 0, ek: '', done: -1, sw: null, no: false, o: null, away: '', since: 0, idle: 0, here: 0, mine: 0, new: true, I: T.inn[T.inn.length - 1], side: 0, cond: FULL ? conditions(GROUND, dice(T.seed)) : null };
  unban(); W.folk.loose(false); paan?.show(false); road?.show(false); W.folk.clear?.(false); paused = false; for (const i of ['paused', 'says', 'share', 'soc', 'menu']) $(i).classList.remove('show'); $('end').className = 'panel'; boardAt = -12;
  slow = 1; slowT = 0; document.body.classList.add('playing', 'vs', 'team'); if (vs.cond) pitchLook(vs.cond.pitch); $('chat').replaceChildren(); teamGo();
}
// the winner celebrating, for the score card: a square picture, 2.7 metres high, whatever the shape of the screen. The camera goes back to its place with the next step
function snap() {
  const a = $('c'), p = hero, y = p.yaw + .32, half = 1.35, f = 34, D = half / Math.tan(f * Math.PI / 360), k = Math.min(1, cam.aspect);
  cam.fov = 2 * Math.atan(Math.tan(f * Math.PI / 360) / k) * 180 / Math.PI; cam.position.set(p.pos.x + Math.sin(y) * D, .75, p.pos.z + Math.cos(y) * D); cam.lookAt(p.pos.x, .62, p.pos.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); draw();
  const n = Math.min(a.width, a.height), c = document.createElement('canvas'); c.width = c.height = Math.min(1080, n); c.getContext('2d').drawImage(a, (a.width - n) / 2, (a.height - n) / 2, n, n, 0, 0, c.width, c.height); return c;
}
const teamGo = () => { slow = 1; slowT = 0; script = teamMatch(); waiting = null; mode = 'ready'; };
function fromTeam(q) {
  if (!vs?.team) return;
  if (q.k) { (vs.box[q.k] ??= []).push(q); if (q.w === vs.team.bat || q.w === vs.team.bowl) vs.idle = 0; return; }
  if (q.t === 'here') { vs.idle = 0; return; }
  if (q.t === 'say') { if (SAYS[q.n] && !quiet) chat(said(q.n), false, nameOfP(q.w)); }
  else if (q.t === 'txt') { if (!quiet && typeof q.x === 'string') chat(q.x.slice(0, 80), false, nameOfP(q.w)); }
  else if (q.t === 'down') vs.away = 'Reconnecting...';
  else if (q.t === 'over') { const t = q.text; menu(); toast(t, 'bad'); }
  else if (q.t === 'team') {
    vs.away = ''; vs.team = q; vs.idle = 0; lobby.bar(q, vs); full.news();
    // the match is over although this phone is still in a ball: a whole team left, or this phone is far behind
    if (q.phase === 'end' && vs.ek && mode !== 'end' && (q.why || q.n > +vs.ek.split('.')[1] + 1)) { vs.ek = ''; teamGo(); }
    if (q.phase !== 'play') return;
    if (vs.cond && vs.seed !== q.seed) { vs.seed = q.seed; vs.cond = conditions(GROUND, dice(q.seed)); pitchLook(vs.cond.pitch); }
    const [e, n] = vs.ek.split('.').map(Number); if (!vs.ek || mode === 'end') return;
    // the same ball again, because someone came back or a team mate took over; or this phone is far behind
    if (q.n === n && q.epoch !== e) { if (vs.done !== n) { toast('Same ball again!', 'good'); vs.ek = ''; teamGo(); } } else if (q.n > n + 1 || q.n > n && !['bowl', 'play', 'after', 'past', 'dog'].includes(mode) && vs.done !== n) { vs.ek = ''; teamGo(); }
  }
}
function* teamMatch() {
  for (let was = vs.was ??= {}; ;) {
    yield () => vs.team.phase !== 'play' || vs.team.bat && vs.team.bowl && vs.done !== vs.team.n;
    const T = vs.team; if (T.phase !== 'play') return yield* teamEnd(T);
    const I = vs.I = T.inn[T.inn.length - 1], me = vs.p, my = T.who.find(w => w.p === me), all = T.format === 'all', one = T.overs * 6; vs.side = my?.side ?? 0; vs.ek = `${T.epoch}.${T.n}`; vs.watch = me !== T.bat && me !== T.bowl; if (!vs.watch) full.close(); vs.mine = T.card[T.bat]?.r ?? 0;
    for (const k in vs.box) if (+k.split('.')[1] < T.n) delete vs.box[k];
    bowling = me !== T.bat; if (was.bowl !== T.bowl || was.inn !== T.inn.length) spots = T.bowl === me ? myField() : FIELDS[0].p; aim.a = 0; aim.p = .5; tgt.x = tgt.y = 0; setKnob(); setStand(0, 0); intl = T.rules === 'international';
    m.level = 5; m.wkts = T.turns + (all ? 1 : 0); m.total = all ? T.turns * one : one; m.balls = all ? I.turn * one + I.tb : I.balls; m.target = T.inn.length > 1 ? T.inn[0].runs + 1 : Infinity; m.runs = I.runs; m.wk = I.wk; m.on = T.who.filter(w => w.side === I.side).findIndex(w => w.p === T.bat) & 1;
    kits(); setup(); lobby.bar(T, vs);
    if (was.inn !== T.inn.length) { was.inn = T.inn.length; cutTo(V(VIEW()[0][0] + 1.2, 3.4, 7), V(...VIEW()[1]), 50); wipe(false); play('ping'); toast(isFinite(m.target) ? `${side(I.side)} need ${m.target} to win` : `${side(I.side)} bat first`, 'good'); yield wait(1.9); if (vs.cond && !isFinite(m.target)) { toast(PITCH[vs.cond.pitch].name); yield wait(1.3); } }
    if (was.bat !== T.bat || was.bowl !== T.bowl) {
      const bat_ = nameOfP(T.bat), bowl_ = nameOfP(T.bowl); wipe(false); if (!vs.watch) { play('ping'); buzz([80, 60, 80]); }
      toast(T.bat === me ? `You bat! ${bowl_} bowls` : T.bowl === me ? `You bowl to ${bat_}!` : `${bowl_} bowls to ${bat_}`, vs.watch ? '' : 'good'); was.bat = T.bat; was.bowl = T.bowl; yield wait(1.5);
    }
    yield* overs(); vs.done = T.n; if (T.bat === me) vs.new = false;
  }
}
function* nextTeamBall() {
  const T = vs.team; vs.sw = vs.o = null; vs.no = false; vs.u = hash(T.seed, T.n, T.epoch); vs.line.ping(); const from = p => heard('rd', q => q.w === p);
  tell('rd', { p: [spot0.x, spot0.y], v: 2, rw: 1, f: bowling ? spots : 0 });
  if (bowling) { yield () => from(T.bat); vs.rw = from(T.bat).rw === 1; const p = from(T.bat).p; if (Array.isArray(p)) setStand(...p); }
  if (T.bowl !== vs.p) { yield () => from(T.bowl); setField(from(T.bowl).f); }
}
// everyone bats: the turns matter, because getting out only ends a turn
function teamNeed(n, l) { const T = vs.team, c = side(vs.I.side), t = T.format === 'all' ? `turn ${Math.min(vs.I.turn + 1, T.turns)} of ${T.turns}` : `${l} balls left`; return T.phase === 'end' ? 'Match over' : !isFinite(n) ? `${c} bat, ${t}` : n ? `${c} need ${n}, ${t}` : `${c} are ahead, ${t}`; }
// who is everyone waiting for? 0: a whole team is away
function teamHold() {
  const T = vs.team, a = vs.box[vs.ek] || [], has = (t, p) => a.some(q => q.t === t && (!p || q.w === p)), me = p => p === vs.p; if (T.hole) return 0;
  return !has('rd', T.bat) && !me(T.bat) ? T.bat : !has('rd', T.bowl) && !me(T.bowl) ? T.bowl : !has('pk') ? !me(T.bat) && !has('set') ? T.bat : T.bowl : !has('del') ? T.bowl : T.bat;
}
function teamWait() {
  if (mode === 'end') return ''; const T = vs.team; if (T.phase !== 'play') return ''; if (T.hole) { const k = T.bat ? 1 - vs.I.side : vs.I.side; return `Waiting for ${side(k)}...`; }
  if (vs.done === T.n || vs.ek !== `${T.epoch}.${T.n}` || ball0.res && mode !== 'play' && mode !== 'past') return ''; const p = teamHold(); return p === vs.p || mode === 'bset' || mode === 'brun' ? '' : !(vs.box[vs.ek] || []).some(q => q.t === 'pk') && p === T.bowl && mode === 'ready' ? `${nameOfP(p)} is choosing a ball` : `Waiting for ${nameOfP(p)}...`;
}
// if a player does not answer, the phones tell the room, and a team mate takes the turn
function teamLate(dt) {
  const T = vs.team; if (T.phase !== 'play' || mode === 'end') { vs.idle = 0; return; } vs.idle += dt; const p = teamHold(), w = T.who.find(q => q.p === p);
  if (p === vs.p || vs.idle < (!p ? 20 : w?.on ? 40 : 20)) return; vs.idle -= 6; vs.line.send({ t: 'late', p, k: `${T.epoch}.${T.n}` });
}
function* teamEnd(T) {
  const a = T.inn[0], b = T.inn[1] ?? { side: 1 - a.side, runs: 0 }, tie = a.runs === b.runs, w = tie ? -1 : a.runs > b.runs ? a.side : b.side, good = tie || w === vs.side, bats = !tie && w === vs.I.side;
  setup(); mode = 'end'; buttons(); const h = bats ? striker() : bowler; h.pos.set(0, 0, -6); h.yaw = 0; h.play(tie ? M.cheer : pick(h === bowler ? 'field' : 'bat', h === bowler ? M.FIELD_PARTY : M.BAT_PARTY), 0); h.expr.value = 1; h.look = null; closeup(h, 1, wide() ? 3.2 : 3.4); wipe(false); play(good ? 'win' : 'lose'); if (good) play('cheer', 1, .2);
  banner(good ? 'six' : 'out', T.why ? 'Match over' : tie ? "It's a tie!" : `${side(w)} win!`); yield wait(2.2, true); unban(); board.sync(); vs.photo = snap(); lobby.card(T, vs); vs.was = {}; vs.done = -1; vs.ek = ''; vs.new = true;
  yield () => vs.team.phase === 'play' && vs.team.game !== T.game; lobby.hide(); teamGo();
}
// a small, polite invitation: after the second match, then only now and again, and never again once shared
const LINK = 'https://villagelife.grittech.io/cricket' + (WORLD ? '?world' : ''), INVITE = 'Come and play Village Cricket with me!'; let brag = INVITE;
function askShare(win) {
  brag = win ? (bowling ? `I kept them to ${m.runs} in Village Cricket. Can you?` : `I chased ${m.target} in Village Cricket. Can you?`) : bowling ? INVITE : `I made ${m.runs} in Village Cricket. Can you beat me?`;
  const n = store.get('ends', 0) + 1; store.set('ends', n); if (store.get('shared', false) || n < store.get('askAt', 2)) return; store.set('askAt', n + 6);
  $('shareT').textContent = 'Enjoying? Share the game with friends too.'; $('share').classList.add('show');
}
// the share sheet: real links, so phones hand them to the installed app
function shareSheet(text) {
  play('tap'); brag = text; $('share').classList.remove('show'); const u = encodeURIComponent(LINK), t = encodeURIComponent(text), both = encodeURIComponent(text + ' ' + LINK);
  $('sWa').href = `https://wa.me/?text=${both}`; $('sFb').href = `https://www.facebook.com/sharer/sharer.php?u=${u}`; $('sX').href = `https://x.com/intent/post?text=${t}&url=${u}`; $('sTg').href = `https://t.me/share/url?url=${u}&text=${t}`;
  $('sMo').hidden = !sys; $('socT').textContent = text; $('soc').classList.add('show');
}
const shared = () => store.set('shared', true);
// inside the phone app: its own share menu and back button (window.Capacitor only exists there)
const APP = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins : null, CANBUZZ = matchMedia('(any-pointer:coarse)').matches && !!(APP?.Haptics || navigator.vibrate), buzz = p => { if (store.get('still', false)) return; try { if (APP?.Haptics) (Array.isArray(p) ? APP.Haptics.notification({ type: 'WARNING' }) : APP.Haptics.impact({ style: p > 30 ? 'HEAVY' : p > 12 ? 'MEDIUM' : 'LIGHT' })).catch(() => { }); else navigator.vibrate?.(p); } catch { /* no motor */ } }, sys = APP?.Share ? o => APP.Share.share({ title: o.title, text: o.text, url: o.url }) : navigator.share ? o => navigator.share(o) : null;
for (const k of ['sWa', 'sFb', 'sX', 'sTg']) $(k).addEventListener('click', () => { play('tap'); shared(); });
$('sCp').onclick = async () => { play('tap'); try { await navigator.clipboard.writeText(brag + ' ' + LINK); $('socT').textContent = 'Link copied. Paste it to your friends!'; } catch { $('socT').textContent = LINK; } shared(); };
$('sMo').onclick = async () => { play('tap'); try { await sys({ title: 'Village Cricket', text: brag, url: LINK }); shared(); } catch (e) { if (e.name !== 'AbortError' && !/cancel/i.test(e.message)) $('sCp').onclick(); } };
$('socX').onclick = () => { play('tap'); $('soc').classList.remove('show'); }; $('soc').addEventListener('click', e => { if (e.target === $('soc')) $('soc').classList.remove('show'); });
$('shareM').onclick = () => { unlock(); shareSheet(INVITE); }; $('shareE').onclick = () => shareSheet(brag);
function banner(k, sub) { const i = $('word'); i.src = `art/${k}.webp`; $('sub').textContent = sub || ''; $('banner').className = 'show ' + k; lineCol = { six: '#ffb01f', four: '#23d3c8', out: '#ee2b22' }[k]; lines = 1; play('boom'); }
const unban = () => { $('banner').className = ''; lines = 0; };
// along the rows of pupils at the school, or the stands of a stadium
function* standScene(st, words, happy) {
  const up = st.up || 0, at = (a, r) => W.ring(a, r), [x, z] = at(st.a, 33.4), side = st.a > 0 ? 1 : -1, D = wide() ? 6.2 : 8.4, [cx, cz] = at(st.a - side * .05, 33 - D); cutTo(V(cx, 1.5, cz), V(x, 1.15 + up, z), wide() ? 40 : 44); shotCam = () => { const [px, pz] = at(st.a - side * .02, 33 - D + .8); C.tp.set(px, 1.55, pz); C.tl.set(x, 1.2 + up, z); C.tf = wide() ? 37 : 40; C.k = 1.4; };
  if (happy) play('cheer', .7); const q = st.seats?.[11] ?? { x, z }; bubble(V(q.x, 2.1 + up, q.z), words, happy ? 'y' : 'r', 1.5); yield wait(1.7, true);
}
// cut to the neighbours: group 0 is the uncle and the tuk-tuk, group 1 the ice cream seller and the children
function* watchScene(group, words, happy = true) {
  if (HALL || LUNA) return; hero = mate = null; W.folk.side(false); const w = W.folk, A = group ? w.seller : w.uncle; w.scene(group, happy); const st = w.view?.(group); if (st) { yield* standScene(st, words, happy); return; } const a = w.warp(wide() ? (group ? .205 : -.155) : (group ? .172 : -.118)), D = wide() ? 5.6 : 8.6; const at = r => W.ring(a, r); const [x, z] = at(28.6), [cx, cz] = at(28.6 - D);
  cutTo(V(cx, 1.35, cz), V(x, 1.45, z), wide() ? 38 : 42); shotCam = () => { const [px, pz] = at(28.9 - D + .7); C.tp.set(px, 1.4, pz); C.tl.set(x, 1.4, z); C.tf = wide() ? 35 : 38; C.k = 1.4; };
  if (happy) play('cheer', .5); if (group) play('bell'); else if (happy) { play('horn', 1, .15); play('dog', 1, .8); } bubble(A, words, happy ? 'y' : 'r', 1.5); if (group && happy) bubble(w.girl, 'YAY!', '', 1.3);
  yield wait(1.7, true);
}
let turnW = 0, mate = null; const lastP = {}; const pick = (n, a) => { let i; do i = rnd(a.length) | 0; while (i === lastP[n] && a.length > 1); lastP[n] = i; return a[i]; };
const ready1 = (p, x, z, y) => { p.pos.set(x, 0, z); p.yaw = y; p.rate = 1; p.mod = null; p.look = null; p.expr.value = 1; };
// one batter, or both of them doing the same dance side by side
function party(side, duo) {
  const p = striker(), o = other(), c = pick('bat', M.BAT_PARTY); if (c === M.baila || c === M.twirl) duo = true; ready1(p, RX, -3, -.15); p.play(c, 0); closeup(p, side, duo ? 3.5 : 3.0);
  if (duo) { mate = o; ready1(o, RX + 1.25, -3.35, -.22); o.play(c, 0, c.loop ? .12 : 0); shotCam = () => { C.tp.set(RX + .62 + side * .5, 1.3, .75); C.tl.set(RX + .62, 1.12, -3.1); C.tf = wide() ? 40 : 52; C.k = 1.6; }; shotCam(); cutTo(C.tp.clone().add(V(-side * .5, .1, .3)), C.tl.clone(), C.tf + 4); }
}
// what the commentator makes of this ball, and of the last few together
const WAY = { BOWLED: 'bowled', CAUGHT: 'caught', 'RUN OUT': 'runout', LBW: 'lbw', 'ONE BOUNCE, ONE HAND': 'bounce', 'OVER THE FENCE': 'fence' }; let lately = [];
function describe(r) {
  if (m.balls <= 1 && !r.wide) lately = []; const big = r.runs >= 4 && !r.out; if (!r.wide) lately = [...lately.slice(-2), r.out ? 'w' : r.runs];
  if (r.wide) comment('wide', .3); else if (r.out) comment(rnd() < .75 ? WAY[r.out] : 'out', .8); else if (r.runs === 6) comment('six', .6); else if (r.runs === 4) comment('four', .5);
  else if (r.runs) { if (rnd() < .7) comment(rnd() < .3 ? 'run' : r.runs === 1 ? 'one' : 'more', .2); } else if (rnd() < .8) comment(B.hit ? 'field' : !played() ? 'dot' : Math.abs(B.p.x) < .45 && rnd() < .5 ? 'near' : 'beaten', .2);
  const n = lately.slice(-2); if (big && n.length > 1 && n.every(x => x >= 4)) comment(rnd() < .5 ? 'attack' : 'twice', 0, true); else if (lately.length > 2 && lately.every(x => x === 0)) { comment('tight', 0, true); lately = []; }
}
// now and then, at most once in two overs, a six is seen flying over the nearest board outside the ground
let boardAt = -12, stood = null;
function upright(b) { if (stood === b) return; for (const o of stood?.all || []) o.visible = true; stood = b; if (b) { if (b.place !== W.boards.near) { W.boards.near = b.place; W.boards.tall.again(); } } W.boards.tall.visible = !!b; for (const o of b?.all || []) o.visible = false; stick.style.opacity = b ? 0 : ''; }
function* overBoard() {
  if (m.balls - boardAt < 12) { yield wait(.10); return; } boardAt = m.balls;
  let b = null, best = -9; for (const q of W.boards) { const k = Math.cos(Math.atan2(q.x - C0.x, q.z - C0.z) - Math.atan2(B.v.x, B.v.z)); if (k > best) { best = k; b = q; } } if (!b || LUNA && best < .1) return; dispatchEvent(new CustomEvent('board', { detail: { place: b.place, brand: hanging(b.place) } })); b.seen = -1;      // the close look is counted by itself, not twice
  // the board fills the lower 60% of the screen, and the ball sails through the open sky above it
  const side = b.x > 0 ? -1 : 1, nx = Math.sin(b.ry), nz = Math.cos(b.ry), go = clock, tall = W.boards.tall, up = V(), fw = V();
  shotCam = () => {
    const t = clock - go, as = vw / vh, port = as < 1, F = port ? 46 : 40, f = Math.tan(F * Math.PI / 360), w = port ? 2.6 : b.w, h = port ? w * 1.35 : b.h, y = b.low + h / 2, D = Math.max(h / (1.2 * f), w / (1.88 * f * as)) * (1.03 - .015 * t), c = h / (2 * D * f) - .96;
    if (port) { upright(b); tall.scale.set(w, w, 1); tall.position.set(b.x, y, b.z); tall.rotation.y = b.ry; }
    C.tp.set(b.x + nx * D, y, b.z + nz * D); C.tl.set(b.x, y - c * D * f, b.z); C.tf = F; C.p.copy(C.tp); C.l.copy(C.tl); C.f = F;
    const k = t / 2.3, bx = side * (.80 - 1.25 * k) * f * as, by = (.40 + .30 * Math.sin(Math.PI * Math.min(1.3, k))) * f; fw.copy(C.tl).sub(C.tp).normalize(); up.set(0, 1, 0).addScaledVector(fw, -fw.y).normalize();
    B.p.copy(C.tp).addScaledVector(fw.addScaledVector(up, by).add(_h.set(nz * bx, 0, -nx * bx)), D * (.36 + .75 * k)); B.v.set(0, 0, 0);
  };
  B.live = true; B.bounces = 0; shotCam(); play('whoosh', .5); yield wait(2, true);
}
// a brand board counts as seen when half of it or more is on the screen, large enough to notice, for one second. Then again only after it was out of sight
let lookT = 0; const SEEN = [-.5, -.25, 0, .25, .5].flatMap(x => [0, .5, 1].map(y => [x, y])), eye = V();
function seeBoards(dt) {
  if (paused || split.k || (lookT += dt) < .25) return; const t = lookT; lookT = 0; const off = hero || mode === 'menu' || mode === 'end' || mode === 'review'; cam.updateMatrixWorld();
  for (const q of W.boards) {
    let n = 0, low = 9, top = -9; const s = Math.sin(q.ry), c = Math.cos(q.ry), front = (cam.position.x - q.x) * s + (cam.position.z - q.z) * c > 0;
    if (!off && front) for (const [x, y] of SEEN) { eye.set(q.x + c * x * q.w, q.low + y * q.h, q.z - s * x * q.w).applyMatrix4(cam.matrixWorldInverse); if (eye.z > -.1) continue; eye.applyMatrix4(cam.projectionMatrix); if (Math.abs(eye.x) < 1 && Math.abs(eye.y) < 1) n++; if (!x) { low = Math.min(low, eye.y); top = Math.max(top, eye.y); } }
    if (n < 8 || (top - low) / 2 * vh < 18) q.seen = q.seen < 0 && shotCam && stood === q ? -1 : 0; else if (q.seen >= 0 && (q.seen += t) >= 1) { q.seen = -1; dispatchEvent(new CustomEvent('boardview', { detail: { place: q.place, brand: hanging(q.place) } })); }
  }
}
function* sixScene() { if (forBat()) play('cheer', 1); yield wait(.45); yield* overBoard(); banner('six', intl ? LUNA ? 'Into space!' : 'Over the rope!' : 'Under the flags!'); yield wait(1.15, true); hud(); unban(); if (!forBat()) yield* watchScene(0, (WORLD ? 'OH NO! SO CLOSE!' : 'OH NO! AIYO!'), false); else yield* watchScene(turnW++ & 1, [(WORLD ? 'WOW! WHAT A HIT!' : 'WOW! ELA KIRI!'), (WORLD ? 'SUPER! BRILLIANT!' : 'SUPER! SUPIRI!')][turnW & 1]); party(-1, rnd() < .5); unban(); yield wait(2.4, true); }
function* fourScene(at) {
  const d = V(B.v.x, 0, B.v.z).normalize(), e = V(at.x, 0, at.z); if (forBat()) play('cheer', .7); W.folk.react(forBat());            // low in the grass, ball rolling over the line
  const s = V(-d.z, 0, d.x), c = e.clone().addScaledVector(d, 2.3).addScaledVector(s, .55); c.y = .26; cutTo(c, V(e.x, .20, e.z), 46); shotCam = () => { C.tl.set(B.p.x, .24, B.p.z); C.tf = 40; C.k = 4; };
  W.flowers.forEach((f, i) => { const u = [-.34, .30, -.62, .62, .05, -.16, .46][i], q = [.75, .95, 1.2, 1.35, 1.6, 1.8, 2.0][i], a = c.clone().addScaledVector(d, -q).addScaledVector(s, u * q * .9 - .22 * q); f.position.set(a.x, -.12, a.z); f.scale.y = .75 + (i * .37 % .5); f.visible = true; }); B.p.copy(e).addScaledVector(d, -4.2).setY(.35); B.v.copy(d).multiplyScalar(7.5).setY(1.6); B.live = true; B.rest = .4; slow = .55; slowT = 1.1; W.trail.visible = false;
  yield wait(1.0); banner('four', ''); yield wait(1.05, true); hud(); W.flowers.forEach(f => f.visible = false); party(1, rnd() < .35); unban(); W.trail.visible = true; yield wait(1.9, true); }
function* outScene(r) {
  const lost = r.out === 'OVER THE FENCE'; if (!lost) { for (const f of reds) if (f !== r.who) { f.mod = null; f.play(M.howzat, .15); f.expr.value = 2; } play('howzat'); }
  if (r.who && !lost) { r.who.play(r.out === 'LBW' ? M.howzat : pick('field', M.FIELD_PARTY), .2); r.who.expr.value = 1; } bubble(lost ? field[2] : r.who || bowler, lost ? 'LOST BALL!' : 'HOWZAT!', 'r', 1.1);
  if (r.who && r.who !== bowler && r.out !== 'RUN OUT') { const w = r.who, q = V(-w.pos.x, 0, -8 - w.pos.z).normalize(); shotCam = () => { C.tp.set(w.pos.x + q.x * 4.6, 1.7, w.pos.z + q.z * 4.6); C.tl.set(w.pos.x, 1.25, w.pos.z); C.tf = wide() ? 38 : 50; C.k = 3.2; }; }
  yield wait(lost ? .9 : 1.1); for (const f of reds) if (f !== r.who && !lost) f.play(M.cheer, .25, rnd(.7)); if (r.out === 'LBW') r.who.play(pick('field', M.FIELD_PARTY), .2); banner('out', (r.out === 'LBW' ? 'LEG BEFORE WICKET' : r.out) + (HALL ? ', minus 5' : '')); if (!forBat()) play('cheer', 1, .2); yield wait(1.35, true); hud(); if (lost || rnd() < .45) { unban(); if (!forBat() && !lost) yield* watchScene(turnW++ & 1, ['WELL BOWLED!', (WORLD ? 'SUPER! BRILLIANT!' : 'SUPER! SUPIRI!')][turnW & 1]); else yield* watchScene(0, lost ? 'OH NO, MY WINDOW!' : (WORLD ? 'OH NO! SO CLOSE!' : 'OH NO! AIYO!'), false); }
  if (!lost && r.who && rnd() < .6) { const f = r.who; B.held = null; f.mod = null; f.pos.set(.3, 0, -6); f.yaw = 0; f.look = null; f.play(pick('field', M.FIELD_PARTY), 0); f.expr.value = 1; closeup(f, 1, 3.1); }
  else { const p = striker(); p.pos.set(RX, 0, -3); p.yaw = -.1; p.rate = 1; p.mod = null; p.look = null; p.play(M.gutted, 0, .1); p.expr.value = 3; closeup(p, -1); }
  unban(); yield wait(1.9, true);
}
// the scrap lorry passes about once every five balls with its loudspeaker going; the ice cream seller rings his bell
let sinceLorry = 3; const lorry = () => { if (!WORLD && !PLACE && ++sinceLorry >= 5 && W.folk.lorry()) { sinceLorry = 0; near('lorry', .17, bowling ? .5 : -.75, bowling ? -.3 : .75); } };
W.folk.onPuff = at => { if (!hero && split.k < .1) dust(at, 1.5, '92,88,96'); };
W.folk.onBell = () => near('bell', .10, .35);
const wipe = on => { $('wipe').className = on ? 'on' : ''; };
let script = null, waiting = null, dtG = 0;
function tickScript() { if (!script) return; for (let g = 0; g < 8; g++) { if (typeof waiting === 'function' && !waiting()) return; const s = script, r = s.next(); if (script !== s) return; if (r.done) { script = null; return; } waiting = r.value; if (!waiting) return; } }
const goal = (b, l) => FULL ? b ? Math.max(11, 19 - l) : Math.min(26, 10 + Math.round(l * 1.5)) : (b ? Math.max(15, 25 - l) : Math.min(48, 16 + l * 4)) + (RULES() ? 10 : 0);          // big hits are safer under international rules
// the player's side wears the shirt they chose; the others wear red, or their village's colours in the cup
const rgb = h => { const c = new THREE.Color(h); return V(c.r, c.g, c.b); };
const WHITES = ['#12807a', '#a5282a'].map(cap => ({ shirt: '#f7f3e8', trim: cap, shorts: '#f3efe3', cap }));       // Test cricket: only the cap and the thin line on the shirt tell the teams apart
function kits() {
  let mine = more?.shirt ?? TEAL, his = ev?.team ?? RED, wood = bowling ? null : more?.bat, hit = mine, field_ = his;
  if (vs?.team) {      // each side wears the shirt of the one who bats or bowls. The plain teal one means nothing was picked: then it is the colour of the team
    const T = vs.team, of = q => worn(T.who.find(w => w.p === q)?.wear), own = (w, k) => w.shirt && w.shirt.id !== 'teal' ? w.shirt : [TEAL, RED][k], a = of(T.bat), b = of(T.bowl);
    hit = own(a, vs.I.side); field_ = own(b, 1 - vs.I.side); if (hit === field_) field_ = [TEAL, RED][1 - vs.I.side]; wood = a.bat;
  } else {
    if (vs) { const w = worn(vs.go.wear?.[1 - vs.i]); if (w.shirt && w.shirt.id !== 'teal' && w.shirt !== mine) his = w.shirt; if (bowling) wood = w.bat; }
    [hit, field_] = bowling ? [his, mine] : [mine, his];
  }
  if (PLACE?.whites) { hit = WHITES[bowling ? 1 : 0]; field_ = WHITES[bowling ? 0 : 1]; }
  for (const p of all) {
    const k = p.o.bat ? hit : field_, u = p.mBody.uniforms.pal.value; ['shirt', 'trim', 'shorts'].forEach((n, i) => { u[i + 1] = rgb(k[n]); });
    if (k.cap) { const c = rgb(k.cap); p.whites.value.set(c.x, c.y, c.z, 1); u[4] = u[5] = rgb('#fffdf6'); }
    p.wear(k.art && cloth(k), p.o.bat && wood?.art && cloth(wood)); if (p.o.bat) ['wood', 'gripc', 'sticker'].forEach((n, i) => { u[13 + i] = rgb(wood?.[n] ?? ['#e9bf7c', '#d8412f', '#d8412f'][i]); });
  }
}
// a match of the player's own: any target up to 1,000 and up to 50 overs. It is kept after every ball, so a long one can be left and finished later
const MOST = 1000, LONG = 50, overS = n => `${n} over${n === 1 ? '' : 's'}`, own = () => { const o = store.get('own', null) ?? {}; return { on: o.on === true, t: clamp(o.t | 0 || 60, 1, MOST), o: clamp(o.o | 0 || 5, 1, LONG) }; };
const going = () => { const g = store.get('going', null); return g && g.own && g.balls < g.total && g.wk < g.wkts && g.runs < g.target ? g : null; };
const KEEP = ['runs', 'wk', 'balls', 'on', 'target', 'total', 'wkts', 'level', 'own'], // saved as soon as a ball counts (r = its result, not yet added to m), so leaving during the scene can't undo it
  keep = r => { if (!m.own || vs) return; const g = { ...Object.fromEntries(KEEP.map(k => [k, m[k]])), b: bowling, intl, ground: GROUND }; if (r) { g.runs += r.wide ? 1 : r.runs; if (r.out) { if (++g.wk < g.wkts) g.on ^= 1; } else if (!r.wide && r.runs < 4 && r.runs & 1) g.on ^= 1; } store.set('going', g); };
let runs0 = 0;                                     // the all-time runs before this match, for the line on the home screen
function start(b = bowling, e = null, g = null) { runs0 = career().runs; $('note').hidden = true; if (pro) return startPro(g); ev = e; board.close?.(); more.close(); Object.assign(tally, { six: 0, four: 0, dot: 0 }); bowling = b === true; intl = RULES(); m.wkts = 3; spot0.x = spot0.y = 0; spots = bowling ? myField() : FIELDS[0].p; version(false); sent.length = 0; kits(); seen.length = 0; tgt.x = tgt.y = 0; setKnob(); m.level = store.get(bowling ? 'blevel' : 'level', 1); m.runs = m.wk = m.balls = 0; m.on = 0; m.total = 12; m.own = null; if (ev) m.level = ev.level; m.target = ev?.target ?? goal(bowling, m.level); if (g) { for (const k of KEEP) m[k] = g[k]; intl = g.intl; } else if (!ev && own().on) { const o = own(); m.own = { t: o.t, o: o.o }; m.target = o.t; m.total = o.o * 6; m.wkts = clamp(o.o + 1, 3, 10); } if (!ev) store.set('going', null); $('menu').classList.remove('show'); $('end').className = 'panel'; $('share').classList.remove('show'); document.body.classList.add('playing'); script = innings(); waiting = null; mode = 'ready'; if (!g) dispatchEvent(new Event('matchstart')); }

function startPro(saved) {
  ev = null; board.close?.(); more.close(); pro.drop(); if (saved) pro.resume(saved); intl = true; spot0.x = spot0.y = 0; bowling = false; store.set('going', null); $('menu').classList.remove('show'); $('end').className = 'panel'; $('share').classList.remove('show'); if (saved) document.body.classList.add('playing');
  script = match(); waiting = null; if (saved) mode = 'ready';
}

// ---------- frame
let rest = false;
function step(real) {
  const dt0 = Math.min(.05, real); clock += dt0; if (slowT > 0) { slowT -= dt0; if (slowT <= 0) slow = 1; } let dt = paused ? 0 : dt0 * slow; if (vs) dt = vsFrame(dt); dtG = dt; now += dt; world.time.value += dt;
  if (!paused) tickScript();
  { const r = mode === 'menu' || mode === 'end' || !document.body.classList.contains('playing') || $('paused').classList.contains('show'); if (r !== rest) document.body.classList.toggle('rest', rest = r); }       // the coffee button is there whenever nobody plays
  if (mode === 'bowl' && del) flyIn(); if (PRO()) film.take(dt);
  acc += dt; while (acc >= STEP) { acc -= STEP; if (B.live && (mode === 'play' || mode === 'after' || mode === 'past')) { if (FULL && mode === 'past') gather(); const y = B.v.y; const n = B.bounces; stepBall(B); if (B.bounces !== n) { play('bounce', clamp(-y / 8, .2, .8)); if (cam.position.distanceTo(B.p) < 40) dust(B.p.clone().setY(.02), .7, '196,190,110'); }
    if (HALL && mode === 'play' && B.hit && !ball0.dead && ball0.state === 'chase') { if (B.net !== netWas) { netWas = B.net; play('bounce', .9); if (B.net === 4) { ball0.res = { runs: 4, net: 4, at: B.p.clone() }; ball0.dead = true; } else bubble(B.p.clone(), `+${B.net}`, 'y', 1.1); } } else if (mode === 'play' && B.hit && !ball0.dead && ball0.state === 'chase') { const r = rad(B.p); if (r > R_LINE && B.bounces > 0 && !B.over) { ball0.res = { runs: 4, at: B.p.clone() }; ball0.dead = true; } else if (r > R_LINE && B.bounces === 0) B.over = true; if (B.over && r >= R_FENCE) { ball0.dead = true; if (B.p.y > FLAG_H && !intl) { ball0.res = { out: 'OVER THE FENCE', runs: 0 }; play('glass', 1, .55); } else ball0.res = { runs: 6 }; } else if (B.over && B.bounces > 0) { ball0.res = { runs: 6 }; ball0.dead = true; } }
    if (rad(B.p) > R_FENCE + 1.6 && B.p.y < 2.4 && !B.wall) { B.wall = true; B.v.x *= -.15; B.v.z *= -.15; dust(B.p.clone(), 1.5, '120,170,70'); } } }
  if (!B.hit) { B.over = false; B.wall = false; netWas = 0; }
  if (['ready', 'runup', 'bset', 'brun', 'bowl'].includes(mode)) { const p = striker(), x = RX + standX() - p.pos.x, z = RZ + standZ() - p.pos.z, d = Math.hypot(x, z), k = Math.min(1, dt * 11); if (d > .004) { p.pos.x += x * k; p.pos.z += z * k; p.y = Math.min(.05, d * .22); } else p.y = 0; }
  if (mode === 'bset') sideStep(dt); if (bowling && !vs) aiRun();
  if (walk && ['ready', 'runup', 'bset', 'brun', 'bowl'].includes(mode)) field.forEach((f, i) => { const h = home(i); if (go(f, h[0], h[1], 6.5, dt, striker().pos)) stand(f); });
  if (mode === 'play') { stepField(dt); } if (mode === 'play' || (mode === 'after' && run2.going)) stepRun(dt);
  if (mode === 'after') for (const f of reds) if (f.clip?.run) { f.sp = 0; f.play(M.ready, .25); }
  const danger = !intl && mode === 'play' && B.hit && B.bounces === 0 && B.p.y > FLAG_H - .5 && rad(B.p) > 18; W.flags.material.uniforms.warn.value = danger || (!intl && aiming() && aim.p > .8) ? 1 : 0;
  splitStep(paused ? 0 : dt0); camera(dt || (paused ? 0 : dt0)); seeBoards(dt0);
  for (const p of all) { p.detail(p === hero || p === mate || cam.position.distanceTo(p.pos) < 9 || (split.k && bat.includes(p)) || mode === 'menu'); p.soft = p.clip && (p.clip.run || p.clip.loop) ? 24 : 0; p.update(dt); }
  if (B.held) { B.held.bone('handR', B.p, HANDR); } B.spin && W.ball.rotateX(dt * (B.live ? 14 : 0));
  W.setBall(B.p, cam, B.live); W.ball.visible = W.blob.visible = !hero && mode !== 'menu' && mode !== 'review'; W.trail.material.uniforms.k.value = B.live && !hero ? 1 : 0; W.stumps.forEach(s => s.step(dt)); W.folk.busyPitch = ['runup', 'bset', 'brun', 'bowl', 'play', 'after', 'dog'].includes(mode); W.folk.step(dt, B.p, mode === 'play' && B.hit); if (LUNA) { W.eye = cam; W.blob.visible = false; } W.tick(dt); road?.tick(dt); W.faceCards(cam);
  const pu = W.blades.material.uniforms.push.value; [striker(), bowler, ball0.chase?.f, B].forEach((q, i) => { const o = q?.pos || q?.p; if (o) pu[i].set(o.x, o.z, q === B ? (B.p.y < .3 ? .8 : 0) : 1); });
  // aiming arrow and bounce marker
  const au = W.aim.material.uniforms; au.a.value += ((aiming() ? 1 : 0) - au.a.value) * (1 - Math.exp(-dt0 * 12)); au.p.value += (aim.p - au.p.value) * .3; W.aim.position.set(0, .03, -1.5); let d = -aim.a - W.aim.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); W.aim.rotation.y += d * .35; padText(); W.aim.scale.set(.85, 1, 3.6);
  const su = W.spot.material.uniforms; su.a.value = (mode === 'bowl' && del && now < del.t1 + .15) || mode === 'bset' || mode === 'brun' ? 1 : 0; if (mode === 'bset' || mode === 'brun') { W.spot.position.x = spotX(); W.spot.position.z = spotZ(); W.spot.scale.set(1.5, 3.4, 1); su.t.value = .5 + .5 * Math.sin(clock * 5); } W.leaves.material.uniforms.c.value.copy(cam.position);
  for (const b of [...bubs]) b.step(dt0); drawFx(dt0); radar();
}
const aiming = () => !bowling && (mode === 'ready' || mode === 'runup' || mode === 'bowl');
let acc = 0, paused = false, netWas = 0;
Player.px.value = .0011;
function draw() { R.info.autoReset = false; R.info.reset();
  Player.px.value = .0030 * Math.tan(cam.fov * Math.PI / 360) * (hero ? .85 : 1) * (700 / Math.max(500, vh)) ** .3;
  if (!hero && split.k) {
    const both = (T, h, u) => { T.scissorTest = true; for (const [c, q] of [[cam, P1], [cam2, P2]]) { if (q[2] < 2 || q[3] < 2) continue; Player.px.value = .0030 * Math.tan(c.fov * Math.PI / 360) * (700 / Math.max(500, vh)) ** .3 * Math.min(1.7, vh / q[3]) * .85; if (c === cam2) W.faceCards(cam2); T.viewport.set(q[0] * u, (vh - q[1] - q[3]) * u, q[2] * u, q[3] * u); T.scissor.copy(T.viewport); T.on(); R.render(S, c); } T.scissorTest = false; T.viewport.set(0, 0, vw * u, vh * u); T.on(); };
    if (post) { post.focus.set(60, .4); post.render(S, cam, full => { full.on = () => R.setRenderTarget(full); both(full, vh, full.width / vw); }); }
    else both({ viewport: new THREE.Vector4(), scissor: new THREE.Vector4(), on() { R.setScissorTest(this.scissorTest); R.setViewport(this.viewport); R.setScissor(this.scissor); } }, vh, 1);
    return;
  }
  if (post) { if (hero) post.focus.set(Math.max(1, cam.position.distanceTo(hero.pos)), .9); else post.focus.set(60, .4); post.render(S, cam); return; }
  if (!hero || LUNA) { R.render(S, cam); return; }
  // close-up: world goes soft behind, the player stays sharp
  hero.group.visible = false; if (mate) mate.group.visible = false; W.leaves.visible = false; R.setRenderTarget(rtA); R.clear(); R.render(S, cam);
  for (let i = 0; i < 2; i++) { blurM.uniforms.last.value = 0; blurM.uniforms.t.value = rtA.texture; blurM.uniforms.d.value.set((1 + i) / rtA.width * .9, 0); R.setRenderTarget(rtB); R.render(blurS, blurC); blurM.uniforms.t.value = rtB.texture; blurM.uniforms.d.value.set(0, (1 + i) / rtA.height * .9); R.setRenderTarget(rtA); R.render(blurS, blurC); }
  R.setRenderTarget(null); blurM.uniforms.last.value = 1; blurM.uniforms.t.value = rtA.texture; R.render(blurS, blurC); hero.group.visible = W.leaves.visible = true; if (mate) mate.group.visible = true;
  const vis = all.map(p => p.group.visible); all.forEach(p => p.group.visible = p === hero || p === mate); R.autoClear = false; R.clearDepth(); cam.layers.set(1); R.render(S, cam); cam.layers.set(0); R.autoClear = true; all.forEach((p, i) => p.group.visible = vis[i]);
}
W.leaves.layers.enable(1);

// ---------- score, map and controls
function hud() { if (OWN && PRO() && !pro.done()) PLACE.show = pro.board(); else if (OWN && !PRO()) PLACE.show = null; W.score?.(m.runs, m.wk, isFinite(m.target) ? m.target : '-'); const f = (id, v) => { const e = $(id); if (e.textContent !== String(v)) { e.textContent = v; e.parentElement.classList.remove('flip'); void e.offsetWidth; e.parentElement.classList.add('flip'); } }; $('runs').parentElement.classList.toggle('long', PRO() && !HALL && m.runs > 99); f('runs', PRO() ? HALL ? pro.shown(m.runs) : `${m.runs}/${m.wk}` : m.runs); f('tgt', isFinite(m.target) ? m.target : '-'); const n = Math.max(0, m.target - m.runs), l = m.total - m.balls; $('need').textContent = vs?.team ? teamNeed(n, l) : vs ? (isFinite(n) ? (n ? `${bowling ? friend() + ' needs' : 'Need'} ${n} off ${l}` : bowling ? friend() + ' won' : 'Won it!') : `${bowling ? friend() + ' bats' : 'You bat'}, ${l} left`) : bowling ? (n ? `They need ${n} off ${l}` : 'They won') : n ? `Need ${n} off ${l}` : 'Won it!'; $('who').textContent = bowling ? 'Bat' : 'You'; $('wk').innerHTML = vs?.team?.format === 'all' ? '' : Array.from({ length: m.wkts }, (_, i) => `<i class="${i < m.wkts - m.wk ? '' : 'gone'}"></i>`).join(''); $('wk').setAttribute('aria-label', `${m.wkts - m.wk} wickets left`); }
const rx = $('map').getContext('2d');
function radar() { const s = 88; rx.setTransform(2, 0, 0, 2, 0, 0); rx.clearRect(0, 0, s, s); const X = x => s / 2 + (x - C0.x) / R_LINE * 38, Y = z => s / 2 + (z - C0.z) / R_LINE * 38; rx.fillStyle = '#1f3f52'; rx.beginPath(); rx.arc(s / 2, s / 2, 42, 0, 7); rx.fill(); rx.strokeStyle = 'rgba(255,244,220,.75)'; rx.lineWidth = 1.5; rx.beginPath(); if (PLACE?.box) { const b = PLACE.box; rx.rect(X(-b.x), Y(b.z0), X(b.x) - X(-b.x), Y(b.z1) - Y(b.z0)); } else rx.arc(s / 2, s / 2, 38, 0, 7); rx.stroke(); rx.fillStyle = 'rgba(226,178,110,.8)'; rx.fillRect(s / 2 - 2, Y(-17), 4, Y(0) - Y(-17));
  if (aiming()) { rx.fillStyle = !intl && aim.p > .8 ? 'rgba(238,60,40,.55)' : 'rgba(255,207,46,.45)'; const a = aim.a - Math.PI / 2, y = Y(-1.2); rx.beginPath(); rx.moveTo(s / 2, y); rx.arc(s / 2, y, 14 + 46 * aim.p, a - .13, a + .13); rx.fill(); }
  const dot = (p, c, r) => { rx.fillStyle = c; rx.beginPath(); rx.arc(clamp(X(p.x), 3, s - 3), clamp(Y(p.z), 3, s - 3), r, 0, 7); rx.fill(); }; for (const f of reds) dot(f.pos, '#ff5a3c', 3); for (const b of bat) dot(b.pos, '#35d6c9', 3); dot(B.p, '#fff', 2.2); }
const SETS = { shot: [['smash', 'Smash', 'big y'], ['drive', 'Drive', 'mid t'], ['tap', 'Tap', 'sm'], ['trick', 'Heli', 'sm2 p']], run: [['run', 'Run', 'big y'], ['back', 'Back', 'mid r']], ball: [['fast', 'Fast', 'big y'], ['off', 'Off<br>spin', 'mid t'], ['leg', 'Leg<br>spin', 'sm'], ['slow', 'Slower', 'sm2 p']], rel: [['rel', 'Bowl!', 'big y']], none: [],
  seam: [['inn', 'In<br>swing', 'big y'], ['out', 'Out<br>swing', 'mid t'], ['york', 'Yor<br>ker', 'sm'], ['bounce', 'Bouncer', 'sm2 p long']], spin: [['off', 'Off<br>spin', 'big y'], ['leg', 'Leg<br>spin', 'mid t'], ['goog', 'Googly', 'sm long'], ['slide', 'Slider', 'sm2 p']] }; let cur = '';
function buttons() { tapSign?.(); const k = bowling ? (mode === 'bset' ? PRO() ? pro.bowler().type === 'fast' ? 'seam' : 'spin' : 'ball' : mode === 'brun' ? 'rel' : 'none') : mode === 'play' ? 'run' : aiming() ? 'shot' : 'none'; $('stick').classList.toggle('hid', !['shot', 'ball', 'seam', 'spin'].includes(k)); standShow(); if (pro) { pro.mode = mode; pro.see = spot0.x || spot0.y ? standName().toLowerCase() : ''; pro.draw(); } if (k === cur) return; cur = k; $('pad').classList.toggle('six', !!TOUCH && k === 'shot'); $('pad').innerHTML = (TOUCH && k === 'shot' ? TOUCH.pad : SETS[k]).map(([id, t, c]) => `<button class="${c}" data-a="${id}"><b>${t}</b></button>`).join(''); }
// the four arrows above the stick; the bowler reads where the batter stands instead
function standShow() {
  $('fldB').classList.toggle('on', bowling && mode === 'bset' && !older && !HALL); sideShow(bowling && mode === 'bset' && canRound(), rw);
  const e = $('stand'), hit = !bowling && aiming(), see = bowling && (mode === 'bset' || mode === 'brun') && (spot0.x || spot0.y);
  e.className = 'game' + (hit ? ' on' : see ? ' on tell' : '') + (mode === 'bowl' ? ' dim' : ''); $('standT').textContent = see ? `Batter: ${standName().toLowerCase()}` : '';
  for (const b of e.querySelectorAll('button')) { const [x, y] = b.value.split(',').map(Number); b.classList.toggle('end', x ? spot0.x === x : spot0.y === y); }
}
$('stand').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); unlock(); buzz(8); moveStand(...b.value.split(',').map(Number)); });
$('stand').addEventListener('keydown', e => { const b = e.target.closest('button'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); moveStand(...b.value.split(',').map(Number)); } });
function padText() { const set = (id, t, dim) => { const b = $('pad').querySelector(`[data-a="${id}"]`); if (!b) return; const e = b.firstChild; if (e.textContent !== t) e.textContent = t; b.classList.toggle('dimb', !!dim); };
  if (cur === 'shot') TOUCH ? TOUCH.text((id, t) => { set(id, t); $('pad').querySelector(`[data-a="${id}"]`)?.classList.toggle('long', t.length > 6); }, aim.a) : set('trick', trick(aim.a)[1]); else if (cur === 'run') { const g = run2.going; set('run', g ? 'Sprint' : run2.n ? 'Run ' + (run2.n + 1) : 'Run', !g && (now < run2.lock || ball0.wait)); set('back', g && left2() < LEN * .45 ? 'Dive' : 'Back', !g || run2.dive); } }
const act = a => { if (bowling) { if (mode === 'brun') letGo(); else if (KINDS[a]) pickBall(a); return; } if (a === 'run' || a === 'back') runCall(a); else if (TOUCH ? TOUCH.pad.some(q => q[0] === a) : ['smash', 'drive', 'tap', 'trick'].includes(a)) swing(a); };
$('pad').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); unlock(); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 160); buzz(8); act(b.dataset.a); });
$('pad').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const b = e.target.closest('button'); if (b) { e.preventDefault(); e.stopPropagation(); act(b.dataset.a); } } });
const stick = $('stick'), knob = $('knob'); let sid = null, so = [0, 0];
function setKnob() { if (bowling) { const r = stick.clientWidth * .36; knob.style.transform = `translate(${tgt.x * r}px,${-tgt.y * r}px)`; stick.classList.remove('hot'); return; } const r = stick.clientWidth * .36; knob.style.transform = `translate(${Math.sin(aim.a) * r * aim.p}px,${-Math.cos(aim.a) * r * aim.p}px)`; stick.classList.toggle('hot', !intl && aim.p > .8); }
const zone = $('zone');
zone.addEventListener('pointerdown', e => { unlock(); if (sid !== null) return; e.preventDefault(); skip = true; sid = e.pointerId; zone.setPointerCapture(sid); const b = stick.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; so = Math.hypot(e.clientX - x, e.clientY - y) < b.width * .75 ? [x, y] : [e.clientX, e.clientY]; aimAt(e); });     // the stick stays in its corner; a thumb that lands elsewhere still steers it
function aimAt(e) { const dx = e.clientX - so[0], dy = e.clientY - so[1], d = Math.hypot(dx, dy), r = stick.clientWidth * .42; if (d < 7) return; if (bowling) { const k = Math.min(1, d / r) / d; tgt.x = dx * k; tgt.y = -dy * k; setKnob(); return; } aim.a = Math.atan2(dx, -dy); aim.p = clamp(d / r, .1, 1); setKnob(); }
zone.addEventListener('pointermove', e => { if (e.pointerId === sid) aimAt(e); });
for (const t of ['pointerup', 'pointercancel']) zone.addEventListener(t, e => { if (e.pointerId === sid) sid = null; });
const keys = {}; addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey || e.target.tagName === 'INPUT') return; keys[e.key] = 1; const _ = e.key.toLowerCase() === 'g' && openField() || e.key.toLowerCase() === 'o' && bowling && mode === 'bset' && document.querySelector(`#rwB [value="${1 - rw}"]`).click(), w = { j: [-1, 0], l: [1, 0], i: [0, 1], k: [0, -1] }[e.key.toLowerCase()]; if (w && document.body.classList.contains('playing')) moveStand(...w); const k = { ' ': 'smash', d: 'drive', D: 'drive', s: 'tap', S: 'tap', f: 'trick', F: 'trick', r: 'run', R: 'run', b: 'back', B: 'back', a: TOUCH && 'cross', A: TOUCH && 'cross', x: TOUCH && 'last', X: TOUCH && 'last' }[e.key]; if (k && document.body.classList.contains('playing')) { e.preventDefault(); unlock(); skip = true; act(bowling ? PRO() ? SETS[pro.bowler().type === 'fast' ? 'seam' : 'spin'][['smash', 'drive', 'tap', 'trick'].indexOf(k)]?.[0] : { smash: 'fast', drive: 'off', tap: 'leg', trick: 'slow' }[k] : k === 'smash' && mode === 'play' ? 'run' : TOUCH && k !== 'run' && k !== 'back' ? TOUCH.pad[TOUCH.keys[k]][0] : k); } if (e.key.startsWith('Arrow') && e.target.tagName !== 'INPUT') e.preventDefault(); }); addEventListener('keyup', e => delete keys[e.key]);
function keyAim(dt) { const x = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), y = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0); if ((x || y) && bowling) { if (mode === 'bset') { tgt.x = clamp(tgt.x + x * dt * 1.3, -1, 1); tgt.y = clamp(tgt.y + y * dt * 1.3, -1, 1); setKnob(); } } else if (x || y) { aim.a = clamp(aim.a + x * dt * 2.2, -3.1, 3.1); aim.p = clamp(aim.p + y * dt * .9, .1, 1); setKnob(); } }
$('fx').addEventListener('pointerdown', () => { skip = true; unlock(); });
const HINT = $('hint').innerHTML; if (TOUCH) $('keysT').textContent = $('keysT').textContent.replace('Space, D, S and F play the four buttons', 'Space, D, S, F, X and A play the six shots'); $('shareGo').onclick = () => shareSheet(brag); $('shareX').onclick = () => { play('tap'); $('share').classList.remove('show'); }; $('home').onclick = () => { play('tap'); goHome(true); }; $('again').onclick = async () => { unlock(); play('tap'); if (vs) { $('again').disabled = true; $('again').textContent = 'Asked!'; $('endS').textContent = `Waiting for ${friend()}...`; vs.line.send({ t: 'again' }); return; } if (ev?.kind === 'cup') { const e = more.cup(); start(e.bowl, e); } else if (ev) start(ev.bowl, ev); else start(); };
// used by the phone app only: six more balls after a close loss
window.cricket = { more() { if (mode !== 'end') return; m.total += 6; $('end').className = 'panel'; $('share').classList.remove('show'); document.body.classList.add('playing'); setup(); hud(); script = innings(); waiting = null; mode = 'ready'; toast('One more over, Mum!', 'good'); }, hush, tap: () => play('tap') };
const snB = $('snd'); const showSnd = () => { snB.setAttribute('aria-pressed', snd.on); snB.classList.toggle('off', !snd.on); }; snB.onclick = () => { unlock(); mute(snd.on); store.set('mute', !snd.on); play('tap'); showSnd(); way?.redraw(); }; if (store.get('mute', false)) mute(true); showSnd();
addEventListener('pointerdown', () => { if (vs?.team && !vs.watch && clock > vs.here) { vs.here = clock + 8; vs.line.send({ t: 'here' }); } }, true);
$('pause').onclick = () => { if (vs) { $('pauT').textContent = 'Leave?'; $('resume').textContent = 'Keep playing'; $('quit').textContent = 'Quit match'; $('paused').classList.toggle('show'); play('tap'); return; } $('pauT').textContent = 'Paused'; $('resume').textContent = 'Resume'; $('quit').textContent = OWN === 'test' ? 'Save and quit' : 'Quit match'; way.redraw(); paused = !paused; $('paused').classList.toggle('show', paused); play('tap'); }; $('resume').onclick = () => { paused = false; $('paused').classList.remove('show'); unlock(); };
const aboutOff = about({ name: 'Village Cricket', tap() { unlock(); play('tap'); }, brands: 'Boards around the ground, a shirt in your colours or a cup in your name.' });
$('toMain').onclick = () => { play('tap'); if (parent !== window) parent.postMessage('village:home', '*'); else location.href = './'; };
if (pro) $('chgB').onclick = () => { if (mode !== 'bset') return; unlock(); play('tap'); pro.change(() => { const was = bowler, p = was.pos.clone(); takeBall(pro.bowler().p); if (bowler !== was) { was.pos.copy(bowler.pos); was.yaw = was.face(0, 0); was.play(M.ready, .1); bowler.pos.copy(p); bowler.yaw = 0; bowler.play(M.idle, .1); B.held = bowler; } cur = ''; buttons(); }); };
$('quit').onclick = () => { play('tap'); paused = false; $('paused').classList.remove('show'); goHome(true); };
document.addEventListener('visibilitychange', () => { hush(document.hidden); if (document.hidden && !vs && document.body.classList.contains('playing') && script) { paused = true; $('paused').classList.add('show'); } });
document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
APP?.App?.addListener('backButton', () => { if (full.close() || fieldUI.close() || pro?.close()) return; if (aboutOff() || more.close() || board.close?.()) return; for (const i of ['soc', 'duo', 'crew']) if ($(i).classList.contains('show')) return $({ soc: 'socX', duo: 'dX', crew: 'cX' }[i]).click(); if ($('toss')?.classList.contains('show')) return $('toss').querySelector('[value=x]').click(); if (way.back()) return; if ($('end').classList.contains('show') || paused) { paused = false; $('paused').classList.remove('show'); goHome(true); } else if (document.body.classList.contains('playing')) $('pause').click(); else APP.App.exitApp(); });
// leaving a match: always the same clean home screen, and every choice for a match starts again. Only an unfinished Test is kept, and what belongs to the player: name, runs, shirts, sounds.
// tell: a line on the home screen about the match that was left
function goHome(tell) {
  const got = career().runs - runs0, n = !tell ? '' : `${OWN === 'test' && pro.saved() ? 'Your Test is saved.' : 'Match over.'} ${got > 0 ? `${some(got, 'run', 'runs')} added to your all-time score.` : 'Your all-time score is safe.'}`;
  store.set('going', null); store.set('pro', null); store.set('indoor', null); forget(store); runs0 = career().runs;
  if (GROUND !== 'village') { leaveVs(); return load('village', 'home', n); } menu(); showRules(); note(n);
}
const note = n => { $('note').textContent = n || ''; $('note').hidden = !n; };
// closing the friends' sheets: back to the ground when they were still choosing, home otherwise
function homeAgain() { if (way.friends) { if (mode !== 'menu') menu(); way.grounds('friends'); } else goHome(); }
function menu() { full.close(); leaveVs(); ev = null; rw = mine = 0; if (pro) { pro.drop(); pitchLook(null); pro.shut?.(); ownAct = null; for (const i of ['toss', 'chg', 'sum', 'ask', 'lbw', 'tape']) $(i).classList.remove('show'); document.body.classList.remove('film'); bat.splice(0, 2, bodies[0], bodies[1]); seeBats(); B.wind = null; } toastOff(); intl = RULES(); spot0.x = spot0.y = 0; bowling = false; kits(); script = null; unban(); wipe(false); setup(); mode = 'menu'; buttons(); document.body.classList.remove('playing'); $('end').className = 'panel'; $('share').classList.remove('show'); $('menu').classList.add('show'); way?.home(); newBest = false; showCareer(); more.draw(); board.sync(); const p = striker(); p.pos.set(.18, 0, -5.4); p.yaw = -.12; p.look = null; p.play(M.lean, 0); p.expr.value = 1; const o = other(); o.pos.set(1.15, 0, -6.4); o.yaw = -.2; o.play(M.idle, 0); o.expr.value = 1; o.look = null; camera(9); }
// village or international rules: one choice, shown on the menu and when making a match with a friend
function showRules() { const i = RULES(); document.body.classList.toggle('intl', i); for (const b of document.querySelectorAll('.rl button')) b.setAttribute('aria-pressed', (b.value === 'international') === i); }
for (const b of document.querySelectorAll('.rl button')) b.onclick = () => { unlock(); play('tap'); store.set('rules', b.value); showRules(); if (mode === 'menu') { intl = RULES(); W.flags.visible = !intl; } };
const fieldUI = fielding({ get: () => spots, tap() { unlock(); play('tap'); }, hard: !!GROUND && GROUND !== 'village' && GROUND !== 'school' && !FULL,
  set(f) { setField(f); store.set(SAVED, spots); clearTimeout(this.t); if (vs) this.t = setTimeout(() => vs && bowling && tell('fd', { f: spots }), 250); }, done() { $('fldB').focus({ preventScroll: true }); } });
const openField = () => { if (bowling && mode === 'bset' && !older && !HALL) { unlock(); play('tap'); fieldUI.open(); } }; $('fldB').onclick = openField; $('map').addEventListener('click', openField);
showRules();
const pals = friends({ rules: () => RULES() ? 'international' : 'village', play, unlock, sys, home: homeAgain, crew: (lobby = team({ photo: () => vs?.photo, play, unlock, sys, store, ground: GROUND, rules: () => RULES() ? 'international' : 'village', home: homeAgain, begin: beginTeam, message: fromTeam, visit: goTo })), message: fromFriend, begin: beginVs, ground: GROUND, visit: goTo });
if (able()) dressed.voice = voice({ duck, tap() { unlock(); play('tap'); }, say(t) { talk(t); clearTimeout(talkT); talkT = setTimeout(() => $('talk').className = '', 4500); } });
function goTo(place, query) { try { sessionStorage.setItem('lostball.visit', place); } catch { /* private mode */ } $('load').classList.remove('gone'); location.replace(location.pathname + query); }
board = leaderboard({ play, unlock, store: { ...store, name: () => { try { return localStorage.getItem('lostball.name') ?? ''; } catch { return ''; } } }, bank: { get: career, put(c) { mem = { ...career(), ...c }; store.set('career', mem); } }, changed: showCareer, app: EXTRAS });
more = extras({ play, unlock, store, career, start: e => start(e.bowl, e), dress: kits }); dressed.wear = () => more.wear;
way = journey({ store, ground: GROUND, tap() { unlock(); play('tap'); }, quiet: calmStreet, goal: b => goal(b, store.get(b ? 'blevel' : 'level', 1)), rules: RULES, showRules, leave: () => goHome(), friends: big => (big ? lobby : pals).first(),
  sound: { get on() { return snd.on; }, flip() { mute(snd.on); store.set('mute', !snd.on); showSnd(); } }, shake: { can: CANBUZZ, get on() { return CANBUZZ && !store.get('still', false); }, flip() { store.set('still', !store.get('still', false)); buzz(40); } }, start(b, want) { if (pro) pro.want = want; start(b); }, resume() { if (pro) { const q = pro.saved(); if (q) return start(false, null, q); } else { const g = going(); if (g) { start(g.b, null, g); toast('Back to your match', 'good'); return; } } way.home(); } });
// the menu fits a short screen
{ const menu = $('menu'), bot = menu.querySelector('.bot'), title = menu.querySelector('h1'); let was = '';
  const over = () => bot.getBoundingClientRect().bottom > innerHeight - 10 || title.getBoundingClientRect().top < 2 || innerWidth < innerHeight && title.getBoundingClientRect().bottom > ($('note').hidden ? bot : $('note')).getBoundingClientRect().top;
  const fit = () => { if (!menu.classList.contains('show')) return; const now = `${innerWidth} ${innerHeight} ${bot.children.length} ${$('goOns').children.length} ${$('note').hidden} ${document.body.className}`; if (now === was) return; was = now; for (let k = 1; k >= .7; k -= .02) { bot.style.zoom = title.style.zoom = k === 1 ? '' : k; if (!over()) return; } };
  addEventListener('resize', () => setTimeout(fit, 60)); menu.addEventListener('click', () => setTimeout(fit, 0)); new MutationObserver(fit).observe(menu, { attributes: true, attributeFilter: ['class'], subtree: true, childList: true }); document.fonts?.ready.then(() => { was = ''; fit(); }); }
if (!HOP.s || HOP.s === 'home') forget(store); showRules();
setKnob(); menu(); $('load').classList.add('gone'); $('bar').style.width = '100%'; if (HOP.n) note(HOP.n); if (!VISIT && !/[?&]room\b/.test(location.search)) way.begin();
// the app: a score sent over from the website, or the question about one on the first visit
if (EXTRAS && board.on) { const c = new URLSearchParams(location.search).get('score'); if (c) history.replaceState(null, '', location.pathname); if (c || !/[?&](room|duo)\b/.test(location.search)) setTimeout(() => { if (mode === 'menu' && !document.querySelector('.panel.show:not(#menu)')) board.hello(c); }, 500); }

if (window.TEST) Object.assign(window, { G: { get voice() { return dressed.voice; }, tune(p, r, e = EASE) { PACE = p; REACT = r; EASE = e; }, fieldUI, way, setField, launch, aimed, aiField, get spots() { return spots; }, get older() { return older; }, version, get field() { return field; }, get reds() { return reds; }, split, cam2, ballEta, youEta, left2, safe, callRun, callBack, party, m, aim, B, W, all, bat, run2, ball0, shot, C, cam, M, start, step, draw, swing, act, THREE, setup, closeup, cutTo, dog() { dogNow = true; }, paan() { paanNow = true; }, get bread() { return paan || road; }, tgt, ai, del2, spot0, moveStand, setStand, feel, get intl() { return intl; }, askShare, get ev() { return ev; }, tally, get more() { return more; }, pickBall, letGo, store, get bowling() { return bowling; }, get mode() { return mode; }, pro, film, KINDS, get bowler() { return bowler; }, legBefore, replayPath, shape, get del() { return del; }, get rw() { return rw; }, set rw(v) { rw = mine = v; }, eyes, bowlBall, get now() { return now; }, get res() { return ball0.res; }, get script() { return script; }, get vs() { return vs; }, HANDR, skip() { skip = true; }, info: () => R.info.render, grab() { draw(); const c = document.createElement('canvas'); c.width = vw; c.height = vh; const x = c.getContext('2d'); x.drawImage(R.domElement, 0, 0, vw, vh); x.drawImage($('fx'), 0, 0, vw, vh); return c.toDataURL('image/jpeg', .9); } }, ready: 1 });
else { let last = performance.now(), slowF = 0, n = 0; R.setAnimationLoop(t => { const dt = Math.max(0, (t - last) / 1000); last = t; keyAim(Math.min(.05, dt)); step(dt); draw(); if (++n > 60 && dt < .2) { slowF += ((dt > .022 ? 1 : 0) - slowF) * .02; if (slowF > .6 && (post || quality > .55)) { if (post && quality < .9) post = null; else quality -= .15; slowF = 0; n = 0; size(); } } }); }
