// Voice chat goes from phone to phone. Some mobile networks do not allow that; then Cloudflare's relay (TURN) carries the sound.
// The relay needs a key: two secrets of this worker, TURN_ID and TURN_KEY. Without them phones only try the direct way.
let kept = null, until = 0;
export async function ice(env) {
  if (!env.TURN_ID || !env.TURN_KEY) return null; if (kept && Date.now() < until) return kept;
  try {
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_ID}/credentials/generate-ice-servers`, { method: 'POST', headers: { Authorization: `Bearer ${env.TURN_KEY}`, 'Content-Type': 'application/json' }, body: '{"ttl":28800}', signal: AbortSignal.timeout(2000) });
    if (!r.ok) return null; kept = (await r.json()).iceServers; until = Date.now() + 36e5; return kept;
  } catch { return null; }
}
