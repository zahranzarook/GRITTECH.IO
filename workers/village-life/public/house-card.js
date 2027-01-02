// The picture a player shows to friends: the house as it stands today, how far it is, and where to play.
import { site } from './net.js';
const INK = '#1b1a2b', CREAM = '#fff4dc', YELLOW = '#ffc61e', TITLE = 'Bangers,SinhalaV,sans-serif', TEXT = 'Baloo,SinhalaV,sans-serif', W = 1080, H = 1350;
const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const ios = () => window.Capacitor?.getPlatform?.() === 'ios';       // inside the Apple app no other store is shown
export async function makeCard(photo, { day, of, days, what, name }) {
  await Promise.all([`60px Bangers`, `800 40px SinhalaV`, `800 30px Baloo`].map(f => document.fonts.load(f, 'Aaගෙ1'))).catch(() => { }); const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = W; cv.height = H; x.lineJoin = 'round'; x.textBaseline = 'alphabetic'; x.fillStyle = '#1c4a3c'; x.fillRect(0, 0, W, H); x.drawImage(photo, 0, 0, W, 940);
  const text = (t, a, b, size, { face = TITLE, weight = 400, fill = INK, edge = 0, max = W - 90, align = 'center' } = {}) => { for (; size > 14; size--) { x.font = `${weight} ${size}px ${face}`; if (x.measureText(t).width <= max) break; } x.textAlign = align; if (edge) { x.lineWidth = edge; x.strokeStyle = INK; x.strokeText(t, a, b); } x.fillStyle = fill; x.fillText(t, a, b); return x.measureText(t).width; };
  const g = x.createLinearGradient(0, 640, 0, 940); g.addColorStop(0, '#1c4a3c00'); g.addColorStop(1, '#1c4a3c'); x.fillStyle = g; x.fillRect(0, 640, W, 301);
  const fin = day >= of; x.save(); x.translate(46, 112); x.rotate(-.06); text('Village', 0, 0, 84, { fill: YELLOW, edge: 18, align: 'left' }); text('Life', 20, 72, 78, { fill: '#fff', edge: 18, align: 'left' }); x.restore();
  const tag = fin ? 'Finished!' : `Step ${day} of ${of}`; x.font = `400 52px ${TITLE}`; const tw = x.measureText(tag).width + 56; x.save(); x.translate(W - 44 - tw / 2, 84); x.rotate(.05); x.beginPath(); x.roundRect(-tw / 2, -46, tw, 84, 22); x.fillStyle = '#ee4630'; x.fill(); x.lineWidth = 7; x.strokeStyle = INK; x.stroke(); text(tag, 0, 16, 52, { fill: '#fff' }); x.restore();
  x.save(); x.translate(W / 2, 950); x.rotate(-.02); text(fin ? name ? name[1] : 'My village house' : 'I am building a house!', 0, 0, 104, { fill: YELLOW, edge: 24 }); x.restore();
  text(fin ? `${name ? name[0] + '. ' : ''}Built with my own hands in ${days === 1 ? 'one day' : days + ' days'}` : `Just finished: ${what[0].toLowerCase() + what.slice(1)}`, W / 2, 1022, 40, { face: TEXT, weight: 800, fill: CREAM });
  for (let i = 0; i < of; i++) { const w = 70, a = W / 2 - (of * (w + 8) - 8) / 2 + i * (w + 8); x.beginPath(); x.roundRect(a, 1052, w, 30, 9); x.fillStyle = i < day ? '#5fe0cf' : '#0d2b22'; x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke(); }
  text('Build yours, free: villagelife.grittech.io', W / 2, 1146, 42, { face: TEXT, weight: 800, fill: '#fff' });
  const marks = ios() ? [] : (await Promise.all(['google-play', 'microsoft'].map(n => load(`art/store-${n}.svg`)))).filter(Boolean), hh = 78, ws = marks.map(m => m.width / m.height * hh); let a = W / 2 - (ws.reduce((p, q) => p + q, 0) + 26 * (marks.length - 1)) / 2; marks.forEach((m, i) => { x.drawImage(m, a, 1184, ws[i], hh); a += ws[i] + 26; });
  if (marks.length) text('Google Play and the Google Play logo are trademarks of Google LLC.', W / 2, 1312, 21, { face: TEXT, weight: 600, fill: '#b9cfc2' });
  const blob = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .9)); return { blob, file: new File([blob], 'my-village-house.jpg', { type: 'image/jpeg' }), alt: fin ? 'My finished house in Village Life' : `My house in Village Life after step ${day} of ${of}`, text: fin ? `My house in Village Life is finished! I built it in ${days === 1 ? 'one day' : days + ' days'}. Build yours: ${site}/?house` : `Step ${day} of ${of}: I am building a house in Village Life! Build yours: ${site}/?house` };
}
const plugs = () => window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins : null;
export const canSend = c => { const p = plugs(); return !!(p?.Filesystem && p.Share || navigator.canShare?.({ files: [c.file] })); };
// answers a sentence when it did not work
export async function sendCard(c) {
  try { const p = plugs(); if (!p?.Filesystem) return void await navigator.share({ files: [c.file], text: c.text }); const data = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(c.blob); }), { uri } = await p.Filesystem.writeFile({ path: 'my-village-house.jpg', data, directory: 'CACHE' }); await p.Share.share({ text: c.text, files: [uri] }); } catch (e) { if (e.name !== 'AbortError' && !/cancel/i.test(e.message)) return 'That did not work. Please try again.'; }
}
