// In-memory stand-in for ./google.js (Firestore REST + Firebase auth), used only by the tests.
export const db = new Map(); // path -> { data, updateTime }
let clock = 0;
const stamp = () => `t${++clock}`;
const clone = v => structuredClone(v);
const PREFIX = /^projects\/[^/]+\/databases\/\(default\)\/documents\//;
export const reset = () => { db.clear(); };
export const put = (path, data) => db.set(path, { data: clone(data), updateTime: stamp() });

export async function getDoc(env, path) { const d = db.get(path); return d ? { id: path.split('/').pop(), updateTime: d.updateTime, ...clone(d.data) } : null; }
export async function listDocs(env, path) {
  const depth = path.split('/').length + 1;
  return [...db.entries()].filter(([k]) => k.startsWith(path + '/') && k.split('/').length === depth)
    .map(([k, d]) => ({ id: k.split('/').pop(), updateTime: d.updateTime, ...clone(d.data) }));
}
const ops = { EQUAL: (a, b) => a === b, GREATER_THAN_OR_EQUAL: (a, b) => a >= b, LESS_THAN: (a, b) => a < b };
export async function query(env, collectionId, where = [], { limit } = {}) {
  let out = [...db.entries()].filter(([k]) => { const s = k.split('/'); return s.length === 2 && s[0] === collectionId; })
    .map(([k, d]) => ({ id: k.split('/').pop(), path: k, updateTime: d.updateTime, ...clone(d.data) }))
    .filter(d => where.every(([f, op, v]) => ops[op](d[f], v)));
  return limit ? out.slice(0, limit) : out;
}
export const docName = (env, path) => path;
export const setW = (env, path, data, { merge = false, precondition } = {}) => ({ set: path, data, merge, precondition });
export const incW = (env, path, incs) => ({ inc: path, incs });
export async function commit(env, writes) {
  for (const w of writes) {
    const path = w.set || w.inc || (w.delete || '').replace(PREFIX, '');
    const pre = w.precondition, cur = db.get(path);
    if (pre && (('exists' in pre && !!cur !== pre.exists) || (pre.updateTime && cur?.updateTime !== pre.updateTime)))
      throw Object.assign(new Error('precondition'), { code: 'FAILED_PRECONDITION' });
  }
  for (const w of writes) {
    if (w.set) { const cur = db.get(w.set); db.set(w.set, { data: clone(w.merge && cur ? { ...cur.data, ...w.data } : w.data), updateTime: stamp() }); }
    else if (w.inc) { const cur = db.get(w.inc)?.data || {}; db.set(w.inc, { data: cur, updateTime: stamp() }); }
    else if (w.delete) db.delete(w.delete.replace(PREFIX, ''));
  }
  return {};
}
export const setDoc = (env, path, data, opts) => commit(env, [setW(env, path, data, opts)]);
export async function userFromToken(env, req) {
  const m = (req.headers.get('authorization') || '').match(/^Bearer (.+)$/); if (!m) return null;
  const [uid, email] = m[1].split('|'); return { uid, email, emailVerified: !uid.endsWith('-unverified'), name: uid };
}
export async function verifyEmailLink(env, email) { return `https://verify.test/?email=${email}`; }
export async function staffRole(env, user) { return /@grittech\.io$/.test(user?.email || '') ? 'owner' : ''; }
export const toFields = o => o; export const fieldPath = (...p) => p.join('.');
