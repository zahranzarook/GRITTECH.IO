// Tells Bing (and the other IndexNow search engines) which pages exist, right after a live deploy,
// so new and changed pages are crawled within hours instead of weeks. Bing's index also feeds ChatGPT search and Copilot.
// Reads the sitemap the build wrote (dist/sitemap.xml) and sends every URL in one request.
// The key file public/<KEY>.txt proves the request comes from grittech.io; the key is public by design.
// Run by the "Deploy live on merge" workflow after the deploy. Never fails the deploy: it only logs.
import { readFileSync } from 'node:fs';

const KEY = '7c73ac2225e595d3030485944eb82d64';
const HOST = 'grittech.io';

const urls = [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
if (!urls.length) { console.log('indexnow: no URLs in dist/sitemap.xml, nothing sent.'); process.exit(0); }

try {
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls }),
  });
  // 200 = received, 202 = received and key check pending. Anything else is logged for a look, not fatal.
  console.log(`indexnow: sent ${urls.length} URLs, response ${res.status} ${res.statusText}`);
} catch (err) {
  console.log(`indexnow: request failed (${err.message}); the deploy itself is unaffected.`);
}
