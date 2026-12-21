// The painted street: ground, tree shade, grass, houses, fence with flags, ball and stumps.
import * as THREE from './three.module.min.js';
import { world } from './rig.js';
import { makeFolk } from './folk.js';
export const C0 = { x: 0, z: -8 }, R_LINE = 26, R_FENCE = 30.5, FLAG_H = 5.6, R_WALL = 34;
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
  k += (N(x * 2.3, z * 2.3) - .5) * .12 + (N(x * 6, z * 6) - .5) * .06;
  return sm(k, .49, .545);
}
export function buildScene(renderer, tex) {
  const S = new THREE.Scene();
  // shade map
  const n = 768, d = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4; d[o] = 255 * lightAt(-40 + 80 * (i + .5) / n, -48 + 80 * (j + .5) / n); d[o + 3] = 255; }
  const sh = new THREE.DataTexture(d, n, n); sh.magFilter = THREE.LinearFilter; sh.minFilter = THREE.LinearMipmapLinearFilter; sh.generateMipmaps = true; sh.needsUpdate = true; world.shade.value = sh;
  const grass = tex.grass; grass.wrapS = grass.wrapT = THREE.MirroredRepeatWrapping; grass.anisotropy = 8;
  const GRADE = `
  vec3 grade(vec3 t,float s,float v){ float l=dot(t,vec3(.3,.6,.1)); l=smoothstep(.10,.42,l);
    vec3 lit=mix(vec3(.13,.27,.024),vec3(.52,.66,.095),l); lit=mix(lit,lit*vec3(1.16,1.04,.70),v);
    vec3 dk=mix(vec3(.012,.082,.062),vec3(.050,.205,.088),l); return mix(dk,lit,s); }`;
  // ground
  const gm = new THREE.ShaderMaterial({ uniforms: { ...world, grass: { value: grass } },
    vertexShader: `varying vec2 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `precision highp float; varying vec2 w; uniform sampler2D grass,shade; uniform vec4 shadeBox; uniform float time,sunlit; ${GRADE}
    float seg(float x,float c,float h,float s){return 1.-smoothstep(h,h+s,abs(x-c));}
    void main(){
      vec3 a=texture2D(grass,w*.155).rgb, b=texture2D(grass,w.yx*.061+.3).rgb, big=texture2D(grass,w*.017).rgb; vec3 t=a*.68+b*.32; float br=dot(a,vec3(.333));
      vec2 sw=vec2(sin(time*.7+w.y*.35),cos(time*.55+w.x*.3))*.10;                       // leaves move, so the shade does too
      float s=texture2D(shade,(w+sw-shadeBox.xy)/shadeBox.zw).r*sunlit;
      vec3 c=grade(t,s,smoothstep(.36,.52,big.g));
      // worn pitch
      float e=(br-.38)*2.4+(b.g-.5)*1.4; float px=abs(w.x)+e*.40, pz=abs(w.y+8.5)+e*.9;
      float p=(1.-smoothstep(1.02,1.34,px))*(1.-smoothstep(9.3,10.3,pz));
      vec3 dirt=mix(vec3(.50,.31,.135),vec3(.74,.52,.27),smoothstep(.28,.55,br+b.g*.25)); vec3 ds=dirt*vec3(.30,.36,.46);
      c=mix(c,mix(ds,dirt*1.08,s),p*.92);
      // chalk
      float k=(1.-smoothstep(.25,.60,.52-br+.2)) ; float ch=0.;
      ch=max(ch,seg(w.y,-1.2,.030,.02)*seg(w.x,0.,1.5,.05)); ch=max(ch,seg(w.y,-15.8,.030,.02)*seg(w.x,0.,1.5,.05));
      ch=max(ch,seg(w.y,0.,.025,.02)*seg(w.x,0.,1.15,.05)); ch=max(ch,seg(w.y,-17.,.025,.02)*seg(w.x,0.,1.15,.05));
      float r=length(w-vec2(${C0.x.toFixed(1)},${C0.z.toFixed(1)})); ch=max(ch,seg(r,${R_LINE.toFixed(1)},.075,.04));
      c=mix(c,mix(vec3(.34,.50,.50),vec3(1.,.97,.86),s),ch*(.55+.45*k));
      c*=1.-.30*smoothstep(30.,34.,r);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` });
  const g = new THREE.Mesh(new THREE.CircleGeometry(R_WALL + 2, 64), gm); g.rotation.x = -Math.PI / 2; g.position.set(C0.x, 0, C0.z); g.renderOrder = 0; S.add(g);
  // houses: one painting, mirrored round the park
  const st = tex.street; st.wrapS = THREE.MirroredRepeatWrapping; st.anisotropy = 8; const TILE = Math.PI * 2 / 4, H = R_WALL * TILE / 3 * 1.18, base = H * .105 + .75;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R_WALL, R_WALL, H, 96, 1, true), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { map: { value: st }, sunlit: world.sunlit },
    vertexShader: `varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 u; uniform sampler2D map; uniform float sunlit; void main(){ float e=abs(fract(u.x*4.)-.5)*2.; e=smoothstep(.60,.80,e); vec3 c=texture2D(map,vec2((1.-u.x)*4.+.0,u.y)).rgb; c=pow(c,vec3(.94))*1.04; gl_FragColor=vec4(c,1.-smoothstep(mix(.80,.52,e),mix(.985,.72,e),u.y));
    #include <colorspace_fragment>
    }` }));
  wall.position.set(C0.x, H / 2 - base, C0.z); wall.rotation.y = -Math.PI / 4; wall.renderOrder = -1; S.add(wall);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: `varying vec3 p; void main(){p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 p; float h(vec2 a){return fract(sin(dot(a,vec2(12.9,78.2)))*43758.5);} float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){ vec3 c=mix(vec3(.12,.36,.72),vec3(.030,.135,.44),smoothstep(.2,.9,p.y)); gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` })); sky.position.set(0, -4, -8); sky.renderOrder = -2; S.add(sky);
  // painted cut-outs that always face the middle
  const cards = [];
  const card = (t, x, z, h, o = {}) => {
    const im = t.image, w = h * im.width / im.height, G = new THREE.PlaneGeometry(w, h, 6, 6); G.translate(0, h / 2 - h * (o.sink ?? .015), 0);
    const m = new THREE.Mesh(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { map: { value: t }, time: world.time, k: { value: o.sway ?? 0 }, dim: { value: o.dim ?? 1 }, ph: { value: x }, sunlit: world.sunlit },
      vertexShader: `varying vec2 u; uniform float time,k,ph; void main(){u=uv; vec3 p=position; float a=u.y*u.y; p.x+=k*a*(sin(time*1.1+ph)+.4*sin(time*2.7+ph*2.)); p.y+=k*.25*a*sin(time*1.9+ph+u.x*6.); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 u; uniform sampler2D map; uniform float dim; void main(){ vec4 c=texture2D(map,u); if(c.a<.02)discard; gl_FragColor=vec4(c.rgb*dim,c.a);
      #include <colorspace_fragment>
      }` })); m.position.set(x, 0, z); m.scale.x = o.flip ? -1 : 1; m.renderOrder = 1; S.add(m); cards.push(m); return m;
  };
  const ring = (a, r) => [C0.x + Math.sin(a) * r, C0.z - Math.cos(a) * r];     // 0 = straight ahead, + = right
  for (const [k, a, r, h, o] of [['palm', -.40, 32, 13, { sway: .25 }], ['rain', .80, 32.8, 17.5, { sway: .10 }], ['rain', -.80, 32.8, 17.5, { sway: .10, flip: 1 }], ['mango', -1.62, 32, 8.5, { sway: .08 }], ['rain', -1.35, 32, 13, { sway: .10, flip: 1 }], ['palm', 1.12, 32.5, 14, { sway: .25, flip: 1 }], ['mango', 1.42, 32, 9, { sway: .08 }], ['rain', 2.36, 32.5, 18, { sway: .1 }], ['palm', -1.9, 32, 14, { sway: .25 }], ['rain', -2.36, 32.5, 18, { sway: .1 }], ['palm', 1.9, 32, 13, { sway: .25 }], ['mango', 3.14, 31, 11, { sway: .1 }]]) card(tex[k], ...ring(a, r), h, o);
  for (let i = 0; i < 30; i++) { const a = -Math.PI + i / 30 * 6.283 + rr(-.06, .06); if ((a > -.42 && a < .52) || Math.abs(a - .92) < .07 || Math.abs(a + 1.12) < .1) continue; card(tex[rnd() < .55 ? 'bush' : 'daisy'], ...ring(a, rr(29.6, 31.2)), rr(1.0, 1.7), { sway: .05, flip: rnd() < .5, dim: rr(.72, 1) }); }
  for (const [a, r, h] of [[-.27, 30.6, 1.2], [-.16, 30.8, 1.1], [.07, 30.6, 1.2], [.22, 30.8, 1.2], [.33, 30.6, 1.1]]) card(tex.bush, ...ring(a, r), h, { sway: .05, dim: .85 });
  const folk = makeFolk(S, ring);           // the neighbours, in the same drawing style as the players
  const flowers = Array.from({ length: 7 }, (_, i) => { const m = card(tex.daisy, 0, 0, .34, { sway: .035, flip: i & 1 }); m.visible = false; m.renderOrder = 7; return m; });
  // fence: bamboo poles with a rope of flags. Over the flags is out.
  const post = new THREE.MeshBasicMaterial({ color: '#8a6234' }), pg = new THREE.CylinderGeometry(.045, .065, FLAG_H + .25, 6), P = 26, poles = new THREE.InstancedMesh(pg, post, P), mm = new THREE.Matrix4();
  for (let i = 0; i < P; i++) { const [x, z] = ring(i / P * 6.283, R_FENCE); mm.makeTranslation(x, (FLAG_H + .25) / 2, z); poles.setMatrixAt(i, mm); } poles.frustumCulled = false; poles.renderOrder = 1; S.add(poles);
  const fp = [], fc = [], fs = [], cols = ['#e8432e', '#ffd23c', '#fff4dc', '#e8432e', '#29b5a8'].map(c => new THREE.Color(c)), FN = P * 7;
  const at = i => { const [x, z] = ring(i / FN * 6.283, R_FENCE), u = (i % 7) / 7; return [x, FLAG_H - .30 * 4 * u * (1 - u), z]; };
  for (let i = 0; i < FN; i++) { const a = at(i), b = at(i + 1), c = cols[i % 5], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .62, (a[2] + b[2]) / 2], l = (p, q, t) => p + (q - p) * t; fp.push(l(a[0], b[0], .14), l(a[1], b[1], .14), l(a[2], b[2], .14), ...m, l(a[0], b[0], .86), l(a[1], b[1], .86), l(a[2], b[2], .86)); for (const s of [0, 1, 0]) { fc.push(c.r, c.g, c.b); fs.push(s, i); }
    fp.push(...a, ...b, a[0], a[1] - .035, a[2], ...b, b[0], b[1] - .035, b[2], a[0], a[1] - .035, a[2]); for (let k = 0; k < 6; k++) { fc.push(.93, .88, .74); fs.push(0, 0); } }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('col', new THREE.Float32BufferAttribute(fc, 3)); fg.setAttribute('s', new THREE.Float32BufferAttribute(fs, 2));
  const flags = new THREE.Mesh(fg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { time: world.time, warn: { value: 0 } }, vertexShader: `attribute vec3 col; attribute vec2 s; varying vec3 c; uniform float time; void main(){ c=col*(1.-.22*s.x*(1.+sin(time*4.+s.y*1.3))); vec3 p=position; vec2 o=normalize(p.xz-vec2(${C0.x.toFixed(1)},${C0.z.toFixed(1)})); p.xz+=o*s.x*sin(time*4.+s.y*1.3)*.16; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 c; uniform float warn,time; void main(){ gl_FragColor=vec4(mix(c,vec3(1.,.13,.06),warn*(.5+.5*sin(time*12.))),1.);
    #include <colorspace_fragment>
    }` })); flags.frustumCulled = false; flags.renderOrder = 1; S.add(flags);
  // grass blades: clumps that take the ground's own colour and bend in the wind
  const bl = [], bs = []; for (let i = 0; i < 6; i++) { const a = rr(-.5, .5), x = rr(-.13, .13), z = rr(-.08, .08), h = rr(.55, 1), w = rr(.012, .022); bl.push(x - w, 0, z, x + w, 0, z, x + a * .08 + w * .7, h * .55, z, x - w, 0, z, x + a * .08 + w * .7, h * .55, z, x + a * .08 - w * .7, h * .55, z, x + a * .08 - w * .7, h * .55, z, x + a * .08 + w * .7, h * .55, z, x + a * .24, h, z); bs.push(...Array(9).fill(rnd())); }
  const NG = 10500, bg = new THREE.InstancedBufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bl, 3)); bg.setAttribute('v', new THREE.Float32BufferAttribute(bs, 1));
  const io = new Float32Array(NG * 4); let q = 0; while (q < NG) { const near = q < NG * .36, r = near ? 0 : q > NG * .72 ? rr(R_LINE + .15, R_LINE + 3.4) : Math.sqrt(rnd()) * (R_WALL - 1), a = rnd() * 6.283; const x = near ? rr(-9, 9) : C0.x + Math.sin(a) * r, z = near ? rr(-14, 5) : C0.z + Math.cos(a) * r; if (Math.abs(x) < 1.35 && z > -19 && z < 1.8) continue; const edge = Math.hypot(x - C0.x, z - C0.z); if (N(x * .5 + 7, z * .5) < .36 && edge < 24) continue; const far = sm(edge, 24, 29); io.set([x, z, rr(.055, .13) + far * rr(.08, .30), rnd()], q++ * 4); }
  bg.setAttribute('io', new THREE.InstancedBufferAttribute(io, 4)); bg.instanceCount = NG;
  const blades = new THREE.Mesh(bg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...world, grass: { value: grass }, push: { value: Array.from({ length: 4 }, () => new THREE.Vector3(0, 0, 0)) } },
    vertexShader: `attribute float v; attribute vec4 io; uniform float time,sunlit; uniform sampler2D shade; uniform vec4 shadeBox; uniform vec3 push[4]; varying float s; varying float y; varying float r; varying vec2 w;
    void main(){ vec3 p=position; y=p.y; r=fract(v+io.w); float a=io.w*6.28; float c=cos(a*.25-.78),q=sin(a*.25-.78); float sc=.7+io.z*4.; p=vec3((p.x*c+p.z*q)*sc,p.y*io.z*1.6,(-p.x*q+p.z*c)*sc); p*=smoothstep(.75,1.7,distance(cameraPosition.xz,io.xy)); vec3 o=vec3(io.x,0.,io.y)+p;
      float wd=sin(time*2.1+io.x*.7+io.y*.4)+.5*sin(time*4.3+io.x*2.); o.x+=wd*y*y*io.z*.45;
      for(int i=0;i<4;i++){ vec2 d=o.xz-push[i].xy; float k=max(0.,1.-length(d)/.5)*push[i].z; o.xz+=normalize(d+.001)*k*y*.14; o.y*=1.-.5*k; }
      w=vec2(io.x,io.y); s=texture2D(shade,(w-shadeBox.xy)/shadeBox.zw).r*sunlit; gl_Position=projectionMatrix*viewMatrix*vec4(o,1.); }`,
    fragmentShader: `precision highp float; varying float s,y,r; varying vec2 w; uniform sampler2D grass; ${GRADE} void main(){ vec3 t=texture2D(grass,w*.155).rgb; vec3 c=grade(t*(.86+.62*y+.15*r),s,.25+.5*r); c=mix(c*.86,c*vec3(1.22,1.13,.95),y*y); gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` })); blades.frustumCulled = false; blades.renderOrder = 1; S.add(blades);
  // leaves and pollen drifting through
  const LN = 46, lg = new THREE.InstancedBufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, .42, 0, 1, 0, 0, -1, 0, 0, 1, 0, 0, 0, -.42, 0], 3)); const li = new Float32Array(LN * 4); for (let i = 0; i < LN; i++) li.set([rnd(), rnd(), rnd(), rnd()], i * 4); lg.setAttribute('i', new THREE.InstancedBufferAttribute(li, 4)); lg.instanceCount = LN;
  const leaves = new THREE.Mesh(lg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { time: world.time, c: { value: new THREE.Vector3() } }, vertexShader: `attribute vec4 i; uniform float time; uniform vec3 c; varying float k; void main(){ k=i.w; vec3 b=vec3(16.,6.,16.); vec3 p=i.xyz*b+vec3(time*(.5+i.w*.7),-time*(.16+.2*i.y),time*.25+sin(time+i.x*9.)*.4); p=mod(p-c,b)+c-b*vec3(.5,.0,.5); float a=time*(1.+2.*i.z)+i.x*6.; vec3 q=position*(i.w<.35?.016:.050); q=vec3(q.x*cos(a)-q.y*sin(a),(q.x*sin(a)+q.y*cos(a))*cos(a*.7),q.x*.3); gl_Position=projectionMatrix*viewMatrix*vec4(p+q,1.);}`,
    fragmentShader: `varying float k; void main(){ gl_FragColor=vec4(k<.35?vec3(1.,.93,.66):k<.7?vec3(.62,.74,.10):vec3(.90,.55,.08),.9);
    #include <colorspace_fragment>
    }` })); leaves.frustumCulled = false; leaves.renderOrder = 6; S.add(leaves);

  // simple toon props
  const toon = (color) => new THREE.ShaderMaterial({ uniforms: { sun: world.sun, c: { value: new THREE.Color(color) }, k: { value: 1 } }, vertexShader: `varying vec3 n; void main(){ n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 n; uniform vec3 sun,c; void main(){ float l=smoothstep(-.04,.06,dot(normalize(n),sun)); gl_FragColor=vec4(mix(c*vec3(.45,.48,.62),c*vec3(1.08,1.,.9),l),1.);
  #include <colorspace_fragment>
  }` });
  const ink = new THREE.MeshBasicMaterial({ color: '#23141c', side: THREE.BackSide });
  const wk = z0 => { const G = new THREE.Group(), all = []; const cg = new THREE.CylinderGeometry(.019, .019, .72, 8), co = new THREE.CylinderGeometry(.027, .027, .735, 8), bgm = new THREE.CylinderGeometry(.012, .012, .11, 6), bo = new THREE.CylinderGeometry(.018, .018, .12, 6);
    const add = (g1, g2, c, x, y, rz) => { const o = new THREE.Group(); o.add(new THREE.Mesh(g1, toon(c)), new THREE.Mesh(g2, ink)); o.position.set(x, y, z0); o.rotation.z = rz; o.traverse(k => k.renderOrder = 3); G.add(o); all.push({ o, p: o.position.clone(), r: rz, v: new THREE.Vector3(), w: new THREE.Vector3(), on: false }); };
    for (const x of [-.11, 0, .11]) add(cg, co, '#f0c987', x, .36, 0); for (const x of [-.055, .055]) add(bgm, bo, '#e8432e', x, .735, Math.PI / 2);
    S.add(G); return { all, z: z0, down: false,
      hit(vx, vz) { if (this.down) return; this.down = true; all.forEach((a, i) => { a.on = i > 2 || Math.random() < .75; const f = i > 2 ? 1 : .55; a.v.set(vx * .12 + (Math.random() - .5) * 2.2, (i > 2 ? 3.2 : 1.8) + Math.random() * 1.6, vz * .22 * f + (Math.random() - .5)); a.w.set((Math.random() - .5) * 16 + Math.sign(vz) * 6, 0, (Math.random() - .5) * 14); }); },
      reset() { this.down = false; for (const a of all) { a.o.position.copy(a.p); a.o.rotation.set(0, 0, a.r); a.on = false; } },
      step(dt) { for (const a of all) if (a.on) { a.v.y -= 9.8 * dt; a.o.position.addScaledVector(a.v, dt); a.o.rotation.x += a.w.x * dt; a.o.rotation.z += a.w.z * dt; if (a.o.position.y < .03) { a.o.position.y = .03; a.v.y *= -.35; a.v.x *= .6; a.v.z *= .6; a.w.multiplyScalar(.5); if (Math.abs(a.v.y) < .3) { a.on = false; a.o.rotation.x = Math.PI / 2; } } } } }; };
  const stumps = [wk(Z_BAT), wk(Z_BOWL)];
  // ball with a ribbon behind it
  const ball = new THREE.Group(), bgeo = new THREE.SphereGeometry(.060, 18, 14), body = new THREE.Mesh(bgeo, toon('#e3301f')), out = new THREE.Mesh(new THREE.SphereGeometry(.060, 14, 10), ink); const seam = new THREE.Mesh(new THREE.TorusGeometry(.0600, .0075, 6, 24), toon('#fff4dc')); ball.add(body, seam, out); ball.traverse(k => k.renderOrder = 4); S.add(ball);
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
  return { S, stumps, ball, blob, trail, setBall, aim, spot, blades, leaves, flags, cards, flowers, folk, ring, wall, faceCards(cam) { folk.cull(cam); for (const m of cards) m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z); } };
}
