// The cricket field, in its own corner of the village: ground, grass, fence with flags, ball and stumps.
import * as THREE from './three.module.min.js';
import { world } from './rig.js';
import { makeFolk } from './folk.js';
import { buildPark, boards } from './map.js';
import { Kit, solid, many, lod, indoors, FOG } from './kit.js';
export const C0 = { x: 0, z: -8 }, FLAG_H = 5.6, R_WALL = 34;
export let R_LINE = 26, R_FENCE = 30.5;       // a tight ground is smaller than this (see resize)
export const Z_BAT = 0, Z_BOWL = -17, CREASE = 1.2;

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd();
function noise2(n) { const g = Float32Array.from({ length: n * n }, rnd); return (x, y) => { x = ((x % n) + n) % n; y = ((y % n) + n) % n; const i = x | 0, j = y | 0, u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), i1 = (i + 1) % n, j1 = (j + 1) % n; return (g[j * n + i] * (1 - s) + g[j * n + i1] * s) * (1 - t) + (g[j1 * n + i] * (1 - s) + g[j1 * n + i1] * s) * t; }; }
const N = noise2(64), fbm = (x, y) => N(x, y) * .5 + N(x * 2.1 + 9, y * 2.1) * .27 + N(x * 4.3, y * 4.3 + 5) * .15 + N(x * 9.1 + 3, y * 9.1) * .08;
const sm = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function lightAt(x, z) {         // 1 = sunshine, 0 = under the trees
  const r = Math.hypot(x - C0.x, z - C0.z) / R_LINE;
  let k = fbm(x * .13 + 20, z * .15 + 40) + .135 - .22 * sm(r, .55, 1.05);
  k -= .34 * Math.exp(-(((x - 3.4) / 3.2) ** 2 + ((z - 4.2) / 2.6) ** 2));        // shade in the near corner
  k -= .30 * Math.exp(-(((x + 11) / 5) ** 2 + ((z + 4) / 6) ** 2)); k -= .26 * Math.exp(-(((x - 12) / 6) ** 2 + ((z + 17) / 4) ** 2));
  k += .20 * Math.exp(-((x / 2.4) ** 2 + ((z + 8) / 9) ** 2));                          // the pitch stays bright
  k += .7 * sm(r, 1.02, 1.12);                                                          // past the boundary only real trees and houses give shade
  k += (N(x * 2.3, z * 2.3) - .5) * .12 + (N(x * 6, z * 6) - .5) * .06;
  return sm(k, .49, .545);
}
export function buildScene(renderer, tex, place) {
  const S = new THREE.Scene(); if (place?.sun) world.sun.value.set(...place.sun).normalize(); if (place?.hall) indoors();
  const grass = tex.grass, park = buildPark(S, grass, C0, place?.light || lightAt, place), GRADE = park.GRADE;
  // ground
  const gm = new THREE.ShaderMaterial({ uniforms: { ...world, grass: { value: grass }, splat: { value: park.splat }, lineR: { value: R_LINE } },
    vertexShader: `varying vec2 w; varying vec3 W; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xz; W=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `precision highp float; varying vec2 w; varying vec3 W; uniform sampler2D grass,shade,splat; uniform vec4 shadeBox; uniform float time,sunlit,lineR; ${GRADE} ${FOG}
    float seg(float x,float c,float h,float s){return 1.-smoothstep(h,h+s,abs(x-c));}
    ${place?.fn || ''}
    void main(){
      vec3 a=texture2D(grass,w*.155).rgb; a=mix(a,texture2D(grass,w*.155,4.).rgb,.25); vec3 b=texture2D(grass,w.yx*.061+.3,3.).rgb, big=texture2D(grass,w*.017).rgb; vec3 t=a*.68+b*.32; float br=dot(a,vec3(.333));
      vec2 sw=vec2(sin(time*.7+w.y*.35),cos(time*.55+w.x*.3))*.10+(a.rg-.42)*.5+(b.rg-.42)*.6;        // leaves move, so the shade does too, and its edge is brushed
      vec2 su=(w+sw-shadeBox.xy)/shadeBox.zw; float out_=step(.5,max(abs(su.x-.5),abs(su.y-.5))); float s=mix(smoothstep(.30,.70,texture2D(shade,su).r),1.,out_)*sunlit*(1.-.62*cloud(w,time));
      vec3 c=grade(t,s,smoothstep(.36,.52,big.g));
      float r=length(w-vec2(${C0.x.toFixed(1)},${C0.z.toFixed(1)}));
      ${place ? place.surface : `// the ring road, and bare earth by the gates and doors
      vec3 earth=mix(vec3(.48,.27,.12),vec3(.76,.50,.26),smoothstep(.28,.55,br+b.g*.25)); float wob=(br-.38)*2.2+(b.g-.42)*2.6;
      float road=smoothstep(2.5,1.7,abs(r-35.8)+wob*.5), rut=smoothstep(.55,.15,abs(abs(r-35.8)-.85)+wob*.2)*.16, yard=mix(smoothstep(.30,.55,texture2D(splat,su).g+(br-.38)*.25),0.,out_), bare=max(road*(.94-rut*.4),yard*.9);
      c=mix(c,mix(earth*vec3(.30,.36,.48),earth*(1.06-rut),s),bare);
      // worn pitch
      float e=(br-.38)*2.4+(b.g-.5)*1.4; float px=abs(w.x)+e*.40, pz=abs(w.y+8.5)+e*.9;
      float p=(1.-smoothstep(1.02,1.34,px))*(1.-smoothstep(9.3,10.3,pz));
      vec3 dirt=mix(vec3(.50,.31,.135),vec3(.74,.52,.27),smoothstep(.28,.55,br+b.g*.25)); vec3 ds=dirt*vec3(.30,.36,.46);
      c=mix(c,mix(ds,dirt*1.08,s),p*.92);
      // chalk
      float k=(1.-smoothstep(.25,.60,.52-br+.2)) ; float ch=0.;
      ch=max(ch,seg(w.y,-1.2,.030,.02)*seg(w.x,0.,1.5,.05)); ch=max(ch,seg(w.y,-15.8,.030,.02)*seg(w.x,0.,1.5,.05));
      ch=max(ch,seg(w.y,0.,.025,.02)*seg(w.x,0.,1.15,.05)); ch=max(ch,seg(w.y,-17.,.025,.02)*seg(w.x,0.,1.15,.05));
      ch=max(ch,seg(r,lineR,.075,.04));
      c=mix(c,mix(vec3(.34,.50,.50),vec3(1.,.97,.86),s),ch*(.55+.45*k));`}
      gl_FragColor=vec4(haze(c,distance(cameraPosition,W)),1.);
      #include <colorspace_fragment>
    }` });
  const g = new THREE.Mesh(new THREE.CircleGeometry(420, 48), gm); g.rotation.x = -Math.PI / 2; g.position.set(C0.x, 0, C0.z); g.renderOrder = 0; S.add(g);
  const ring = (a, r) => [C0.x + Math.sin(a) * r, C0.z - Math.cos(a) * r];     // 0 = straight ahead, + = right
  const folk = makeFolk(S, ring, place);           // the neighbours, in the same drawing style as the players
  const flowers = Array.from({ length: 7 }, (_, i) => { const k = new Kit(), c = [['#fffaf0', '#ffc61e'], ['#f28ab0', '#ffe27a'], ['#fffaf0', '#f5a623']][i % 3]; for (const [X, Z, h] of [[0, 0, .33], [.09, .04, .24], [-.08, .05, .20]]) { k.tube([X, 0, Z], [X + .01, h, Z], .006, .005, '#4f9a35', { seg: 6 }); k.quad([X, h * .3, Z], [X + .05, h * .5, Z + .02], [X + .09, h * .52, Z], [X + .05, h * .4, Z - .02], '#58a83c', 3, [0, 1, 0]);
    for (let q = 0; q < 9; q++) { const b = q * .6981, e = .058; const at = (w, l) => [X + Math.cos(w) * l, h + Math.sin(w) * l, Z + .012]; k.quad(at(b, .012), at(b - .24, e * .8), at(b, e * 1.12), at(b + .24, e * .8), c[0], 3, [0, .4, 1]); } k.blob(X, h, Z + .014, .021, .021, .012, c[1], { detail: 0 }); } const m = solid(S, k); m.traverse(o => { o.renderOrder = 7; }); m.visible = false; return m; });
  // fence: bamboo poles with a rope of flags. Over the flags is out.
  const P = 26, pole = new Kit(); pole.tube([0, 0, 0], [0, FLAG_H + .25, 0], .065, .045, '#a87a42', { seg: 7 }); for (let y = .7; y < FLAG_H; y += .8) pole.tube([0, y, 0], [0, y + .05, 0], .070, .070, '#8a6234', { seg: 7, line: false });
  const fence = new THREE.Group(); S.add(fence);
  if (place?.tight) { const k = new Kit(); for (let i = 0; i < P; i++) { const [x, z] = ring(i / P * 6.283, R_FENCE); k.push(x, 0, z, i); k.tube([0, 0, 0], [0, FLAG_H + .25, 0], .075, .055, '#8d979c', { seg: 7 }); k.pop(); } fence.add(solid(S, k)); }
  else if (!place?.world) many(S, pole, Array.from({ length: P }, (_, i) => { const [x, z] = ring(i / P * 6.283, R_FENCE); return [x, 0, z, i, 1]; }), { cell: 200 });
  const fp = [], fc = [], fs = [], cols = ['#e8432e', '#ffd23c', '#fff4dc', '#e8432e', '#29b5a8'].map(c => new THREE.Color(c)), FN = P * 7;
  const at = i => { const [x, z] = ring(i / FN * 6.283, R_FENCE), u = (i % 7) / 7; return [x, FLAG_H - .30 * 4 * u * (1 - u), z]; };
  for (let i = 0; i < FN; i++) { const a = at(i), b = at(i + 1), c = cols[i % 5], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .62, (a[2] + b[2]) / 2], l = (p, q, t) => p + (q - p) * t; fp.push(l(a[0], b[0], .14), l(a[1], b[1], .14), l(a[2], b[2], .14), ...m, l(a[0], b[0], .86), l(a[1], b[1], .86), l(a[2], b[2], .86)); for (const s of [0, 1, 0]) { fc.push(c.r, c.g, c.b); fs.push(s, i); }
    fp.push(...a, ...b, a[0], a[1] - .035, a[2], ...b, b[0], b[1] - .035, b[2], a[0], a[1] - .035, a[2]); for (let k = 0; k < 6; k++) { fc.push(.93, .88, .74); fs.push(0, 0); } }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('col', new THREE.Float32BufferAttribute(fc, 3)); fg.setAttribute('s', new THREE.Float32BufferAttribute(fs, 2));
  const flags = new THREE.Mesh(fg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { time: world.time, warn: { value: 0 } }, vertexShader: `attribute vec3 col; attribute vec2 s; varying vec3 c; uniform float time; void main(){ c=col*(1.-.22*s.x*(1.+sin(time*4.+s.y*1.3))); vec3 p=position; vec2 o=normalize(p.xz-vec2(${C0.x.toFixed(1)},${C0.z.toFixed(1)})); p.xz+=o*s.x*sin(time*4.+s.y*1.3)*.16; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 c; uniform float warn,time; void main(){ gl_FragColor=vec4(mix(c,vec3(1.,.13,.06),warn*(.5+.5*sin(time*12.))),1.);
    #include <colorspace_fragment>
    }` })); flags.frustumCulled = false; flags.renderOrder = 1; fence.add(flags); if (place?.world) fence.visible = false;        // a stadium has a rope instead
  // grass blades: clumps that take the ground's own colour and bend in the wind
  const bl = [], bs = []; for (let i = 0; i < 6; i++) { const a = rr(-.5, .5), x = rr(-.13, .13), z = rr(-.08, .08), h = rr(.55, 1), w = rr(.012, .022); bl.push(x - w, 0, z, x + w, 0, z, x + a * .08 + w * .7, h * .55, z, x - w, 0, z, x + a * .08 + w * .7, h * .55, z, x + a * .08 - w * .7, h * .55, z, x + a * .08 - w * .7, h * .55, z, x + a * .08 + w * .7, h * .55, z, x + a * .24, h, z); bs.push(...Array(9).fill(rnd())); }
  const NG = 10500 * (place?.blades || 1) | 0, bg = new THREE.InstancedBufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bl, 3)); bg.setAttribute('v', new THREE.Float32BufferAttribute(bs, 1));
  const io = new Float32Array(NG * 4); let q = 0; while (q < NG) { const near = q < NG * (place?.near ?? .36), r = near ? 0 : q > NG * .72 ? rr(R_LINE + .15, R_LINE + 3.4) : Math.sqrt(rnd()) * (R_WALL - 1), a = rnd() * 6.283; const x = near ? rr(-9, 9) : C0.x + Math.sin(a) * r, z = near ? rr(-14, 5) : C0.z + Math.cos(a) * r; if (Math.abs(x) < 1.35 && z > -19 && z < 1.8) continue; const edge = Math.hypot(x - C0.x, z - C0.z); if (place ? !place.blade(x, z, edge, rnd()) : N(x * .5 + 7, z * .5) < .36 && edge < 24) continue; const far = sm(edge, 24, 29); io.set([x, z, rr(.055, .13) + far * rr(.08, .30), rnd()], q++ * 4); }
  bg.setAttribute('io', new THREE.InstancedBufferAttribute(io, 4)); bg.instanceCount = matchMedia('(pointer:coarse)').matches ? NG * .8 | 0 : NG;
  const blades = new THREE.Mesh(bg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...world, grass: { value: grass }, push: { value: Array.from({ length: 4 }, () => new THREE.Vector3(0, 0, 0)) } },
    vertexShader: `attribute float v; attribute vec4 io; uniform float time,sunlit; uniform sampler2D shade; uniform vec4 shadeBox; uniform vec3 push[4]; varying float s; varying float y; varying float r; varying vec2 w; ${GRADE}
    void main(){ vec3 p=position; y=p.y; r=fract(v+io.w); float a=io.w*6.28; float c=cos(a*.25-.78),q=sin(a*.25-.78); float sc=.7+io.z*4.; p=vec3((p.x*c+p.z*q)*sc,p.y*io.z*1.6,(-p.x*q+p.z*c)*sc); p*=smoothstep(.75,1.7,distance(cameraPosition.xz,io.xy)); vec3 o=vec3(io.x,0.,io.y)+p;
      float wd=sin(time*2.1+io.x*.7+io.y*.4)+.5*sin(time*4.3+io.x*2.); o.x+=wd*y*y*io.z*.45;
      for(int i=0;i<4;i++){ vec2 d=o.xz-push[i].xy; float k=max(0.,1.-length(d)/.5)*push[i].z; o.xz+=normalize(d+.001)*k*y*.14; o.y*=1.-.5*k; }
      w=vec2(io.x,io.y); s=smoothstep(.30,.70,texture2D(shade,(w-shadeBox.xy)/shadeBox.zw).r)*sunlit*(1.-.62*cloud(w,time)); gl_Position=projectionMatrix*viewMatrix*vec4(o,1.); }`,
    fragmentShader: `precision highp float; varying float s,y,r; varying vec2 w; uniform sampler2D grass; ${GRADE} void main(){ vec3 t=texture2D(grass,w*.155).rgb; vec3 c=grade(mix(t,texture2D(grass,w*.155,4.).rgb,.5)*(.88+.56*y+.12*r),s,.25+.5*r); c=mix(c*.86,c*vec3(1.22,1.13,.95),y*y); gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` })); blades.frustumCulled = false; blades.visible = !place?.hall; blades.renderOrder = 1; S.add(blades);
  // leaves and pollen drifting through
  const LN = 46, lg = new THREE.InstancedBufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, .42, 0, 1, 0, 0, -1, 0, 0, 1, 0, 0, 0, -.42, 0], 3)); const li = new Float32Array(LN * 4); for (let i = 0; i < LN; i++) li.set([rnd(), rnd(), rnd(), rnd()], i * 4); lg.setAttribute('i', new THREE.InstancedBufferAttribute(li, 4)); lg.instanceCount = place?.leaves ?? LN;
  const leaves = new THREE.Mesh(lg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { time: world.time, c: { value: new THREE.Vector3() } }, vertexShader: `attribute vec4 i; uniform float time; uniform vec3 c; varying float k; void main(){ k=i.w; vec3 b=vec3(16.,6.,16.); vec3 p=i.xyz*b+vec3(time*(.5+i.w*.7),-time*(.16+.2*i.y),time*.25+sin(time+i.x*9.)*.4); p=mod(p-c,b)+c-b*vec3(.5,.0,.5); float a=time*(1.+2.*i.z)+i.x*6.; vec3 q=position*(i.w<.35?.016:.050); q=vec3(q.x*cos(a)-q.y*sin(a),(q.x*sin(a)+q.y*cos(a))*cos(a*.7),q.x*.3); gl_Position=projectionMatrix*viewMatrix*vec4(p+q,1.);}`,
    fragmentShader: `varying float k; void main(){ gl_FragColor=vec4(k<.35?vec3(1.,.93,.66):k<.7?vec3(.62,.74,.10):vec3(.90,.55,.08),.9);
    #include <colorspace_fragment>
    }` })); leaves.frustumCulled = false; leaves.renderOrder = 6; S.add(leaves);

  // simple toon props
  const toon = (color) => new THREE.ShaderMaterial({ uniforms: { sun: world.sun, c: { value: new THREE.Color(color) }, k: { value: 1 } }, vertexShader: `varying vec3 n; void main(){ n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 n; uniform vec3 sun,c; void main(){ float l=smoothstep(-.04,.06,dot(normalize(n),sun)); gl_FragColor=vec4(mix(c*vec3(.45,.48,.62),c*vec3(1.08,1.,.9),l),1.);
  #include <colorspace_fragment>
  }` });
  const ink = new THREE.MeshBasicMaterial({ color: '#23141c', side: THREE.BackSide }), BALL = place?.ball || '#e3301f';
  const wk = z0 => { const G = new THREE.Group(), all = []; const cg = new THREE.CylinderGeometry(.019, .019, .72, 8), co = new THREE.CylinderGeometry(.027, .027, .735, 8), bgm = new THREE.CylinderGeometry(.012, .012, .11, 6), bo = new THREE.CylinderGeometry(.018, .018, .12, 6);
    const add = (g1, g2, c, x, y, rz) => { const o = new THREE.Group(); o.add(new THREE.Mesh(g1, toon(c)), new THREE.Mesh(g2, ink)); o.position.set(x, y, z0); o.rotation.z = rz; o.traverse(k => k.renderOrder = 3); G.add(o); all.push({ o, p: o.position.clone(), r: rz, v: new THREE.Vector3(), w: new THREE.Vector3(), on: false }); };
    for (const x of [-.11, 0, .11]) add(cg, co, '#f0c987', x, .36, 0); for (const x of [-.055, .055]) add(bgm, bo, '#e8432e', x, .735, Math.PI / 2);
    S.add(G); return { all, z: z0, down: false,
      hit(vx, vz) { if (this.down) return; this.down = true; all.forEach((a, i) => { a.on = i > 2 || Math.random() < .75; const f = i > 2 ? 1 : .55; a.v.set(vx * .12 + (Math.random() - .5) * 2.2, (i > 2 ? 3.2 : 1.8) + Math.random() * 1.6, vz * .22 * f + (Math.random() - .5)); a.w.set((Math.random() - .5) * 16 + Math.sign(vz) * 6, 0, (Math.random() - .5) * 14); }); },
      reset() { this.down = false; for (const a of all) { a.o.position.copy(a.p); a.o.rotation.set(0, 0, a.r); a.on = false; } },
      step(dt) { for (const a of all) if (a.on) { a.v.y -= (place?.pull || 9.8) * dt; a.o.position.addScaledVector(a.v, dt); a.o.rotation.x += a.w.x * dt; a.o.rotation.z += a.w.z * dt; if (a.o.position.y < .03) { a.o.position.y = .03; a.v.y *= -.35; a.v.x *= .6; a.v.z *= .6; a.w.multiplyScalar(.5); if (Math.abs(a.v.y) < .3) { a.on = false; a.o.rotation.x = Math.PI / 2; } } } } }; };
  const stumps = [wk(Z_BAT), wk(Z_BOWL)];
  // ball with a ribbon behind it
  const ball = new THREE.Group(), bgeo = new THREE.SphereGeometry(.060, 18, 14), body = new THREE.Mesh(bgeo, toon(BALL)), out = new THREE.Mesh(new THREE.SphereGeometry(.060, 14, 10), ink); const seam = new THREE.Mesh(new THREE.TorusGeometry(.0600, .0075, 6, 24), toon('#fff4dc')); ball.add(body, seam, out); ball.traverse(k => k.renderOrder = 4); S.add(ball);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(.10, 20), new THREE.MeshBasicMaterial({ color: '#02201c', transparent: true, opacity: .55, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.renderOrder = 2; S.add(blob);
  const TN = 18, tp = new Float32Array(TN * 6), ta = new Float32Array(TN * 2), ti = []; for (let i = 0; i < TN; i++) { ta[i * 2] = ta[i * 2 + 1] = 1 - i / (TN - 1); if (i) ti.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('a', new THREE.BufferAttribute(ta, 1)); tg.setIndex(ti);
  const trail = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color('#fff4dc') }, k: { value: 1 } }, vertexShader: `attribute float a; varying float v; void main(){v=a; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: `varying float v; uniform vec3 c; uniform float k; void main(){gl_FragColor=vec4(c,v*v*.75*k);
  #include <colorspace_fragment>
  }` })); trail.frustumCulled = false; trail.renderOrder = 5; S.add(trail);
  const hist = [], _d = new THREE.Vector3(), _e = new THREE.Vector3(), _s = new THREE.Vector3();
  const setBall = (p, cam, moving) => { ball.position.copy(p); const sc = Math.max(1, cam.position.distanceTo(p) * .0145 * cam.fov / 50); ball.scale.setScalar(Math.min(4.2, sc)); out.scale.setScalar(1.0 + .16); blob.position.set(p.x - world.sun.value.x / world.sun.value.y * p.y, .014, p.z - world.sun.value.z / world.sun.value.y * p.y); blob.scale.setScalar(ball.scale.x * (1 + p.y * .10)); blob.material.opacity = .6 / (1 + p.y * .12);
    if (!moving) hist.length = 0; hist.unshift(p.clone()); if (hist.length > TN) hist.pop();
    for (let i = 0; i < TN; i++) { const h = hist[Math.min(i, hist.length - 1)], h2 = hist[Math.min(i + 1, hist.length - 1)]; _d.subVectors(h, h2); _e.subVectors(cam.position, h); _s.crossVectors(_d, _e); if (_s.lengthSq() < 1e-9) _s.set(0, 0, 0); else _s.normalize().multiplyScalar(.055 * ball.scale.x * (1 - i / TN)); tp.set([h.x + _s.x, h.y + _s.y, h.z + _s.z, h.x - _s.x, h.y - _s.y, h.z - _s.z], i * 6); } tg.attributes.position.needsUpdate = true; };
  // aiming arrow on the ground, and the ring where the ball will bounce
  const ag = new THREE.PlaneGeometry(1, 1); ag.translate(0, .5, 0); ag.rotateX(-Math.PI / 2);
  const aim = new THREE.Mesh(ag, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { p: { value: .5 }, time: world.time, a: { value: 0 } }, vertexShader: `varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 u; uniform float p,time,a; void main(){ float x=abs(u.x-.5)*2.; float hd=step(.80,u.y); float w=mix(.30,.98*(1.-(u.y-.80)/.20),hd); float in_=1.-smoothstep(w-.04,w,x); float ol=1.-smoothstep(w+.10,w+.14,x); float f=step(u.y,p); vec3 z=u.y<.30?vec3(1.,.95,.80):u.y<.78?vec3(1.,.76,.06):vec3(.95,.13,.06); float ch=.86+.14*step(.5,fract(u.y*7.-time*1.6)); vec3 c=mix(vec3(.10,.08,.12),mix(vec3(.05,.17,.17),z*ch,f),in_); float al=max(in_*mix(.42,.96,f),ol*.75)*smoothstep(0.,.04,u.y); gl_FragColor=vec4(c,al*a);
    #include <colorspace_fragment>
    }` })); aim.renderOrder = 2; S.add(aim);
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 0 } }, vertexShader: `varying vec2 u; void main(){u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 u; uniform float t,a; void main(){ float r=length(u); float k=smoothstep(.10,.03,abs(r-.40)); float q=mix(.95,.40,t); k=max(k,smoothstep(.07,.02,abs(r-q))*.9); k=max(k,smoothstep(.12,.08,r)); gl_FragColor=vec4(1.,.80,.08,k*a);
    #include <colorspace_fragment>
    }` })); spot.rotation.x = -Math.PI / 2; spot.position.y = .016; spot.renderOrder = 2; S.add(spot);
  // a tight ground has its line, its fence and its neighbours nearer. A match with a friend always uses the full size, the same on both phones
  const resize = tight => { const k = tight && place?.tight || 1; if (k === R_LINE / 26) return; R_LINE = 26 * k; R_FENCE = 30.5 * k; gm.uniforms.lineR.value = R_LINE; const v = place?.tight ? Math.min(k, .92) : k; fence.scale.set(v, 1, v); fence.position.set(C0.x * (1 - v), 0, C0.z * (1 - v)); folk.inset(30.5 * (1 - v)); }; resize(true);       // between close walls the flags never hang further out than the houses
  return { boards, resize, S, stumps, ball, blob, trail, setBall, aim, spot, blades, leaves, flags, flowers, folk, ring: (a, r) => ring(a, r - 30.5 + R_FENCE), tick: park.extra?.tick || (() => { }), score: park.extra?.score, faceCards(cam) { folk.cull(cam); lod(cam); for (const m of flowers) if (m.visible) m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z); } };
}
