// The phones' stores (apps only). Every question to the store waits for the one before it: on Android each new question hangs up the connection of the
// last one, so two at the same moment, the coffee and the shirts, left one of them without an answer.
const PHONE = ['ios', 'android'].includes(window.Capacitor?.getPlatform?.());
let last = Promise.resolve();
const cut = (p, s) => new Promise((ok, no) => { setTimeout(() => no(new Error('no answer')), s * 1000); p.then(ok, no); });
// a question is given up after a while, so a lost one never blocks the next; a purchase takes as long as the player needs
const line = (name, s) => (args) => { const Shop = window.Capacitor.Plugins.NativePurchases, go = last.then(() => s ? cut(Shop[name](args), s) : Shop[name](args)); last = go.catch(() => { }); return go; };
export const till = () => PHONE && window.Capacitor.Plugins?.NativePurchases ? { getProducts: line('getProducts', 25), getPurchases: line('getPurchases', 25), restorePurchases: line('restorePurchases', 60), purchaseProduct: line('purchaseProduct') } : null;
