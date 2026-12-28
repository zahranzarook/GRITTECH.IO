// Play counter for Boomer Code. The game's own files are served without running this code.
// It answers POST /played (a number of games started) and GET /plays (plays and countries).
import { DurableObject } from 'cloudflare:workers';

const BUSY = 20000;      // reports a day; after this every browser is asked to report once a day only
const day = () => new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10);      // Dubai's date

export class Plays extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS plays (day TEXT, country TEXT, n INTEGER, reports INTEGER, PRIMARY KEY (day, country)) WITHOUT ROWID');
  }
  add(country, n) {
    this.sql.exec('INSERT INTO plays VALUES (?, ?, ?, 1) ON CONFLICT DO UPDATE SET n = n + excluded.n, reports = reports + 1', day(), country, n);
    return this.sql.exec('SELECT SUM(reports) AS r FROM plays WHERE day = ?', day()).one().r < BUSY;
  }
  read() {
    const all = (q, ...a) => this.sql.exec(q, ...a).toArray();
    return { total: all('SELECT COALESCE(SUM(n), 0) AS n FROM plays')[0].n, today: all('SELECT COALESCE(SUM(n), 0) AS n FROM plays WHERE day = ?', day())[0].n, countries: all('SELECT country, SUM(n) AS n FROM plays GROUP BY country ORDER BY n DESC, country') };
  }
}

const names = new Intl.DisplayNames(['en'], { type: 'region' });
const name = (c) => { if (c === 'XX' || c === 'T1') return 'Unknown'; try { return names.of(c); } catch { return 'Unknown'; } };
const num = (n) => n.toLocaleString('en-US');

function page({ total, today, countries }) {
  const top = countries[0]?.n || 1;
  const rows = countries.map(({ country, n }) => `<li><span>${name(country)}</span><i><b style="width:${Math.max(1, n / top * 100).toFixed(1)}%"></b></i><strong>${num(n)}</strong></li>`).join('');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Boomer Code plays</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><link rel="icon" href="/icon-192.png"><style>
*{box-sizing:border-box}body{margin:0;background:#0000aa;color:#fff;font:700 17px/1.4 "Courier New",monospace}main{max-width:680px;margin:0 auto;padding:28px 18px 48px}h1{margin:0 0 20px;color:#ff5;font-size:30px}h2{margin:34px 0 10px;color:#5ff;font-size:21px}
.t{display:grid;grid-template-columns:1fr 1fr;gap:14px}.t p{margin:0;padding:14px 16px;background:#000;border:2px solid #5ff}.t strong{display:block;color:#5f5;font-size:38px;line-height:1.15}
ul{list-style:none;margin:0;padding:0}li{display:grid;grid-template-columns:minmax(0,11em) 1fr auto;gap:12px;align-items:center;padding:7px 0}i{height:14px;background:#000}i b{display:block;height:100%;background:#ff5}a{color:#5ff}footer{margin-top:34px;color:#ccc;font-weight:400;font-size:15px}
@media(max-width:480px){li{grid-template-columns:1fr auto}li i{grid-column:1/3;grid-row:2}}</style></head><body><main>
<h1>Boomer Code plays</h1><div class="t"><p><strong>${num(total)}</strong>plays in all</p><p><strong>${num(today)}</strong>today</p></div>
<h2>Countries</h2>${rows ? `<ul>${rows}</ul>` : '<p>No plays yet.</p>'}
<footer>A play is one game started, counted since 28 December 2026. Today is Dubai time. <a href="/">Play the game</a></footer></main></body></html>`;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), counter = () => env.PLAYS.get(env.PLAYS.idFromName('all'));
    if (url.pathname === '/played' && req.method === 'POST') {
      if (req.headers.get('Origin') !== url.origin) return new Response(null, { status: 403 });
      if (!(Number(req.headers.get('Content-Length')) <= 3)) return new Response(null, { status: 400 });
      const n = Number(await req.text()); if (!Number.isInteger(n) || n < 1 || n > 50) return new Response(null, { status: 400 });
      const c = req.headers.get('CF-IPCountry') || req.cf?.country || 'XX';
      return new Response(null, { status: await counter().add(/^[A-Z][A-Z0-9]$/.test(c) ? c : 'XX', n) ? 204 : 202 });
    }
    if (url.pathname === '/plays' && req.method === 'GET') return new Response(page(await counter().read()), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
    return new Response('Not found', { status: 404 });
  },
};
