// "Your house is waiting": a message from the phone itself, once a day at most, only after the player asked for it. The phone keeps the time; nothing is sent to us.
// Only the store apps can do this (LocalNotifications). In a browser there is nothing to switch on, so the panel points to the app instead.
const plug = () => window.Capacitor?.isNativePlatform?.() && window.Capacitor.Plugins?.LocalNotifications, KEY = 'gamelife.houseBell', IDS = [7101, 7102, 7103];
const get = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }, set = v => { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* private mode */ } };
export const can = () => !!plug(), on = () => can() && get();
export const app = () => window.Capacitor || /Electron/i.test(navigator.userAgent) ? '' : /Android/i.test(navigator.userAgent) ? 'https://play.google.com/store/apps/details?id=io.grittech.villagelife&referrer=' + encodeURIComponent('utm_source=website&utm_medium=house') : '';
export const clear = async () => { try { await plug()?.cancel({ notifications: IDS.map(id => ({ id })) }); } catch { /* none waiting */ } };
// six in the evening, so many days from now
const at = d => { const t = new Date(); t.setDate(t.getDate() + d); t.setHours(18, 0, 0, 0); return t; };
export async function plan(h, DAYS) {
  if (!on()) return; await clear(); const fin = h.n >= DAYS.length, next = fin ? null : DAYS[h.n], say = (i, d, title, body) => ({ id: IDS[i], title, body, isExactNotification: false, schedule: { at: at(d), allowWhileIdle: true } });
  const list = fin ? [say(0, 3, 'Your garden is thirsty', 'Water the plants and sweep the veranda of your village house.'), say(1, 8, 'Weeds at your gate', 'Nobody has looked after your village house for a week.')]
    : [say(0, 1, 'Your house is waiting', `Next: ${next.n}. The Baas is ready when you are.`), say(1, 3, 'Trouble at your house', 'Nobody has worked on it for days. Come before it gets worse.'), say(2, 8, 'Your house misses you', 'Weeds and cracks, but nothing that you cannot repair.')];
  try { await plug().schedule({ notifications: list }); } catch { /* the phone said no */ }
}
// on or off. The phone asks for permission only now, when the player wants it
export async function flip(h, DAYS) { if (on()) { set(false); return clear(); } try { const r = await plug().requestPermissions(); if (r.display !== 'granted') return; } catch { return; } set(true); await plan(h, DAYS); }
