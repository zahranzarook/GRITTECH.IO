// HERO CLOTH — a looping reel playing *underneath* a matte fabric.
// The reel's brightness pushes the cloth up (like objects under a sheet), the cloth also drifts with its own slow folds,
// and the pointer lifts the cloth to let the footage show through. Everything is lit with one soft top-left light
// on the GRIT obsidian palette, so it stays matte (no gloss, no glow).
//
// Fallbacks: no WebGL → blurred poster under a CSS matte (see .mt-hero__poster);
// reduced motion → one still frame from the poster; Save-Data → folds move but the reel isn't downloaded.

const screen = document.querySelector('[data-cloth]');
if (screen) init(screen);

function init(screen) {
  const canvas = screen.querySelector('canvas');
  const posterSrc = screen.dataset.poster;
  const videoSrc = screen.dataset.video;
  const labels = (screen.dataset.labels || '').split('|');
  const SCENE = parseFloat(screen.dataset.scene || '3.6');
  const label = screen.querySelector('[data-cloth-label]');
  const ticks = [...screen.querySelectorAll('[data-cloth-tick]')];

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = navigator.connection?.saveData === true;
  const small = matchMedia('(max-width: 768px)').matches;

  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false, powerPreference: 'low-power' });
  if (!gl) return; // CSS poster fallback stays visible
  screen.classList.add('is-gl');

  // ---- Shaders ----
  const vs = `attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
  const fs = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uH;      // smoothed, blurred reel (drives the relief)
uniform sampler2D uV;      // reel colour (seen through the cloth)
uniform vec2 uRes;         // canvas size (px)
uniform vec2 uCover;       // object-fit: cover scale for the reel
uniform float uT;          // time (s)
uniform vec2 uM;           // pointer (uv)
uniform float uMOn;        // pointer strength 0..1
uniform float uHasV;       // 1 once the reel has a frame
#define BUMP .2

vec3 perm(vec3 x){ return mod(((x * 34.) + 1.) * x, 289.); }
float snoise(vec2 v){
  const vec4 C = vec4(.211324865405187, .366025403784439, -.577350269189626, .024390243902439);
  vec2 i = floor(v + dot(v, C.yy)); vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1., 0.) : vec2(0., 1.);
  vec4 x12 = x0.xyxy + C.xxzz; x12.xy -= i1; i = mod(i, 289.);
  vec3 p = perm(perm(i.y + vec3(0., i1.y, 1.)) + i.x + vec3(0., i1.x, 1.));
  vec3 m = max(.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.); m = m * m; m = m * m;
  vec3 x = 2. * fract(p * C.www) - 1.; vec3 h = abs(x) - .5; vec3 ox = floor(x + .5); vec3 a0 = x - ox;
  m *= 1.79284291400159 - .85373472095314 * (a0 * a0 + h * h);
  vec3 g; g.x = a0.x * x0.x + h.x * x0.y; g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130. * dot(m, g);
}
vec2 cover(vec2 uv){ return (uv - .5) * uCover + .5; }
float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
uniform vec2 uTexel;       // one height-map texel, in cover uv
// Soft read of the relief (5 taps) so the 8-bit map never shows steps.
float relief(vec2 uv){
  vec2 c = cover(uv), o = uTexel * .9;
  return (lum(texture2D(uH, c).rgb) * 2. + lum(texture2D(uH, c + vec2(o.x, o.y)).rgb) + lum(texture2D(uH, c + vec2(-o.x, o.y)).rgb)
        + lum(texture2D(uH, c + vec2(o.x, -o.y)).rgb) + lum(texture2D(uH, c - o).rgb)) / 6.;
}

// Long, slow drape folds + a gentle billow, like heavy matte cloth hanging over a screen.
float folds(vec2 p, float t){
  float w = snoise(p * .55 + vec2(t * .045, -t * .02));
  float f = .55 * sin(p.x * 2.6 + p.y * 1.1 + t * .32 + 1.8 * w);
  f += .28 * sin(-p.x * 1.7 + p.y * 3.6 - t * .23 + 1.3 * snoise(p * 1.05 - t * .035));
  f += .17 * snoise(p * 2.2 + vec2(0., t * .07));
  return f;
}
float pointer(vec2 uv, float k){
  vec2 d = (uv - uM) * vec2(uRes.x / uRes.y, 1.);
  return uMOn * exp(-dot(d, d) * k);
}
// Height of the cloth: folds + what's underneath + the pointer lifting it.
float height(vec2 uv, out float under){
  vec2 p = uv * vec2(uRes.x / uRes.y, 1.) * 1.7;
  under = uHasV * smoothstep(.025, .42, relief(uv)); // our scenes are dark: stretch the range
  return folds(p, uT) * .21 + under * .85 + pointer(uv, 26.) * .30;
}

void main(){
  vec2 uv = vUv;
  vec2 e = vec2(4. / uRes.x, 4. / uRes.y);
  float u0, u1, u2;
  float h  = height(uv, u0);
  float hx = height(uv + vec2(e.x, 0.), u1);
  float hy = height(uv + vec2(0., e.y), u2);
  vec2 g = vec2((hx - h) / e.x / (uRes.x / uRes.y), (hy - h) / e.y); // slope in square units
  vec3 n = normalize(vec3(-g * BUMP, 1.));

  vec3 L = normalize(vec3(-.55, .62, .62));         // soft light from top-left (brand: directional matte shadows)
  float d = dot(n, L);
  float diff = pow(clamp(d * .5 + .5, 0., 1.), 1.9);  // wrapped, so shadows stay soft
  vec3 shadow = vec3(.040, .047, .043);               // under #101211
  vec3 lit    = vec3(.19, .208, .193);                // towards #252A26
  vec3 col = mix(shadow, lit, diff);
  col += vec3(.80, .84, .79) * pow(1. - n.z, 3.) * .05;    // faint velvet rim, not a highlight
  col = mix(col, col * vec3(.86, 1., .80), (1. - diff) * .35); // deep folds lean slightly olive

  // Sheer: footage shows faintly where the cloth is stretched over it, clearly where the pointer lifts it.
  vec3 vid = texture2D(uV, cover(uv)).rgb;
  float lift = pointer(uv, 55.);
  float reveal = uHasV * (smoothstep(.25, .9, u0) * .2 + lift * .85);
  col = mix(col, vid * (.55 + .55 * diff), clamp(reveal, 0., .92));

  // Vignette towards the bezel
  vec2 q = uv - .5; col *= 1. - dot(q, q) * .55;
  gl_FragColor = vec4(col, 1.);
}`;

  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (err) { console.warn('hero cloth:', err); screen.classList.remove('is-gl'); return; }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);
  const u = { Texel: U('uTexel'), H: U('uH'), V: U('uV'), Res: U('uRes'), Cover: U('uCover'), T: U('uT'), M: U('uM'), MOn: U('uMOn'), HasV: U('uHasV') };

  const tex = unit => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([16, 18, 17, 255])); return t; };
  const tH = tex(0), tV = tex(1);
  gl.uniform1i(u.H, 0); gl.uniform1i(u.V, 1);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  // Relief source: small, blurred and time-smoothed (the cloth reacts with a little weight, not instantly).
  const hc = document.createElement('canvas'); hc.width = 224; hc.height = 126;
  const hx = hc.getContext('2d', { willReadFrequently: false });
  hx.fillStyle = '#000'; hx.fillRect(0, 0, hc.width, hc.height);
  const canBlur = 'filter' in hx;
  // Colour source: mid-size copy of the reel for the sheer reveal.
  const vc = document.createElement('canvas'); vc.width = small ? 480 : 960; vc.height = small ? 270 : 540;
  const vx = vc.getContext('2d');
  let srcAspect = 16 / 9, hasSrc = false, primed = false;

  function feed(src, w, h, alpha) {
    srcAspect = w / h;
    if (canBlur) hx.filter = 'blur(2.5px)';
    hx.globalAlpha = primed ? alpha : 1;
    hx.drawImage(src, 0, 0, hc.width, hc.height);
    hx.globalAlpha = 1; primed = true;
    vx.drawImage(src, 0, 0, vc.width, vc.height);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tH); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, hc);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tV); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, vc);
    hasSrc = true;
  }

  // ---- Size ----
  function resize() {
    const r = screen.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio || 1, 1.5) * (small ? .7 : .8); // soft surface: no need for full resolution
    canvas.width = Math.max(2, Math.round(r.width * scale));
    canvas.height = Math.max(2, Math.round(r.height * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.Res, canvas.width, canvas.height);
  }
  function setCover() {
    const ca = canvas.width / canvas.height;
    gl.uniform2f(u.Cover, ca > srcAspect ? 1 : ca / srcAspect, ca > srcAspect ? srcAspect / ca : 1);
    gl.uniform2f(u.Texel, 1 / hc.width, 1 / hc.height);
  }

  // ---- Pointer: lifts the cloth ----
  let mx = .62, my = .5, tx = mx, ty = my, on = 0, ton = 0;
  const setP = e => { const r = screen.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = 1 - (e.clientY - r.top) / r.height; };
  screen.addEventListener('pointermove', e => { setP(e); ton = 1; }, { passive: true });
  screen.addEventListener('pointerdown', e => { setP(e); ton = 1; }, { passive: true });
  screen.addEventListener('pointerleave', () => { ton = 0; });
  screen.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') ton = 0; });
  screen.addEventListener('pointercancel', () => { ton = 0; });

  // ---- Reel ----
  let video = null;
  function loadVideo() {
    video = document.createElement('video');
    Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'auto', crossOrigin: 'anonymous' });
    video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
    video.src = videoSrc;
    video.addEventListener('playing', () => screen.classList.add('is-playing'), { once: true });
    if (visible) video.play().catch(() => {});
  }
  function loadPoster(cb) {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => { feed(img, img.naturalWidth, img.naturalHeight, 1); setCover(); cb && cb(); };
    img.src = posterSrc;
  }

  // ---- Loop ----
  let visible = true, raf = 0, t0 = performance.now(), lastVT = -1, scene = -1;
  function frame(now) {
    raf = 0;
    const t = (now - t0) / 1000;
    mx += (tx - mx) * .12; my += (ty - my) * .12; on += (ton - on) * .07;
    if (video && video.readyState >= 2 && video.currentTime !== lastVT) {
      lastVT = video.currentTime;
      feed(video, video.videoWidth, video.videoHeight, .22); setCover();
      const s = Math.floor((lastVT + .5) / SCENE) % labels.length;
      if (s !== scene) {
        scene = s;
        if (label) label.textContent = labels[s];
        ticks.forEach((k, i) => k.classList.toggle('is-on', i === s));
      }
    }
    draw(t);
    if (visible && !still) raf = requestAnimationFrame(frame);
  }
  function draw(t) {
    gl.uniform1f(u.T, t); gl.uniform2f(u.M, mx, my); gl.uniform1f(u.MOn, on); gl.uniform1f(u.HasV, hasSrc ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  const start = () => { if (!raf && !still) { raf = requestAnimationFrame(frame); } };

  resize(); setCover();
  new ResizeObserver(() => { resize(); setCover(); if (still || !raf) draw((performance.now() - t0) / 1000); }).observe(screen);

  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting && !document.hidden;
    if (visible) { video?.play().catch(() => {}); start(); }
    else video?.pause();
  }, { threshold: 0.02 }).observe(screen);
  document.addEventListener('visibilitychange', () => {
    visible = !document.hidden; if (visible) { video?.play().catch(() => {}); start(); } else video?.pause();
  });

  if (still) {
    // One calm, still frame: the first scene resting under the cloth.
    loadPoster(() => draw(12));
    screen.classList.add('is-still');
    return;
  }
  // Paint the cloth straight away; fetch the reel once the page has settled so it never competes with first paint.
  loadPoster();
  start();
  if (!saveData && videoSrc) {
    const later = fn => window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 1200 }) : setTimeout(fn, 600);
    if (document.readyState === 'complete') later(loadVideo); else addEventListener('load', () => later(loadVideo), { once: true });
  }
}
