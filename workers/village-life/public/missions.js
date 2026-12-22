// Small missions. A step is finished by reaching a place, by pressing the button there (act), by collecting (list), or when test() says so.
import * as T from './things.js';
import * as G from './map.js';
import { solid, Kit } from './kit.js';
import { play } from './audio.js';
export function makeMissions(c) {
  const { S, P, me, have, say, toast, folk, npc, who, trees, tuk, kite, cow, hens, traffic, seatBack } = c, at = (h, u, v) => G.spot(h, u, v), H = i => at(G.HOUSES[i], 0, 7.6), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const kadeAt = at({ ...G.KADE, ry: -Math.PI / 2 }, 0, 2.3), schoolAt = at({ x: -72, z: 34, ry: Math.PI }, 0, 6), temple = { x: -61.4, z: -30 };
  const teacher = npc(folk('aunty', { skin: '#a56d44', shirt: '#fffaf0', trim: '#2c4f9a', shorts: '#35628f', hair: '#2b2228', scale: .94 }), schoolAt.x, schoolAt.z, Math.PI, { lines: [['ආයුබෝවන් ළමයෝ', 'Good day, child'], ['පාඩම් කළාද?', 'Have you done your homework?']], sash: '#2f8f7c' });
  const sirisena = npc(folk('uncle', { skin: '#7d4b2c', shirt: '#8fc7e0', trim: '#fff4e2', shorts: '#a8452e', hair: '#c9c6c4' }), -47.5, 11, 1.2, { lines: [['හරක් බලාගන්න ඕන', 'Cows need watching']] });
  const nimmi = npc(folk('aunty', { skin: '#a56d44', shirt: '#ffcf3a', trim: '#c2347a', shorts: '#c2347a', hair: '#2b2228', scale: .95 }), -10.6, 41, 1.4, { lines: [['නගරයට යන්න ඕන', 'I must get to town']], sash: '#c2347a' });
  const upasika = npc(folk('aunty', { skin: '#8f5a36', shirt: '#fffdf6', trim: '#fffdf6', shorts: '#fffdf6', hair: '#d9d6d2', scale: .85 }), -57.6, -27, 1.5, { lines: [['තෙරුවන් සරණයි', 'Blessings to you']], sash: '#fffdf6' });
  const stall = npc(folk('aunty', { skin: '#7d4b2c', shirt: '#2f9f5a', trim: '#ffcf3a', shorts: '#e8432e', hair: '#4a4048' }), 20.2, 219.4, Math.PI, { lines: [['ලාබයි! ලාබයි!', 'Cheap! Cheap!'], ['එන්න මහත්තයෝ', 'Come, come, sir']], sash: '#ffcf3a', face0: 1 });
  const postman = npc(folk('seller', { skin: '#8f5a36', shirt: '#c9a45a', trim: '#8a5a2a', shorts: '#8a6a3a', hair: '#2b2530' }), 2.6, 205.4, 0, { lines: [['ලියුම් ගොඩයි අද', 'So many letters today']] });
  const manager = npc(folk('uncle', { skin: '#a56d44', shirt: '#fffaf0', trim: '#dfe8ee', shorts: '#4a5a3a', hair: '#2b2530' }), G.FACTORY.x + 3, G.FACTORY.z + 8, 0, { lines: [['හොඳම තේ මෙතන!', 'The best tea is here!']] });
  const { amma, letter, mudalali, sweeper, kiter } = who;
  // things that lie about for a mission
  const kitP = [], lot = []; { const lk = T.lotus(); for (const [a, q] of [[.15, .80], [-.25, .86], [.5, .84], [-.6, .82], [.85, .88]]) lot.push(solid(S, lk, { x: G.LAKE.x + Math.cos(a) * G.LAKE.rx * q, y: G.WATER + .03, z: G.LAKE.z + Math.sin(a) * G.LAKE.rz * q })); const pk = T.paper(); for (let i = 0; i < 4; i++) { const g = solid(S, pk); g.visible = false; kitP.push(g); } }
  lot.forEach(g => g.visible = false); let toss = null;
  const drop = (i, p) => { const g = kitP[i]; g.visible = true; toss = { g, t: 0, a: { x: P.x, y: P.y + 1.2, z: P.z }, b: p }; play('whoosh', .7); };
  const papers = [H(1), H(2), H(4), H(3)], cowHome = { x: cow.x0, z: cow.z0 };
  const L = [
    { id: 'bread', by: amma, title: 'Amma: buy bread from the shop', say: ['පාන් ගෙඩියක් ගේන්න පුතේ', 'Bring a loaf of bread from the shop, son.'], pay: 40, end: ['හොඳ ළමයා!', 'Good child! Keep the change.'],
      steps: [{ t: 'Buy bread at the village shop', at: () => kadeAt, r: 2.7, act: 'Bread', go() { if (have.rs < 30) { toast('Not enough money', 'Sell some mangoes here'); return false; } have.rs -= 30; play('coin'); say(mudalali, 'මෙන්න පාන්!', "Here's your bread!"); } }, { t: 'Take the bread to Amma', at: () => amma.pos, r: 2.6, act: 'Give' }] },
    { id: 'letter', by: letter, title: 'Podi Achchi: a letter for the teacher', say: ['මේ ලියුම ටීචර්ට දෙන්න', 'Give this letter to the teacher, before the bell rings!'], pay: 60, end: ['බොහොම ස්තුතියි!', 'Thank you so much!'], endBy: teacher, steps: [{ t: 'Take the letter to the school', at: () => teacher.pos, r: 2.8, act: 'Give', time: 40 }] },
    { id: 'papers', by: mudalali, title: 'Mudalali: the paper round', say: ['පත්තර හතරක් බෙදන්න', 'Throw a newspaper to four houses. Take your bicycle!'], pay: 80, end: ['නියමයි මල්ලි!', 'Well done, little brother!'], steps: [{ t: 'Newspapers', list: papers, r: 6, time: 80, got: (i, p) => drop(i, p) }] },
    { id: 'hens', by: sweeper, title: 'Seelawathi: catch the hens', foot: true, say: ['කුකුළෝ පැනලා ගියා!', 'My hens got out! Catch three of them.'], pay: 50, end: ['අනේ හොඳ පුතා!', 'What a good boy!'], start(m) { m.h = hens.map(h => [Math.hypot(h.x - sweeper.pos.x, h.z - sweeper.pos.z), h]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(a => a[1]); m.h.forEach((h, i) => { h.x = h.hx = sweeper.pos.x + [7, 4, 9][i]; h.z = h.hz = sweeper.pos.z + [3, -5, -2][i]; h.want = true; }); }, stop(m) { m.h.forEach(h => { h.want = false; h.g.visible = true; h.off = false; }); },
      steps: [{ t: 'Run and catch the hens', list: m => m.h, r: 1.05, got(i, h) { h.off = true; h.g.visible = false; play('pluck'); T.puff(h.x, .4, h.z, 9, '#fff4dc', { sp: 1.4, up: 2, s: .04, g: 3 }); } }, { t: 'Take the hens back', at: () => sweeper.pos, r: 2.8, act: 'Give' }] },
    { id: 'kite', by: kiter, title: 'Ruwan: his kite is stuck in a tree', say: ['මගේ සරුංගලේ ගහේ!', 'My kite is stuck in the mango tree by the temple!'], pay: 60, end: ['අයියා තමයි හොඳම!', 'You are the best!'], start(m) { m.stuck = true; }, stop(m) { m.stuck = false; },
      steps: [{ t: 'Climb the mango tree near the temple', at: () => trees[2], test: () => P.mode === 'perch' && P.tree === trees[2] }, { t: 'Take the kite down', at: () => trees[2], r: 4, act: 'Kite', perch: true, go(m) { m.stuck = false; play('rustle'); } }, { t: 'Give the kite back to Ruwan', at: () => kiter.pos, r: 2.8, act: 'Give' }] },
    { id: 'cow', by: sirisena, title: 'Sirisena: the cow that walked away', say: ['මගේ හරකා නැති වෙලා!', 'My cow has walked off along the lake road!'], pay: 90, end: ['බොහොම පින්!', 'Bless you, child!'], start(m) { cow.x = -106; cow.z = 50; cow.lead = false; }, stop() { cow.lead = false; cow.x = cowHome.x; cow.z = cowHome.z; },
      steps: [{ t: 'Find the cow near the lake road', at: () => cow, r: 3, act: 'Call', go() { cow.lead = true; play('bell'); say(me, 'එන්න එන්න!', 'Come on, girl!'); } }, { t: 'Lead the cow home, slowly', at: () => sirisena.pos, test: () => cow.lead && dist(cow, sirisena.pos) < 6 }] },
    { id: 'hire', by: nimmi, title: 'Nimmi Akka: a tuk-tuk to town, quickly', foot: true, to: () => ({ x: -10, z: 213 }), say: ['මල්ලි, නගරයට යමු ඉක්මනට!', 'Little brother, to the clock tower! I am late for work!'], pay: 120, end: ['හරියටම වෙලාවට!', 'Just in time! Here is your fare.'], stop(m) { nimmi.ride = false; nimmi.away = 25; },
      steps: [{ t: 'Get into the red tuk-tuk', at: () => tuk.pos, test(m) { if (P.mode === 'tuk') { nimmi.ride = true; return true; } } }, { t: 'Drive to the clock tower in town', at: () => ({ x: -10, z: 213 }), time: 50, test: () => P.mode === 'tuk' && Math.hypot(P.x + 10, P.z - 212) < 12 && P.sp < 4 }] },
    { id: 'lotus', by: upasika, title: 'Upasika Amma: lotus for the temple', say: ['නෙළුම් මල් පහක් ගේන්න', 'Bring five lotus flowers from the lake for the temple.'], pay: 90, end: ['පින් සිද්ධ වෙනවා', 'Much merit to you, child.'], start() { lot.forEach(g => g.visible = true); }, stop() { lot.forEach(g => g.visible = false); },
      steps: [{ t: 'Swim and pick lotus flowers', list: lot.map(g => g.position), r: 1.7, got(i) { lot[i].visible = false; play('pluck'); } }, { t: 'Offer the flowers at the dagoba', at: () => temple, r: 3.4, act: 'Offer', go() { play('bell'); T.puff(P.x, 1.2, P.z, 12, ['#ffc4dc', '#fffaf0', '#f28ab0'], { sp: 1, up: 1.2, s: .05, g: 1, l: 1.6 }); } }] },
    { id: 'pola', by: amma, need: 'bread', title: 'Amma: kavum from the town market', to: () => stall.pos, say: ['බස් එකේ පොළට ගිහින් කැවුම් ගේන්න', 'Take the bus to the town market and bring some kavum.'], pay: 100, end: ['හරිම රසයි!', 'So tasty! Come, eat one.'], start() { have.rs = Math.max(have.rs, 60); c.callBus(); },
      steps: [{ t: 'Wait at the bus halt and get on the bus', at: () => ({ x: -18, z: 59.6 }), test: () => P.mode === 'bus' || dist(P, stall.pos) < 30 }, { t: 'Buy kavum at the market in town', at: () => stall.pos, r: 3.4, act: 'Buy', go() { have.rs = Math.max(0, have.rs - 30); play('coin'); say(stall, 'මෙන්න උණු කැවුම්!', 'Here, hot kavum!'); c.callBus(); } }, { t: 'Bring the kavum home to Amma', at: () => amma.pos, r: 2.6, act: 'Give' }] },
    { id: 'parcel', by: postman, title: 'The postman: a parcel for the tea factory', say: ['තේ කම්හලට පාර්සලයක්', 'This parcel goes to the tea factory, on the other side of the hills.'], pay: 150, end: ['ආ! අපේ තේ පෙට්ටි!', 'Ah, our tea labels! Have a cup of tea.'], endBy: manager, steps: [{ t: 'Take the parcel to the tea factory', at: () => manager.pos, r: 3, act: 'Give' }] },
  ];
  let cur = null; const X = {
    list: L, folk: [teacher, sirisena, nimmi, upasika, stall, postman, manager], nimmi,
    get on() { return cur; }, stuck: () => cur?.stuck,
    free: (m, done) => !done.has(m.id) && (!m.need || done.has(m.need)),
    start(m) { if (cur) X.cancel(true); cur = { m, i: 0, t: 0, got: new Set() }; m.start?.(cur); play('ping'); c.hud(); c.intro(m); },
    // the first place a mission sends you, for the map and the opening scene
    preview(m) { const s = m.steps[0], l = s.list; return m.to ? m.to() : l ? typeof l === 'function' ? m.by.pos : l[0] : s.at({ m }); }, timed: () => !!cur?.m.steps[cur.i].time,
    cancel(quiet) { if (!cur) return; cur.m.stop?.(cur); cur = null; c.score(); if (!quiet) toast('Mission stopped'); c.hud(); },
    points() { const s = cur.m.steps[cur.i], l = s.list && (typeof s.list === 'function' ? s.list(cur) : s.list); return l; },
    // where to go now
    aim() { const s = cur.m.steps[cur.i], l = X.points(); if (!l) return s.at(cur); let b = null, d = 1e9; l.forEach((p, i) => { if (!cur.got.has(i)) { const q = dist(p, P); if (q < d) { d = q; b = p; } } }); return b || P; },
    text() { const s = cur.m.steps[cur.i], l = X.points(); return s.t + (l ? ` (${cur.got.size} of ${l.length})` : ''); },
    next() { const s = cur.m.steps[cur.i]; if (s.go && s.go(cur) === false) return; if (s.act) c.act(s.act); cur.i++; cur.t = 0; cur.got.clear(); c.score(); if (cur.i < cur.m.steps.length) { play('ping'); c.hud(); return; } const m = cur.m; m.stop?.(cur); cur = null; c.finish(m.id, m.title.split(': ')[1], m.pay, m); },
    button(add) { if (!cur) return; const s = cur.m.steps[cur.i]; if (s.act && dist(s.at(cur), P) < s.r * (P.mode === 'bike' ? 1.7 : 1) && (P.mode === 'walk' || P.mode === 'bike' || s.perch && P.mode === 'perch')) add(s.act, () => { if (P.mode === 'bike') c.off(); X.next(); }, true); },
    step(dt) {
      if (toss) { toss.t += dt * 1.7; const k = Math.min(1, toss.t), a = toss.a, b = toss.b; toss.g.position.set(a.x + (b.x - a.x) * k, a.y * (1 - k) + Math.sin(k * 3.14) * 1.6, a.z + (b.z - a.z) * k); toss.g.rotation.y = k * 9; if (k === 1) { play('step', 4); toss = null; } }
      if (!cur || c.still()) return; const s = cur.m.steps[cur.i], l = X.points(); cur.t += dt;
      if (s.time) { const r = Math.ceil(s.time - cur.t); c.score(`${r | 0} s`, l ? `${cur.got.size} of ${l.length}` : 'Hurry!'); if (r <= 5 && r !== cur.beep) { cur.beep = r; play('count'); } if (r <= 0) { const m = cur.m; X.cancel(true); toast('Too late!', 'Ask ' + m.title.split(':')[0] + ' to try again'); play('lose'); return; } }
      if (l) { l.forEach((p, i) => { if (!cur || cur.got.has(i) || dist(p, P) > s.r) return; cur.got.add(i); s.got?.(i, p); play('coin'); c.hud(); }); if (cur.got.size === l.length) X.next(); return; }
      if (s.test) { if (s.test(cur)) X.next(); } else if (!s.act && dist(s.at(cur), P) < s.r) X.next();
    },
  }; return X;
}
