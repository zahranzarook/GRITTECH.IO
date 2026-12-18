// Runs the payments server against an in-memory Firestore, a fake Ziina and a fake Brevo.
// node --import ./workers/pay/test/loader.mjs --test workers/pay/test/scenarios.test.mjs
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from './fake-google.js';
import worker, { _test } from '../src/index.js';
import { clearCatalog, DAY } from '../src/access.js';

const env = { SITE: 'https://grittech.io', OWNER_EMAIL: 'hello@grittech.io', FIREBASE_PROJECT_ID: 'p', ZIINA_API_KEY: 'z', BREVO_API_KEY: 'b', DOWNLOAD_SECRET: 's', ZIINA_WEBHOOK_SECRET: 'w', FILES: {} };
const intents = new Map(); const emails = [];
globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  const ok = body => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  if (url.includes('ziina.com/api/payment_intent') && init.method === 'POST') { const id = 'pi_' + (intents.size + 1); const b = JSON.parse(init.body); intents.set(id, { id, status: 'requires_payment_instrument', amount: b.amount }); return ok({ id, redirect_url: 'https://pay.ziina.com/' + id }); }
  if (url.includes('ziina.com/api/payment_intent/')) return ok(intents.get(url.split('/').pop()));
  if (url.includes('ziina.com/api/refund')) return ok({ id: 'r1', status: 'pending' });
  if (url.includes('api.brevo.com/v3/smtp/email')) { emails.push(JSON.parse(init.body)); return ok({}); }
  if (url.includes('api.brevo.com')) return ok({});
  return ok({});
};

const call = (path, { user, body, method = body ? 'POST' : 'GET' } = {}) => worker.fetch(new Request('https://pay.grittech.io' + path, {
  method, headers: { origin: 'https://grittech.io', 'content-type': 'application/json', ...(user ? { authorization: `Bearer ${user}|${user}@mail.com` } : {}) },
  body: body ? JSON.stringify(body) : undefined }), env).then(async r => ({ status: r.status, ...(await r.json().catch(() => ({}))) }));
// Buy: checkout, then Ziina marks it paid, then the success page asks for the order status.
async function buy(user, items) {
  const r = await call('/checkout', { user, body: { items } });
  if (!r.order || r.free) return r;
  const o = await fs.getDoc(env, `orders/${r.order}`);
  intents.get(o.intentId).status = 'completed';
  const s = await call('/order/' + r.order);
  return { ...r, status2: s.status, amount: o.amount };
}
const owns = async (uid, id) => !!(await fs.getDoc(env, `users/${uid}/purchases/${id}`));
const access = user => call('/me/access', { user });
const dl = (user, productId) => call('/download', { user, body: { productId } });

beforeEach(() => {
  fs.reset(); intents.clear(); emails.length = 0; clearCatalog();
  for (const u of ['ana', 'ben', 'cat', 'dev']) fs.put(`users/${u}`, { email: `${u}@mail.com`, name: u });
  fs.put('config/payments', { live: true });
  fs.put('catalog/noob-to-nerd', { live: true }); // opened in Admin
  fs.put('catalog/ember-restaurant', { files: [{ key: 'products/ember/e.zip', name: 'e.zip' }] });
  fs.put('catalog/grit-ui-bundle', { files: [{ key: 'products/ui/u.zip', name: 'u.zip' }] });
});

test('1. new customer buys one website theme at the regular price', async () => {
  const r = await buy('ana', ['ember-restaurant']);
  assert.equal(r.amount, 999); assert.equal(r.status2, 'paid');
  assert.ok(await owns('ana', 'ember-restaurant'));
  assert.equal(emails.length, 1, 'receipt email sent');
});

test('2+3. Founder\'s Pass: $49 for 30 days of unlimited Market downloads, nothing owned', async () => {
  const r = await buy('ana', ['founders-pass']);
  assert.equal(r.amount, 4900);
  const a = await access('ana');
  assert.ok(a.pass); assert.equal(a.prices['ember-restaurant'], 'included'); assert.equal(a.prices['grit-ui-bundle'], 'included');
  assert.equal((await dl('ana', 'ember-restaurant')).status, 200);
  assert.equal((await dl('ana', 'grit-ui-bundle')).status, 200, 'the UI Bundle is part of the pass');
  assert.equal(await owns('ana', 'ember-restaurant'), false, 'access, not ownership');
  const m = await fs.getDoc(env, 'memberships/ana__founders-pass');
  assert.equal(m.kind, 'monthly'); assert.ok(+new Date(m.paidUntil) - Date.now() > 29 * DAY);
});

test('pass in the cart with products it includes: only the pass is charged', async () => {
  const r = await buy('ana', ['ember-restaurant', 'grit-ui-bundle', 'founders-pass']);
  assert.equal(r.amount, 4900);
});

test('4+5+7. new releases come with an active pass; after it ends new downloads need renewal', async () => {
  await buy('ana', ['founders-pass']);
  assert.equal((await dl('ana', 'ember-restaurant')).status, 200);
  const m = await fs.getDoc(env, 'memberships/ana__founders-pass');
  fs.put('memberships/ana__founders-pass', { ...m, paidUntil: new Date(Date.now() - DAY) });
  const d = await dl('ana', 'ember-restaurant');
  assert.equal(d.status, 403); assert.match(d.error, /Renew/);
  assert.equal((await access('ana')).prices['ember-restaurant'], undefined, 'regular price again');
  await buy('ana', ['founders-pass']);
  assert.equal((await dl('ana', 'ember-restaurant')).status, 200, 'renewed');
});

test('UI Bundle: $19 once, owned for good; buying again is not charged', async () => {
  const r = await buy('ben', ['grit-ui-bundle']);
  assert.equal(r.amount, 1900);
  assert.equal(await owns('ben', 'grit-ui-bundle'), true);
  assert.equal((await dl('ben', 'grit-ui-bundle')).status, 200);
  assert.equal((await dl('ben', 'ember-restaurant')).status, 403, 'the bundle is UI only');
  assert.equal(await fs.getDoc(env, 'memberships/ben__grit-ui-bundle'), null, 'no membership, no renewals');
  const again = await call('/checkout', { user: 'ben', body: { items: ['grit-ui-bundle'] } });
  assert.equal(again.owned, true, 'already theirs: not charged twice');
});

test('UI Bundle bought under the old 30-day model: kept for good, even after it lapsed, and no renewal emails', async () => {
  fs.put('memberships/dee__grit-ui-bundle', { uid: 'dee', email: 'dee@x.com', plan: 'grit-ui-bundle', kind: 'monthly', status: 'active', price: 19,
    anchor: new Date(Date.now() - 40 * DAY), paidUntil: new Date(Date.now() + 2 * DAY), lastOrder: 'o-old' });
  fs.put('memberships/eve__grit-ui-bundle', { uid: 'eve', email: 'eve@x.com', plan: 'grit-ui-bundle', kind: 'monthly', status: 'expired', price: 19,
    anchor: new Date(Date.now() - 90 * DAY), paidUntil: new Date(Date.now() - 30 * DAY), lastOrder: 'o-older' });
  fs.put('memberships/fay__grit-ui-bundle', { uid: 'fay', plan: 'grit-ui-bundle', kind: 'monthly', status: 'refunded', paidUntil: new Date(Date.now() - DAY) });
  emails.length = 0; await _test.renewals(env);
  assert.equal(emails.length, 0, 'no "time to renew" email for a plan that is one-time now');
  assert.equal((await fs.getDoc(env, 'memberships/eve__grit-ui-bundle')).status, 'expired', 'the renewal job leaves it alone');
  for (const u of ['dee', 'eve']) {
    assert.equal((await dl(u, 'grit-ui-bundle')).status, 200, u + ' keeps the bundle');
    assert.equal(await owns(u, 'grit-ui-bundle'), true, u + ' now owns it');
    const p = await fs.getDoc(env, `users/${u}/purchases/grit-ui-bundle`);
    assert.equal(p.source, 'monthly-to-lifetime'); assert.equal(p.licence, 'Commercial');
  }
  assert.equal((await dl('fay', 'grit-ui-bundle')).status, 403, 'a refunded buyer does not');
  assert.equal((await fs.getDoc(env, 'memberships/dee__grit-ui-bundle')).status, 'ended');
});

test('older lifetime passes keep the products they included', async () => {
  fs.put('memberships/cat__founders-pass', { uid: 'cat', plan: 'founders-pass', kind: 'pass', status: 'active', products: ['ember-restaurant'] });
  fs.put('users/cat/purchases/ember-restaurant', { title: 'Ember', source: 'founders-pass' });
  const a = await access('cat');
  assert.equal(a.pass, null); assert.equal(a.prices['ember-restaurant'], 'owned'); assert.equal(a.prices['velo-drive'], undefined);
  assert.equal((await dl('cat', 'ember-restaurant')).status, 200);
});

test('6+20. non-pass customer sees and pays the regular price; prices never come from the browser', async () => {
  assert.equal((await access('ben')).prices['velo-drive'], undefined);
  const r = await call('/checkout', { user: 'ben', body: { items: ['velo-drive'], price: 0.01 } });
  assert.equal((await fs.getDoc(env, `orders/${r.order}`)).amount, 999);
});

test('admin can take a product out of the pass', async () => {
  await buy('ana', ['founders-pass']);
  fs.put('catalog/velo-drive', { pass: false }); clearCatalog();
  assert.equal((await access('ana')).prices['velo-drive'], undefined);
});

test('8+9+10. Noob to Nerd: 5 themes + 5 UI per cycle, unique unlocks, re-downloads are free', async () => {
  const r = await buy('ben', ['noob-to-nerd']);
  assert.equal(r.amount, 1500);
  let a = await access('ben');
  assert.deepEqual([a.allowance.themes, a.allowance.ui], [{ used: 0, limit: 5 }, { used: 0, limit: 5 }]);
  assert.equal((await call('/unlock', { user: 'ben', body: { productId: 'ember-restaurant' } })).ok, true);
  assert.equal((await call('/unlock', { user: 'ben', body: { productId: 'ember-restaurant' } })).already, true);
  for (let i = 0; i < 3; i++) assert.equal((await dl('ben', 'ember-restaurant')).status, 200);
  a = await access('ben');
  assert.equal(a.allowance.themes.used, 1, 'one unlock, many downloads');
  assert.equal((await call('/unlock', { user: 'ben', body: { productId: 'grit-ui-bundle' } })).ok, true);
  assert.equal((await access('ben')).allowance.ui.used, 1);
  assert.equal((await call('/unlock', { user: 'ben', body: { productId: 'bite-food-app' } })).status, 400, 'app themes are not in the allowance');
});

test('limit: the 6th theme in a cycle is refused, also when clicked in parallel', async () => {
  await buy('ben', ['noob-to-nerd']);
  // Five extra published themes for the test.
  const ids = ['ember-restaurant', 'atlas-travel', 'haven-estates', 'velo-drive'];
  for (const id of ['nexus-saas-theme', 'lacquerie-nail-salon']) { fs.put(`catalog/${id}`, { files: [{ key: 'k', name: 'f' }] }); ids.push(id); }
  clearCatalog();
  const res = await Promise.all(ids.map(productId => call('/unlock', { user: 'ben', body: { productId } })));
  assert.equal(res.filter(r => r.ok).length, 5);
  assert.equal(res.filter(r => r.status === 409).length, 1);
  assert.equal((await access('ben')).allowance.themes.used, 5);
});

test('11. allowance resets every 30 days, no rollover', async () => {
  await buy('ben', ['noob-to-nerd']);
  await call('/unlock', { user: 'ben', body: { productId: 'ember-restaurant' } });
  // Renew early, then move the membership 31 days back in time.
  await buy('ben', ['noob-to-nerd']);
  const m = await fs.getDoc(env, 'memberships/ben__noob-to-nerd');
  assert.ok(+new Date(m.paidUntil) - Date.now() > 59 * DAY, 'renewing early adds 30 days');
  m.anchor = new Date(+new Date(m.anchor) - 31 * DAY); fs.put('memberships/ben__noob-to-nerd', m);
  const a = await access('ben');
  assert.equal(a.allowance.themes.used, 0, 'new cycle starts at 0');
  assert.ok(a.unlocked.includes('ember-restaurant'), 'earlier unlocks stay available while paid');
});

test('12. cancelled / ended membership: no more unlocks, unlocked files stop', async () => {
  await buy('ben', ['noob-to-nerd']);
  await call('/unlock', { user: 'ben', body: { productId: 'ember-restaurant' } });
  assert.equal((await call('/plan/cancel', { user: 'ben', body: { plan: 'noob-to-nerd' } })).status, 'cancelled');
  assert.equal((await dl('ben', 'ember-restaurant')).status, 200, 'cancelled = still paid until the end date');
  const m = await fs.getDoc(env, 'memberships/ben__noob-to-nerd'); m.paidUntil = new Date(Date.now() - 1000); fs.put('memberships/ben__noob-to-nerd', m);
  assert.equal((await dl('ben', 'ember-restaurant')).status, 403);
  assert.equal((await call('/unlock', { user: 'ben', body: { productId: 'atlas-travel' } })).status, 403);
  assert.equal((await access('ben')).allowance, null);
});

test('13. paid courses stay after the membership ends', async () => {
  fs.put('users/ben/enrollments/ai-agents', { title: 'Build Your First AI Agent', orderId: 'X' });
  await buy('ben', ['noob-to-nerd']);
  const m = await fs.getDoc(env, 'memberships/ben__noob-to-nerd'); m.paidUntil = new Date(Date.now() - 1000); fs.put('memberships/ben__noob-to-nerd', m);
  await _test.renewals(env);
  assert.equal((await fs.getDoc(env, 'memberships/ben__noob-to-nerd')).status, 'expired');
  assert.ok(await fs.getDoc(env, 'users/ben/enrollments/ai-agents'));
});

test('14. a customer cannot download another customer\'s products', async () => {
  await buy('ana', ['ember-restaurant']);
  assert.equal((await dl('cat', 'ember-restaurant')).status, 403);
  assert.equal((await dl(undefined, 'ember-restaurant')).status, 401);
});

test('15. failed payment grants nothing; visiting the success page is not enough', async () => {
  const r = await call('/checkout', { user: 'ana', body: { items: ['ember-restaurant'] } });
  const o = await fs.getDoc(env, `orders/${r.order}`); intents.get(o.intentId).status = 'failed';
  await call('/order/' + r.order);
  assert.equal(await owns('ana', 'ember-restaurant'), false);
  const r2 = await call('/checkout', { user: 'ana', body: { items: ['ember-restaurant'] } });
  await call('/order/' + r2.order); // still pending at Ziina
  assert.equal(await owns('ana', 'ember-restaurant'), false);
});

test('16. duplicate confirmations (webhook + success page) never double-grant or double-extend', async () => {
  const r = await call('/checkout', { user: 'ben', body: { items: ['noob-to-nerd'] } });
  const o = await fs.getDoc(env, `orders/${r.order}`); intents.get(o.intentId).status = 'completed';
  await Promise.all([call('/order/' + r.order), call('/order/' + r.order), _test.fulfil(env, o)]);
  await call('/order/' + r.order);
  const m = await fs.getDoc(env, 'memberships/ben__noob-to-nerd');
  assert.ok(+new Date(m.paidUntil) - Date.now() < 31 * DAY, 'extended once');
  assert.equal(m.orders.length, 1);
});

test('17. purchases follow the account, not the device', async () => {
  await buy('ana', ['ember-restaurant']);
  assert.equal((await access('ana')).prices['ember-restaurant'], 'owned');
  assert.equal((await dl('ana', 'ember-restaurant')).status, 200);
});

test('18. full refund removes what that order gave, and nothing else', async () => {
  await buy('ana', ['ember-restaurant']);
  await buy('ana', ['founders-pass']);
  const passOrder = (await fs.query(env, 'orders', [['uid', 'EQUAL', 'ana']])).find(o => o.items[0].id === 'founders-pass');
  await _test.revokeOrder(env, passOrder);
  assert.ok(await owns('ana', 'ember-restaurant'), 'bought separately: kept');
  assert.equal((await dl('ana', 'atlas-travel')).status, 403, 'pass access removed');
  assert.equal((await access('ana')).pass, null);
});

test('19. unpublished or removed product stays downloadable for owners only', async () => {
  await buy('ana', ['ember-restaurant']);
  fs.put('catalog/ember-restaurant', { hidden: true, files: [{ key: 'products/ember/e.zip', name: 'e.zip' }] }); clearCatalog();
  assert.equal((await dl('ana', 'ember-restaurant')).status, 200);
  assert.equal((await call('/checkout', { user: 'ben', body: { items: ['ember-restaurant'] } })).status, 400, 'no longer for sale');
  // Removed from the catalogue file entirely, files still stored:
  fs.put('catalog/old-theme', { title: 'Old theme', files: [{ key: 'k', name: 'f' }] }); clearCatalog();
  fs.put('users/ana/purchases/old-theme', { title: 'Old theme', orderId: 'X' });
  assert.equal((await dl('ana', 'old-theme')).status, 200);
  assert.equal((await dl('ben', 'old-theme')).status, 403);
});

test('suspended accounts cannot check out, download or unlock', async () => {
  await buy('ana', ['ember-restaurant']);
  fs.put('users/ana', { email: 'ana@mail.com', suspended: true });
  assert.equal((await call('/checkout', { user: 'ana', body: { items: ['atlas-travel'] } })).status, 403);
  assert.equal((await dl('ana', 'ember-restaurant')).status, 403);
});

test('Grit Studio apps: not sold before files, $7.99 each, not in the pass, all 44 unlocks every app', async () => {
  await buy('ana', ['founders-pass']);
  assert.equal((await call('/checkout', { user: 'ana', body: { items: ['gritphoto'] } })).status, 400, 'no installers yet');
  assert.equal((await call('/checkout', { user: 'ana', body: { items: ['grit-studio-complete'] } })).status, 400, 'bundle waits for every app');
  fs.put('catalog/gritphoto', { files: [{ key: 'products/gritphoto/GritPhoto.dmg', name: 'GritPhoto.dmg' }] }); clearCatalog();
  const r = await buy('ana', ['gritphoto']);
  assert.equal(r.amount, 799, 'the pass does not cover Grit Studio');
  assert.equal((await dl('ana', 'gritphoto')).status, 200);
  assert.equal((await dl('ana', 'gritraw')).status, 403);
  fs.put('catalog/grit-studio-complete', { live: true }); clearCatalog();
  const all = await buy('ben', ['grit-studio-complete']);
  assert.equal(all.amount, 14999);
  const list = await dl('ben', 'grit-studio-complete');
  assert.equal(list.apps.length, 44);
  assert.equal(list.apps.find(x => x.id === 'gritphoto').ready, true);
  assert.equal((await dl('ben', 'gritphoto')).status, 200, 'the bundle owns each app');
  assert.equal((await dl('ben', 'gritraw')).status, 404, 'owned, files still being prepared');
});

test('release workflow: needs its token, lists each app\'s R2 files and puts the app on sale', async () => {
  const objects = [{ key: 'products/gritraw/GritRaw-macOS.dmg', size: 52428800, uploaded: new Date() }, { key: 'products/gritraw/GritRaw-Source.zip', size: 2048 }];
  env.FILES.list = async ({ prefix }) => ({ objects: objects.filter(o => o.key.startsWith(prefix)) });
  const sync = token => worker.fetch(new Request('https://pay.grittech.io/release/sync', { method: 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ versions: { gritraw: '0.59.0' } }) }), env);
  assert.equal((await sync()).status, 403, 'no token');
  env.RELEASE_TOKEN = 'rel-secret';
  assert.equal((await sync('wrong')).status, 403);
  const r = await (await sync('rel-secret')).json();
  assert.equal(r.files.gritraw, 2); assert.equal(r.files.gritphoto, 0);
  const doc = await fs.getDoc(env, 'catalog/gritraw');
  assert.deepEqual(doc.files.map(f => f.name), ['GritRaw-macOS.dmg', 'GritRaw-Source.zip']);
  assert.equal(doc.files.find(f => f.name.endsWith('.dmg')).size, '50.0 MB');
  assert.equal(doc.version, '0.59.0');
  assert.equal((await buy('ana', ['gritraw'])).amount, 799, 'on sale once its files are listed');
  delete env.RELEASE_TOKEN; delete env.FILES.list;
});

test('renewal reminder is emailed once, 3 days before the end', async () => {
  await buy('ben', ['noob-to-nerd']); emails.length = 0;
  const m = await fs.getDoc(env, 'memberships/ben__noob-to-nerd'); m.paidUntil = new Date(Date.now() + 2 * DAY); fs.put('memberships/ben__noob-to-nerd', m);
  await _test.renewals(env); await _test.renewals(env);
  assert.equal(emails.length, 1);
  assert.match(emails[0].htmlContent, /pricing\/\?renew=noob-to-nerd/);
});

// ---- Academy score card sharing ----------------------------------------------------------------
test('share: only after finishing the program; valid image; page has the card as its preview', async () => {
  const store = new Map();
  env.FILES.put = async (k, body, opts) => store.set(k, { body, ...opts });
  env.FILES.get = async k => { const o = store.get(k); return o && { body: o.body, httpMetadata: o.httpMetadata, customMetadata: o.customMetadata, etag: 'e1', httpEtag: '"e1"' }; };
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
  const up = user => worker.fetch(new Request('https://pay.grittech.io/share?program=understanding-ai', { method: 'POST', headers: { origin: 'https://grittech.io', 'content-type': 'image/png', authorization: `Bearer ${user}|${user}@mail.com` }, body: png }), env);
  assert.equal((await up('ana')).status, 403);
  fs.put('users/ana/learning/progress', { json: JSON.stringify({ courses: { 'understanding-ai': { completedAt: 1 } } }) });
  const ok = await up('ana'); const j = await ok.json();
  assert.equal(ok.status, 200);
  assert.match(j.url, /^https:\/\/pay\.grittech\.io\/s\/[a-f0-9]{16}$/);
  assert.equal((await (await up('ana')).json()).url, j.url); // re-share replaces the same card
  const bad = await worker.fetch(new Request('https://pay.grittech.io/share?program=understanding-ai', { method: 'POST', headers: { authorization: 'Bearer ana|ana@mail.com' }, body: 'not an image' }), env);
  assert.equal(bad.status, 400);
  const page = await worker.fetch(new Request(j.url), env); const html = await page.text();
  assert.match(html, /property="og:image" content="https:\/\/pay\.grittech\.io\/s\/[a-f0-9]{16}\.png/);
  assert.match(html, /twitter:card" content="summary_large_image"/);
  assert.doesNotMatch(html, /Academy/);
  assert.match(html, /url=https:\/\/grittech\.io\/learn\//);
  const img = await worker.fetch(new Request(j.url + '.png'), env);
  assert.equal(img.headers.get('content-type'), 'image/png');
  assert.equal((await worker.fetch(new Request('https://pay.grittech.io/s/../../x'), env)).status, 404);
});

test('AI skills: not sold until files are uploaded, then $4.99 per collection and $19.99 for all', async () => {
  const early = await call('/checkout', { user: 'ana', body: { items: ['ai-skills-real-estate'] } });
  assert.equal(early.status, 400, 'placeholder without files cannot be bought');
  fs.put('catalog/ai-skills-real-estate', { files: [{ key: 'products/skills/re.zip', name: 're.zip' }] });
  fs.put('catalog/ai-skills-complete', { files: [{ key: 'products/skills/all.zip', name: 'all.zip' }] });
  clearCatalog();
  const one = await buy('ana', ['ai-skills-real-estate']);
  assert.equal(one.amount, 499); assert.ok(await owns('ana', 'ai-skills-real-estate'));
  const all = await buy('ben', ['ai-skills-complete']);
  assert.equal(all.amount, 1999); assert.ok(await owns('ben', 'ai-skills-complete'));
});

test('AI skills are part of the Founder\'s Pass', async () => {
  fs.put('catalog/ai-skills-complete', { files: [{ key: 'products/skills/all.zip', name: 'all.zip' }] });
  clearCatalog();
  await buy('cat', ['founders-pass']);
  const a = await access('cat');
  assert.equal(a.prices['ai-skills-complete'], 'included');
});

test('paid program: $9.99 through Ziina enrols for life; buying again charges nothing', async () => {
  const r = await buy('cat', ['running-business-with-ai']);
  assert.equal(r.amount, 999); assert.equal(r.status2, 'paid');
  assert.ok(await fs.getDoc(env, 'users/cat/enrollments/running-business-with-ai'));
  assert.deepEqual((await access('cat')).courses, ['running-business-with-ai']);
  const again = await call('/checkout', { user: 'cat', body: { items: ['running-business-with-ai'] } });
  assert.equal(again.owned, true, 'already owned: no second payment');
});

test('paid program in a cart with a theme: one Ziina payment for both', async () => {
  const r = await buy('dev', ['running-business-with-ai', 'ember-restaurant']);
  assert.equal(r.amount, 999 + 999); assert.equal(r.status2, 'paid');
  assert.ok(await fs.getDoc(env, 'users/dev/enrollments/running-business-with-ai'));
  assert.ok(await owns('dev', 'ember-restaurant'));
});

test('unverified email: no checkout, downloads, unlocks, access or marketing sign-up', async () => {
  const u = 'eve-unverified';
  for (const [path, body] of [['/checkout', { items: ['ember-restaurant'] }], ['/download', { productId: 'ember-restaurant' }],
    ['/unlock', { productId: 'ember-restaurant' }], ['/me/access'], ['/marketing/consent', { consent: true }]]) {
    const r = await call(path, { user: u, body });
    assert.equal(r.status, 403, path); assert.equal(r.code, 'unverified', path);
  }
});

test('verification email: sent via Brevo for unverified members, once a minute', async () => {
  const before = emails.length;
  const r = await call('/auth/verify-email', { user: 'vic-unverified', body: {} });
  assert.equal(r.status, 200); assert.equal(emails.length, before + 1);
  assert.equal((await call('/auth/verify-email', { user: 'vic-unverified', body: {} })).status, 429);
  assert.equal((await call('/auth/verify-email', { user: 'ana', body: {} })).verified, true);
});

test('public downloads: dl.grittech.io and /dl/ serve only R2 public/ files', async () => {
  const store = new Map([['public/binaries/releases/download/ffmpeg-7/ff.tar.gz', 'BIN'], ['products/gritcut/GritCut-Source.zip', 'PAID'], ['public/studio/raw/gritslides/addins/index.json', '{}']]);
  const obj = k => store.has(k) && { body: store.get(k), size: store.get(k).length, httpEtag: '"e"' };
  env.FILES.get = async k => obj(k); env.FILES.head = async k => obj(k);
  const get = (u, method = 'GET') => worker.fetch(new Request(u, { method }), env);
  let r = await get('https://dl.grittech.io/binaries/releases/download/ffmpeg-7/ff.tar.gz');
  assert.equal(r.status, 200); assert.equal(await r.text(), 'BIN'); assert.equal(r.headers.get('content-type'), 'application/gzip');
  r = await get('https://pay.grittech.io/dl/studio/raw/gritslides/addins/index.json');
  assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'application/json');
  assert.equal((await get('https://dl.grittech.io/../products/gritcut/GritCut-Source.zip')).status, 404);
  assert.equal((await get('https://dl.grittech.io/%2e%2e/products/gritcut/GritCut-Source.zip')).status, 404);
  assert.equal((await get('https://pay.grittech.io/dl/products/gritcut/GritCut-Source.zip')).status, 404);
  assert.equal((await get('https://dl.grittech.io/binaries/releases/download/ffmpeg-7/ff.tar.gz', 'POST')).status, 405);
  delete env.FILES.get; delete env.FILES.head;
});

// ---- Catalog cache (site prices without a Firestore read per visitor) -------------------------------------------
test('catalog: the site reads a cached copy; an Admin save refreshes it', async () => {
  const store = new Map();
  env.FILES.put = async (k, body, opts) => store.set(k, { body, ...opts });
  env.FILES.get = async k => { const o = store.get(k); return o && { body: o.body, customMetadata: o.customMetadata }; };
  const site = async () => (await (await worker.fetch(new Request('https://pay.grittech.io/catalog', { headers: { origin: 'https://grittech.io' } }), env)).json());
  fs.put('catalog/grit-ai-office', { price: 39.99 });
  clearCatalog();
  assert.equal((await site()).find(d => d.id === 'grit-ai-office').price, 39.99);
  assert.ok(store.has('cache/catalog.json'), 'saved copy written to R2');
  fs.put('catalog/grit-ai-office', { price: 44.99 });
  assert.equal((await site()).find(d => d.id === 'grit-ai-office').price, 39.99, 'no new Firestore read per visitor');
  assert.equal((await call('/admin/catalog-refresh', { user: 'staff@grittech.io', method: 'POST' })).status, 403, 'not staff');
  const r = await worker.fetch(new Request('https://pay.grittech.io/admin/catalog-refresh', { method: 'POST', headers: { origin: 'https://grittech.io', authorization: 'Bearer z|zahran@grittech.io' } }), env);
  assert.equal(r.status, 200);
  assert.equal((await site()).find(d => d.id === 'grit-ai-office').price, 44.99, 'Admin save shows straight away');
  delete env.FILES.put; delete env.FILES.get;
});
