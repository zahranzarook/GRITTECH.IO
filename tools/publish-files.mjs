// Uploads the built downloads (downloads/packages/*.zip) to the private R2 bucket and records them on each
// product (Firestore catalog/{id}.files), so buyers can download them from My Purchases straight away.
// Runs in .github/workflows/product-files.yml. Needs CLOUDFLARE_API_TOKEN and FIREBASE_SERVICE_ACCOUNT.
import { readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { getDoc, setDoc } from '../workers/pay/src/google.js';
import { PRODUCTS } from '../src/data.js';

const env = { FIREBASE_SERVICE_ACCOUNT: process.env.FIREBASE_SERVICE_ACCOUNT, FIREBASE_PROJECT_ID: 'grittech-io' };
const DIR = 'downloads/packages';
const size = b => b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;

for (const file of readdirSync(DIR).filter(f => f.endsWith('.zip'))) {
  const id = file.replace(/-v[\d.]+\.zip$/, '');
  const p = PRODUCTS.find(x => x.id === id);
  if (!p) { console.warn('skip (not in the catalogue):', file); continue; }
  const key = `products/${id}/${file}`;
  execFileSync('npx', ['wrangler', 'r2', 'object', 'put', `grittech-downloads/${key}`, '--file', `../../${DIR}/${file}`, '--content-type', 'application/zip', '--remote'], { cwd: 'workers/pay', stdio: 'inherit' });
  const cur = (await getDoc(env, `catalog/${id}`)) || {};
  // Replace earlier builds of this package (other files uploaded in the admin stay).
  const files = [...(cur.files || []).filter(f => !f.key.startsWith(`products/${id}/${id}-v`)), { key, name: file, size: size(statSync(`${DIR}/${file}`).size), uploadedAt: new Date().toISOString() }];
  await setDoc(env, `catalog/${id}`, { files, version: p.version || '1.0', updatedAt: new Date(), updatedBy: 'GitHub Actions' }, { merge: true });
  console.log('published', key);
}
