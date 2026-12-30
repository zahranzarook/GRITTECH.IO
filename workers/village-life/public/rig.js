// Players: toon-shaded skinned meshes posed every frame by inverse kinematics.
// A pose is a flat list of numbers (where the hips, hands, feet and bat should be), so any two moves can be blended.
import * as THREE from './three.module.min.js';
import DATA from './chars.js';
import FOLK from './folkdata.js';
Object.assign(DATA.geo, FOLK);

export const BONES = DATA.bones.map(b => b[0]);
const BI = Object.fromEntries(BONES.map((n, i) => [n, i]));
const REST = DATA.bones.map(b => new THREE.Vector3(...b[2]));
const NB = BONES.length;

// ---------- geometry
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const GEO = {}; const GEO_HAS = n => n in DATA.geo || n === 'frock_lo';
// The village frock: the blouse of the neighbour, her skirt cut below the knee and made wide, and the bare legs of a player.
function frock(lo) {
  const g = new THREE.BufferGeometry(), N = ['position', 'normal', 'mat', 'si', 'sw'], out = N.map(() => []), idx = [];
  for (const [n, legs] of [['f_aunty', 0], ['body', 1]]) {
    const s = geo(n + lo), A = N.map(k => s.attributes[k]), p = A[0], m = A[2], at = new Map(), ok = i => { const low = p.getY(i) < .80 && Math.abs(p.getX(i)) < .30 && [0, 4, 5, 6].includes(m.getX(i)); return legs ? low : !low && m.getX(i) !== 7; };
    const put = i => { if (!at.has(i)) { at.set(i, out[2].length); A.forEach((a, k) => { for (let j = 0; j < a.itemSize; j++) out[k].push(a.array[i * a.itemSize + j]); }); if (!legs && [1, 3].includes(m.getX(i)) && Math.abs(p.getX(i)) < .24) { const o = out[0], q = o.length - 3, d = (o[q + 1] - .97) / .13, w = 1 - .15 * Math.exp(-d * d); o[q] *= w; o[q + 2] *= w; } if (m.getX(i) === 3) { const o = out[0], q = o.length - 3, x = o[q], y = o[q + 1], z = o[q + 2], t = Math.max(0, Math.min(1, (.94 - y) / .81)), f = 1 + .62 * t + .07 * t * Math.sin(9 * Math.atan2(x, z)); o[q] = x * f; o[q + 1] = .94 - (.94 - y) * .62; o[q + 2] = z * f; } } return at.get(i); };
    const I = s.index.array; for (let i = 0; i < I.length; i += 3) if (ok(I[i]) && ok(I[i + 1]) && ok(I[i + 2])) idx.push(put(I[i]), put(I[i + 1]), put(I[i + 2]));
  }
  N.forEach((k, i) => { const a = geo('body').attributes[k]; g.setAttribute(k, new THREE.BufferAttribute(new a.array.constructor(out[i]), a.itemSize, a.normalized)); }); g.setIndex(idx); return g;
}
function geo(name) {
  if (GEO[name]) return GEO[name];
  if (name.startsWith('frock')) return GEO[name] = frock(name.slice(5));
  const d = DATA.geo[name], g = new THREE.BufferGeometry();
  const p16 = new Int16Array(bytes(d.p).buffer), p = new Float32Array(p16.length);
  for (let i = 0; i < p.length; i++) p[i] = p16[i] / (d.k || 16000);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(d.N).buffer), 3, true));
  g.setAttribute('mat', new THREE.BufferAttribute(Float32Array.from(bytes(d.m)), 1));
  g.setAttribute('si', new THREE.BufferAttribute(Float32Array.from(bytes(d.si)), 4));
  g.setAttribute('sw', new THREE.BufferAttribute(bytes(d.sw), 4, true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(d.i).buffer), 1));
  return GEO[name] = g;
}

// ---------- shaders
const SKIN = `
attribute float mat; attribute vec4 si; attribute vec4 sw; uniform vec4 whites;
vec3 cloth(vec3 p,vec3 n){ if(whites.w>.5&&(mat<.5||abs(mat-4.)<.5)){ float x=abs(p.x); if(p.y<.66&&x<.3) p+=vec3(n.x,n.y*.3,n.z)*mix(.030,.036,smoothstep(.05,.6,p.y)); else if(p.y>.97&&x>.2&&x<.44) p+=n*.014; } return p; }
uniform mat4 bones[${NB}];
mat4 skin(){ mat4 b=bones[int(si.x)]*sw.x+bones[int(si.y)]*sw.y+bones[int(si.z)]*sw.z+bones[int(si.w)]*sw.w;
#ifdef USE_INSTANCING
 b=instanceMatrix*b;
#endif
 return b; }`;
export const world = {            // shared by everything in the scene
  sun: { value: new THREE.Vector3(-.66, .70, .20).normalize() },
  shade: { value: null },         // tree-shade map of the ground, red = sunlight
  shadeBox: { value: new THREE.Vector4(-40, -48, 80, 80) },
  time: { value: 0 }, sunlit: { value: 1 },
};
const bodyV = `${SKIN}
varying vec3 vN; varying vec3 vR; varying vec3 vW; varying float vM; varying vec3 vRN;
void main(){ mat4 m=skin(); vec4 w=m*vec4(cloth(position,normal),1.); vR=position; vRN=normal; vM=mat; vN=normalize(mat3(m)*normal); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const bodyF = `
precision highp float;
uniform vec3 pal[16]; uniform sampler2D face; uniform float expr; uniform vec3 sun; uniform sampler2D shade; uniform vec4 shadeBox; uniform float sunlit; uniform float flash; uniform sampler2D kitS,kitB; uniform vec2 kitOn; uniform vec4 whites; uniform float bloom;
varying vec3 vN; varying vec3 vR; varying vec3 vW; varying float vM; varying vec3 vRN;
float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
  int m=int(vM+.5); vec3 c=pal[m];
  // a shirt or bat with a picture: laid on from the front and from behind, in the pose the model was made in
  if(kitOn.x>.5&&(m==1||m==2)&&vR.y<1.485) c=mix(c,texture2D(kitS,vec2(.5+(vRN.z<0.?-1.:1.)*vR.x/.67,(vR.y-.855)/.622-max(0.,abs(vR.x)-.11)*1.05)).rgb,step(.84,vR.y));
  if(kitOn.y>.5&&m>12) c=texture2D(kitB,vec2(.5+(vRN.z<0.?-1.:1.)*vR.x/.108,(vR.y+.8475)/.8535)).rgb;
  // Test cricket: long trousers and sleeves in the colours of the kit, and the cap or helmet in the colour of the team
  if(whites.w>.5){ if(m==2) c=vR.y>1.5?whites.rgb:vR.y>1.38&&abs(vR.x)<.13?c:vR.y>.95?pal[1]*.93:pal[3]*.95; if((m==0||m==4)&&vR.y<.93&&abs(vR.x)<.30) c=pal[3]*(1.-.10*smoothstep(.012,.0,abs(vR.y-.075))); if(m==0&&abs(vR.x)>.16&&abs(vR.x)<.445&&vR.y>.97) c=pal[1]*(1.-.12*smoothstep(.012,.0,abs(abs(vR.x)-.435))); }
  // a cotton frock printed with flowers, and a band at the waist
  if(bloom>.5&&(m==1||m==3)){ vec2 q=abs(vR.x)>.19&&vR.y>1.1?vec2(vR.x*9.,vR.y*9.):vec2(atan(vR.x,vR.z)*1.5915,vR.y*9.); q.x+=.5*mod(floor(q.y),2.); vec2 k=vec2(mod(floor(q.x),10.),floor(q.y)); float r1=h(vec3(k,1.7)), r2=h(vec3(k,5.3)); vec2 d=fract(q)-.5-vec2(r1-.5,r2-.5)*.22; float a=atan(d.y,d.x)+r1*6., R=length(d), pt=.24+.10*cos(a*5.);
    c=mix(c,vec3(.13,.36,.10),step(length((d-vec2(.27,-.24))*mat2(.7,.7,-.7,.7)*vec2(1.,2.2)),.13)); c=mix(c,r2>.45?vec3(.76,.035,.10):vec3(.90,.22,.34),step(R,pt)); c=mix(c,vec3(1.,.62,.05),step(R,.085)); if(abs(vR.y-.955)<.022) c=pal[2]; }
  vec3 N=normalize(vN), V=normalize(cameraPosition-vW);
  float brush=(n3(vR*vec3(22.,9.,22.))-.5)*.16;     // painted, slightly broken shadow edge
  float nl=dot(N,sun)+brush;
  vec2 g=vW.xz-sun.xz/sun.y*vW.y;                                        // follow the sun down to the ground
  float s=mix(.0,1.,texture2D(shade,(g-shadeBox.xy)/shadeBox.zw).r)*sunlit;
  if(m==8){                                                              // face: painted features on the front of the head
    c=pal[0];
    if(vRN.z>.05){ vec2 u=vec2(vR.x/.22+.5,(vR.y-1.50)/.22); vec4 f=texture2D(face,vec2((u.x+expr)/6.,u.y)); c=mix(c,f.rgb,f.a*smoothstep(.05,.25,vRN.z)); }
    nl+=.12;
  }
  if(m==1||m==3){ float fd=n3(vec3(vR.x*16.+vR.y*9.,vR.y*7.-abs(vR.x)*12.,vR.z*14.)); fd=1.-abs(fd*2.-1.); float at=m==1?.45+.55*smoothstep(1.12,.92,vR.y):.8; nl-=smoothstep(.62,.95,fd)*.30*at; c*=1.-smoothstep(.70,.97,fd)*.16*at; c*=.90+.20*n3(vR*vec3(6.,4.,6.)); }
  float lit=smoothstep(-.05,.11,nl), hi=smoothstep(.62,.80,nl);
  vec3 dark=c*vec3(.50,.52,.66)+vec3(.012,.02,.045);
  vec3 sunc=c*vec3(1.17,1.04,.82)+hi*c*vec3(.16,.12,.03);
  vec3 o=mix(dark,sunc,lit);
  vec3 inShade=mix(c*vec3(.36,.46,.55),c*vec3(.52,.63,.64),lit);
  o=mix(inShade,o,s);
  float rim=pow(1.-max(dot(N,V),0.),2.6)*smoothstep(-.2,.6,dot(N,normalize(sun+vec3(0,.2,0))));
  o+=rim*vec3(1.,.82,.45)*(.10+.42*s);
  if(m==7) o+=smoothstep(.80,.86,dot(N,normalize(sun+V)))*.09*s;         // hair shine
  o=mix(o,vec3(1.),flash);
  gl_FragColor=vec4(o,1.);
  #include <colorspace_fragment>
}`;
// the pictures for shirts and bats, fetched once
const CLOTH = {}, cloths = new THREE.TextureLoader(), clothOf = (url) => (CLOTH[url] ||= cloths.load(url, (t) => { t.ok = true; for (const f of t.wait) f(); t.wait.length = 0; }), CLOTH[url].wait ||= [], CLOTH[url].colorSpace = THREE.SRGBColorSpace, CLOTH[url]);
const lineV = `${SKIN} uniform float px;
void main(){ mat4 m=skin(); vec4 w=m*vec4(cloth(position,normal),1.); vec3 n=normalize(mat3(m)*normal); vec4 v=viewMatrix*w;
 float d=-v.z; w.xyz+=n*clamp(d*px,.0016,.030); gl_Position=projectionMatrix*viewMatrix*w; }`;
const lineF = `uniform vec3 col; void main(){gl_FragColor=vec4(col,1.);
#include <colorspace_fragment>
}`;
const shadowV = `${SKIN} uniform vec3 sun; varying vec2 vG;
void main(){ vec4 w=skin()*vec4(position,1.); w.xyz-=sun*(w.y/sun.y); w.y=.012; vG=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const shadowF = `precision highp float; uniform sampler2D shade; uniform vec4 shadeBox; uniform float sunlit; varying vec2 vG;
void main(){ float s=texture2D(shade,(vG-shadeBox.xy)/shadeBox.zw).r*sunlit; gl_FragColor=vec4(.010,.085,.085,.10+.52*s); }`;

// ---------- faces: a strip of six expressions drawn once per skin tone (0 calm, 1 happy, 2 shout, 3 sad, 4 talking, 5 talking and sad)
function faceTex(brow, lip) {
  const c = document.createElement('canvas'); c.width = 1536; c.height = 256; const x = c.getContext('2d');
  const line = (w, col, pts) => { x.lineWidth = w; x.strokeStyle = col; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(pts[0], pts[1]); x.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); x.stroke(); };
  for (let n = 0; n < 6; n++) { const e = n === 4 ? 0 : n === 5 ? 3 : n;
    x.save(); x.translate(n * 256 + 128, 0);
    for (const s of [-1, 1]) {
      x.save(); x.scale(s, 1);
      x.fillStyle = 'rgba(214,72,48,.20)'; x.beginPath(); x.ellipse(60, 158, 19, 11, 0, 0, 7); x.fill();
      if (e === 1) { line(7, '#1d1420', [28, 118, 46, 96, 65, 118]); }
      else {
        const h = e === 2 ? 17 : e === 3 ? 11 : 14;
        x.fillStyle = '#fffaf0'; x.beginPath(); x.ellipse(46, 112, 17, h, 0, 0, 7); x.fill();
        x.fillStyle = '#2b1712'; x.beginPath(); x.ellipse(44, 112 + (e === 3 ? 3 : 0), 9.5, Math.min(h, 13), 0, 0, 7); x.fill();
        x.fillStyle = '#fff'; x.beginPath(); x.arc(48, 107, 3.4, 0, 7); x.fill();
        line(6, '#1d1420', [27, 111, 45, 111 - h * 1.75, 66, 106]);
      }
      const b = { 0: [28, 84, 46, 74, 68, 82], 1: [28, 76, 46, 64, 68, 74], 2: [26, 88, 46, 72, 70, 68], 3: [27, 74, 46, 74, 68, 88] }[e];
      line(8, brow, b); x.restore();
    }
    if (n > 3) { x.fillStyle = '#5a1420'; x.beginPath(); x.moveTo(-18, 178); x.quadraticCurveTo(0, n === 5 ? 170 : 176, 18, 178); x.quadraticCurveTo(15, 202, 0, 203); x.quadraticCurveTo(-15, 202, -18, 178); x.fill(); x.fillStyle = '#fff8ee'; x.beginPath(); x.moveTo(-13, 179); x.quadraticCurveTo(0, n === 5 ? 173 : 179, 13, 179); x.lineTo(11, 184); x.lineTo(-11, 184); x.fill(); x.fillStyle = '#d8524f'; x.beginPath(); x.ellipse(0, 201, 9, 5, 0, Math.PI, 0); x.fill(); line(4, lip, [-18, 178, 0, n === 5 ? 170 : 176, 18, 178]); x.restore(); continue; }
    if (e === 0) line(5, lip, [-17, 184, 2, 191, 20, 181]);
    if (e === 1 || e === 2) {
      const w = e === 1 ? 31 : 25, hh = e === 1 ? 27 : 38;
      x.fillStyle = '#5a1420'; x.beginPath(); x.moveTo(-w, 173); x.quadraticCurveTo(0, 179, w, 173); x.quadraticCurveTo(w * .8, 173 + hh, 0, 173 + hh); x.quadraticCurveTo(-w * .8, 173 + hh, -w, 173); x.fill();
      x.fillStyle = '#fff8ee'; x.beginPath(); x.moveTo(-w + 5, 175); x.quadraticCurveTo(0, 180, w - 5, 175); x.lineTo(w - 9, 182); x.quadraticCurveTo(0, 188, -w + 9, 182); x.fill();
      x.fillStyle = '#d8524f'; x.beginPath(); x.ellipse(0, 170 + hh, w * .5, 6, 0, Math.PI, 0); x.fill();
      line(4, lip, [-w, 173, 0, 179, w, 173]);
    }
    if (e === 3) line(5, lip, [-15, 192, 0, 181, 15, 192]);
    x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const col = h => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); };

// ---------- pose channels
const CH = { hip: 3, hipR: 3, spine: 3, chest: 3, head: 3, hL: 3, hR: 3, pL: 3, pR: 3, fL: 3, fR: 3, tL: 2, tR: 2, kL: 3, kR: 3, bat: 3, dir: 3, face: 3, grip: 1, loc: 1 };
const OFF = {}; let NP = 0; for (const k in CH) { OFF[k] = NP; NP += CH[k]; }
// rotations are [pitch forward, turn left, lean left]; positions are metres, x = the player's left, z = forward
const BASE = { hip: [0, 0, 0], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], hL: [.27, -.36, .06], hR: [-.27, -.36, .06], pL: [.5, -.2, -1], pR: [-.5, -.2, -1],
  fL: [.10, 0, 0], fR: [-.10, 0, 0], tL: [0, .15], tR: [0, -.15], kL: [.15, 0, 1], kR: [-.15, 0, 1], bat: [0, .8, .3], dir: [0, -1, 0], face: [1, 0, 0], grip: [0], loc: [1] };
export function pose(o) {
  const p = new Float32Array(NP);
  for (const k in CH) { const v = o[k] ?? BASE[k]; for (let i = 0; i < CH[k]; i++) p[OFF[k] + i] = v[i]; }
  return p;
}
// A clip is a list of [time, pose changes]; each key inherits from the one before it. Smooth curve through all keys.
export function clip(keys, loop) {
  let acc = { ...BASE }; const T = [], K = [];
  for (const [t, o] of keys) { acc = { ...acc, ...o }; T.push(t); K.push(pose(acc)); }
  const n = T.length, end = T[n - 1];
  return Object.assign((t, out) => {
    if (loop) t = ((t % end) + end) % end; else t = Math.max(0, Math.min(end, t));
    let i = 0; while (i < n - 2 && t > T[i + 1]) i++;
    const a = K[i], b = K[i + 1] || a, p = K[i - 1] || (loop ? K[n - 2] : a), q = K[i + 2] || (loop ? K[1] : b);
    const h = (T[i + 1] - T[i]) || 1, u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u;
    const h0 = i ? T[i] - T[i - 1] : loop ? T[n - 1] - T[n - 2] : h, h2 = i < n - 2 ? T[i + 2] - T[i + 1] : loop ? T[1] - T[0] : h;
    for (let c = 0; c < NP; c++) {
      const s = (b[c] - a[c]) / h, s0 = (a[c] - p[c]) / h0, s2 = (q[c] - b[c]) / h2;
      const m0 = s * s0 > 0 ? 2 * s * s0 / (s + s0) : 0, m1 = s * s2 > 0 ? 2 * s * s2 / (s + s2) : 0;   // no overshoot
      out[c] = (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * h * m1;
    }
    return out;
  }, { end, loop });
}
const cyc = (keys) => { const n = keys.length; return (u, i) => { u -= Math.floor(u); let a = 0; while (a < n - 1 && u >= keys[a + 1][0]) a++; const k1 = keys[a], k2 = keys[(a + 1) % n], k0 = keys[(a + n - 1) % n], k3 = keys[(a + 2) % n]; const t2 = k2[0] + (a === n - 1 ? 1 : 0), f = (u - k1[0]) / (t2 - k1[0]); const p0 = k0[i], p1 = k1[i], p2 = k2[i], p3 = k3[i]; return p1 + .5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0))); }; };
const FOOT = cyc([[0, .30, .03, -.35], [.14, .08, 0, 0], [.34, -.34, .07, .75], [.50, -.46, .40, 1.45], [.66, -.10, .50, 1.15], [.84, .34, .30, .15]]);
// running, written as a formula so the stride always matches the real ground speed
export function runPose(ph, sp, out, carryBat) {
  const k = Math.min(1, sp / 5.2), j = .35 + .65 * k, p = pose({});
  const S = (key, i, v) => { p[OFF[key] + i] = v; };
  for (const [f, t, h, o, s] of [['fL', 'tL', 'hL', 0, 1], ['fR', 'tR', 'hR', .5, -1]]) {
    const u = ph + o, z = FOOT(u, 1), y = FOOT(u, 2), r = FOOT(u, 3), a = Math.sin(2 * Math.PI * (u + .03));
    S(f, 0, s * .055); S(f, 1, Math.max(0, y) * j); S(f, 2, z * j * 1.12 - .02); S(t, 0, r * (.4 + .6 * j)); S(t, 1, 0);
    S(h, 0, s * (.20 - .06 * -a)); S(h, 1, -.03 + .13 * -a * j); S(h, 2, .10 - .26 * a * j);
  }
  const b = Math.cos(4 * Math.PI * (ph - .12)), tw = Math.sin(2 * Math.PI * (ph + .03));
  S('hip', 1, -.045 - .035 * b * j); S('hipR', 0, .10 * k); S('hipR', 1, -tw * .16 * j); S('hipR', 2, Math.cos(2 * Math.PI * (ph - .1)) * .05);
  S('spine', 0, .10 + .10 * k); S('chest', 0, .06 * k); S('chest', 1, tw * .34 * j); S('head', 0, .02);
  if (carryBat) { S('grip', 0, .5); }
  p[OFF.pL] = .35; p[OFF.pR] = -.35; out.set(p); return out;
}
const LEG = new Uint8Array(NP); for (const k of ['fL', 'fR', 'tL', 'tR', 'hip', 'hipR']) LEG.fill(1, OFF[k], OFF[k] + CH[k]);
const TOE = cyc([[0, -.40], [.10, -.02], [.36, .03], [.52, .42], [.62, .86], [.74, .62], [.90, -.26]]);
const mixf = (a, b, k) => a + (b - a) * k, ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export const gaitLen = sp => .72 + .43 * Math.min(6, sp);
export function gait(ph, sp, out) {
  const k = ease((sp - 1.7) / 2.6), a0 = Math.min(1, sp / 1.1), C = gaitLen(sp) * a0, D = mixf(.62, .38, k), p = pose({}), S = (key, i, v) => { p[OFF[key] + i] = v; };
  for (const [f, t, h, o, s] of [['fL', 'tL', 'hL', 0, 1], ['fR', 'tR', 'hR', .5, -1]]) {
    let u = ph + o; u -= Math.floor(u); const A = D * C / 2; let z, y = 0;
    if (u < D) z = A - C * u; else { const w = (u - D) / (1 - D), w2 = w * w, w3 = w2 * w, m = -C * (1 - D); z = (2 * w3 - 3 * w2 + 1) * -A + (w3 - 2 * w2 + w) * m + (3 * w2 - 2 * w3) * A + (w3 - w2) * m; const b = Math.pow(w, mixf(.9, .75, k)); y = Math.sin(Math.PI * b) ** 1.25 * mixf(.085, .36, k) * a0; }
    const ut = u < D ? u / D * .62 : .62 + (u - D) / (1 - D) * .38, tl = TOE(ut, 1) * mixf(.75, 1.25, k) * a0;
    S(f, 0, s * mixf(.075, .05, k)); S(f, 1, y + Math.max(0, tl) * .03); S(f, 2, z + mixf(.02, -.02, k)); S(t, 0, tl); S(t, 1, s * .10 * (1 - k));
    // the arm hangs from the shoulder like a pendulum: it goes with the other leg, a little late, bends as it comes forward and crosses in front
    const q = -Math.cos(2 * Math.PI * (u - .06)) * a0, f1 = Math.max(0, q), b1 = Math.max(0, -q);
    S(h, 0, s * mixf(.245 - .085 * f1 + .02 * b1, .215 - .10 * f1 + .03 * b1, k)); S(h, 1, mixf(-.375 + .115 * f1 + .03 * b1, -.10 + .17 * f1 - .05 * b1, k)); S(h, 2, mixf(.04 + .27 * f1 - .20 * b1, .08 + .24 * f1 - .24 * b1, k)); S('p' + f[1], 0, s * mixf(.35, .55, k)); S('p' + f[1], 2, -1);
  }
  // weight: the hips drop as each foot lands, rise over it, and slide across to it; the chest turns and tips the other way
  const mid = ph - D / 2, b = Math.cos(4 * Math.PI * (mid - .02)), sw = Math.cos(2 * Math.PI * mid), sl = Math.cos(2 * Math.PI * (mid - .05)), tw = Math.sin(2 * Math.PI * (ph + .25)), tl2 = Math.sin(2 * Math.PI * (ph + .21));
  S('hip', 0, mixf(.036, .014, k) * sw * a0); S('hip', 1, mixf(-.040 + .024 * b * a0, -.085 - .042 * b, k)); S('hip', 2, mixf(.010, .03, k) * Math.cos(4 * Math.PI * (mid + .1)) * a0);
  S('hipR', 0, .10 * k + .035 * a0); S('hipR', 1, -tw * mixf(.17, .22, k) * a0); S('hipR', 2, -mixf(.085, .05, k) * sw * a0);
  S('spine', 0, .02 + .12 * k + .018 * b * a0); S('spine', 1, tl2 * .10 * a0); S('spine', 2, .075 * sl * a0); S('chest', 0, .02 + .05 * k - .02 * b * a0); S('chest', 1, tl2 * mixf(.24, .40, k) * a0); S('chest', 2, .045 * sl * a0); S('head', 0, .02 + .025 * Math.cos(4 * Math.PI * (mid - .10)) * a0); S('head', 1, tl2 * .03); S('head', 2, -.02 * sl * a0); out.set(p); return out;
}
export const strideLen = sp => .95 + .27 * Math.min(6.5, sp);

// ---------- solver
const v = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const AD = v().subVectors(REST[BI.foreL], REST[BI.armL]).normalize(), ADR = AD.clone().multiply(new THREE.Vector3(-1, 1, 1));
const L1 = .27, L2 = .245, G1 = REST[BI.legL].distanceTo(REST[BI.shinL]), G2 = REST[BI.shinL].distanceTo(REST[BI.footL]);
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Zp = new THREE.Vector3(0, 0, 1), Zn = new THREE.Vector3(0, 0, -1);
const _m = new THREE.Matrix4(), _a = v(), _b = v(), _c = v(), _q = Q(), _e = new THREE.Euler();
function frame(out, d, up) { _a.copy(d).normalize(); _b.copy(up).addScaledVector(_a, -up.dot(_a)); if (_b.lengthSq() < 1e-8) _b.set(_a.y, _a.z, _a.x); _b.normalize(); _c.crossVectors(_a, _b); _m.makeBasis(_a, _b, _c); return out.setFromRotationMatrix(_m); }
const RF = {}; for (const [n, d, u] of [['aL', AD, Zn], ['aR', ADR, Zn], ['l', new THREE.Vector3(0, -1, 0), Zp], ['hL', AD, Zp], ['hR', ADR, Zp], ['b', new THREE.Vector3(0, -1, 0), Zp]]) RF[n] = frame(Q(), d, u).invert();
const eul = (q, p, o) => q.setFromEuler(_e.set(p[o], p[o + 1], -p[o + 2], 'YXZ'));
function ik(S, T, l1, l2, pole, E, W) {     // two-link chain: returns elbow E and reachable end W
  W.copy(T).sub(S); let d = W.length(); const mx = (l1 + l2) * .998, mn = Math.abs(l1 - l2) + .03; if (d < 1e-5) { W.set(0, -1, 0); d = 1; }
  W.divideScalar(d); d = Math.min(mx, Math.max(mn, d));
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  E.copy(pole).addScaledVector(W, -pole.dot(W)); if (E.lengthSq() < 1e-6) E.set(0, 0, 1); E.normalize().multiplyScalar(h).addScaledVector(W, a).add(S); W.multiplyScalar(d).add(S);
}
const GRIPL = [REST[BI.handL].clone().addScaledVector(AD, .070).add(new THREE.Vector3(-.768 * .020, -.64 * .020, 0)), null]; GRIPL[1] = GRIPL[0].clone().multiply(new THREE.Vector3(-1, 1, 1));

const PALB = ['skin', 'shirt', 'trim', 'shorts', 'sock', 'shoe', 'sole', 'hair', 'skin', 'pad', 'glove', 'strap', 'metal', 'wood', 'gripc', 'sticker'];
const DEF = { skin: '#b9713f', shirt: '#1f9c94', trim: '#fff1d6', shorts: '#26324d', sock: '#fff6e6', shoe: '#e8523a', sole: '#fff6e6', hair: '#241a22', pad: '#fff3dc', glove: '#fff3dc', strap: '#1f7f86', metal: '#c9d2da', wood: '#e9bf7c', gripc: '#d8412f', sticker: '#d8412f' };
const FT = {};
const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true; const OPEN = { value: white };   // people by the road stand in open sun

export class Player {
  constructor(scene, o = {}) {
    const look = { ...DEF, ...o }; this.o = look; this.scale = o.scale || 1;
    this.bm = Array.from({ length: NB }, () => new THREE.Matrix4()); this.q = Array.from({ length: NB }, Q); this.p = Array.from({ length: NB }, v);
    this.pos = v(); this.yaw = 0; this.y = 0; this.P = pose({}); this.cur = pose({}); this.old = pose({}); this.mix = 1; this.mixT = .15; this.t = 0; this.clip = null; this.ph = Math.random();
    this.hairA = [0, 0, 0, 0]; this.hemA = [0, 0, 0, 0]; this.last = v(); this.vel = v(); this.look = null; this.lookW = 0; this.lookY = 0; this.lookP = 0;
    const brow = look.hair, fk = brow + look.skin; FT[fk] ??= faceTex(brow, '#7c2f28');
    this.whites = { value: new THREE.Vector4(0, 0, 0, 0) }; const U = { bones: { value: this.bm }, whites: this.whites, ...world, ...(look.open ? { shade: OPEN } : {}) };
    this.expr = { value: 0 }; this.flash = { value: 0 };
    this.mBody = new THREE.ShaderMaterial({ vertexShader: bodyV, fragmentShader: bodyF, uniforms: { ...U, pal: { value: PALB.map(k => col(look[k])) }, face: { value: FT[fk] }, expr: this.expr, flash: this.flash, kitS: { value: null }, kitB: { value: null }, kitOn: { value: new THREE.Vector2() }, bloom: { value: o.bloom ? 1 : 0 } } });
    const mLine = new THREE.ShaderMaterial({ vertexShader: lineV, fragmentShader: lineF, side: THREE.BackSide, uniforms: { ...U, px: Player.px, col: { value: col('#23141c') } } });
    const mSh = new THREE.ShaderMaterial({ vertexShader: shadowV, fragmentShader: shadowF, uniforms: U, transparent: true, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.group = new THREE.Group(); this.parts = {};
    for (const n of o.geo || ['body', o.pads ? 'gloves' : 'hands', o.pads && 'pads', o.hat !== 'helmet' && 'hair_' + (o.hat ? 'capped' : o.style || 'short'), o.hat, o.bat && 'bat'].filter(Boolean)) {
      const g = geo(n); this.lods ??= []; this.parts[n] = [this.mBody, mLine, mSh].map((m, i) => { const k = new THREE.Mesh(g, m); k.frustumCulled = false; k.matrixAutoUpdate = false; k.renderOrder = i === 2 ? 2 : 3; this.group.add(k); return k; });
    }
    for (const n in this.parts) this.lods.push([this.parts[n], geo(n), GEO_HAS(n + '_lo') ? geo(n + '_lo') : geo(n)]);
    scene.add(this.group);
  }
  // a picture for the shirt or the bat; without one the plain colours stay
  wear(shirt, bat) {
    const u = this.mBody.uniforms; this.worn = [shirt, bat];
    for (const [i, n, url] of [[0, 'kitS', shirt], [1, 'kitB', bat]]) { const on = (v) => u.kitOn.value.setComponent(i, v); if (!url) { on(0); continue; } const t = clothOf(url), put = () => { if (this.worn[i] !== url) return; u[n].value = t; on(1); }; if (t.ok) put(); else { on(0); t.wait.push(put); } }
  }
  play(c, fade = .15, t = 0) { if (this.clip === c && c.loop) return this; if (this.clip && this.clip.run && c.run) { this.clip = c; return this; } this.old.set(this.cur); this.mix = 0; this.mixT = Math.max(.001, fade); this.clip = c; this.t = t; return this; }
  face(x, z) { return Math.atan2(x - this.pos.x, z - this.pos.z); }
  update(dt) {
    this.t += dt * (this.rate || 1);
    if (this.clip) {
      if (this.clip.run) { this.gs = this.gs === undefined || this.mix === 0 ? this.clip.speed : this.gs + (this.clip.speed - this.gs) * (1 - Math.exp(-dt * 9)); this.ph += dt * this.gs / (gaitLen(this.gs) * Math.min(1, this.gs / 1.1) || 1); gait(this.ph, this.gs, this.P); if (this.o.bat) this.P[OFF.grip] = .5; }
      else this.clip(this.t, this.P);
    }
    if (this.mod) this.mod(this.P, OFF);
    this.mix = Math.min(1, this.mix + dt / this.mixT); const k = this.mix * this.mix * (3 - 2 * this.mix);
    const F = this.soft || 0, fk = F && dt > 0 && this.warm ? 1 - Math.exp(-dt * F) : 1; const go = this.clip?.run; for (let i = 0; i < NP; i++) { const w = this.old[i] + (this.P[i] - this.old[i]) * k; this.cur[i] = this.cur[i] + (w - this.cur[i]) * (go && this.mix === 1 && LEG[i] ? 1 : fk); }
    if (dt > .0005) { const B = this.body ||= { x: this.pos.x, z: this.pos.z, yaw: this.yaw, v: 0, a: 0, av: 0, w: 0, wv: 0 }, h = Math.min(dt, .05), sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), far = Math.hypot(this.pos.x - B.x, this.pos.z - B.z) > 2, v = far ? 0 : ((this.pos.x - B.x) * sn + (this.pos.z - B.z) * cs) / dt; let dy = this.yaw - B.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)) / dt; B.x = this.pos.x; B.z = this.pos.z; B.yaw = this.yaw; const acc = far ? 0 : Math.max(-9, Math.min(9, (v - B.v) / dt)); B.v += (v - B.v) * (1 - Math.exp(-dt * 14)); const on = this.clip && (go || this.clip.easy) ? 1 : 0, ta = on * Math.max(-.16, Math.min(.17, acc * .034)), tw = on * Math.max(-.55, Math.min(.55, dy * .13));
      B.av += ((ta - B.a) * 90 - B.av * 11) * h; B.a += B.av * h; B.wv += ((tw - B.w) * 70 - B.wv * 13) * h; B.w += B.wv * h; const c = this.cur, O = OFF, K = this.felt ||= [0, 0]; c[O.spine] += B.a - K[0] * (1 - fk); c[O.head] -= (B.a - K[0] * (1 - fk)) * .6; K[0] = B.a; c[O.head + 1] += (B.w - K[1]) + K[1] * fk; K[1] = B.w; }
    // where to look, turned smoothly
    let ly = 0, lp = 0; if (this.look) { const dx = this.look.x - this.pos.x, dz = this.look.z - this.pos.z; ly = Math.atan2(dx, dz) - this.yaw; ly = Math.atan2(Math.sin(ly), Math.cos(ly)); ly = Math.max(-1.45, Math.min(1.45, ly)); lp = -Math.atan2((this.look.y || 0) - 1.6, Math.hypot(dx, dz)); lp = Math.max(-.7, Math.min(.6, lp)); }
    const e = 1 - Math.exp(-dt * 14); this.lookY += (ly - this.lookY) * e; this.lookP += (lp - this.lookP) * e; this.lookW += ((this.look ? 1 : 0) - this.lookW) * e;
    this.solve(dt);
  }
  solve(dt) {
    const c = this.cur, q = this.q, p = this.p, O = OFF, V3 = (n, t) => t.set(c[O[n]], c[O[n] + 1], c[O[n] + 2]);
    // spine
    p[0].copy(REST[0]).add(V3('hip', _a)); eul(q[0], c, O.hipR);
    const child = (i, par, key) => { p[i].copy(REST[i]).sub(REST[par]).applyQuaternion(q[par]).add(p[par]); q[i].copy(q[par]); if (key) q[i].multiply(eul(_q, c, O[key])); };
    child(1, 0, 'spine'); child(2, 1, 'chest'); child(3, 2); child(4, 3);
    // head: its own gaze in the player's space, neck shares the turn
    const T = this._t ||= { hq: Q(), w: v(), e: v(), k: v(), s: v(), g: v(), d: v(), f: v(), fq: Q(), lq: Q() };
    eul(T.hq, c, O.head); T.lq.setFromEuler(_e.set(this.lookP, this.lookY, 0, 'YXZ')); T.hq.slerp(T.lq, this.lookW);
    q[3].slerp(T.hq, .45); p[4].copy(REST[4]).sub(REST[3]).applyQuaternion(q[3]).add(p[3]); q[4].copy(T.hq);
    // bat
    const grip = c[O.grip], loc = c[O.loc]; V3('bat', T.g); V3('dir', T.d).normalize(); V3('face', T.f);
    if (grip > .75) { p[BI.bat].copy(T.g); frame(q[BI.bat], T.d, T.f).multiply(RF.b); }
    for (const [S, i, s] of [['L', BI.armL, 1], ['R', BI.armR, -1]]) {
      p[i].copy(REST[i]).sub(REST[2]).applyQuaternion(q[2]).add(p[2]);
      const chestT = V3('h' + S, T.w).clone(); chestT.applyQuaternion(T.fq.copy(q[2]).slerp(_q.identity(), 1 - loc)).add(loc > .5 ? p[2] : _b.set(0, 0, 0));
      const pole = V3('p' + S, T.k); if (loc > .5) pole.applyQuaternion(q[2]);
      let tgt = chestT, hand = null;
      if (grip > .75) { const at = S === 'L' ? .075 : .185; T.s.copy(T.g).addScaledVector(T.d, at); tgt = T.s; hand = true; }
      const E = p[i + 1], W = p[i + 2];
      if (hand) for (let n = 0; n < 3; n++) {   // wrist sits behind the handle; the hand turns so the fingers wrap it
        const w = n ? T.w : T.w.copy(tgt); ik(p[i], w, L1, L2, pole, E, W);
        _q.copy(frame(T.fq, T.f.copy(W).sub(E), T.d)); /* knuckles along forearm */ T.f.addScaledVector(T.d, -T.f.dot(T.d)); if (T.f.lengthSq() < 1e-6) T.f.set(0, 0, 1);
        frame(q[i + 2], T.f, T.d).multiply(RF['h' + S]);
        T.w.copy(GRIPL[S === 'L' ? 0 : 1]).sub(REST[i + 2]).applyQuaternion(q[i + 2]).negate().add(tgt);
      }
      ik(p[i], hand ? T.w : tgt, L1, L2, pole, E, W);
      const rest = RF['a' + S];
      frame(q[i], T.f.copy(E).sub(p[i]), T.k.copy(E).sub(p[i]).addScaledVector(T.e.copy(W).sub(p[i]).normalize(), -T.k.dot(T.e))).multiply(rest);
      frame(q[i + 1], T.f.copy(W).sub(E), T.k).multiply(rest);
      if (!hand) q[i + 2].copy(q[i + 1]);
    }
    if (grip <= .75 && grip > .25) {              // bat carried in the right hand while running
      const h = BI.handR; q[BI.bat].copy(q[h]).multiply(_q.setFromEuler(_e.set(-1.15, 0, -.25)));
      p[BI.bat].copy(GRIPL[1]).sub(REST[h]).applyQuaternion(q[h]).add(p[h]).sub(T.d.set(0, -.10, 0).applyQuaternion(q[BI.bat]));
    }
    if (grip <= .25) { p[BI.bat].set(0, -50, 0); }
    // legs
    for (const [S, i] of [['L', BI.legL], ['R', BI.legR]]) {
      p[i].copy(REST[i]).sub(REST[0]).applyQuaternion(q[0]).add(p[0]);
      const pit = c[O['t' + S]], ty = c[O['t' + S] + 1]; q[i + 2].setFromEuler(_e.set(pit, ty, 0, 'YXZ'));
      // f = where the ball of the foot is; the ankle follows from the foot's tilt
      V3('f' + S, T.w); T.s.set(0, .055, -.10).applyQuaternion(q[i + 2]); T.w.add(T.s); T.w.y += .03; T.w.z += .088;
      const pole = V3('k' + S, T.k); ik(p[i], T.w, G1, G2, pole, p[i + 1], p[i + 2]);
      T.k.copy(pole);
      frame(q[i], T.f.copy(p[i + 1]).sub(p[i]), T.k).multiply(RF.l); frame(q[i + 1], T.f.copy(p[i + 2]).sub(p[i + 1]), T.k).multiply(RF.l);
    }
    // hair and shirt hem lag behind the body on springs
    const cs = Math.cos(this.yaw), sn = Math.sin(this.yaw), hp = p[4], wx = this.pos.x + hp.x * cs + hp.z * sn, wy = this.y + hp.y, wz = this.pos.z - hp.x * sn + hp.z * cs;
    if (dt > 0) {
      const vx = (wx - this.last.x) / dt, vy = (wy - this.last.y) / dt, vz = (wz - this.last.z) / dt, big = !this.warm || Math.hypot(vx, vz) > 25; this.warm = true;
      const lx = big ? 0 : vx * cs - vz * sn, lz = big ? 0 : vx * sn + vz * cs, w = Math.sin(world.time.value * 2.3 + this.pos.x) * .05;
      const n = Math.ceil(dt / .008), h = dt / n;
      for (let k = 0; k < n; k++) for (const [A, st, dm, g] of [[this.hairA, 130, 9, .16], [this.hemA, 190, 13, .035]]) {
        const lim = A === this.hairA ? .9 : .22, tx = Math.max(-lim, Math.min(lim, lz * g + (A === this.hairA ? -vy * .05 : 0) + w)), tz = Math.max(-lim, Math.min(lim, lx * g));
        A[2] += ((tx - A[0]) * st - A[2] * dm) * h; A[3] += ((tz - A[1]) * st - A[3] * dm) * h; A[0] += A[2] * h; A[1] += A[3] * h;
      }
    }
    this.last.set(wx, wy, wz);
    const hr = BI.hair, hm = BI.hem;
    p[hr].copy(REST[hr]).sub(REST[4]).applyQuaternion(q[4]).add(p[4]); q[hr].copy(q[4]).multiply(_q.setFromEuler(_e.set(this.hairA[0], 0, -this.hairA[1])));
    p[hm].copy(REST[hm]).sub(REST[0]).applyQuaternion(q[0]).add(p[0]); q[hm].copy(q[0]).multiply(_q.setFromEuler(_e.set(this.hemA[0], 0, -this.hemA[1])));
    // to matrices
    const root = this._root ||= new THREE.Matrix4(), r2 = this._r2 ||= new THREE.Matrix4();
    root.makeRotationY(this.yaw).scale(_a.set(this.scale, this.scale, this.scale)).setPosition(this.pos.x, this.y, this.pos.z);
    if (this.bank) root.multiply(r2.makeRotationZ(this.bank)); if (this.tilt) root.multiply(r2.makeRotationX(this.tilt));
    for (let i = 0; i < NB; i++) { const m = this.bm[i]; m.makeRotationFromQuaternion(q[i]); _a.copy(REST[i]).applyQuaternion(q[i]); m.setPosition(p[i].x - _a.x, p[i].y - _a.y, p[i].z - _a.z); m.premultiply(root); }
  }
  boneIndex(name) { return BI[name]; }
  bone(name, out, local) { const i = BI[name]; return out.copy(local || REST[i]).applyMatrix4(this.bm[i]); }
  detail(hi) { if (this.hi === hi) return; this.hi = hi; for (const [ms, a, b] of this.lods) for (const m of ms) m.geometry = hi ? a : b; }
  show(b) { this.group.visible = b; }
  noShadow(b) { for (const n in this.parts) this.parts[n][2].visible = !b; }
}
Player.px = { value: .0011 };
// Things on the street, drawn with the same light, ink line and shadow as the players
// One posed person drawn in many places: a crowd costs no more thinking than a few people. blocks: lists of matrices, one list for each stand
const COARSE = {};
function coarse(name, k = 1) {      // the far shape with close corners joined, for people who are never nearer than a stand
  const id = name + k; if (COARSE[id]) return COARSE[id]; const g = geo(GEO_HAS(name + '_lo') ? name + '_lo' : name), p = g.attributes.position, m = g.attributes.mat, ix = g.index.array, seen = new Map(), to = new Uint16Array(p.count), out = [];
  for (let i = 0; i < p.count; i++) { const f = (m.getX(i) === 8 ? .034 : .052) * k, at = [m.getX(i), ...[0, 1, 2].map(j => Math.round(p.getComponent(i, j) / f))].join(); if (!seen.has(at)) seen.set(at, i); to[i] = seen.get(at); }
  for (let i = 0; i < ix.length; i += 3) { const a = to[ix[i]], b = to[ix[i + 1]], c = to[ix[i + 2]]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
  const o = new THREE.BufferGeometry(); for (const n in g.attributes) o.setAttribute(n, g.attributes[n]); o.setIndex(out); return COARSE[id] = o;
}
export class Extra extends Player {
  constructor(scene, o, blocks) {
    super(scene, o); this.sets = blocks.map(L => { const G = new THREE.Group(); if (L.length) for (const n in this.parts) for (let i = 0; i < 2; i++) { const k = new THREE.InstancedMesh(coarse(n), this.parts[n][i].material, L.length); L.forEach((x, j) => k.setMatrixAt(j, x)); k.frustumCulled = false; k.renderOrder = 3; k.lv = [geo(GEO_HAS(n + '_lo') ? n + '_lo' : n), coarse(n), coarse(n, 1.75)]; G.add(k); } scene.add(G); return G; });
    scene.remove(this.group);
  }
  stand(i, on, far) { const G = this.sets[i], v = far < 13 ? 0 : far < 24 ? 1 : 2; G.visible = on; if (on && G.lv !== v) { G.lv = v; for (const k of G.children) k.geometry = k.lv[v]; } }
}
export class Prop {
  constructor(scene, name, pal, shadow = true) {
    this.m = new THREE.Matrix4(); this.pos = v(); this.r = new THREE.Euler(0, 0, 0, 'YXZ'); this.s = v().set(1, 1, 1); const U = { bones: { value: Array(NB).fill(this.m) }, ...world };
    const ms = [new THREE.ShaderMaterial({ vertexShader: bodyV, fragmentShader: bodyF, uniforms: { ...U, pal: { value: pal.map(col) }, face: { value: null }, expr: { value: 0 }, flash: { value: 0 }, kitS: { value: null }, kitB: { value: null }, kitOn: { value: new THREE.Vector2() } } }),
      new THREE.ShaderMaterial({ vertexShader: lineV, fragmentShader: lineF, side: THREE.BackSide, uniforms: { ...U, px: Player.px, col: { value: col('#23141c') } } })];
    if (shadow) ms.push(new THREE.ShaderMaterial({ vertexShader: shadowV, fragmentShader: shadowF, uniforms: U, transparent: true, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    this.bones = U.bones; this.group = new THREE.Group(); this.name = name; this.meshes = ms.map((m, i) => { const k = new THREE.Mesh(geo(name), m); k.frustumCulled = false; k.renderOrder = i === 2 ? 2 : 3; this.group.add(k); return k; }); scene.add(this.group); this.set();
  }
  set() { (this._q ||= Q()).setFromEuler(this.r); this.m.compose(this.pos, this._q, this.s); return this; }
  detail(hi) { if (this.hi === hi) return; this.hi = hi; for (const k of this.meshes) k.geometry = geo(this.name + (hi ? '' : '_lo')); }
}
// A four-legged runner. ph is the stride, k how hard it is galloping (0 = standing)
const HOUND = { mid: [0, .47, -.02], head: [0, .60, .30], tail: [0, .50, -.30], armL: [.07, .42, .19], armR: [-.07, .42, .19], foreL: [.072, .235, .19], foreR: [-.072, .235, .19], legL: [.075, .43, -.23], legR: [-.075, .43, -.23], shinL: [.078, .235, -.265], shinR: [-.078, .235, -.265] };
export class Hound extends Prop {
  constructor(scene, pal) { super(scene, 'p_dogrun', pal); this.b = Array.from({ length: NB }, () => new THREE.Matrix4()); this.bones.value = this.b; this.ph = 0; this.k = 0; this.ly = 0; this.lp = 0; this.lz = 0; this.wag = 0; }
  turn(out, parent, joint, x, y = 0, z = 0) { const j = HOUND[joint]; _m.makeRotationFromEuler(_e.set(x, y, z, 'YXZ')); _a.set(-j[0], -j[1], -j[2]).applyMatrix4(_m); _m.setPosition(_a.x + j[0], _a.y + j[1], _a.z + j[2]); return this.b[out].multiplyMatrices(parent, _m); }
  pose(t) {
    const k = this.k, u = this.ph * Math.PI * 2, s = Math.sin, up = this.pos.y; this.pos.y = up + k * Math.max(0, s(u + .5)) * .10; this.r.x = -s(u) * .10 * k; this.set(); this.pos.y = up; const M = this.m, B = this.b;
    const flex = s(u + 1.9) * .24 * k; this.turn(0, M, 'mid', -flex); this.turn(2, M, 'mid', flex); this.turn(BI.head, B[2], 'head', this.lp - flex + s(u) * .10 * k, this.ly, this.lz); this.turn(BI.hem, B[0], 'tail', .5 * k + s(u) * .2 * k, s(t * 20) * .7 * this.wag);
    for (const [a, f, o] of [['armL', 'foreL', 0], ['armR', 'foreR', .55]]) { const q = u + o; this.turn(BI[a], B[2], a, -s(q) * .95 * k); this.turn(BI[f], B[BI[a]], f, Math.max(0, Math.cos(q)) * 1.25 * k); }
    for (const [a, f, o] of [['legL', 'shinL', 2.7], ['legR', 'shinR', 3.15]]) { const q = u + o; this.turn(BI[a], B[0], a, -s(q) * .85 * k); this.turn(BI[f], B[BI[a]], f, Math.max(-.2, Math.cos(q)) * 1.0 * k); }
    for (let i = 0; i < NB; i++) if (!HSLOT.has(i)) B[i].copy(M);
  }
}
const HSLOT = new Set([0, 2, ...['head', 'hem', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR'].map(n => BI[n])]);
export const RUN = {}; export const run = s => { const k = Math.max(1, Math.round(s * 4) / 4); return RUN[k] ??= { run: true, loop: true, speed: k }; };
export const shape = (n) => geo(n);
