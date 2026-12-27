// The square picture a winning team can share after a match: both teams, every player, the score, and the winner celebrating behind it.
import { worn, picture } from './extras.js';

const INK = '#1b1a2b', CREAM = '#fff4dc', YELLOW = '#ffc61e', SIDE = ['#23d3c8', '#ee4630'], S = 1080;
const TITLE = 'Bangers,Kiyana,Baloo,sans-serif', TEXT = 'Baloo,Kiyana,sans-serif';
const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

// q: the match as the room tells it. names: both teams. photo: a canvas with the winner, or nothing. place: where they played
export async function scorecard(q, { names, photo, ground, place, address }) {
  await Promise.all([`60px ${TITLE}`, `800 30px ${TEXT}`, `600 30px ${TEXT}`].map((f) => document.fonts.load(f, names.join('') + q.who.map((w) => w.name).join('') + 'Aa1'))).catch(() => { });
  const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = cv.height = S; x.lineJoin = 'round'; x.textBaseline = 'alphabetic';
  const box = (a, b, w, h, r, fill, line = 6) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fillStyle = fill; x.fill(); if (line) { x.lineWidth = line; x.strokeStyle = INK; x.stroke(); } };
  // text that gets smaller until it fits
  const text = (t, a, b, size, { face = TITLE, weight = 400, fill = INK, edge = 0, max = S, align = 'left' } = {}) => { for (; size > 14; size -= 1) { x.font = `${weight} ${size}px ${face}`; if (x.measureText(t).width <= max) break; } x.textAlign = align; if (edge) { x.lineWidth = edge; x.strokeStyle = INK; x.strokeText(t, a, b); } x.fillStyle = fill; x.fillText(t, a, b); return x.measureText(t).width; };

  const back = photo || await load(`art/ground-${ground}.webp`);
  x.fillStyle = '#2a7f86'; x.fillRect(0, 0, S, S);
  if (back) { const k = Math.max(S / back.width, 690 / back.height), w = back.width * k, h = back.height * k; x.drawImage(back, (S - w) / 2, 0, w, h); }
  const g = x.createLinearGradient(0, 330, 0, 690); g.addColorStop(0, '#101b2a00'); g.addColorStop(.75, '#101b2ae0'); g.addColorStop(1, '#101b2a'); x.fillStyle = g; x.fillRect(0, 330, S, S - 330);

  x.save(); x.translate(44, 104); x.rotate(-.06); text('Village', 0, 0, 86, { fill: YELLOW, edge: 18 }); text('Cricket', 14, 72, 72, { fill: '#fff', edge: 18 }); x.restore();
  x.font = `800 29px ${TEXT}`; const tag = place, tw = x.measureText(tag).width + 44; box(S - 40 - tw, 44, tw, 54, 27, CREAM, 5); text(tag, S - 40 - tw / 2, 81, 29, { face: TEXT, weight: 800, align: 'center' });

  const sum = (k) => q.inn.find((I) => I.side === k) ?? { runs: 0, wk: 0 }, d = sum(0).runs - sum(1).runs, win = d > 0 ? 0 : 1, n = Math.abs(d);
  x.save(); x.translate(S / 2, 540); x.rotate(-.025);
  text(d ? names[win] : "It's a tie!", 0, 0, 132, { fill: YELLOW, edge: 26, max: 960, align: 'center' });
  if (d) { const t = `won by ${n} ${n === 1 ? 'run' : 'runs'}`; x.font = `400 50px ${TITLE}`; const w = x.measureText(t).width + 60; box(-w / 2, 22, w, 70, 16, SIDE[win], 6); text(t, 0, 75, 50, { fill: win ? '#fff' : INK, align: 'center' }); }
  x.restore();

  const best = Math.max(1, ...q.who.map((w) => q.card[w.p]?.r ?? 0)), order = d ? [win, 1 - win] : [0, 1], top = 668, high = 318, wide = 488;
  const marks = await Promise.all(q.who.map((w) => { const b = worn(w.wear).badge; return b ? load(picture(b)) : null; }));
  order.forEach((k, i) => {
    const a = 40 + i * (S - 80 - wide), I = sum(k), list = q.who.filter((w) => w.side === k), row = Math.min(76, (high - 84) / Math.max(1, list.length)), size = Math.min(35, row * .56);
    box(a, top, wide, high, 26, CREAM, 7); x.save(); x.beginPath(); x.roundRect(a + 3, top + 3, wide - 6, high - 6, 23); x.clip(); x.fillStyle = SIDE[k]; x.fillRect(a, top, wide, 82); x.fillStyle = INK; x.fillRect(a, top + 82, wide, 6);
    const ink = k ? '#fff' : INK; const sw = text(`${I.runs}/${I.wk}`, a + wide - 22, top + 63, 62, { fill: ink, align: 'right' }); text(names[k], a + 24, top + 59, 48, { fill: ink, max: wide - sw - 66 });
    list.forEach((w, j) => {
      const y = top + 88 + j * row, mid = y + row / 2, c = q.card[w.p] ?? { r: 0, b: 0, w: 0 }, mark = marks[q.who.indexOf(w)], star = c.r === best; if (star) { x.fillStyle = '#ffe48a'; x.fillRect(a, y, wide, row); } if (j) { x.fillStyle = '#1b1a2b22'; x.fillRect(a, y - 1, wide, 2); }
      let left = a + 24; if (mark) { const h = row * .7, mw = mark.width * h / mark.height; x.drawImage(mark, left - 6, mid - h / 2, mw, h); left += mw + 4; }
      const balls = text(c.b ? `(${c.b})` : '', a + wide - 22, mid + size * .34, size * .72, { face: TEXT, weight: 600, align: 'right' }), runs = text(c.b ? String(c.r) : '-', a + wide - 28 - balls, mid + size * .4, size * 1.25, { align: 'right' });
      let end = a + wide - 44 - balls - runs; if (c.w) end -= text(`${c.w} ${c.w === 1 ? 'wicket' : 'wickets'}`, end, mid + size * .34, size * .62, { face: TEXT, weight: 600, fill: '#5b5866', align: 'right' }) + 12;
      text(w.name, left, mid + size * .36, size, { face: TEXT, weight: 800, max: end - left });
    });
    x.restore();
  });
  text(`Can your team beat us? Play free at ${address}`, S / 2, 1042, 32, { face: TEXT, weight: 800, fill: CREAM, max: 1000, align: 'center' });
  return cv;
}
