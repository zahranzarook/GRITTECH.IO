// GRIT payments server (Cloudflare Worker, https://pay.grittech.io).
// Holds every secret: the Ziina API key, the Firebase service account and the signing keys.
// The website never sees them; it only calls the endpoints below.
//
//   GET  /health                     status of the payment setup (no secrets)
//   POST /checkout        (member)   cart -> order -> Ziina payment page (prices are checked here, never trusted from the browser)
//   GET  /order/:id                  order status; also confirms the payment with Ziina, so it works without webhooks
//   POST /webhook                    Ziina events (HMAC + IP checked)
//   GET  /me/access       (member)   owned products, customer prices, pass, plans and allowance
//   POST /unlock          (member)   unlock a product with the Noob to Nerd allowance
//   POST /plan/cancel     (member)   stop / restart renewal reminders for a monthly plan
//   POST /admin/membership           extend or end a member's plan  (owner, manager)
//   POST /admin/suspend              put an account on hold / release it (owner, manager)
//   POST /beta/join                  Dead Ceylon beta testers (src/beta.js)
//   POST /waitlist                   launch interest: Brevo list named after the tag (e.g. "GRIT Office") + Launches
//   POST /share           (member)   store an Academy score card; GET /s/:id share page, /s/:id.png image
//   POST /download        (member)   short-lived link to a file the member owns
//   GET  /file?...                   streams the file (signed link, 15 minutes)
//   POST /admin/refund               refund an order            (owner, manager)
//   POST /admin/payment-link         Ziina link for a service   (owner, manager, sales)
//   PUT  /admin/file/:product        upload a product file      (owner, manager)
//   POST /admin/file/:product        list a file already in R2 at products/:product/<name> (installers over the
//                                    ~100 MB Worker upload limit, put there with `wrangler r2 object put`) (owner, manager)
//   DELETE /admin/file/:product      remove a product file      (owner, manager)
//   GET  dl.grittech.io/<path>       free public files the Grit Studio apps fetch (helper programs, catalogue files),
//   GET  /dl/<path>                  from R2 public/<path>; same answer on both addresses. Paid files are never here.
//   POST /release/sync               Grit Studio release workflow: list each app's files in R2 and put them on sale
//                                    (Authorization: Bearer RELEASE_TOKEN, a Worker secret)
//   POST /admin/grant                give a product to a member (owner, manager)
//   POST /admin/summary              email the summary now      (owner, manager)
//   POST /admin/licence              GRIT AI Office product keys: make, import, release, switch off/on, note, resend (owner, manager)
//   POST /licence/activate|check|release   the GRIT AI Office app: one key = one computer (src/licence.js)
//   POST /film/checkout|unlock, GET /film/done   GRIT Film Studio: unlock all styles, no account (src/film.js)
//   POST /receipts/checkout|unlock, GET /receipts/done   GRIT Receipts Pro for the Android beta, same way (src/film.js)
//   cron                             daily / weekly summary email
import { PRODUCTS, STORE, PLANS, LICENCES } from '../../../src/data.js';
import { STUDIO_BUNDLE } from '../../../src/grit-studio.js';
import { catalog, catalogDocs, refreshCatalog, passSnapshot, inPass, entitlements, priceFor, canDownload, isPaid, cycleOf, ONE_TIME_NOW, PASS, NOOB, DAY, ALLOWANCE_NAMES } from './access.js';
import { getDoc, listDocs, query, commit, setW, incW, setDoc, userFromToken, verifyEmailLink, staffRole, toFields } from './google.js';
import { notify, summaryFields } from './mail.js';
import { saveShare, serveShare } from './share.js';
import { upsertContact, leaveConsumerLists, listByName, sendEmail, emailHtml, LISTS, BOUGHT_LIST } from './brevo.js';
import * as licence from './licence.js';
import { filmApi, receiptsApi } from './film.js';
import { coffeeApi } from './coffee.js';
import { kitApi } from './kit.js';
import { betaApi } from './beta.js';
import { keyOk, listEnquiries, setStatus, sendReply, enquiryDigest } from './enquiries.js';

const ZIINA = 'https://api-v2.ziina.com/api';
const ZIINA_IPS = ['3.29.184.186', '3.29.190.95', '20.233.47.127', '13.202.161.181'];
const ORIGINS = /^https:\/\/((www\.|villagelife\.)?grittech\.io|grittech-io(--[a-z0-9-]+)?\.web\.app|grittech-io\.firebaseapp\.com)$|^http:\/\/localhost:\d+$/;

// ---------------------------------------------------------------- helpers
const dayKey = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(d);
const rand = (n, abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789') => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => abc[b % abc.length]).join('');
const orderId = () => `G${dayKey().slice(2).replace(/-/g, '')}-${rand(8)}`;
const licenceKey = () => `GRIT-${rand(4)}-${rand(4)}-${rand(4)}-${rand(4)}`;
const catName = cat => (cat === 'studio' ? 'Grit Studio' : STORE.find(c => c.cat === cat)?.name || 'Product');
const sizeText = n => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const cents = usd => Math.round(Number(usd) * 100);

function cors(req) {
  const o = req.headers.get('origin') || '';
  return ORIGINS.test(o) ? { 'access-control-allow-origin': o, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', vary: 'origin' } : {};
}
const json = (req, data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...cors(req) } });
const fail = (req, msg, status = 400) => json(req, { error: msg }, status);
const UNVERIFIED = 'Please verify your email first. Open the link we emailed you, then try again.';
// Signed-in AND email verified. Returns [user] or [null, errorResponse].
async function verifiedUser(req, env) {
  const user = await userFromToken(env, req);
  if (!user) return [null, fail(req, 'Please sign in.', 401)];
  if (!user.emailVerified) return [null, json(req, { error: UNVERIFIED, code: 'unverified' }, 403)];
  return [user];
}

async function hmacHex(secret, text) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');
}
const sameHex = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

const config = async (env, name, defaults) => ({ ...defaults, ...((await getDoc(env, `config/${name}`).catch(() => null)) || {}) });

async function ziina(env, path, init = {}) {
  const res = await fetch(ZIINA + path, { ...init, headers: { authorization: `Bearer ${env.ZIINA_API_KEY}`, 'content-type': 'application/json', ...(init.headers || {}) } });
  const text = await res.text(); let j = {}; try { j = JSON.parse(text); } catch { /* */ }
  if (!res.ok) throw new Error(j.message || j.error?.message || `Ziina ${res.status}`);
  return j;
}

// ---------------------------------------------------------------- fulfil (idempotent)
// The order write carries a precondition on its last update time, so if the webhook and the
// success page confirm the same payment at once, only one of them writes.
async function fulfil(env, order, intent) {
  if (order.status === 'paid' || order.status === 'refunded') return order;
  const now = new Date(), day = dayKey(now);
  const cat = await catalog(env);
  const writes = [setW(env, `orders/${order.id}`, { status: 'paid', paidAt: now, ziinaFee: intent?.fee_amount ?? null }, { merge: true, precondition: { updateTime: order.updateTime } })];
  const inc = [[['orders'], 1], [['revenue'], order.amount]];
  if (order.uid) {
    const owned = new Set((await listDocs(env, `users/${order.uid}/purchases`)).map(d => d.id));
    const purchaseW = (pid, p, price, source) => setW(env, `users/${order.uid}/purchases/${pid}`, {
      title: p.title || pid, category: p.category || '', price, licence: 'Commercial', licenceKey: licenceKey(),
      version: p.version || '1.0', purchasedAt: now, invoiceId: order.id, orderId: order.id, source });
    for (const it of order.items) {
      const kind = it.kind || 'product', p = cat[it.id] || {};
      if (kind === 'product') { writes.push(purchaseW(it.id, { ...p, title: it.title, category: it.category || p.category }, it.price / 100, order.kind === 'grant' ? 'grant' : 'purchase')); owned.add(it.id); }
      else if (kind === 'course') writes.push(setW(env, `users/${order.uid}/enrollments/${it.id}`, { title: it.title, progress: 0, purchasedAt: now, orderId: order.id, price: it.price / 100 }));
      else if (kind === 'pass') {
        const snap = order.passSnapshot || passSnapshot(cat);
        const added = snap.filter(pid => !owned.has(pid));
        for (const pid of added) { writes.push(purchaseW(pid, cat[pid] || {}, 0, 'founders-pass')); owned.add(pid); }
        writes.push(setW(env, `memberships/${order.uid}__${PASS}`, { uid: order.uid, email: order.email || '', name: order.name || '', plan: PASS, kind: 'pass',
          status: 'active', orderId: order.id, purchasedAt: now, products: snap, added, price: it.price / 100 }));
      } else if (kind === 'monthly') {
        const pl = PLANS.find(x => x.id === it.id) || { days: cat[it.id]?.days || 30, title: it.title };
        const m = await getDoc(env, `memberships/${order.uid}__${it.id}`);
        const cont = isPaid(m, +now);
        const paidUntil = new Date(+(cont ? new Date(m.paidUntil) : now) + (pl.days || 30) * DAY);
        writes.push(setW(env, `memberships/${order.uid}__${it.id}`, { uid: order.uid, email: order.email || '', name: order.name || '', plan: it.id, kind: 'monthly',
          status: 'active', anchor: cont ? new Date(m.anchor) : now, paidUntil, lastOrder: order.id, orders: [...(m?.orders || []), order.id].slice(-36),
          price: it.price / 100, createdAt: m?.createdAt ? new Date(m.createdAt) : now, updatedAt: now }));
        writes.push(setW(env, `users/${order.uid}/subscriptions/${it.id}`, { name: pl.title, plan: 'Monthly', price: it.price / 100, period: '30 days', renewsAt: paidUntil, status: 'Active' }));
        if (pl.area === 'tools') writes.push(setW(env, `users/${order.uid}/tools/${it.id}`, { name: pl.title, icon: 'i-studio', kind: 'subscription', status: 'Active', plan: 'Monthly', price: it.price / 100, renewsAt: paidUntil }));
      }
      inc.push([['sold', it.id], 1], [['earned', it.id], it.price]);
    }
    writes.push(setW(env, `users/${order.uid}/invoices/${order.id}`, {
      title: order.items.map(i => i.title).join(', '), amount: order.amount / 100, status: order.amount ? 'Paid' : 'Free', paidAt: now, method: order.amount ? 'Ziina' : '—',
    }));
  } else if (order.kind === 'film' || order.kind === 'receipts' || order.kind === 'coffee' || order.kind === 'kit') for (const it of order.items) inc.push([['sold', it.id], 1], [['earned', it.id], it.price]);
  else inc.push([['services'], order.amount]);
  if (order.leadId) writes.push(setW(env, `leads/${order.leadId}`, { status: 'paid', updatedAt: now }, { merge: true }));
  writes.push(incW(env, `events/${day}`, inc));
  try { await commit(env, writes); }
  catch (e) { if (e.code === 'FAILED_PRECONDITION' || e.code === 'ABORTED') return { ...order, status: 'paid' }; throw e; } // already confirmed by the other path
  // GRIT AI Office: one product key per licence bought, made only after the order is safely marked paid.
  const keys = [];
  for (const it of order.items.filter(i => i.kind === 'licence')) {
    try {
      const L = cat[it.id] || {};
      const rec = await licence.issue(env, { edition: L.edition || 'standard', maxMajor: L.maxMajor || 1, source: order.kind === 'grant' ? 'grant' : 'purchase',
        orderId: order.id, uid: order.uid || '', email: order.email || '', name: order.name || '' });
      keys.push(rec);
      if (order.uid) await setDoc(env, `users/${order.uid}/tools/${it.id}`, { name: L.title || 'GRIT AI Office', icon: 'i-office', kind: 'download', status: 'Active',
        plan: `Desktop licence · ${rec.edition}`, version: 'Latest', devices: [0, 1], licenceKey: rec.key, keyId: rec.keyId, orderId: order.id, purchasedAt: now }, { merge: true });
    } catch (e) { console.error('licence issue failed', order.id, e.message); await notify(env, `Product key not made for order ${order.id}`, { Order: order.id, Error: e.message }).catch(() => {}); }
  }
  if (keys.length) await setDoc(env, `orders/${order.id}`, { licenceKeys: keys.map(k => k.keyId) }, { merge: true }).catch(() => {});
  if (keys.length && order.kind === 'grant' && order.email) for (const k of keys) await sendKeyEmail(env, k).catch(e => console.warn('key email failed', e.message));
  if (order.uid && order.email && order.kind !== 'grant') {
    const has = k => order.items.some(i => (i.kind || 'product') === k);
    const lines = [`Thanks${order.name ? ', ' + order.name.split(' ')[0] : ''}! Your payment of $${(order.amount / 100).toFixed(2)} is confirmed (order ${order.id}).`,
      order.items.map(i => `• ${i.title}`).join('<br>'),
      ...(order.items.some(i => i.id === PASS) ? ['Your Founder\'s Pass is active: download anything in GRIT Market for the next 30 days, including everything we add while it\'s active. Files you download keep their commercial licence.'] : []),
      ...(order.items.some(i => i.kind === 'monthly' && i.id !== PASS && cat[i.id]?.cat) ? ['Your access is active for 30 days: download everything in it, including new additions, from My Purchases.'] : []),
      ...(has('monthly') ? ['Access is paid 30 days at a time. We\'ll email you a few days before it ends so you can renew in one click.'] : []),
      ...keys.flatMap(k => keyLines(k))];
    await sendEmail(env, { to: order.email, name: order.name, subject: keys.length ? `Your GRIT AI Office product key (order ${order.id})` : `Your GRIT order ${order.id}`,
      html: emailHtml({ title: keys.length ? 'Your product key is ready' : 'Payment confirmed', lines, button: keys.length ? 'Download GRIT AI Office' : 'Open my account', url: keys.length ? DOWNLOADS : `${env.SITE}/account/` }) }).catch(e => console.warn('receipt email failed', e.message));
  }
  // Marketing: only buyers who opted in are added to Brevo, to their Bought lists.
  if (order.uid && order.email) {
    try {
      const u = await getDoc(env, `users/${order.uid}`);
      if (u?.marketing?.consent) {
        const lists = [...new Set(order.items.map(i => BOUGHT_LIST[(cat[i.id] || {}).cat]).filter(Boolean))];
        await upsertContact(env, order.email, { name: order.name || '', listIds: lists, unlinkListIds: [LISTS.freeMembers] });
      }
    } catch (e) { console.warn('brevo sync failed', e.message); }
  }
  const alerts = await config(env, 'alerts', { newOrder: true });
  if (alerts.newOrder && order.amount) {
    await notify(env, `New order ${order.id}: $${(order.amount / 100).toFixed(2)}${order.test ? ' (test)' : ''}`, {
      Order: order.id, Customer: `${order.name || ''} <${order.email || '—'}>`.trim(), Items: order.items.map(i => `${i.title} ($${(i.price / 100).toFixed(2)})`).join(', '),
      Total: `$${(order.amount / 100).toFixed(2)} USD`, Mode: order.test ? 'Test payment' : 'Live payment', Admin: `${env.SITE}/admin/#orders`,
    });
  }
  return { ...order, status: 'paid', paidAt: now };
}

// GRIT AI Office: what the key email says.
// The app downloads from grittech.io: the account page and the product page show Mac and Windows buttons
// that start the file from pay.grittech.io/get/office/... (streamed from the release store, never a GitHub page).
const DOWNLOADS = 'https://grittech.io/account/?tab=downloads';
const RELEASES_REPO = 'zahranzarook/grit-ai-office-releases';
const RELEASES_API = `https://api.github.com/repos/${RELEASES_REPO}/releases/latest`;
const OFFICE_FILES = { 'mac-arm64': 'mac-arm64.dmg', 'mac-x86_64': 'mac-x86_64.dmg', windows: 'windows-setup.exe' };
const RELEASE_KEY = '_office/latest-release.json'; // last good release list, in the private files bucket
const RELEASE_FRESH = 10 * 60 * 1000;
let releaseMemo = null;

// The newest release's installers: { tag, fetchedAt, assets: [{ name, size, url }] }, or null.
// GitHub lets a server ask its API only 60 times an hour without a token, and Cloudflare's servers share
// their addresses with many other sites, so that allowance is often already used up by someone else
// (that is what showed testers "Downloads are busy"). So:
//   1. one shared copy in R2 for every Cloudflare data center, refreshed at most every 10 minutes
//      (and kept warm by the 15-minute cron), so visitors almost never wait on GitHub;
//   2. if the API says no, the release page on github.com is read instead (not under the API limit);
//   3. if both fail, the last good copy is used, however old.
// Optional secret GITHUB_TOKEN (read-only, public repos) lifts the API limit to 5,000 an hour.
async function officeRelease(env, { force = false } = {}) {
  const fresh = r => r?.assets?.length && Date.now() - (r.fetchedAt || 0) < RELEASE_FRESH;
  if (!force && fresh(releaseMemo)) return releaseMemo;
  let saved = null;
  try { const o = await env.FILES?.get(RELEASE_KEY); if (o) saved = JSON.parse(await o.text()); } catch (e) { console.warn('saved release unreadable', e.message); }
  if (!force && fresh(saved)) return (releaseMemo = saved);
  const rel = await releaseFromApi(env) || await releaseFromPage();
  if (rel?.assets?.length) {
    rel.fetchedAt = Date.now();
    await env.FILES?.put(RELEASE_KEY, JSON.stringify(rel), { httpMetadata: { contentType: 'application/json' } }).catch(e => console.warn('release not saved', e.message));
    return (releaseMemo = rel);
  }
  if (saved?.assets?.length) console.warn('github unreachable: serving saved release', saved.tag);
  return saved?.assets?.length ? (releaseMemo = saved) : null;
}
async function releaseFromApi(env) {
  try {
    const headers = { 'user-agent': 'grit-pay', accept: 'application/vnd.github+json' };
    if (env.GITHUB_TOKEN) headers.authorization = `Bearer ${env.GITHUB_TOKEN}`;
    const r = await fetch(RELEASES_API, { headers });
    if (!r.ok) { console.warn('github api', r.status, 'remaining', r.headers.get('x-ratelimit-remaining')); return null; }
    const j = await r.json();
    return { tag: j.tag_name, source: 'api', assets: (j.assets || []).map(a => ({ name: a.name, size: a.size, url: a.browser_download_url })) };
  } catch (e) { console.warn('github api failed', e.message); return null; }
}
// github.com/<repo>/releases/latest redirects to the newest tag; its asset list is a plain HTML fragment.
async function releaseFromPage() {
  try {
    const head = { 'user-agent': 'grit-pay' };
    const r = await fetch(`https://github.com/${RELEASES_REPO}/releases/latest`, { headers: head, redirect: 'manual' });
    const tag = decodeURIComponent((r.headers.get('location') || '').match(/\/releases\/tag\/([^/?#]+)/)?.[1] || '');
    if (!tag) { console.warn('github page: no latest tag', r.status); return null; }
    const page = await fetch(`https://github.com/${RELEASES_REPO}/releases/expanded_assets/${encodeURIComponent(tag)}`, { headers: head });
    if (!page.ok) { console.warn('github assets page', page.status); return null; }
    const html = await page.text(), seen = new Set(), assets = [];
    const re = new RegExp(`href="(/${RELEASES_REPO}/releases/download/[^"]+)"`, 'g');
    for (const [, href] of html.matchAll(re)) {
      if (seen.has(href)) continue; seen.add(href);
      assets.push({ name: decodeURIComponent(href.split('/').pop()), size: null, url: 'https://github.com' + href });
    }
    return { tag, source: 'page', assets };
  } catch (e) { console.warn('github page failed', e.message); return null; }
}

// GET /licence/offer: the GRIT AI Office licences on sale. The top-level fields are the Standard licence
// (what app 0.9.6 and older read); options lists Standard and Developer for the app's buy screen and the site.
async function officeOffer(env) {
  const cat = await catalog(env);
  const options = LICENCES.filter(l => l.id.startsWith('grit-ai-office')).map(l => {
    const c = cat[l.id] || {};
    return { id: l.id, edition: l.plan || 'Standard', title: c.title || l.title, price: c.price, selling: !!c.title && !c.hidden && c.price > 0 };
  });
  const std = options.find(o => o.id === 'grit-ai-office') || {};
  return { id: 'grit-ai-office', title: std.title || 'GRIT AI Office', price: std.price, selling: !!std.selling, options };
}

// POST /licence/source: the readable code of the app version the computer runs, for a Developer key active on it.
// The installers ship the office as machine code; Developer mode needs the code your own AI agent can change.
// It is the private release asset GRIT-AI-Office-<version>-developer-source.zip on zahranzarook/GRIT-AI-Office
// (built by that repo's CI), kept in the private files bucket at _office/source/<version>.zip after the first fetch.
// A zip put there by hand is served too. Needs the secret OFFICE_SOURCE_TOKEN (read-only access to that repo).
const SOURCE_REPO = 'zahranzarook/GRIT-AI-Office';
const SOURCE_LIMIT = 50 * 1024 * 1024;
async function officeSource(req, env) {
  const ok = await licence.sourceAllowed(env, await req.json().catch(() => ({})));
  if (ok.error) return json(req, { error: ok.error, code: ok.code }, ok.status);
  const key = `_office/source/${ok.version}.zip`;
  let obj = await env.FILES?.get(key).catch(() => null);
  if (!obj) {
    const zip = await sourceFromGitHub(env, ok.version);
    if (!zip) return json(req, { error: 'Your code isn\'t ready to download yet. Please try again later or contact hello@grittech.io.', code: 'unavailable' }, 503);
    await env.FILES?.put(key, zip, { httpMetadata: { contentType: 'application/zip' } }).catch(e => console.warn('source not saved', e.message));
    obj = { body: zip, size: zip.byteLength };
  }
  console.log('developer source sent', ok.keyId, ok.version);
  return new Response(obj.body, { status: 200, headers: { 'content-type': 'application/zip', 'content-length': String(obj.size), 'cache-control': 'no-store',
    'content-disposition': `attachment; filename="GRIT-AI-Office-${ok.version}-developer-source.zip"`, ...cors(req) } });
}
async function sourceFromGitHub(env, version) {
  const token = env.OFFICE_SOURCE_TOKEN || env.GITHUB_TOKEN;
  if (!token) { console.warn('developer source: no OFFICE_SOURCE_TOKEN'); return null; }
  const headers = { 'user-agent': 'grit-pay', accept: 'application/vnd.github+json', authorization: `Bearer ${token}` };
  try {
    const r = await fetch(`https://api.github.com/repos/${SOURCE_REPO}/releases/tags/v${version}`, { headers });
    if (!r.ok) { console.warn('developer source release', version, r.status); return null; }
    const name = `GRIT-AI-Office-${version}-developer-source.zip`;
    const asset = ((await r.json()).assets || []).find(a => a.name === name);
    if (!asset || asset.size > SOURCE_LIMIT) { console.warn('developer source asset missing', version); return null; }
    // The asset API answers with a redirect to a signed storage link, which must be opened without the token.
    let f = await fetch(asset.url, { headers: { ...headers, accept: 'application/octet-stream' }, redirect: 'manual' });
    const to = f.status >= 300 && f.status < 400 && f.headers.get('location');
    if (to) f = await fetch(to, { headers: { 'user-agent': 'grit-pay' } });
    if (!f.ok) { console.warn('developer source download', version, f.status); return null; }
    const buf = await f.arrayBuffer();
    return buf.byteLength && buf.byteLength <= SOURCE_LIMIT ? buf : null;
  } catch (e) { console.warn('developer source failed', e.message); return null; }
}

// GET /get/office/{mac-arm64|mac-x86_64|windows}: the latest installer, served as a normal file download.
async function officeDownload(req, env, platform) {
  const suffix = OFFICE_FILES[platform];
  if (!suffix) return new Response('Unknown download.', { status: 404 });
  const pick = rel => (rel?.assets || []).find(a => a.name.endsWith(suffix));
  const rel = await officeRelease(env);
  if (!rel) return new Response('Downloads are busy. Please try again in a minute.', { status: 503, headers: { 'retry-after': '60' } });
  let asset = pick(rel);
  if (!asset) return new Response('This download isn\'t ready yet. Please try again shortly.', { status: 404 });
  let file = await fetch(asset.url, { redirect: 'follow' });
  if (!file.ok) { // the saved list may point at a release that was replaced: look again once
    const again = pick(await officeRelease(env, { force: true }));
    if (again && again.url !== asset.url) { asset = again; file = await fetch(asset.url, { redirect: 'follow' }); }
  }
  if (!file.ok || !file.body) return new Response('Download failed. Please try again.', { status: 502 });
  const h = new Headers({
    'content-type': 'application/octet-stream',
    'content-disposition': `attachment; filename="${asset.name}"`,
    'cache-control': 'no-store',
  });
  const len = file.headers.get('content-length') || asset.size;
  if (len) h.set('content-length', String(len));
  return new Response(file.body, { status: 200, headers: h });
}
const keyLines = k => [
  `<b>Your GRIT AI Office product key${k.edition !== 'Standard' ? ` (${esc(k.edition)}${k.expires ? `, works until ${esc(k.expires)}` : ''})` : ''}:</b>`,
  `<span style="font-family:Menlo,Consolas,monospace;font-size:13px;word-break:break-all;color:#E9ECE7">${esc(k.key)}</span>`,
  'To activate: open GRIT AI Office › Settings › Product key (or the screen that appears when the trial ends), paste the whole key and press Activate. Your computer needs to be online for that moment.',
  'One key works on one computer. Moving to a new computer? Press "Release this computer" in Settings › Product key on the old one first.',
  `Need the app? Download it for Mac or Windows from <a href="${DOWNLOADS}" style="color:#A6FF4D">My Account › My Downloads</a>.`,
];
async function sendTrialEmail(env, k) {
  return sendEmail(env, { to: k.email, name: k.name || '', subject: 'Your GRIT AI Office free trial key', html: emailHtml({
    title: 'Your free trial key', lines: [`Hi${k.name ? ' ' + esc(k.name.split(' ')[0]) : ''}, here's your free trial key for GRIT AI Office.`,
      `<span style="font-family:Menlo,Consolas,monospace;font-size:13px;word-break:break-all;color:#E9ECE7">${esc(k.key)}</span>`,
      'Open GRIT AI Office, paste the key and press Start my free trial. Your computer needs to be online for that moment only; after that everything runs on your computer.',
      'The trial lasts 7 days from the moment you activate it. One free trial per computer.',
      `You'll always find this key in your account: <a href="${SITE_DOWNLOADS}" style="color:#A6FF4D">My Account › My Downloads</a>.`],
    button: 'Download GRIT AI Office', url: DOWNLOADS }) });
}
const SITE_DOWNLOADS = 'https://grittech.io/account/?tab=downloads';

// /licence/trial-key (signed-in, verified): GET shows this account's free trial key if it has one;
// POST makes it the first time (and emails it), then returns the same key every time.
async function myTrialKey(req, env) {
  const [user, denied] = await verifiedUser(req, env);
  if (denied) return denied;
  if (req.method === 'GET') {
    const have = await getDoc(env, `trials/${user.uid}`);
    const rec = have?.keyId && await getDoc(env, licence.docPath(have.keyId));
    return json(req, rec ? { ...licence.trialView(rec), downloads: DOWNLOADS } : { none: true, downloads: DOWNLOADS });
  }
  const { rec, fresh } = await licence.trialKey(env, user, { sendTrialEmail });
  return json(req, { ...licence.trialView(rec), fresh, downloads: DOWNLOADS });
}

async function sendKeyEmail(env, k) {
  return sendEmail(env, { to: k.email, name: k.name || '', subject: 'Your GRIT AI Office product key', html: emailHtml({
    title: 'Your product key', lines: [`Hi${k.name ? ' ' + esc(k.name.split(' ')[0]) : ''}, here's your key for GRIT AI Office.`, ...keyLines(k)], button: 'Download GRIT AI Office', url: DOWNLOADS }) });
}

// Sign-up checkbox and account toggle. Consent is stored on the user; Brevo only hears about opted-in users.
async function marketingConsent(req, env) {
  const [user, denied] = await verifiedUser(req, env);
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const consent = body.consent === true;
  await setDoc(env, `users/${user.uid}`, { marketing: { consent, at: new Date(), source: body.source === 'account' ? 'account' : 'signup' } }, { merge: true });
  if (consent) await upsertContact(env, user.email, { name: user.name, listIds: [LISTS.newSignups, LISTS.freeMembers] });
  else await leaveConsumerLists(env, user.email);
  return json(req, { ok: true, consent });
}

async function syncWithZiina(env, order) {
  if (!order.intentId || order.status !== 'pending') return order;
  const intent = await ziina(env, `/payment_intent/${order.intentId}`);
  if (intent.status === 'completed') return fulfil(env, order, intent);
  if (intent.status === 'failed' || intent.status === 'canceled') {
    await setDoc(env, `orders/${order.id}`, { status: intent.status === 'failed' ? 'failed' : 'canceled', updatedAt: new Date() }, { merge: true });
    return { ...order, status: intent.status === 'failed' ? 'failed' : 'canceled' };
  }
  return order;
}

// Launch interest from the product pages. The person asked to be emailed, so they go straight to Brevo:
// the tag's own list (created on first use) and the Launches list. The site also saves it to leads/ for Admin.
const WAITLIST_TAGS = ['GRIT Office', 'NYRA', 'GRIT Studio'];
async function waitlist(req, env) {
  const b = await req.json().catch(() => ({}));
  if (b.website) return json(req, { ok: true }); // bots fill the hidden field
  const email = String(b.email || '').trim().toLowerCase().slice(0, 200);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(req, 'Please enter a valid email.');
  const tag = WAITLIST_TAGS.find(t => t === b.tag);
  if (!tag) return fail(req, 'Unknown list.');
  const name = String(b.name || '').trim().slice(0, 80);
  try {
    const list = await listByName(env, tag);
    await upsertContact(env, email, { name, listIds: [list, LISTS.launches].filter(Boolean) });
  } catch (e) { console.warn('brevo waitlist failed', e.message); return fail(req, 'Could not save right now. Please try again.', 502); }
  return json(req, { ok: true, tag });
}

// ---------------------------------------------------------------- access (member)
const del = (env, path) => ({ delete: `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}` });

// Full refund: take back what this order gave. Only items that came from this order are removed.
async function revokeOrder(env, order) {
  if (order.licenceKeys?.length) {
    await licence.revokeKeys(env, order.licenceKeys, `refund of ${order.id}`);
    if (order.uid) for (const it of order.items.filter(i => i.kind === 'licence'))
      await setDoc(env, `users/${order.uid}/tools/${it.id}`, { status: 'Refunded' }, { merge: true }).catch(() => {});
  }
  if (!order.uid) return;
  const now = new Date(), writes = [];
  for (const it of order.items) {
    const kind = it.kind || 'product';
    if (kind === 'product' || kind === 'course') {
      const path = `users/${order.uid}/${kind === 'course' ? 'enrollments' : 'purchases'}/${it.id}`;
      const cur = await getDoc(env, path);
      if (cur?.orderId === order.id) writes.push(del(env, path));
    } else if (kind === 'pass') {
      const m = await getDoc(env, `memberships/${order.uid}__${PASS}`);
      if (m?.orderId !== order.id) continue;
      for (const pid of m.added || []) {
        const cur = await getDoc(env, `users/${order.uid}/purchases/${pid}`);
        if (cur?.orderId === order.id && cur.source === 'founders-pass') writes.push(del(env, `users/${order.uid}/purchases/${pid}`));
      }
      writes.push(setW(env, `memberships/${order.uid}__${PASS}`, { status: 'refunded', refundedAt: now }, { merge: true }));
    } else if (kind === 'monthly') {
      const m = await getDoc(env, `memberships/${order.uid}__${it.id}`);
      if (!m) continue;
      const days = PLANS.find(x => x.id === it.id)?.days || 30;
      const paidUntil = new Date(Math.max(+now, +new Date(m.paidUntil) - days * DAY));
      const over = +paidUntil <= +now;
      writes.push(setW(env, `memberships/${order.uid}__${it.id}`, { paidUntil, status: over ? 'refunded' : m.status, updatedAt: now }, { merge: true }));
      writes.push(setW(env, `users/${order.uid}/subscriptions/${it.id}`, { renewsAt: paidUntil, status: over ? 'Refunded' : 'Active' }, { merge: true }));
    }
  }
  if (writes.length) await commit(env, writes);
}

// What the signed-in member has, and the price they'd pay for every Market product.
async function myAccess(req, env) {
  const [user, denied] = await verifiedUser(req, env);
  if (denied) return denied;
  const [cat, ent] = await Promise.all([catalog(env), entitlements(env, user.uid)]);
  const prices = {};
  for (const p of Object.values(cat)) {
    if (p.kind !== 'product' && p.kind !== 'course' && !(p.kind === 'monthly' && p.cat)) continue;
    const pr = priceFor(p, ent);
    if (pr === 'owned' || pr !== p.price) prices[p.id] = pr;
  }
  const lim = ent.allowance?.limit || {};
  return json(req, {
    suspended: ent.suspended, prices,
    unlocked: ent.noob ? [...ent.unlocked] : [],
    pass: ent.pass ? { status: ent.pass.status, paidUntil: ent.pass.paidUntil } : null,
    subs: [...ent.subs],
    courses: [...ent.courses],
    plans: Object.fromEntries(Object.values(ent.plans).filter(m => m.kind === 'monthly').map(m => [m.plan, { status: m.status, paidUntil: m.paidUntil, paid: isPaid(m) }])),
    allowance: ent.allowance ? { resetsAt: ent.allowance.end, themes: { used: ent.allowance.used.themes.length, limit: lim.themes }, ui: { used: ent.allowance.used.ui.length, limit: lim.ui } } : null,
  });
}

// Noob to Nerd: unlock one product with this cycle's allowance. Counts unique products; atomic, so parallel
// clicks or other browsers can't go over the limit.
async function unlock(req, env) {
  const [user, denied] = await verifiedUser(req, env);
  if (denied) return denied;
  const { productId } = await req.json().catch(() => ({}));
  for (let attempt = 0; attempt < 10; attempt++) {
    if (attempt) await new Promise(r => setTimeout(r, 20 + Math.random() * 80 * attempt));
    const [cat, ent] = await Promise.all([catalog(env), entitlements(env, user.uid)]);
    if (ent.suspended) return fail(req, 'This account is on hold. Please contact hello@grittech.io.', 403);
    const p = cat[productId];
    if (!p || !p.cat || p.hidden) return fail(req, 'This product is not available right now.', 404);
    if (ent.owned.has(p.id)) return json(req, { ok: true, owned: true });
    if (!p.allowance) return fail(req, 'This product isn\'t part of the Noob to Nerd allowance.');
    if (!ent.noob) return fail(req, 'Unlocking needs an active Noob to Nerd membership.', 403);
    if (ent.unlocked.has(p.id)) return json(req, { ok: true, already: true });
    const a = ent.allowance, bucket = p.allowance, used = a.used[bucket], limit = a.limit[bucket];
    if (used.length >= limit) return fail(req, `You've unlocked all ${limit} ${ALLOWANCE_NAMES[bucket]} for this cycle. More on ${new Date(a.end).toDateString()}.`, 409);
    const now = new Date();
    try {
      await commit(env, [
        setW(env, `users/${user.uid}/allowances/${a.key}`, { themes: a.used.themes, ui: a.used.ui, [bucket]: [...used, p.id], cycleStart: a.start, cycleEnd: a.end, updatedAt: now },
          { precondition: a.doc ? { updateTime: a.doc.updateTime } : { exists: false } }),
        setW(env, `users/${user.uid}/unlocks/${p.id}`, { title: p.title, category: p.category, allowance: bucket, cycle: a.key, plan: NOOB, unlockedAt: now }),
      ]);
      return json(req, { ok: true, left: limit - used.length - 1 });
    } catch (e) { if (e.code !== 'FAILED_PRECONDITION' && e.code !== 'ABORTED' && e.code !== 'ALREADY_EXISTS') throw e; }
  }
  return fail(req, 'Please try again.', 409);
}

// Monthly plans: 'cancel' stops reminders (access stays until the paid date); 'resume' turns them back on.
// Sends the "confirm your email" message through Brevo (branded, from hello@grittech.io) instead of
// Firebase's default noreply@…firebaseapp.com, which often lands in spam. One email per minute per member.
async function sendVerifyEmail(req, env) {
  const user = await userFromToken(env, req);
  if (!user) return fail(req, 'Please sign in.', 401);
  if (user.emailVerified) return json(req, { ok: true, verified: true });
  const last = await getDoc(env, `verifySends/${user.uid}`);
  if (last && Date.now() - +new Date(last.at) < 60e3) return fail(req, 'Please wait a minute before asking again.', 429);
  await setDoc(env, `verifySends/${user.uid}`, { at: new Date(), email: user.email });
  const link = await verifyEmailLink(env, user.email, `${env.SITE}/account/`);
  await sendEmail(env, { to: user.email, name: user.name, subject: 'Confirm your email for your GRIT account', html: emailHtml({
    title: 'Confirm your email',
    lines: ['Welcome to GRIT. Please confirm this is your email address to finish setting up your account.', 'Once confirmed, you can start learning, download free resources and buy from the Market.', "Didn't create a GRIT account? You can ignore this email."],
    button: 'Confirm my email', url: link }) });
  return json(req, { ok: true });
}

async function planCancel(req, env) {
  const [user, denied] = await verifiedUser(req, env);
  if (denied) return denied;
  const { plan, resume } = await req.json().catch(() => ({}));
  const m = await getDoc(env, `memberships/${user.uid}__${plan}`);
  if (!m || m.kind !== 'monthly' || !isPaid(m)) return fail(req, 'No active plan to change.', 404);
  const status = resume ? 'active' : 'cancelled';
  await commit(env, [
    setW(env, `memberships/${user.uid}__${plan}`, { status, updatedAt: new Date() }, { merge: true }),
    setW(env, `users/${user.uid}/subscriptions/${plan}`, { status: resume ? 'Active' : 'Cancelled' }, { merge: true }),
  ]);
  return json(req, { ok: true, status, paidUntil: m.paidUntil });
}

// Daily: remind members 3 days before a monthly plan ends; mark ended plans as expired.
// New account alerts: every account created in the last 24 hours that hasn't been announced yet is emailed
// to the owner with its details. Runs on the server every 15 minutes, so it doesn't depend on the browser.
// users/{uid}.alertedAt is set only after the email is sent, so a failed send is retried on the next run.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
async function newAccountAlerts(env, now = Date.now()) {
  const users = await query(env, 'users', [['createdAt', 'GREATER_THAN_OR_EQUAL', new Date(now - DAY)]]);
  let sent = 0;
  for (const u of users) {
    if (u.alertedAt || !u.email) continue;
    const created = u.createdAt ? new Date(u.createdAt).toLocaleString('en-GB', { timeZone: 'Asia/Dubai', dateStyle: 'medium', timeStyle: 'short' }) + ' (Dubai)' : 'Unknown';
    const rows = [
      ['Name', u.name || 'Not given'], ['Email', u.email], ['Plan', u.plan || 'free'], ['Signed up', created],
      ['Marketing emails', u.marketing?.consent ? 'Yes, opted in' : 'No'], ['Sign-up source', u.marketing?.source || 'signup'],
      ['User ID', u.id],
    ];
    const lines = rows.map(([k, v]) => `<b>${esc(k)}:</b> ${esc(v)}`);
    const ok = await sendEmail(env, { to: env.OWNER_EMAIL, name: 'GRIT', subject: `New account: ${u.name || u.email}`, html: emailHtml({
      title: 'New account registered', lines, button: 'Open Admin', url: `${env.SITE}/admin/` }) }).catch(e => { console.error('account alert', e.message); return false; });
    if (ok) { await setDoc(env, `users/${u.id}`, { alertedAt: new Date(now) }, { merge: true }); sent++; }
  }
  return sent;
}

async function renewals(env, now = Date.now()) {
  const list = await query(env, 'memberships', [['kind', 'EQUAL', 'monthly']]);
  let reminded = 0;
  for (const m of list) {
    const end = +new Date(m.paidUntil), key = new Date(end).toISOString();
    if (ONE_TIME_NOW.has(m.plan)) continue; // sold once now (e.g. the UI Bundle): no renewals, never expires
    const pl = PLANS.find(x => x.id === m.plan) || PRODUCTS.find(x => x.id === m.plan);
    if (m.status === 'active' && end > now && end - now <= 3 * DAY && m.reminderFor !== key) {
      const ok = await sendEmail(env, { to: m.email, name: m.name, subject: `Your ${pl?.title || 'GRIT plan'} ends on ${new Date(end).toDateString()}`,
        html: emailHtml({ title: 'Time to renew', lines: [`Your ${pl?.title || 'plan'} is paid until ${new Date(end).toDateString()}.`, `Renew for another 30 days ($${m.price ?? pl?.price}) to keep your access${m.plan === NOOB ? ' and your monthly Market unlocks' : m.plan === PASS ? ' to everything in GRIT Market, including this week\'s new releases' : ''}. Files you've already downloaded stay licensed. Paying early adds 30 days to the current end date.`],
          button: 'Renew for 30 days', url: `${env.SITE}/pricing/?renew=${m.plan}` }) }).catch(() => false);
      if (ok) { await setDoc(env, `memberships/${m.id}`, { reminderFor: key }, { merge: true }); reminded++; }
    }
    if (['active', 'cancelled'].includes(m.status) && end <= now) {
      await commit(env, [setW(env, `memberships/${m.id}`, { status: 'expired', updatedAt: new Date(now) }, { merge: true }),
        setW(env, `users/${m.uid}/subscriptions/${m.plan}`, { status: 'Ended' }, { merge: true })]);
    }
  }
  return reminded;
}

// ---------------------------------------------------------------- routes
async function checkout(req, env) {
  const [user, denied] = await verifiedUser(req, env);
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const ids = [...new Set((body.items || []).map(String))].slice(0, 30);
  if (!ids.length) return fail(req, 'Your cart is empty.');
  const [cat, ent] = await Promise.all([catalog(env), entitlements(env, user.uid)]);
  if (ent.suspended) return fail(req, 'This account is on hold. Please contact hello@grittech.io.', 403);
  // Buying the Founder's Pass: Market items it covers are dropped from the cart (they come with it).
  const buyingPass = !ent.pass && ids.includes(PASS);
  const items = [];
  for (const id of ids) {
    const p = cat[id];
    if (!p) return fail(req, `"${id}" is not available right now.`);
    const price = priceFor(p, ent);
    if (price === 'owned' || price === 'included') continue; // already theirs: don't charge twice
    if (buyingPass && id !== PASS && inPass(p)) continue;
    if (p.hidden) return fail(req, `"${p.title}" is not available right now.`);
    items.push({ id, title: p.title, category: p.category, kind: p.kind, price: cents(price), regular: cents(p.regular ?? p.price) });
  }
  if (!items.length) return json(req, { owned: true, url: `${env.SITE}/account/#purchases` });
  const amount = items.reduce((s, i) => s + i.price, 0);
  const pay = await config(env, 'payments', { live: false });
  const id = orderId();
  const order = { uid: user.uid, email: user.email, name: user.name, items, amount, currency: 'USD', status: 'pending', kind: 'store', test: !pay.live,
    source: String(body.source || '').slice(0, 80), createdAt: new Date() };
  if (amount === 0) {
    await setDoc(env, `orders/${id}`, order);
    const saved = await getDoc(env, `orders/${id}`);
    await fulfil(env, saved);
    return json(req, { order: id, free: true, url: `${env.SITE}/checkout/?order=${id}&s=success` });
  }
  if (amount < 200) return fail(req, 'The minimum card payment is $2.');
  await setDoc(env, `orders/${id}`, order);
  const back = s => `${env.SITE}/checkout/?order=${id}&s=${s}`;
  try {
    const intent = await ziina(env, '/payment_intent', { method: 'POST', body: JSON.stringify({
      amount, currency_code: 'USD', message: `GRIT order ${id}`.slice(0, 100),
      success_url: back('success'), cancel_url: back('cancel'), failure_url: back('failed'),
      test: !pay.live, operation_id: crypto.randomUUID(),
    }) });
    await setDoc(env, `orders/${id}`, { intentId: intent.id }, { merge: true });
    await commit(env, [incW(env, `events/${dayKey()}`, [[['payment_page'], 1]])]).catch(() => {});
    return json(req, { order: id, url: intent.redirect_url });
  } catch (e) {
    await setDoc(env, `orders/${id}`, { status: 'failed', error: String(e.message).slice(0, 300) }, { merge: true });
    return fail(req, 'The payment page could not open. Please try again in a minute.', 502);
  }
}

async function orderStatus(req, env, id) {
  if (!/^G\d{6}-[A-Z0-9]{8}$/.test(id)) return fail(req, 'Order not found.', 404);
  let order = await getDoc(env, `orders/${id}`);
  if (!order) return fail(req, 'Order not found.', 404);
  try { order = await syncWithZiina(env, order); } catch { /* show the stored status */ }
  return json(req, { id, status: order.status, amount: order.amount, currency: order.currency, kind: order.kind, test: !!order.test, items: order.items.map(i => ({ id: i.id, title: i.title })) });
}

async function webhook(req, env) {
  const ip = req.headers.get('cf-connecting-ip') || '';
  const raw = await req.text();
  if (!env.ZIINA_WEBHOOK_SECRET || !ZIINA_IPS.includes(ip)) return new Response('forbidden', { status: 403 });
  const sig = (req.headers.get('x-hmac-signature') || '').toLowerCase();
  if (!sameHex(sig, await hmacHex(env.ZIINA_WEBHOOK_SECRET, raw))) return new Response('bad signature', { status: 401 });
  const { event, data } = JSON.parse(raw);
  const intentId = event === 'refund.status.updated' ? data.payment_intent_id : data.id;
  const [order] = await query(env, 'orders', [['intentId', 'EQUAL', intentId]], { limit: 1 });
  if (!order) return new Response('ok');
  if (event === 'payment_intent.status.updated') await syncWithZiina(env, order);
  if (event === 'refund.status.updated') {
    await setDoc(env, `orders/${order.id}`, { refundStatus: data.status, updatedAt: new Date() }, { merge: true });
    // A full refund made in the Ziina dashboard also removes access.
    if (/complete/i.test(data.status || '') && order.status === 'paid' && (data.amount ?? order.amount) >= order.amount) {
      await setDoc(env, `orders/${order.id}`, { status: 'refunded', refundedAt: new Date(), refundedBy: 'ziina' }, { merge: true });
      await revokeOrder(env, order);
    }
  }
  return new Response('ok');
}

async function downloadLink(req, env) {
  const [user, denied] = await verifiedUser(req, env);
  if (denied) return denied;
  const { productId } = await req.json().catch(() => ({}));
  const p = (await catalog(env))[productId];
  if (!p) return fail(req, 'Product not found.', 404);
  const ent = await entitlements(env, user.uid);
  if (ent.suspended) return fail(req, 'This account is on hold. Please contact hello@grittech.io.', 403);
  const owns = canDownload(p, ent) || await staffRole(env, user);
  if (!owns) return fail(req, ent.unlocked.has(productId) ? 'Your Noob to Nerd membership has ended. Renew it to download this again.'
    : ent.plans[PASS]?.kind === 'monthly' && inPass(p) ? 'Your Founder\'s Pass has ended. Renew for 30 days to download again. Files you already downloaded stay licensed.'
    : p.kind === 'monthly' && ent.plans[productId] ? `Your ${p.title} access has ended. Renew for 30 days to download again. Files you already downloaded stay licensed.`
    : 'You don\'t own this product yet.', 403);
  // Grit Studio, all the apps: each app downloads on its own, so send the list of apps.
  if (p.id === STUDIO_BUNDLE.id) {
    const all = await catalog(env);
    return json(req, { apps: Object.values(all).filter(x => x.cat === 'studio' && x.id !== STUDIO_BUNDLE.id && !x.removed)
      .map(x => ({ id: x.id, title: x.title, version: x.version, ready: x.files.length > 0 })) });
  }
  if (!p.files.length) return fail(req, 'The files for this product are being prepared. We\'ll email you when they\'re ready.', 404);
  const exp = Date.now() + 15 * 60e3;
  const links = await Promise.all(p.files.map(async f => ({ name: f.name, size: f.size,
    url: `${new URL(req.url).origin}/file?p=${encodeURIComponent(productId)}&k=${encodeURIComponent(f.key)}&e=${exp}&s=${await hmacHex(env.DOWNLOAD_SECRET, `${productId}|${f.key}|${exp}`)}` })));
  const now = new Date();
  await commit(env, [
    ...p.files.map(f => setW(env, `users/${user.uid}/downloads/${now.getTime()}-${rand(4)}`, { title: p.title, file: f.name, size: f.size || '', version: p.version, productId, downloadedAt: now })),
    incW(env, `events/${dayKey()}`, [[['downloads', productId], 1]]),
  ]).catch(() => {});
  return json(req, { files: links });
}

// The grit-studio repository's release workflow uploads each app's installers and source to R2 at
// products/<app>/, then calls this. Every Grit Studio app gets the files found under its folder (an app with
// files is on sale; the all-apps bundle goes on sale once every app has some).
const rank = n => ['-macOS', '-Windows', '-Linux', '-Source'].findIndex(t => n.includes(t)) >>> 0; // unknown names last
async function releaseSync(req, env) {
  const got = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!env.RELEASE_TOKEN || !got || !sameHex(await hmacHex(env.RELEASE_TOKEN, 'release'), await hmacHex(got, 'release'))) return fail(req, 'Not allowed.', 403);
  const { versions = {} } = await req.json().catch(() => ({}));
  const apps = PRODUCTS.filter(p => p.cat === 'studio' && p.id !== STUDIO_BUNDLE.id);
  const now = new Date(), report = {};
  for (const p of apps) {
    const listed = await env.FILES.list({ prefix: `products/${p.id}/`, limit: 1000 });
    const files = (listed.objects || []).map(o => ({ key: o.key, name: o.key.split('/').pop(), size: sizeText(o.size),
      uploadedAt: (o.uploaded ? new Date(o.uploaded) : now).toISOString() })).sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
    const version = typeof versions[p.id] === 'string' ? versions[p.id].slice(0, 20) : undefined;
    await setDoc(env, `catalog/${p.id}`, { files, ...(version ? { version } : {}), updatedAt: now, updatedBy: 'release workflow' }, { merge: true });
    report[p.id] = files.length;
  }
  await refreshCatalog(env);
  return json(req, { apps: Object.keys(report).length, ready: Object.values(report).filter(Boolean).length, files: report });
}

async function serveFile(req, env) {
  const u = new URL(req.url), p = u.searchParams.get('p'), k = u.searchParams.get('k'), e = +u.searchParams.get('e'), s = u.searchParams.get('s') || '';
  if (!p || !k || !e || e < Date.now()) return new Response('This download link has expired. Open My Purchases and download again.', { status: 410 });
  if (!sameHex(s, await hmacHex(env.DOWNLOAD_SECRET, `${p}|${k}|${e}`))) return new Response('Invalid link.', { status: 403 });
  const obj = await env.FILES.get(k);
  if (!obj) return new Response('File not found.', { status: 404 });
  return new Response(obj.body, { headers: { 'content-type': obj.httpMetadata?.contentType || 'application/octet-stream',
    'content-disposition': `attachment; filename="${k.split('/').pop().replace(/"/g, '')}"`, 'cache-control': 'private, no-store' } });
}

// ---------------------------------------------------------------- admin
// Enquiry inbox API (key-protected): list, change status, send a reply. See workers/pay/src/enquiries.js.
async function enquiryApi(req, env, path) {
  if (!keyOk(req, env)) return fail(req, 'Not allowed.', 403);
  if (path === '/enquiry/list' && req.method === 'GET') return json(req, { enquiries: await listEnquiries(env) });
  if (path === '/enquiry/status' && req.method === 'POST') {
    const { id, status, notes } = await req.json();
    if (!id) return fail(req, 'Missing id.');
    await setStatus(env, id, status, notes);
    return json(req, { ok: true });
  }
  if (path === '/enquiry/reply' && req.method === 'POST') {
    const b = await req.json();
    if (!b.id || !b.subject || !Array.isArray(b.lines) || !b.lines.length) return fail(req, 'Missing fields.');
    await sendReply(env, b.id, b);
    return json(req, { ok: true });
  }
  return fail(req, 'Not found.', 404);
}

async function admin(req, env, path) {
  const user = await userFromToken(env, req);
  const role = await staffRole(env, user);
  const can = roles => role === 'owner' || roles.includes(role);
  if (!role) return fail(req, 'Not allowed.', 403);
  // Admin → Products saves to Firestore directly, then calls this so the site's copy updates straight away.
  if (path === '/admin/catalog-refresh' && req.method === 'POST') { await refreshCatalog(env); return json(req, { ok: true }); }

  if (path === '/admin/refund' && req.method === 'POST') {
    if (!can(['manager'])) return fail(req, 'Your role can\'t refund.', 403);
    const { order: id, amount } = await req.json();
    const order = await getDoc(env, `orders/${id}`);
    if (!order || order.status !== 'paid' || !order.intentId) return fail(req, 'Only paid card orders can be refunded.');
    const value = Math.min(order.amount, amount ? cents(amount) : order.amount);
    const r = await ziina(env, '/refund', { method: 'POST', body: JSON.stringify({ id: crypto.randomUUID(), payment_intent_id: order.intentId, amount: value, currency_code: order.currency || 'USD', test: !!order.test }) });
    const full = value === order.amount;
    const writes = [setW(env, `orders/${id}`, { status: full ? 'refunded' : 'paid', refunded: (order.refunded || 0) + value, refundStatus: r.status, refundId: r.id, refundedAt: new Date(), refundedBy: user.email }, { merge: true }),
      incW(env, `events/${dayKey()}`, [[['refunds'], value]])];
    await commit(env, writes);
    if (full) await revokeOrder(env, order);
    return json(req, { ok: true, status: r.status, amount: value });
  }

  if (path === '/admin/payment-link' && req.method === 'POST') {
    if (!can(['manager', 'sales'])) return fail(req, 'Your role can\'t request payments.', 403);
    const b = await req.json();
    const amount = cents(b.amount);
    if (!(amount >= 200) || amount > 10_000_000) return fail(req, 'Enter an amount between $2 and $100,000.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.email || '')) return fail(req, 'Enter the client\'s email.');
    const pay = await config(env, 'payments', { live: false });
    const id = orderId(), title = String(b.title || 'GRIT project').slice(0, 120);
    await setDoc(env, `orders/${id}`, { uid: null, email: String(b.email).toLowerCase(), name: String(b.name || '').slice(0, 120), items: [{ id: 'service', title, category: 'Service', price: amount }],
      amount, currency: 'USD', status: 'pending', kind: 'service', test: !pay.live, leadId: b.leadId || null, note: String(b.note || '').slice(0, 500), createdBy: user.email, createdAt: new Date() });
    const back = s => `${env.SITE}/checkout/?order=${id}&s=${s}`;
    const intent = await ziina(env, '/payment_intent', { method: 'POST', body: JSON.stringify({ amount, currency_code: 'USD', message: `${title} (${id})`.slice(0, 100),
      success_url: back('success'), cancel_url: back('cancel'), failure_url: back('failed'), test: !pay.live, operation_id: crypto.randomUUID() }) });
    await setDoc(env, `orders/${id}`, { intentId: intent.id, payUrl: intent.redirect_url }, { merge: true });
    if (b.leadId) await setDoc(env, `leads/${b.leadId}`, { status: 'quoted', updatedAt: new Date() }, { merge: true }).catch(() => {});
    return json(req, { order: id, url: intent.redirect_url, test: !pay.live });
  }

  const fm = path.match(/^\/admin\/file\/([a-z0-9-]+)$/);
  if (fm) {
    if (!can(['manager'])) return fail(req, 'Your role can\'t change files.', 403);
    const pid = fm[1], p = PRODUCTS.find(x => x.id === pid);
    if (!p) return fail(req, 'Unknown product.', 404);
    const cur = (await getDoc(env, `catalog/${pid}`)) || {};
    let files = cur.files || [];
    if (req.method === 'PUT') {
      const name = (new URL(req.url).searchParams.get('name') || 'file').replace(/[^\w.\- ()]+/g, '_').slice(0, 120);
      const key = `products/${pid}/${name}`;
      const obj = await env.FILES.put(key, req.body, { httpMetadata: { contentType: req.headers.get('content-type') || 'application/octet-stream' } });
      const mb = obj.size / 1048576;
      files = [...files.filter(f => f.key !== key), { key, name, size: sizeText(obj.size), uploadedAt: new Date().toISOString() }];
    } else if (req.method === 'POST') {
      const name = String((await req.json().catch(() => ({}))).name || '').replace(/[^\w.\- ()]+/g, '_').slice(0, 120);
      const key = `products/${pid}/${name}`;
      const obj = name && await env.FILES.head(key);
      if (!obj) return fail(req, `No file at ${key} in the downloads bucket. Upload it there first.`, 404);
      files = [...files.filter(f => f.key !== key), { key, name, size: sizeText(obj.size), uploadedAt: new Date().toISOString() }];
    } else if (req.method === 'DELETE') {
      const key = new URL(req.url).searchParams.get('key');
      await env.FILES.delete(key);
      files = files.filter(f => f.key !== key);
    } else return fail(req, 'Method not allowed.', 405);
    await setDoc(env, `catalog/${pid}`, { files, updatedAt: new Date(), updatedBy: user.email }, { merge: true });
    await refreshCatalog(env);
    return json(req, { files });
  }

  if (path === '/admin/grant' && req.method === 'POST') {
    if (!can(['manager'])) return fail(req, 'Your role can\'t grant products.', 403);
    const { uid, productId } = await req.json();
    const p = (await catalog(env))[productId], member = await getDoc(env, `users/${uid}`);
    if (!p || !member) return fail(req, 'Member or product not found.', 404);
    const id = orderId();
    const cat = await catalog(env);
    await setDoc(env, `orders/${id}`, { uid, email: member.email, name: member.name || '', items: [{ id: p.id, title: p.title, category: p.category, kind: p.kind, price: 0 }], amount: 0, currency: 'USD',
      status: 'pending', kind: 'grant', test: false, createdBy: user.email, createdAt: new Date(), ...(p.kind === 'pass' ? { passSnapshot: passSnapshot(cat) } : {}) });
    await fulfil(env, await getDoc(env, `orders/${id}`));
    return json(req, { ok: true, order: id });
  }

  // Correct a member's plan by hand: add days, or end it now.
  if (path === '/admin/membership' && req.method === 'POST') {
    if (!can(['manager'])) return fail(req, 'Your role can\'t change plans.', 403);
    const { uid, plan, action, days = 30 } = await req.json();
    const m = await getDoc(env, `memberships/${uid}__${plan}`);
    const pl = PLANS.find(x => x.id === plan);
    if (!pl || pl.kind !== 'monthly') return fail(req, 'Unknown plan.', 404);
    const now = new Date();
    const n = Math.max(1, Math.min(365, +days || 30));
    const cont = isPaid(m, +now);
    const paidUntil = action === 'end' ? now : new Date(+(cont ? new Date(m.paidUntil) : now) + n * DAY);
    const member = m || await getDoc(env, `users/${uid}`);
    if (!member) return fail(req, 'Member not found.', 404);
    await commit(env, [
      setW(env, `memberships/${uid}__${plan}`, { uid, email: member.email || '', name: member.name || '', plan, kind: 'monthly', status: action === 'end' ? 'ended' : 'active',
        anchor: cont ? new Date(m.anchor) : now, paidUntil, updatedAt: now, note: `${action === 'end' ? 'Ended' : `+${n} days`} by ${user.email}`, createdAt: m?.createdAt ? new Date(m.createdAt) : now }),
      setW(env, `users/${uid}/subscriptions/${plan}`, { name: pl.title, plan: 'Monthly', price: m?.price ?? pl.price, period: '30 days', renewsAt: paidUntil, status: action === 'end' ? 'Ended' : 'Active' }),
    ]);
    return json(req, { ok: true, paidUntil });
  }

  // Put an account on hold (no checkout, downloads or unlocks) or release it.
  if (path === '/admin/suspend' && req.method === 'POST') {
    if (!can(['manager'])) return fail(req, 'Your role can\'t suspend accounts.', 403);
    const { uid, suspended } = await req.json();
    if (!uid || !(await getDoc(env, `users/${uid}`))) return fail(req, 'Member not found.', 404);
    await setDoc(env, `users/${uid}`, { suspended: !!suspended, suspendedBy: user.email, suspendedAt: new Date() }, { merge: true });
    return json(req, { ok: true, suspended: !!suspended });
  }

  if (path === '/admin/licence' && req.method === 'POST') {
    if (!can(['manager'])) return fail(req, 'Your role can\'t change product keys.', 403);
    const r = await licence.adminAction(env, await req.json().catch(() => ({})), user.email, { sendKeyEmail });
    return r.error ? fail(req, r.error, r.status) : json(req, r);
  }

  if (path === '/admin/summary' && req.method === 'POST') {
    if (!can(['manager'])) return fail(req, 'Not allowed.', 403);
    const { period = 'daily' } = await req.json().catch(() => ({}));
    const ok = await sendSummary(env, period === 'weekly' ? 7 : 1);
    return ok ? json(req, { ok }) : fail(req, 'The email service did not accept the message.', 502);
  }
  return fail(req, 'Not found.', 404);
}

// ---------------------------------------------------------------- summaries
async function sendSummary(env, n) {
  const keys = Array.from({ length: n }, (_, i) => dayKey(new Date(Date.now() - (i + 1) * 864e5)));
  const from = new Date(Date.now() - (n + 1) * 864e5);
  const get = async coll => Promise.all(keys.map(k => getDoc(env, `${coll}/${k}`).catch(() => null)));
  const [stats, events, users, leads, tickets] = await Promise.all([get('stats'), get('events'),
    query(env, 'users', [['createdAt', 'GREATER_THAN_OR_EQUAL', from]]).catch(() => []),
    query(env, 'leads', [['createdAt', 'GREATER_THAN_OR_EQUAL', from]]).catch(() => []),
    query(env, 'tickets', [], { allDescendants: true }).then(t => t.filter(x => x.status === 'Open')).catch(() => [])]);
  const inKeys = x => keys.includes(dayKey(x.createdAt));
  const s = (arr, f) => arr.reduce((t, d) => t + (d?.[f] || 0), 0);
  const sold = {};
  events.forEach(e => Object.entries(e?.sold || {}).forEach(([id, c]) => { sold[id] = (sold[id] || 0) + c; }));
  const top = Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, c]) => [PRODUCTS.find(p => p.id === id)?.title || id, c]);
  const label = n === 1 ? keys[0] : `${keys[n - 1]} to ${keys[0]}`;
  return notify(env, `GRIT ${n === 1 ? 'daily' : 'weekly'} summary · ${label}`, summaryFields({ label,
    visitors: s(stats, 'visitors'), views: s(stats, 'views'), orders: s(events, 'orders'), revenue: s(events, 'revenue') + s(events, 'services'), refunds: s(events, 'refunds'),
    signups: users.filter(inKeys).length, leads: leads.filter(inKeys).length, tickets: tickets.length, top }));
}

async function health(req, env) {
  const out = { ziinaKey: !!env.ZIINA_API_KEY, webhookSecret: !!env.ZIINA_WEBHOOK_SECRET, files: !!env.FILES, database: false, live: false };
  try { out.live = !!(await config(env, 'payments', { live: false })).live; out.database = true; } catch (e) { out.databaseError = String(e.message).slice(0, 200); }
  return json(req, out);
}

export const _test = { fulfil, revokeOrder, renewals, resetRelease: () => { releaseMemo = null; } };

// Free files under R2 public/ for dl.grittech.io and /dl/. Keys are plain relative paths; anything that could step
// outside public/ is refused, and only GET and HEAD answer.
const PUBLIC_TYPES = { json: 'application/json', txt: 'text/plain; charset=utf-8', md: 'text/markdown; charset=utf-8', zip: 'application/zip', gz: 'application/gzip', xz: 'application/x-xz', apk: 'application/vnd.android.package-archive' };
export async function publicFile(req, env, rel) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
  let key;
  try { key = decodeURIComponent(rel); } catch { return new Response('not found', { status: 404 }); }
  if (!key || key.length > 512 || key.split('/').some(p => !p || p === '.' || p === '..') || /[\\\0]/.test(key)) return new Response('not found', { status: 404 });
  const obj = req.method === 'HEAD' ? await env.FILES.head(`public/${key}`) : await env.FILES.get(`public/${key}`);
  if (!obj) return new Response('not found', { status: 404 });
  const ext = key.split('.').pop().toLowerCase();
  const headers = new Headers({ 'content-type': PUBLIC_TYPES[ext] || 'application/octet-stream', 'content-length': String(obj.size), etag: obj.httpEtag, 'cache-control': ext === 'json' || ext === 'apk' ? 'no-cache' : 'public, max-age=86400', 'access-control-allow-origin': '*' });
  if (ext === 'apk') headers.set('content-disposition', `attachment; filename="${key.split('/').pop()}"`); // phones save it, not show it
  return new Response(req.method === 'HEAD' ? null : obj.body, { headers });
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    try {
      if (url.hostname === 'dl.grittech.io') return await publicFile(req, env, url.pathname.slice(1));
      if (path.startsWith('/dl/')) return await publicFile(req, env, url.pathname.slice(4));
      if (path === '/health') return health(req, env);
      if (path.startsWith('/get/office/') && (req.method === 'GET' || req.method === 'HEAD')) return await officeDownload(req, env, path.slice(12));
      if (path === '/checkout' && req.method === 'POST') return await checkout(req, env);
      if (path.startsWith('/order/') && req.method === 'GET') return await orderStatus(req, env, path.slice(7));
      if (path === '/webhook' && req.method === 'POST') return await webhook(req, env);
      if (path === '/waitlist' && req.method === 'POST') return await waitlist(req, env);
      if (path.startsWith('/beta/') && req.method === 'POST') return await betaApi(req, env, path, { json, fail });
      if (path === '/licence/offer' && req.method === 'GET') return json(req, await officeOffer(env));
      // The Admin price overrides for the site (src/page.js), from the cached copy: no Firestore read per visitor.
      if (path === '/catalog' && req.method === 'GET') return new Response(JSON.stringify(await catalogDocs(env)), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=60', ...cors(req) } });
      if (path === '/licence/source' && req.method === 'POST') return await officeSource(req, env);
      if (path === '/licence/trial-key' && (req.method === 'GET' || req.method === 'POST')) return await myTrialKey(req, env);
      const lm = path.match(/^\/licence\/(activate|check|release)$/);
      if (lm && req.method === 'POST') {
        const r = await licence[lm[1]](env, await req.json().catch(() => ({})));
        return r.error ? json(req, { error: r.error, code: r.code }, r.status) : json(req, r);
      }
      if (path === '/me/access' && req.method === 'GET') return await myAccess(req, env);
      if (path === '/unlock' && req.method === 'POST') return await unlock(req, env);
      if (path === '/plan/cancel' && req.method === 'POST') return await planCancel(req, env);
      if (path === '/download' && req.method === 'POST') return await downloadLink(req, env);
      if (path === '/release/sync' && req.method === 'POST') return await releaseSync(req, env);
      if (path === '/auth/verify-email' && req.method === 'POST') return await sendVerifyEmail(req, env);
      if (path === '/marketing/consent' && req.method === 'POST') return await marketingConsent(req, env);
      if (path === '/file' && req.method === 'GET') return await serveFile(req, env);
      if (path === '/share' && req.method === 'POST') return await saveShare(req, env, { json, fail });
      if (path.startsWith('/s/') && req.method === 'GET') return await serveShare(req, env, path.slice(3));
      if (path.startsWith('/film/')) return await filmApi(req, env, path, { json, fail, ziina, config, orderId, syncWithZiina });
      if (path.startsWith('/receipts/')) return await receiptsApi(req, env, path, { json, fail, ziina, config, orderId, syncWithZiina });
      if (path === '/coffee' || path.startsWith('/coffee/')) return await coffeeApi(req, env, path, { json, fail, ziina, config, orderId, syncWithZiina });
      if (path.startsWith('/kit/')) return await kitApi(req, env, path, { json, fail, ziina, config, orderId, syncWithZiina });
      if (path.startsWith('/enquiry/')) return await enquiryApi(req, env, path);
      if (path.startsWith('/admin/')) return await admin(req, env, path);
      if (path === '/') return Response.redirect(env.SITE, 302);
      return fail(req, 'Not found.', 404);
    } catch (e) {
      console.error(e);
      if (e.status === 503) return fail(req, e.message, 503);
      return fail(req, 'Something went wrong. Please try again.', 500);
    }
  },
  async scheduled(event, env, ctx) {
    if (event.cron === '*/15 * * * *') {
      ctx.waitUntil(newAccountAlerts(env).catch(e => console.error('new account alerts', e)));
      ctx.waitUntil(officeRelease(env).catch(e => console.error('office release refresh', e))); // keeps the saved installer list warm
      return;
    }
    const alerts = await config(env, 'alerts', { daily: true, weekly: true });
    const monday = new Date().getUTCDay() === 1;
    ctx.waitUntil(renewals(env).catch(e => console.error('renewals', e)));
    if (alerts.daily) ctx.waitUntil(sendSummary(env, 1));
    ctx.waitUntil(enquiryDigest(env).catch(e => console.error('enquiry digest', e)));
    if (alerts.weekly && monday) ctx.waitUntil(sendSummary(env, 7));
  },
};
