/* Lacquerie: 3D polish bottle (Three.js). Built from code, no model files needed.
   Drag to spin; it turns slowly with the page and takes the chosen colour. */
(function () {
  var L = window.Lacq;
  L.initBottle = function () {
    var stage = L.$('[data-bottle]'); if (!stage) return;
    var canvas = L.$('canvas', stage), fallback = L.$('.bottle__fallback', stage);
    function fail() { if (canvas) canvas.hidden = true; if (fallback) fallback.hidden = false; }
    if (!window.THREE || !canvas) return fail();
    var T = window.THREE, renderer;
    try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); } catch (e) { return fail(); }
    fallback.hidden = true;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    var scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 50); cam.position.set(0, .2, 13.2);

    /* Soft studio reflections: a small room of light panels, baked into an environment map */
    var env = new T.Scene(), room = new T.Mesh(new T.BoxGeometry(30, 30, 30), new T.MeshBasicMaterial({ color: 0x3b2c25, side: T.BackSide })); env.add(room);
    [[0, 9, 6, 14, .6, 9, 0xfff3e0], [-10, 1, 2, .6, 12, 9, 0xffffff], [10, 2, 2, .6, 10, 7, 0xffe6d6], [0, -2, -10, 18, 6, .6, 0xfff8ee]].forEach(function (p) {
      var m = new T.Mesh(new T.BoxGeometry(p[3], p[4], p[5]), new T.MeshBasicMaterial({ color: p[6] })); m.position.set(p[0], p[1], p[2]); env.add(m);
    });
    var pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .02).texture;
    scene.add(new T.AmbientLight(0xffffff, .35)); var key = new T.DirectionalLight(0xffffff, .8); key.position.set(3, 5, 6); scene.add(key);

    function rounded(w, h, r) { var s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
    function block(w, h, d, r, bevel) { var g = new T.ExtrudeGeometry(rounded(w, h, r), { depth: d, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 8, curveSegments: 20 }); g.center(); return g; }

    var bottle = new T.Group(); scene.add(bottle);
    var glassMat = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .04, metalness: 0, transmission: .96, thickness: .8, ior: 1.5, transparent: true, envMapIntensity: 1.3, clearcoat: 1, clearcoatRoughness: .03 });
    bottle.add(new T.Mesh(block(2.5, 2.9, 1.5, .5, .16), glassMat));
    var liquidMat = new T.MeshPhysicalMaterial({ color: new T.Color(L.state.shade.hex), roughness: .22, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.1 });
    var liquid = new T.Mesh(block(2.12, 2.2, 1.14, .42, .12), liquidMat); liquid.position.y = -.2; bottle.add(liquid);
    var neck = new T.Mesh(new T.CylinderGeometry(.5, .56, .5, 48), glassMat); neck.position.y = 1.7; bottle.add(neck);
    var capMat = new T.MeshPhysicalMaterial({ color: 0x1d140f, roughness: .26, metalness: .45, clearcoat: 1, envMapIntensity: 1 });
    var cap = new T.Mesh(new T.CylinderGeometry(.62, .62, 1.55, 64), capMat); cap.position.y = 2.7; bottle.add(cap);
    var ring = new T.Mesh(new T.TorusGeometry(.63, .035, 16, 64), new T.MeshPhysicalMaterial({ color: 0xd8c9a6, metalness: 1, roughness: .25 })); ring.rotation.x = Math.PI / 2; ring.position.y = 1.96; bottle.add(ring);
    var handle = new T.Mesh(new T.CylinderGeometry(.08, .08, 2.6, 16), capMat); handle.position.y = .55; bottle.add(handle);
    bottle.position.y = -1.15; bottle.rotation.y = -.5;

    var spin = 0, vel = 0, drag = false, lastX = 0, visible = false, scrollRot = 0;
    canvas.addEventListener('pointerdown', function (e) { drag = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', function (e) { if (!drag) return; vel = (e.clientX - lastX) * .01; spin += vel; lastX = e.clientX; });
    ['pointerup', 'pointercancel'].forEach(function (t) { canvas.addEventListener(t, function () { drag = false; }); });
    function size() { var w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    size(); window.addEventListener('resize', size);
    var cur = L.rgb(L.state.shade.hex), tw;
    L.on(function (n) { if (tw) tw.cancel(); tw = L.tweenColor(cur, L.rgb(n.shade.hex), 700, function (c) { cur = c; liquidMat.color.setRGB(c[0] / 255, c[1] / 255, c[2] / 255); liquidMat.color.convertSRGBToLinear && liquidMat.color.convertSRGBToLinear(); }); });
    liquidMat.color.convertSRGBToLinear && liquidMat.color.convertSRGBToLinear();
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) loop(); }, { threshold: .05 }).observe(stage);
    var last = 0;
    function loop(t) {
      if (!visible) return; requestAnimationFrame(loop);
      var dt = Math.min(.05, ((t || 0) - last) / 1000 || .016); last = t || 0;
      if (!drag) { vel *= .94; spin += vel; if (!L.reduced) spin += dt * .35; }
      scrollRot = window.scrollY * .0015;
      bottle.rotation.y = -.5 + spin + scrollRot; bottle.rotation.x = Math.sin((t || 0) / 2400) * .04;
      bottle.position.y = -1.15 + Math.sin((t || 0) / 1800) * .08;
      renderer.render(scene, cam);
    }
    renderer.render(scene, cam);
  };
})();
