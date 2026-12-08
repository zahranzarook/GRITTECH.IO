// Google access from the Worker: service-account token, Firestore REST, Firebase ID-token check.
// The service account JSON lives only in the Worker secret FIREBASE_SERVICE_ACCOUNT (never in the site).

let cached = { token: '', exp: 0 };

const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlStr = s => b64url(new TextEncoder().encode(s));

async function accessToken(env) {
  if (cached.token && Date.now() < cached.exp - 60e3) return cached.token;
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  const now = Math.floor(Date.now() / 1000);
  const head = b64urlStr(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64urlStr(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/identitytoolkit', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${head}.${body}`));
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${head}.${body}.${b64url(sig)}`,
  });
  const j = await res.json();
  if (!j.access_token) throw new Error('Service account sign-in failed: ' + (j.error_description || j.error || res.status));
  cached = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return cached.token;
}

// ---- Firestore values <-> plain JS -------------------------------------------
export function toValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toValue) } };
  return { mapValue: { fields: toFields(v) } };
}
export const toFields = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, toValue(v)]));
export function fromValue(v) {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return new Date(v.timestampValue);
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromValue);
  if ('mapValue' in v) return fromFields(v.mapValue.fields || {});
  return null;
}
export const fromFields = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, fromValue(v)]));
// Map keys with dots, dashes etc. must be back-quoted in field paths.
export const fieldPath = (...parts) => parts.map(p => /^[A-Za-z_][A-Za-z0-9_]*$/.test(p) ? p : '`' + String(p).replace(/[`\\]/g, '\\$&') + '`').join('.');

// ---- Firestore REST ----------------------------------------------------------
const base = env => `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
const api = env => `https://firestore.googleapis.com/v1/${base(env)}`;

async function call(env, url, init = {}) {
  const res = await fetch(url, { ...init, headers: { authorization: `Bearer ${await accessToken(env)}`, 'content-type': 'application/json', ...(init.headers || {}) } });
  if (res.status === 404) return null;
  const j = await res.json();
  if (!res.ok) { const e = new Error(j.error?.message || j[0]?.error?.message || 'Firestore ' + res.status); e.status = res.status; e.code = j.error?.status || j[0]?.error?.status || ''; throw e; }
  return j;
}

export const docName = (env, path) => `${base(env)}/${path}`;

export async function getDoc(env, path) {
  const j = await call(env, `${api(env)}/${path}`);
  return j ? { id: path.split('/').pop(), updateTime: j.updateTime, ...fromFields(j.fields) } : null;
}

export async function listDocs(env, path, pageSize = 300) {
  const j = await call(env, `${api(env)}/${path}?pageSize=${pageSize}`);
  return (j?.documents || []).map(d => ({ id: d.name.split('/').pop(), ...fromFields(d.fields) }));
}

// where = [[field, op, value]] (op: EQUAL, GREATER_THAN_OR_EQUAL, ...)
export async function query(env, collectionId, where = [], { limit, orderBy, allDescendants = false } = {}) {
  const filters = where.map(([field, op, value]) => ({ fieldFilter: { field: { fieldPath: field }, op, value: toValue(value) } }));
  const structuredQuery = {
    from: [{ collectionId, allDescendants }],
    ...(filters.length ? { where: filters.length === 1 ? filters[0] : { compositeFilter: { op: 'AND', filters } } } : {}),
    ...(orderBy ? { orderBy: [{ field: { fieldPath: orderBy[0] }, direction: orderBy[1] || 'ASCENDING' }] } : {}),
    ...(limit ? { limit } : {}),
  };
  const j = await call(env, `${api(env)}:runQuery`, { method: 'POST', body: JSON.stringify({ structuredQuery }) });
  return (j || []).filter(r => r.document).map(r => ({ id: r.document.name.split('/').pop(), path: r.document.name.split('/documents/')[1], updateTime: r.document.updateTime, ...fromFields(r.document.fields) }));
}

// writes: Firestore REST "Write" objects. Atomic: all or nothing.
export const commit = (env, writes) => call(env, `${api(env)}:commit`, { method: 'POST', body: JSON.stringify({ writes }) });

// Helpers that build Write objects.
export const setW = (env, path, data, { merge = false, precondition } = {}) => ({
  update: { name: docName(env, path), fields: toFields(data) },
  ...(merge ? { updateMask: { fieldPaths: Object.keys(data).map(k => fieldPath(k)) } } : {}),
  ...(precondition ? { currentDocument: precondition } : {}),
});
export const incW = (env, path, incs) => ({
  transform: { document: docName(env, path), fieldTransforms: incs.map(([parts, n]) => ({ fieldPath: fieldPath(...parts), increment: toValue(n) })) },
});

export const setDoc = (env, path, data, opts) => commit(env, [setW(env, path, data, opts)]);

// ---- Firebase ID token -> user (also checks it is valid and not expired) ------
export async function userFromToken(env, req) {
  const m = (req.headers.get('authorization') || '').match(/^Bearer (.+)$/);
  if (!m) return null;
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${env.FIREBASE_API_KEY}`, {
    method: 'POST', headers: { 'content-type': 'application/json', referer: env.SITE + '/' }, body: JSON.stringify({ idToken: m[1] }),
  });
  if (!res.ok) return null;
  const u = (await res.json()).users?.[0];
  return u ? { uid: u.localId, email: (u.email || '').toLowerCase(), emailVerified: !!u.emailVerified, name: u.displayName || '' } : null;
}

// Email verification link for a member, created by Firebase but sent by us (branded, from hello@grittech.io).
export async function verifyEmailLink(env, email, continueUrl) {
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/accounts:sendOobCode`, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${await accessToken(env)}` },
    body: JSON.stringify({ requestType: 'VERIFY_EMAIL', email, returnOobLink: true, continueUrl }),
  });
  const j = await res.json().catch(() => ({}));
  if (!j.oobLink) throw new Error('verify link failed: ' + (j.error?.message || res.status));
  return j.oobLink;
}

// Staff role: any verified @grittech.io account is the owner; others come from team/{email}.
export async function staffRole(env, user) {
  if (!user?.emailVerified) return '';
  if (/@grittech\.io$/.test(user.email)) return 'owner';
  const t = await getDoc(env, `team/${user.email}`);
  return t?.role || '';
}
