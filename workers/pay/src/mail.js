// Owner emails to hello@grittech.io through FormSubmit (the same service the site's forms use).
export async function notify(env, subject, fields = {}) {
  try {
    const res = await fetch(`https://formsubmit.co/ajax/${env.OWNER_EMAIL}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', origin: env.SITE, referer: env.SITE + '/' },
      body: JSON.stringify({ _subject: subject, _template: 'table', _captcha: 'false', ...fields }),
    });
    return res.ok;
  } catch { return false; }
}

const usd = cents => '$' + (cents / 100).toFixed(2);

// Daily / weekly summary built from Firestore.
export function summaryFields({ label, visitors, views, orders, revenue, refunds, signups, leads, tickets, top }) {
  return {
    Period: label,
    Visitors: String(visitors), 'Page views': String(views),
    Orders: String(orders), Revenue: usd(revenue), Refunds: usd(refunds),
    'New members': String(signups), 'New enquiries & sign-ups': String(leads), 'Open support requests': String(tickets),
    'Best sellers': top.length ? top.map(([t, n]) => `${t} (${n})`).join(', ') : 'None yet',
    Dashboard: 'https://grittech.io/admin/',
  };
}
