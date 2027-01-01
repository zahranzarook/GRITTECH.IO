// Every jersey and bat, now and later, for $2.99 once: the window that opens on a locked one. First the runs that open it, then the price.
// Badges are never for sale. The website pays with Ziina (workers/pay/src/kit.js) and gets a code for other devices; the iPhone, Mac and
// Android apps and the Windows version buy it from their own store, with the store's price. Where nothing can be bought, the window shows only the runs.
import { till } from './till.js';
const $ = (i) => document.getElementById(i), PAY = 'https://pay.grittech.io/kit/', num = (n) => n.toLocaleString('en-US');
const WHERE = window.Capacitor?.getPlatform?.() ?? 'web', WEB = WHERE === 'web', PHONE = WHERE === 'ios' || WHERE === 'android';

// bought(): everything is open from now on, draw again. tap: sound
export function unlockAll({ store, tap, bought }) {
  const ID = `${window.WORLD ? 'villagecricket' : 'villagelife'}_all_kit`, Shop = till(), Win = WHERE === 'windows' ? window.villageStore : null;
  let price = WEB ? '$2.99' : '', busy = false, item = null;
  const mine = () => store.get('all', null), open = (v) => { store.set('all', { at: Date.now(), ...v }); bought(item); };
  document.head.insertAdjacentHTML('beforeend', `<style>#buy{background:#101b2ac9;justify-content:center;z-index:7}#buy .sheet{width:min(400px,calc(100vw - 24px));max-height:100%;overflow-y:auto;overscroll-behavior:contain;padding:16px 16px 6px}#buy img{width:116px;height:116px;object-fit:contain;background:#bfe6ee;border:3.5px solid var(--ink);border-radius:18px;display:block;margin:0 auto 10px}
#buy .r{background:#fff;border:3px solid var(--ink);border-radius:15px;padding:9px 12px;margin-top:11px;font-weight:800;font-size:17px;line-height:1.25}#buy .r small{display:block;font:600 14.5px/1.3 Baloo;margin-top:2px}#buy .bar{height:13px;border:2.5px solid var(--ink);border-radius:9px;background:#d9ccb0;overflow:hidden;margin-top:7px}#buy .bar i{display:block;height:100%;background:var(--y)}
#buy .or{font:400 21px/1 Bangers;margin:11px 0 0}#buy .go{width:100%;font-size:26px;line-height:1.05;padding:12px 10px 9px;margin-top:9px;border-radius:18px;box-shadow:0 5px 0 var(--ink)}#buy .go:disabled{opacity:.6}#buy p{margin:10px 4px 0;font-size:14.5px}#buy p:empty,#buy [hidden]{display:none}#buy .txt{font-size:16px;padding:9px 12px}#uSay{font-weight:800}#uSay.bad{color:#b3230f}
#uIn{display:flex;gap:8px;margin-top:9px}#uIn input{flex:1;min-width:0;height:48px;border:3.5px solid var(--ink);border-radius:14px;background:#fff;color:var(--ink);font:800 17px/1 Baloo;padding:0 11px;text-transform:uppercase;user-select:text;-webkit-user-select:text;touch-action:auto}#uIn button{height:48px;padding:3px 16px 0;border:3.5px solid var(--ink);border-radius:14px;background:var(--t);font:400 21px/1 Bangers}
#uMine{margin:2px 0 8px;font-size:14.5px}#uMine b{user-select:text;-webkit-user-select:text;white-space:nowrap}#uMine:empty{display:none}
@media(max-height:480px){#buy .sheet{width:min(620px,calc(100vw - 24px));padding:10px 14px 2px}#buy img{float:left;width:84px;height:84px;margin:0 12px 6px 0}#buy .r{margin-left:98px;margin-top:6px}#buy .or{clear:both}#buy .or{margin-top:7px}#buy .go{margin-top:7px;font-size:23px;padding:9px 10px 6px}}</style>`);
  $('kit').insertAdjacentHTML('afterend', `<div id="buy" class="panel" role="dialog" aria-labelledby="uT"><div class="sheet"><img id="uP" alt=""><h3 id="uT"></h3><div class="r"><span id="uR"></span><div class="bar"><i id="uB"></i></div><small id="uH"></small></div>
<div id="uPay"><div class="or">or</div><button id="uGo" class="go"></button><p>One payment, no subscription. Jerseys and bats we add later are yours too. Badges are only earned with runs.</p></div><p id="uSay" role="status"></p>
<form id="uIn" hidden><input id="uC" aria-label="Your code" placeholder="G261228-ABCDEFGH" autocomplete="off" spellcheck="false" maxlength="20"><button>Open</button></form><button id="uOld" class="txt">${WEB ? 'I have a code' : 'Restore purchase'}</button><button id="uX" class="txt">Close</button></div></div>`);
  $('kX').insertAdjacentHTML('beforebegin', '<div id="uMine"></div>');
  const say = (t, bad) => { $('uSay').textContent = t; $('uSay').className = bad ? 'bad' : ''; };
  const works = (on) => { busy = on; $('uGo').disabled = on; }, close = () => { if (!$('buy').classList.contains('show')) return false; $('buy').classList.remove('show'); return true; };

  // ---------- the website: Ziina. The order number is the code
  const device = () => { let d = store.get('device', ''); if (!/^[a-z0-9]{16,40}$/.test(d)) { d = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join(''); store.set('device', d); } return d; };
  const ask = async (path, body) => { const r = await fetch(PAY + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), j = await r.json(); if (!r.ok) throw new Error(j.error); return j; };
  const NO = { none: 'We don’t know this code. Please check it again.', full: 'This code is already used on 10 devices. Write to hello@grittech.io and we will help.', refunded: 'This payment was given back, so the code is closed.', pending: 'Your bank is still confirming the payment. Please look again in a minute.', canceled: 'The payment was not finished. Nothing was charged.', failed: 'The payment did not go through. Nothing was charged.' };
  async function code(order) { const { status } = await ask('check', { order, device: device() }); if (status === 'paid') { item ??= store.get('paying', null)?.item; store.set('paying', null); open({ code: order.trim().toUpperCase() }); return ''; } if (['canceled', 'failed', 'none'].includes(status)) store.set('paying', null); return NO[status] ?? NO.none; }

  // ---------- the phones' stores
  const has = async () => { const { purchases } = await Shop.getPurchases({ productType: 'inapp' }); return purchases.some((t) => t.productIdentifier === ID && !t.revocationDate && (WHERE !== 'android' || t.purchaseState === '1')); };
  async function shop() {
    if (Win) { const s = await Win('look', ID); price = s.price; if (s.owned && !mine()) open({ shop: WHERE }); else if (!s.owned && s.price && mine()?.shop) { store.set('all', null); bought(null); } return; }
    try { const { products } = await Shop.getProducts({ productIdentifiers: [ID], productType: 'inapp' }); price = products.find((p) => p.identifier === ID)?.priceString ?? price; } catch { /* asked again when the window opens */ }
    try { const got = await has(); if (got && !mine()) open({ shop: WHERE }); else if (!got && mine()?.shop && price) { store.set('all', null); bought(null); } } catch { /* no store just now: keep what it was */ }
  }

  async function pay() {
    if (busy) return; works(true); say(WEB ? 'Opening the payment page...' : 'Opening the store...');
    if (WEB) { try { const { order, url } = await ask('checkout', {}); store.set('paying', { order, at: Date.now(), item: item && { k: { id: item.k.id }, what: item.what } }); location.href = url; } catch (e) { say(e instanceof TypeError || !e.message ? 'No connection. Please try again.' : e.message, true); works(false); } return; }
    if (Win) { const s = await Win('buy', ID); if (s.owned) { open({ shop: WHERE }); close(); } else say(/^(NotPurchased|)$/.test(s.status) ? 'Nothing was paid.' : 'The store did not answer. Please try again.', s.status !== 'NotPurchased'); works(false); return; }
    if (!price) { await shop(); if (!price) { say('The store is not answering. Please check your internet and try again.', true); works(false); return; } $('uGo').textContent = `Pay ${price} to unlock all jerseys and bats`; if (mine()) { works(false); close(); return; } }
    try {
      const t = await Shop.purchaseProduct({ productIdentifier: ID, productType: 'inapp', isConsumable: false });
      if (WHERE === 'android' && t?.purchaseState && t.purchaseState !== '1') say('The store is still confirming it. Everything opens as soon as it is done.'); else { open({ shop: WHERE }); close(); }
    } catch { if (await has().catch(() => false)) { open({ shop: WHERE }); close(); } else say('Nothing was paid.'); } works(false);
  }
  $('uGo').onclick = () => { tap(); pay(); }; $('uX').onclick = () => { tap(); close(); };
  $('uOld').onclick = async () => {
    tap(); if (WEB) { $('uIn').hidden = false; $('uOld').hidden = true; $('uC').focus(); return; } if (busy) return; works(true); say('Looking in the store...');
    try { if (Win ? (await Win('look', ID)).owned : (await Shop.restorePurchases(), await has())) { open({ shop: WHERE }); close(); } else say('There is no purchase on this store account.'); } catch { say('The store did not answer. Please try again.', true); } works(false);
  };
  $('uIn').onsubmit = async (e) => { e.preventDefault(); tap(); if (busy || !$('uC').value.trim()) return; works(true); say('Checking...'); try { const no = await code($('uC').value); if (no) say(no, true); else close(); } catch { say('No connection. Please try again.', true); } works(false); };
  $('buy').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });

  // back from the payment page (?kit=order), or the page was closed before it came back
  async function back() {
    const q = new URLSearchParams(location.search), at = q.get('kit'), p = store.get('paying', null), order = at || (Date.now() - p?.at < 2 * 864e5 ? p.order : null); if (at) { q.delete('kit'); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '')); }
    if (order) for (let i = 0; i < (at ? 4 : 1); i++) { if (i) await new Promise((ok) => setTimeout(ok, 2500)); try { const no = await code(order); if (!no) return; if (at && no !== NO.pending) return api.note(no); } catch { /* next time */ } }
    if (at) return api.note(NO.pending); const m = mine(); if (m?.code && Date.now() - m.at > 7 * 864e5) try { const { status } = await ask('check', { order: m.code, device: device() }); if (status === 'refunded') { store.set('all', null); bought(null); } else store.set('all', { ...m, at: Date.now() }); } catch { /* offline: keep it */ }
  }
  const api = {
    get on() { return !!mine(); }, close, note() { },
    // k: the locked shirt or bat, what: 'jersey' or 'bat'
    show(k, what, picture, runs) {
      item = { k, what }; $('uP').src = picture; $('uT').textContent = k.name; $('uR').textContent = `Score ${num(k.runs)} runs to unlock this ${what}`; $('uB').style.width = `${Math.min(100, 100 * runs / k.runs)}%`; $('uH').textContent = `You have ${num(runs)}. ${num(k.runs - runs)} to go.`;
      // the store may not have answered yet: the way to buy is there anyway, and the price comes in when it does
      const label = () => { $('uPay').hidden = $('uOld').hidden = !price && !Shop; $('uGo').textContent = price ? `Pay ${price} to unlock all jerseys and bats` : 'Unlock all jerseys and bats'; }; label(); if (!price && Shop) shop().then(label); $('uIn').hidden = true; say(''); $('buy').classList.add('show'); $('buy').querySelector('.sheet').scrollTop = 0;
    },
    // under the bag: the code to keep
    mine() { const m = mine(); $('uMine').innerHTML = m ? `All jerseys and bats are yours.${m.code ? ' Your code for other devices: <b></b>' : ''}` : ''; if (m?.code) $('uMine').querySelector('b').textContent = m.code; },
    begin() { if (WEB) back(); else if (Shop || Win) shop().catch(() => { }); },
  };
  return api;
}
