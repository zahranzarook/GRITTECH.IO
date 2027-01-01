// Buy me a coffee (Dead Ceylon, Village Life): fixed amounts or your own, paid with Ziina, unlocks nothing.
// node --import ./workers/pay/test/loader.mjs --test workers/pay/test/coffee.test.mjs
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from './fake-google.js';
import worker from '../src/index.js';
import { toCents } from '../src/coffee.js';
import { clearCatalog } from '../src/access.js';

const env = { SITE: 'https://grittech.io', OWNER_EMAIL: 'hello@grittech.io', FIREBASE_PROJECT_ID: 'p', ZIINA_API_KEY: 'z', BREVO_API_KEY: 'b', DOWNLOAD_SECRET: 's', FILES: {} };
const intents = new Map(); let made = [], down = false;
globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  const ok = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  if (url.includes('ziina.com/api/payment_intent') && init.method === 'POST') { if (down) return ok({ message: 'busy' }, 500); const id = 'pi_' + (intents.size + 1); made.push(JSON.parse(init.body)); intents.set(id, { id, status: 'requires_payment_instrument' }); return ok({ id, redirect_url: 'https://pay.ziina.com/' + id }); }
  if (url.includes('ziina.com/api/payment_intent/')) return ok(intents.get(url.split('/').pop()));
  return ok({});
};
const post = body => worker.fetch(new Request('https://pay.grittech.io/coffee/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env).then(async r => ({ status: r.status, ...(await r.json()) }));
const page = path => worker.fetch(new Request('https://pay.grittech.io' + path), env).then(async r => ({ status: r.status, text: await r.text() }));

beforeEach(() => { fs.reset(); intents.clear(); made = []; down = false; clearCatalog(); fs.put('config/payments', { live: true }); });

test('the page shows the four amounts and takes the one picked in the game', async () => {
  const p = await page('/coffee?a=10');
  assert.equal(p.status, 200);
  for (const a of [3, 5, 10, 20]) assert.ok(p.text.includes(`<span>$${a}</span>`));
  assert.match(p.text, /value="10" checked/);
  assert.match((await page('/coffee?a=7.5')).text, /value="7\.50"/);
  assert.match((await page('/coffee?a=%22%3E%3Cscript%3E')).text, /value="5" checked/);
  assert.doesNotMatch(p.text, /donat/i);
});

test('amounts: only $2 to $500 with at most two decimals', () => {
  assert.equal(toCents(3), 300); assert.equal(toCents('7.5'), 750); assert.equal(toCents('19.99'), 1999); assert.equal(toCents('500'), 50000);
  for (const bad of ['', null, '1.99', '500.01', '-5', '1e2', '3.999', 'abc', NaN, {}, [], '0x10']) assert.equal(toCents(bad), null, String(bad));
});

test('pay: Ziina gets the amount, the thank-you comes only after Ziina says paid', async () => {
  const c = await post({ amount: 20 });
  assert.ok(c.url.startsWith('https://pay.ziina.com/'));
  assert.equal(made[0].amount, 2000); assert.equal(made[0].currency_code, 'USD'); assert.equal(made[0].test, false);
  assert.ok(made[0].success_url.startsWith('https://pay.grittech.io/coffee/done?order=' + c.order));
  const back = `/coffee/done?order=${c.order}&s=success`;
  assert.match((await page(back)).text, /still confirming/);
  intents.get('pi_1').status = 'completed';
  assert.match((await page(back)).text, /Your \$20 coffee has arrived/);
  assert.equal(fs.get ? fs.get(`orders/${c.order}`).status : 'paid', 'paid');
});

test('Village Life has its own page, order and thank-you; an unknown game falls back to Dead Ceylon', async () => {
  const p = await page('/coffee?g=village-life&a=3');
  assert.match(p.text, /Love Village Life\?/); assert.match(p.text, /value="3" checked/); assert.doesNotMatch(p.text, /Dead Ceylon|donat/i);
  for (const a of [3, 5, 10]) assert.ok(p.text.includes(`<span>$${a}</span>`)); assert.ok(!p.text.includes('<span>$20</span>'));
  const any = (await page('/coffee?g=village-life&a=any')).text; assert.match(any, /value="5" checked/); assert.match(any, /placeholder="I am generous: enter amount"/); assert.match((await page('/coffee?g=village-life&a=20')).text, /value="20\.00"|value="20"/);
  const c = await post({ amount: 3, game: 'village-life' });
  assert.match(made[0].message, /^Village Life, a coffee/); assert.equal(fs.db.get(`orders/${c.order}`).data.items[0].id, 'village-life-coffee');
  assert.match((await page(`/coffee/done?order=${c.order}&s=cancel`)).text, /href="\/coffee\?g=village-life"/);
  intents.get('pi_1').status = 'completed'; assert.match((await page(`/coffee/done?order=${c.order}&s=success`)).text, /· Village Life<\/title>/);
  for (const g of ['nope', '__proto__', '"><script>']) { assert.match((await page('/coffee?g=' + encodeURIComponent(g))).text, /Love Dead Ceylon\?/); await post({ amount: 3, game: g }); assert.match(made.at(-1).message, /^Dead Ceylon/); }
});

test('a bad amount or a made-up order never thanks or charges', async () => {
  assert.equal((await post({ amount: 1 })).status, 400); assert.equal((await post({})).status, 400); assert.equal(made.length, 0);
  assert.match((await page('/coffee/done?order=G261224-AAAAAAAA&s=success')).text, /not completed/);
  assert.match((await page('/coffee/done?s=success')).text, /not completed/);
});

test('Ziina is down: a clear message', async () => {
  down = true; const c = await post({ amount: 5 });
  assert.equal(c.status, 502); assert.match(c.error, /try again/);
});
