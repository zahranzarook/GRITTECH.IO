// Village Life and Village Cricket on the website: every jersey and bat, now and later, for $2.99 once. Paid with Ziina, with no
// GRIT account. Badges are not part of it: they are only earned with runs. The phone and Windows apps use their own stores instead.
//
//   POST /kit/checkout { }                 -> { order, url }     Ziina's payment page; the buyer comes back to the game with ?kit=order
//   POST /kit/check    { order, device }   -> { status }         paid | pending | failed | canceled | refunded | none | full
//
// The order number is also the buyer's code: typed on another phone or computer it opens everything there too, on DEVICES of them
// at most, so one code can't open the game for everybody. device = a random number the game made for itself.
// Firestore: orders/{id} (kind "kit", uid null, devices).
import { getDoc, setDoc } from './google.js';

export const PRICE = 299, DEVICES = 10; // cents, USD
const GAME = 'https://villagelife.grittech.io/cricket', ID = 'village-life-kit';

export async function kitApi(req, env, path, h) {
  if (req.method !== 'POST') return h.fail(req, 'Not found.', 404);
  if (path === '/kit/checkout') return checkout(req, env, h);
  if (path === '/kit/check') return check(req, env, h);
  return h.fail(req, 'Not found.', 404);
}

async function checkout(req, env, { json, fail, ziina, config, orderId }) {
  const pay = await config(env, 'payments', { live: false }), id = orderId();
  const item = { id: ID, title: 'Village Life: all jerseys and bats', category: 'Game', kind: 'kit', price: PRICE, regular: PRICE };
  await setDoc(env, `orders/${id}`, { uid: null, email: '', name: '', items: [item], amount: PRICE, currency: 'USD', status: 'pending', kind: 'kit',
    test: !pay.live, source: 'village-life', devices: [], createdAt: new Date() });
  const back = `${GAME}?kit=${id}`;
  try {
    const intent = await ziina(env, '/payment_intent', { method: 'POST', body: JSON.stringify({
      amount: PRICE, currency_code: 'USD', message: `Village Life, all jerseys and bats (order ${id})`.slice(0, 100),
      success_url: back, cancel_url: back, failure_url: back, test: !pay.live, operation_id: crypto.randomUUID(),
    }) });
    await setDoc(env, `orders/${id}`, { intentId: intent.id, url: intent.redirect_url }, { merge: true });
    return json(req, { order: id, url: intent.redirect_url });
  } catch (e) {
    await setDoc(env, `orders/${id}`, { status: 'failed', error: String(e.message).slice(0, 300) }, { merge: true });
    return fail(req, 'The payment page could not open. Please try again in a minute.', 502);
  }
}

// Only Ziina's own answer opens anything: the address in the browser proves nothing.
async function check(req, env, { json, syncWithZiina }) {
  const b = (await req.json().catch(() => ({}))) || {}, id = String(b.order || '').trim().toUpperCase(), device = String(b.device || '');
  if (!/^G\d{6}-[A-Z0-9]{8}$/.test(id) || !/^[a-z0-9]{16,40}$/.test(device)) return json(req, { status: 'none' });
  let order = await getDoc(env, `orders/${id}`);
  if (order?.kind !== 'kit') return json(req, { status: 'none' });
  try { order = await syncWithZiina(env, order); } catch { /* the stored status */ }
  if (order.status !== 'paid') return json(req, { status: order.status });
  const devices = order.devices || [];
  if (!devices.includes(device)) {
    if (devices.length >= DEVICES) return json(req, { status: 'full' });
    await setDoc(env, `orders/${id}`, { devices: [...devices, device] }, { merge: true });
  }
  return json(req, { status: 'paid', order: id });
}
