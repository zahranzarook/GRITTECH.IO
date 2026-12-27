// Village Life: all jerseys and bats for $2.99 once, on the website, paid with Ziina.
// node --import ./workers/pay/test/loader.mjs --test workers/pay/test/kit.test.mjs
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from './fake-google.js';
import worker from '../src/index.js';
import { DEVICES } from '../src/kit.js';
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
const GAME = 'https://villagelife.grittech.io';
const post = (path, body, origin = GAME) => worker.fetch(new Request('https://pay.grittech.io/kit/' + path, { method: 'POST', headers: { 'content-type': 'application/json', origin }, body: JSON.stringify(body) }), env).then(async r => ({ code: r.status, cors: r.headers.get('access-control-allow-origin'), ...(await r.json()) }));
const dev = n => 'device' + String(n).padStart(14, '0');

beforeEach(() => { fs.reset(); intents.clear(); made = []; down = false; clearCatalog(); fs.put('config/payments', { live: true }); });

test('buy: $2.99, back to the game, open only after Ziina says paid', async () => {
  const c = await post('checkout', { amount: 1, price: 1 });
  assert.equal(c.cors, GAME); assert.equal(made[0].amount, 299); assert.equal(made[0].currency_code, 'USD'); assert.equal(made[0].test, false);
  assert.equal(made[0].success_url, `${GAME}/cricket?kit=${c.order}`);
  assert.equal((await post('check', { order: c.order, device: dev(1) })).status, 'pending');
  intents.get('pi_1').status = 'completed';
  assert.equal((await post('check', { order: ' ' + c.order.toLowerCase(), device: dev(1) })).status, 'paid');
  assert.equal(fs.db.get(`orders/${c.order}`).data.status, 'paid');
});

test('canceled and failed payments open nothing', async () => {
  for (const s of ['canceled', 'failed']) { const c = await post('checkout', {}); intents.get('pi_' + intents.size).status = s; assert.equal((await post('check', { order: c.order, device: dev(1) })).status, s); }
});

test('the code works on ten devices, and again on the same ones', async () => {
  const c = await post('checkout', {}); intents.get('pi_1').status = 'completed';
  for (let i = 0; i < DEVICES; i++) assert.equal((await post('check', { order: c.order, device: dev(i) })).status, 'paid');
  assert.equal((await post('check', { order: c.order, device: dev(99) })).status, 'full');
  assert.equal((await post('check', { order: c.order, device: dev(3) })).status, 'paid');
});

test('a refund closes it', async () => {
  const c = await post('checkout', {}); intents.get('pi_1').status = 'completed'; await post('check', { order: c.order, device: dev(1) });
  fs.db.get(`orders/${c.order}`).data.status = 'refunded';
  assert.equal((await post('check', { order: c.order, device: dev(1) })).status, 'refunded');
});

test('wrong codes, other orders and Ziina being down', async () => {
  for (const order of ['', 'G261228-AAAAAAAA', '../users/x', null, {}]) assert.equal((await post('check', { order, device: dev(1) })).status, 'none');
  fs.put('orders/G261228-BBBBBBBB', { kind: 'coffee', status: 'paid' }); assert.equal((await post('check', { order: 'G261228-BBBBBBBB', device: dev(1) })).status, 'none');
  assert.equal((await post('check', { order: 'G261228-BBBBBBBB' })).status, 'none');
  down = true; const c = await post('checkout', {}); assert.equal(c.code, 502); assert.match(c.error, /could not open/);
  assert.equal((await post('checkout', {}, 'https://evil.example')).cors, null);
});
