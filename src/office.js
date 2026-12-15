// GRIT AI Office launch page: scroll reveals, the hero window that settles as you scroll,
// the sticky "tour" screen that follows the chapter you're reading, and the launch sign-up.
// Sign-ups are tagged "GRIT Office": saved to leads/ (Admin → Enquiries, email to hello@) and
// added to the Brevo list "GRIT Office" by the payments server (workers/pay → POST /waitlist).
import { saveLead } from './track.js';
import { PAY_API, startCheckout, payApi, currentUser } from './pay.js';
import { officePlatform, startOfficeDownload } from './office-dl.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NOTE = "Hi GRIT! Please let me know the moment GRIT AI Office launches. I'd love a desk in my own AI office.";
// Each launch page sets its own default message and button label on its form (data-note, data-label).
const noteOf = f => f.dataset.note || NOTE;

// Reveal on scroll
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
}), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
document.querySelectorAll('.ofc-in').forEach(el => (reduce ? el.classList.add('is-in') : io.observe(el)));

// Hero window: tilted back at first, flattens and grows as it scrolls into the middle of the screen.
const stage = document.querySelector('[data-hero-stage]');
if (stage && !reduce) {
  let ticking = false;
  const update = () => {
    ticking = false;
    const r = stage.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, 1 - (r.top - innerHeight * 0.15) / (innerHeight * 0.65)));
    stage.style.setProperty('--p', p.toFixed(3));
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  update();
}

// Tour: the sticky screen shows the chapter nearest the middle of the screen.
const chapters = [...document.querySelectorAll('[data-chapter]')];
const shots = [...document.querySelectorAll('[data-shot]')];
const dots = [...document.querySelectorAll('.ofc-stage__dots [data-dot]')];
let current = 0;
const show = i => {
  if (i === current) return;
  current = i;
  shots.forEach(s => s.classList.toggle('is-on', +s.dataset.shot === i));
  dots.forEach(d => d.classList.toggle('is-on', +d.dataset.dot === i));
  chapters.forEach(c => c.classList.toggle('is-current', +c.dataset.chapter === i));
};
if (chapters.length) {
  chapters[0].classList.add('is-current');
  const tio = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) show(+e.target.dataset.chapter); }),
    { rootMargin: '-45% 0px -45% 0px' });
  chapters.forEach(c => tio.observe(c));
}

// "Notify me" buttons: jump to the form and write the message for them.
const form = document.querySelector('[data-office-form]');
const fill = () => {
  if (!form) return;
  const msg = form.querySelector('[name=message]');
  if (msg && !msg.value.trim()) msg.value = noteOf(form);
  setTimeout(() => form.querySelector('[name=email]')?.focus({ preventScroll: true }), reduce ? 0 : 900);
};
document.querySelectorAll('[data-office-notify]').forEach(a => a.addEventListener('click', fill));
if (location.hash === '#notify') fill();
form?.addEventListener('focusin', () => { const m = form.querySelector('[name=message]'); if (m && !m.value.trim()) m.value = noteOf(form); }, { once: true });

// Sign-up. Handled here (not by the generic [data-waitlist] handler) so it carries the tag, name and message.
form?.addEventListener('submit', async e => {
  e.preventDefault();
  const v = n => (form.querySelector(`[name=${n}]`)?.value || '').trim();
  const email = v('email');
  const toast = msg => { const box = document.getElementById('toast-box'); const t = document.getElementById('toast-message'); if (box && t) { t.textContent = msg; box.classList.remove('hidden'); setTimeout(() => box.classList.add('hidden'), 3800); } };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { toast('Please enter a valid email.'); form.querySelector('[name=email]').focus(); return; }
  const tag = form.dataset.tag;
  const way = form.querySelector('[data-way-pick][aria-selected="true"]')?.dataset.wayPick || '';
  const btn = form.querySelector('[type=submit]');
  const label = btn.textContent;
  btn.disabled = true; btn.textContent = 'Saving…';
  const data = { name: v('name'), email, message: v('message') || noteOf(form), website: v('website') };
  const lead = data.website ? Promise.resolve() : saveLead({ kind: 'waitlist', topic: `${tag}${way ? ` (${way})` : ''}`, name: data.name, email, message: data.message });
  const brevo = fetch(`${PAY_API}/waitlist`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, tag, way }) })
    .then(r => (r.ok ? r : Promise.reject(new Error('waitlist ' + r.status))));
  const [a, b] = await Promise.allSettled([lead, brevo]);
  if (a.status === 'rejected' && b.status === 'rejected') {
    btn.disabled = false; btn.textContent = label;
    toast('Could not sign you up. Please try again.');
    return;
  }
  form.classList.add('is-done');
  form.querySelector('[data-done-email]').textContent = email;
  form.querySelector('.ofc-form__done').hidden = false;
});

// Product keys: Standard and Developer. Each shows only while it's on sale (switched on in Admin → Products),
// and the buy section shows when at least one is.
const buy = document.querySelector('[data-office-buy]');
if (buy) {
  // The price set in Admin replaces the built-in one, so the number stays hidden until it arrives (no flash of the old
  // price). If the payments server doesn't answer within 3 seconds, the built-in price shows instead.
  const showPrices = () => buy.querySelectorAll('[data-buy-price]').forEach(e => { e.style.visibility = ''; });
  setTimeout(showPrices, 3000);
  fetch(`${PAY_API}/licence/offer`).then(r => r.json()).then(o => {
    const all = o?.options || [{ ...o, id: 'grit-ai-office', edition: 'Standard' }];
    for (const x of all) if (x.price > 0) buy.querySelectorAll(`[data-office-opt="${x.id}"] [data-buy-price]`).forEach(e => { e.textContent = '$' + (Math.round(x.price * 100) / 100); });
    showPrices();
    const opts = all.filter(x => x.selling && x.price > 0);
    if (!opts.length) return;
    const toast = msg => { const box = document.getElementById('toast-box'); const t = document.getElementById('toast-message'); if (box && t) { t.textContent = msg; box.classList.remove('hidden'); setTimeout(() => box.classList.add('hidden'), 3800); } else alert(msg); };
    for (const x of opts) {
      const box = buy.querySelector(`[data-office-opt="${x.id}"]`);
      if (!box) continue;
      box.querySelectorAll('[data-buy-price]').forEach(e => { e.textContent = '$' + (Math.round(x.price * 100) / 100); });
      const btn = box.querySelector('[data-buy-office]');
      btn.classList.remove('hidden'); btn.textContent = `${btn.textContent.replace(' →', '')} · $${Math.round(x.price * 100) / 100} →`;
      box.querySelector('[data-office-soon]')?.classList.add('hidden');
      btn.addEventListener('click', e => {
        try { localStorage.setItem('grit-cart', JSON.stringify([{ id: x.id, title: x.title, price: x.price, categoryLabel: `Desktop licence · ${x.edition} product key` }])); } catch { /* */ }
        startCheckout(toast, e.currentTarget);
      });
    }
    const to = { '#buy': buy, '#office': buy, '#office-standard': null, '#office-developer': null }[location.hash];
    if (to !== undefined) (to || document.querySelector(location.hash) || buy).closest('[id]')?.scrollIntoView();
  }).catch(() => {}).finally(showPrices);
}

// Free trial: sign in, then the account's trial key shows here (made and emailed the first time) and the downloads open.
const trial = document.querySelector('[data-office-trial]');
if (trial) {
  const q = s => trial.querySelector(s);
  const toast = msg => { const box = document.getElementById('toast-box'); const t = document.getElementById('toast-message'); if (box && t) { t.textContent = msg; box.classList.remove('hidden'); setTimeout(() => box.classList.add('hidden'), 3800); } else alert(msg); };
  const go = async () => {
    const btn = q('[data-trial-go]'); const label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Getting your trial key…';
    try {
      const user = await currentUser();
      if (!user || !user.emailVerified) {
        try { sessionStorage.setItem('grit-trial-pending', '1'); } catch { /* */ }
        location.href = `/account/?${user ? '' : 'mode=signup&'}next=${encodeURIComponent('/products/grit-ai-office/#trial')}`;
        return;
      }
      const r = await payApi('/licence/trial-key', { method: 'POST', body: {} });
      const pf = officePlatform();
      if (pf) startOfficeDownload(pf);
      q('[data-trial-dlnote]').textContent = pf ? 'Your download has started. Wrong computer? Pick yours below.' : 'Pick your computer below to download.';
      trial.querySelectorAll('[data-office-dl]').forEach(a => a.classList.toggle('mt-btn--primary', a.dataset.officeDl === pf));
      q('[data-trial-text]').textContent = r.key;
      if (r.over) q('[data-trial-note]').textContent = 'Your free week with this key has ended. Get a product key below to keep your office working.';
      q('[data-trial-start]').hidden = true; q('[data-trial-key]').hidden = false;
      q('[data-trial-copy]').onclick = async () => { try { await navigator.clipboard.writeText(r.key); toast('Trial key copied.'); } catch { toast(r.key); } };
      try { sessionStorage.removeItem('grit-trial-pending'); } catch { /* */ }
    } catch (e) {
      toast(e.message || 'Something went wrong. Please try again.');
      btn.disabled = false; btn.textContent = label;
    }
  };
  q('[data-trial-go]').addEventListener('click', () => go());
  let pending = false;
  try { pending = sessionStorage.getItem('grit-trial-pending') === '1'; } catch { /* */ }
  if (pending && location.hash === '#trial') { trial.scrollIntoView(); go(); }  // back from signing in: show the key and start the download
}
