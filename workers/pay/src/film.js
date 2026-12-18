// GRIT Film Studio: unlock every style for a one-time payment, with no GRIT account.
//
//   POST /film/checkout  { device }            -> { order, url }   Ziina payment page for $9.99
//   POST /film/unlock    { device, order? }    -> { status, order, unlock? }
//        The app polls this after opening the payment page. Once Ziina confirms the payment it returns a signed
//        unlock for this Mac. Without `order` it looks up the last order this Mac paid for (reinstall on the same Mac).
//        With `order` it restores the purchase on another Mac (up to MAX_MACS per order).
//        A refunded order answers status "refunded" and no unlock; the app then locks the extra styles again.
//   GET  /film/done?s=success|cancel           the page Ziina sends the buyer back to
//
// The device id is the app's anonymous hash of the Mac's hardware id (never the hardware id itself).
// Firestore: orders/{id} (kind "film", uid null, devices: [ids]) and filmDevices/{device} → { order, at }.
// The unlock is signed with GRIT's Ed25519 key over "GRIT Film Studio unlock\n" + JSON, so it can't be
// used as a GRIT AI Office key or activation (licence.signNote).
import { getDoc, setDoc } from './google.js';
import { signNote } from './licence.js';

export const FILM_ID = 'grit-film-studio-unlock';
export const FILM_PRICE = 999; // cents, USD
export const FILM_DOMAIN = 'GRIT Film Studio unlock';
const MAX_MACS = 3;
const DEVICE = /^[0-9a-f]{32,64}$/;
const ORDER = /^G\d{6}-[A-Z0-9]{8}$/;
const REUSE_MS = 30 * 60 * 1000; // a second click within 30 minutes reuses the same payment page

export async function filmApi(req, env, path, h) {
  const { json, fail } = h;
  if (path === '/film/done' && req.method === 'GET') return donePage(new URL(req.url).searchParams.get('s'));
  if (req.method !== 'POST') return fail(req, 'Not found.', 404);
  const b = await req.json().catch(() => ({}));
  const device = String(b.device || '').toLowerCase();
  if (!DEVICE.test(device)) return fail(req, 'This copy of GRIT Film Studio needs updating.');
  if (path === '/film/checkout') return checkout(req, env, device, h);
  if (path === '/film/unlock') return unlock(req, env, device, String(b.order || '').trim().toUpperCase(), h);
  return fail(req, 'Not found.', 404);
}

async function checkout(req, env, device, { json, fail, ziina, config, orderId }) {
  const mine = await getDoc(env, `filmDevices/${device}`);
  if (mine?.order) {
    const o = await getDoc(env, `orders/${mine.order}`);
    if (o?.status === 'paid') return json(req, { order: o.id, paid: true });
    if (o?.status === 'pending' && o.url && Date.now() - +new Date(o.createdAt) < REUSE_MS) return json(req, { order: o.id, url: o.url });
  }
  const pay = await config(env, 'payments', { live: false });
  const id = orderId();
  const item = { id: FILM_ID, title: 'GRIT Film Studio: all styles', category: 'App', kind: 'film', price: FILM_PRICE, regular: FILM_PRICE };
  await setDoc(env, `orders/${id}`, { uid: null, email: '', name: '', items: [item], amount: FILM_PRICE, currency: 'USD', status: 'pending', kind: 'film',
    test: !pay.live, devices: [device], source: 'film-studio', createdAt: new Date() });
  const back = s => `https://pay.grittech.io/film/done?s=${s}`;
  try {
    const intent = await ziina(env, '/payment_intent', { method: 'POST', body: JSON.stringify({
      amount: FILM_PRICE, currency_code: 'USD', message: `GRIT Film Studio, all styles (order ${id})`.slice(0, 100),
      success_url: back('success'), cancel_url: back('cancel'), failure_url: back('failed'),
      test: !pay.live, operation_id: crypto.randomUUID(),
    }) });
    await setDoc(env, `orders/${id}`, { intentId: intent.id, url: intent.redirect_url }, { merge: true });
    await setDoc(env, `filmDevices/${device}`, { order: id, at: new Date() });
    return json(req, { order: id, url: intent.redirect_url });
  } catch (e) {
    await setDoc(env, `orders/${id}`, { status: 'failed', error: String(e.message).slice(0, 300) }, { merge: true });
    return fail(req, 'The payment page could not open. Please try again in a minute.', 502);
  }
}

async function unlock(req, env, device, given, { json, fail, syncWithZiina }) {
  let id = given;
  if (!id) id = (await getDoc(env, `filmDevices/${device}`))?.order || '';
  if (!id) return json(req, { status: 'none' });
  if (!ORDER.test(id)) return fail(req, 'That order number doesn\'t look right. It looks like G261218-ABCD2345.');
  let order = await getDoc(env, `orders/${id}`);
  if (!order || order.kind !== 'film') return fail(req, 'We couldn\'t find that order. Check the number in your Ziina receipt.', 404);
  try { order = await syncWithZiina(env, order); } catch { /* answer with the stored status */ }
  if (order.status !== 'paid') return json(req, { status: order.status, order: id });
  const devices = order.devices || [];
  if (!devices.includes(device)) {
    if (!given) return json(req, { status: 'none' }); // only the Mac that paid is restored without the order number
    if (devices.length >= MAX_MACS) return json(req, { status: 'limit', order: id, error: `This order already unlocks ${MAX_MACS} Macs. Email hello@grittech.io to move it.` });
    devices.push(device);
    await setDoc(env, `orders/${id}`, { devices }, { merge: true });
  }
  if (given) await setDoc(env, `filmDevices/${device}`, { order: id, at: new Date() });
  const note = await signNote(env, FILM_DOMAIN, { v: 1, p: 'grit-film-studio', d: device, o: id, i: new Date().toISOString() });
  return json(req, { status: 'paid', order: id, unlock: note });
}

function donePage(s) {
  const ok = s === 'success';
  const [title, text] = ok
    ? ['Payment received', 'Go back to GRIT Film Studio. It unlocks every style by itself in a few seconds.']
    : ['Payment not completed', 'Nothing was charged. Go back to GRIT Film Studio and press Unlock to try again.'];
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${title} · GRIT Film Studio</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#101012;color:#eee;font:16px/1.5 -apple-system,system-ui,sans-serif}
main{max-width:420px;padding:32px;text-align:center}h1{font-size:24px;margin:0 0 8px}p{color:#aaa;margin:0}.i{font-size:44px;margin-bottom:12px}</style></head>
<body><main><div class="i">${ok ? '✓' : '×'}</div><h1>${title}</h1><p>${text}</p></main></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
