// Keeps a house and opens it again on another phone, against the real server code. In workers/village-life:
//   npx wrangler dev --port 8799 --host localhost:8799     and in a second window     node test/homes.mjs
const H = 'http://localhost:8799'; let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', t); };
const ask = async (what, m, from = 'https://localhost') => { const r = await fetch(`${H}/house/${what}`, { method: 'POST', headers: { Origin: from }, body: JSON.stringify(m) }); return [r.status, await r.json().catch(() => null), r.headers.get('access-control-allow-origin')]; };
const h = { v: 1, n: 3, last: 20820, got: [], look: { wall: '#f0c04e' } };
const [s, a, cors] = await ask('save', { h, rs: 120 }); ok(s === 200 && /^[A-HJKMNP-Z2-9]{8}$/.test(a.code) && cors === 'https://localhost', 'a house gets a code ' + a?.code);
ok((await ask('save', { h, rs: 1 }, 'https://evil.com'))[0] === 403, 'other sites refused');
const back = await ask('load', { code: a.code }); ok(back[0] === 200 && back[1].h.n === 3 && back[1].rs === 120, 'the other phone opens it');
ok((await ask('save', { code: a.code, h: { ...h, n: 4, last: 20821 }, rs: 90 }))[1].code === a.code, 'the next day keeps the code'); ok((await ask('save', { code: a.code, h, rs: 5 }))[0] === 409, 'an old phone cannot undo a day'); ok((await ask('load', { code: a.code }))[1].h.n === 4, 'the newer house stayed');
for (const [t, m] of [['no house', {}], ['day 99', { h: { ...h, n: 99 }, rs: 1 }], ['too long', { h: { ...h, x: 'a'.repeat(1600) }, rs: 1 }], ['no rupees', { h }]]) ok((await ask('save', m))[0] === 400, 'refused: ' + t);
ok((await ask('load', { code: 'AAAAAAAA' }))[0] === 404 && (await ask('load', { code: 5 }))[0] === 404, 'a wrong code opens nothing'); let last = 0; for (let i = 0; i < 20; i++) last = (await ask('load', { code: 'BBBBBBBB' }))[0]; ok(last === 429, 'guessing is stopped');
console.log(bad ? bad + ' FAILED' : 'all good'); process.exit(bad ? 1 : 0);
