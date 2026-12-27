// Dead Ceylon beta sign-ups (the site's /dead-ceylon/ page). Every address is confirmed with a 6-digit code first, so nobody
// can register somebody else's email.
//   POST /beta/code   { email, platform, ... }        emails the code
//   POST /beta/join   { email, code, platform, ... }  checks it, then saves the tester and sends the two emails
// Saved in leads/ as beta-<platform>-<hash of the email>, so registering twice for a platform updates one entry.
// `verified: true` can only be written here: firestore.rules refuse that field from a browser.
// Codes live in betaCodes/<hash of the email>: only a hash of the code, valid for 30 minutes, 6 tries.
import { getDoc, setDoc } from './google.js';
import { sendEmail, emailHtml, upsertContact, listByName, emailsLeft } from './brevo.js';

export const PLATFORMS = { android: ['Android', 'Android'], ios: ['iOS', 'iPhone'], macos: ['macOS', 'Mac'], pc: ['PC', 'PC'] };
const MIN = 60e3, VALID = 30 * MIN, WAIT = 45e3, PER_HOUR = 5, TRIES = 6, PER_IP_HOUR = 40;
// Brevo's free plan sends 300 emails a day for the whole site. Order receipts and account emails come first:
// below these numbers we stop the extra emails, then the codes.
const KEEP = { thanks: 120, owner: 80, code: 40 };

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
// Emails are hashed with the project's name only, so the ids stay the same if a key is replaced. Codes also use a secret.
async function hash(env, s, secret = '') {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.FIREBASE_PROJECT_ID + secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
}
const newCode = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0');

function read(b) {
  const email = text(b.email, 200).toLowerCase(), p = Object.hasOwn(PLATFORMS, b.platform) ? b.platform : '';
  const error = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? 'Please enter a full email address.' : !p ? 'Please choose a platform.' : !text(b.name, 80) ? 'Please enter your name.' : b.adult !== true ? 'The beta is for adults only.' : '';
  return { error, email, p, name: text(b.name, 80), device: text(b.device, 200), channel: text(b.channel, 180) };
}

// Saves the tester. Returns true when this email was not on this platform's confirmed list before.
async function save(env, t, verified) {
  const id = `beta-${t.p}-${(await hash(env, t.email)).slice(0, 32)}`, old = await getDoc(env, `leads/${id}`);
  if (!verified && old?.verified) return false;
  await setDoc(env, `leads/${id}`, {
    kind: 'waitlist', topic: `Dead Ceylon beta: ${PLATFORMS[t.p][0]}`, email: t.email, name: t.name, page: '/dead-ceylon/', verified,
    ...(t.device ? { need: t.device } : {}), ...(t.channel ? { details: `Channel: ${t.channel}` } : {}),
    ...(old ? { updatedAt: new Date() } : { createdAt: new Date() }), ...(verified && !old?.verified ? { verifiedAt: new Date() } : {}),
  }, { merge: true });
  return !old?.verified;
}

async function code(req, env, b, { json, fail }) {
  const t = read(b);
  if (t.error) return fail(req, t.error);
  const now = Date.now(), path = `betaCodes/${await hash(env, t.email)}`;
  const ipPath = `betaCodes/ip-${(await hash(env, (req.headers.get('cf-connecting-ip') || 'none') + new Date(now).toISOString().slice(0, 13))).slice(0, 32)}`;
  const [doc, ip] = await Promise.all([getDoc(env, path), getDoc(env, ipPath)]);
  const sent = (doc?.sent || []).filter(x => now - x < 60 * MIN);
  if (sent.length && now - sent.at(-1) < WAIT) return json(req, { ok: true, sent: true }); // a code is already on its way
  if (sent.length >= PER_HOUR || (ip?.count || 0) >= PER_IP_HOUR) return fail(req, 'That is a lot of codes. Please try again in an hour.', 429);

  // No email to spare today: keep the sign-up as "not confirmed" instead of losing it.
  const later = async () => { await save(env, t, false); return json(req, { ok: true, later: true }); };
  if (await emailsLeft(env).catch(() => 0) < KEEP.code) return later();
  const c = newCode();
  await setDoc(env, path, { code: await hash(env, `${t.email}|${c}`, env.BREVO_API_KEY), expiresAt: now + VALID, tries: 0, sent: [...sent, now] });
  await setDoc(env, ipPath, { count: (ip?.count || 0) + 1, at: new Date() });
  try {
    await sendEmail(env, { to: t.email, subject: `${c} is your Dead Ceylon beta code`, html: emailHtml({
      title: 'Confirm your email', lines: ['Enter this code on the Dead Ceylon page to join the beta:',
        `<span style="display:inline-block;font-size:34px;font-weight:800;letter-spacing:8px;color:#FFFFFF">${c}</span>`,
        'It works for 30 minutes. If you did not ask for it, ignore this email and nothing happens.'] }) });
  } catch (e) { console.error('beta code email', e.message); return later(); }
  return json(req, { ok: true, sent: true });
}

async function join(req, env, b, { json, fail }) {
  const t = read(b);
  if (t.error) return fail(req, t.error);
  const path = `betaCodes/${await hash(env, t.email)}`, doc = await getDoc(env, path), now = Date.now();
  if (!doc?.code || now > doc.expiresAt || doc.tries >= TRIES) return json(req, { error: 'This code has run out. Ask for a new one.', code: 'expired' }, 410);
  // Count the try before checking it. The precondition makes parallel guesses fail instead of sharing one try.
  try { await setDoc(env, path, { tries: doc.tries + 1 }, { merge: true, precondition: { updateTime: doc.updateTime } }); } catch { return fail(req, 'Please try that again.', 409); }
  if (await hash(env, `${t.email}|${String(b.code || '').replace(/\D/g, '')}`, env.BREVO_API_KEY) !== doc.code) return json(req, { error: 'That code is not right. Check the newest email from us.', code: 'wrong' }, 400);
  await setDoc(env, path, { tries: 0 }, { merge: true }); // right code: it also works for their other devices until it runs out

  const isNew = await save(env, t, true);
  const [list, label] = PLATFORMS[t.p], topic = `Dead Ceylon beta: ${list}`;
  const left = isNew ? await emailsLeft(env).catch(() => 0) : 0;
  const log = what => e => console.error(`beta ${what}`, e.message);
  await Promise.all([
    listByName(env, topic).then(id => id && upsertContact(env, t.email, { name: t.name, listIds: [id] })).catch(log('brevo list')),
    left >= KEEP.owner && sendEmail(env, { to: env.OWNER_EMAIL, name: 'GRIT', subject: `${topic} tester: ${t.name}`, html: emailHtml({
      title: `New ${label} beta tester`, button: 'Open Admin', url: `${env.SITE}/admin/`,
      lines: [['Name', t.name], ['Email', t.email], ['Platform', list], ['Device', t.device || 'Not given'], ['Channel', t.channel || 'Not given']].map(([k, v]) => `<b>${k}:</b> ${esc(v)}`) }) }).catch(log('owner email')),
    left >= KEEP.thanks && sendEmail(env, { to: t.email, name: t.name, subject: `You are on the Dead Ceylon ${label} list`, html: emailHtml({
      title: `You are on the ${label} list`, button: 'Share the beta', url: `${env.SITE}/dead-ceylon/`,
      lines: ['Your email is confirmed. We open the beta in groups and write to this address when yours is ready.',
        'When you are in, you can stream it, record it and post it. Say it is a beta and mark it 18+.',
        'Changed your mind? Reply to this email and we take you off the list.'] }) }).catch(log('thanks email')),
  ]);
  return json(req, { ok: true });
}

export async function betaApi(req, env, path, helpers) {
  const b = await req.json().catch(() => null) || {};
  if (b.website) return helpers.json(req, { ok: true, sent: true }); // bots fill the hidden field
  if (path === '/beta/code') return code(req, env, b, helpers);
  if (path === '/beta/join') return join(req, env, b, helpers);
  return helpers.fail(req, 'Not found.', 404);
}
