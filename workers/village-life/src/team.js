// A team match: one lobby, two teams, 2 to 6 phones. The host says how many play, and it starts when all of them are in. One batter and one bowler play each ball and every other phone watches it.
// The room keeps the score, says who is next, and gives a missing player's turn to a team mate.
import { chat, crew, wear, wrong } from './names.js';

export const TEAM = 1;                 // goes up when an older app could no longer play along
const SEATS = 6, GONE = 15e3, IDLE = 25e3, EMPTY = 18e4, OPEN = 15 * 6e4;
const FORMATS = { all: [1, 2, 3], inn: [3, 5, 10] };
const OUTS = /^[A-Z ,]{2,24}$/;
const dice = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;

const count = (n) => Number.isInteger(n) && n >= 2 && n <= SEATS;

const LATER = ['khettarama', 'pallekele', 'dambulla'];      // not in the apps made before 28 Dec 2026
export const fresh = ({ code, ground, rules, format, overs, world, size }) => {
  const f = FORMATS[format] ? format : 'all';
  return { team: TEAM, code, ground, rules, format: f, overs: FORMATS[f].includes(overs) ? overs : FORMATS[f][0], world: !!world, size: count(size) ? size : SEATS, names: ['', ''], phase: 'lobby', who: [], host: 0, last: 0, game: 0, epoch: 0, n: 0, seed: 0, first: 0, inn: [], card: {}, bat: 0, bowl: 0, hole: 0 };
};

export class Team {
  constructor(room) { this.room = room; this.seen = new Map(); }
  get r() { return this.room.r; }
  socks() { return this.room.ctx.getWebSockets().filter((w) => w.readyState === 1 && w.deserializeAttachment()?.p); }
  sock(p, not) { return this.socks().find((w) => w !== not && w.deserializeAttachment().p === p); }
  send(ws, m) { try { ws?.send(JSON.stringify(m)); } catch { /* it has just gone */ } }
  all(m, not) { const s = JSON.stringify(m); for (const w of this.socks()) if (w !== not) try { w.send(s); } catch { /* gone */ } }
  get seats() { return this.r.size ?? SEATS; }
  who(p) { return this.r.who.find((w) => w.p === p); }
  side(k) { return this.r.who.filter((w) => w.side === k); }
  // the whole picture, sent whenever anything changes. It is small, so nobody ever has to ask what they missed
  view() { const { who, last, hole, ...r } = this.r; return { t: 'team', ...r, hole: !!hole, who: who.map(({ id, ...w }) => w) }; }
  async news() { await this.list(); await this.room.save(); this.all(this.view()); }
  // the list of matches anyone may join: kept up to date while people are coming in, and taken off when the match starts or fills up
  async list() {
    const r = this.r; if (!r.open) return; const counter = this.room.env.COUNTER.get(this.room.env.COUNTER.idFromName('all')), here = r.who.filter((w) => w.on).length;
    if (r.phase !== 'lobby' || Date.now() > r.open || !here || r.who.length >= this.seats) { r.open = 0; return counter.open(r.code, null); }
    await counter.open(r.code, { name: this.who(r.host)?.name ?? '', ground: r.ground, format: r.format, overs: r.overs, players: r.who.length, size: this.seats, until: r.open });
  }

  async hi(ws, m) {
    const r = this.r, id = String(m.id ?? '').slice(0, 40); if (!id) return ws.close(4003, 'no id');
    if (m.team !== r.team) return ws.close(4005, 'needs the newest app');
    if (LATER.includes(r.ground) && !(m.grounds >= 2)) return ws.close(4005, 'does not have this ground yet');
    let w = r.who.find((q) => q.id === id);
    if (!w) {
      if (r.phase === 'lobby' && r.who.length >= this.seats) { const k = r.who.findIndex((q) => !q.on && q.p !== r.host && this.quiet(q.p, 6e4)); if (k >= 0) r.who.splice(k, 1); }      // someone who never came back
      if (r.phase === 'off') return ws.close(4007, 'cancelled');
      if (r.who.length >= this.seats) return ws.close(4001, 'full');
      w = { p: ++r.last, id, name: '', side: this.side(0).length <= this.side(1).length ? 0 : 1, on: false }; r.who.push(w);
    }
    const old = this.sock(w.p); if (old) { old.serializeAttachment(null); old.close(4002, 'opened somewhere else'); }
    ws.serializeAttachment({ p: w.p }); w.name = this.name(m.name, w); w.wear = wear(m.wear); w.on = true; delete w.idle; delete w.left; this.seen.set(w.p, Date.now());
    if (!this.who(r.host)) r.host = w.p;
    this.send(ws, { t: 'you', p: w.p });
    // a player who comes back in the middle of their own ball: both start that ball again
    if (r.phase === 'play' && (w.p === r.bat || w.p === r.bowl || !r.bat || !r.bowl)) this.turn();
    await this.news();
  }
  // two people with one name would be hard to tell apart
  name(n, me) { let t = String(n ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 12) || 'Friend'; if (wrong(t) === 'rude') t = 'Friend'; const has = (x) => this.r.who.some((w) => w !== me && w.name.toLowerCase() === x.toLowerCase()); if (!has(t)) return t; for (let i = 2; ; i++) { const x = `${t.slice(0, 10)} ${i}`; if (!has(x)) return x; } }
  quiet(p, ms) { const t = this.seen.get(p); return t === undefined || Date.now() - t > ms; }

  async message(ws, m) {
    const r = this.r, p = ws.deserializeAttachment()?.p, me = this.who(p);
    if (!p) return m.t === 'hi' ? this.hi(ws, m) : ws.close(4003, 'say hi first'); if (!me) return ws.close(4006, 'removed');
    this.seen.set(p, Date.now()); if (me.idle) { delete me.idle; if (!r.bat || !r.bowl) this.turn(); await this.news(); }
    const boss = p === r.host || !this.who(r.host)?.on;
    if (m.t === 'say' && Number.isInteger(m.n)) return this.all({ t: 'say', n: m.n, w: p }, ws);
    if (m.t === 'txt') { if (r.pub) return; const x = chat(m.x); return x && this.all({ t: 'txt', x, w: p }, ws); }
    // voice chat: to one phone, or to all. Never where strangers may come in
    if (m.t === 'vc') { if (r.pub) return; const q = { ...m, w: p }; return m.to ? this.send(this.sock(m.to), q) : this.all(q, ws); }
    if (m.t === 'name') { me.name = this.name(m.name, me); return this.news(); }
    if (m.t === 'here') return;
    if (m.t === 'p' || m.t === 'q') { const to = p === r.bat ? r.bowl : p === r.bowl ? r.bat : 0; return to && this.send(this.sock(to), { t: m.t, i: m.i }); }

    if (r.phase !== 'play') {
      if (m.t === 'side') { const w = this.who(m.p ?? p); if (!w || (w !== me && !boss) || (m.side !== 0 && m.side !== 1)) return; w.side = m.side; return this.news(); }
      // a team is named by its own players, or by the host
      if (m.t === 'call' && (m.side === 0 || m.side === 1) && (boss || me.side === m.side)) { const t = crew(m.name); if (t === null || t && t.toLowerCase() === r.names?.[1 - m.side]?.toLowerCase()) return this.send(ws, { t: 'no', why: 'name' }); (r.names ??= ['', ''])[m.side] = t; return this.news(); }
      if (m.t === 'mix' && boss) { const a = [...r.who]; for (let i = a.length - 1; i > 0; i--) { const j = dice(i + 1); [a[i], a[j]] = [a[j], a[i]]; } const k = dice(2); a.forEach((w, i) => { w.side = (i + k) & 1; }); return this.news(); }
      if (m.t === 'set' && boss) { if (FORMATS[m.format]) { r.format = m.format; r.overs = FORMATS[r.format].includes(m.overs) ? m.overs : FORMATS[r.format][0]; } if (m.rules === 'village' || m.rules === 'international') r.rules = m.rules; if (count(m.size) && m.size >= r.who.length) r.size = m.size; return this.news(); }
      if (m.t === 'cancel' && boss && r.phase === 'lobby') return this.cancel();
      // strangers may come in: from then on this match has the ready-made shouts only
      if (m.t === 'open' && p === r.host) { if (m.on) { r.pub = true; r.open = Date.now() + OPEN; } else if (r.open) r.open = 1; return this.news(); }
      if (m.t === 'start' && boss) return this.start(ws);
      if (m.t === 'lobby' && boss && r.phase === 'end') { r.phase = 'lobby'; r.who = r.who.filter((w) => !w.left); return this.news(); }
    }
    if (m.t === 'kick' && p === r.host && m.p !== p) return this.remove(m.p);
    if (r.phase !== 'play') return;
    if (m.t === 'late' && m.k === `${r.epoch}.${r.n}`) return this.late(m.p);
    if (!m.k || (p !== r.bat && p !== r.bowl)) return;
    if (m.k !== `${r.epoch}.${r.n}`) return;                          // about a ball that is over
    if (m.t === 'res') { if (p === r.bat) await this.score(ws, m); return; }
    this.all({ ...m, w: p }, ws);
  }

  // the host calls the match off: everyone is told, and the link stops working
  async cancel() {
    const r = this.r, all = this.socks(); r.phase = 'off'; await this.list(); r.who = []; r.host = 0; await this.room.save();
    for (const w of all) { w.serializeAttachment(null); w.close(4007, 'cancelled'); }
  }
  async start(ws) {
    const r = this.r; if (r.who.length < this.seats || r.who.some((w) => !w.on)) return this.send(ws, { t: 'no', why: 'wait' });
    if (![0, 1].every((k) => this.side(k).some((w) => w.on))) return this.send(ws, { t: 'no', why: 'sides' });
    r.phase = 'play'; r.first = r.game ? 1 - r.first : dice(2); r.game++; r.seed = dice(2 ** 32); r.n = 0; r.inn = [this.innings(r.first)]; r.card = {}; r.cast = {}; r.why = '';
    r.turns = Math.max(this.side(0).length, this.side(1).length); this.turn();
    await this.room.ctx.storage.setAlarm(Date.now() + this.room.keep); await this.news(); if (r.game === 1) await this.room.count(true, r.who.length, r.ground ?? 'village');
  }
  innings(side) { return { side, runs: 0, wk: 0, balls: 0, turn: 0, tb: 0, log: [] }; }

  // who plays the next ball. Everyone has a fixed place in the order; whoever is missing is covered by the next team mate
  turn() {
    const r = this.r, I = r.inn[r.inn.length - 1], here = (w) => w.on && !w.idle, from = (k, i) => { const a = this.side(k); for (let j = 0; j < a.length; j++) { const w = a[(i + j) % a.length]; if (here(w)) return w.p; } return 0; };
    const over = r.format === 'all' ? I.turn * r.overs + Math.floor(I.tb / 6) : Math.floor(I.balls / 6), at = r.format === 'all' ? I.turn : I.wk;
    r.epoch++; r.bat = from(I.side, at); r.bowl = from(1 - I.side, over);
    r.next = at + 1 < r.turns ? from(I.side, at + 1) : 0; if (r.next === r.bat) r.next = 0;
    r.hole = r.bat && r.bowl ? 0 : r.hole || Date.now();
  }
  async score(ws, m) {
    const r = this.r, q = m.r ?? {}, I = r.inn[r.inn.length - 1], wide = !!q.wide, out = !wide && OUTS.test(q.out ?? '') ? q.out : '', runs = wide ? 1 : Math.min(6, Math.max(0, q.runs | 0));
    const c = (p) => r.card[p] ??= { r: 0, b: 0, out: 0, w: 0, c: 0, bb: 0, s: 0, f: 0 }, b = c(r.bat), o = c(r.bowl);
    // every ball, for the score card: who batted, who bowled, runs, wide, how out. The names stay although a player may leave
    I.log?.push([r.bat, r.bowl, wide ? 0 : runs, wide ? 'w' : '', ...(out ? [out] : [])]); if (r.cast) for (const p of [r.bat, r.bowl]) r.cast[p] = this.who(p)?.name ?? r.cast[p];
    I.runs += runs; o.c += runs;
    if (!wide) { I.balls++; I.tb++; o.bb++; b.b++; b.r += runs; if (runs === 6) b.s++; if (runs === 4) b.f++; if (out) { I.wk++; b.out++; if (out !== 'RUN OUT') o.w++; } }
    this.all({ t: 'res', k: m.k, w: r.bat, r: { runs, out, wide, who: q.who | 0, at: Array.isArray(q.at) ? q.at.slice(0, 3).map(Number) : undefined } });
    if (r.format === 'all' && !wide && (out || I.tb >= r.overs * 6)) { I.turn++; I.tb = 0; }
    const chase = r.inn.length > 1 && I.runs > r.inn[0].runs;
    const over = r.format === 'all' ? I.turn >= r.turns : I.wk >= r.turns || I.balls >= r.overs * 6 || chase;
    r.n++;
    if (over && r.inn.length > 1) { r.phase = 'end'; r.bat = r.bowl = r.next = 0; } else { if (over) r.inn.push(this.innings(1 - I.side)); this.turn(); }
    await this.news();
  }
  // a phone has waited too long for this player
  async late(p) {
    const r = this.r;
    if (r.hole) { if (Date.now() - r.hole > EMPTY) { r.phase = 'end'; r.why = 'empty'; r.bat = r.bowl = r.next = 0; await this.news(); } return; }
    const w = this.who(p); if (!w || (p !== r.bat && p !== r.bowl) || !this.quiet(p, w.on ? IDLE : GONE)) return;
    w.idle = true; this.turn(); await this.news();
  }
  async remove(p) { const r = this.r, w = this.who(p); if (!w) return; const s = this.sock(p); r.who = r.who.filter((q) => q !== w); s?.serializeAttachment(null); s?.close(4006, 'removed'); if (r.phase === 'play' && (p === r.bat || p === r.bowl)) this.turn(); await this.news(); }

  async gone(ws, left) {
    const p = ws.deserializeAttachment()?.p, r = this.r; if (!p || !r || this.sock(p, ws)) return; const w = this.who(p); if (!w) return;
    w.on = false; this.seen.set(p, Date.now());
    if (left) {
      if (r.phase === 'play') w.left = true; else r.who = r.who.filter((q) => q !== w);
      if (r.host === p) r.host = (r.who.find((q) => q.on) ?? r.who[0])?.p ?? 0;
      if (r.phase === 'play' && (p === r.bat || p === r.bowl)) this.turn();
    }
    await this.news();
  }
  look() { const r = this.r, h = this.who(r.host); return { team: r.team, name: h?.name ?? '', ground: r.ground, rules: r.rules, format: r.format, overs: r.overs, world: r.world, players: r.who.length, size: this.seats, full: r.who.length >= this.seats, phase: r.phase }; }
}
