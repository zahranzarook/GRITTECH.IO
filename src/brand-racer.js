// The 30-second racer on the game development page. Three lanes, coins and barriers, with the visitor's brand on the
// billboards, the car and the finish card. Plain canvas, no libraries. Nothing leaves the page.
const ROUND = 30, LANES = [-0.62, 0, 0.62], FAR = 14;

export function mountRacer(root) {
  if (!root) return;
  const $ = s => root.querySelector(s);
  const cv = $('[data-racer-canvas]'), c = cv.getContext('2d'), over = $('[data-over]'), go = $('[data-go]');
  const W = cv.width, H = cv.height, HY = H * 0.36;
  let brand = 'YOUR BRAND', colour = '#E8432E';
  let on = false, t = ROUND, score = 0, lane = 1, x = 0, dist = 0, speed = 0, items = [], next = 0, hit = 0, pops = [], last = 0;

  const at = z => 1 / z;                                    // z: 1 is the bumper, FAR is the horizon
  const px = (lx, z) => W / 2 + lx * W * 0.46 * at(z), py = z => HY + (H - HY) * at(z);
  const quad = (a, b, l, r, fill) => { c.fillStyle = fill; c.beginPath(); c.moveTo(px(l, a), py(a)); c.lineTo(px(r, a), py(a)); c.lineTo(px(r, b), py(b) + 1); c.lineTo(px(l, b), py(b) + 1); c.fill(); };
  const words = (s, cx, cy, w, h, fill) => {
    let size = h; c.font = `800 ${size}px Manrope, system-ui, sans-serif`;
    const m = c.measureText(s).width; if (m > w) { size *= w / m; c.font = `800 ${size}px Manrope, system-ui, sans-serif`; }
    c.fillStyle = fill; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, cx, cy);
  };
  const dark = hex => { const n = parseInt(hex.slice(1), 16); return (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 < 150; };

  function board(z, side) {
    const s = at(z), bx = px(side * 1.75, z), by = py(z), w = W * 0.4 * s, h = w * 0.42, top = by - h * 2.1;
    c.fillStyle = '#3a4038'; c.fillRect(bx - w * 0.32, top + h, w * 0.05, by - top - h); c.fillRect(bx + w * 0.27, top + h, w * 0.05, by - top - h);
    c.fillStyle = '#f4f1e8'; c.fillRect(bx - w / 2, top, w, h);
    c.fillStyle = colour; c.fillRect(bx - w * 0.47, top + h * 0.08, w * 0.94, h * 0.84);
    words(brand, bx, top + h * 0.52, w * 0.84, h * 0.46, dark(colour) ? '#fff' : '#101211');
  }
  function coin(z, lx, spin) {
    const s = at(z), r = W * 0.05 * s, cx = px(lx, z), cy = py(z) - r * 1.9;
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(cx, py(z), r, r * 0.25, 0, 0, 7); c.fill();
    const k = Math.abs(Math.cos(spin)) * 0.8 + 0.2;
    c.fillStyle = '#c98a12'; c.beginPath(); c.ellipse(cx, cy, r * k, r, 0, 0, 7); c.fill();
    c.fillStyle = '#ffd04a'; c.beginPath(); c.ellipse(cx, cy, r * 0.76 * k, r * 0.76, 0, 0, 7); c.fill();
  }
  function barrier(z, lx) {
    const s = at(z), w = W * 0.21 * s, h = w * 0.42, cx = px(lx, z), by = py(z);
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(cx - w / 2, by - h * 0.06, w, h * 0.14);
    c.fillStyle = '#55584f'; c.fillRect(cx - w * 0.4, by - h * 0.5, w * 0.07, h * 0.5); c.fillRect(cx + w * 0.33, by - h * 0.5, w * 0.07, h * 0.5);
    c.fillStyle = '#fff'; c.fillRect(cx - w / 2, by - h, w, h * 0.56);
    c.save(); c.beginPath(); c.rect(cx - w / 2, by - h, w, h * 0.56); c.clip(); c.fillStyle = '#e8542e';
    for (let i = -1; i < 5; i++) { const a = cx - w / 2 + i * w * 0.25; c.beginPath(); c.moveTo(a, by - h * 0.44); c.lineTo(a + w * 0.12, by - h * 0.44); c.lineTo(a + w * 0.25, by - h); c.lineTo(a + w * 0.13, by - h); c.fill(); }
    c.restore();
  }
  function car() {
    const w = W * 0.2, cx = W / 2 + x * W * 0.37, by = H - 26, tilt = (LANES[lane] - x) * 0.16, box = (a, b, d, e, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(a, b, d, e, r); c.fill(); };
    c.save(); c.translate(cx, by); c.rotate(tilt); if (hit > 0) c.translate(Math.sin(hit * 60) * 6, 0);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 4, w * 0.58, 13, 0, 0, 7); c.fill();
    box(-w * 0.47, -30, w * 0.17, 34, 6, '#17191a'); box(w * 0.3, -30, w * 0.17, 34, 6, '#17191a');
    box(-w * 0.36, -w * 0.62, w * 0.72, w * 0.4, 20, colour); box(-w * 0.29, -w * 0.57, w * 0.58, w * 0.24, 12, '#22303a');
    box(-w * 0.5, -w * 0.4, w, w * 0.32, 16, colour); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(-w * 0.44, -w * 0.385, w * 0.88, 5);
    box(-w * 0.46, -w * 0.33, w * 0.14, w * 0.09, 5, '#ff5a4a'); box(w * 0.32, -w * 0.33, w * 0.14, w * 0.09, 5, '#ff5a4a');
    box(-w * 0.28, -w * 0.31, w * 0.56, w * 0.16, 5, '#f4f1e8'); words(brand, 0, -w * 0.225, w * 0.5, w * 0.11, '#101211');
    c.restore();
  }
  function draw() {
    const sky = c.createLinearGradient(0, 0, 0, HY); sky.addColorStop(0, '#3f7f95'); sky.addColorStop(1, '#f3d9a4');
    c.fillStyle = sky; c.fillRect(0, 0, W, HY + 2);
    c.fillStyle = '#ffeebf'; c.beginPath(); c.arc(W * 0.72, HY * 0.62, 34, 0, 7); c.fill();
    c.fillStyle = '#58877f';
    c.beginPath(); c.moveTo(0, HY); for (let i = 0; i <= 24; i++) c.lineTo(i * W / 24, HY - 26 - Math.sin(i * 1.7 - x * 0.4) * 14 - Math.sin(i * 0.6) * 20); c.lineTo(W, HY); c.fill();
    c.fillStyle = '#6f9a3f'; c.fillRect(0, HY, W, H - HY);
    const step = 0.8, off = dist % (step * 2);
    for (let z = FAR + step * 2 - off; z > 0.8; z -= step) {           // far to near, alternating bands
      const a = Math.min(z, FAR), b = Math.max(0.92, z - step), odd = Math.round((z + off) / step) % 2;
      if (a <= b) continue;
      if (odd) quad(a, b, -9, 9, '#7ba847');
      quad(a, b, -1.14, 1.14, odd ? '#f4f1e8' : colour); quad(a, b, -1.04, 1.04, odd ? '#4c5054' : '#474b4f');
      if (odd) { quad(a, b, -0.33, -0.29, '#e9ece7'); quad(a, b, 0.29, 0.33, '#e9ece7'); }
    }
    for (const o of [...items].sort((a, b) => b.z - a.z)) if (o.z < FAR && o.z > 0.95) o.k === 'board' ? board(o.z, o.side) : o.k === 'coin' ? coin(o.z, LANES[o.lane], dist * 1.6 + o.s) : barrier(o.z, LANES[o.lane]);
    car();
    for (const p of pops) { c.globalAlpha = p.t; words(p.s, p.x, H * 0.62 - (1 - p.t) * 60, 200, 40, p.c); c.globalAlpha = 1; }
  }
  function fill() {                                       // keep the road ahead stocked
    while (next < dist + FAR + 4) {
      next += 2.6;
      const side = Math.round(next / 2.6) % 2 ? 1 : -1;
      if (Math.round(next / 2.6) % 3 === 0) items.push({ k: 'board', side, z: next - dist });
      const a = Math.random() * 3 | 0;
      if (Math.random() < 0.62) items.push({ k: 'bar', lane: a, z: next - dist });
      const b = (a + 1 + (Math.random() * 2 | 0)) % 3;
      for (let i = 0; i < 3; i++) items.push({ k: 'coin', lane: b, s: i, z: next - dist + i * 0.5 });
    }
  }
  function tick(now) {
    if (!on) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    t -= dt; hit = Math.max(0, hit - dt);
    const want = (hit > 0 ? 1.6 : 4.4 + (ROUND - t) * 0.09); speed += (want - speed) * Math.min(1, dt * 4);
    dist += speed * dt; x += (LANES[lane] - x) * Math.min(1, dt * 11);
    for (const o of items) {
      o.z -= speed * dt;
      if (o.k !== 'board' && !o.done && o.z < 1.28 && o.z > 0.8 && Math.abs(LANES[o.lane] - x) < 0.34) {
        o.done = 1;
        if (o.k === 'coin') { score += 10; o.z = -1; pops.push({ s: '+10', x: W / 2 + x * W * 0.37, t: 1, c: '#ffd04a' }); }
        else { score = Math.max(0, score - 30); hit = 0.7; pops.push({ s: '-30', x: W / 2 + x * W * 0.37, t: 1, c: '#fff' }); }
      }
    }
    items = items.filter(o => o.z > 0.7); pops = pops.filter(p => (p.t -= dt * 1.6) > 0);
    fill(); draw();
    $('[data-score]').textContent = score; $('[data-time]').textContent = Math.max(0, Math.ceil(t));
    if (t <= 0) return end();
    requestAnimationFrame(tick);
  }
  function end() {
    on = false; root.classList.remove('is-playing');
    $('[data-over-text]').textContent = `${score} points. ${brand} was on screen the whole time.`;
    go.textContent = 'Play again'; over.hidden = false; go.focus({ preventScroll: true });
  }
  function reset() { t = ROUND; score = 0; lane = 1; x = 0; dist = 0; speed = 2; items = []; next = 2.5; hit = 0; pops = []; fill(); }
  function start() {
    reset(); on = true; over.hidden = true; root.classList.add('is-playing');
    cv.tabIndex = -1; cv.focus({ preventScroll: true }); last = performance.now(); requestAnimationFrame(tick);
  }
  const steer = d => { if (on) lane = Math.max(0, Math.min(2, lane + d)); };

  go.addEventListener('click', start);
  addEventListener('keydown', e => {
    const d = { ArrowLeft: -1, ArrowRight: 1, a: -1, d: 1 }[e.key];
    if (!on || !d || e.target.closest?.('input, textarea')) return;
    e.preventDefault(); steer(d);
  });
  cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); steer(e.clientX - r.left < r.width / 2 ? -1 : 1); });
  root.querySelector('[data-brand]').addEventListener('input', e => { brand = e.target.value.trim().toUpperCase() || 'YOUR BRAND'; if (!on) draw(); });
  const sw = [...root.querySelectorAll('[data-colour]')];
  sw.forEach(b => b.addEventListener('click', () => { colour = b.dataset.colour; sw.forEach(s => s.setAttribute('aria-pressed', String(s === b))); if (!on) draw(); }));
  // Leaving the page or scrolling away ends the round, so it never runs unseen.
  document.addEventListener('visibilitychange', () => { last = performance.now(); });
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && on) end(); }).observe(cv);

  reset(); (document.fonts?.ready || Promise.resolve()).then(draw); draw();
}
