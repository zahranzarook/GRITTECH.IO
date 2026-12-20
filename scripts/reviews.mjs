// Approved buyer reviews for the Market product pages, read at build time from Firestore (reviews where status == 'approved').
// Approved reviews are public under firestore.rules, so this uses the site's public web config: no secrets.
// If Firestore can't be reached (offline, or the rules aren't published yet) the build carries on with no reviews.
import { firebaseConfig } from '../src/firebase-config.js';

const val = v => v == null ? undefined : 'stringValue' in v ? v.stringValue : 'integerValue' in v ? Number(v.integerValue)
  : 'doubleValue' in v ? v.doubleValue : 'timestampValue' in v ? v.timestampValue : 'booleanValue' in v ? v.booleanValue : undefined;

export async function loadReviews() {
  if (process.env.REVIEWS_OFFLINE) return {};
  // Preview with sample data: REVIEWS_FILE=path/to/reviews.json ({ productId: [review, …] }).
  if (process.env.REVIEWS_FILE) return JSON.parse((await import('node:fs')).readFileSync(process.env.REVIEWS_FILE, 'utf8'));
  const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents:runQuery?key=${firebaseConfig.apiKey}`;
  const body = { structuredQuery: { from: [{ collectionId: 'reviews' }], where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'approved' } } }, limit: 5000 } };
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const by = {};
    for (const row of await res.json()) {
      const f = row.document?.fields; if (!f) continue;
      const r = Object.fromEntries(['productId', 'rating', 'title', 'text', 'name', 'reply', 'createdAt'].map(k => [k, val(f[k])]));
      if (!r.productId || !(r.rating >= 1 && r.rating <= 5) || !r.title || !r.text || !r.name) continue;
      (by[r.productId] ||= []).push(r);
    }
    for (const list of Object.values(by)) list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    console.log(`reviews: ${Object.values(by).flat().length} approved reviews on ${Object.keys(by).length} products`);
    return by;
  } catch (e) {
    console.warn(`reviews: could not read approved reviews (${e.message}); building without them`);
    return {};
  }
}
