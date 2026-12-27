// Dead Ceylon beta page (/dead-ceylon/): platform choice, form check, and saving.
// Each sign-up is saved to leads/ as a waitlist entry with the topic "Dead Ceylon beta: <platform>", which keeps the four
// lists apart in Admin -> Beta testers, in the owner email's subject line, and in Brevo (one list per platform).
import { saveLead } from './track.js';

const API = 'https://pay.grittech.io';
const NAMES = { android: 'Android', ios: 'iPhone', macos: 'Mac', pc: 'PC' };
const TOPIC = { android: 'Android', ios: 'iOS', macos: 'macOS', pc: 'PC' };
const LIVE = /^(www\.)?grittech\.io$/.test(location.hostname);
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

function showForm() { form.hidden = false; done.hidden = true; }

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

form.addEventListener('submit', async e => {
  e.preventDefault();
  const bad = Object.keys(RULES).filter(n => !check(n));
  if (bad.length) { form.elements[bad[0]].focus(); return; }
  const button = form.querySelector('.go'), fail = form.querySelector('.err--form');
  if (button.getAttribute('aria-busy') === 'true') return;
  button.setAttribute('aria-busy', 'true'); fail.hidden = true;

  const name = form.elements.name.value.trim(), email = form.elements.email.value.trim(), channel = form.elements.channel.value.trim();
  const device = $$(`.specs[data-for="${platform}"] [data-spec]`).filter(i => i.value.trim()).map(i => `${i.dataset.spec}: ${i.value.trim()}`).join(' · ');
  const chosen = platform, tag = `Dead Ceylon beta: ${TOPIC[chosen]}`;
  try {
    if (!form.elements.website.value) { // bots fill the hidden field
      await saveLead({ kind: 'waitlist', subject: `${tag} — ${name}`, topic: tag, name, email, need: device, details: channel && `Channel: ${channel}` });
      if (LIVE) fetch(`${API}/waitlist`, { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tag, name, email }) }).catch(() => {});
    }
    $('[data-done-name]').textContent = NAMES[chosen];
    $('[data-done-email]').textContent = email;
    form.hidden = true; done.hidden = false;
    done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center' });
  } catch { fail.hidden = false; }
  button.removeAttribute('aria-busy');
});

$('[data-again]').addEventListener('click', () => { showForm(); $('.tabs').scrollIntoView({ block: 'center' }); $('.tabs input:checked').focus({ preventScroll: true }); });
$('[data-share]').addEventListener('click', async () => {
  const url = 'https://grittech.io/dead-ceylon/', text = 'Dead Ceylon wants beta testers: a zombie game set in five real Sri Lankan cities.';
  if (navigator.share) { navigator.share({ title: 'Dead Ceylon beta', text, url }).catch(() => {}); return; }
  try { await navigator.clipboard.writeText(url); $('[data-copied]').textContent = 'Link copied. Paste it anywhere.'; } catch { $('[data-copied]').textContent = url; }
});
