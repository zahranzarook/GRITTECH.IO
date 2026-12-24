// "Buy me a coffee" for our games, paid with Ziina, with no GRIT account. First game: Dead Ceylon.
//
//   GET  /coffee?a=5         the page: $3, $5, $10, $20 or any amount ($2 to $500). a = the amount picked in the game
//   POST /coffee/checkout    { amount } in US dollars -> { order, url }   Ziina payment page
//   GET  /coffee/done?order= the page Ziina sends the buyer back to; it asks Ziina itself whether the order is paid
//
// A coffee is a thank-you payment to GRIT Technologies and unlocks nothing. The page never calls it a donation:
// in the UAE that word means collecting money for charity, which needs a permit (Federal Law No. 3 of 2021).
// Opened from the computer version of the game only. On iPhone and Android a tip goes through the store.
// Firestore: orders/{id} (kind "coffee", uid null).
import { getDoc, setDoc } from './google.js';
import { FONT, TITLE, STREET } from './coffee-art.js';

export const COFFEE_ID = 'dead-ceylon-coffee';
export const AMOUNTS = [3, 5, 10, 20]; // US dollars
const MIN = 200, MAX = 50000; // cents
const PAGE = 'https://pay.grittech.io/coffee';

// "7.5" or 7.5 -> 750 cents; null when it isn't an amount we take
export function toCents(v) {
  const s = String(v ?? '').trim();
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(s)) return null;
  const c = Math.round(Number(s) * 100);
  return c >= MIN && c <= MAX ? c : null;
}

export async function coffeeApi(req, env, path, h) {
  const url = new URL(req.url);
  if (path === '/coffee' && req.method === 'GET') return html(coffeePage(toCents(url.searchParams.get('a'))));
  if (path === '/coffee/checkout' && req.method === 'POST') return checkout(req, env, h);
  if (path === '/coffee/done' && req.method === 'GET') return done(env, url.searchParams, h);
  return h.fail(req, 'Not found.', 404);
}

async function checkout(req, env, { json, fail, ziina, config, orderId }) {
  const amount = toCents((await req.json().catch(() => ({}))).amount);
  if (!amount) return fail(req, 'Please enter an amount from $2 to $500.');
  const pay = await config(env, 'payments', { live: false });
  const id = orderId();
  const item = { id: COFFEE_ID, title: 'Dead Ceylon: a coffee for the makers', category: 'Game', kind: 'coffee', price: amount, regular: amount };
  await setDoc(env, `orders/${id}`, { uid: null, email: '', name: '', items: [item], amount, currency: 'USD', status: 'pending', kind: 'coffee',
    test: !pay.live, source: 'dead-ceylon', createdAt: new Date() });
  const back = s => `${PAGE}/done?order=${id}&s=${s}`;
  try {
    const intent = await ziina(env, '/payment_intent', { method: 'POST', body: JSON.stringify({
      amount, currency_code: 'USD', message: `Dead Ceylon, a coffee (order ${id})`.slice(0, 100),
      success_url: back('success'), cancel_url: back('cancel'), failure_url: back('failed'),
      test: !pay.live, operation_id: crypto.randomUUID(),
    }) });
    await setDoc(env, `orders/${id}`, { intentId: intent.id, url: intent.redirect_url }, { merge: true });
    return json(req, { order: id, url: intent.redirect_url });
  } catch (e) {
    await setDoc(env, `orders/${id}`, { status: 'failed', error: String(e.message).slice(0, 300) }, { merge: true });
    return fail(req, 'The payment page could not open. Please try again in a minute.', 502);
  }
}

// Only Ziina's own answer brings the thank-you: the address in the browser proves nothing.
async function done(env, q, { syncWithZiina }) {
  const id = q.get('order') || '';
  let order = /^G\d{6}-[A-Z0-9]{8}$/.test(id) ? await getDoc(env, `orders/${id}`) : null;
  if (order?.kind !== 'coffee') order = null;
  if (order) try { order = await syncWithZiina(env, order); } catch { /* the stored status */ }
  if (order?.status === 'paid') return html(shell('Thank you', `<h1>Thank you</h1><p>Your $${money(order.amount)} coffee has arrived. You just helped us build the next amazing game for you, for free.</p><p>You can close this page and go back to the game.</p>`));
  if (order?.status === 'pending' && q.get('s') === 'success') return html(shell('One moment', '<h1>One moment</h1><p>Your bank is still confirming the payment. There is nothing more to do, and you can close this page.</p>'));
  return html(shell('Not paid', `<h1>No coffee this time</h1><p>The payment was not completed.</p><a class="go" href="/coffee">Try again</a>`));
}

const money = c => (c % 100 ? (c / 100).toFixed(2) : String(c / 100));
const html = body => new Response(body, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer' } });

const shell = (title, main) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><meta name="theme-color" content="#070808"><title>${title} · Dead Ceylon</title>
<style>@font-face{font-family:Ops;src:url(data:font/woff2;base64,${FONT}) format("woff2")}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;grid-template-columns:minmax(0,1fr);background:#070808;color:#ece6d8;font:17px/1.5 Arial,"Helvetica Neue",sans-serif}
body::before{content:"";position:fixed;inset:0;z-index:-1;background:linear-gradient(#070808a6,#070808d9),url(data:image/webp;base64,${STREET}) center/cover}
main{width:min(500px,100%);padding:28px 20px;text-align:center}.logo{width:min(300px,76%);height:auto;display:block;margin:0 auto 22px}
h1{font:400 30px/1.15 Ops,Arial;margin:0 0 10px}p{margin:0 0 10px;color:#d0c9ba}
.pick{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;min-width:0;margin:24px 0 10px;padding:0;border:0}
.pick label{position:relative;cursor:pointer}.pick input{position:absolute;inset:0;opacity:0;margin:0;width:100%;height:100%;cursor:pointer}
.pick span{display:block;font:400 24px/60px Ops,Arial;background:#080909d9;border:1.5px solid #8c847a}
.pick input:checked+span{background:#8c1c16;border-color:#ce3c30}.pick input:focus-visible+span,.own:focus-within,button:focus-visible,a:focus-visible{outline:3px solid #ece6d8;outline-offset:2px}
.own{display:flex;align-items:center;gap:8px;background:#080909d9;border:1.5px solid #8c847a;padding:0 16px;height:60px;cursor:text}.own.on{border-color:#ce3c30}
.own b{font:400 24px Ops,Arial}.own input{flex:1;min-width:0;background:none;border:0;outline:0;color:inherit;font:400 24px Ops,Arial}.own input::placeholder{color:#a8a196;font:17px Arial,sans-serif}
button,.go{display:block;width:100%;margin-top:14px;background:#8c1c16;border:1.5px solid #ce3c30;color:#ece6d8;font:400 22px/62px Ops,Arial;text-decoration:none;cursor:pointer}button:hover,.go:hover{background:#a5241c}button:disabled{opacity:.6;cursor:wait}
#e{color:#ff9a8f;min-height:26px;margin:10px 0 0}small{display:block;font-size:14px;line-height:1.5;color:#b5aea1;margin-top:8px}small a{color:inherit}</style></head>
<body><main><img class="logo" src="data:image/webp;base64,${TITLE.webp}" width="${TITLE.w}" height="${TITLE.h}" alt="Dead Ceylon">${main}</main></body></html>`;

function coffeePage(chosen) {
  const dollars = chosen ? chosen / 100 : 5, own = !AMOUNTS.includes(dollars);
  return shell('Buy me a coffee', `<h1>Buy me a coffee</h1><p>Love Dead Ceylon? Your coffee helps us build more amazing games like this for you, for free.</p>
<form id="f"><fieldset class="pick" aria-label="Amount in US dollars">${AMOUNTS.map(a => `<label><input type="radio" name="a" value="${a}"${a === dollars ? ' checked' : ''}><span>$${a}</span></label>`).join('')}</fieldset>
<label class="own${own ? ' on' : ''}"><b>$</b><input id="o" inputmode="decimal" autocomplete="off" maxlength="6" placeholder="Or enter your amount" aria-label="Your own amount in US dollars"${own ? ` value="${money(chosen)}"` : ''}></label>
<button id="b">Pay</button><p id="e" role="alert"></p></form>
<small>A thank-you to the makers. It unlocks nothing in the game.<br>Paid securely with Ziina to GRIT Technologies FZE LLC. Questions: <a href="mailto:hello@grittech.io">hello@grittech.io</a></small>
<script>const f=document.getElementById('f'),o=document.getElementById('o'),b=document.getElementById('b'),e=document.getElementById('e'),r=[...f.elements.a];
const val=()=>o.value.trim()||(r.find(x=>x.checked)||{}).value||'';
const show=()=>{o.parentNode.classList.toggle('on',!!o.value.trim());const v=val().replace(',','.');b.textContent=/^\\d{1,3}(\\.\\d{1,2})?$/.test(v)?'Pay $'+v:'Pay';e.textContent=''};
r.forEach(x=>x.onchange=()=>{o.value='';show()});o.oninput=()=>{if(o.value.trim())r.forEach(x=>x.checked=false);show()};
f.onsubmit=async ev=>{ev.preventDefault();b.disabled=true;e.textContent='';try{const s=await fetch('/coffee/checkout',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({amount:val().replace(',','.')})});const j=await s.json();if(!j.url)throw new Error(j.error);location.href=j.url}catch(x){e.textContent=x instanceof TypeError||!x.message?'No connection. Please try again.':x.message;b.disabled=false}};
addEventListener('pageshow',()=>{b.disabled=false});show()</script>`);
}
