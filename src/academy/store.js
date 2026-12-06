// Progress storage behind one interface: load(), save(progress), reset().
// Signed-in learners: Firestore users/{uid}/learning/progress (works across devices).
// Signed-out learners: this browser only (localStorage). On sign-in, local progress is merged into the account.
import { doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore/lite';
import { db } from '../firebase.js';
import { emptyProgress, merge } from './progress.js';

const KEY = 'grit-academy-v1';

export class LocalStore {
  constructor() { this.ok = true; }
  async load() {
    try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : emptyProgress(); }
    catch { this.ok = false; return emptyProgress(); }
  }
  async save(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { this.ok = false; throw new Error('local storage unavailable'); } }
  async reset() { try { localStorage.removeItem(KEY); } catch { /* */ } }
}

export class AccountStore {
  constructor(uid) { this.ref = doc(db, 'users', uid, 'learning', 'progress'); this.ok = true; }
  async load() {
    const snap = await getDoc(this.ref);
    const remote = snap.exists() ? JSON.parse(snap.data().json || 'null') : null;
    // Bring over anything done while signed out on this device, then clear the local copy.
    const local = await new LocalStore().load();
    const hasLocal = Object.keys(local.courses).length > 0;
    const p = merge(remote || emptyProgress(), hasLocal ? local : null) || emptyProgress();
    if (hasLocal) { await this.save(p); await new LocalStore().reset(); }
    return p;
  }
  // Stored as one JSON string so the document shape never fights the rules, and kept under Firestore's size limit.
  async save(p) { await setDoc(this.ref, { json: JSON.stringify(p), updatedAt: new Date() }); }
  async reset() { await deleteDoc(this.ref); }
}
