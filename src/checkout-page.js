// /checkout/?order=…&s=success|cancel|failed — the page Ziina returns buyers to.
// Asks the payments server for the order; the server double-checks the payment with Ziina before marking it paid.
import { PAY_API } from './pay.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const q = new URLSearchParams(location.search);
const id = q.get('order') || '', back = q.get('s') || 'success';
const usd = c => '$' + (c / 100).toFixed(2);

function view(label, title, text, actions = [], items = []) {
  $('co-label').textContent = label;
  $('co-title').textContent = title;
  $('co-text').innerHTML = text;
  $('co-items').innerHTML = items.map(i => `<div class="mt-well px-4 py-3 text-sm text-softWhite flex justify-between gap-3"><span>${esc(i.title)}</span></div>`).join('');
  $('co-actions').innerHTML = actions.map(([t, href, primary]) => `<a href="${href}" class="mt-btn ${primary ? 'mt-btn--primary' : ''}">${t}</a>`).join('');
}

async function check(tries = 0) {
  let o;
  try {
    const r = await fetch(`${PAY_API}/order/${encodeURIComponent(id)}`);
    o = await r.json();
    if (!r.ok) throw new Error(o.error);
  } catch (e) {
    if (tries < 3) return setTimeout(() => check(tries + 1), 2000);
    return view('Checkout', 'We couldn\'t load this order.', `${esc(e.message || 'Please refresh in a minute.')} If you were charged, email <a class="text-industrialLime" href="mailto:hello@grittech.io?subject=Order%20${esc(id)}">hello@grittech.io</a> with order <b>${esc(id)}</b>.`, [['Refresh', location.href, true]]);
  }
  const test = o.test ? ' <span class="mt-pill">Test payment</span>' : '';
  if (o.status === 'paid') {
    if (o.kind === 'store' || o.kind === 'grant') { try { localStorage.setItem('grit-cart', '[]'); localStorage.removeItem('grit-checkout-pending'); } catch { /* */ } }
    return o.kind === 'service'
      ? view('Payment received', 'Thank you. Payment received.', `We've received ${usd(o.amount)} for order <b>${esc(id)}</b>.${test} We'll be in touch at your email shortly.`, [['Back to GRIT', '/', true]], o.items)
      : view('Order complete', 'You\'re all set.', `${o.amount ? `Payment of ${usd(o.amount)} received.` : 'Added to your account.'} Your files and licence are in My Purchases. Order <b>${esc(id)}</b>.${test}`,
        [['Go to My Purchases →', '/account/?tab=purchases', true], ['Keep browsing', '/#market']], o.items);
  }
  if (o.status === 'pending' && back === 'success' && tries < 30) {
    view('Checkout', 'Confirming your payment…', 'This takes a few seconds. Please keep this page open.', [], o.items);
    return setTimeout(() => check(tries + 1), 2000);
  }
  if (o.status === 'pending' && back === 'success')
    return view('Checkout', 'Still confirming with the bank.', `This can take a minute. We'll email you as soon as order <b>${esc(id)}</b> is confirmed, and it will appear in My Purchases.`, [['Check again', location.href, true], ['My account', '/account/']], o.items);
  if (o.status === 'failed' || back === 'failed')
    return view('Payment not completed', 'The payment didn\'t go through.', 'You haven\'t been charged. Your cart is saved, so you can try again or use another card.', [['Try again', '/#market', true]], o.items);
  return view('Payment cancelled', 'Payment cancelled.', 'No charge was made. Your cart is saved for when you\'re ready.', [['Back to the Market', '/#market', true]], o.items);
}

if (id) check(); else view('Checkout', 'No order to show.', 'Open your cart to check out.', [['Go to the Market', '/#market', true]]);
