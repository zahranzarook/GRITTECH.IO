// The real wind at the stadiums, for GET /wind?ground=. Forecasts come from MET Norway (CC BY 4.0, credited in the game).
// Their rules: say who asks, keep the answer until it expires, ask again only for something newer, at most 4 decimals.
// One copy for everybody is kept in the Counter object, so players never reach the weather service themselves.
const PLACES = {
  london: [51.5294, -0.1727], melbourne: [-37.8200, 144.9834], capetown: [-33.9733, 18.4686], dharamshala: [32.1976, 76.3259],
  galle: [6.0315, 80.2158], khettarama: [6.9397, 79.8721], pallekele: [7.2803, 80.7222], dambulla: [7.8592, 80.6339],
};
const WHO = 'VillageCricket/1.1 (https://grittech.io)', HOURS = 30, MIN = 6e4, busy = new Map();
export const windPlace = (g) => Object.hasOwn(PLACES, g);

// kv: where the copy is kept. Gives { hours: [[time, km/h, degrees it comes from], ...] }, or null when there is nothing to give
export async function wind(kv, g, now = Date.now(), ask = fetch) {
  const old = kv.get('wind:' + g); if (old && now < old.until) return out(old, now);
  if (!busy.has(g)) busy.set(g, renew(kv, g, old, now, ask).finally(() => busy.delete(g)));
  return out(await busy.get(g), now);
}
const out = (c, now) => { const hours = (c?.hours ?? []).filter(([t]) => t > now - 60 * MIN); return hours.length ? { hours } : null; };
async function renew(kv, g, old, now, ask) {
  let c = { ...old, until: now + 15 * MIN };              // after an error: not again for a quarter of an hour
  try {
    const [lat, lon] = PLACES[g], r = await ask(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`, { headers: { 'User-Agent': WHO, ...(old?.seen && { 'If-Modified-Since': old.seen }) }, signal: AbortSignal.timeout(6000) });
    const until = Math.max(now + 30 * MIN, Date.parse(r.headers.get('Expires')) || 0) + Math.random() * 5 * MIN;
    if (r.status === 304) c = { ...old, until };
    else if (r.ok) {
      const hours = (await r.json()).properties.timeseries.slice(0, HOURS).map(({ time, data }) => { const d = data.instant.details; return [Date.parse(time), Math.round(d.wind_speed * 36) / 10, Math.round(d.wind_from_direction)]; }).filter((h) => h.every(Number.isFinite));
      if (hours.length) c = { hours, until, seen: r.headers.get('Last-Modified') };
    }
  } catch { /* no answer: the old forecast still knows the next hours */ }
  kv.put('wind:' + g, c); return c;
}
