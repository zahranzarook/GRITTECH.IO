// Dead Ceylon beta page (/dead-ceylon/): platform choice, form check and sending.
// The payments server (workers/pay/src/beta.js) saves the tester, writes to the owner and to the tester, and keeps the
// four platforms apart.
const API = 'https://pay.grittech.io';
const NAMES = { android: 'Android', ios: 'iPhone', macos: 'Mac', pc: 'PC' };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const form = $('#beta'), done = $('.done');
let platform = 'android';

function choose(k) {
  if (!NAMES[k]) return;
  platform = k;
  $(`.tabs input[value="${k}"]`).checked = true;
  $$('[data-for]').forEach(e => { e.hidden = e.dataset.for !== k; });
  $$('[data-name]').forEach(e => { e.textContent = NAMES[k]; });
}
$$('.tabs input').forEach(i => i.addEventListener('change', () => { choose(i.value); showForm(); }));
$$('[data-pick]').forEach(a => a.addEventListener('click', () => { choose(a.dataset.pick); showForm(); }));

// Start on the visitor's own platform; a link can also name one: /dead-ceylon/?for=pc
const ua = navigator.userAgent;
choose(new URLSearchParams(location.search).get('for') || (/Android/i.test(ua) ? 'android' : /iPhone|iPad/i.test(ua) ? 'ios' : /Macintosh/i.test(ua) ? (navigator.maxTouchPoints > 1 ? 'ios' : 'macos') : /Windows/i.test(ua) ? 'pc' : 'android'));

function show(panel) {
  [form, done].forEach(p => { p.hidden = p !== panel; });
  if (panel !== form) panel.scrollIntoView({ block: 'center' });
}
const showForm = () => show(form);

const RULES = {
  name: v => v.value.trim().length > 0,
  email: v => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.value.trim()),
  adult: v => v.checked,
};
function check(name) {
  const el = form.elements[name], ok = RULES[name](el);
  el.setAttribute('aria-invalid', String(!ok));
  $(`#e-${name}`).hidden = ok;
  return ok;
}
Object.keys(RULES).forEach(n => form.elements[n].addEventListener('input', () => { if (form.elements[n].getAttribute('aria-invalid') === 'true') check(n); }));

const OFFLINE = 'That didn’t go through. Check your connection and press the button again.';
async function post(path, body) {
  let res;
  try { res = await fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); } catch { throw new Error(OFFLINE); }
  const r = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(res.status < 500 && r.error || OFFLINE);
  return r;
}
const busy = (f, on) => { const b = f.querySelector('.go'); on ? b.setAttribute('aria-busy', 'true') : b.removeAttribute('aria-busy'); };
const isBusy = f => f.querySelector('.go').getAttribute('aria-busy') === 'true';

form.addEventListener('submit', async e => {
  e.preventDefault();
  const bad = Object.keys(RULES).filter(n => !check(n));
  if (bad.length) { form.elements[bad[0]].focus(); return; }
  if (isBusy(form)) return;
  const fail = form.querySelector('.err--form');
  busy(form, true); fail.hidden = true;
  const v = n => form.elements[n].value.trim();
  const entry = { platform, name: v('name'), email: v('email').toLowerCase(), channel: v('channel'), adult: true,
    device: $$(`.specs[data-for="${platform}"] [data-spec]`).filter(i => i.value.trim()).map(i => `${i.dataset.spec}: ${i.value.trim()}`).join(' · ') };
  try {
    await post('/beta/join', entry);
    $('[data-done-name]').textContent = NAMES[platform];
    $('[data-done-email]').textContent = entry.email;
    show(done); done.focus({ preventScroll: true });
  } catch (err) { $('[data-why]').textContent = err.message; fail.hidden = false; }
  busy(form, false);
});

$('[data-again]').addEventListener('click', () => { showForm(); $('.tabs').scrollIntoView({ block: 'center' }); $('.tabs input:checked').focus({ preventScroll: true }); });
$('[data-share]').addEventListener('click', async () => {
  const url = 'https://grittech.io/dead-ceylon/', text = 'Dead Ceylon wants beta testers: a zombie game set in five real Sri Lankan cities.';
  if (navigator.share) { navigator.share({ title: 'Dead Ceylon beta', text, url }).catch(() => {}); return; }
  try { await navigator.clipboard.writeText(url); $('[data-copied]').textContent = 'Link copied. Paste it anywhere.'; } catch { $('[data-copied]').textContent = url; }
});
