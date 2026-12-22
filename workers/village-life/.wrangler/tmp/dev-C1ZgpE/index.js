var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/index.js
import { DurableObject as DurableObject3 } from "cloudflare:workers";

// src/room.js
import { DurableObject } from "cloudflare:workers";

// src/names.js
var clean = /* @__PURE__ */ __name((s) => String(s ?? "").normalize("NFKC").replace(/[^\p{L}\p{M}\p{N} \u200d]/gu, "").replace(/\s+/g, " ").trim(), "clean");
var ALIKE = { \u0430: "a", \u0432: "b", \u0435: "e", \u043A: "k", \u043C: "m", \u043D: "h", \u043E: "o", \u0440: "p", \u0441: "c", \u0442: "t", \u0443: "y", \u0445: "x", \u0456: "l", \u0457: "l", \u0458: "j", \u0455: "s", "\u0501": "d", "\u04CF": "l", \u03B1: "a", \u03B2: "b", \u03B5: "e", \u03B7: "n", \u03B9: "l", \u03BA: "k", \u03BC: "m", \u03BD: "v", \u03BF: "o", \u03C1: "p", \u03C4: "t", \u03C5: "u", \u03C7: "x", \u0131: "l", \u0142: "l", \u00F8: "o", \u0111: "d", \u00DF: "ss", \u00E6: "ae", \u0153: "oe", 0: "o", 1: "l", i: "l" };
var plain = /* @__PURE__ */ __name((s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u200b-\u200d\s]/g, "").normalize("NFC"), "plain");
var keyOf = /* @__PURE__ */ __name((s) => Array.from(plain(s), (c) => ALIKE[c] ?? c).join(""), "keyOf");
var WHOLE = "ass arse cum tit tits anal anus sex sexy porn poop piss crap damn hell rape hoe dick cock balls nude nudes kill nazi isis paka puka wesi vesi vesa kariya kimbi balla baduwa hukan otha gandu punda shit ommala randi lund kutta kutti saala kuss admin grit moderator system player anonymous null undefined".split(" ");
var PART = "fuck fuk bullshit bitch cunt nigger nigga faggot whore slut penis vagina pussy bastard wank dildo porno pedo rapist asshole arsehole motherf hitler jihad terrorist bollock hutta huththa huttha huththo hutti ponnaya ponnaia pakaya hukanna hukapan kariyo wesige vesige wesawa vesawi balligeputha hukahan pundai thevdiya thevidiya koothi sootha oombu chutiya chutia madarchod madharchod behenchod bhenchod bhosdi bhosad gaandu haramkhor sharmout sharmut kosomak kusomak manyak villagelife grittech \u0DC4\u0DD4\u0DAD\u0DCA\u0DAD \u0DC4\u0DD4\u0DAD\u0DCA\u0DAD\u0DD2 \u0DB4\u0DDC\u0DB1\u0DCA\u0DB1\u0DBA \u0DB4\u0D9A\u0DBA \u0DC0\u0DDA\u0DC3 \u0DC0\u0DDA\u0DC3\u0DD2 \u0DC4\u0DD4\u0D9A\u0DB1 \u0DC4\u0DD4\u0D9A\u0DB4\u0DB1\u0DCA \u0D9A\u0DD0\u0DBB\u0DD2 \u0BAA\u0BC1\u0BA3\u0BCD\u0B9F\u0BC8 \u0BA4\u0BC7\u0BB5\u0BBF\u0B9F\u0BBF\u0BAF\u0BBE \u0BB5\u0BC7\u0B9A\u0BBF \u0B93\u0BA4\u0BCD\u0BA4\u0BBE \u0B95\u0BC2\u0BA4\u0BBF \u0B9A\u0BC1\u0BA9\u0BCD\u0BA9\u0BBF \u091A\u0942\u0924\u093F\u092F\u093E \u092E\u093E\u0926\u0930\u091A\u094B\u0926 \u092D\u094B\u0938\u0921\u093C\u0940 \u0634\u0631\u0645\u0648\u0637\u0629 \u0643\u0633\u0645\u0643".split(" ");
var LEET = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", 8: "b", 9: "g" };
var once = /* @__PURE__ */ __name((s) => s.replace(/(.)\1+/gu, "$1"), "once");
var fold = /* @__PURE__ */ __name((s) => Array.from(plain(s), (c) => ALIKE[c] && !/[a-z0-9]/.test(c) ? ALIKE[c] : c).join(""), "fold");
var twice = /* @__PURE__ */ __name((s) => s.replace(/(.)\1+/gu, "$1$1"), "twice");
var parts = PART.map(fold);
var whole = new Set(WHOLE);
var chat = /* @__PURE__ */ __name((s) => Array.from(String(s ?? "").replace(/[\p{C}<>]/gu, (c) => c === "\u200D" ? c : " ").replace(/\s+/g, " ").trim()).slice(0, 80).join("").replace(/[\p{L}\p{M}\p{N}\u200d@$*]+/gu, (w) => {
  const f = fold(w), forms = [f, Array.from(f, (c) => LEET[c] ?? c).join("")].flatMap((x) => [once(x), twice(x)]), mild = /^(admin|system|player|grit|moderator|anonymous|null|undefined|kill|hell|damn|crap|balls|balla)$/i.test(w);
  return !mild && forms.some((x) => whole.has(x) || parts.some((p) => x.includes(p) && !/^(grittech|villagelife)$/.test(p))) ? "***" : w;
}), "chat");
function wrong(name) {
  const n = Array.from(name).length;
  if (n < 2 || n > 12 || !/\p{L}/u.test(name) || keyOf(name).length < 2) return "bad";
  if ((name.match(/\p{N}/gu) ?? []).length > 4) return "number";
  const f = fold(name), forms = [f, Array.from(f, (c) => LEET[c] ?? c).join(""), f.replace(/\d/g, "")].flatMap((s) => [once(s), twice(s)]);
  if (forms.some((s) => whole.has(s) || /^shit(?!h)/.test(s) || parts.some((p) => s.includes(p)))) return "rude";
  return "";
}
__name(wrong, "wrong");

// src/room.js
var KEEP = 3 * 36e5;
var LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
var CODE = /^[A-HJKMNP-Z2-9]{5}$/;
var newCode = /* @__PURE__ */ __name(() => Array.from(crypto.getRandomValues(new Uint8Array(5)), (n) => LETTERS[n % LETTERS.length]).join(""), "newCode");
var clean2 = /* @__PURE__ */ __name((s) => String(s ?? "").replace(/[\p{C}<>]/gu, "").trim().slice(0, 12) || "Friend", "clean");
var Room = class extends DurableObject {
  static {
    __name(this, "Room");
  }
  constructor(ctx, env) {
    super(ctx, env);
    this.sent = /* @__PURE__ */ new WeakMap();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    ctx.blockConcurrencyWhile(async () => {
      this.r = await ctx.storage.get("room") ?? null;
    });
  }
  async save() {
    await this.ctx.storage.put("room", this.r);
  }
  async create(overs, rules) {
    if (this.r) return false;
    this.r = { overs: [1, 2, 3, 4, 5].includes(overs) ? overs : 2, rules: rules === "international" ? rules : "village", who: [null, null], game: 0, first: 0, seed: 0, epoch: 0, again: [], s: null };
    await this.save();
    await this.ctx.storage.setAlarm(Date.now() + KEEP);
    return true;
  }
  look() {
    return this.r && { name: this.r.who[0]?.name ?? "", overs: this.r.overs, rules: this.r.rules ?? "village" };
  }
  async alarm() {
    if (this.ctx.getWebSockets().length) return void await this.ctx.storage.setAlarm(Date.now() + KEEP);
    this.r = null;
    await this.ctx.storage.deleteAll();
  }
  fetch() {
    if (!this.r) return new Response("No such match", { status: 404 });
    if (this.ctx.getWebSockets().length > 5) return new Response("Too many", { status: 429 });
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }
  seat(i, not) {
    return this.ctx.getWebSockets().find((w) => w !== not && w.deserializeAttachment()?.i === i && w.readyState === 1);
  }
  tell(i, m) {
    try {
      this.seat(i)?.send(JSON.stringify(m));
    } catch {
    }
  }
  both(m) {
    this.tell(0, m);
    this.tell(1, m);
  }
  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string" || raw.length > 2048 || !this.r) return ws.close(4003, "bad message");
    const t = Date.now(), c = this.sent.get(ws) ?? { t, n: 0 };
    if (t - c.t > 1e4) {
      c.t = t;
      c.n = 0;
    }
    this.sent.set(ws, c);
    if (++c.n > 400) return ws.close(4003, "too fast");
    let m;
    try {
      m = JSON.parse(raw);
    } catch {
      return ws.close(4003, "bad message");
    }
    if (!m || typeof m !== "object") return ws.close(4003, "bad message");
    const me = ws.deserializeAttachment()?.i;
    if (me === void 0) return m.t === "hi" ? this.join(ws, m) : ws.close(4003, "say hi first");
    if (m.t === "again") {
      if (!this.r.again.includes(me)) this.r.again.push(me);
      if (this.r.again.length === 2) await this.begin();
      else {
        await this.save();
        this.tell(1 - me, { t: "again" });
      }
      return;
    }
    if (m.t === "res" && m.s && m.game === this.r.game && m.epoch === this.r.epoch) {
      this.r.s = m.s;
      await this.save();
    }
    if (m.t === "txt") {
      const x = chat(m.x);
      if (x) this.tell(1 - me, { t: "txt", x });
      return;
    }
    try {
      this.seat(1 - me)?.send(raw);
    } catch {
    }
  }
  async join(ws, m) {
    const r = this.r, id = String(m.id ?? "").slice(0, 40);
    if (!id) return ws.close(4003, "no id");
    let i = r.who.findIndex((w) => w?.id === id);
    if (i < 0) i = r.who.findIndex((w) => !w);
    if (i < 0) i = [0, 1].findIndex((k) => !this.seat(k));
    if (i < 0) return ws.close(4001, "full");
    const old = this.seat(i);
    ws.serializeAttachment({ i });
    if (old) {
      old.serializeAttachment(null);
      old.close(4002, "opened somewhere else");
    }
    r.who[i] = { id, name: clean2(m.name), v: m.v === 2 ? 2 : 1 };
    ws.send(JSON.stringify({ t: "you", i, overs: r.overs, names: r.who.map((w) => w?.name ?? "") }));
    if (!this.seat(1 - i)) {
      await this.save();
      return;
    }
    if (!r.game) return this.begin();
    r.epoch++;
    await this.save();
    this.both(this.state());
  }
  state() {
    const r = this.r;
    return { t: "go", game: r.game, epoch: r.epoch, first: r.first, seed: r.seed, overs: r.overs, rules: r.play?.rules ?? "village", wkts: r.play?.wkts ?? 3, names: r.who.map((w) => w?.name ?? ""), s: r.s };
  }
  async begin() {
    const r = this.r;
    r.first = r.game ? 1 - r.first : crypto.getRandomValues(new Uint8Array(1))[0] & 1;
    r.game++;
    r.epoch++;
    r.again = [];
    r.s = null;
    const both = r.who.every((w) => w?.v === 2);
    r.play = { rules: both ? r.rules ?? "village" : "village", wkts: both ? Math.max(3, r.overs + 1) : 3 };
    r.seed = crypto.getRandomValues(new Uint32Array(1))[0];
    await this.save();
    await this.ctx.storage.setAlarm(Date.now() + KEEP);
    this.both(this.state());
  }
  // a phone that leaves on purpose closes with code 1000; anything else is a lost connection that may come back
  async gone(ws, left) {
    const i = ws.deserializeAttachment()?.i;
    if (i !== void 0 && !this.seat(i, ws)) this.tell(1 - i, { t: left ? "bye" : "gone" });
  }
  async webSocketClose(ws, code) {
    await this.gone(ws, code === 1e3);
    try {
      ws.close();
    } catch {
    }
  }
  async webSocketError(ws) {
    await this.gone(ws);
  }
};

// src/board.js
import { DurableObject as DurableObject2 } from "cloudflare:workers";
var LETTERS2 = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
var TOP = 50;
var DEEP = 3e3;
var HOUR = 36e5;
var DAY = 864e5;
var LONGEST = 30;
var LIMITS = { send: 12e3, join: 3e3, login: 1500, top: 8e3, face: 1500, report: 500 };
var REPORTS = 2;
var NUMS = ["runs", "balls", "sixes", "fours", "matches", "best"];
var dubai = /* @__PURE__ */ __name((t) => new Date(t + 4 * HOUR), "dubai");
var dayOf = /* @__PURE__ */ __name((t) => dubai(t).toISOString().slice(0, 10), "dayOf");
var weekOf = /* @__PURE__ */ __name((t) => dayOf(t - (dubai(t).getUTCDay() + 6) % 7 * DAY), "weekOf");
var hash = /* @__PURE__ */ __name(async (salt, code) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${code}`))), (n) => n.toString(16).padStart(2, "0")).join(""), "hash");
var random = /* @__PURE__ */ __name((n) => Array.from(crypto.getRandomValues(new Uint8Array(n * 2)).filter((x) => x < 248).slice(0, n), (x) => LETTERS2[x % LETTERS2.length]).join(""), "random");
var secret = /* @__PURE__ */ __name(() => {
  let s = "";
  while (s.length < 6) s = (s + random(6)).slice(0, 6);
  return s;
}, "secret");
var say = /* @__PURE__ */ __name((status, body) => ({ status, body }), "say");
function real(d) {
  if (!d || typeof d !== "object") return null;
  const o = {};
  for (const k of NUMS) {
    const v = d[k];
    if (!Number.isInteger(v) || v < 0 || v > 1e6) return null;
    o[k] = v;
  }
  if (o.sixes * 6 + o.fours * 4 > o.runs || o.sixes + o.fours > o.balls) return null;
  if (o.runs > 6 * o.balls + 6 * (o.matches + 1) || o.balls > LONGEST * (o.matches + 1) || o.matches > o.balls + 3) return null;
  if (o.best > 6 * LONGEST + 20) return null;
  return o;
}
__name(real, "real");
function picture(s) {
  if (s === "" || /^f[0-7]$/.test(s)) return s;
  if (typeof s !== "string" || s.length > 7e3 || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(s)) return null;
  try {
    const b = atob(s.slice(23)), n = b.length;
    return b.charCodeAt(n - 2) === 255 && b.charCodeAt(n - 1) === 217 ? s : null;
  } catch {
    return null;
  }
}
__name(picture, "picture");
var Board = class extends DurableObject2 {
  static {
    __name(this, "Board");
  }
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS players (id INTEGER PRIMARY KEY, key TEXT NOT NULL UNIQUE, name TEXT NOT NULL, salt TEXT NOT NULL, code TEXT NOT NULL, country TEXT NOT NULL,
      runs INTEGER NOT NULL, balls INTEGER NOT NULL, sixes INTEGER NOT NULL, fours INTEGER NOT NULL, matches INTEGER NOT NULL, best INTEGER NOT NULL,
      day TEXT NOT NULL, dayruns INTEGER NOT NULL, week TEXT NOT NULL, weekruns INTEGER NOT NULL, at INTEGER NOT NULL, done TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS by_runs ON players (runs DESC); CREATE INDEX IF NOT EXISTS by_day ON players (day, dayruns DESC); CREATE INDEX IF NOT EXISTS by_week ON players (week, weekruns DESC);
      CREATE TABLE IF NOT EXISTS faces (id INTEGER PRIMARY KEY, pic TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS reports (id INTEGER, who TEXT, PRIMARY KEY (id, who)) WITHOUT ROWID;`);
    this.lists = {};
    this.fails = /* @__PURE__ */ new Map();
    this.joins = /* @__PURE__ */ new Map();
    const u = ctx.storage.kv.get("used");
    this.used = u ?? { day: "", n: {} };
    this.dirty = 0;
    if (u) for (const k in u.n) u.n[k] += 10;
  }
  // counts a request against the day's limit; written down every tenth time, because writing is limited too
  allow(kind) {
    const day2 = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    if (this.used.day !== day2) this.used = { day: day2, n: {} };
    const n = this.used.n[kind] = (this.used.n[kind] ?? 0) + 1;
    if (++this.dirty % 10 === 0) this.ctx.storage.kv.put("used", this.used);
    return n <= LIMITS[kind];
  }
  // a few tries an hour; kept in memory only, never stored
  often(map, k, max, add = true) {
    const t = Date.now();
    if (map.size > 5e3) map.clear();
    let c = map.get(k);
    if (!c || t - c.t > HOUR) map.set(k, c = { t, n: 0 });
    if (add) c.n++;
    return add ? c.n > max : c.n >= max;
  }
  one(key) {
    return this.sql.exec("SELECT * FROM players WHERE key = ?", key).toArray()[0];
  }
  totals(p) {
    return Object.fromEntries(NUMS.map((k) => [k, p[k]]));
  }
  // The best of a day, a week or all time stays in memory while the board is awake; every change goes through place()
  list(by) {
    const t = Date.now(), when = by === "day" ? dayOf(t) : by === "week" ? weekOf(t) : "all", l = this.lists[by];
    if (l?.when === when) return l;
    const col = by === "all" ? "runs" : by + "runs";
    const rows = this.sql.exec(`SELECT id, name, country, ${col} AS runs FROM players WHERE ${by === "all" ? "'all' = ?" : by + " = ?"} AND ${col} > 0 ORDER BY ${col} DESC LIMIT ${DEEP}`, when).toArray();
    return this.lists[by] = { when, rows };
  }
  place(p) {
    for (const by of ["day", "week", "all"]) {
      if (!this.lists[by]) continue;
      const { rows } = this.list(by), i = rows.findIndex((r) => r.id === p.id);
      if (i >= 0) rows.splice(i, 1);
      const runs = by === "all" ? p.runs : p[by + "runs"];
      if (!runs) continue;
      let a = 0, b = rows.length;
      while (a < b) {
        const m = a + b >> 1;
        if (rows[m].runs >= runs) a = m + 1;
        else b = m;
      }
      rows.splice(a, 0, { id: p.id, name: p.name, country: p.country, runs });
      if (rows.length > DEEP) rows.pop();
    }
  }
  rank(by, id) {
    return this.list(by).rows.findIndex((r) => r.id === id) + 1;
  }
  async join(m, country, from) {
    if (!this.allow("join")) return say(429, { why: "day" });
    if (this.often(this.joins, from, 120)) return say(429, { why: "hour" });
    const name = clean(m.name), bad = wrong(name);
    if (bad) return say(400, { why: bad });
    let d = real(m.d);
    if (!d) d = { runs: 0, balls: 0, sixes: 0, fours: 0, matches: 0, best: 0 };
    const big = d.balls > 1500 ? 1500 / d.balls : 1, fast = d.balls > 60 && d.runs > 4.5 * d.balls ? 4.5 * d.balls / d.runs : 1;
    for (const k of NUMS) if (k !== "best") d[k] = Math.floor(d[k] * big * (["runs", "sixes", "fours"].includes(k) ? fast : 1));
    const code = secret(), salt = random(12), h = await hash(salt, code), key = keyOf(name), t = Date.now(), now = d.balls <= 60 ? d.runs : 0, n = String(m.n ?? "").slice(0, 16);
    const old = this.one(key);
    if (old && n.length === 16 && old.done === n && t - old.at < HOUR) {
      this.sql.exec("UPDATE players SET salt = ?, code = ? WHERE id = ?", salt, h, old.id);
      return say(200, { name: old.name, code, totals: this.totals(old) });
    }
    if (old) return say(409, { why: "taken", free: this.free(name) });
    this.sql.exec(
      "INSERT INTO players (key, name, salt, code, country, runs, balls, sixes, fours, matches, best, day, dayruns, week, weekruns, at, done) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
      key,
      name,
      salt,
      h,
      country,
      d.runs,
      d.balls,
      d.sixes,
      d.fours,
      d.matches,
      Math.min(d.best, d.runs),
      dayOf(t),
      now,
      weekOf(t),
      now,
      t,
      n
    );
    const p = this.one(key);
    this.place(p);
    return say(200, { name, code, totals: this.totals(p), rank: this.rank("all", p.id) });
  }
  face(id) {
    const f = this.sql.exec("SELECT pic, hidden FROM faces WHERE id = ?", id).toArray()[0];
    return f && !(f.hidden && f.pic.length > 2) ? f.pic : "";
  }
  // sets, changes or takes away the player's own picture. After a photo was hidden the player can only use the drawn faces
  async setFace(m) {
    if (!this.allow("face")) return say(429, { why: "day" });
    const pic = picture(m.pic);
    if (pic === null) return say(400, { why: "pic" });
    const { p, slow } = await this.who(m.name, m.code);
    if (slow) return say(429, { why: "hour" });
    if (!p) return say(401, { why: "code" });
    const old = this.sql.exec("SELECT pic, hidden FROM faces WHERE id = ?", p.id).toArray()[0];
    if (old?.hidden && pic.length > 2) return say(403, { why: "hidden" });
    if (old?.pic !== pic) {
      this.sql.exec("INSERT INTO faces (id, pic) VALUES (?, ?) ON CONFLICT DO UPDATE SET pic = excluded.pic", p.id, pic);
      this.sql.exec("DELETE FROM reports WHERE id = ?", p.id);
    }
    return say(200, { pic });
  }
  async report(m, from) {
    if (!this.allow("report") || this.often(this.joins, "r" + from, 20)) return say(429, { why: "day" });
    const p = this.one(keyOf(clean(m.about))), pic = p && this.face(p.id);
    if (!pic || pic.length < 3) return say(200, {});
    this.sql.exec("INSERT OR IGNORE INTO reports VALUES (?, ?)", p.id, await hash(p.salt, from));
    if (this.sql.exec("SELECT COUNT(*) AS n FROM reports WHERE id = ?", p.id).toArray()[0].n >= REPORTS) this.sql.exec("UPDATE faces SET hidden = 1, pic = '' WHERE id = ?", p.id);
    return say(200, {});
  }
  free(name) {
    const out = [], base = Array.from(name.replace(/\d+$/, "").trim() || name);
    for (let i = 0; i < 24 && out.length < 3; i++) {
      const n = String(crypto.getRandomValues(new Uint8Array(1))[0] % 90 + 10 + (i > 11 ? 100 : 0)), s = base.slice(0, 12 - n.length).join("") + n;
      if (!out.includes(s) && !wrong(s) && !this.one(keyOf(s))) out.push(s);
    }
    return out;
  }
  // the player behind a name and code, or nothing
  async who(name, code) {
    const key = keyOf(clean(name));
    if (this.often(this.fails, key, 8, false)) return { slow: true };
    const p = this.one(key);
    if (p && await hash(p.salt, String(code ?? "").toUpperCase().slice(0, 12)) === p.code) return { p: this.one(key) };
    this.often(this.fails, key, 8);
    return {};
  }
  async login(m) {
    if (!this.allow("login")) return say(429, { why: "day" });
    const { p, slow } = await this.who(m.name, m.code);
    if (slow) return say(429, { why: "hour" });
    if (!p) return say(401, { why: "code" });
    return say(200, { name: p.name, totals: this.totals(p), pic: this.face(p.id) });
  }
  async send(m) {
    if (!this.allow("send")) return say(429, { why: "day" });
    const { p, slow } = await this.who(m.name, m.code);
    if (slow) return say(429, { why: "hour" });
    if (!p) return say(401, { why: "code" });
    const n = String(m.n ?? "").slice(0, 16), done = p.done ? p.done.split(",") : [];
    if (!n) return say(400, { why: "no" });
    if (!done.includes(n)) {
      const d = real(m.d), t = Date.now();
      if (!d) return say(400, { why: "no" });
      if (d.balls > 14 + (t - p.at) / 4e3) return say(425, { why: "soon" });
      const day2 = dayOf(t), week = weekOf(t);
      for (const k of NUMS) if (k !== "best") p[k] += d[k];
      p.best = Math.max(p.best, Math.min(d.best, p.runs));
      p.dayruns = (p.day === day2 ? p.dayruns : 0) + d.runs;
      p.weekruns = (p.week === week ? p.weekruns : 0) + d.runs;
      p.day = day2;
      p.week = week;
      this.sql.exec(
        "UPDATE players SET runs=?, balls=?, sixes=?, fours=?, matches=?, best=?, day=?, dayruns=?, week=?, weekruns=?, at=?, done=? WHERE id=?",
        p.runs,
        p.balls,
        p.sixes,
        p.fours,
        p.matches,
        p.best,
        day2,
        p.dayruns,
        week,
        p.weekruns,
        t,
        [...done, n].slice(-8).join(","),
        p.id
      );
      this.place(p);
    }
    return say(200, { totals: this.totals(p), rank: this.rank("all", p.id) });
  }
  top(by, name) {
    if (!this.allow("top")) return say(429, { why: "day" });
    if (!["day", "week", "all"].includes(by)) by = "all";
    const { rows } = this.list(by), row = /* @__PURE__ */ __name((r, i) => ({ n: i + 1, name: r.name, c: r.country, runs: r.runs, pic: this.face(r.id) || void 0 }), "row"), out = [];
    for (let i = 0; i < rows.length && i < TOP; i++) out.push(wrong(rows[i].name) ? { ...row(rows[i], i), name: "Player" } : row(rows[i], i));
    let me = null;
    if (name) {
      const p = this.one(keyOf(clean(name)));
      if (p) {
        const i = this.rank(by, p.id);
        me = { n: i, runs: i ? rows[i - 1].runs : 0 };
      }
    }
    return say(200, { by, rows: out, me });
  }
  numbers() {
    return { names: this.sql.exec("SELECT MAX(id) AS n FROM players").toArray()[0].n ?? 0, sent: this.used.day === (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) ? this.used.n.send ?? 0 : 0 };
  }
};

// src/index.js
var ROOMS_A_DAY = 1200;
var APPS = ["https://localhost", "capacitor://localhost"];
var day = /* @__PURE__ */ __name(() => new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10), "day");
var Counter = class extends DurableObject3 {
  static {
    __name(this, "Counter");
  }
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS played (day TEXT, country TEXT, players INTEGER, fresh INTEGER, PRIMARY KEY (day, country)) WITHOUT ROWID");
  }
  add(country, fresh) {
    this.sql.exec("INSERT INTO played VALUES (?, ?, 1, ?) ON CONFLICT DO UPDATE SET players = players + 1, fresh = fresh + excluded.fresh", day(), country, fresh ? 1 : 0);
  }
  // new rooms are limited each day (UTC, like Cloudflare's own limit), so that friend matches never outgrow the free plan
  room() {
    const d = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), n = (this.ctx.storage.kv.get("rooms")?.[d] ?? 0) + 1;
    if (n > ROOMS_A_DAY) return false;
    this.ctx.storage.kv.put("rooms", { [d]: n });
    return true;
  }
  read() {
    const all = /* @__PURE__ */ __name((q, ...a) => this.sql.exec(q, ...a).toArray(), "all");
    return {
      rooms: this.ctx.storage.kv.get("rooms")?.[(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)] ?? 0,
      total: all("SELECT COALESCE(SUM(fresh), 0) AS n FROM played")[0].n,
      today: all("SELECT COALESCE(SUM(players), 0) AS n FROM played WHERE day = ?", day())[0].n,
      days: all("SELECT day, SUM(players) AS players, SUM(fresh) AS fresh FROM played GROUP BY day ORDER BY day DESC LIMIT 30"),
      countries: all("SELECT country, SUM(fresh) AS n FROM played GROUP BY country HAVING n > 0 ORDER BY n DESC LIMIT 15")
    };
  }
};
var num = /* @__PURE__ */ __name((n) => Number(n).toLocaleString("en-US"), "num");
var place = /* @__PURE__ */ __name((c) => {
  try {
    return c === "XX" || c === "T1" ? "Unknown" : new Intl.DisplayNames(["en"], { type: "region" }).of(c);
  } catch {
    return "Unknown";
  }
}, "place");
var date = /* @__PURE__ */ __name((d) => (/* @__PURE__ */ new Date(d + "T00:00:00Z")).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }), "date");
var page = /* @__PURE__ */ __name((s) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Players \xB7 Village Life</title>
<style>body{margin:0;background:#101211;color:#e9ece7;font:16px/1.5 system-ui,sans-serif}main{max-width:560px;margin:auto;padding:32px 20px}h1{font-size:22px;margin:0 0 20px}h2{font-size:16px;margin:32px 0 6px}
.two{display:flex;gap:12px}.two div{flex:1;background:#1b1f1c;border-radius:14px;padding:16px}.two b{display:block;font-size:36px;line-height:1.15}table{width:100%;border-collapse:collapse}td,th{padding:9px 0;border-bottom:1px solid #2b302c;text-align:right;font-weight:400}td:first-child,th:first-child{text-align:left}th,p,.two span{color:#9aa39b}p{font-size:14px}</style></head>
<body><main><h1>Village Life players</h1><div class="two"><div><b>${num(s.total)}</b><span>players in all</span></div><div><b>${num(s.today)}</b><span>played today</span></div></div>
<h2>Friend matches</h2><p id="rooms" data-rooms="${s.rooms}" data-limit="${ROOMS_A_DAY}">${num(s.rooms)} of ${num(ROOMS_A_DAY)} free match rooms used today. The count starts again at 4 AM Dubai time.</p>
<h2>Leaderboard</h2><p>${num(s.names)} players have a name on the board. ${num(s.sent)} of ${num(LIMITS.send)} free score updates used today.</p>
<h2>By day</h2><table><tr><th>Day</th><th>Played</th><th>First time</th></tr>${s.days.map((d) => `<tr><td>${date(d.day)}</td><td>${num(d.players)}</td><td>${num(d.fresh)}</td></tr>`).join("")}</table>
<h2>By country</h2><table>${s.countries.map((c) => `<tr><td>${place(c.country)}</td><td>${num(c.n)}</td></tr>`).join("")}</table>
<p>A player is one browser that played for at least 10 seconds, counted once a day. Days follow Dubai time.</p></main></body></html>`, "page");
var room = /* @__PURE__ */ __name((env, code) => env.ROOM.get(env.ROOM.idFromName(code)), "room");
var src_default = {
  async fetch(req, env) {
    const url = new URL(req.url), from = req.headers.get("Origin"), app = APPS.includes(from), ours = app || from === url.origin, counter = /* @__PURE__ */ __name(() => env.COUNTER.get(env.COUNTER.idFromName("all")), "counter"), board = /* @__PURE__ */ __name(() => env.BOARD.get(env.BOARD.idFromName("all")), "board");
    if (url.pathname === "/played" && req.method === "POST") {
      if (req.headers.get("Origin") !== url.origin) return new Response(null, { status: 403 });
      await counter().add(/^[A-Z][A-Z0-9]$/.test(req.cf?.country) ? req.cf.country : "XX", url.searchParams.has("new"));
      return new Response(null, { status: 204 });
    }
    if (url.pathname === "/players" && req.method === "GET") {
      return new Response(page({ ...await counter().read(), ...await board().numbers() }), { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
    }
    if (url.pathname === "/room" && req.method === "POST") {
      if (!ours) return new Response(null, { status: 403 });
      const headers = app ? { "Access-Control-Allow-Origin": from } : {};
      if (!await counter().room()) return new Response(null, { status: 429, headers });
      const overs = Number(url.searchParams.get("overs")), rules = url.searchParams.get("rules");
      for (let i = 0; i < 5; i++) {
        const code2 = newCode();
        if (await room(env, code2).create(overs, rules)) return Response.json({ code: code2 }, { headers });
      }
      return new Response(null, { status: 503 });
    }
    const ask = url.pathname.match(/^\/board\/(top|join|login|send|face|report)$/)?.[1];
    if (ask) {
      const headers = { "Cache-Control": "no-store", ...app && { "Access-Control-Allow-Origin": from } };
      let r;
      if (ask === "top") {
        if (req.method !== "GET") return new Response(null, { status: 405 });
        r = await board().top(url.searchParams.get("by"), url.searchParams.get("name")?.slice(0, 40));
      } else {
        const most = ask === "face" ? 7500 : 1e3;
        if (req.method !== "POST" || !ours) return new Response(null, { status: 403 });
        if (Number(req.headers.get("Content-Length")) > most) return new Response(null, { status: 413 });
        let m;
        try {
          m = JSON.parse((await req.text()).slice(0, most));
        } catch {
        }
        if (!m || typeof m !== "object") return new Response(null, { status: 400, headers });
        r = ask === "join" ? await board().join(m, /^[A-Z]{2}$/.test(req.cf?.country) ? req.cf.country : "XX", req.headers.get("CF-Connecting-IP") ?? "") : ask === "report" ? await board().report(m, req.headers.get("CF-Connecting-IP") ?? "") : await board()[ask === "face" ? "setFace" : ask](m);
      }
      return Response.json(r.body, { status: r.status, headers });
    }
    const code = url.pathname.match(/^\/room\/([^/]+)$/)?.[1];
    if (code && req.method === "GET") {
      if (!CODE.test(code)) return new Response("No such match", { status: 404, headers: app ? { "Access-Control-Allow-Origin": from } : {} });
      if (req.headers.get("Upgrade") === "websocket") return ours ? room(env, code).fetch(req) : new Response(null, { status: 403 });
      const seen = await room(env, code).look();
      return Response.json(seen, { status: seen ? 200 : 404, headers: { "Cache-Control": "no-store", ...app && { "Access-Control-Allow-Origin": from } } });
    }
    return new Response("Not found", { status: 404 });
  }
};

// ../../../wr/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../../wr/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-kwUb2p/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// ../../../wr/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-kwUb2p/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  Board,
  Counter,
  Room,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
