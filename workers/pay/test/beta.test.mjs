// Dead Ceylon beta testers: the email code, the four lists and the emails.
// node --import ./workers/pay/test/loader.mjs --test workers/pay/test/beta.test.mjs
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from './fake-google.js';
import worker from '../src/index.js';

const env = { SITE: 'https://grittech.io', OWNER_EMAIL: 'hello@grittech.io', FIREBASE_PROJECT_ID: 'p', BREVO_API_KEY: 'b', FILES: {} };
let mails = [], contacts = [], credits = 300, broken = false;
globalThis.fetch = async (url, init = {}) => {
  url = String(url); const ok = (b, status = 200) => new Response(JSON.stringify(b), { status });
  if (url.endsWith('/v3/account')) return ok({ plan: [{ type: 'free', credits, creditsType: 'sendLimit' }] });
  if (url.endsWith('/smtp/email')) { if (broken) return ok({}, 500); mails.push(JSON.parse(init.body)); return ok({}); }
  if (url.includes('/contacts/lists?')) return ok({ lists: ['Android', 'iOS', 'macOS', 'PC'].map((p, i) => ({ id: 50 + i, name: `Dead Ceylon beta: ${p}` })) });
  if (url.endsWith('/v3/contacts')) { contacts.push(JSON.parse(init.body)); return ok({}); }
  return ok({});
};
const me = { name: 'Ann <b>', email: 'Ann@Example.com', platform: 'pc', device: 'Graphics card: RTX 3060', adult: true };
const post = (path, body) => worker.fetch(new Request('https://pay.grittech.io' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env).then(async r => ({ status: r.status, ...(await r.json()) }));
const leads = () => [...fs.db.entries()].filter(([k]) => k.startsWith('leads/')).map(([, d]) => d.data);
const lastCode = () => mails.filter(m => /is your Dead Ceylon/.test(m.subject)).at(-1).subject.slice(0, 6);
const age = ms => { for (const [k, d] of fs.db) if (k.startsWith('betaCodes/') && d.data.sent) { d.data.sent = d.data.sent.map(x => x - ms); d.data.expiresAt -= ms; } };
beforeEach(() => { fs.reset(); mails = []; contacts = []; credits = 300; broken = false; });

test('nothing is saved until the code is right; then owner and tester get an email', async () => {
  assert.equal((await post('/beta/code', me)).sent, true);
  assert.equal(mails.length, 1); assert.equal(mails[0].to[0].email, 'ann@example.com'); assert.equal(leads().length, 0);
  const wrong = lastCode() === '000000' ? '111111' : '000000';
  assert.equal((await post('/beta/join', { ...me, code: wrong })).code, 'wrong'); assert.equal(leads().length, 0);
  assert.equal((await post('/beta/join', { ...me, code: lastCode() })).ok, true);
  const [l] = leads(); assert.equal(l.topic, 'Dead Ceylon beta: PC'); assert.equal(l.verified, true); assert.equal(l.email, 'ann@example.com'); assert.equal(l.need, me.device);
  assert.deepEqual(mails.slice(1).map(m => m.to[0].email).sort(), ['ann@example.com', 'hello@grittech.io']);
  const owner = mails.find(m => m.to[0].email === 'hello@grittech.io'); assert.match(owner.subject, /beta: PC tester/); assert.doesNotMatch(owner.htmlContent, /Ann <b>/);
  assert.deepEqual(contacts[0].listIds, [53]);
});
test('the same code adds a second platform; the same platform twice stays one entry', async () => {
  await post('/beta/code', me); const code = lastCode();
  await post('/beta/join', { ...me, code }); await post('/beta/join', { ...me, platform: 'android', code }); await post('/beta/join', { ...me, code });
  assert.deepEqual(leads().map(l => l.topic).sort(), ['Dead Ceylon beta: Android', 'Dead Ceylon beta: PC']); assert.equal(mails.length, 5);
});
test('codes: six tries, 30 minutes, one per 45 seconds, five an hour, not for another email', async () => {
  await post('/beta/code', me); await post('/beta/code', me); assert.equal(mails.length, 1);
  const good = lastCode(), bad = good === '000000' ? '111111' : '000000';
  assert.notEqual((await post('/beta/join', { ...me, email: 'other@example.com', code: good })).ok, true);
  for (let i = 0; i < 6; i++) await post('/beta/join', { ...me, code: bad });
  assert.equal((await post('/beta/join', { ...me, code: good })).code, 'expired');
  for (let i = 0; i < 4; i++) { age(60e3); await post('/beta/code', me); }
  assert.equal(mails.length, 5); age(60e3); assert.equal((await post('/beta/code', me)).status, 429);
  age(31 * 60e3); assert.equal((await post('/beta/join', { ...me, code: lastCode() })).code, 'expired');
});
test('no emails to spare, or Brevo down: the sign-up is kept as not confirmed', async () => {
  credits = 10; assert.equal((await post('/beta/code', me)).later, true); assert.equal(leads()[0].verified, false); assert.equal(mails.length, 0);
  fs.reset(); credits = 300; broken = true; assert.equal((await post('/beta/code', me)).later, true); assert.equal(leads()[0].verified, false);
});
test('bad input; a website filled in by the browser never stops the code', async () => {
  for (const b of [{ email: 'x' }, { platform: 'toString' }, { name: '' }, { adult: false }]) assert.equal((await post('/beta/code', { ...me, ...b })).status, 400);
  assert.equal(mails.length, 0);
  assert.equal((await post('/beta/code', { ...me, website: 'https://example.com' })).sent, true); assert.equal(mails.length, 1);
});
