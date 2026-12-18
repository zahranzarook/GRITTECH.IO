// Who gets what, and at what price. Every price a customer pays is worked out here, on the server.
//
// Firestore (written only by this server):
//   memberships/{uid}__{plan}   one per member and plan
//       pass:    (older lifetime passes) { uid, email, name, plan, kind: 'pass', status, orderId, purchasedAt, products }
//       monthly: { uid, email, name, plan, kind: 'monthly', status: active | cancelled | expired | refunded | ended,
//                  anchor (start of this run of paid months), paidUntil, lastOrder, reminderFor }
//   users/{uid}/purchases/{id}    owned products (bought, from the Founder's Pass snapshot, or granted). Never removed
//                                 when a product is unpublished; removed only on a full refund.
//   users/{uid}/unlocks/{id}      products unlocked with the Noob to Nerd allowance (available while the membership is paid)
//   users/{uid}/allowances/{key}  { themes: [ids], ui: [ids], cycleStart, cycleEnd } one per 30-day cycle
//   users/{uid}/enrollments/{id}  paid Academy courses (lifetime)
//   users/{uid}/subscriptions/{plan}, users/{uid}/tools/{id}  copies the dashboard shows
//
// Rules:
//   Founder's Pass: $49 per 30 days. While paid, every eligible Market product (and the UI Bundle) downloads
//     without paying. Files downloaded keep their licence; new downloads need paid access. Not Academy, not Tools.
//     Older lifetime passes: the products in their snapshot are owned (purchases) and stay theirs.
//   Market subscriptions (products with monthly: true): 30 days of downloads per payment.
//   The GRIT UI Bundle was one of these until Dec 2026 and is now a one-time purchase: anyone who paid for it
//   under the 30-day model owns it for good (see entitlements: their membership becomes a purchase).
//   Noob to Nerd: while paid, 5 website themes + 5 UI kits / design assets can be unlocked per 30-day cycle.
//     A cycle counts unique products: downloading again is free. Unused unlocks don't roll over.
//     Unlocked products stay available while the membership is paid; they are not owned after it ends.
//   Monthly plans are paid 30 days at a time. Paying again before the end adds 30 days.
import { PRODUCTS, STORE, PLANS, COURSES, LICENCES } from '../../../src/data.js';
import { STUDIO_BUNDLE } from '../../../src/grit-studio.js';
import { getDoc, listDocs, query, commit, setW } from './google.js';

export const DAY = 864e5;
export const PASS = 'founders-pass';
export const NOOB = 'noob-to-nerd';
export const ALLOWANCE_NAMES = { themes: 'website themes', ui: 'UI kits and design assets' };
const catName = cat => (cat === 'studio' ? 'Grit Studio' : STORE.find(c => c.cat === cat)?.name || 'Product');
// Which allowance a Market category uses (none = not included in Noob to Nerd).
export const allowanceOf = cat => (cat === 'themes' ? 'themes' : cat === 'ui' || cat === 'assets' ? 'ui' : '');

// Catalogue = src/data.js + admin overrides in Firestore catalog/{id}.
// Products: price, salePrice, hidden (unpublished), pass (Founder's Pass eligible, default yes for paid products), files.
// Plans: live (sell a 'soon' plan), price.
let cache = { at: 0, map: {} };
let forceFresh = false;
export const clearCatalog = () => { cache.at = 0; forceFresh = true; }; // next reads go to Firestore

// The Admin overrides (catalog/{id}) are read from Firestore at most once an hour and kept as one JSON file in R2,
// so site visitors and checkouts don't each read every catalog doc (that used up the free daily Firestore reads).
// Admin saves call /admin/catalog-refresh, so a change shows within a minute. If Firestore can't be read (e.g. the
// daily quota is used up), the last saved copy is served instead.
const SNAP = 'cache/catalog.json', SNAP_TTL = 3600e3;
let snap = { at: 0, docs: null };
let inflight = null; // one Firestore read at a time; requests arriving meanwhile share it
export async function catalogDocs(env, { fresh = false } = {}) {
  if (forceFresh) { fresh = true; forceFresh = false; snap = { at: 0, docs: null }; }
  if (inflight && !fresh) return inflight;
  if (inflight) await inflight.catch(() => {}); // a fresh read waits for the one in progress, then reads again
  if (!fresh && snap.docs && Date.now() - snap.at < 60e3) return snap.docs;
  inflight = loadCatalogDocs(env, fresh);
  try { return await inflight; } finally { inflight = null; }
}
async function loadCatalogDocs(env, fresh) {
  let stale = null;
  if (!fresh) {
    try {
      const o = await env.FILES.get(SNAP);
      if (o) {
        const docs = JSON.parse(await new Response(o.body).text());
        if (Date.now() - Number(o.customMetadata?.at || 0) < SNAP_TTL) { snap = { at: Date.now(), docs }; return docs; }
        stale = docs;
      }
    } catch { /* no R2 copy yet */ }
  }
  let docs;
  try { docs = await listDocs(env, 'catalog'); } catch (e) {
    const keep = stale || snap.docs;
    if (keep) { snap = { at: Date.now(), docs: keep }; return keep; }
    throw e;
  }
  try { await env.FILES.put(SNAP, JSON.stringify(docs), { httpMetadata: { contentType: 'application/json' }, customMetadata: { at: String(Date.now()) } }); } catch { /* R2 unavailable: memory copy only */ }
  snap = { at: Date.now(), docs };
  return docs;
}
export async function refreshCatalog(env) { cache.at = 0; return catalogDocs(env, { fresh: true }); }

export async function catalog(env) {
  if (Date.now() - cache.at < 30e3) return cache.map;
  const over = Object.fromEntries((await catalogDocs(env)).map(d => [d.id, d]));
  const map = {};
  for (const p of PRODUCTS) {
    const o = over[p.id] || {};
    const regular = o.price ?? p.price;
    const price = o.salePrice ?? regular;
    const unpublished = !!o.hidden;
    // A placeholder with no files yet is listed but can't be bought.
    const comingSoon = !!p.placeholder && !o.files?.length && price > 0;
    map[p.id] = { id: p.id, kind: p.monthly ? 'monthly' : 'product', area: 'market', days: p.days || 30, title: p.title, cat: p.cat, category: catName(p.cat), price, regular,
      unpublished, hidden: unpublished || comingSoon, comingSoon, pass: price > 0 && (o.pass ?? p.pass ?? true), allowance: allowanceOf(p.cat),
      version: o.version || p.version || '1.0', files: o.files || [], added: p.added || '' };
  }
  // Grit Studio, all the apps: its download is every app's own files, so it goes on sale once every app has its
  // installers uploaded (or when switched on in Admin with catalog/{id}.live).
  const bundle = map[STUDIO_BUNDLE.id];
  if (bundle) {
    const apps = Object.values(map).filter(x => x.cat === 'studio' && x.id !== STUDIO_BUNDLE.id);
    const ready = !!over[STUDIO_BUNDLE.id]?.live || (apps.length > 0 && apps.every(x => x.files.length));
    Object.assign(bundle, { comingSoon: !ready && bundle.price > 0, hidden: bundle.unpublished || (!ready && bundle.price > 0) });
  }
  // Products taken out of src/data.js but with files still stored: owners keep downloading them.
  for (const [id, o] of Object.entries(over)) {
    if (map[id] || !o.files?.length || PLANS.some(x => x.id === id)) continue;
    map[id] = { id, kind: 'product', title: o.title || id, cat: '', category: 'Product', price: o.price || 0, regular: o.price || 0,
      unpublished: true, hidden: true, removed: true, pass: false, allowance: '', version: o.version || '1.0', files: o.files };
  }
  for (const pl of PLANS) {
    const o = over[pl.id] || {};
    map[pl.id] = { ...pl, kind: pl.kind, category: pl.area === 'market' ? 'Founder\'s Pass' : pl.area === 'academy' ? 'Academy membership' : 'Tool subscription',
      price: o.price ?? pl.price, regular: o.price ?? pl.price, hidden: !!o.hidden || (!!pl.soon && !o.live), files: [] };
  }
  for (const l of LICENCES) {
    const o = over[l.id] || {};
    map[l.id] = { ...l, kind: 'licence', category: 'Software licence', price: o.price ?? l.price, regular: o.price ?? l.price, hidden: !!o.hidden || (!!l.soon && !o.live), files: [] };
  }
  for (const c of COURSES) {
    const o = over[c.id] || {};
    map[c.id] = { ...c, kind: 'course', category: 'Academy course', price: o.price ?? c.price, regular: o.price ?? c.price, hidden: !!o.hidden, files: [] };
  }
  cache = { at: Date.now(), map };
  return map;
}

// Products a lifetime Founder's Pass (older orders and grants) included.
export const passSnapshot = cat => Object.values(cat).filter(p => p.kind === 'product' && p.pass && !p.unpublished && !p.removed).map(p => p.id);
// Market items an active Founder's Pass downloads without paying.
export const inPass = item => !!item && item.area === 'market' && !!item.cat && item.pass && !item.unpublished && !item.removed;

// The current 30-day cycle of a monthly membership.
export function cycleOf(m, now = Date.now()) {
  const anchor = +new Date(m.anchor);
  const k = Math.max(0, Math.floor((now - anchor) / (30 * DAY)));
  const start = anchor + k * 30 * DAY;
  return { key: `${m.plan}-${anchor}-${k}`, start: new Date(start), end: new Date(Math.min(start + 30 * DAY, +new Date(m.paidUntil))) };
}
// Products that were once sold 30 days at a time and are now a one-time purchase.
export const ONE_TIME_NOW = new Set(PRODUCTS.filter(p => !p.monthly).map(p => p.id));
const newKey = () => 'GRIT-' + Array.from({ length: 4 }, () => Array.from(crypto.getRandomValues(new Uint8Array(4)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('')).join('-');
export const isPaid = (m, now = Date.now()) => !!m && m.kind === 'monthly' && ['active', 'cancelled'].includes(m.status) && +new Date(m.paidUntil) > now;

// Everything one member has.
export async function entitlements(env, uid, now = Date.now()) {
  const [purchases, unlocks, members, enrollments, profile] = await Promise.all([
    listDocs(env, `users/${uid}/purchases`), listDocs(env, `users/${uid}/unlocks`),
    query(env, 'memberships', [['uid', 'EQUAL', uid]]), listDocs(env, `users/${uid}/enrollments`), getDoc(env, `users/${uid}`),
  ]);
  // Paid for a product under the old 30-day model and it's one-time now: it's theirs for good. The first time we
  // see them, the membership becomes a purchase (so it lists in My Purchases and downloads like any product).
  const ownedIds = new Set(purchases.map(p => p.id));
  const moved = members.filter(m => m.kind === 'monthly' && ONE_TIME_NOW.has(m.plan) && m.status !== 'refunded' && !ownedIds.has(m.plan));
  if (moved.length) {
    const at = new Date(now);
    const rows = moved.map(m => {
      const p = PRODUCTS.find(x => x.id === m.plan);
      return { id: m.plan, title: p.title, category: catName(p.cat), price: m.price ?? p.price, licence: 'Commercial', licenceKey: newKey(), version: p.version || '1.0',
        purchasedAt: m.anchor ? new Date(m.anchor) : at, orderId: m.lastOrder || '', invoiceId: m.lastOrder || '', source: 'monthly-to-lifetime' };
    });
    await commit(env, moved.flatMap((m, i) => { const { id, ...doc } = rows[i]; return [
      setW(env, `users/${uid}/purchases/${id}`, doc),
      setW(env, `memberships/${m.id}`, { status: 'ended', endedReason: 'now a one-time purchase', updatedAt: at }, { merge: true }),
      setW(env, `users/${uid}/subscriptions/${m.plan}`, { status: 'Ended' }, { merge: true }),
    ]; }));
    for (const r of rows) { purchases.push(r); }
    for (const m of moved) m.status = 'ended';
  }
  const plans = Object.fromEntries(members.map(m => [m.plan, m]));
  const pass = isPaid(plans[PASS], now) ? plans[PASS] : null;
  const subs = new Set(Object.values(plans).filter(m => isPaid(m, now)).map(m => m.plan));
  const noob = isPaid(plans[NOOB], now) ? plans[NOOB] : null;
  let allowance = null;
  if (noob) {
    const cyc = cycleOf(noob, now);
    const doc = await getDoc(env, `users/${uid}/allowances/${cyc.key}`);
    allowance = { ...cyc, doc, used: { themes: doc?.themes || [], ui: doc?.ui || [] }, limit: PLANS.find(p => p.id === NOOB).allowance };
  }
  return {
    uid, suspended: !!profile?.suspended,
    owned: new Set(purchases.map(p => p.id)), purchases,
    unlocked: new Set(unlocks.map(u => u.id)), unlocks,
    courses: new Set(enrollments.map(e => e.id)),
    plans, pass, subs, noob, allowance,
  };
}

// Owning Grit Studio (all the apps) owns every app in it.
export const ownsViaStudio = (item, ent) => item.cat === 'studio' && item.id !== STUDIO_BUNDLE.id && ent.owned.has(STUDIO_BUNDLE.id);

// The price this member pays for one catalogue item, 'owned' when it's theirs, or 'included' when an
// active Founder's Pass covers it.
export function priceFor(item, ent) {
  if (item.kind === 'product') {
    if (ent.owned.has(item.id) || ownsViaStudio(item, ent)) return 'owned';
    if (ent.pass && inPass(item)) return 'included';
    return item.price;
  }
  if (item.kind === 'monthly' && item.cat && ent.pass && inPass(item)) return 'included';
  if (item.kind === 'course') return ent.courses.has(item.id) ? 'owned' : item.price;
  return item.price; // monthly: paying again adds 30 days
}

// Can this member download this product's files?
export function canDownload(item, ent) {
  if (!item) return false;
  if (item.price === 0 && !item.removed) return true;
  if (ent.owned.has(item.id) || ownsViaStudio(item, ent)) return true;
  if (ent.pass && inPass(item)) return true;
  if (item.kind === 'monthly' && ent.subs.has(item.id)) return true;
  return ent.unlocked.has(item.id) && !!ent.noob;
}
