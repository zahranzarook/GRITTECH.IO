// One-time in-app unlocks paid with Ziina, with no GRIT account: GRIT Film Studio (all styles, Mac) and
// GRIT Receipts Pro (the Android beta from grittech.io, which isn't on Google Play and can't use Play billing).
// Both work the same way; below, "Mac" also means "phone" for GRIT Receipts (/receipts/checkout|unlock|done).
//
//   POST /film/checkout  { device }            -> { order, url }   Ziina payment page for $9.99
//   POST /film/unlock    { device }            -> { status, order, unlock? }
//        The app polls this after opening the payment page. The server asks Ziina itself whether this Mac's order is
//        paid; only then it returns an unlock signed for this Mac. The same call restores it after a reinstall on the
//        same Mac. Pay once, unlock this Mac: there is no moving it to other Macs.
//        A refunded order answers status "refunded" and no unlock; the app then locks the extra styles again.
//   GET  /film/done?s=success|cancel           the page Ziina sends the buyer back to
//
// The device id is the app's anonymous hash of the Mac's hardware id (never the hardware id itself).
// Firestore: orders/{id} (kind "film", uid null, device) and filmDevices/{device} → { order, at }.
// The unlock is signed with GRIT's Ed25519 key over "GRIT Film Studio unlock\n" + JSON, so it can't be
// used as a GRIT AI Office key or activation (licence.signNote).
import { getDoc, setDoc } from './google.js';
import { signNote } from './licence.js';

export const FILM_ID = 'grit-film-studio-unlock';
export const FILM_PRICE = 999; // cents, USD
export const FILM_DOMAIN = 'GRIT Film Studio unlock';

// What differs between the apps. kind is the order kind in Firestore; devices/{device} remembers the order.
export const FILM = { app: 'GRIT Film Studio', base: '/film', kind: 'film', id: FILM_ID, price: FILM_PRICE, domain: FILM_DOMAIN, p: 'grit-film-studio',
  title: 'GRIT Film Studio: all styles', message: 'GRIT Film Studio, all styles', devices: 'filmDevices', source: 'film-studio',
  done: ['Go back to GRIT Film Studio. It unlocks every style by itself in a few seconds.', 'Nothing was charged. Go back to GRIT Film Studio and press Unlock to try again.'] };
export const RECEIPTS = { app: 'GRIT Receipts', base: '/receipts', kind: 'receipts', id: 'grit-receipts-pro-android', price: 999, domain: 'GRIT Receipts Pro unlock', p: 'grit-receipts',
  title: 'GRIT Receipts Pro (Android)', message: 'GRIT Receipts Pro', devices: 'receiptsDevices', source: 'grit-receipts-android',
  done: ['Go back to the GRIT Receipts app. Pro unlocks by itself in a few seconds.', 'Nothing was charged. Go back to GRIT Receipts and tap Unlock Pro to try again.'] };
const DEVICE = /^[0-9a-f]{32,64}$/;
const REUSE_MS = 30 * 60 * 1000; // a second click within 30 minutes reuses the same payment page

export const filmApi = (req, env, path, h) => unlockApi(FILM, req, env, path, h);
export const receiptsApi = (req, env, path, h) => unlockApi(RECEIPTS, req, env, path, h);

async function unlockApi(P, req, env, path, h) {
  const { fail } = h;
  if (path === `${P.base}/done` && req.method === 'GET') return donePage(P, new URL(req.url).searchParams.get('s'));
  if (req.method !== 'POST') return fail(req, 'Not found.', 404);
  const b = await req.json().catch(() => ({}));
  const device = String(b.device || '').toLowerCase();
  if (!DEVICE.test(device)) return fail(req, `This copy of ${P.app} needs updating.`);
  if (path === `${P.base}/checkout`) return checkout(P, req, env, device, h);
  if (path === `${P.base}/unlock`) return unlock(P, req, env, device, h);
  return fail(req, 'Not found.', 404);
}

async function checkout(P, req, env, device, { json, fail, ziina, config, orderId }) {
  const mine = await getDoc(env, `${P.devices}/${device}`);
  if (mine?.order) {
    const o = await getDoc(env, `orders/${mine.order}`);
    if (o?.status === 'paid') return json(req, { order: o.id, paid: true });
    if (o?.status === 'pending' && o.url && Date.now() - +new Date(o.createdAt) < REUSE_MS) return json(req, { order: o.id, url: o.url });
  }
  const pay = await config(env, 'payments', { live: false });
  const id = orderId();
  const item = { id: P.id, title: P.title, category: 'App', kind: P.kind, price: P.price, regular: P.price };
  await setDoc(env, `orders/${id}`, { uid: null, email: '', name: '', items: [item], amount: P.price, currency: 'USD', status: 'pending', kind: P.kind,
    test: !pay.live, device, source: P.source, createdAt: new Date() });
  const back = s => `https://pay.grittech.io${P.base}/done?s=${s}`;
  try {
    const intent = await ziina(env, '/payment_intent', { method: 'POST', body: JSON.stringify({
      amount: P.price, currency_code: 'USD', message: `${P.message} (order ${id})`.slice(0, 100),
      success_url: back('success'), cancel_url: back('cancel'), failure_url: back('failed'),
      test: !pay.live, operation_id: crypto.randomUUID(),
    }) });
    await setDoc(env, `orders/${id}`, { intentId: intent.id, url: intent.redirect_url }, { merge: true });
    await setDoc(env, `${P.devices}/${device}`, { order: id, at: new Date() });
    return json(req, { order: id, url: intent.redirect_url });
  } catch (e) {
    await setDoc(env, `orders/${id}`, { status: 'failed', error: String(e.message).slice(0, 300) }, { merge: true });
    return fail(req, 'The payment page could not open. Please try again in a minute.', 502);
  }
}

async function unlock(P, req, env, device, { json, syncWithZiina }) {
  const id = (await getDoc(env, `${P.devices}/${device}`))?.order;
  if (!id) return json(req, { status: 'none' });
  let order = await getDoc(env, `orders/${id}`);
  if (!order || order.kind !== P.kind || order.device !== device) return json(req, { status: 'none' });
  try { order = await syncWithZiina(env, order); } catch { /* answer with the stored status */ }
  if (order.status !== 'paid') return json(req, { status: order.status, order: id });
  const note = await signNote(env, P.domain, { v: 1, p: P.p, d: device, o: id, i: new Date().toISOString() });
  return json(req, { status: 'paid', order: id, unlock: note });
}

function donePage(P, s) {
  const ok = s === 'success';
  const [title, text] = ok ? ['Payment received', P.done[0]] : ['Payment not completed', P.done[1]];
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${title} · ${P.app}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#101012;color:#eee;font:16px/1.5 -apple-system,system-ui,sans-serif}
main{max-width:420px;padding:32px;text-align:center}h1{font-size:24px;margin:0 0 8px}p{color:#aaa;margin:0}.i{font-size:44px;margin-bottom:12px}</style></head>
<body><main><div class="i">${ok ? '✓' : '×'}</div><h1>${title}</h1><p>${text}</p></main></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
