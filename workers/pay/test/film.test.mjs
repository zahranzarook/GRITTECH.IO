// GRIT Film Studio: pay once in the app (no account), get a signed unlock for this Mac, restore, refunds.
// node --import ./workers/pay/test/loader.mjs --test workers/pay/test/film.test.mjs
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from './fake-google.js';
import worker from '../src/index.js';
import { clearCatalog } from '../src/access.js';
import * as L from '../src/licence.js';

const SEED = '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f';
const env = { SITE: 'https://grittech.io', OWNER_EMAIL: 'hello@grittech.io', FIREBASE_PROJECT_ID: 'p', ZIINA_API_KEY: 'z', BREVO_API_KEY: 'b', DOWNLOAD_SECRET: 's', FILES: {}, LICENCE_SIGNING_KEY: SEED };
const intents = new Map(); let made = [];
globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  const ok = body => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  if (url.includes('ziina.com/api/payment_intent') && init.method === 'POST') { const id = 'pi_' + (intents.size + 1); made.push(JSON.parse(init.body)); intents.set(id, { id, status: 'requires_payment_instrument' }); return ok({ id, redirect_url: 'https://pay.ziina.com/' + id }); }
  if (url.includes('ziina.com/api/payment_intent/')) return ok(intents.get(url.split('/').pop()));
  if (url.includes('ziina.com/api/refund')) return ok({ id: 'r1', status: 'pending' });
  return ok({});
};
const call = (path, body) => worker.fetch(new Request('https://pay.grittech.io' + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }), env)
  .then(async r => ({ status: r.status, ...(await r.json().catch(() => ({}))) }));
const MAC = n => String(n).repeat(64).slice(0, 64);
const pay = id => { intents.get(id).status = 'completed'; };
const b64d = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

async function verify(note) {
  const [body, sig] = note.split('.');
  const pub = await crypto.subtle.importKey('raw', Uint8Array.from((await L.publicKeyHex(env)).match(/../g).map(h => parseInt(h, 16))), { name: 'Ed25519' }, false, ['verify']);
  const json = new TextDecoder().decode(b64d(body));
  const good = await crypto.subtle.verify({ name: 'Ed25519' }, pub, b64d(sig), new TextEncoder().encode('GRIT Film Studio unlock\n' + json));
  const bare = await crypto.subtle.verify({ name: 'Ed25519' }, pub, b64d(sig), new TextEncoder().encode(json));
  return { good, bare, data: JSON.parse(json) };
}

beforeEach(() => { fs.reset(); intents.clear(); made = []; clearCatalog(); fs.put('config/payments', { live: true }); });

test('pay in the app, then the app gets a signed unlock for this Mac', async () => {
  const c = await call('/film/checkout', { device: MAC(1) });
  assert.match(c.order, /^G\d{6}-[A-Z0-9]{8}$/); assert.ok(c.url.startsWith('https://pay.ziina.com/'));
  assert.equal(made[0].amount, 999); assert.equal(made[0].currency_code, 'USD'); assert.equal(made[0].test, false);
  assert.equal((await call('/film/unlock', { device: MAC(1) })).status, 'pending');
  pay('pi_1');
  const u = await call('/film/unlock', { device: MAC(1) });
  assert.equal(u.status, 'paid'); assert.equal(u.order, c.order);
  const v = await verify(u.unlock);
  assert.ok(v.good, 'signed with the Film Studio prefix'); assert.ok(!v.bare, 'not valid as a bare AI Office note');
  assert.equal(v.data.d, MAC(1)); assert.equal(v.data.p, 'grit-film-studio'); assert.equal(v.data.o, c.order);
  const o = await fs.getDoc(env, `orders/${c.order}`);
  assert.equal(o.status, 'paid'); assert.equal(o.kind, 'film'); assert.equal(o.uid, null);
  // Same Mac again (reinstall): no order number needed, and no second payment page.
  assert.equal((await call('/film/unlock', { device: MAC(1) })).status, 'paid');
  const again = await call('/film/checkout', { device: MAC(1) });
  assert.equal(again.paid, true); assert.equal(made.length, 1);
});

test('a second click reuses the open payment page', async () => {
  const a = await call('/film/checkout', { device: MAC(2) });
  const b = await call('/film/checkout', { device: MAC(2) });
  assert.equal(a.order, b.order); assert.equal(made.length, 1);
});

test('the unlock is only for the Mac that paid', async () => {
  const c = await call('/film/checkout', { device: MAC(1) }); pay('pi_1');
  const two = await call('/film/unlock', { device: MAC(2), order: c.order });
  assert.equal(two.status, 'none'); assert.ok(!two.unlock, 'an order number does not unlock another Mac');
  assert.equal((await call('/film/unlock', { device: MAC(1) })).status, 'paid');
});

test('unpaid and malformed', async () => {
  await call('/film/checkout', { device: MAC(1) });
  const r = await call('/film/unlock', { device: MAC(1) });
  assert.equal(r.status, 'pending'); assert.ok(!r.unlock);
  assert.equal((await call('/film/unlock', { device: MAC(3) })).status, 'none');
  assert.equal((await call('/film/checkout', { device: 'not-a-device' })).status, 400);
});

test('a refund locks the extra styles again', async () => {
  const c = await call('/film/checkout', { device: MAC(1) }); pay('pi_1');
  assert.equal((await call('/film/unlock', { device: MAC(1) })).status, 'paid');
  const r = await worker.fetch(new Request('https://pay.grittech.io/admin/refund', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer boss|hello@grittech.io' }, body: JSON.stringify({ order: c.order }) }), env);
  assert.equal(r.status, 200);
  const u = await call('/film/unlock', { device: MAC(1) });
  assert.equal(u.status, 'refunded'); assert.ok(!u.unlock);
});

test('the return page', async () => {
  const r = await worker.fetch(new Request('https://pay.grittech.io/film/done?s=success'), env);
  assert.equal(r.status, 200); assert.match(await r.text(), /Payment received/);
  const c = await worker.fetch(new Request('https://pay.grittech.io/film/done?s=cancel'), env);
  assert.match(await c.text(), /Nothing was charged/);
});

// GRIT Receipts Pro for the Android beta from grittech.io: the same unlock, its own orders, devices and signature domain.
test('GRIT Receipts: pay in the app, the phone gets its own signed unlock', async () => {
  const c = await call('/receipts/checkout', { device: MAC(5) });
  assert.ok(c.url.startsWith('https://pay.ziina.com/')); assert.equal(made[0].amount, 999); assert.match(made[0].message, /^GRIT Receipts Pro/);
  assert.match(made[0].success_url, /\/receipts\/done\?s=success$/);
  assert.equal((await call('/receipts/unlock', { device: MAC(5) })).status, 'pending');
  pay('pi_1');
  const u = await call('/receipts/unlock', { device: MAC(5) });
  assert.equal(u.status, 'paid');
  const [body, sig] = u.unlock.split('.');
  const pub = await crypto.subtle.importKey('raw', Uint8Array.from((await L.publicKeyHex(env)).match(/../g).map(h => parseInt(h, 16))), { name: 'Ed25519' }, false, ['verify']);
  const json = new TextDecoder().decode(b64d(body));
  assert.ok(await crypto.subtle.verify({ name: 'Ed25519' }, pub, b64d(sig), new TextEncoder().encode('GRIT Receipts Pro unlock\n' + json)));
  assert.equal(JSON.parse(json).p, 'grit-receipts');
  const o = await fs.getDoc(env, `orders/${c.order}`);
  assert.equal(o.kind, 'receipts'); assert.equal(o.items[0].id, 'grit-receipts-pro-android');
  // A Film Studio unlock for the same id knows nothing of this order, and the other way round.
  assert.equal((await call('/film/unlock', { device: MAC(5) })).status, 'none');
  const r = await worker.fetch(new Request('https://pay.grittech.io/receipts/done?s=success'), env);
  assert.match(await r.text(), /GRIT Receipts/);
});
