// A cricket match between two friends. The room passes messages from one phone to the other, remembers who is
// playing and the score after every ball, and sleeps whenever nobody is sending anything.
import { DurableObject } from 'cloudflare:workers';
import { chat, wear } from './names.js';
import { Team, fresh } from './team.js';
import { ice } from './ice.js';

const KEEP = 3 * 36e5;             // an unused room is wiped after three hours
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE = /^[A-HJKMNP-Z2-9]{5}$/;
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (n) => LETTERS[n % LETTERS.length]).join('');
const GROUNDS = ['city', 'flats', 'school', 'street'];      // these are only in the phone apps, so both players need one; everything else is the village
const STADIUMS = ['london', 'melbourne', 'capetown', 'dharamshala', 'galle', 'khettarama', 'pallekele', 'dambulla'];      // team matches only
const clean = (s) => String(s ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 12) || 'Friend';

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sent = new WeakMap();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => { this.r = (await ctx.storage.get('room')) ?? null; });
  }
  async save() { await this.ctx.storage.put('room', this.r); }
  // a room is either a match between two friends, or a team match (team.js)
  get team() { return this.r?.team ? this.crew ??= new Team(this) : null; }
  get keep() { return KEEP; }
  count(team, players, ground) { return this.env.COUNTER.get(this.env.COUNTER.idFromName('all')).match(team, players, ground); }
  async create(overs, rules, ground, team) {
    if (this.r) return false;
    const big = STADIUMS.includes(ground); rules = rules === 'international' || big && team ? 'international' : 'village';
    this.r = team ? fresh({ ...team, overs, rules, ground: big || GROUNDS.includes(ground) ? ground : 'village' }) : { overs: [1, 2, 3, 4, 5].includes(overs) ? overs : 2, rules, ground: GROUNDS.includes(ground) ? ground : 'village', who: [null, null], game: 0, first: 0, seed: 0, epoch: 0, again: [], s: null };
    await this.save(); await this.ctx.storage.setAlarm(Date.now() + KEEP);
    return true;
  }
  look() { return this.r && this.r.phase !== 'off' && (this.team?.look() ?? { name: this.r.who[0]?.name ?? '', overs: this.r.overs, rules: this.r.rules ?? 'village', ground: this.r.ground ?? 'village' }); }
  async alarm() {
    if (this.ctx.getWebSockets().length) return void await this.ctx.storage.setAlarm(Date.now() + KEEP);
    this.r = null; await this.ctx.storage.deleteAll();
  }
  fetch() {
    if (!this.r) return new Response('No such match', { status: 404 });
    if (this.ctx.getWebSockets().length > (this.r.team ? 12 : 5)) return new Response('Too many', { status: 429 });
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  seat(i, not) { return this.ctx.getWebSockets().find((w) => w !== not && w.deserializeAttachment()?.i === i && w.readyState === 1); }
  tell(i, m) { try { this.seat(i)?.send(JSON.stringify(m)); } catch { /* it has just gone; webSocketClose follows */ } }
  both(m) { this.tell(0, m); this.tell(1, m); }

  async webSocketMessage(ws, raw) {
    // two phones introducing themselves for voice chat need more words
    if (typeof raw !== 'string' || raw.length > (raw.startsWith('{"t":"vc"') ? 12000 : 2048) || !this.r) return ws.close(4003, 'bad message');
    const t = Date.now(), c = this.sent.get(ws) ?? { t, n: 0 };
    if (t - c.t > 1e4) { c.t = t; c.n = 0; }
    this.sent.set(ws, c); if (++c.n > 400) return ws.close(4003, 'too fast');
    let m; try { m = JSON.parse(raw); } catch { return ws.close(4003, 'bad message'); }
    if (!m || typeof m !== 'object') return ws.close(4003, 'bad message');
    if (m.t === 'vc' && m.a === 'ice' && ws.deserializeAttachment()) return ws.send(JSON.stringify({ t: 'vc', a: 'ice', x: this.r.pub ? null : await ice(this.env) }));
    if (this.team) return this.team.message(ws, m);
    const me = ws.deserializeAttachment()?.i;
    if (me === undefined) return m.t === 'hi' ? this.join(ws, m) : ws.close(4003, 'say hi first');
    if (m.t === 'again') {
      if (!this.r.again.includes(me)) this.r.again.push(me);
      if (this.r.again.length === 2) await this.begin(); else { await this.save(); this.tell(1 - me, { t: 'again' }); }
      return;
    }
    if (m.t === 'res' && m.s && m.game === this.r.game && m.epoch === this.r.epoch) { this.r.s = m.s; await this.save(); }
    if (m.t === 'txt') { const x = chat(m.x); if (x) this.tell(1 - me, { t: 'txt', x }); return; }
    try { this.seat(1 - me)?.send(raw); } catch { /* gone */ }
  }

  async join(ws, m) {
    const r = this.r, id = String(m.id ?? '').slice(0, 40); if (!id) return ws.close(4003, 'no id');
    if ((r.ground ?? 'village') !== 'village' && !m.grounds) return ws.close(4003, 'needs the app');
    let i = r.who.findIndex((w) => w?.id === id);
    if (i < 0) i = r.who.findIndex((w) => !w);
    if (i < 0) i = [0, 1].findIndex((k) => !this.seat(k));      // someone left for good: their place is free
    if (i < 0) return ws.close(4001, 'full');
    const old = this.seat(i); ws.serializeAttachment({ i }); if (old) { old.serializeAttachment(null); old.close(4002, 'opened somewhere else'); }
    r.who[i] = { id, name: clean(m.name), v: m.v === 2 ? 2 : 1, wear: wear(m.wear) };
    ws.send(JSON.stringify({ t: 'you', i, overs: r.overs, names: r.who.map((w) => w?.name ?? '') }));
    if (!this.seat(1 - i)) { await this.save(); return; }
    if (!r.game) return this.begin();
    r.epoch++; await this.save(); this.both(this.state());
  }
  state() { const r = this.r; return { t: 'go', game: r.game, epoch: r.epoch, first: r.first, seed: r.seed, overs: r.overs, rules: r.play?.rules ?? 'village', wkts: r.play?.wkts ?? 3, names: r.who.map((w) => w?.name ?? ''), wear: r.who.map((w) => w?.wear ?? null), s: r.s }; }
  async begin() {
    const r = this.r; r.first = r.game ? 1 - r.first : crypto.getRandomValues(new Uint8Array(1))[0] & 1;      // the toss, then turn about
    r.game++; r.epoch++; r.again = []; r.s = null;
    // a page opened before the rules choice existed only knows village rules and three wickets
    const both = r.who.every((w) => w?.v === 2); r.play = { rules: both ? r.rules ?? 'village' : 'village', wkts: both ? Math.max(3, r.overs + 1) : 3 };
    r.seed = crypto.getRandomValues(new Uint32Array(1))[0];
    await this.save(); await this.ctx.storage.setAlarm(Date.now() + KEEP); this.both(this.state()); if (r.game === 1) await this.count(false, 2, r.ground ?? 'village');
  }
  // a phone that leaves on purpose closes with code 1000; anything else is a lost connection that may come back
  async gone(ws, left) { if (this.team) return this.team.gone(ws, left); const i = ws.deserializeAttachment()?.i; if (i !== undefined && !this.seat(i, ws)) this.tell(1 - i, { t: left ? 'bye' : 'gone' }); }
  async webSocketClose(ws, code) { await this.gone(ws, code === 1000); try { ws.close(); } catch { /* already closed */ } }
  async webSocketError(ws) { await this.gone(ws); }
}
