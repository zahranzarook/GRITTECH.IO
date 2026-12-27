// Dead Ceylon beta page (/dead-ceylon/): platform choice, form check and the email code.
// The payments server (workers/pay/src/beta.js) emails a 6-digit code, and only a confirmed address joins the list.
// It saves the tester, writes to the owner and to the tester, and keeps the four platforms apart.
const API = 'https://pay.grittech.io';
const NAMES = { android: 'Android', ios: 'iPhone', macos: 'Mac', pc: 'PC' };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const form = $('#beta'), codeForm = $('#code'), done = $('.done');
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
  [form, codeForm, done].forEach(p => { p.hidden = p !== panel; });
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
  if (!res.ok) throw Object.assign(new Error(res.status < 500 && r.error || OFFLINE), { code: r.code });
  return r;
}
const busy = (f, on) => { const b = f.querySelector('.go'); on ? b.setAttribute('aria-busy', 'true') : b.removeAttribute('aria-busy'); };
const isBusy = f => f.querySelector('.go').getAttribute('aria-busy') === 'true';

let entry = null, confirmed = null; // confirmed: { email, code }, so a second device needs no second code
function finish(later) {
  $('[data-done-name]').textContent = NAMES[entry.platform];
  $('[data-done-email]').textContent = entry.email;
  $('[data-done-text]').hidden = later; $('[data-done-later]').hidden = !later;
  show(done); done.focus({ preventScroll: true });
}
const askCode = async () => {
  const r = await post('/beta/code', entry);
  if (r.later) return finish(true);
  $('[data-code-email]').textContent = entry.email;
  codeForm.reset(); $('#e-code').hidden = true; show(codeForm); $('#f-code').focus({ preventScroll: true });
};

form.addEventListener('submit', async e => {
  e.preventDefault();
  const bad = Object.keys(RULES).filter(n => !check(n));
  if (bad.length) { form.elements[bad[0]].focus(); return; }
  if (isBusy(form)) return;
  const fail = form.querySelector('.err--form');
  busy(form, true); fail.hidden = true;
  const v = n => form.elements[n].value.trim();
  entry = { platform, name: v('name'), email: v('email').toLowerCase(), channel: v('channel'), adult: true, website: v('website'),
    device: $$(`.specs[data-for="${platform}"] [data-spec]`).filter(i => i.value.trim()).map(i => `${i.dataset.spec}: ${i.value.trim()}`).join(' · ') };
  try {
    if (confirmed?.email === entry.email && await post('/beta/join', { ...entry, code: confirmed.code }).catch(() => false)) finish(false);
    else await askCode();
  } catch (err) { $('[data-why]').textContent = err.message; fail.hidden = false; }
  busy(form, false);
});

codeForm.addEventListener('submit', async e => {
  e.preventDefault();
  if (isBusy(codeForm)) return;
  const box = $('#f-code'), err = $('#e-code'), code = box.value.replace(/\D/g, '');
  const say = m => { err.textContent = m; err.hidden = false; box.setAttribute('aria-invalid', 'true'); box.focus(); };
  if (code.length !== 6) { say('The code has 6 digits.'); return; }
  busy(codeForm, true); err.hidden = true; box.removeAttribute('aria-invalid');
  try { await post('/beta/join', { ...entry, code }); confirmed = { email: entry.email, code }; finish(false); } catch (x) { say(x.message); }
  busy(codeForm, false);
});
$('#f-code').addEventListener('input', e => { if (e.target.value.replace(/\D/g, '').length === 6) codeForm.requestSubmit(); });
$('[data-back]').addEventListener('click', () => { showForm(); form.elements.email.focus(); });
const resend = $('[data-resend]');
resend.addEventListener('click', async () => {
  resend.disabled = true; setTimeout(() => { resend.disabled = false; }, 46000); // the server sends one code every 45 seconds
  try { await askCode(); $('[data-sent]').textContent = 'If no new code arrives, wait a minute and press it again.'; } catch (x) { $('[data-sent]').textContent = x.message; }
});

$('[data-again]').addEventListener('click', () => { showForm(); $('.tabs').scrollIntoView({ block: 'center' }); $('.tabs input:checked').focus({ preventScroll: true }); });
$('[data-share]').addEventListener('click', async () => {
  const url = 'https://grittech.io/dead-ceylon/', text = 'Dead Ceylon wants beta testers: a zombie game set in five real Sri Lankan cities.';
  if (navigator.share) { navigator.share({ title: 'Dead Ceylon beta', text, url }).catch(() => {}); return; }
  try { await navigator.clipboard.writeText(url); $('[data-copied]').textContent = 'Link copied. Paste it anywhere.'; } catch { $('[data-copied]').textContent = url; }
});
