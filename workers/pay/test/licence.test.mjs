// GRIT AI Office product keys: buying, activating on one computer, moving, refunds and Admin.
// node --import ./workers/pay/test/loader.mjs --test workers/pay/test/licence.test.mjs
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from './fake-google.js';
import worker from '../src/index.js';
import { clearCatalog } from '../src/access.js';
import * as L from '../src/licence.js';

const SEED = '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f';
const env = { SITE: 'https://grittech.io', OWNER_EMAIL: 'hello@grittech.io', FIREBASE_PROJECT_ID: 'p', ZIINA_API_KEY: 'z', BREVO_API_KEY: 'b', DOWNLOAD_SECRET: 's', ZIINA_WEBHOOK_SECRET: 'w', FILES: {}, LICENCE_SIGNING_KEY: SEED };
const intents = new Map(); const emails = [];
globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  const ok = body => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  if (url.includes('ziina.com/api/payment_intent') && init.method === 'POST') { const id = 'pi_' + (intents.size + 1); intents.set(id, { id, status: 'requires_payment_instrument' }); return ok({ id, redirect_url: 'https://pay.ziina.com/' + id }); }
  if (url.includes('ziina.com/api/payment_intent/')) return ok(intents.get(url.split('/').pop()));
  if (url.includes('ziina.com/api/refund')) return ok({ id: 'r1', status: 'pending' });
  if (url.includes('api.brevo.com/v3/smtp/email')) { emails.push(JSON.parse(init.body)); return ok({}); }
  return ok({});
};
const call = (path, { user, body } = {}) => worker.fetch(new Request('https://pay.grittech.io' + path, {
  method: body ? 'POST' : 'GET', headers: { origin: 'https://grittech.io', 'content-type': 'application/json', ...(user ? { authorization: `Bearer ${user}|${user.includes('@') ? '' : user + '@mail.com'}` } : {}) },
  body: body ? JSON.stringify(body) : undefined }), env).then(async r => ({ status: r.status, ...(await r.json().catch(() => ({}))) }));
const admin = body => worker.fetch(new Request('https://pay.grittech.io/admin/licence', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer boss|hello@grittech.io' }, body: JSON.stringify(body) }), env).then(async r => ({ status: r.status, ...(await r.json()) }));
const dev = (id, name) => ({ id: id.repeat(16).slice(0, 32), name, os: 'macOS' });
async function buyOffice(user) {
  const r = await call('/checkout', { user, body: { items: ['grit-ai-office'] } });
  assert.ok(r.order, JSON.stringify(r));
  const o = await fs.getDoc(env, `orders/${r.order}`);
  intents.get(o.intentId).status = 'completed';
  await call('/order/' + r.order);
  return fs.getDoc(env, `orders/${r.order}`);
}

beforeEach(() => {
  fs.reset(); intents.clear(); emails.length = 0; clearCatalog();
  fs.put('users/ana', { email: 'ana@mail.com', name: 'Ana Lee' });
  fs.put('config/payments', { live: true });
  fs.put('catalog/grit-ai-office', { live: true, price: 59 });
});

test('a key made here has the same format the app checks (round trip, tamper, wrong signer)', async () => {
  const k = await L.makeKey(env, { edition: 'beta', days: 90 });
  assert.match(k.key, /^GRIT-[0-9A-Z]{5}(-[0-9A-Z]{1,5})+$/);
  const p = await L.parseKey(env, k.key.toLowerCase().replace(/-/g, ' '));
  assert.equal(p.edition, 'Beta'); assert.equal(p.keyId, k.keyId); assert.ok(p.expires);
  const body = k.key.replace(/-/g, '');
  await assert.rejects(L.parseKey(env, body.slice(0, 30) + (body[30] === 'A' ? 'B' : 'A') + body.slice(31)));
  await assert.rejects(L.parseKey({ LICENCE_SIGNING_KEY: 'ff'.repeat(32) }, k.key));
});

test('buying: Ziina payment -> key made, emailed, in My Tools; checkout hidden until selling', async () => {
  fs.put('catalog/grit-ai-office', { live: false }); clearCatalog();
  assert.equal((await call('/checkout', { user: 'ana', body: { items: ['grit-ai-office'] } })).status, 400);
  fs.put('catalog/grit-ai-office', { live: true, price: 59 }); clearCatalog();
  const order = await buyOffice('ana');
  assert.equal(order.amount, 5900);
  assert.equal(order.licenceKeys.length, 1);
  const rec = await fs.getDoc(env, `licences/${order.licenceKeys[0]}`);
  assert.equal(rec.status, 'unused'); assert.equal(rec.email, 'ana@mail.com'); assert.equal(rec.orderId, order.id);
  const tool = await fs.getDoc(env, 'users/ana/tools/grit-ai-office');
  assert.equal(tool.licenceKey, rec.key);
  assert.equal(emails.length, 1); assert.match(emails[0].htmlContent, new RegExp(rec.key)); assert.match(emails[0].subject, /product key/);
});

test('one key = one computer: second computer refused until released; offline activation is signed', async () => {
  const { key } = (await admin({ action: 'make', edition: 'standard' })).keys[0];
  const a = await call('/licence/activate', { body: { key, device: dev('a', 'MacBook Air'), app: '0.9.3' } });
  assert.equal(a.status, 200); assert.ok(a.activation.includes('.'));
  const again = await call('/licence/activate', { body: { key, device: dev('a', 'MacBook Air') } });
  assert.equal(again.status, 200, 'the same computer can activate again');
  const b = await call('/licence/activate', { body: { key, device: dev('b', 'Office PC') } });
  assert.equal(b.status, 409); assert.equal(b.code, 'in_use'); assert.match(b.error, /MacBook Air/);
  assert.equal((await call('/licence/check', { body: { key, device: dev('a') } })).status, 200);
  assert.equal((await call('/licence/check', { body: { key, device: dev('b') } })).code, 'moved');
  await call('/licence/release', { body: { key, device: dev('a') } });
  assert.equal((await call('/licence/activate', { body: { key, device: dev('b', 'Office PC') } })).status, 200, 'moved after release');
  assert.equal((await call('/licence/check', { body: { key, device: dev('a') } })).code, 'moved', 'the old computer is told');
});

test('keys made elsewhere (beta keys) are recorded on first use; import; Admin switch off and free', async () => {
  const k = await L.makeKey(env, { edition: 'beta', days: 90 });
  assert.equal((await call('/licence/activate', { body: { key: k.key, device: dev('c', 'Tester') } })).status, 200);
  assert.equal((await fs.getDoc(env, `licences/${k.keyId}`)).source, 'first-use');
  const k2 = await L.makeKey(env, {}), k3 = await L.makeKey(env, {});
  const imp = await admin({ action: 'import', text: `made,edition\n2026-12-11,Standard,${k2.key}\n${k3.key} GRIT-NOPE` , note: 'beta batch' });
  assert.deepEqual([imp.added, imp.known], [2, 0]);
  assert.equal((await admin({ action: 'revoke', keyId: k.keyId, reason: 'test' })).ok, true);
  assert.equal((await call('/licence/check', { body: { key: k.key, device: dev('c') } })).code, 'revoked');
  await admin({ action: 'restore', keyId: k.keyId });
  assert.equal((await call('/licence/check', { body: { key: k.key, device: dev('c') } })).status, 200);
  await admin({ action: 'release', keyId: k.keyId });
  assert.equal((await call('/licence/activate', { body: { key: k.key, device: dev('d', 'New laptop') } })).status, 200);
  assert.equal((await admin({ action: 'resend', keyId: k.keyId, email: 'tester@mail.com' })).ok, true);
  assert.equal(emails.at(-1).to[0].email, 'tester@mail.com');
  const notStaff = await worker.fetch(new Request('https://pay.grittech.io/admin/licence', { method: 'POST', headers: { authorization: 'Bearer ana|ana@mail.com' }, body: '{"action":"make"}' }), env);
  assert.equal(notStaff.status, 403);
});

test('ended beta keys and refunds stop working', async () => {
  const old = await L.makeKey(env, { edition: 'beta', days: 30, now: Date.now() - 60 * 864e5 });
  assert.equal((await call('/licence/activate', { body: { key: old.key, device: dev('e') } })).code, 'expired');
  const order = await buyOffice('ana');
  const rec = await fs.getDoc(env, `licences/${order.licenceKeys[0]}`);
  await call('/licence/activate', { body: { key: rec.key, device: dev('f') } });
  const r = await worker.fetch(new Request('https://pay.grittech.io/admin/refund', { method: 'POST', headers: { authorization: 'Bearer boss|hello@grittech.io' }, body: JSON.stringify({ order: order.id }) }), env);
  assert.equal(r.status, 200);
  assert.equal((await call('/licence/check', { body: { key: rec.key, device: dev('f') } })).code, 'revoked');
});
