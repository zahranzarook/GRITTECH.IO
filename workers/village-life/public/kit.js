// Building blocks for the village: simple solids with colours baked in, one toon material and one ink line for everything.
import * as THREE from './three.module.min.js';
import { world, Player } from './rig.js';
let seed = 11; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd(), pick = a => a[rnd() * a.length | 0], reseed = s => { seed = s; };
const cc = {}; const lin = h => cc[h] ||= (c => [c.r, c.g, c.b])(new THREE.Color(h));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _v = V(), _n = V(), _q = new THREE.Quaternion(), UP = V(0, 1, 0);

const FINE = !matchMedia('(pointer:coarse)').matches;
export class Kit {
  constructor() { this.p = []; this.n = []; this.o = []; this.c = []; this.k = []; this.i = []; this.m = new THREE.Matrix4(); this.st = []; this.L = { p: [], n: [], c: [], q: [], s: [], i: [] }; }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.st.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(V(x, y, z), _q.setFromAxisAngle(UP, ry), V(s, s, s))); return this; }
  pop() { this.m = this.st.pop(); return this; }
  // kind: 0 painted solid, 1 leaves, 2 tiles/thatch, 3 cloth or thin leaf (moves in the wind, lit from both sides)
  vert(p, n, o, c, kind) { _v.set(...p).applyMatrix4(this.m); this.p.push(_v.x, _v.y, _v.z); _n.set(...n).transformDirection(this.m); this.n.push(_n.x, _n.y, _n.z); if (o) { _n.set(...o).transformDirection(this.m); this.o.push(_n.x, _n.y, _n.z); } else this.o.push(0, 0, 0); this.c.push(...c); this.k.push(kind); return this.p.length / 3 - 1; }
  // a box; tx/tz shrink the top, line = false leaves out the ink
  box(x, y, z, w, h, d, col, { ry = 0, rx = 0, rz = 0, tx = 1, tz = 1, line = true, kind = 0 } = {}) {
    const c = lin(col), e = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), O = V(x, y, z), H = [w / 2, h / 2, d / 2], r = line && (FINE || Math.min(w, h, d) > .16) ? Math.min(.09, Math.min(w, h, d) * .30) : 0, id = {};
    // three points at each corner, one for each face; the strips between them make the edge look round
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) for (let f = 0; f < 3; f++) { const s = [sx, sy, sz], q = V(...s.map((a, i) => a * (H[i] - (i === f ? 0 : r)))); if (sy > 0) { q.x *= tx; q.z *= tz; } const n = V(); n.setComponent(f, s[f]); id[sx + ',' + sy + ',' + sz + ',' + f] = [this.vert(q.applyQuaternion(e).add(O).toArray(), n.applyQuaternion(e).toArray(), line ? V(...s).normalize().applyQuaternion(e).toArray() : null, c, kind), q, V(...s)]; }
    const g = (s, f) => id[s.join() + ',' + f], put = (A, out) => { const n = V().crossVectors(A[1][1].clone().sub(A[0][1]), A[2][1].clone().sub(A[0][1])), o = out.clone().applyQuaternion(e); if (n.dot(o) < 0) A.reverse(); for (let i = 1; i < A.length - 1; i++) this.i.push(A[0][0], A[i][0], A[i + 1][0]); };
    for (let f = 0; f < 3; f++) { const a = (f + 1) % 3, b = (f + 2) % 3; for (const q of [-1, 1]) { put([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const s = [0, 0, 0]; s[f] = q; s[a] = u; s[b] = v; return g(s, f); }), V().setComponent(f, q)); if (r) for (const u of [-1, 1]) put([[f, -1], [f, 1], [a, 1], [a, -1]].map(([F, v]) => { const s = [0, 0, 0]; s[f] = q; s[a] = u; s[b] = v; return g(s, F); }), V().setComponent(f, q).setComponent(a, u)); } }
    if (r) for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) put([0, 1, 2].map(f => g([sx, sy, sz], f)), V(sx, sy, sz)); return this;
  }
  // a tapered tube from a to b
  tube(a, b, ra, rb, col, { seg = 7, cap = true, line = true, kind = 0 } = {}) {
    if (line && seg > 5) seg += FINE ? 5 : 1; const A = V(...a), B = V(...b), d = B.clone().sub(A).normalize(), u = Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0), s = V().crossVectors(d, u).normalize(), t = V().crossVectors(s, d), c = lin(col), r0 = [], r1 = [];
    for (let i = 0; i <= seg; i++) { const q = i / seg * 6.2832, n = s.clone().multiplyScalar(Math.cos(q)).addScaledVector(t, Math.sin(q)); for (const [r, C, w] of [[r0, A, ra], [r1, B, rb]]) r.push(this.vert(C.clone().addScaledVector(n, w).toArray(), n.toArray(), line ? n.toArray() : null, c, kind)); }
    for (let i = 0; i < seg; i++) this.i.push(r0[i], r1[i], r0[i + 1], r0[i + 1], r1[i], r1[i + 1]);
    if (cap) for (const [C, w, n, f] of [[A, ra, d.clone().negate(), 0], [B, rb, d, 1]]) { if (w < .012) continue; const m = this.vert(C.toArray(), n.toArray(), null, c, kind), e = []; for (let i = 0; i <= seg; i++) { const q = i / seg * 6.2832; e.push(this.vert(C.clone().addScaledVector(s, Math.cos(q) * w).addScaledVector(t, Math.sin(q) * w).toArray(), n.toArray(), null, c, kind)); } for (let i = 0; i < seg; i++) f ? this.i.push(m, e[i + 1], e[i]) : this.i.push(m, e[i], e[i + 1]); }
    return this;
  }
  path(pts, r0, r1, col, o = {}) { const n = pts.length - 1; for (let i = 0; i < n; i++) this.tube(pts[i], pts[i + 1], r0 + (r1 - r0) * i / n, r0 + (r1 - r0) * (i + 1) / n, Array.isArray(col) ? col[i % col.length] : col, { cap: i === n - 1, ...o }); return this; }
  // a round lump; rough makes it knobbly
  blob(x, y, z, rx, ry, rz, col, { detail = 1, rough = 0, kind = 0, line = true, flat = 0 } = {}) {
    if (FINE && detail < 4) detail += 2; const g = BL[detail] ||= (() => { const q = new THREE.IcosahedronGeometry(1, detail), p = q.attributes.position, key = {}, v = [], ix = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(a => a.toFixed(3)).join(); key[k] ??= v.push([p.getX(i), p.getY(i), p.getZ(i)]) - 1; ix.push(key[k]); } return { v, ix }; })(), c = lin(col), a = rnd() * 9, b0 = this.p.length / 3;
    for (const q of g.v) { const s = 1 + rough * (Math.sin(q[0] * 2.6 + a) + Math.sin(q[1] * 3 + a * 2) + Math.sin(q[2] * 2.8 + a * 3)) * .6, n = V(q[0] / rx, q[1] / ry, q[2] / rz).normalize(); this.vert([x + q[0] * rx * s, y + (q[1] < 0 ? q[1] * (1 - flat) : q[1]) * ry * s, z + q[2] * rz * s], n.toArray(), line ? n.toArray() : null, c, kind); }
    for (const j of g.ix) this.i.push(b0 + j); return this;
  }
  // a painted spray of leaves that always faces the eye; n = the way that part of the tree faces, for the light
  leaf(p, n, size, col) { const L = this.L, b = L.p.length / 3, r = rnd() * 6.283, l = rr(.88, 1.12), c = lin(col); _v.set(...p).applyMatrix4(this.m); _n.set(...n).transformDirection(this.m); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { L.p.push(_v.x, _v.y, _v.z); L.n.push(_n.x, _n.y, _n.z); L.c.push(...c); L.q.push(x, y); L.s.push(size, r, l); } L.i.push(b, b + 1, b + 2, b, b + 2, b + 3); return this; }
  // a mass of leaves: a dark round heart with sprays all over it
  puff(x, y, z, rx, ry, rz, col, n, size, { detail = 2, flat = .18 } = {}) { this.blob(x, y, z, rx * .86, ry * .86, rz * .86, col, { detail, rough: .04, kind: 1, line: false, flat }); for (let i = 0; i < n; i++) { const u = 1 - 1.72 * (i + .5) / n, q = Math.sqrt(1 - u * u), a = i * 2.39996 + rx * 7, N = [Math.cos(a) * q, u, Math.sin(a) * q], k = rr(.84, 1.02); this.leaf([x + N[0] * rx * k, y + (u < 0 ? u * (1 - flat) : u) * ry * k, z + N[2] * rz * k], N, size * rr(.85, 1.2), col); } return this; }
  leaves() { const L = this.L; if (!L.i.length) return null; const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); f('position', L.p, 3); f('normal', L.n, 3); f('col', L.c, 3); f('corner', L.q, 2); f('spray', L.s, 3); g.setIndex(L.i); g.computeBoundingSphere(); g.boundingSphere.radius += 1; return g; }
  tri(a, b, c, col, kind = 3, n) { const C = lin(col), N = n || V().crossVectors(V(...b).sub(V(...a)), V(...c).sub(V(...a))).normalize().toArray(); this.i.push(this.vert(a, N, null, C, kind), this.vert(b, N, null, C, kind), this.vert(c, N, null, C, kind)); return this; }
  quad(a, b, c, d, col, kind = 3, n) { return this.tri(a, b, c, col, kind, n).tri(a, c, d, col, kind, n); }
  lathe(prof, col, seg = 14, o = {}) { for (let i = 0; i < prof.length - 1; i++) this.tube([0, prof[i][1], 0], [0, prof[i + 1][1] + .0001, 0], prof[i][0], prof[i + 1][0], Array.isArray(col) ? col[i] : col, { seg, cap: false, ...o }); return this; }
  geo() { const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); f('position', this.p, 3); f('normal', this.n, 3); f('ol', this.o, 3); f('col', this.c, 3); f('kind', this.k, 1); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
const BL = {};

export const FOG = `vec3 haze(vec3 c,float d){ return mix(c,vec3(.50,.69,.77),smoothstep(70.,400.,d)*.80); }`;
// slow cloud shadows that drift over the whole country
export let CLOUD = `float cloud(vec2 q,float t){ float a=sin(q.x*.019+t*.055+sin(q.y*.015)*2.1)*sin(q.y*.022-t*.035+sin(q.x*.012+1.)*2.3); return smoothstep(.22,.42,a+.05*sin(q.x*.33+q.y*.21)*sin(q.y*.4)); }`;
export const indoors = () => { CLOUD = 'float cloud(vec2 q,float t){ return 0.; }'; };      // no clouds under a roof
const INST = `
#ifdef USE_INSTANCING
  mat4 M=modelMatrix*instanceMatrix;
#else
  mat4 M=modelMatrix;
#endif
`;
const WIND = `if(kind>.5&&kind<1.5||kind>2.5){ float a=kind>2.5?.050:.035; float h=clamp(p.y*.25,0.,1.6); w.x+=sin(time*1.5+w.x*.6+w.z*.5)*a*h; w.y+=sin(time*2.1+w.x*.9+w.z)*a*.5*h; }`;
let toonM, inkM, leafM;
function sprayTex() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128); let q = 7; const r = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const k = i / 46, a = r() * 6.283, d = (1 - k) * 74 + r() * 26, b = 120 + k * 95 + r() * 40 | 0, l = 27 + r() * 13; x.save(); x.translate(Math.cos(a) * d, Math.sin(a) * d); x.rotate(a + (r() - .5) * 1.5); const leaf = (s, f) => { x.fillStyle = f; x.beginPath(); x.moveTo(-l * s, 0); x.quadraticCurveTo(-l * .1, -l * .62 * s, l * s, 0); x.quadraticCurveTo(-l * .1, l * .62 * s, -l * s, 0); x.fill(); }; leaf(1, `rgb(${b - 34},${b - 34},${b - 34})`); x.translate(0, -2); leaf(.82, `rgb(${b},${b},${b})`); x.restore(); } const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
export function materials(grass) {
  toonM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...world, tx: { value: grass } }, vertexShader: `attribute vec3 col; attribute float kind; varying vec3 vN,vC,vW; varying float vK,vT; uniform float time;
    void main(){ ${INST} vec3 p=position; vec4 w=M*vec4(p,1.); ${WIND} vW=w.xyz; vN=normalize(mat3(M)*normal); vC=col; vK=kind; vT=fract(sin(dot(floor(M[3].xz*3.),vec2(12.9,78.2)))*437.5); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `precision highp float; varying vec3 vN,vC,vW; varying float vK,vT; uniform vec3 sun; uniform float time; uniform sampler2D tx,shade; uniform vec4 shadeBox; ${FOG} ${CLOUD}
    void main(){ vec3 N=normalize(vN); float thin=step(2.5,vK); if(!gl_FrontFacing&&thin<.5) N=-N; float leaf=step(.5,vK)*step(vK,1.5), tile=step(1.5,vK)*step(vK,2.5);
      vec2 u=vW.xz*.31+vW.y*vec2(.23,.29); vec3 t=texture2D(tx,u*(leaf>.5?.62:1.)).rgb; float b=dot(t,vec3(.4,.5,.1))-.42;
      float nl=dot(N,sun)+b*(leaf>.5?.34:.10); if(thin>.5) nl=.34+b*.3+N.y*.1;
      vec3 c=vC; c*=1.+b*(leaf>.5?.22:thin>.5?.25:.14);
      if(leaf+thin<.5){ vec2 hn=normalize(vec2(N.z,-N.x)+1e-4); float al=dot(vW.xz,hn); vec2 wu=abs(N.y)>.75?vW.xz:vec2(al,vW.y);        // broad brush marks: sun-bleached, stained, a little uneven
        vec3 g1=texture2D(tx,wu*vec2(.11,.075)+.37,2.).rgb, g2=texture2D(tx,wu.yx*vec2(.42,.30)).rgb; float w1=dot(g1,vec3(.4,.5,.1))-.42, w2=dot(g2,vec3(.4,.5,.1))-.42; c*=1.+w1*.62+w2*.34; c=mix(c,c*vec3(1.10,1.,.84),smoothstep(-.05,.12,w1)*.7); c=mix(c,c*vec3(.86,.96,1.05),smoothstep(.02,-.14,w1)*.6);
        float foot=smoothstep(.95,.05,vW.y+w2*2.2)*step(abs(N.y),.6); c=mix(c,c*vec3(.70,.62,.48),foot*.55);
        if(tile>.5){ float row=vW.y*5.2, r=fract(row), id=floor(row), cl=al*4.2+mod(id,2.)*.5, cx=fract(cl)-.5; float one=fract(sin(dot(vec2(id,floor(cl)),vec2(12.9,78.2)))*437.5); c*=(.74+.34*smoothstep(0.,.45,r))*(.84+.32*one)*(1.-.30*smoothstep(.34,.5,abs(cx))); c=mix(c,c*vec3(.72,.86,.62),step(.86,one)*.7); } }
      vec3 E=normalize(cameraPosition-vW); float up=N.y*.5+.5, rim=pow(1.-max(dot(N,E),0.),3.); float lit=leaf>.5?smoothstep(-.10,.30,nl)*.72+smoothstep(.34,.52,nl)*.28:smoothstep(-.06,.12,nl), hi=leaf>.5?smoothstep(.70,.90,nl):smoothstep(.62,.80,nl);
      if(leaf>.5){ c*=mix(vec3(.80,.90,1.04),vec3(1.14,1.05,.80),up)*mix(vec3(.90,1.,.92),vec3(1.12,1.03,.82),vT); }
      else if(thin<.5){ float ts=smoothstep(.30,.70,texture2D(shade,(vW.xz-sun.xz/sun.y*vW.y-shadeBox.xy)/shadeBox.zw).g); lit*=mix(ts,1.,smoothstep(3.6,6.5,vW.y)); hi*=lit; }
      lit*=1.-.62*cloud(vW.xz,time);
      vec3 dark=leaf+thin>.5?c*vec3(.40,.62,.52):c*mix(vec3(.54,.50,.44),vec3(.46,.56,.80),up)+vec3(.008,.014,.03); vec3 o=mix(dark,c*vec3(1.20,1.06,.82)+hi*c*(leaf>.5?vec3(.42,.34,.02):vec3(.13,.10,.03)),lit);
      o+=c*(leaf>.5?vec3(.34,.36,.10):vec3(.16,.14,.10))*rim*(.25+.75*lit); o*=mix(.74,1.,smoothstep(-.05,.55,vW.y+b));
      gl_FragColor=vec4(haze(o,distance(cameraPosition,vW)),1.);
      #include <colorspace_fragment>
    }` });
  inkM = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { ...world, px: Player.px }, vertexShader: `attribute vec3 ol; attribute float kind; uniform float px,time; varying float vD;
    void main(){ ${INST} vec3 p=position; vec4 w=M*vec4(p,1.); ${WIND} float d=distance(cameraPosition,w.xyz); vD=d; if(dot(ol,ol)<.1){ gl_Position=vec4(0.,0.,-9.,1.); return; } w.xyz+=normalize(mat3(M)*ol)*clamp(d*px*.80,.003,.05); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying float vD; ${FOG} void main(){ gl_FragColor=vec4(haze(vec3(.085,.050,.040),vD*2.),1.);
    #include <colorspace_fragment>
    }` });
  leafM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { ...world, tx: { value: sprayTex() } }, vertexShader: `attribute vec3 col,spray; attribute vec2 corner; varying vec3 vN,vC,vW; varying vec2 vU; varying float vL,vT; uniform float time;
    void main(){ ${INST} vec4 w=M*vec4(position,1.); float h=clamp(position.y*.25,.15,1.6); w.x+=sin(time*1.5+w.x*.6+w.z*.5)*.05*h; w.y+=sin(time*2.1+w.x*.9+w.z)*.03*h; float r=spray.y+sin(time*1.7+w.x*2.+w.z*1.3)*.10, cs=cos(r), sn=sin(r), sz=spray.x*length(M[0].xyz); vec2 k=vec2(corner.x*cs-corner.y*sn,corner.x*sn+corner.y*cs);
      vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vN=normalize(normalize(mat3(M)*normal)+(X*k.x+Y*k.y)*.34); vC=col; vL=spray.z; vU=corner*.5+.5; vT=fract(sin(dot(floor(M[3].xz*3.),vec2(12.9,78.2)))*437.5); vW=w.xyz; vec4 v=viewMatrix*w; v.xy+=k*sz; v.z+=sz*.30; gl_Position=projectionMatrix*v; }`,
    fragmentShader: `precision highp float; varying vec3 vN,vC,vW; varying vec2 vU; varying float vL,vT; uniform vec3 sun; uniform float time; uniform sampler2D tx; ${FOG} ${CLOUD}
    void main(){ vec4 t=texture2D(tx,vU); float d=distance(cameraPosition,vW), a=t.a*(1.+smoothstep(20.,120.,d)*.8); a=clamp((a-.5)/max(fwidth(a),.0001)+.5,0.,1.); if(a<.35) discard; vec3 N=normalize(vN); float b=t.r-.68, nl=dot(N,sun)+b*.55, up=N.y*.5+.5, lit=(smoothstep(-.12,.22,nl)*.62+smoothstep(.30,.50,nl)*.38)*(1.-.62*cloud(vW.xz,time)), hi=smoothstep(.74,.92,nl);
      vec3 c=vC*(1.+b*.85)*vL; c*=mix(vec3(.74,.90,1.02),vec3(1.16,1.04,.76),up)*mix(vec3(.90,1.,.92),vec3(1.14,1.03,.80),vT);
      vec3 o=mix(c*vec3(.30,.50,.44),c*vec3(1.22,1.10,.78)+hi*c*vec3(.55,.42,.0),lit); vec3 E=normalize(cameraPosition-vW); o+=c*vec3(.50,.46,.08)*pow(max(dot(-E,sun),0.),2.)*(1.-lit)*.8; gl_FragColor=vec4(haze(o,d),a);
      #include <colorspace_fragment>
    }` });
}
// one solid thing in the scene
export function solid(S, kit, { line = true, x = 0, y = 0, z = 0, ry = 0 } = {}) { const g = kit.geo(), G = new THREE.Group(), a = new THREE.Mesh(g, toonM); a.renderOrder = 1; G.add(a); if (line) { const b = new THREE.Mesh(g, inkM); b.renderOrder = 1; G.add(b); } { const l = kit.leaves(); if (l) { const c = new THREE.Mesh(l, leafM); c.renderOrder = 1; G.add(c); } } G.position.set(x, y, z); G.rotation.y = ry; S.add(G); if (statics.on && !y) { g.computeBoundingSphere(); const c = V().copy(g.boundingSphere.center).applyAxisAngle(UP, ry); statics.list.push({ G, ink: G.children[1], x: x + c.x, z: z + c.z, r: g.boundingSphere.radius }); } return G; }
export const statics = { on: false, list: [] };
// many copies, grouped by map square so the ones behind the camera cost nothing. list = [x, y, z, turn, size]
const groups = [];
export function many(S, kit, list, { cell = 46, line = true, far = 260, inkFar = 62, lo, lo2 } = {}) {
  const g = kit.geo(), g2 = lo && lo.geo(), g3 = lo2 ? lo2.geo() : g2, l1 = kit.leaves(), l2 = lo?.leaves() || l1, l3 = lo2?.leaves() || l2, by = {}, q = new THREE.Quaternion(), m = new THREE.Matrix4(); for (const e of list) (by[(e[0] / cell | 0) + ',' + (e[2] / cell | 0) + (e[0] < 0) + (e[2] < 0)] ||= []).push(e);
  for (const k in by) { const L = by[k], c = V(); L.forEach(e => c.add(V(e[0], 0, e[2]))); c.multiplyScalar(1 / L.length); const [lv, ...ms] = [l1 && leafM, toonM, line && inkM].filter((m, i) => m || !i).map(mat => { if (!mat) return null; const I = new THREE.InstancedMesh(mat === leafM ? l1 : g, mat, L.length); L.forEach((e, i) => I.setMatrixAt(i, m.compose(V(e[0], e[1], e[2]), q.setFromEuler(new THREE.Euler(e[5] || 0, e[3], 0)), V(e[4], e[6] || e[4], e[4])))); I.computeBoundingSphere(); I.renderOrder = 1; S.add(I); return I; }); groups.push({ c, r: ms[0].boundingSphere.radius, ms, far, inkFar, g, g2, g3, lv, l1, l2, l3 }); }
}
export function lod(cam) { for (const g of groups) { const d = Math.hypot(cam.position.x - g.c.x, cam.position.z - g.c.z) - g.r; g.ms[0].visible = d < g.far; if (g.lv) { g.lv.visible = d < g.far; g.lv.geometry = d < NEAR ? g.l1 : d < 85 ? g.l2 : g.l3; } if (g.ms[1]) g.ms[1].visible = d < g.inkFar; if (g.g2) for (const m of g.ms) m.geometry = d < NEAR ? g.g : d < 85 ? g.g2 : g.g3; } for (const o of statics.list) { const d = Math.hypot(cam.position.x - o.x, cam.position.z - o.z) - o.r; o.G.visible = d < (o.far || 330); if (o.ink) o.ink.visible = d < 75; } }
const NEAR = matchMedia('(pointer:coarse)').matches ? 16 : 26;
// a painted board or cloth: draw() paints it on a canvas
export function sign(w, h, pxW, draw) { const c = document.createElement('canvas'); c.width = pxW; c.height = Math.round(pxW * h / w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const go = () => { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); draw(x, c.width, c.height); t.needsUpdate = true; }; go(); document.fonts?.ready.then(go); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.renderOrder = 2; m.again = go; return m; }
