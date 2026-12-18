// GRIT AI Office product keys: made here when someone pays, checked here when the app activates.
//
// A key is a small record signed with GRIT's Ed25519 key (the same format the app and
// packaging/keys/grit_keys.py in the GRIT-AI-Office repo use):
//   GRIT-XXXXX-XXXXX-… = Crockford base32 of [version, edition, max major, issued day, expires day, key id (4 bytes)] + signature
// The private key is the LICENCE_SIGNING_KEY secret (64 hex characters). It never leaves this server.
//
// Firestore licences/{keyId} (written only by this server, read by staff in Admin):
//   { key, keyId, edition, maxMajor, expires, issuedAt, source: purchase | admin | import | first-use,
//     status: unused | active | released | revoked, orderId, uid, email, name, note,
//     device: { id, name, os, app, activatedAt, lastSeen }, moves, history: [{ at, what, by }] }
//
// Free trial keys (edition Trial): one per GRIT account (trials/{uid} → keyId), and one free trial per computer:
// trialDevices/{device id} remembers the first trial key a computer used, so a second account can't start another one.
// The device id is the app's anonymous hash of the computer's hardware id (never the hardware id itself).
// The trial's 7 days start when the key is first activated (rec.trialStart); the app then works offline until it ends.
//
// One key = one computer. The first computer that activates a key gets it; another computer is refused
// until the key is released (from the app, or by GRIT in Admin). The app gets a signed "activation" that
// lets it work offline for 30 days; it checks in every few days to renew it.
import { getDoc, setDoc, commit, setW } from './google.js';

const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
// Two paid licences: Standard (the whole office) and Developer (adds developer mode and the readable code). 3 was called Pro before.
export const EDITIONS = { 1: 'Standard', 2: 'Beta', 3: 'Developer', 4: 'Trial' };
const EDITION_ID = { standard: 1, beta: 2, developer: 3, pro: 3, trial: 4 };
export const DEVELOPER = 3;
export const TRIAL_DAYS = 7;
const EPOCH = Date.UTC(2026, 0, 1);
const DAY = 864e5;
const OFFLINE_DAYS = 30;
const PAYLOAD = 11;

const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
const unhex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
const b64u = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export function b32encode(bytes) {
  let n = 0, bits = 0, out = '';
  for (const b of bytes) {
    n = (n << 8) | b; bits += 8;
    while (bits >= 5) { bits -= 5; out += ALPHA[(n >> bits) & 31]; }
    n &= (1 << bits) - 1;
  }
  if (bits) out += ALPHA[(n << (5 - bits)) & 31];
  return out;
}
export function b32decode(text) {
  const t = text.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1');
  let n = 0, bits = 0; const out = [];
  for (const ch of t) {
    const v = ALPHA.indexOf(ch);
    if (v < 0) throw new Error('That isn\'t a GRIT product key.');
    n = (n << 5) | v; bits += 5;
    if (bits >= 8) { bits -= 8; out.push((n >> bits) & 255); }
    n &= (1 << bits) - 1;
  }
  return new Uint8Array(out);
}
const formatKey = raw => { const b = b32encode(raw); return 'GRIT-' + b.match(/.{1,5}/g).join('-'); };
const dayOf = n => new Date(EPOCH + n * DAY).toISOString().slice(0, 10);

// ---------------------------------------------------------------- signing key
let keys = null;
async function signingKeys(env) {
  if (keys?.src === env.LICENCE_SIGNING_KEY) return keys;
  // Accept the 64-character private_key value however it was pasted: bare, in quotes, as
  // "private_key": "...", or the whole signing-key.json file.
  const raw = String(env.LICENCE_SIGNING_KEY || '');
  const seed = (raw.match(/"private_key"\s*:\s*"([0-9a-fA-F]{64})"/)?.[1] || raw.replace(/["'\s]/g, '')).toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(seed)) throw Object.assign(new Error('Product keys aren\'t set up yet (LICENCE_SIGNING_KEY).'), { status: 503 });
  // PKCS#8 wrapper for a raw Ed25519 private key
  const pkcs8 = unhex('302e020100300506032b657004220420' + seed);
  const priv = await crypto.subtle.importKey('pkcs8', pkcs8, { name: 'Ed25519' }, true, ['sign']);
  const jwk = await crypto.subtle.exportKey('jwk', priv);
  const pubRaw = Uint8Array.from(atob(jwk.x.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const pub = await crypto.subtle.importKey('raw', pubRaw, { name: 'Ed25519' }, true, ['verify']);
  // The app only trusts keys made with GRIT's private key; refuse to hand out keys it would reject.
  if (env.LICENCE_PUBLIC_KEY && hex(pubRaw) !== env.LICENCE_PUBLIC_KEY.toLowerCase())
    throw Object.assign(new Error('LICENCE_SIGNING_KEY doesn\'t match the app. Use the "private_key" value from signing-key.json.'), { status: 503 });
  keys = { src: env.LICENCE_SIGNING_KEY, priv, pub, pubHex: hex(pubRaw) };
  return keys;
}
const sign = async (env, bytes) => new Uint8Array(await crypto.subtle.sign({ name: 'Ed25519' }, (await signingKeys(env)).priv, bytes));
export const publicKeyHex = async env => (await signingKeys(env)).pubHex;
// A signed note for another GRIT app. The signature covers `domain` + a newline + the JSON, so a note made
// for one app (e.g. a GRIT Film Studio unlock) can never pass as an AI Office key or activation, or the reverse.
export async function signNote(env, domain, body) {
  const bytes = new TextEncoder().encode(JSON.stringify(body));
  const signed = new TextEncoder().encode(domain + '\n' + JSON.stringify(body));
  return b64u(bytes) + '.' + b64u(await sign(env, signed));
}

// ---------------------------------------------------------------- keys
export async function makeKey(env, { edition = 'standard', maxMajor = 1, days = 0, now = Date.now() } = {}) {
  const ed = EDITION_ID[edition] || Number(edition) || 1;
  const issued = Math.floor((now - EPOCH) / DAY);
  const expires = days ? issued + Number(days) : 0;
  const p = new Uint8Array(PAYLOAD);
  const v = new DataView(p.buffer);
  v.setUint8(0, 1); v.setUint8(1, ed); v.setUint8(2, maxMajor); v.setUint16(3, issued); v.setUint16(5, expires);
  p.set(crypto.getRandomValues(new Uint8Array(4)), 7);
  const raw = new Uint8Array(PAYLOAD + 64);
  raw.set(p); raw.set(await sign(env, p), PAYLOAD);
  const key = formatKey(raw);
  return { key, ...(await parseKey(env, key)) };
}

export async function parseKey(env, key) {
  let body = String(key || '').replace(/[^0-9A-Za-z]/g, '');
  if (/^GRIT/i.test(body)) body = body.slice(4);
  const raw = b32decode(body);
  if (raw.length < PAYLOAD + 64) throw new Error('That key looks too short. Copy the whole key, from GRIT- to the end.');
  const p = raw.slice(0, PAYLOAD), sig = raw.slice(PAYLOAD, PAYLOAD + 64);
  const ok = await crypto.subtle.verify({ name: 'Ed25519' }, (await signingKeys(env)).pub, sig, p);
  if (!ok) throw new Error('That key isn\'t valid. Check you copied all of it.');
  const v = new DataView(p.buffer, p.byteOffset);
  if (v.getUint8(0) !== 1) throw new Error('This key is for a newer version of GRIT AI Office.');
  const ed = v.getUint8(1), expires = v.getUint16(5);
  return { keyId: hex(p.slice(7, 11)).toUpperCase(), edition: EDITIONS[ed] || 'Standard', editionId: ed, maxMajor: v.getUint8(2),
    issued: dayOf(v.getUint16(3)), expires: expires ? dayOf(expires) : '', key: formatKey(raw) };
}

// A signed note the app keeps: this key is active on this computer until `until` (works offline until then).
async function activation(env, rec, deviceId, now = Date.now()) {
  const trial = rec.edition === 'Trial' && rec.trialStart ? +new Date(rec.trialStart) : 0;
  const body = { v: 1, k: rec.keyId, d: deviceId, e: rec.edition, m: rec.maxMajor, x: rec.expires || '', i: new Date(now).toISOString(),
    u: new Date(trial ? trial + (TRIAL_DAYS + 1) * DAY : now + OFFLINE_DAYS * DAY).toISOString(),
    ...(trial ? { t: new Date(trial).toISOString().slice(0, 10), n: TRIAL_DAYS } : {}) };
  const bytes = new TextEncoder().encode(JSON.stringify(body));
  return b64u(bytes) + '.' + b64u(await sign(env, bytes));
}

const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, n);
const hist = (rec, what, by = 'app', now = new Date()) => [...(rec?.history || []), { at: now.toISOString(), what, by }].slice(-40);
export const docPath = keyId => `licences/${keyId}`;

// Make keys and record them (Admin, and every paid order).
export async function issue(env, { edition = 'standard', maxMajor = 1, days = 0, source = 'admin', orderId = '', uid = '', email = '', name = '', note = '', by = '' } = {}) {
  const k = await makeKey(env, { edition, maxMajor, days });
  const now = new Date();
  const rec = { key: k.key, keyId: k.keyId, edition: k.edition, maxMajor: k.maxMajor, expires: k.expires, issuedAt: now, source, status: 'unused',
    orderId, uid, email: clean(email, 200).toLowerCase(), name: clean(name, 120), note: clean(note, 300), moves: 0, history: hist(null, `Made (${source})`, by || source, now) };
  await setDoc(env, docPath(k.keyId), rec, { precondition: { exists: false } });
  return rec;
}

// Keys made outside the server (beta keys, the owner's own key) are added the first time they're seen.
async function record(env, key) {
  const k = await parseKey(env, key);
  const cur = await getDoc(env, docPath(k.keyId));
  if (cur) return cur;
  const rec = { key: k.key, keyId: k.keyId, edition: k.edition, maxMajor: k.maxMajor, expires: k.expires, issuedAt: new Date(), source: 'first-use',
    status: 'unused', moves: 0, history: hist(null, 'Added on first use') };
  await setDoc(env, docPath(k.keyId), rec, { precondition: { exists: false } }).catch(() => {});
  return (await getDoc(env, docPath(k.keyId))) || rec;
}

export async function importKeys(env, text, { note = '', by = '' } = {}) {
  const found = [...new Set(String(text || '').match(/GRIT(?:-[0-9A-Za-z]{1,5}){10,}/g) || [])].slice(0, 500);
  let added = 0, known = 0, bad = 0;
  for (const key of found) {
    try {
      const k = await parseKey(env, key);
      const cur = await getDoc(env, docPath(k.keyId));
      if (cur) { known++; continue; }
      await setDoc(env, docPath(k.keyId), { key: k.key, keyId: k.keyId, edition: k.edition, maxMajor: k.maxMajor, expires: k.expires, issuedAt: new Date(),
        source: 'import', status: 'unused', note: clean(note, 300), moves: 0, history: hist(null, 'Imported', by) });
      added++;
    } catch { bad++; }
  }
  return { added, known, bad };
}

// ---------------------------------------------------------------- app endpoints
const refuse = (msg, code, status = 409) => ({ error: msg, code, status });
const expired = rec => rec.expires && rec.expires < new Date().toISOString().slice(0, 10);

// POST /licence/activate { key, device: { id, name, os }, app }
export async function activate(env, body) {
  const deviceId = clean(body?.device?.id, 80);
  if (!/^[0-9a-f]{16,64}$/.test(deviceId)) return refuse('This computer couldn\'t be identified. Please update GRIT AI Office.', 'device', 400);
  let rec;
  try { rec = await record(env, body?.key); } catch (e) { if (e.status) throw e; return refuse(e.message, 'invalid', 400); }
  if (rec.status === 'revoked') return refuse('This key has been switched off. Please contact hello@grittech.io.', 'revoked', 403);
  if (expired(rec)) return refuse(`This ${rec.edition} key ended on ${rec.expires}.`, 'expired', 403);
  if (rec.status === 'active' && rec.device?.id && rec.device.id !== deviceId)
    return refuse(`This key is already in use on another computer${rec.device.name ? ` (${rec.device.name})` : ''}. Release it there first (Settings › Product key), or contact hello@grittech.io.`, 'in_use', 409);
  const now = new Date();
  if (rec.edition === 'Trial') {  // one free trial per computer, whichever account the key came from
    const seen = await getDoc(env, `trialDevices/${deviceId}`);
    if (seen?.keyId && seen.keyId !== rec.keyId)
      return refuse('This computer has already had its free trial. Buy a product key to keep using GRIT AI Office.', 'trial_used', 403);
    if (rec.trialStart && +now > +new Date(rec.trialStart) + TRIAL_DAYS * DAY)
      return refuse('Your 7-day free trial has ended. Buy a product key to keep using GRIT AI Office.', 'trial_over', 403);
    if (!seen?.keyId) {
      const claimed = await setDoc(env, `trialDevices/${deviceId}`, { keyId: rec.keyId, uid: rec.uid || '', at: now },
        seen ? { merge: true, precondition: { updateTime: seen.updateTime } } : { precondition: { exists: false } }).then(() => true, () => false);
      if (!claimed && (await getDoc(env, `trialDevices/${deviceId}`))?.keyId !== rec.keyId)  // two accounts at the same moment
        return refuse('This computer has already had its free trial. Buy a product key to keep using GRIT AI Office.', 'trial_used', 403);
    }
    if (!rec.trialStart) rec.trialStart = now;
  }
  const same = rec.status === 'active' && rec.device?.id === deviceId;
  const device = { id: deviceId, name: clean(body?.device?.name, 80), os: clean(body?.device?.os, 60), app: clean(body?.app, 20),
    activatedAt: same ? rec.device.activatedAt : now, lastSeen: now };
  const moved = !same && rec.status === 'released';
  await commit(env, [setW(env, docPath(rec.keyId), { status: 'active', device, ...(moved ? { moves: (rec.moves || 0) + 1 } : {}),
    ...(rec.edition === 'Trial' ? { trialStart: rec.trialStart } : {}),
    ...(same ? {} : { history: hist(rec, `Activated on ${device.name || 'a computer'}`) }) }, { merge: true, precondition: { updateTime: rec.updateTime } })]);
  return { ok: true, edition: rec.edition, expires: rec.expires || '', maxMajor: rec.maxMajor, name: rec.name || '', email: rec.email || '',
    activation: await activation(env, rec, deviceId) };
}

// POST /licence/check { key, device: { id }, app }: renews the offline activation, or says why not.
export async function check(env, body) {
  const deviceId = clean(body?.device?.id, 80);
  let k; try { k = await parseKey(env, body?.key); } catch (e) { if (e.status) throw e; return refuse(e.message, 'invalid', 400); }
  const rec = await getDoc(env, docPath(k.keyId));
  if (!rec) return activate(env, body);
  if (rec.status === 'revoked') return refuse('This key has been switched off. Please contact hello@grittech.io.', 'revoked', 403);
  if (expired(rec)) return refuse(`This ${rec.edition} key ended on ${rec.expires}.`, 'expired', 403);
  if (rec.status !== 'active' || rec.device?.id !== deviceId) return refuse('This key isn\'t active on this computer any more.', 'moved', 409);
  if (rec.edition === 'Trial' && rec.trialStart && Date.now() > +new Date(rec.trialStart) + TRIAL_DAYS * DAY)
    return refuse('Your 7-day free trial has ended. Buy a product key to keep using GRIT AI Office.', 'trial_over', 403);
  await setDoc(env, docPath(rec.keyId), { device: { ...rec.device, lastSeen: new Date(), app: clean(body?.app, 20) || rec.device.app || '' } }, { merge: true });
  return { ok: true, edition: rec.edition, expires: rec.expires || '', maxMajor: rec.maxMajor, activation: await activation(env, rec, deviceId) };
}

// POST /licence/source { key, device: { id }, app }: may this computer download the readable code (Developer licence only)?
// Only a Developer key that is active on this computer, not switched off or ended. Returns { ok, version } or a refusal.
export async function sourceAllowed(env, body) {
  const deviceId = clean(body?.device?.id, 80);
  let k; try { k = await parseKey(env, body?.key); } catch (e) { if (e.status) throw e; return refuse(e.message, 'invalid', 400); }
  if (k.editionId !== DEVELOPER) return refuse('Developer mode comes with the GRIT AI Office Developer licence.', 'not_developer', 403);
  const version = clean(body?.app, 20);
  if (!/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(version)) return refuse('Please update GRIT AI Office.', 'version', 400);
  const rec = await getDoc(env, docPath(k.keyId));
  if (rec?.status === 'revoked') return refuse('This key has been switched off. Please contact hello@grittech.io.', 'revoked', 403);
  if (rec && expired(rec)) return refuse(`This ${rec.edition} key ended on ${rec.expires}.`, 'expired', 403);
  if (!rec || rec.status !== 'active' || !deviceId || rec.device?.id !== deviceId) return refuse('Activate your Developer key on this computer first (Settings › Product key).', 'moved', 409);
  return { ok: true, version, keyId: rec.keyId };
}

// POST /licence/release { key, device: { id } }: frees the key so it can move to another computer.
export async function release(env, body) {
  const deviceId = clean(body?.device?.id, 80);
  let k; try { k = await parseKey(env, body?.key); } catch (e) { if (e.status) throw e; return refuse(e.message, 'invalid', 400); }
  const rec = await getDoc(env, docPath(k.keyId));
  if (!rec || rec.status !== 'active' || rec.device?.id !== deviceId) return { ok: true };
  await setDoc(env, docPath(rec.keyId), { status: 'released', lastDevice: rec.device, device: null, history: hist(rec, `Released by ${rec.device?.name || 'the computer'}`) }, { merge: true });
  return { ok: true };
}

// ---------------------------------------------------------------- free trial keys
// The account's trial key: made the first time it's asked for (and emailed then), the same key every time after.
export async function trialKey(env, user, { sendTrialEmail } = {}) {
  const have = await getDoc(env, `trials/${user.uid}`);
  if (have?.keyId) {
    const rec = await getDoc(env, docPath(have.keyId));
    if (rec) return { rec, fresh: false };
  }
  const rec = await issue(env, { edition: 'trial', source: 'trial', uid: user.uid, email: user.email, name: user.name || '', note: 'Free trial key' });
  try {
    await setDoc(env, `trials/${user.uid}`, { keyId: rec.keyId, email: user.email, at: new Date() }, { precondition: { exists: false } });
  } catch {  // asked twice at once: keep the first key
    const first = await getDoc(env, `trials/${user.uid}`);
    if (first?.keyId && first.keyId !== rec.keyId) {
      await setDoc(env, docPath(rec.keyId), { status: 'revoked', revokedBy: 'duplicate trial key', history: hist(rec, 'Switched off (duplicate trial key)') }, { merge: true });
      return { rec: await getDoc(env, docPath(first.keyId)), fresh: false };
    }
  }
  if (sendTrialEmail) await sendTrialEmail(env, rec).catch(e => console.warn('trial email failed', e.message));
  return { rec, fresh: true };
}
export const trialView = rec => {
  const start = rec.trialStart ? new Date(rec.trialStart) : null;
  const ends = start ? new Date(+start + TRIAL_DAYS * DAY) : null;
  return { key: rec.key, keyId: rec.keyId, days: TRIAL_DAYS, keyStatus: rec.status, started: start ? start.toISOString().slice(0, 10) : '',
    ends: ends ? ends.toISOString().slice(0, 10) : '', over: !!ends && Date.now() > +ends };
};

// ---------------------------------------------------------------- admin
// { action: make | import | release | revoke | restore | note | resend, ... }
export async function adminAction(env, body, by, { sendKeyEmail }) {
  const a = body?.action;
  if (a === 'make') {
    const count = Math.max(1, Math.min(100, Number(body.count) || 1));
    const out = [];
    for (let i = 0; i < count; i++) out.push(await issue(env, { edition: body.edition, maxMajor: Number(body.maxMajor) || 1, days: Math.max(0, Math.min(3650, Number(body.days) || 0)),
      source: 'admin', email: body.email, name: body.name, note: body.note, by }));
    if (body.email && body.send && count === 1) await sendKeyEmail(env, out[0]);
    return { ok: true, keys: out.map(r => ({ keyId: r.keyId, key: r.key })) };
  }
  if (a === 'import') return { ok: true, ...(await importKeys(env, body.text, { note: body.note, by })) };
  if (a === 'trial-reset') {  // a computer may start a free trial again (e.g. after a repair): forget which trial it used
    const k = await getDoc(env, docPath(String(body?.keyId || '').toUpperCase()));
    const dev = clean(body?.deviceId || k?.device?.id || k?.lastDevice?.id, 80);
    if (!dev) return refuse('No computer found for this key.', 'missing', 404);
    await setDoc(env, `trialDevices/${dev}`, { keyId: '', resetBy: by, resetAt: new Date() }, { merge: true });
    if (k) await setDoc(env, docPath(k.keyId), { history: hist(k, 'This computer may start a trial again', by) }, { merge: true });
    return { ok: true };
  }
  const rec = await getDoc(env, docPath(String(body?.keyId || '').toUpperCase()));
  if (!rec) return refuse('Key not found.', 'missing', 404);
  const now = new Date();
  if (a === 'release') { await setDoc(env, docPath(rec.keyId), { status: rec.status === 'revoked' ? 'revoked' : 'released', lastDevice: rec.device || null, device: null, history: hist(rec, 'Released in Admin', by, now) }, { merge: true }); return { ok: true }; }
  if (a === 'revoke') { await setDoc(env, docPath(rec.keyId), { status: 'revoked', revokedAt: now, revokedBy: by, history: hist(rec, `Switched off${body.reason ? ': ' + clean(body.reason, 120) : ''}`, by, now) }, { merge: true }); return { ok: true }; }
  if (a === 'restore') { await setDoc(env, docPath(rec.keyId), { status: rec.device?.id ? 'active' : 'unused', revokedAt: null, history: hist(rec, 'Switched back on', by, now) }, { merge: true }); return { ok: true }; }
  if (a === 'note') { await setDoc(env, docPath(rec.keyId), { note: clean(body.note, 300), ...(body.email !== undefined ? { email: clean(body.email, 200).toLowerCase(), name: clean(body.name, 120) } : {}) }, { merge: true }); return { ok: true }; }
  if (a === 'resend') {
    const to = clean(body.email || rec.email, 200).toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return refuse('Add the customer\'s email first.', 'email', 400);
    await sendKeyEmail(env, { ...rec, email: to });
    await setDoc(env, docPath(rec.keyId), { email: to, history: hist(rec, `Key emailed to ${to}`, by, now) }, { merge: true });
    return { ok: true };
  }
  return refuse('Unknown action.', 'action', 400);
}

// Refunds: the key stops working at its next check.
export async function revokeKeys(env, keyIds, why) {
  for (const id of keyIds || []) {
    const rec = await getDoc(env, docPath(id));
    if (rec && rec.status !== 'revoked') await setDoc(env, docPath(id), { status: 'revoked', revokedAt: new Date(), revokedBy: why, history: hist(rec, `Switched off (${why})`, why) }, { merge: true });
  }
}
