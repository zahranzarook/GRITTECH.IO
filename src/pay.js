// Real checkout: the cart (localStorage 'grit-cart') goes to the GRIT payments server, which checks the
// prices, creates the order and sends the buyer to Ziina's secure payment page. Buyers sign in first,
// so their files and licence land in My Purchases. The Firebase SDK loads only when checkout starts.
import { trackEvent } from './track.js';
import './stale-reload.js';
import './idle.js'; // 15-minute idle sign-out on every page that can be signed in

export const PAY_API = 'https://pay.grittech.io';
const CART_KEY = 'grit-cart';
const PENDING = 'grit-checkout-pending';
const readCart = () => { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; } };
const store = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* */ } };

export async function currentUser() {
  const { auth } = await import('./firebase.js');
  if (!auth) return null;
  await auth.authStateReady();
  return auth.currentUser;
}

// Authenticated call to the payments server.
export async function payApi(path, { method = 'GET', body, raw, headers = {} } = {}) {
  const user = await currentUser();
  const h = { ...headers };
  if (user) h.authorization = `Bearer ${await user.getIdToken()}`;
  if (body !== undefined && !raw) h['content-type'] = 'application/json';
  const res = await fetch(PAY_API + path, { method, headers: h, body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(j.error || 'The payment server is not reachable. Please try again.'), { status: res.status });
  return j;
}

// Starts checkout for everything in the cart. toast(msg) shows errors; btn (optional) shows progress.
export async function startCheckout(toast = alert, btn) {
  const items = readCart().map(p => p.id);
  if (!items.length) { toast('Your cart is empty.'); return; }
  const label = btn?.textContent;
  if (btn) { btn.disabled = true; btn.textContent = 'Opening secure checkout…'; }
  try {
    const user = await currentUser();
    if (!user) {
      store(PENDING, '1');
      location.href = '/account/?mode=signup&next=checkout';
      return;
    }
    if (!user.emailVerified) await user.reload().catch(() => {});
    if (!user.emailVerified) {
      store(PENDING, '1');
      location.href = '/account/?next=checkout';
      return;
    }
    store(PENDING, null);
    trackEvent('funnel', 'begin_checkout');
    let source = '';
    try { source = sessionStorage.getItem('grit-campaign') || ''; } catch { /* */ }
    const r = await payApi('/checkout', { method: 'POST', body: { items, source } });
    location.href = r.url;
  } catch (e) {
    toast(e.message || 'Checkout could not start. Please try again.');
    if (btn) { btn.disabled = false; btn.textContent = label; }
  }
}

// After signing in from checkout, the account page calls this to carry on.
export const checkoutPending = () => { try { return localStorage.getItem(PENDING) === '1' && readCart().length > 0; } catch { return false; } };

window.gritCheckout = startCheckout;
