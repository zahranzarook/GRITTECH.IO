// Dead Ceylon beta testers: sign-ups, the four lists and the emails.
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
beforeEach(() => { fs.reset(); mails = []; contacts = []; credits = 300; broken = false; });

test('one step: the tester is saved, and owner and tester get an email', async () => {
  assert.equal((await post('/beta/join', me)).ok, true);
  const [l] = leads(); assert.equal(l.topic, 'Dead Ceylon beta: PC'); assert.equal(l.email, 'ann@example.com'); assert.equal(l.need, me.device);
  assert.deepEqual(mails.map(m => m.to[0].email).sort(), ['ann@example.com', 'hello@grittech.io']);
  const owner = mails.find(m => m.to[0].email === 'hello@grittech.io'); assert.match(owner.subject, /beta: PC tester/); assert.doesNotMatch(owner.htmlContent, /Ann <b>/);
  assert.deepEqual(contacts[0].listIds, [53]);
});
test('a second platform is a second entry; the same platform twice stays one, without new emails', async () => {
  await post('/beta/join', me); await post('/beta/join', { ...me, platform: 'android' }); await post('/beta/join', me);
  assert.deepEqual(leads().map(l => l.topic).sort(), ['Dead Ceylon beta: Android', 'Dead Ceylon beta: PC']); assert.equal(mails.length, 4);
});
test('no emails to spare, or Brevo down: the sign-up is still saved', async () => {
  credits = 10; assert.equal((await post('/beta/join', me)).ok, true); assert.equal(leads().length, 1); assert.equal(mails.length, 0);
  fs.reset(); credits = 300; broken = true; assert.equal((await post('/beta/join', me)).ok, true); assert.equal(leads().length, 1);
});
test('bad input, and too many from one network', async () => {
  for (const b of [{ email: 'x' }, { platform: 'toString' }, { name: '' }, { adult: false }]) assert.equal((await post('/beta/join', { ...me, ...b })).status, 400);
  assert.equal(leads().length, 0);
  for (let i = 0; i < 40; i++) await post('/beta/join', { ...me, email: `a${i}@example.com` });
  assert.equal((await post('/beta/join', { ...me, email: 'last@example.com' })).status, 429);
});
