// Atlas globe: dotted land, lat/long grid, travel routes between destinations, and a 3D landmark
// for each destination that pops out of the surface as it turns toward you. Drag to spin, click a landmark to pick it.
const RAD = Math.PI / 180;
const vec = ([lon, lat]) => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)];
function slerp(a, b, t) {
  const d = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))), s = Math.sin(d) || 1;
  const k1 = Math.sin((1 - t) * d) / s, k2 = Math.sin(t * d) / s;
  return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
}

// ---------- Landmarks: drawn in units (1 = landmark height), base at y=0, up is -y ----------
const P = (c, pts) => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
const LANDMARKS = {
  // Big Ben (London)
  uk: { body: '#f1dfb8', acc: '#ffb547', draw(c, m, a) {
    c.fillStyle = m; c.fillRect(-.13, -.76, .26, .76); c.fillRect(-.17, -.06, .34, .06);
    P(c, [-.16, -.76, .16, -.76, 0, -1.02]); c.fillRect(-.012, -1.12, .024, .12);
    c.fillStyle = a; c.beginPath(); c.arc(0, -.6, .085, 0, 7); c.fill();
  } },
  // Eiffel Tower (Paris)
  schengen: { body: '#e9c98f', acc: '#ffb547', draw(c, m) {
    c.fillStyle = m; c.beginPath(); c.moveTo(-.3, 0); c.quadraticCurveTo(-.08, -.4, -.045, -.95); c.lineTo(0, -1.08); c.lineTo(.045, -.95);
    c.quadraticCurveTo(.08, -.4, .3, 0); c.lineTo(.16, 0); c.quadraticCurveTo(0, -.24, -.16, 0); c.closePath(); c.fill();
    c.fillRect(-.19, -.34, .38, .045); c.fillRect(-.1, -.64, .2, .035);
  } },
  // Statue of Liberty (New York)
  usa: { body: '#8fd6c0', acc: '#ffb547', draw(c, m, a) {
    c.fillStyle = m; c.fillRect(-.2, -.07, .4, .07); c.fillRect(-.14, -.3, .28, .24);
    P(c, [-.1, -.3, .1, -.3, .05, -.76, -.05, -.76]);
    c.beginPath(); c.arc(0, -.81, .055, 0, 7); c.fill();
    P(c, [.03, -.72, .07, -.74, .13, -.98, .09, -.99]);
    c.fillStyle = a; c.beginPath(); c.arc(.115, -1.04, .05, 0, 7); c.fill();
  } },
  // Torii gate (Tokyo)
  japan: { body: '#ef5350', acc: '#2b1a1a', draw(c, m, a) {
    c.fillStyle = m; c.fillRect(-.25, -.72, .07, .72); c.fillRect(.18, -.72, .07, .72); c.fillRect(-.3, -.6, .6, .06);
    c.beginPath(); c.moveTo(-.4, -.8); c.quadraticCurveTo(0, -.7, .4, -.8); c.lineTo(.38, -.9); c.quadraticCurveTo(0, -.82, -.38, -.9); c.closePath(); c.fill();
    c.fillStyle = a; c.fillRect(-.36, -.92, .72, .03);
  } },
  // Domed mosque with minarets (Istanbul)
  turkey: { body: '#d9d2f2', acc: '#ffb547', draw(c, m, a) {
    c.fillStyle = m; c.fillRect(-.3, -.36, .6, .36);
    c.beginPath(); c.arc(0, -.36, .23, Math.PI, 0); c.fill();
    c.fillRect(-.44, -.86, .07, .86); c.fillRect(.37, -.86, .07, .86);
    P(c, [-.45, -.86, -.36, -.86, -.405, -1.02]); P(c, [.36, -.86, .45, -.86, .405, -1.02]);
    c.fillStyle = a; c.fillRect(-.012, -.7, .024, .1);
  } },
  // CN Tower (Toronto)
  canada: { body: '#cfd8e6', acc: '#ef5350', draw(c, m, a) {
    c.fillStyle = m; P(c, [-.07, 0, .07, 0, .025, -.9, -.025, -.9]); c.fillRect(-.012, -1.12, .024, .24);
    c.beginPath(); c.ellipse(0, -.62, .13, .055, 0, 0, 7); c.fill();
    c.fillStyle = a; c.beginPath(); c.ellipse(0, -.62, .13, .018, 0, 0, 7); c.fill();
  } },
  // Opera House sails (Sydney)
  australia: { body: '#fbf7ee', acc: '#c9a26a', draw(c, m, a) {
    c.fillStyle = a; c.fillRect(-.46, -.12, .92, .12);
    c.fillStyle = m;
    for (const [x, h] of [[-.26, .5], [0, .66], [.22, .46]]) {
      c.beginPath(); c.moveTo(x - .18, -.12); c.quadraticCurveTo(x - .06, -h - .12, x + .13, -h); c.lineTo(x + .14, -.12); c.closePath(); c.fill();
    }
  } },
  // Tiered temple (Bali)
  indonesia: { body: '#e8b36a', acc: '#5b3a1e', draw(c, m, a) {
    c.fillStyle = a; c.fillRect(-.2, -.18, .4, .18);
    c.fillStyle = m;
    for (let i = 0; i < 5; i++) { const w = .34 - i * .06, y = -.18 - i * .16; P(c, [-w, y, w, y, w * .6, y - .12, -w * .6, y - .12]); }
    c.fillRect(-.012, -1.08, .024, .12);
  } },
  // Flame Towers (Baku)
  azerbaijan: { body: '#7fd1ff', acc: '#ffb547', draw(c, m) {
    c.fillStyle = m;
    for (const [x, h] of [[-.2, .66], [0, .92], [.2, .6]]) {
      c.beginPath(); c.moveTo(x - .09, 0); c.quadraticCurveTo(x - .13, -h * .62, x, -h); c.quadraticCurveTo(x + .13, -h * .62, x + .09, 0); c.closePath(); c.fill();
    }
  } },
};
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = v => Math.round(v * k); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

export function createGlobe(canvas, { dots, dests, onPick, color = '#9db7ff', arc = '#ffb547' }) {
  const ctx = canvas.getContext('2d');
  const land = [];
  for (let i = 0; i < dots.length; i += 2) land.push(vec([dots[i] / 10, dots[i + 1] / 10]));
  const D = dests.map(d => ({ ...d, v: vec(d.ll), s: 0, sv: 0, box: null, lm: LANDMARKS[d.id] }));
  // grid: parallels and meridians every 30°
  const grid = [];
  for (let la = -60; la <= 60; la += 30) { const l = []; for (let lo = -180; lo <= 180; lo += 4) l.push(vec([lo, la])); grid.push(l); }
  for (let lo = -180; lo < 180; lo += 30) { const l = []; for (let la = -72; la <= 72; la += 4) l.push(vec([lo, la])); grid.push(l); }
  let W, Hh, R, cx, cy, dpr;
  let lon = -20, lat = 22, vLon = 0.04, vLat = 0, target = null, active = null, from = null, drag = null, moved = 0, idle = 0;

  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    W = canvas.width = r.width * dpr; Hh = canvas.height = r.height * dpr;
    R = Math.min(W, Hh) * 0.37; cx = W / 2; cy = Hh / 2 + Hh * 0.03;
  }
  size(); addEventListener('resize', size);

  function proj(v) {
    const cl = Math.cos(lon * RAD), sl = Math.sin(lon * RAD), cp = Math.cos(lat * RAD), sp = Math.sin(lat * RAD);
    const x = v[0] * cl + v[2] * sl, z1 = -v[0] * sl + v[2] * cl;
    const y = v[1] * cp - z1 * sp, z = v[1] * sp + z1 * cp;
    return [cx + x * R, cy - y * R, z, x, y];
  }

  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; moved = 0; target = null; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
  canvas.addEventListener('pointermove', e => {
    if (!drag) {
      const r = canvas.getBoundingClientRect(), mx = (e.clientX - r.left) * dpr, my = (e.clientY - r.top) * dpr;
      canvas.style.cursor = D.some(d => hit(d, mx, my)) ? 'pointer' : 'grab';
      return;
    }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; moved += Math.abs(dx) + Math.abs(dy);
    vLon = dx * 0.25; vLat = dy * 0.25; lon += vLon; lat = Math.max(-60, Math.min(60, lat + vLat));
  });
  const hit = (d, x, y) => d.box && x > d.box[0] && x < d.box[2] && y > d.box[1] && y < d.box[3];
  const up = e => {
    if (drag && moved < 6 && e.type === 'pointerup') {
      const r = canvas.getBoundingClientRect(), mx = (e.clientX - r.left) * dpr, my = (e.clientY - r.top) * dpr;
      const d = [...D].sort((a, b) => b.z - a.z).find(d => hit(d, mx, my));
      if (d) onPick ? onPick(d.id) : api.focus(d.id);
    }
    drag = null; idle = 0; canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  let vis = true;
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(canvas);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function route(a, b, lift, steps = 40) {
    const pts = [];
    for (let i = 0; i <= steps; i++) { const k = i / steps, p = slerp(a, b, k), h = 1 + Math.sin(Math.PI * k) * lift; pts.push(proj([p[0] * h, p[1] * h, p[2] * h])); }
    return pts;
  }
  const visible = p => p[2] > 0 || Math.hypot(p[3], p[4]) > 1;
  function stroke(pts) {
    ctx.beginPath(); let pen = false;
    for (const p of pts) { if (visible(p)) { pen ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); pen = true; } else pen = false; }
    ctx.stroke();
  }

  function frame(t) {
    requestAnimationFrame(frame);
    if (!vis) return;
    if (target) {
      const d = ((target[0] - lon + 540) % 360) - 180;
      lon += d * 0.06; lat += (target[1] - lat) * 0.06;
      if (Math.abs(d) < .05 && Math.abs(target[1] - lat) < .05) target = null;
    } else if (!drag) {
      vLon *= 0.94; vLat *= 0.9; lon += vLon; lat = Math.max(-60, Math.min(60, lat + vLat));
      if (++idle > 90 && !still) lon += 0.07;
    }
    const T = t / 1000;
    ctx.clearRect(0, 0, W, Hh);

    // halo, sphere body, specular light
    let g = ctx.createRadialGradient(cx, cy, R * .95, cx, cy, R * 1.3);
    g.addColorStop(0, 'rgba(127,209,255,.22)'); g.addColorStop(1, 'rgba(127,209,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.3, 0, 7); ctx.fill();
    g = ctx.createRadialGradient(cx - R * .4, cy - R * .45, R * .05, cx, cy, R);
    g.addColorStop(0, '#24407a'); g.addColorStop(.55, '#0f1d44'); g.addColorStop(1, '#060a1c');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();

    // grid
    ctx.strokeStyle = 'rgba(157,183,255,.09)'; ctx.lineWidth = dpr;
    for (const l of grid) {
      ctx.beginPath(); let pen = false;
      for (const v of l) { const p = proj(v); if (p[2] > 0) { pen ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); pen = true; } else pen = false; }
      ctx.stroke();
    }

    // land dots
    const ds = 1.25 * dpr * (R / 240);
    for (const v of land) {
      const [x, y, z] = proj(v);
      if (z < 0) continue;
      ctx.globalAlpha = 0.18 + z * 0.8; ctx.fillStyle = color;
      ctx.fillRect(x - ds * .5, y - ds * .5, ds * (0.7 + z * .5), ds * (0.7 + z * .5));
    }
    ctx.globalAlpha = 1;

    // rim light
    g = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    g.addColorStop(0, 'rgba(160,220,255,.55)'); g.addColorStop(.5, 'rgba(160,220,255,.05)'); g.addColorStop(1, 'rgba(255,181,71,.25)');
    ctx.strokeStyle = g; ctx.lineWidth = 1.5 * dpr; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();

    // routes: a dashed world-tour loop, plus the trip you just picked
    ctx.setLineDash([4 * dpr, 7 * dpr]); ctx.lineDashOffset = -T * 22 * dpr;
    ctx.strokeStyle = 'rgba(255,181,71,.35)'; ctx.lineWidth = 1.1 * dpr;
    for (let i = 0; i < D.length; i++) stroke(route(D[i].v, D[(i + 1) % D.length].v, .14));
    ctx.setLineDash([]);
    if (active && from && from !== active) {
      const a = D.find(d => d.id === from), b = D.find(d => d.id === active);
      const pts = route(a.v, b.v, .3, 56);
      ctx.strokeStyle = arc; ctx.lineWidth = 2.4 * dpr; stroke(pts);
      const k = Math.min(1, ((T * .35) % 1.4)), i = Math.round(k * 56), p = pts[i], q = pts[Math.min(56, i + 1)];
      if (visible(p) && i < 56) {
        const ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
        ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(ang); ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.moveTo(7 * dpr, 0); ctx.lineTo(-5 * dpr, -4.5 * dpr); ctx.lineTo(-2.5 * dpr, 0); ctx.lineTo(-5 * dpr, 4.5 * dpr); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }

    // landmarks pop out of the surface (spring scale), leaning with the globe's curve
    for (const d of D) {
      const b = proj(d.v), tip = proj([d.v[0] * 1.3, d.v[1] * 1.3, d.v[2] * 1.3]);
      d.z = b[2]; d.b = b; d.tip = tip;
    }
    // crowded spots (London/Paris, New York/Toronto): the picked landmark wins, then list order; the other tucks away
    const size0 = R * 0.19, shown = [];
    for (const d of [...D].sort((x, y) => (y.id === active) - (x.id === active))) {
      const on = active === d.id, free = d.b[2] > 0.18 && !shown.some(o => Math.hypot(o.b[0] - d.b[0], o.b[1] - d.b[1]) < size0 * .75);
      if (free) shown.push(d);
      const goal = free ? (on ? 1.35 : 1) : 0;
      d.sv += (goal - d.s) * 0.16; d.sv *= 0.72; d.s += d.sv;
    }
    for (const d of [...D].sort((a, b) => a.z - b.z)) {
      const s = Math.max(0, d.s);
      if (s < 0.02 || !d.lm) { d.box = null; continue; }
      const [bx, by, z] = d.b, ux = d.tip[0] - bx, uy = d.tip[1] - by;
      const len = Math.hypot(ux, uy), lean = Math.atan2(ux, -uy) * Math.min(1, len / (R * .3)) * .7;
      const h = size0 * s * (1 + Math.sin(T * 2 + d.ll[0]) * .015), on = active === d.id;
      // ground shadow and glow ring
      ctx.globalAlpha = Math.min(1, z * 2);
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(bx, by, h * .34, h * .1, lean, 0, 7); ctx.fill();
      if (on) {
        const pr = (T * 1.1) % 1;
        ctx.strokeStyle = `rgba(255,181,71,${1 - pr})`; ctx.lineWidth = 1.5 * dpr;
        ctx.beginPath(); ctx.ellipse(bx, by, h * (.3 + pr * .5), h * (.09 + pr * .15), lean, 0, 7); ctx.stroke();
      }
      ctx.save(); ctx.translate(bx, by); ctx.rotate(lean); ctx.scale(h, h);
      // extruded side (gives the 3D depth), then the lit front
      const side = shade(d.lm.body, .55), depth = .07 * (d.b[3] < 0 ? 1 : -1);
      ctx.save(); ctx.translate(depth, -.02); d.lm.draw(ctx, side, side); ctx.restore();
      d.lm.draw(ctx, d.lm.body, d.lm.acc);
      ctx.restore();
      ctx.globalAlpha = 1;
      d.box = [bx - h * .5, by - h * 1.15, bx + h * .5, by + h * .15];
      if (on) {
        ctx.font = `700 ${12 * dpr}px Manrope, system-ui, sans-serif`;
        const label = d.label || d.city, w = ctx.measureText(label).width + 22 * dpr, lx = bx - w / 2, ly = by - h * 1.25 - 30 * dpr;
        ctx.fillStyle = 'rgba(7,12,31,.88)'; ctx.beginPath(); ctx.roundRect(lx, ly, w, 26 * dpr, 13 * dpr); ctx.fill();
        ctx.strokeStyle = 'rgba(255,181,71,.6)'; ctx.lineWidth = dpr; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.fillText(label, lx + 11 * dpr, ly + 17.5 * dpr);
      }
    }
  }
  requestAnimationFrame(frame);
  canvas.style.cursor = 'grab';

  const api = {
    labels(fn) { D.forEach(d => { d.label = fn(d.id); }); },
    focus(id) {
      const d = D.find(x => x.id === id); if (!d) return;
      from = active || D[(D.indexOf(d) + D.length - 1) % D.length].id; active = id;
      const a = D.find(x => x.id === from), mid = slerp(a.v, d.v, .7);
      target = [-Math.atan2(mid[0], mid[2]) / RAD, Math.asin(mid[1]) / RAD * .8];
    },
  };
  return api;
}
