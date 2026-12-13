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
async function buyOffice(user, id = 'grit-ai-office') {
  const r = await call('/checkout', { user, body: { items: [id] } });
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

test('free trial key: one per account, emailed once, 7 days from activation, one trial per computer', async () => {
  assert.equal((await call('/licence/trial-key', { user: 'ana' })).none, true);  // GET: nothing made until asked
  const a = await call('/licence/trial-key', { user: 'ana', body: {} });
  assert.equal(a.status, 200); assert.match(a.key, /^GRIT-/); assert.equal(a.fresh, true); assert.equal(a.days, 7); assert.equal(a.started, '');
  assert.equal(emails.filter(e => /free trial key/.test(e.subject)).length, 1);
  const again = await call('/licence/trial-key', { user: 'ana', body: {} });
  assert.equal(again.key, a.key); assert.equal(again.fresh, false);
  assert.equal((await call('/licence/trial-key', { user: 'ana' })).key, a.key);
  assert.equal(emails.filter(e => /free trial key/.test(e.subject)).length, 1);  // not emailed twice
  assert.equal((await call('/licence/trial-key', { user: 'bob-unverified', body: {} })).status, 403);  // verified accounts only
  assert.equal((await call('/licence/trial-key')).status, 401);
  assert.equal((await L.parseKey(env, a.key)).edition, 'Trial');

  const mac = dev('a', 'Ana MacBook');
  const r = await call('/licence/activate', { body: { key: a.key, device: mac, app: '0.9.4' } });
  assert.equal(r.status, 200, JSON.stringify(r)); assert.equal(r.edition, 'Trial');
  const act = JSON.parse(Buffer.from(r.activation.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString());
  assert.equal(act.t, new Date().toISOString().slice(0, 10)); assert.equal(act.n, 7);
  assert.ok(new Date(act.u) - Date.now() > 7 * 864e5);  // works offline until the trial ends
  assert.equal((await call('/licence/trial-key', { user: 'ana' })).started, act.t);
  // same computer again (reinstall): same trial, same start
  const re = await call('/licence/activate', { body: { key: a.key, device: mac } });
  assert.equal(re.status, 200);
  // a second account on the same computer: refused
  const b = await call('/licence/trial-key', { user: 'bob', body: {} });
  const second = await call('/licence/activate', { body: { key: b.key, device: mac } });
  assert.equal(second.status, 403); assert.equal(second.code, 'trial_used');
  // ... but fine on bob's own computer
  assert.equal((await call('/licence/activate', { body: { key: b.key, device: dev('c', 'Bob PC') } })).status, 200);
  // Admin can let a computer start a trial again (repairs)
  assert.equal((await admin({ action: 'trial-reset', keyId: a.keyId })).ok, true);
  const c = await call('/licence/trial-key', { user: 'cy', body: {} });
  assert.equal((await call('/licence/activate', { body: { key: c.key, device: mac } })).status, 200);
  // after 7 days the trial key stops activating
  const rec = await fs.getDoc(env, `licences/${b.keyId}`);
  fs.put(`licences/${b.keyId}`, { ...rec, trialStart: new Date(Date.now() - 8 * 864e5) });
  const over = await call('/licence/check', { body: { key: b.key, device: dev('c', 'Bob PC') } });
  assert.equal(over.status, 403); assert.equal(over.code, 'trial_over');
  // a paid key still works on a computer that used its trial
  const paid = await buyOffice('ana');
  const pk = (await fs.getDoc(env, `licences/${paid.licenceKeys[0]}`)).key;
  assert.equal((await call('/licence/activate', { body: { key: pk, device: mac } })).status, 200);
});

// ---------------------------------------------------------------- Standard and Developer licences
const zipStore = new Map(); const ghCalls = [];
const srcEnv = { ...env, OFFICE_SOURCE_TOKEN: 'ro-token', FILES: {
  get: async k => zipStore.has(k) ? { body: zipStore.get(k), size: zipStore.get(k).byteLength } : null,
  put: async (k, v) => { zipStore.set(k, v); },
} };
const source = body => worker.fetch(new Request('https://pay.grittech.io/licence/source', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), srcEnv);

test('the offer lists Standard and Developer; old apps still read the Standard price at the top', async () => {
  let o = await call('/licence/offer');
  assert.equal(o.selling, true); assert.equal(o.price, 59); assert.equal(o.id, 'grit-ai-office');
  assert.deepEqual(o.options.map(x => [x.id, x.edition, x.selling]), [['grit-ai-office', 'Standard', true], ['grit-ai-office-developer', 'Developer', false]]);
  fs.put('catalog/grit-ai-office-developer', { live: true, price: 149.99 }); clearCatalog();
  o = await call('/licence/offer');
  assert.deepEqual(o.options.map(x => [x.edition, x.price, x.selling]), [['Standard', 59, true], ['Developer', 149.99, true]]);
  fs.put('catalog/grit-ai-office', { live: false }); clearCatalog();
  o = await call('/licence/offer');
  assert.equal(o.selling, false, 'old apps see nothing on sale when Standard is off');
  assert.equal(o.options[1].selling, true);
});

test('the default prices are $49.99 and $149.99', async () => {
  fs.put('catalog/grit-ai-office', { live: true }); fs.put('catalog/grit-ai-office-developer', { live: true }); clearCatalog();
  const o = await call('/licence/offer');
  assert.deepEqual(o.options.map(x => x.price), [49.99, 149.99]);
});

test('buying Developer makes a Developer key, in My Tools, and a refund switches it off', async () => {
  fs.put('catalog/grit-ai-office-developer', { live: true, price: 149.99 }); clearCatalog();
  const order = await buyOffice('ana', 'grit-ai-office-developer');
  assert.equal(order.amount, 14999);
  const rec = await fs.getDoc(env, `licences/${order.licenceKeys[0]}`);
  assert.equal(rec.edition, 'Developer');
  assert.equal((await L.parseKey(env, rec.key)).editionId, 3, 'the app reads edition 3 as Developer');
  const tool = await fs.getDoc(env, 'users/ana/tools/grit-ai-office-developer');
  assert.equal(tool.licenceKey, rec.key); assert.equal(tool.name, 'GRIT AI Office Developer'); assert.match(tool.plan, /Developer/);
  assert.match(emails[0].htmlContent, /Developer/);
  await worker.fetch(new Request('https://pay.grittech.io/admin/refund', { method: 'POST', headers: { authorization: 'Bearer boss|hello@grittech.io' }, body: JSON.stringify({ order: order.id }) }), env);
  assert.equal((await fs.getDoc(env, 'users/ana/tools/grit-ai-office-developer')).status, 'Refunded');
  assert.equal((await fs.getDoc(env, `licences/${rec.keyId}`)).status, 'revoked');
});

test('Admin can make Developer keys; old Pro keys read as Developer', async () => {
  const { key } = (await admin({ action: 'make', edition: 'developer' })).keys[0];
  assert.equal((await L.parseKey(env, key)).edition, 'Developer');
  assert.equal((await L.parseKey(env, (await L.makeKey(env, { edition: 'pro' })).key)).edition, 'Developer');
});

test('the readable code: only for a Developer key active on this computer', async () => {
  zipStore.clear(); ghCalls.length = 0;
  const zip = new TextEncoder().encode('PK-fake-zip').buffer;
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    url = String(url);
    if (url.startsWith('https://api.github.com/repos/zahranzarook/GRIT-AI-Office/releases/tags/')) {
      ghCalls.push(['release', init.headers?.authorization]);
      return url.endsWith('/v0.9.7') ? new Response(JSON.stringify({ assets: [{ name: 'GRIT-AI-Office-0.9.7-developer-source.zip', size: 11, url: 'https://api.github.com/repos/x/releases/assets/1' }] })) : new Response('{}', { status: 404 });
    }
    if (url === 'https://api.github.com/repos/x/releases/assets/1') { ghCalls.push(['asset', init.headers?.authorization]); return new Response(null, { status: 302, headers: { location: 'https://objects.example/zip?sig=1' } }); }
    if (url.startsWith('https://objects.example/')) { ghCalls.push(['file', init.headers?.authorization]); return new Response(zip); }
    return real(url, init);
  };
  try {
    const std = (await admin({ action: 'make', edition: 'standard' })).keys[0].key;
    const devKey = (await admin({ action: 'make', edition: 'developer' })).keys[0].key;
    await call('/licence/activate', { body: { key: std, device: dev('1') } });
    let r = await source({ key: std, device: dev('1'), app: '0.9.7' });
    assert.equal(r.status, 403); assert.equal((await r.json()).code, 'not_developer');
    r = await source({ key: devKey, device: dev('2'), app: '0.9.7' });
    assert.equal(r.status, 409, 'not activated yet');
    await call('/licence/activate', { body: { key: devKey, device: dev('2') } });
    r = await source({ key: devKey, device: dev('3'), app: '0.9.7' });
    assert.equal(r.status, 409, 'another computer');
    r = await source({ key: devKey, device: dev('2'), app: '../x' });
    assert.equal(r.status, 400);
    r = await source({ key: devKey, device: dev('2'), app: '0.9.7' });
    assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'application/zip');
    assert.equal(new TextDecoder().decode(await r.arrayBuffer()), 'PK-fake-zip');
    assert.deepEqual(ghCalls, [['release', 'Bearer ro-token'], ['asset', 'Bearer ro-token'], ['file', undefined]], 'the token never goes to the storage link');
    assert.ok(zipStore.has('_office/source/0.9.7.zip'));
    r = await source({ key: devKey, device: dev('2'), app: '0.9.7' });
    assert.equal(r.status, 200); assert.equal(ghCalls.length, 3, 'served from the files bucket the second time');
    r = await source({ key: devKey, device: dev('2'), app: '0.9.8' });
    assert.equal(r.status, 503); assert.equal((await r.json()).code, 'unavailable');
    const { keyId } = await L.parseKey(env, devKey);
    await admin({ action: 'revoke', keyId, reason: 'test' });
    assert.equal((await source({ key: devKey, device: dev('2'), app: '0.9.7' })).status, 403);
  } finally { globalThis.fetch = real; }
});
