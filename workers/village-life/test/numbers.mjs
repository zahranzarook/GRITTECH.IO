// The player counter against the real server code: every platform, the limits, and matches between friends.
//   npx wrangler dev --port 8799 --host localhost:8799     and in a second window     npm i --no-save ws && node test/numbers.mjs
import WS from 'ws';
const H = 'http://localhost:8799', APP = 'https://localhost'; let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', t); }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const send = async (m, from = APP) => (await fetch(H + '/played', { method: 'POST', headers: { Origin: from }, body: typeof m === 'string' ? m : JSON.stringify(m) })).status;
const text = async () => (await (await fetch(H + '/players')).text()).replace(/<style.*?<\/style>/s, '').replace(/<[^>]+>+/g, ' ').replace(/\s+/g, ' ');
const row = (t, name) => t.match(new RegExp(name + ' ([\\d,]+) ([\\d,]+) ([\\d,]+)'))?.slice(1).map((n) => +n.replace(/,/g, '')), n = (t, after) => +(t.match(new RegExp('([\\d,]+) ' + after))?.[1] ?? -1).toString().replace(/,/g, '');
const a = await text(), first = { first: true, fresh: true, week: true, month: true }, devices = { ios: 'iPhone and iPad', mac: 'Mac', android: 'Android', windows: 'Windows' };
for (const on in devices) ok(await send({ on, app: 'cricket', ...first, cricket: 12, sixes: 3, runs: 40, boards: 2, g: { london: 1 } }) === 204, on + ' is counted');
ok(await send({ on: 'web-m', ...first, fresh: false, world: 7 }, H) === 204, 'website on a phone');
ok(await send('', H) === 204, 'a page from before this counter');
ok(await send({ on: 'ios', ...first }, H) === 204, 'the website cannot pass as an app'); ok(await send({ on: 'web-m', ...first }) === 400, 'an app cannot pass as the website'); ok(await send({ on: 'ios' }, 'https://evil.com') === 403, 'other sites refused'); ok(await send('nonsense') === 400, 'nonsense refused'); ok(await send('x'.repeat(2000)) === 413, 'long messages refused');
ok(await send({ on: 'android', cricket: 1e9, sixes: -5, g: { london: 1e9, moon: 4 } }) === 204, 'wild numbers are cut');
const b = await text(); for (const on in devices) ok(row(b, devices[on])[0] - row(a, devices[on])[0] === 1 && row(b, devices[on])[2] - row(a, devices[on])[2] === 1, devices[on] + ' has its own row');
ok(n(b, 'played today') - n(a, 'played today') === 7, 'seven players today'); ok(n(b, 'sixes hit') - n(a, 'sixes hit') === 12, 'sixes add up'); ok(n(b, 'cricket matches finished') - n(a, 'cricket matches finished') === 64, 'matches, wild one cut to 60'); ok(!/undefined|NaN|moon/.test(b), 'no holes on the page');
// friends: a match of two and a group of three
const room = async (q) => (await (await fetch(`${H}/room?${q}`, { method: 'POST', headers: { Origin: APP } })).json()).code, join = (code, name, team) => { const w = new WS(`${H.replace('http', 'ws')}/room/${code}`, { headers: { Origin: APP } }); w.on('open', () => w.send(JSON.stringify({ t: 'hi', id: name + code, name, v: 2, grounds: 1, team }))); return w; };
const two = await room('overs=2&rules=village'); join(two, 'Ann'); join(two, 'Bob'); await room('overs=2&rules=village'); const three = await room('team=1&format=all&overs=1&size=3'), T = []; for (const x of ['A', 'B', 'C']) { T.push(join(three, x, 1)); await wait(150); } await wait(300); T[0].send(JSON.stringify({ t: 'start' })); await wait(500); await send({ on: 'ios', friends: true });
const c = await text(); ok(n(c, 'matches of two created') - n(b, 'matches of two created') === 2 && n(c, 'were played') - n(b, 'were played') === 1, 'two matches made, one played'); ok(n(c, 'groups created') - n(b, 'groups created') === 1 && n(c, 'started a match') - n(b, 'started a match') === 1 && n(c, 'players in those matches') - n(b, 'players in those matches') === 3, 'one group of three'); ok(n(c, 'played with friends today') - n(b, 'played with friends today') === 1, 'a player with friends');
console.log(bad ? `${bad} FAILED` : 'ALL PASS'); process.exit(bad ? 1 : 0);
