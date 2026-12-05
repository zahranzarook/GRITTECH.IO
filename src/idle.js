// Signs members (and GRIT staff) out after 15 minutes without any activity, on every page and across tabs.
// Activity = mouse, keys, touch or scroll in any GRIT tab. A warning shows for the last minute.
// Also signs out on return if the device sat idle past the limit (closed laptop, old tab).
// Loaded through src/pay.js, which every page with a cart or account uses.
const IDLE_MS = 15 * 60e3, WARN_MS = 60e3;
const LAST = 'grit-last-active', MEMBER = 'grit-member';
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* */ } };
const signedIn = () => get(MEMBER) === '1';

// Call right after a successful sign-in, so an old timestamp can't sign the new session out.
export const markActive = () => set(LAST, String(Date.now()));

let lastWrite = 0, banner = null, busy = false;
function activity() {
  if (!signedIn()) return;
  const now = Date.now();
  if (now - lastWrite > 15e3) { lastWrite = now; markActive(); }
  if (banner) hideBanner();
}

async function signOutNow() {
  if (busy) return; busy = true;
  set(MEMBER, null); set(LAST, null);
  try {
    const [{ auth }, { signOut }] = await Promise.all([import('./firebase.js'), import('firebase/auth')]);
    if (auth) await signOut(auth);
  } catch { /* already signed out */ }
  hideBanner();
  if (/^\/(account|admin)\//.test(location.pathname)) location.replace(`${location.pathname}?timeout=1`);
  else showBanner('You were signed out after 15 minutes without activity, to keep your account safe.', 'Sign in again', '/account/');
  busy = false;
}

function showBanner(text, label, href) {
  hideBanner();
  banner = document.createElement('div');
  banner.setAttribute('role', 'status');
  banner.className = 'grit-idle mt-plate';
  banner.innerHTML = `<span>${text}</span>${href ? `<a class="mt-btn mt-btn--sm mt-btn--primary" href="${href}">${label}</a>` : `<button type="button" class="mt-btn mt-btn--sm mt-btn--primary">${label}</button>`}`;
  banner.querySelector('button')?.addEventListener('click', () => { markActive(); hideBanner(); });
  document.body.appendChild(banner);
}
function hideBanner() { banner?.remove(); banner = null; }

function check() {
  if (!signedIn() || busy) return;
  const last = +get(LAST);
  if (!last) { markActive(); return; } // first visit after this feature went live
  const idle = Date.now() - last;
  if (idle >= IDLE_MS) signOutNow();
  else if (idle >= IDLE_MS - WARN_MS && !banner) showBanner('For your security you\'ll be signed out in a minute.', 'Stay signed in');
}

if (typeof window !== 'undefined' && !window.__gritIdle) {
  window.__gritIdle = true;
  ['pointerdown', 'keydown', 'scroll', 'touchstart', 'mousemove'].forEach(ev => addEventListener(ev, activity, { passive: true }));
  addEventListener('storage', e => { if (e.key === LAST && banner) hideBanner(); if (e.key === MEMBER && !e.newValue) hideBanner(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  check();
  setInterval(check, 10e3);
  // Banner style (matches the site's toast).
  const st = document.createElement('style');
  st.textContent = '.grit-idle{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:200;display:flex;align-items:center;gap:14px;padding:12px 14px 12px 18px;max-width:calc(100% - 24px);font-size:14px;color:rgb(var(--c-soft))}';
  document.head.appendChild(st);
}
