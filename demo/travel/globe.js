// Atlas globe (Three.js): a clay-style 3D Earth with raised continents, low-poly landmarks standing on each
// destination, drifting clouds and little ships. Drag to spin, tap a landmark (or a city button) to fly there.
import * as THREE from 'three';
import { feature } from 'topojson-client';
import landTopo from 'world-atlas/land-110m.json';

const D2R = Math.PI / 180;
// lon/lat -> unit vector, matching three.js SphereGeometry UVs (equirectangular, lon -180 at the left edge)
const vec = (lon, lat) => new THREE.Vector3(Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.sin(lat * D2R), -Math.cos(lat * D2R) * Math.sin(lon * D2R));

// ---------- clay materials ----------
const mats = {};
const M = (hex, o = {}) => (mats[hex + JSON.stringify(o)] ||= new THREE.MeshStandardMaterial({ color: hex, roughness: .85, metalness: 0, flatShading: true, ...o }));
const C = { stone: '#dcc59b', sand: '#e2bf83', bronze: '#9a7a5a', red: '#c9483f', green: '#6fb39a', white: '#f3efe6', grey: '#b8b2a6', dark: '#3b3b46', gold: '#f2b84b', glass: '#6fb7e8', thatch: '#8a5a35', roof: '#5d7f78' };

function mesh(geo, color, x = 0, y = 0, z = 0, o) { const m = new THREE.Mesh(geo, M(color, o)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; }
const box = (w, h, d, c, x, y = 0, z) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z);
const cyl = (rt, rb, h, c, x, y = 0, z, seg = 10, o) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), c, x, y + h / 2, z, o);
const cone = (r, h, c, x, y = 0, z, seg = 10) => mesh(new THREE.ConeGeometry(r, h, seg), c, x, y + h / 2, z);
const ball = (r, c, x, y, z, o) => mesh(new THREE.SphereGeometry(r, 14, 10), c, x, y, z, o);
const dome = (r, c, x, y, z) => mesh(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), c, x, y, z);
const group = (...kids) => { const g = new THREE.Group(); kids.forEach(k => g.add(k)); return g; };

// Each builder returns a group standing on y=0, about 0.2–0.3 tall (globe radius = 1).
const BUILD = {
  bigben: () => group(box(.075, .25, .075, C.stone), box(.085, .045, .085, C.sand, 0, .2, 0), cone(.06, .07, C.roof, 0, .245, 0, 4), cyl(.004, .004, .03, C.dark, 0, .31, 0, 4),
    ...[[0, .044], [0, -.044], [.044, 0], [-.044, 0]].map(([x, z]) => { const m = mesh(new THREE.CylinderGeometry(.017, .017, .004, 16), C.white, x, .222, z); m.rotation.set(z ? Math.PI / 2 : 0, 0, x ? Math.PI / 2 : 0); return m; })),
  eiffel: () => group(cyl(.035, .1, .1, C.bronze, 0, 0, 0, 4), box(.1, .012, .1, C.bronze, 0, .1, 0), cyl(.014, .035, .11, C.bronze, 0, .11, 0, 4), box(.05, .01, .05, C.bronze, 0, .215, 0), cyl(.002, .014, .1, C.bronze, 0, .225, 0, 4)),
  liberty: () => { const arm = cyl(.008, .009, .09, C.green, 0, 0, 0, 6); arm.rotation.z = -.35; arm.position.set(.035, .23, 0);
    return group(box(.09, .07, .09, C.stone), box(.065, .03, .065, C.sand, 0, .07, 0), cyl(.018, .032, .1, C.green, 0, .1, 0), ball(.016, C.green, 0, .215, 0), arm, cone(.012, .025, C.gold, .052, .265, 0, 8)); },
  torii: () => group(cyl(.008, .009, .17, C.red, -.055, 0, 0), cyl(.008, .009, .17, C.red, .055, 0, 0), box(.15, .012, .016, C.red, 0, .13, 0), box(.19, .014, .022, C.dark, 0, .17, 0), box(.16, .01, .018, C.red, 0, .158, 0)),
  mosque: () => group(box(.15, .07, .12, C.white), dome(.06, C.grey, 0, .07, 0), cyl(.003, .003, .03, C.gold, 0, .13, 0, 4),
    ...[[-.085, -.065], [.085, -.065], [-.085, .065], [.085, .065]].flatMap(([x, z]) => [cyl(.008, .009, .18, C.white, x, 0, z, 8), cone(.01, .035, C.grey, x, .18, z, 8)])),
  cntower: () => group(cyl(.008, .03, .24, C.grey, 0, 0, 0, 3), cyl(.035, .035, .025, C.grey, 0, .17, 0, 16), cyl(.036, .036, .006, C.red, 0, .18, 0, 16), cyl(.003, .006, .09, C.white, 0, .24, 0, 6)),
  opera: () => { const g = group(box(.2, .02, .09, C.sand, 0, 0, 0)); [[-.065, .1], [0, .13], [.06, .09]].forEach(([x, h], i) => { const m = mesh(new THREE.ConeGeometry(h * .42, h, 14, 1, true, 0, Math.PI), C.white, x, .02 + h / 2, 0, { side: THREE.DoubleSide, flatShading: false }); m.rotation.set(-.35, Math.PI / 2 + (i - 1) * .15, 0); g.add(m); }); return g; },
  meru: () => { const g = group(box(.08, .04, .08, C.stone)); for (let i = 0; i < 5; i++) g.add(cyl(.02 - i * .002, .065 - i * .011, .03, C.thatch, 0, .04 + i * .036, 0, 4)); g.add(cyl(.003, .003, .04, C.gold, 0, .22, 0, 4)); return g; },
  flames: () => group(...[[-.045, .19], [0, .25], [.045, .18]].map(([x, h]) => { const m = mesh(new THREE.SphereGeometry(.03, 12, 10), C.glass, x, h / 2, 0, { metalness: .25, roughness: .35 }); m.scale.set(1, h / .06, 1); return m; })),
  // decorative extras around the world
  pyramids: () => group(cone(.07, .09, C.sand, 0, 0, 0, 4), cone(.05, .065, C.sand, .09, 0, .04, 4), cone(.035, .045, C.sand, -.07, 0, .06, 4)),
  colosseum: () => { const o = mesh(new THREE.CylinderGeometry(.08, .08, .07, 20, 1, true), C.stone, 0, .035, 0, { side: THREE.DoubleSide }); const r = mesh(new THREE.CylinderGeometry(.084, .084, .008, 20, 1, true), C.sand, 0, .05, 0, { side: THREE.DoubleSide }); return group(o, r, cyl(.07, .07, .008, C.sand, 0, 0, 0)); },
  pisa: () => { const t = group(cyl(.03, .03, .2, C.white, 0, 0, 0, 14), ...[.05, .1, .15].map(y => cyl(.034, .034, .008, C.grey, 0, y, 0, 14)), cyl(.022, .026, .03, C.white, 0, .2, 0, 14)); t.rotation.z = .12; return t; },
  taj: () => group(box(.16, .012, .12, C.white), box(.1, .07, .08, C.white, 0, .012, 0), ball(.042, C.white, 0, .1, 0), cone(.006, .03, C.gold, 0, .135, 0, 6),
    ...[[-.07, -.05], [.07, -.05], [-.07, .05], [.07, .05]].map(([x, z]) => cyl(.006, .007, .12, C.white, x, .012, z, 8))),
  bridge: () => group(box(.012, .17, .02, C.red, -.06, 0, 0), box(.012, .17, .02, C.red, .06, 0, 0), box(.22, .01, .03, C.red, 0, .06, 0), box(.13, .006, .022, C.red, 0, .15, 0)),
  palm: () => { const g = group(cyl(.006, .009, .13, C.thatch, 0, 0, 0, 6)); for (let i = 0; i < 6; i++) { const l = mesh(new THREE.ConeGeometry(.018, .09, 4), C.green, 0, .13, 0); l.rotation.set(1.9, i * Math.PI / 3, 0, 'YXZ'); l.translateY(.04); g.add(l); } return g; },
};

// where each landmark stands: destinations (pickable) + extras (decoration)
const SPOTS = { uk: 'bigben', schengen: 'eiffel', usa: 'liberty', japan: 'torii', turkey: 'mosque', canada: 'cntower', australia: 'opera', indonesia: 'meru', azerbaijan: 'flames' };
const EXTRAS = [['pyramids', 31.1, 29.9], ['colosseum', 12.5, 41.9], ['pisa', 10.4, 43.7], ['taj', 78, 27.2], ['bridge', -122.5, 37.8], ['palm', -77, 18], ['palm', 55, -4.6], ['palm', -155, 20]];
const SHIPS = [[-35, 22], [-150, 8], [72, -18], [-25, -28], [165, -28], [-130, -30], [5, -40]];

// ---------- land texture + height field from Natural Earth (world-atlas) ----------
function landCanvas(w, h, ocean, land) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = ocean; x.fillRect(0, 0, w, h);
  const geo = feature(landTopo, landTopo.objects.land);
  const polys = geo.type === 'FeatureCollection' ? geo.features.map(f => f.geometry) : [geo.geometry];
  x.fillStyle = land;
  for (const g of polys) for (const poly of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) {
    x.beginPath();
    for (const ring of poly) {
      let prev = null;
      ring.forEach(([lo, la], i) => {
        const px = (lo + 180) / 360 * w, py = (90 - la) / 180 * h;
        if (i === 0 || Math.abs(px - prev) > w / 2) x.moveTo(px, py); else x.lineTo(px, py);
        prev = px;
      });
    }
    x.fill('evenodd');
  }
  return c;
}
function heightField(w, h) {
  const d = landCanvas(w, h, '#000', '#fff').getContext('2d').getImageData(0, 0, w, h).data;
  let a = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) a[i] = d[i * 4] / 255;
  const blur = (src, r) => { // separable box blur, wraps horizontally
    const t = new Float32Array(w * h), o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let k = -r; k <= r; k++) s += src[y * w + ((x + k + w) % w)]; t[y * w + x] = s / (2 * r + 1); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let k = -r; k <= r; k++) s += t[Math.min(h - 1, Math.max(0, y + k)) * w + x]; o[y * w + x] = s / (2 * r + 1); }
    return o;
  };
  a = blur(blur(a, 1), 1);
  return (u, v) => a[Math.min(h - 1, Math.floor((1 - v) * h)) * w + Math.min(w - 1, Math.floor(u * w))];
}

export function createGlobe(canvas, { dests, onPick } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return { labels() {}, focus() {} }; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 50); camera.position.set(0, 0, 5.6);

  scene.add(new THREE.HemisphereLight('#ffffff', '#33405f', 1.5));
  const sun = new THREE.DirectionalLight('#fff4e0', 2.4); sun.position.set(-3, 4, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 1, far: 12 }); sun.shadow.bias = -.002;
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#7fd1ff', 1.1); rim.position.set(4, -1, -3); scene.add(rim);

  // tilt (x) wraps spin (y) so north stays up while you drag
  const tilt = new THREE.Group(), world = new THREE.Group(); tilt.add(world); scene.add(tilt);

  // Earth: clay ocean + raised beige continents (vertices pushed out by the height field, then re-lit)
  const tex = new THREE.CanvasTexture(landCanvas(2048, 1024, '#3f86bf', '#e7d4ac')); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const hAt = heightField(720, 360), LIFT = .028;
  const geo = new THREE.SphereGeometry(1, 360, 180), pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) { const k = 1 + hAt(uv.getX(i), uv.getY(i)) * LIFT; pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k, pos.getZ(i) * k); }
  geo.computeVertexNormals();
  const earth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: .9 })); earth.receiveShadow = true; world.add(earth);

  const surf = (lon, lat) => 1 + hAt((lon + 180) / 360, (lat + 90) / 180) * LIFT;
  const UP = new THREE.Vector3(0, 1, 0);
  function stand(obj, lon, lat, scale = 1) {
    const n = vec(lon, lat), holder = new THREE.Group();
    holder.position.copy(n).multiplyScalar(surf(lon, lat) - .004);
    holder.quaternion.setFromUnitVectors(UP, n);
    obj.scale.setScalar(scale); holder.add(obj); world.add(holder);
    return holder;
  }

  // landmarks
  const D = (dests || []).filter(d => SPOTS[d.id]).map((d, i) => {
    const pivot = new THREE.Group(), inner = BUILD[SPOTS[d.id]](); inner.scale.setScalar(.85); pivot.add(inner);
    const holder = stand(pivot, d.ll[0], d.ll[1]);
    holder.traverse(o => { o.userData.id = d.id; });
    return { ...d, pivot, holder, s: 0, sv: 0, delay: .25 + i * .12 };
  });
  EXTRAS.forEach(([k, lo, la], i) => { const p = new THREE.Group(), inner = BUILD[k](); inner.scale.setScalar(.7); p.add(inner); stand(p, lo, la); D.push({ id: null, pivot: p, s: 0, sv: 0, delay: .5 + i * .1 }); });
  // ships
  SHIPS.forEach(([lo, la], i) => {
    const s = group(box(.05, .012, .018, C.red, 0, 0, 0), box(.05, .006, .018, C.white, 0, .012, 0), box(.022, .014, .012, C.white, -.005, .018, 0), cyl(.004, .004, .012, C.dark, .008, .032, 0, 6));
    s.rotation.y = i * 1.3; stand(s, lo, la);
  });
  // clouds
  const clouds = new THREE.Group(); tilt.add(clouds);
  for (let i = 0; i < 9; i++) {
    const c = group(...[[0, 0, 0, .05], [.045, -.005, .01, .036], [-.045, -.008, 0, .034], [.015, .025, 0, .033]].map(([x, y, z, r]) => ball(r, '#ffffff', x, y, z)));
    const n = vec(i * 40 + 12, [35, -20, 10, 55, -45, 25, -5, 45, -30][i]);
    c.position.copy(n).multiplyScalar(1.24); c.quaternion.setFromUnitVectors(UP, n);
    c.traverse(o => { o.castShadow = false; }); clouds.add(c);
  }

  // route + plane for the trip you just picked
  const routeMat = new THREE.MeshStandardMaterial({ color: '#ffb547', emissive: '#ff9d1c', emissiveIntensity: .6, roughness: .5 });
  let route = null, curve = null, flyT = 0;
  const plane = group(box(.05, .01, .012, C.white, 0, -.005, 0), box(.012, .004, .06, C.white, .004, -.002, 0), box(.008, .016, .004, C.red, -.022, 0, 0));
  plane.visible = false; world.add(plane);
  function setRoute(a, b) {
    if (route) { world.remove(route); route.geometry.dispose(); }
    const A = vec(...a.ll), B = vec(...b.ll), ang = A.angleTo(B), axis = new THREE.Vector3().crossVectors(A, B).normalize(), pts = [];
    for (let i = 0; i <= 64; i++) { const t = i / 64; pts.push(A.clone().applyAxisAngle(axis, ang * t).multiplyScalar(1.03 + Math.sin(Math.PI * t) * (.1 + ang * .08))); }
    curve = new THREE.CatmullRomCurve3(pts);
    route = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, .006, 6), routeMat); world.add(route);
    flyT = 0; plane.visible = true;
  }

  // label for the picked landmark (HTML, follows the top of the landmark)
  const tag = document.createElement('div');
  tag.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;padding:7px 13px;border-radius:99px;background:rgba(7,12,31,.88);border:1px solid rgba(255,181,71,.6);color:#fff;font:700 12px/1 Manrope,system-ui,sans-serif;white-space:nowrap;opacity:0;transition:opacity .3s;transform:translate(-50%,-100%)';
  canvas.parentElement.append(tag);

  // ---------- motion ----------
  let spin = -110, tiltX = 18, vSpin = 0, vTilt = 0, target = null, active = null, drag = null, moved = 0, idle = 999;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function size() {
    const r = canvas.getBoundingClientRect(); if (!r.width) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
  }
  size(); new ResizeObserver(size).observe(canvas);

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const pickAt = e => {
    const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects([earth, ...D.filter(d => d.id).map(d => d.holder)], true)[0];
    return hit && hit.object.userData.id;
  };
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; moved = 0; target = null; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
  canvas.addEventListener('pointermove', e => {
    if (!drag) { canvas.style.cursor = pickAt(e) ? 'pointer' : 'grab'; return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; moved += Math.abs(dx) + Math.abs(dy);
    vSpin = dx * .3; vTilt = dy * .2; spin += vSpin; tiltX = Math.max(-45, Math.min(45, tiltX + vTilt));
  });
  const up = e => {
    if (drag && moved < 6 && e.type === 'pointerup') { const id = pickAt(e); if (id) onPick ? onPick(id) : api.focus(id); }
    drag = null; idle = 0; canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  let vis = true;
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(canvas);
  const clock = new THREE.Clock(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), .05), T = clock.elapsedTime;
    if (!vis) return;
    if (target) {
      const d = ((target[0] - spin + 540) % 360) - 180;
      spin += d * .06; tiltX += (target[1] - tiltX) * .06;
      if (Math.abs(d) < .05 && Math.abs(target[1] - tiltX) < .05) target = null;
    } else if (!drag) {
      vSpin *= .94; vTilt *= .9; spin += vSpin; tiltX = Math.max(-45, Math.min(45, tiltX + vTilt));
      if (++idle > 150 && !still) spin += .08;
    }
    world.rotation.y = spin * D2R; tilt.rotation.x = tiltX * D2R;
    clouds.rotation.y = world.rotation.y + T * .03;

    // pop-up: each landmark springs out of the ground at load; the picked one grows and bobs
    for (const d of D) {
      const goal = T < d.delay ? 0 : (d.id && d.id === active ? 1.35 : 1);
      d.sv += (goal - d.s) * .14; d.sv *= .74; d.s += d.sv;
      const s = Math.max(.001, d.s); d.pivot.scale.set(s, s, s);
      d.pivot.position.y = d.id && d.id === active ? Math.abs(Math.sin(T * 2.4)) * .015 : 0;
    }
    if (curve) {
      flyT = (flyT + dt * .3) % 1.2; const t = Math.min(1, flyT);
      plane.visible = flyT < 1;
      plane.position.copy(curve.getPointAt(t)); plane.lookAt(tmp.copy(curve.getPointAt(Math.min(1, t + .01))).applyMatrix4(world.matrixWorld));
      plane.rotateY(-Math.PI / 2);
    }
    const a = D.find(d => d.id && d.id === active);
    if (a) {
      a.holder.getWorldPosition(tmp); const facing = tmp.z > .15;
      tmp2.copy(tmp).normalize().multiplyScalar(.45 * a.s).add(tmp).project(camera);
      tag.style.left = (tmp2.x + 1) / 2 * 100 + '%'; tag.style.top = (1 - tmp2.y) / 2 * 100 + '%'; tag.style.opacity = facing ? 1 : 0;
    }
    renderer.render(scene, camera);
  });
  canvas.style.cursor = 'grab';

  const api = {
    labels(fn) { D.forEach(d => { if (d.id) d.label = fn(d.id); }); const a = D.find(d => d.id && d.id === active); if (a) tag.textContent = a.label || a.city; },
    focus(id) {
      const d = D.find(x => x.id === id); if (!d) return;
      const prev = D.find(x => x.id && x.id === active);
      active = id; tag.textContent = d.label || d.city;
      if (prev && prev.id !== id) setRoute(prev, d); else { if (route) world.remove(route); route = null; curve = null; plane.visible = false; }
      // bring the landmark to the upper front so it stands up toward you, not straight at you
      target = [-90 - d.ll[0], Math.max(-40, Math.min(40, d.ll[1] - 30))];
      idle = 0;
    },
  };
  return api;
}
