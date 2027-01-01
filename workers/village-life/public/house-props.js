// The things a builder holds in the hands, seen from close by: shovel, bricks, cement bag, bucket, trowel, spirit level, and the hands themselves.
// They are modelled as smooth surfaces and get their grain (sand, clay, wood, paper, steel, skin) from one small shader, so there is nothing to download.
import * as THREE from './three.module.min.js';
const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, cc = {};
export const rgb = h => cc[h] ||= (c => [c.r, c.g, c.b])(new THREE.Color(h));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// what a surface is made of. The number tells the shader which grain to draw
export const M = { plain: 0, brick: 1, wood: 2, steel: 3, paper: 4, grain: 5, wet: 6, stone: 7, skin: 8, glass: 9 };
const NOISE = `float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
// light comes over the left shoulder of the builder, whichever way they face
export const light = { value: V(-.5, .78, .38).normalize() };
export const skinOf = (o = {}) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: !!o.soft, uniforms: { sun: light }, vertexShader: `attribute vec3 col; attribute vec3 mat; varying vec3 vC,vM,vP,vN,vW; void main(){ vec3 c=col; vM=mat; vP=position; mat4 m=modelMatrix;
    #ifdef USE_INSTANCING
      m=modelMatrix*instanceMatrix; vP=position*length(instanceMatrix[0].xyz)+instanceMatrix[3].xyz;
    #endif
    #ifdef USE_INSTANCING_COLOR
      c*=instanceColor;
    #endif
    vC=c; vec4 w=m*vec4(position,1.); vW=w.xyz; vN=mat3(m)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `precision highp float; varying vec3 vC,vM,vP,vN,vW; uniform vec3 sun; ${NOISE}
  void main(){ float k=floor(vM.x+.5), wet=vM.y; vec3 N=normalize(vN), E=normalize(cameraPosition-vW), c=vC; if(!gl_FrontFacing) N=-N; float sp=0., gl=20., d=distance(cameraPosition,vW), fine=1.-smoothstep(1.2,3.4,d); vec3 p=vP;
    if(k==1.){ float a=n3(p*55.), b=n3(p*210.), s=n3(p*vec3(14.,90.,14.)); c*=.80+.30*a+.16*s; c=mix(c,c*.42,smoothstep(.66,.80,b)*(.45+.45*fine)); c=mix(c,vec3(.78,.60,.47),smoothstep(.70,.92,a)*.28); N=normalize(N+(vec3(a,b,s)-.5)*.30); }
    else if(k==2.){ float w=n3(p*vec3(26.,3.,26.)), g=n3(vec3(p.x*190.,p.y*7.,p.z*190.)); c*=.72+.34*w+.22*g; N=normalize(N+(g-.5)*.16); sp=.12; gl=18.; }
    else if(k==3.){ float b=n3(p*vec3(16.,240.,16.)), r=n3(p*23.), q=n3(p*90.); vec3 R=reflect(-E,N); float sky=smoothstep(-.25,.55,R.y); c*=mix(vec3(.52,.50,.50),vec3(1.24,1.26,1.30),sky)*(.90+.18*b); c=mix(c,vec3(.56,.53,.48),smoothstep(.50,.78,r+q*.2)*vM.z); sp=.75*(1.-vM.z*.6); gl=46.; }
    else if(k==4.){ float a=n3(p*24.), b=n3(p*70.); N=normalize(N+vec3(a-.5,b-.5,n3(p*31.)-.5)*.42); c*=.90+.16*b; }
    else if(k==5.||k==6.){ vec3 g=floor(p*430.); float h=h3(g), h2=h3(g+7.), l=n3(p*36.), m=n3(p*120.); float dry=1.-wet; c*=.86+.18*l+(.24*h-.10)*mix(.55,1.,dry)*(.35+.65*fine)+.10*m; if(h2>.955) c*=mix(.50,1.45,h)*.9+.1; N=normalize(N+(vec3(h,h2,m)-.5)*(.34*dry+.10)*(.3+.7*fine)+(vec3(l,m,l)-.5)*.14); sp=wet*wet*.85; gl=mix(12.,58.,wet); }
    else if(k==7.){ float a=n3(p*30.), b=n3(p*130.); c*=.74+.34*a+.22*b; N=normalize(N+(vec3(a,b,a)-.5)*.34); sp=.06; }
    else if(k==8.){ float a=n3(p*38.), b=n3(p*260.); c*=.93+.10*a+.05*b; N=normalize(N+(b-.5)*.05); sp=.14; gl=14.; c=mix(c,vec3(.52,.47,.42),vM.z*smoothstep(.60,.90,n3(p*62.))*.22); }
    else if(k==9.){ sp=1.2; gl=80.; }
    else { c*=.94+.10*n3(p*40.); sp=.10; }
    float nl=dot(N,sun), lit=smoothstep(-.12,.42,nl), up=N.y*.5+.5, rim=pow(1.-max(dot(N,E),0.),3.); if(k==8.) lit=smoothstep(-.35,.45,nl);
    vec3 o=mix(c*mix(vec3(.46,.40,.38),vec3(.50,.58,.76),up),c*vec3(1.20,1.08,.90),lit); o+=pow(max(dot(N,normalize(sun+E)),0.),gl)*sp*vec3(1.,.97,.90)*(.25+.75*lit); o+=c*rim*(k==8.?vec3(.42,.20,.12):vec3(.14,.15,.17))*(.4+.6*lit);
    gl_FragColor=vec4(o,${o.soft ? 'vM.z' : '1.'});
    #include <colorspace_fragment>
  }` });
export const skin = skinOf(), ink = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: `void main(){ mat4 m=modelMatrix;
    #ifdef USE_INSTANCING
      m=modelMatrix*instanceMatrix;
    #endif
    vec4 w=m*vec4(position,1.); w.xyz+=normalize(mat3(m)*normal)*clamp(distance(cameraPosition,w.xyz)*.0017,.0012,.006); gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `void main(){ gl_FragColor=vec4(.075,.045,.035,1.);
    #include <colorspace_fragment>
  }` });

// ---------- shaping
export class Form {
  constructor() { this.p = []; this.c = []; this.m = []; this.i = []; this.T = new THREE.Matrix4(); this.S = []; }
  at(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { this.S.push(this.T.clone()); this.T.multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? V(...s) : V(s, s, s))); return this; }
  up() { this.T = this.S.pop(); return this; }
  // a sheet: f(u, v), both 0 to 1, gives a point. col can be a colour or a function of (u, v, point)
  sheet(f, nu, nv, col, mat = 0, dirt = 0, wet = 0) { const b = this.p.length / 3, q = V(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = f(i / nu, j / nv), c = typeof col === 'function' ? col(i / nu, j / nv, a) : col; q.set(...a).applyMatrix4(this.T); this.p.push(q.x, q.y, q.z); this.c.push(...rgb(c)); this.m.push(mat, wet, dirt); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = b + j * (nu + 1) + i; this.i.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); } return this; }
  // a pipe along a bent line; r is one radius for each point, or one for all; flat squeezes it
  pipe(pts, r, seg, col, mat = 0, { dirt = 0, flat = 1, ends = true, n = 0 } = {}) {
    const c = new THREE.CatmullRomCurve3(pts.map(a => V(...a))), m = n || Math.max(2, (pts.length - 1) * 5), fr = c.computeFrenetFrames(m, false), R = t => { if (typeof r === 'number') return r; const q = t * (r.length - 1), a = Math.min(r.length - 2, q | 0); return lerp(r[a], r[a + 1], smooth(0, 1, q - a)); }, P = []; for (let j = 0; j <= m; j++) P.push(c.getPointAt(j / m));
    return this.sheet((u, v) => { const e = ends ? .5 / m : 0, j = Math.round(v * m), t = j / m, rr = (ends && (j === 0 || j === m) ? .55 : 1) * R(t), a = u * 2 * PI, N = fr.normals[j], B = fr.binormals[j], o = P[j], T = fr.tangents[j], k = ends ? (j === 0 ? -rr * .5 : j === m ? rr * .5 : 0) : 0; return [0, 1, 2].map(i => o.getComponent(i) + (N.getComponent(i) * Math.cos(a) + B.getComponent(i) * Math.sin(a) * flat) * rr + T.getComponent(i) * k); }, seg, m, col, mat, dirt).cap(seg, m, ends, P, R, fr, col, mat, dirt);
  }
  cap(seg, m, ends, P, R, fr, col, mat, dirt) { if (!ends) return this; const n = this.p.length / 3, first = n - (seg + 1) * (m + 1), last = n - seg - 1, q = V(); for (const [s, o, T, r, f] of [[first, P[0], fr.tangents[0], R(0), -1], [last, P[m], fr.tangents[m], R(1), 1]]) { const b = this.p.length / 3; q.copy(o).addScaledVector(T, f * r * .8).applyMatrix4(this.T); this.p.push(q.x, q.y, q.z); this.c.push(...rgb(typeof col === 'function' ? col(0, f < 0 ? 0 : 1, [q.x, q.y, q.z]) : col)); this.m.push(mat, 0, dirt); for (let i = 0; i < seg; i++) f < 0 ? this.i.push(b, s + i, s + i + 1) : this.i.push(b, s + i + 1, s + i); } return this; }
  // a turned shape, like a bucket: prof = [radius, height]
  turn(prof, seg, col, mat = 0, dirt = 0) { const n = prof.length - 1; return this.sheet((u, v) => { const [r, y] = prof[Math.round(v * n)], a = -u * 2 * PI; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, seg, n, (u, v, p) => typeof col === 'function' ? col(u, v, p) : col, mat, dirt); }
  // a block with round edges; bend(p, n) may push each point about
  block(w, h, d, r, n, col, mat = 0, { bend, dirt = 0 } = {}) {
    const H = [w / 2, h / 2, d / 2]; for (let f = 0; f < 3; f++) for (const s of [-1, 1]) { const a = (f + 1) % 3, b = (f + 2) % 3; this.sheet((u, v) => { const p = [0, 0, 0]; if (s < 0) u = 1 - u; const e = x => { const t = x * 2 - 1; return Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.35); }; p[f] = s * H[f]; p[a] = e(u) * H[a]; p[b] = e(v) * H[b]; const q = p.map((x, i) => clamp(x, -H[i] + r, H[i] - r)), N = V(p[0] - q[0], p[1] - q[1], p[2] - q[2]).normalize(), o = [q[0] + N.x * r, q[1] + N.y * r, q[2] + N.z * r]; return bend ? bend(o, N) : o; }, n, n, col, mat, dirt); } return this;
  }
  ball(rx, ry, rz, n, col, mat = 0, o = {}) { return this.sheet((u, v) => { const a = -u * 2 * PI, b = (v - .5) * PI, k = o.lump ? 1 + o.lump * (Math.sin(Math.cos(a) * 3.1 * Math.cos(b) + (o.seed || 0)) + Math.sin(Math.sin(b) * 3.7 + (o.seed || 0) * 2) + Math.sin(Math.sin(a) * 2.9 * Math.cos(b) + (o.seed || 0) * 3)) : 1; return [Math.cos(b) * Math.cos(a) * rx * k, Math.sin(b) * ry * k, Math.cos(b) * Math.sin(a) * rz * k]; }, n, Math.max(4, n * .6 | 0), col, mat, o.dirt || 0); }
  geo() {       // points that lie on each other share one normal, so that the seams disappear
    const g = new THREE.BufferGeometry(), N = new Map(), p = this.p, key = i => `${Math.round(p[i * 3] * 4e3)},${Math.round(p[i * 3 + 1] * 4e3)},${Math.round(p[i * 3 + 2] * 4e3)},${this.m[i * 3]}`, a = V(), b = V(), c = V(), K = []; for (let i = 0; i < p.length / 3; i++) { const k = key(i); let n = N.get(k); if (!n) N.set(k, n = V()); K.push(n); }
    for (let i = 0; i < this.i.length; i += 3) { const [x, y, z] = [this.i[i], this.i[i + 1], this.i[i + 2]]; a.fromArray(p, x * 3); b.fromArray(p, y * 3).sub(a); c.fromArray(p, z * 3).sub(a); b.cross(c); for (const q of [x, y, z]) K[q].add(b); }
    const n = []; for (const q of K) { const l = q.length() || 1; n.push(q.x / l, q.y / l, q.z / l); } const f = (k, v) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); f('position', p); f('normal', n); f('col', this.c); f('mat', this.m); g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
  mesh(line = true) { const g = this.geo(), G = new THREE.Group(), a = new THREE.Mesh(g, skin); a.frustumCulled = false; G.add(a); if (line) { const b = new THREE.Mesh(g, ink); b.frustumCulled = false; G.add(b); } return G; }
}
const wob = (p, k, s = 0) => Math.sin(p[0] * 31 * k + s) * Math.sin(p[1] * 37 * k + s * 2 + 1) * Math.sin(p[2] * 29 * k + s * 3 + 2);

// ---------- the hands. The stick they hold runs along y through the middle; the arm leaves at the back (+x, +z). r = how thick the thing is that they hold
export function hand(f, tone, sleeve, { r = .018, left = false, arm = .30, out = [.55, -.25, .80] } = {}) {
  const s = left ? -1 : 1, c = new THREE.Color(tone), dark = '#' + c.clone().multiplyScalar(.72).getHexString(), palm = '#' + c.clone().lerp(new THREE.Color('#d9a07c'), .45).getHexString(), nail = '#' + c.clone().lerp(new THREE.Color('#f0c4ac'), .62).getHexString(), P = (a, R, y) => [Math.cos(a) * R * s, y, Math.sin(a) * R];
  for (let i = 0; i < 4; i++) { const y = (1.5 - i) * .0225, th = [.0108, .0114, .0110, .0096][i], R = r + th * .93, a0 = .62, len = [3.5, 3.75, 3.6, 3.25][i] * Math.min(1, .034 / (R + .006)) ** .5, pts = [], rad = []; for (let j = 0; j <= 9; j++) { const t = j / 9; pts.push(P(a0 - len * t, R + (j === 0 ? .006 : 0), y + (i - 1.5) * .0012 * j * .4)); rad.push(th * (1 - .22 * t) * (1 + .11 * Math.exp(-(((t - .30) / .07) ** 2)) + .09 * Math.exp(-(((t - .66) / .07) ** 2)))); } f.pipe(pts, rad, 12, (u, v) => v > .96 ? palm : Math.abs(v - .30) < .025 || Math.abs(v - .66) < .025 ? dark : tone, M.skin, { dirt: .8, n: 30 });
    { const a = a0 - len * .955, q = P(a, R + th * .66, y); f.at(q[0], q[1], q[2], 0, -(left ? PI - a : a), 0).ball(.0028, th * .60, th * .74, 10, nail, M.skin).up(); } }
  // the thumb comes round the other way and lies on the first finger
  f.pipe([P(1.5, r + .026, .010), P(2.05, r + .021, .030), P(2.75, r + .0155, .043), P(3.5, r + .0135, .047), P(3.95, r + .0125, .046)], [.0175, .0158, .0130, .0128, .0100], 12, tone, M.skin, { dirt: .8, n: 22 }); { const q = P(3.78, r + .0235, .047); f.at(q[0], q[1], q[2], 0, -(left ? PI - 3.78 : 3.78), 0).ball(.003, .0085, .0095, 10, nail, M.skin).up(); }
  // palm, back of the hand with its knuckles, wrist and arm
  const B = P(1.02, r + .019, -.002), bend = (p, n) => { const k = smooth(-.042, .05, p[0]); return [p[0] * (1 - .16 * (p[1] / .046) ** 4), p[1] * (1 - .16 * (1 - k)) * (1 - .10 * (p[0] / .043) ** 4), p[2] * (1 - .12 * k) + n.z * .0028 * Math.max(0, Math.cos(p[1] / .0225 * 2 * PI + PI)) * smooth(-.005, .035, p[0] * -1)]; };
  f.at(B[0], B[1], B[2], 0, s * (-1.02 + PI / 2 + PI), 0).block(.086, .092, .036, .0172, 12, tone, M.skin, { bend, dirt: .8 }).up();
  const o = V(out[0] * s, out[1], out[2]).normalize(), w = P(1.25, r + .030, -.006), at = d => [w[0] + o.x * d, w[1] + o.y * d, w[2] + o.z * d];
  f.pipe([at(-.012), at(.035), at(.075), at(.15), at(arm)], [.027, .0265, .0262, .036, .043], 18, tone, M.skin, { flat: .84, dirt: .5, n: 20 });
  f.pipe([at(arm - .055), at(arm - .045), at(arm + .02), at(arm + .22), at(arm + .30), at(arm + .335)], [.046, .0535, .0545, .061, .054, .016], 20, (u, v) => Math.abs(v - .12) < .03 ? '#' + new THREE.Color(sleeve).multiplyScalar(.7).getHexString() : sleeve, M.paper, { n: 24 }); return f;
}

// ---------- the shovel. The tip lies at 0, the stick goes up along y, the hollow side looks to -z
export const BLADE = [0, .135, -.075];       // the middle of the blade, where the load lies
export function shovel(f) {
  const bend = ([x, y, z]) => { const a = .52 * smooth(.30, .20, y), dy = y - .27, c = Math.cos(a), s = Math.sin(a); return y > .30 ? [x, y, z] : [x, .27 + dy * c - z * s * 0 + 0, z + dy * s]; };
  const edge = v => .112 * Math.sqrt(1 - (1 - clamp(v / .42, 0, 1)) ** 2.3) * (1 - .05 * smooth(.6, 1, v)), face = (u, v) => { const x = (u * 2 - 1), w = edge(v) + .0006; return [x * w, v * .285, -.030 * x * x * smooth(0, .3, v) + .016 * Math.exp(-((x / .16) ** 2)) * smooth(.35, 1, v) - .012 * smooth(.93, 1, v) * (1 - Math.exp(-((x / .25) ** 2)))]; };
  f.sheet((u, v) => { const t = u * 2, a = face(t < 1 ? t : 2 - t, v); a[2] += t < 1 ? 0 : .0042; return bend(a); }, 44, 22, (u, v) => v < .16 ? '#d3d9dc' : '#9aa4aa', M.steel, .55);
  for (const x of [-.008, .008]) f.at(0, .315 + x * 2, .0165 * (x < 0 ? 1 : 1)).ball(.0055, .0055, .003, 8, '#6f787e', M.steel).up();
  f.pipe([[0, .232, .012], [0, .27, .006], [0, .33, 0], [0, .44, 0]], [.0150, .0195, .0215, .0190], 18, '#87929a', M.steel, { dirt: .45, n: 18 });
  f.pipe([[0, .40, 0], [.001, .62, .003], [-.001, .84, .001], [0, 1.02, 0]], [.0165, .0172, .0168, .0160], 16, (u, v) => v < .08 ? '#7a5030' : '#b98a55', M.wood, { n: 20 });
  f.pipe([[0, .985, 0], [0, 1.02, 0], [.032, 1.055, 0], [.052, 1.105, 0]], [.0190, .0165, .0120, .0125], 12, '#87929a', M.steel, { n: 16 }); f.pipe([[0, .99, 0], [0, 1.02, 0], [-.032, 1.055, 0], [-.052, 1.105, 0]], [.0185, .0165, .0120, .0125], 12, '#87929a', M.steel, { n: 16 }); f.pipe([[-.064, 1.108, 0], [-.03, 1.108, 0], [.03, 1.108, 0], [.064, 1.108, 0]], [.0150, .0165, .0165, .0150], 14, '#a8733f', M.wood, { n: 14 }); return f;
}
// what lies on the blade: a little heap that can be made bigger and smaller
export function load(f, col, mat) { f.sheet((u, v) => { const a = -u * 2 * PI, r = v, h = (1 - r * r) * .5 + .5 * Math.exp(-r * r * 3.4) * (1 - r), x = Math.cos(a) * r, y = Math.sin(a) * r, l = .07 * (Math.sin(a * 3 + r * 5) + Math.sin(a * 5 - r * 7)) * r * (1 - r) * 3; return [x * .094, y * .115, -(h + l) * .062]; }, 36, 14, col, mat); return f; }

// ---------- bricks: hand made clay, no two the same
export const BR = [.222, .072, .106];
export function brick(f, seed = 0, col = '#b5563a') { const [w, h, d] = BR; return f.block(w, h, d, .0065, 14, (u, v, p) => { const q = wob(p, .9, seed); return q > .22 ? '#c9704c' : q < -.25 ? '#96412a' : col; }, M.brick, { bend: (p, n) => { const top = n.y > .8, e = Math.max(Math.abs(p[0]) / (w / 2 - .034), Math.abs(p[2]) / (d / 2 - .022)), frog = top ? -.0095 * smooth(1, .80, e) : 0, k = wob(p, 1.6, seed) * .0017 + wob(p, 4, seed * 3) * .0009, chip = Math.max(0, wob(p, .8, seed * 5 + 1) - .34) * .018 * (1 - Math.min(1, Math.abs(n.x) > .9 || Math.abs(n.y) > .9 || Math.abs(n.z) > .9 ? 1 : 0)); return [p[0] + n.x * (k - chip), p[1] + n.y * (k - chip) + frog, p[2] + n.z * (k - chip)]; } }); }
// ---------- a cement bag of thick paper, lying down; the mouth is at -z. full = 1 to 0
const sack = full => (x, z, top) => { const e = (1 - Math.abs(x) ** 3.2) ** .5 * (1 - Math.abs(z) ** 4.5) ** .5, w = .010 * Math.sin(x * 9 + z * 5) * Math.sin(z * 11 - x * 4) + .006 * Math.sin(x * 23 + Math.sin(z * 9) * 2); return top ? .012 + (.150 * full + .012) * e + w * (.5 + 1.4 * (1 - full)) * e : .006 * (1 - e); };
export function bag(f, full = 1) { const s = sack(full), W = .215, D = .30, pt = (u, v, top) => { const x = u * 2 - 1, z = v * 2 - 1; return [x * W * (1 - .05 * z * z), s(x * .995, z * .995, top), z * D * (1 - .03 * x * x)]; }; const col = (u, v) => { const z = v * 2 - 1; return Math.abs(z) > .93 ? '#b9a678' : Math.abs(Math.abs(z) - .80) < .035 ? '#2f7f5a' : '#dccfae'; }; f.sheet((u, v) => pt(u, v, true), 44, 52, col, M.paper).sheet((u, v) => pt(1 - u, v, false), 20, 24, '#cdbf9c', M.paper);
  for (const z of [-1, 1]) f.sheet((u, v) => { const x = (u * 2 - 1) * W * .97; return [x, .010 + .016 * full + .020 * v * (1 + .3 * Math.sin(u * 19)), z * (D + .004 + .028 * v + .004 * Math.sin(u * 31))]; }, 40, 4, (u, v) => v > .55 ? '#8f7c50' : '#b9a678', M.paper); return f; }
let labelT; export function bagLabel(full = 1) {       // the print on the bag
  labelT ||= (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 400; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#2f7f5aee'; x.beginPath(); x.roundRect(36, 30, 440, 190, 22); x.fill(); x.fillStyle = '#fff6dd'; x.font = '800 108px SinhalaV'; x.fillText('සිමෙන්ති', 256, 122, 400); x.fillStyle = '#2f5a48'; x.font = '800 62px Baloo'; x.fillText('CEMENT', 256, 274); x.font = '800 46px Baloo'; x.fillText('50 kg', 256, 340); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 420; i++) { x.globalAlpha = .5; x.fillRect(Math.random() * 512, Math.random() * 400, 1 + Math.random() * 5, 1 + Math.random() * 2); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const g = new THREE.PlaneGeometry(1, 1, 26, 22), p = g.attributes.position, s = sack(full); for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 1.36, z = -p.getY(i) * 1.02; p.setXYZ(i, x * .215, s(x, z, true) + .0022, z * .30); } const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: labelT, transparent: true, color: '#efe6d6', polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.renderOrder = 1; return m;
}
// ---------- a steel bucket with water in it, standing at 0; the rim is .29 high
export function bucket(f) {
  const o = []; for (let i = 0; i <= 22; i++) { const t = i / 22; let r = lerp(.108, .150, t); r += .0042 * (Math.exp(-(((t - .28) / .035) ** 2)) + Math.exp(-(((t - .72) / .035) ** 2))); o.push([r, .004 + t * .278]); } o.push([.1555, .284], [.1575, .289], [.1555, .294], [.1495, .292]); for (let i = 10; i >= 0; i--) { const t = i / 10; o.push([lerp(.105, .147, t), .012 + t * .274]); } o.push([.002, .012]);
  f.turn(o, 40, (u, v) => '#a9b6bf', M.steel, .30).turn([[.002, .004], [.106, .004]], 30, '#8c989f', M.steel, .4); for (const s of [-1, 1]) { f.at(s * .156, .262, 0).block(.014, .040, .034, .005, 5, '#7f8b92', M.steel).up(); f.at(s * .165, .268, 0).ball(.006, .006, .006, 8, '#616b71', M.steel).up(); }
  f.pipe([[-.168, .268, 0], [-.166, .33, .02], [-.11, .42, .05], [0, .455, .06], [.11, .42, .05], [.166, .33, .02], [.168, .268, 0]], .0042, 8, '#6f7a80', M.steel, { n: 40 }); f.pipe([[-.048, .449, .0585], [0, .4555, .0605], [.048, .449, .0585]], [.0125, .0135, .0125], 14, '#a8733f', M.wood, { n: 10 }); return f;
}
// ---------- the trowel: tip at 0 pointing to -z, flat side down, the handle stands up at the back
export function trowel(f) {
  f.sheet((u, v) => { const t = u * 2, x = (t < 1 ? t : 2 - t) * 2 - 1, w = .062 * (v < .72 ? Math.pow(v / .72, .82) : 1 - .22 * smooth(.72, 1, v)) + .0008; return [x * w, (t < 1 ? .0042 : 0) + .0022 * x * x + .004 * v * v, v * .205]; }, 36, 20, (u, v) => '#c4ccd0', M.steel, .5);
  f.pipe([[0, .004, .150], [0, .012, .185], [0, .040, .215], [0, .058, .240], [0, .066, .275]], [.0060, .0085, .0068, .0065, .0070], 10, '#8f9aa1', M.steel, { n: 20 }); f.pipe([[0, .066, .262], [0, .067, .275], [0, .069, .32], [0, .071, .375], [0, .072, .392]], [.0140, .0160, .0178, .0162, .0130], 16, (u, v) => v < .12 ? '#6f787e' : '#a8642f', M.wood, { n: 20 }); return f;
}
// ---------- a spirit level .70 long; the glass is in the middle on top
export function spirit(f) {
  f.block(.70, .060, .026, .0035, 10, (u, v, p) => Math.abs(p[0]) > .335 ? '#2b2b33' : '#e8b62a', M.plain); for (const y of [-1, 1]) f.at(0, y * .0265, 0).block(.69, .007, .0285, .002, 3, '#c9992a', M.plain).up(); for (const x of [-.22, .22]) f.sheet((u, v) => { const a = -u * 2 * PI; return [x + Math.cos(a) * .026 * (.5 + .5 * v), Math.sin(a) * .016 * (.5 + .5 * v), .0136]; }, 24, 1, '#2b2b33', M.plain);
  f.at(0, .0, 0).block(.100, .046, .0285, .004, 4, '#2b2b33', M.plain).up(); f.pipe([[-.040, .008, .0165], [0, .011, .0165], [.040, .008, .0165]], .0105, 14, '#c9f04a', M.glass, { n: 14 }); for (const x of [-.0135, .0135]) f.pipe([[x, -.003, .0240], [x, .010, .0278], [x, .0215, .0235]], .0011, 6, '#1b1a2b', M.plain); return f;
}
// ---------- the steel pan that every mason carries mortar in
export function pan(f) { const o = []; for (let i = 0; i <= 12; i++) { const t = i / 12; o.push([.20 * Math.sin(t * 1.28) / Math.sin(1.28), .004 + .098 * (1 - Math.cos(t * 1.28)) / (1 - Math.cos(1.28))]); } o.push([.207, .104], [.2095, .100], [.206, .096]); f.turn(o, 44, '#6f7a80', M.steel, .8).turn(o.slice(0, 13).map(([r, y]) => [r, y - .003]), 36, '#5f6a70', M.steel, .6); return f; }
export function stone(f, s, seed) { const t = ['#8f8a86', '#a39b90', '#7b7875', '#9a8f80'][seed % 4]; return f.ball(s, s * .74, s * .86, 14, t, M.stone, { lump: .085, seed: seed * 1.7 }); }
// ---------- boards: each plank has its own ends and its own colour
export function planks(f, w, d, n, rim = true) { const q = w / n; for (let i = 0; i < n; i++) f.at(-w / 2 + q * (i + .5), .018, (i * 7 % 5 - 2) * .003).block(q - .005, .032, d, .004, 6, ['#b08a5a', '#a67c4c', '#bb9463', '#9c7446'][i * 3 % 4], M.wood, {}).up(); if (rim) { for (const s of [-1, 1]) { f.at(0, .045, s * (d / 2 + .012), 0, 0, PI / 2).block(.075, w + .05, .026, .004, 6, '#8f6a3e', M.wood).up(); f.at(s * (w / 2 + .012), .045, 0, PI / 2, 0, 0).block(.026, d, .075, .004, 6, '#97703f', M.wood).up(); } } return f; }
// ---------- a claw hammer. The face that strikes is at 0 and looks down, the handle runs to +z
export function hammer(f) {
  f.turn([[.001, 0], [.0125, .0005], [.0155, .003], [.0155, .016], [.0118, .022], [.0118, .036]], 22, '#9aa4ab', M.steel, .1); f.at(0, .052, .001).block(.027, .036, .034, .006, 8, '#7d888f', M.steel).up();
  for (const s of [-1, 1]) f.pipe([[s * .006, .066, 0], [s * .007, .086, -.004], [s * .010, .104, -.016], [s * .013, .115, -.034]], [.0095, .0085, .0068, .0036], 10, '#8b969d', M.steel, { n: 14, flat: .8 });
  f.pipe([[0, .052, -.018], [0, .052, .05], [0, .051, .14], [0, .050, .24], [0, .050, .34]], [.0105, .0100, .0112, .0140, .0155], 16, (u, v) => v > .62 ? '#9a5a30' : '#c08a52', M.wood, { flat: 1.25, n: 26 }); return f;
}
export function nail(f) { return f.turn([[.0005, .0785], [.0078, .0782], [.0086, .0765], [.0078, .0745], [.0030, .0735], [.0030, .012], [.0003, 0]], 14, '#aab4ba', M.steel); }
// ---------- a half round clay tile, its back up, .36 long
export function tile(f, seed = 0, col = '#b8512e') { const g = (u, v, o) => { const a = PI * (1 - u), r = (.078 + .016 * v) - o + .0012 * Math.sin(v * 17 + seed) + .0010 * Math.sin(u * 11 + seed * 2); return [Math.cos(a) * r, Math.sin(a) * r * .82, (v - .5) * .36]; }; return f.sheet((u, v) => { const k = u < .5 ? u * 2 : 2 - u * 2; return g(k, v, u < .5 ? 0 : .012); }, 40, 16, (u, v, p) => wob(p, 1.1, seed) > .2 ? '#cc6b40' : wob(p, .7, seed + 3) < -.25 ? '#96412a' : col, M.brick, .5); }
// ---------- half a coconut, cut side down: the old way to polish a floor
export function coconut(f) { const o = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI / 2; o.push([Math.cos(a) * .078 + .0006, Math.sin(a) * .072]); } f.turn([[.060, .002], [.070, .0], ...o], 40, (u, v) => v < .14 ? '#e9dcc0' : Math.sin(u * 190 + v * 9) > .1 ? '#7c5436' : '#694428', M.wood, .2); return f; }
// ---------- a wooden float with its handle, face down
export function float(f) { f.at(0, .011, 0).block(.13, .020, .32, .004, 10, '#b98b56', M.wood, { dirt: .9 }).up(); for (const z of [-.075, .075]) f.pipe([[0, .018, z], [0, .040, z * .97], [0, .060, z * .9]], [.017, .014, .015], 12, '#8a5a30', M.wood, { n: 10 }); f.pipe([[0, .066, -.095], [0, .068, 0], [0, .066, .095]], [.0150, .0175, .0150], 14, '#96612f', M.wood, { n: 12 }); return f; }
// ---------- a door leaf or a window, standing at 0, looking to +z. kind as in house-build.js
const slats = (f, x, y, w, h, n, col) => { for (let i = 0; i < n; i++) f.at(x, y + h * ((i + .5) / n - .5), .004, .55, 0, 0).block(w, h / n * 1.02, .007, .002, 3, col, M.wood).up(); };
const rails = (f, w, h, t, d, col, mid = []) => { for (const s of [-1, 1]) { f.at(s * (w - t) / 2, h / 2, 0, 0, 0, PI / 2).block(h, t, d, .005, 8, col, M.wood).up(); f.at(0, s < 0 ? t / 2 : h - t / 2, .0006).block(w - t * 2 + .004, t, d - .003, .005, 8, col, M.wood).up(); } for (const y of mid) f.at(0, y, .0006).block(w - t * 2 + .004, t * .8, d - .003, .005, 8, col, M.wood).up(); };
export function door(f, col = '#2f7f5a', kind = 0) { const w = .84, h = 1.95, dark = '#' + new THREE.Color(col).multiplyScalar(.74).getHexString(), lite = '#' + new THREE.Color(col).lerp(new THREE.Color('#ffffff'), .14).getHexString(); rails(f, w, h, .105, .042, col, [.98]);
  const panel = (x, y, a, b) => { f.at(x, y, -.004).block(a, b, .016, .003, 4, dark, M.wood).up(); f.at(x, y, .004).block(a - .06, b - .06, .020, .009, 6, lite, M.wood).up(); }; for (const s of [-1, 1]) panel(s * .158, .52, .29, .78); f.at(0, .52, .001, 0, 0, PI / 2).block(.80, .05, .040, .005, 6, col, M.wood).up();
  if (kind === 2) { f.at(0, 1.44, 0).block(.62, .80, .008, .002, 3, '#9cc7d4', M.glass).up(); f.at(0, 1.44, .002, 0, 0, PI / 2).block(.82, .032, .030, .004, 4, col, M.wood).up(); f.at(0, 1.44, .003).block(.63, .032, .030, .004, 4, col, M.wood).up(); } else { for (const s of [-1, 1]) panel(s * .158, 1.44, .29, .80); f.at(0, 1.44, .001, 0, 0, PI / 2).block(.82, .05, .040, .005, 6, col, M.wood).up(); }
  f.at(.355, .99, .026).block(.034, .15, .008, .003, 4, '#c8a24a', M.steel).up(); f.pipe([[.355, 1.01, .026], [.355, 1.01, .052], [.335, 1.01, .060], [.275, 1.005, .060]], [.0085, .0080, .0085, .0070], 12, '#d8b45a', M.steel, { n: 18 }); for (const y of [.25, 1.68]) f.pipe([[-.424, y - .05, .018], [-.424, y, .018], [-.424, y + .05, .018]], .0085, 10, '#8a949a', M.steel, { n: 6 }); return f; }
export function windowLeaf(f, col = '#2f7f5a', kind = 0) { const w = .98, h = .94, lite = '#' + new THREE.Color(col).lerp(new THREE.Color('#ffffff'), .12).getHexString(); rails(f, w, h, .070, .060, '#fff1d6'); if (kind === 0) { for (const s of [-1, 1]) { f.at(s * .2105, .074, .006); rails(f, .405, .792, .052, .034, col, [.396]); slats(f, 0, .218, .30, .30, 9, lite); slats(f, 0, .575, .30, .30, 9, lite); f.up(); } f.pipe([[.018, .44, .030], [.018, .47, .046], [.018, .50, .030]], .0055, 8, '#d8b45a', M.steel, { n: 10 }); } else { const n = kind === 1 ? 3 : 2; f.at(0, .47, -.004).block(.85, .81, .006, .002, 3, '#9cc7d4', M.glass).up(); for (let i = 1; i < n; i++) f.at(-.42 + .84 * i / n, .47, .004, 0, 0, PI / 2).block(.80, .040, .036, .004, 5, col, M.wood).up(); f.at(0, .62, .003).block(.84, .030, .030, .004, 5, col, M.wood).up(); } return f; }
// ---------- a tin of paint
export function tin(f, col) { f.turn([[.002, .003], [.088, .003], [.091, .006], [.091, .010], [.088, .014], [.088, .045], [.0885, .052], [.0885, .100], [.0885, .148], [.088, .155], [.088, .186], [.091, .190], [.091, .196], [.082, .197], [.080, .190], [.002, .190]], 36, (u, v, p) => p[1] > .050 && p[1] < .150 ? col : p[1] > .188 ? '#c6ced2' : '#aeb9bf', M.steel); f.pipe([[-.090, .165, 0], [-.088, .12, .050], [0, .085, .094], [.088, .12, .050], [.090, .165, 0]], .0026, 6, '#6f7a80', M.steel, { n: 24 }); return f; }
// ---------- a squared beam
export function beam(f, w, h, d, seed = 0) { return f.block(w, h, d, .006, 26, (u, v, p) => wob(p, .35, seed) > .18 ? '#c99a62' : '#b98752', M.wood, { bend: (p, n) => { const k = .0016 * Math.sin(p[0] * 7 + seed) + .0008 * Math.sin(p[0] * 23 + p[1] * 40); return [p[0], p[1] + n.y * k, p[2] + n.z * k]; } }); }
