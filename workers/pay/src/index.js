// GRIT payments server (Cloudflare Worker, https://pay.grittech.io).
// Holds every secret: the Ziina API key, the Firebase service account and the signing keys.
// The website never sees them; it only calls the endpoints below.
//
//   GET  /health                     status of the payment setup (no secrets)
//   POST /checkout        (member)   cart -> order -> Ziina payment page (prices are checked here, never trusted from the browser)
//   GET  /order/:id                  order status; also confirms the payment with Ziina, so it works without webhooks
//   POST /webhook                    Ziina events (HMAC + IP checked)
//   POST /waitlist                   launch interest: Brevo list named after the tag (e.g. "GRIT Office") + Launches
//   POST /download        (member)   short-lived link to a file the member owns
//   GET  /file?...                   streams the file (signed link, 15 minutes)
//   POST /admin/refund               refund an order            (owner, manager)
//   POST /admin/payment-link         Ziina link for a service   (owner, manager, sales)
//   PUT  /admin/file/:product        upload a product file      (owner, manager)
//   DELETE /admin/file/:product      remove a product file      (owner, manager)
//   POST /admin/grant                give a product to a member (owner, manager)
//   POST /admin/summary              email the summary now      (owner, manager)
//   cron                             daily / weekly summary email
import { PRODUCTS, STORE } from '../../../src/data.js';
import { getDoc, listDocs, query, commit, setW, incW, setDoc, userFromToken, staffRole, toFields } from './google.js';
import { notify, summaryFields } from './mail.js';
import { upsertContact, leaveConsumerLists, listByName, LISTS, BOUGHT_LIST } from './brevo.js';

const ZIINA = 'https://api-v2.ziina.com/api';
const ZIINA_IPS = ['3.29.184.186', '3.29.190.95', '20.233.47.127', '13.202.161.181'];
const ORIGINS = /^https:\/\/((www\.)?grittech\.io|grittech-io(--[a-z0-9-]+)?\.web\.app|grittech-io\.firebaseapp\.com)$|^http:\/\/localhost:\d+$/;

// ---------------------------------------------------------------- helpers
const dayKey = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(d);
const rand = (n, abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789') => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => abc[b % abc.length]).join('');
const orderId = () => `G${dayKey().slice(2).replace(/-/g, '')}-${rand(8)}`;
const licenceKey = () => `GRIT-${rand(4)}-${rand(4)}-${rand(4)}-${rand(4)}`;
const catName = cat => STORE.find(c => c.cat === cat)?.name || 'Product';
const cents = usd => Math.round(Number(usd) * 100);

function cors(req) {
  const o = req.headers.get('origin') || '';
  return ORIGINS.test(o) ? { 'access-control-allow-origin': o, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', vary: 'origin' } : {};
}
const json = (req, data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...cors(req) } });
const fail = (req, msg, status = 400) => json(req, { error: msg }, status);

async function hmacHex(secret, text) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');
}
const sameHex = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

// Catalogue = src/data.js + admin changes in Firestore catalog/{id} (price, salePrice, hidden, files, version).
let catCache = { at: 0, map: {} };
async function catalog(env) {
  if (Date.now() - catCache.at < 30e3) return catCache.map;
  const over = Object.fromEntries((await listDocs(env, 'catalog')).map(d => [d.id, d]));
  const map = {};
  for (const p of PRODUCTS) {
    const o = over[p.id] || {};
    const price = o.salePrice ?? o.price ?? p.price;
    map[p.id] = { id: p.id, title: p.title, cat: p.cat, category: catName(p.cat), price, hidden: !!o.hidden || !!p.placeholder && !o.files?.length && price > 0,
      version: o.version || p.version || '1.0', files: o.files || [] };
  }
  catCache = { at: Date.now(), map };
  return map;
}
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
    for (const it of order.items) {
      const p = cat[it.id] || {};
      writes.push(setW(env, `users/${order.uid}/purchases/${it.id}`, {
        title: it.title, category: it.category || p.category || '', price: it.price / 100, licence: 'Commercial', licenceKey: licenceKey(),
        version: p.version || '1.0', purchasedAt: now, invoiceId: order.id, orderId: order.id,
      }));
      inc.push([['sold', it.id], 1], [['earned', it.id], it.price]);
    }
    writes.push(setW(env, `users/${order.uid}/invoices/${order.id}`, {
      title: order.items.map(i => i.title).join(', '), amount: order.amount / 100, status: order.amount ? 'Paid' : 'Free', paidAt: now, method: order.amount ? 'Ziina' : '—',
    }));
  } else inc.push([['services'], order.amount]);
  if (order.leadId) writes.push(setW(env, `leads/${order.leadId}`, { status: 'paid', updatedAt: now }, { merge: true }));
  writes.push(incW(env, `events/${day}`, inc));
  try { await commit(env, writes); }
  catch (e) { if (e.code === 'FAILED_PRECONDITION' || e.code === 'ABORTED') return { ...order, status: 'paid' }; throw e; } // already confirmed by the other path
  // Marketing: only buyers who opted in are added to Brevo, to their Bought lists.
  if (order.uid && order.email) {
    try {
      const u = await getDoc(env, `users/${order.uid}`);
      if (u?.marketing?.consent) {
        const lists = [...new Set(order.items.map(i => BOUGHT_LIST[i.category || (cat[i.id] || {}).category]).filter(Boolean))];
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

// Sign-up checkbox and account toggle. Consent is stored on the user; Brevo only hears about opted-in users.
async function marketingConsent(req, env) {
  const user = await userFromToken(env, req);
  if (!user) return json(req, { error: 'Sign in first.' }, 401);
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

// ---------------------------------------------------------------- routes
async function checkout(req, env) {
  const user = await userFromToken(env, req);
  if (!user) return fail(req, 'Please sign in to check out.', 401);
  const body = await req.json().catch(() => ({}));
  const ids = [...new Set((body.items || []).map(String))].slice(0, 30);
  if (!ids.length) return fail(req, 'Your cart is empty.');
  const cat = await catalog(env);
  const owned = new Set((await listDocs(env, `users/${user.uid}/purchases`)).map(d => d.id));
  const items = [];
  for (const id of ids) {
    const p = cat[id];
    if (!p || p.hidden) return fail(req, `"${p?.title || id}" is not available right now.`);
    if (owned.has(id)) continue; // already bought: don't charge twice
    items.push({ id, title: p.title, category: p.category, price: cents(p.price) });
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
  if (event === 'refund.status.updated') await setDoc(env, `orders/${order.id}`, { refundStatus: data.status, updatedAt: new Date() }, { merge: true });
  return new Response('ok');
}

async function downloadLink(req, env) {
  const user = await userFromToken(env, req);
  if (!user) return fail(req, 'Please sign in.', 401);
  const { productId } = await req.json().catch(() => ({}));
  const p = (await catalog(env))[productId];
  if (!p) return fail(req, 'Product not found.', 404);
  const owns = p.price === 0 || await getDoc(env, `users/${user.uid}/purchases/${productId}`) || await staffRole(env, user);
  if (!owns) return fail(req, 'You don\'t own this product yet.', 403);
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
async function admin(req, env, path) {
  const user = await userFromToken(env, req);
  const role = await staffRole(env, user);
  const can = roles => role === 'owner' || roles.includes(role);
  if (!role) return fail(req, 'Not allowed.', 403);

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
    if (full && order.uid) for (const it of order.items) writes.push({ delete: `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/users/${order.uid}/purchases/${it.id}` });
    await commit(env, writes);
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
      files = [...files.filter(f => f.key !== key), { key, name, size: mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(obj.size / 1024))} KB`, uploadedAt: new Date().toISOString() }];
    } else if (req.method === 'DELETE') {
      const key = new URL(req.url).searchParams.get('key');
      await env.FILES.delete(key);
      files = files.filter(f => f.key !== key);
    } else return fail(req, 'Method not allowed.', 405);
    await setDoc(env, `catalog/${pid}`, { files, updatedAt: new Date(), updatedBy: user.email }, { merge: true });
    catCache.at = 0;
    return json(req, { files });
  }

  if (path === '/admin/grant' && req.method === 'POST') {
    if (!can(['manager'])) return fail(req, 'Your role can\'t grant products.', 403);
    const { uid, productId } = await req.json();
    const p = (await catalog(env))[productId], member = await getDoc(env, `users/${uid}`);
    if (!p || !member) return fail(req, 'Member or product not found.', 404);
    const id = orderId();
    await setDoc(env, `orders/${id}`, { uid, email: member.email, name: member.name || '', items: [{ id: p.id, title: p.title, category: p.category, price: 0 }], amount: 0, currency: 'USD',
      status: 'pending', kind: 'grant', test: false, createdBy: user.email, createdAt: new Date() });
    await fulfil(env, await getDoc(env, `orders/${id}`));
    return json(req, { ok: true, order: id });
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

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
    const path = new URL(req.url).pathname.replace(/\/+$/, '') || '/';
    try {
      if (path === '/health') return health(req, env);
      if (path === '/checkout' && req.method === 'POST') return await checkout(req, env);
      if (path.startsWith('/order/') && req.method === 'GET') return await orderStatus(req, env, path.slice(7));
      if (path === '/webhook' && req.method === 'POST') return await webhook(req, env);
      if (path === '/waitlist' && req.method === 'POST') return await waitlist(req, env);
      if (path === '/download' && req.method === 'POST') return await downloadLink(req, env);
      if (path === '/marketing/consent' && req.method === 'POST') return await marketingConsent(req, env);
      if (path === '/file' && req.method === 'GET') return await serveFile(req, env);
      if (path.startsWith('/admin/')) return await admin(req, env, path);
      if (path === '/') return Response.redirect(env.SITE, 302);
      return fail(req, 'Not found.', 404);
    } catch (e) {
      console.error(e);
      return fail(req, 'Something went wrong. Please try again.', 500);
    }
  },
  async scheduled(event, env, ctx) {
    const alerts = await config(env, 'alerts', { daily: true, weekly: true });
    const monday = new Date().getUTCDay() === 1;
    if (alerts.daily) ctx.waitUntil(sendSummary(env, 1));
    if (alerts.weekly && monday) ctx.waitUntil(sendSummary(env, 7));
  },
};
