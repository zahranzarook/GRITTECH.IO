// Ecommerce & Retail pack: 6 workflows for a Shopify store that share one Google Sheet
// (tabs: Orders, Cart emails, Product copy, Reviews, Support log).
import { S, ex, parseAi, NOW_FN } from '../lib/n8n.mjs';

// Gmail trigger without pollTimes: n8n adds that setting itself (default: every minute).
const gmailTrigger = (f, name, q) => f.raw(name, 'n8n-nodes-base.gmailTrigger', 1.2, { simple: false, filters: { q, readStatus: 'unread' }, options: { downloadAttachments: true } }, { trigger: true });
// Shopify node (Admin API access token from a custom app).
const shopify = (f, name, params, opts) => f.raw(name, 'n8n-nodes-base.shopify', 1, { authentication: 'accessToken', ...params }, { external: true, ...opts });
// Shopify Admin REST call through the HTTP node, signed with the same Shopify credential.
const shopifyGet = (f, name, path, mock) => f.raw(name, 'n8n-nodes-base.httpRequest', 4.2, {
  method: 'GET', url: `=https://{{ ${S('shopSubdomain')} }}.myshopify.com/admin/api/{{ ${S('apiVersion')} }}/${path}`,
  authentication: 'predefinedCredentialType', nodeCredentialType: 'shopifyAccessTokenApi', options: {},
}, { external: true, mock: { output: mock } });

const BASE = [
  ['sheetId', 'PASTE_YOUR_GOOGLE_SHEET_ID'],
  ['storeName', 'Your Store'],
  ['ownerName', 'Alex'],
  ['ownerEmail', 'you@example.com'],
  ['timezone', 'Europe/London'],
  ['currency', '£'],
];
const SHOP = [['shopSubdomain', 'your-store'], ['apiVersion', '2025-10']];

export const SHEETS = {
  Orders: ['Date', 'Order', 'Customer', 'Email', 'Country', 'Items', 'Units', 'Total', 'Currency', 'Discount codes', 'Repeat customer', 'Shipping', 'Note', 'Flags'],
  'Cart emails': ['Date', 'Checkout ID', 'Email', 'Name', 'Cart value', 'Items', 'Email number', 'Status'],
  'Product copy': ['Date', 'Product ID', 'Product', 'Description (HTML)', 'SEO title', 'Meta description', 'Status'],
  Reviews: ['Date', 'Source', 'Product', 'Reviewer', 'Email', 'Stars', 'Review', 'Sentiment', 'Topics', 'Reply draft', 'Status'],
  'Support log': ['Date', 'From', 'Subject', 'Category', 'Urgency', 'Order', 'Order status', 'Summary', 'Status'],
};

const ago = h => new Date(Date.now() - h * 3600e3).toISOString();

// ---- sample Shopify data -----------------------------------------------------------------------
const ORDER = {
  id: 5810293440561, name: '#1043', email: 'olivia.brown@example.com', created_at: '2026-12-14T10:21:07+00:00', currency: 'GBP', total_price: '264.00', subtotal_price: '249.00',
  financial_status: 'paid', note: 'It’s a gift, please leave the price off the packing slip.', tags: '',
  discount_codes: [{ code: 'WINTER10', amount: '27.67', type: 'percentage' }],
  customer: { id: 7012345678901, first_name: 'Olivia', last_name: 'Brown', orders_count: 1 },
  billing_address: { country: 'United Kingdom', country_code: 'GB', city: 'Leeds' },
  shipping_address: { country: 'United Kingdom', country_code: 'GB', city: 'York', name: 'Hannah Brown' },
  shipping_lines: [{ title: 'Express (next working day)', price: '15.00' }],
  line_items: [
    { title: 'Merino Wool Throw', variant_title: 'Oatmeal', quantity: 1, price: '149.00', sku: 'THR-OAT' },
    { title: 'Stoneware Mug Set', variant_title: 'Set of 4 / Sage', quantity: 2, price: '50.00', sku: 'MUG-SAGE-4' },
  ],
};
const PRODUCTS = [
  { id: 8101, title: 'Merino Wool Throw', vendor: 'Highland Mills', product_type: 'Throws', status: 'active', tags: 'bestseller, min-stock:8', body_html: '<p>Soft merino throw.</p>',
    variants: [{ id: 41001, title: 'Oatmeal', sku: 'THR-OAT', price: '149.00', inventory_quantity: 6, inventory_management: 'shopify' }, { id: 41002, title: 'Charcoal', sku: 'THR-CHA', price: '149.00', inventory_quantity: 22, inventory_management: 'shopify' }] },
  { id: 8102, title: 'Stoneware Mug Set', vendor: 'Kiln & Co', product_type: 'Mugs', status: 'active', tags: '', body_html: '<p>Four handmade mugs.</p>',
    variants: [{ id: 42001, title: 'Set of 4 / Sage', sku: 'MUG-SAGE-4', price: '50.00', inventory_quantity: 3, inventory_management: 'shopify' }, { id: 42002, title: 'Set of 4 / Sand', sku: 'MUG-SAND-4', price: '50.00', inventory_quantity: 40, inventory_management: 'shopify' }] },
  { id: 8103, title: 'Linen Napkins', vendor: 'Kiln & Co', product_type: 'Table linen', status: 'active', body_html: '',
    tags: 'needs-description, facts: Set of 4; 100% stonewashed European linen; 45 x 45 cm; machine washable at 40°C',
    variants: [{ id: 43001, title: 'Natural', sku: 'NAP-NAT', price: '24.00', inventory_quantity: 15, inventory_management: 'shopify' }, { id: 43002, title: 'Rust', sku: 'NAP-RUS', price: '24.00', inventory_quantity: 0, inventory_management: null }] },
];
const RECENT_ORDERS = [
  { id: 1, created_at: ago(24 * 3), line_items: [{ variant_id: 41001, quantity: 2 }, { variant_id: 42001, quantity: 1 }] },
  { id: 2, created_at: ago(24 * 6), line_items: [{ variant_id: 41001, quantity: 1 }, { variant_id: 42002, quantity: 2 }] },
  { id: 3, created_at: ago(24 * 9), line_items: [{ variant_id: 42001, quantity: 4 }] },
  { id: 4, created_at: ago(24 * 15), line_items: [{ variant_id: 41001, quantity: 3 }, { variant_id: 42001, quantity: 2 }] },
  { id: 5, created_at: ago(24 * 22), line_items: [{ variant_id: 41002, quantity: 1 }] },
];
const CHECKOUTS = [
  { id: 30011, token: 'c0ffee11', email: 'noah.wilson@example.com', created_at: ago(3), updated_at: ago(2.5), completed_at: null, buyer_accepts_marketing: true, currency: 'GBP', total_price: '149.00',
    abandoned_checkout_url: 'https://your-store.myshopify.com/12345/checkouts/c0ffee11/recover?key=example', customer: { first_name: 'Noah' },
    line_items: [{ title: 'Merino Wool Throw', variant_title: 'Charcoal', quantity: 1, price: '149.00' }] },
  { id: 30012, token: 'c0ffee12', email: 'amira.hassan@example.com', created_at: ago(27), updated_at: ago(26), completed_at: null, buyer_accepts_marketing: true, currency: 'GBP', total_price: '74.00',
    abandoned_checkout_url: 'https://your-store.myshopify.com/12345/checkouts/c0ffee12/recover?key=example', customer: { first_name: 'Amira' },
    line_items: [{ title: 'Stoneware Mug Set', variant_title: 'Set of 4 / Sand', quantity: 1, price: '50.00' }, { title: 'Linen Napkins', variant_title: 'Natural', quantity: 1, price: '24.00' }] },
  { id: 30013, token: 'c0ffee13', email: 'leo.martin@example.com', created_at: ago(5), updated_at: ago(5), completed_at: null, buyer_accepts_marketing: false, currency: 'GBP', total_price: '24.00',
    abandoned_checkout_url: 'https://your-store.myshopify.com/12345/checkouts/c0ffee13/recover?key=example', customer: { first_name: 'Leo' },
    line_items: [{ title: 'Linen Napkins', variant_title: 'Rust', quantity: 1, price: '24.00' }] },
];
const CART_LOG = [
  { Date: '2026-12-13 10:15', 'Checkout ID': '30012', Email: 'amira.hassan@example.com', Name: 'Amira', 'Cart value': '74.00', Items: 'Stoneware Mug Set, Linen Napkins', 'Email number': 1, Status: 'Sent' },
];

export default {
  id: 'ecommerce',
  sheets: SHEETS,
  examples: { 'Cart emails': CART_LOG },
  workflows: [
    {
      slug: '01-new-order-alert',
      name: 'New order alert and order log',
      summary: 'Every new Shopify order is posted to Slack with what was bought, whether it’s a repeat customer and anything unusual, and added to your order log sheet. Gift notes, big orders and address mismatches are emailed to you to check before you ship.',
      accounts: ['Shopify', 'Google Sheets', 'Slack', 'Gmail'],
      trigger: 'Shopify calls the workflow when an order is created.',
      setup: [
        'In Shopify admin, go to **Settings → Apps and sales channels → Develop apps**, create an app with the Admin API scopes `read_orders` and `read_products`, install it and copy the **Admin API access token**. Use it (and your shop subdomain) for the Shopify credential in n8n.',
        'Activate the workflow: the **New Shopify order** node registers the webhook with Shopify for you.',
        'Fill **slackChannel**, **highValueOrder** and **currency** in Settings.',
      ],
      test: 'Click **Test workflow**. The sample order (#1043, a first-time customer with an express gift order and a discount code) is added to Orders, posted to Slack and, because it carries a gift note and ships to a different city, emailed to you to check.',
      build(f) {
        f.raw('New Shopify order', 'n8n-nodes-base.shopifyTrigger', 1, { authentication: 'accessToken', topic: 'orders/create' }, { trigger: true, webhookId: '9f1c2d3e-4b5a-4c6d-8e7f-0a1b2c3d4e01' });
        f.manual(); f.sample([ORDER]);
        f.settings([...BASE, ['slackChannel', '#orders'], ['highValueOrder', 200, 'number']]);
        f.code('Order summary', `${NOW_FN}
const o = $json;
const num = v => Number(v) || 0;
const items = (o.line_items || []).map(l => l.quantity + ' x ' + l.title + (l.variant_title ? ' (' + l.variant_title + ')' : ''));
const units = (o.line_items || []).reduce((n, l) => n + num(l.quantity), 0);
const c = o.customer || {}, ship = o.shipping_address || {}, bill = o.billing_address || {};
const name = [c.first_name, c.last_name].filter(Boolean).join(' ') || ship.name || 'Guest';
const repeat = num(c.orders_count) > 1;
const flags = [];
if (num(o.total_price) >= Number(${S('highValueOrder')})) flags.push('High value');
if (String(o.note || '').trim()) flags.push('Customer note');
if (ship.country_code && bill.country_code && ship.country_code !== bill.country_code) flags.push('Billing and shipping countries differ');
else if (ship.city && bill.city && ship.city.toLowerCase() !== bill.city.toLowerCase()) flags.push('Ships to a different city than billing');
if ((o.shipping_lines || []).some(s => /express|next|priority|same/i.test(s.title || ''))) flags.push('Express shipping');
if (!['paid', 'partially_paid'].includes(String(o.financial_status))) flags.push('Payment ' + (o.financial_status || 'unknown'));
return { json: {
  Date: stamp(), Order: o.name || String(o.id), Customer: name, Email: o.email || c.email || '', Country: ship.country || bill.country || '',
  Items: items.join('; '), Units: units, Total: o.total_price, Currency: o.currency, 'Discount codes': (o.discount_codes || []).map(d => d.code).join(', '),
  'Repeat customer': repeat ? 'Yes (' + c.orders_count + ' orders)' : 'No, first order', Shipping: (o.shipping_lines || []).map(s => s.title).join(', '),
  Note: String(o.note || ''), Flags: flags.join(', '), needsLook: flags.some(f => f !== 'Express shipping'), itemLines: items } };`, { each: true });
        f.sheetAppend('Save to Orders', 'Orders');
        const o = k => `$('Order summary').item.json${k}`;
        f.slack('Post to Slack', `=🛍️ New order {{ ${o('.Order')} }}: {{ ${S('currency')} }}{{ ${o('.Total')} }} from {{ ${o('.Customer')} }} ({{ ${o('.Country')} }})
{{ ${o('.itemLines')}.join('\\n') }}
{{ ${o("['Repeat customer']")} }}{{ ${o("['Discount codes']")} ? ' · code ' + ${o("['Discount codes']")} : '' }}{{ ${o('.Shipping')} ? ' · ' + ${o('.Shipping')} : '' }}{{ ${o('.Flags')} ? '\\n⚠️ ' + ${o('.Flags')} : '' }}`);
        f.if('Needs a look?', [[ex(o('.needsLook')), 'boolean:true']]);
        f.gmailSend('Email the owner', {
          to: ex(S('ownerEmail')),
          subject: ex(`'Check order ' + ${o('.Order')} + ' before shipping: ' + ${o('.Flags')}`),
          message: `=Order {{ ${o('.Order')} }} from {{ ${o('.Customer')} }} ({{ ${o('.Email')} }}) has something to check before it ships.

Flags: {{ ${o('.Flags')} }}
Total: {{ ${S('currency')} }}{{ ${o('.Total')} }} · {{ ${o("['Repeat customer']")} }}
Items: {{ ${o('.Items')} }}
Shipping: {{ ${o('.Shipping')} || 'standard' }} to {{ ${o('.Country')} }}
Customer note: {{ ${o('.Note')} || 'none' }}

Open it in Shopify admin to review.`,
        });
        f.chain('New Shopify order', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Order summary', 'Save to Orders', 'Post to Slack', 'Needs a look?', 'Email the owner');
      },
    },
    {
      slug: '02-abandoned-cart-recovery',
      name: 'Abandoned cart recovery',
      summary: 'Shoppers who leave items in their checkout get a friendly reminder with a link straight back to their cart, and a second nudge a day later (with your discount code, if you set one). Every email is logged so nobody is contacted twice.',
      accounts: ['Shopify', 'Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs every hour.',
      setup: [
        'Use the same Shopify custom app as **New order alert** (Admin API access token) with the `read_orders` scope; abandoned checkouts are part of orders. Put your shop subdomain (the part before `.myshopify.com`) in **shopSubdomain**.',
        'Set **firstEmailAfterHours** (default 1) and **secondEmailAfterHours** (default 24). Put a code in **discountCode** to offer it in the second email only, or leave it empty.',
        'By default only shoppers who agreed to marketing are emailed (**onlyWithConsent**). Check the rules where you sell before changing it.',
        'Leave **autoSend** off to start: emails wait in Gmail drafts so you can check the tone.',
      ],
      test: 'Click **Test workflow**. It reads your real abandoned checkouts from the last 3 days and drafts reminders for any that are due; in a new store, start a checkout with your own email, leave it for an hour and run it again.',
      build(f) {
        f.schedule('Every hour', '20 * * * *'); f.manual();
        f.settings([...BASE, ...SHOP, ['firstEmailAfterHours', 1, 'number'], ['secondEmailAfterHours', 24, 'number'], ['discountCode', 'COMEBACK10'], ['onlyWithConsent', true], ['autoSend', false]]);
        shopifyGet(f, 'Get abandoned checkouts', `checkouts.json?limit=250&created_at_min={{ $now.minus({ days: 3 }).toISO() }}`, { checkouts: CHECKOUTS });
        f.sheetRead('Read Cart emails', 'Cart emails', { mock: CART_LOG });
        f.code('Carts to email', `const first = Number(${S('firstEmailAfterHours')}) || 1, second = Number(${S('secondEmailAfterHours')}) || 24;
const consentOnly = ${S('onlyWithConsent')} !== false;
const sent = {};
for (const { json: r } of $('Read Cart emails').all()) if (r['Checkout ID']) sent[String(r['Checkout ID'])] = Math.max(sent[String(r['Checkout ID'])] || 0, Number(r['Email number']) || 0);
const out = [];
for (const c of $('Get abandoned checkouts').first().json.checkouts || []) {
  if (c.completed_at || !c.email || !c.abandoned_checkout_url) continue;
  if (consentOnly && !c.buyer_accepts_marketing) continue;
  const hours = (Date.now() - Date.parse(c.updated_at || c.created_at)) / 3600e3;
  const done = sent[String(c.id)] || 0;
  let n = 0;
  if (done === 0 && hours >= first && hours < second + 24) n = 1;
  else if (done === 1 && hours >= second && hours < 72) n = 2;
  if (!n) continue;
  const items = (c.line_items || []).map(l => (l.quantity > 1 ? l.quantity + ' x ' : '') + l.title + (l.variant_title ? ' (' + l.variant_title + ')' : ''));
  out.push({ json: { id: String(c.id), email: c.email, name: (c.customer && c.customer.first_name) || '', items, value: c.total_price, currency: c.currency, url: c.abandoned_checkout_url,
    emailNumber: n, discount: n === 2 ? String(${S('discountCode')} || '') : '' } });
}
return out;`);
        f.ai('Write the reminder', {
          system: ex(`'You write short, friendly cart reminder emails for ' + ${S('storeName')} + '. Never pressure, never invent stock levels, deadlines, prices or offers. Mention a discount code only if one is given. Do not include any link; it is added after your text. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Shopper first name: {{ $json.name || 'not known' }}
Items left in the cart: {{ $json.items.join(', ') }}
This is reminder number {{ $json.emailNumber }} of 2.
Discount code to mention: {{ $json.discount || 'none' }}

Return JSON with these keys:
- subject: under 50 characters, friendly, no clickbait
- body: under 70 words. Greet by first name if known (else "Hi there"), mention the items naturally, offer help with any questions (sizing, delivery) by replying to this email. Reminder 2: a light last nudge and the discount code if given. No sign-off; it is added after.`,
          mock: '{"subject":"Your Merino Wool Throw is still here","body":"Hi Noah,\\n\\nYou left the Merino Wool Throw in Charcoal in your basket. We’ve kept it there for you, so you can pick up where you left off.\\n\\nGot a question about size, care or delivery? Just reply to this email and we’ll help."}',
        });
        f.code('Read the AI answer', parseAi('Write the reminder', 'Carts to email', { subject: 'You left something in your basket', body: 'Hi there,\n\nYou left a few things in your basket. We’ve kept them for you.\n\nAny questions? Just reply to this email.' }), { each: true });
        f.code('Build the email', `const c = $json;
const body = c.body + '\\n\\nBack to your basket: ' + c.url
  + (c.discount && !c.body.includes(c.discount) ? '\\nUse code ' + c.discount + ' at checkout.' : '')
  + '\\n\\n' + ${S('ownerName')} + ', ' + ${S('storeName')}
  + '\\n\\nDon’t want these reminders? Reply STOP and we won’t send more.';
return { json: { ...c, finalBody: body } };`, { each: true });
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        const mail = { to: ex(`$('Build the email').item.json.email`), subject: ex(`$('Build the email').item.json.subject`), message: ex(`$('Build the email').item.json.finalBody`) };
        f.gmailSend('Send the reminder', mail);
        f.gmailDraft('Save as draft', mail);
        f.code('Row for the sheet', `${NOW_FN}
const c = $('Build the email').item.json;
return { json: { Date: stamp(), 'Checkout ID': c.id, Email: c.email, Name: c.name, 'Cart value': c.value, Items: c.items.join(', '), 'Email number': c.emailNumber, Status: ${S('autoSend')} ? 'Sent' : 'Draft' } };`, { each: true });
        f.sheetAppend('Log the email', 'Cart emails');
        f.chain('Every hour', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Get abandoned checkouts', 'Read Cart emails', 'Carts to email', 'Write the reminder', 'Read the AI answer', 'Build the email', 'Send automatically?', 'Send the reminder', 'Row for the sheet', 'Log the email');
        f.link('Send automatically?', 'Save as draft', { out: 1 });
        f.link('Save as draft', 'Row for the sheet');
      },
    },
    {
      slug: '03-low-stock-alert',
      name: 'Low-stock alert',
      summary: 'Each morning your Shopify stock is checked against your own minimums and recent sales, so you see what is low and roughly how many days it will last at the current pace. The list is grouped by supplier, ready for reordering.',
      accounts: ['Shopify', 'Slack', 'Gmail'],
      trigger: 'Runs every day at 08:00.',
      setup: [
        'Use the Shopify custom app from **New order alert** with the `read_products` and `read_orders` scopes. Only variants where Shopify tracks inventory are checked.',
        'Set **defaultMinimum** (alert at or below this many units) and **minDaysOfStock** in Settings. For a different minimum on one product, add a tag like `min-stock:8` to it in Shopify.',
        'Fill **slackChannel**. The same list is emailed to **ownerEmail**, grouped by vendor.',
      ],
      test: 'Click **Test workflow**. It reads your products and the last 30 days of orders and posts anything low to Slack. If nothing is low, raise **defaultMinimum** to see the alert.',
      build(f) {
        f.schedule('Every morning', '0 8 * * *'); f.manual();
        f.settings([...BASE, ['slackChannel', '#stock'], ['defaultMinimum', 5, 'number'], ['minDaysOfStock', 14, 'number'], ['salesDays', 30, 'number']]);
        shopify(f, 'Get products', { resource: 'product', operation: 'getAll', returnAll: true, additionalFields: { published_status: 'published' } }, { executeOnce: true, alwaysOutputData: true, mock: { rows: PRODUCTS } });
        shopify(f, 'Get recent orders', { resource: 'order', operation: 'getAll', returnAll: true, options: { status: 'any', createdAtMin: ex(`$now.minus({ days: ${S('salesDays')} || 30 }).toISO()`), fields: 'id,created_at,line_items' } }, { executeOnce: true, alwaysOutputData: true, mock: { rows: RECENT_ORDERS } });
        f.code('Find low stock', `const days = Number(${S('salesDays')}) || 30;
const fallback = Number(${S('defaultMinimum')}) || 5, minDays = Number(${S('minDaysOfStock')}) || 14;
const sold = {};
for (const { json: o } of $('Get recent orders').all()) for (const l of o.line_items || []) sold[l.variant_id] = (sold[l.variant_id] || 0) + (Number(l.quantity) || 0);
const low = [];
for (const { json: p } of $('Get products').all()) {
  if (!p.variants) continue;
  const tag = String(p.tags || '').match(/min-stock:\\s*(\\d+)/i);
  const minimum = tag ? Number(tag[1]) : fallback;
  for (const v of p.variants) {
    if (v.inventory_management !== 'shopify') continue;
    const qty = Number(v.inventory_quantity) || 0;
    const perDay = (sold[v.id] || 0) / days;
    const daysLeft = perDay > 0 ? qty / perDay : null;
    if (qty > minimum && !(daysLeft !== null && daysLeft < minDays)) continue;
    low.push({ product: p.title + (v.title && v.title !== 'Default Title' ? ' (' + v.title + ')' : ''), sku: v.sku || '', vendor: p.vendor || 'No vendor', qty, minimum,
      soldRecently: sold[v.id] || 0, daysLeft: daysLeft === null ? null : Math.floor(daysLeft), suggest: Math.max(0, Math.ceil(perDay * minDays * 2 - qty)) });
  }
}
if (!low.length) return [];
low.sort((a, b) => (a.daysLeft ?? 999) - (b.daysLeft ?? 999) || a.qty - b.qty);
const byVendor = {};
for (const l of low) (byVendor[l.vendor] ||= []).push(l);
const line = l => '- ' + l.product + (l.sku ? ' [' + l.sku + ']' : '') + ': ' + l.qty + ' left' + (l.daysLeft !== null ? ', about ' + l.daysLeft + ' days at the current pace' : ', no sales in ' + days + ' days') + (l.suggest ? ', reorder about ' + l.suggest : '');
const text = Object.entries(byVendor).map(([v, ls]) => v.toUpperCase() + '\\n' + ls.map(line).join('\\n')).join('\\n\\n');
return [{ json: { count: low.length, out: low.filter(l => l.qty <= 0).length, text, low } }];`);
        f.slack('Post to Slack', `=📦 Low stock: {{ $json.count }} variant{{ $json.count === 1 ? '' : 's' }}{{ $json.out ? ' (' + $json.out + ' sold out)' : '' }}

{{ $json.text }}

Reorder amounts cover about {{ ${S('minDaysOfStock')} * 2 }} days of sales. Check them against supplier lead times.`);
        f.gmailSend('Email the list', { to: ex(S('ownerEmail')), subject: ex(`'Low stock: ' + $('Find low stock').item.json.count + ' variants to reorder'`), message: ex(`'Low stock this morning, grouped by vendor:\\n\\n' + $('Find low stock').item.json.text + '\\n\\nDays left use the last ' + ${S('salesDays')} + ' days of sales. Reorder amounts are a rough guide.'`) });
        f.chain('Every morning', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Get products', 'Get recent orders', 'Find low stock', 'Post to Slack', 'Email the list');
      },
    },
    {
      slug: '04-product-description-writer',
      name: 'Product description writer',
      summary: 'Tag a Shopify product `needs-description` and the workflow writes a clear product description, an SEO title and a meta description from its facts, then saves them to a sheet for you to review. Switch on auto-publish when you trust it.',
      accounts: ['Shopify', 'Google Sheets', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs every hour.',
      setup: [
        'Use the Shopify custom app from **New order alert**, with `read_products` and `write_products` scopes.',
        'In Shopify, add the tag `needs-description` to a product. Its title, type, vendor, variants and any existing text are used as facts; for more detail, add a tag like `facts: 100% linen; 45 x 45 cm; machine washable` (use semicolons).',
        'Set **brandVoice** in Settings. With **autoPublish** off, copy waits in the **Product copy** tab. Turn it on to write the description straight to Shopify and remove the tag.',
      ],
      test: 'Tag one product `needs-description` in Shopify and click **Test workflow**. Its new description, SEO title and meta description appear in the Product copy tab.',
      build(f) {
        f.schedule('Every hour', '40 * * * *'); f.manual();
        f.settings([...BASE, ['brandVoice', 'calm, warm and precise; short sentences; British spelling'], ['tag', 'needs-description'], ['autoPublish', false]]);
        shopify(f, 'Get products', { resource: 'product', operation: 'getAll', returnAll: true, additionalFields: {} }, { executeOnce: true, alwaysOutputData: true, mock: { rows: PRODUCTS } });
        f.code('Products that need copy', `const tag = String(${S('tag')}).toLowerCase();
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ').trim();
return $input.all().filter(i => i.json.id && String(i.json.tags || '').toLowerCase().split(',').map(t => t.trim()).includes(tag)).map(i => {
  const p = i.json;
  const tags = String(p.tags || '').split(',').map(t => t.trim()).filter(Boolean);
  const facts = tags.filter(t => /^facts:/i.test(t)).map(t => t.replace(/^facts:\\s*/i, '')).join('; ');
  const variants = (p.variants || []).map(v => v.title).filter(t => t && t !== 'Default Title');
  const prices = [...new Set((p.variants || []).map(v => v.price))];
  return { json: { id: String(p.id), title: p.title, type: p.product_type || '', vendor: p.vendor || '', variants: variants.join(', '), prices: prices.join(' / '),
    facts, existing: strip(p.body_html).slice(0, 800), keepTags: tags.filter(t => t.toLowerCase() !== tag && !/^facts:/i.test(t)).join(', ') } };
});`);
        f.ai('Write the description', {
          system: ex(`'You write product copy for ' + ${S('storeName')} + '. Voice: ' + ${S('brandVoice')} + '. Use ONLY the facts given: never invent materials, sizes, certifications, origins, care instructions, health claims or prices. If facts are thin, keep it short rather than padding. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Product: {{ $json.title }}
Type: {{ $json.type }} · Brand: {{ $json.vendor }}
Variants: {{ $json.variants || 'one' }} · Price: {{ $json.prices }}
Facts: {{ $json.facts || 'none beyond the above' }}
Current description: {{ $json.existing || 'none' }}

Return JSON with these keys:
- description_html: a short opening paragraph in <p> tags, then a <ul> of 3-5 <li> facts, using only the facts above
- seo_title: under 60 characters, product name first
- meta_description: under 155 characters, plain text`,
          mock: '{"description_html":"<p>Bring an easy, relaxed feel to the table with a set of four stonewashed linen napkins, made for everyday suppers and long weekend lunches alike.</p><ul><li>Set of 4 napkins</li><li>100% stonewashed European linen</li><li>45 x 45 cm</li><li>Machine washable at 40°C</li><li>Available in Natural and Rust</li></ul>","seo_title":"Linen Napkins, Set of 4 | Stonewashed European Linen","meta_description":"Set of four stonewashed European linen napkins, 45 x 45 cm, machine washable. Available in Natural and Rust."}',
        });
        f.code('Read the AI answer', parseAi('Write the description', 'Products that need copy', { description_html: '', seo_title: '', meta_description: '' }), { each: true });
        f.if('Publish to Shopify?', [[ex(`${S('autoPublish')} && !!$json.description_html`), 'boolean:true']]);
        shopify(f, 'Update the product', { resource: 'product', operation: 'update', productId: ex(`$('Read the AI answer').item.json.id`), updateFields: { body_html: ex(`$('Read the AI answer').item.json.description_html`), tags: ex(`$('Read the AI answer').item.json.keepTags`) } });
        f.code('Row for the sheet', `${NOW_FN}
const p = $('Read the AI answer').item.json;
const published = ${S('autoPublish')} && !!p.description_html;
return { json: { Date: stamp(), 'Product ID': p.id, Product: p.title, 'Description (HTML)': p.description_html, 'SEO title': p.seo_title, 'Meta description': p.meta_description,
  Status: !p.ai_ok ? 'AI answer unreadable: run again' : published ? 'Published' : 'For review' } };`, { each: true });
        f.sheetAppend('Save to Product copy', 'Product copy');
        f.chain('Every hour', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Get products', 'Products that need copy', 'Write the description', 'Read the AI answer', 'Publish to Shopify?', 'Update the product', 'Row for the sheet', 'Save to Product copy');
        f.link('Publish to Shopify?', 'Row for the sheet', { out: 1 });
      },
    },
    {
      slug: '05-review-sentiment-replies',
      name: 'Review sentiment and reply drafts',
      summary: 'New product reviews from your review app are read as they arrive: rating, mood and what they’re about go into a sheet with a public reply draft. Unhappy customers are flagged in Slack with a private follow-up email waiting in your drafts.',
      accounts: ['Gmail', 'Google Sheets', 'Slack', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Checks Gmail every minute for new review notification emails.',
      setup: [
        'Turn on “new review” email notifications in your review app (Judge.me, Shopify Product Reviews, Trustpilot and most others offer them).',
        'In Gmail, add a filter that labels those emails **product-reviews**. The **New review email** node watches `label:product-reviews is:unread`.',
        'Fill **slackChannel** and **signOff** in Settings. Public replies are never posted for you: paste them into your review app.',
      ],
      test: 'Click **Test workflow**. The sample is a 2-star review about sizing and a late delivery: it is logged in Reviews with a reply draft, flagged in Slack, and a private follow-up to the customer appears in Gmail drafts.',
      build(f) {
        gmailTrigger(f, 'New review email', 'label:product-reviews is:unread');
        f.manual(); f.sample([{
          id: '18c3a0b1c2d3e4f5', threadId: '18c3a0b1c2d3e4f5', date: '2026-12-13T18:02:00.000Z',
          subject: 'New 2-star review on Merino Wool Throw',
          from: { text: 'Reviews <reviews@example.com>', value: [{ address: 'reviews@example.com', name: 'Reviews' }] },
          text: 'You have a new review!\n\nProduct: Merino Wool Throw\nRating: 2/5\nReviewer: Megan T. (megan.t@example.com)\n\n"Gorgeous colour but much smaller than I expected from the photos, it barely covers a two-seater. It also arrived four days after the date I was given. Disappointed as it was a present."\n\nReply on your dashboard',
        }]);
        f.settings([...BASE, ['slackChannel', '#reviews'], ['signOff', 'Alex at Your Store'], ['supportEmail', 'help@example.com']]);
        f.code('Read the email', `const e = $json;
const text = String(e.text || e.textPlain || e.snippet || '').slice(0, 4000);
const from = (e.from && (e.from.text || (e.from.value || [])[0]?.address)) || '';
return { json: { subject: String(e.subject || ''), from, text } };`, { each: true });
        f.ai('Read the review', {
          system: ex(`'You help ' + ${S('storeName')} + ', an online shop, handle product reviews. Use only what the email says; never invent order details, policies, refunds, discounts or delivery dates. For complaints, apologise sincerely without blaming anyone and invite them to contact ' + ${S('supportEmail')} + '. Keep everything short. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Email subject: {{ $json.subject }}
From: {{ $json.from }}
Email text:
{{ $json.text }}

Return JSON with these keys:
- is_review: true if this email contains a new customer review, otherwise false
- source: the review app or site if named, else "Reviews"
- product: product name, or ""
- reviewer: name as shown, or ""
- reviewer_email: email if shown, or ""
- stars: number 1-5, or null
- review_text: the review word for word
- sentiment: "positive", "mixed" or "negative"
- topics: short list from: "quality", "sizing", "delivery", "packaging", "price", "service", "other"
- needs_follow_up: true if 1-2 stars or a clear problem (faulty, wrong item, late, damaged), else false
- public_reply: under 60 words, for posting under the review. Thank them by first name, respond to the specific point, no excuses. Sign off as {{ $('Settings').first().json.signOff }}.
- private_subject: subject for a private email to the reviewer, or "" if no follow-up is needed
- private_body: under 100 words. Apologise for the specific problem, ask one question that helps you put it right (e.g. their order number), say a person will help. No promises of refunds or replacements. Sign off as {{ $('Settings').first().json.signOff }}. "" if no follow-up is needed.`,
          mock: '{"is_review":true,"source":"Reviews","product":"Merino Wool Throw","reviewer":"Megan T.","reviewer_email":"megan.t@example.com","stars":2,"review_text":"Gorgeous colour but much smaller than I expected from the photos, it barely covers a two-seater. It also arrived four days after the date I was given. Disappointed as it was a present.","sentiment":"negative","topics":["sizing","delivery"],"needs_follow_up":true,"public_reply":"Thank you, Megan, and I’m sorry the throw wasn’t what you expected and arrived late for a gift. We’ve sent you an email so we can help put this right.\\n\\nAlex at Your Store","private_subject":"Your Merino Wool Throw","private_body":"Hi Megan,\\n\\nI’m sorry your throw arrived late and felt smaller than the photos suggested, especially as it was a present.\\n\\nCould you reply with your order number? A member of our team will look at the delivery and talk you through the options.\\n\\nAlex at Your Store"}',
        });
        f.code('Read the AI answer', parseAi('Read the review', 'Read the email', { is_review: false, source: 'Reviews', product: '', reviewer: '', reviewer_email: '', stars: null, review_text: '', sentiment: 'mixed', topics: [], needs_follow_up: true, public_reply: '', private_subject: '', private_body: '' }), { each: true });
        f.if('Is it a review?', [[ex('$json.is_review === true || $json.is_review === "true"'), 'boolean:true']]);
        f.code('Row for the sheet', `${NOW_FN}
const r = $json;
return { json: { Date: stamp(), Source: r.source, Product: r.product, Reviewer: r.reviewer, Email: r.reviewer_email, Stars: r.stars || '', Review: r.review_text, Sentiment: r.sentiment,
  Topics: [].concat(r.topics || []).join(', '), 'Reply draft': r.public_reply, Status: r.needs_follow_up ? 'Follow up' : 'Reply to post' } };`, { each: true });
        f.sheetAppend('Save to Reviews', 'Reviews');
        const rv = k => `$('Read the AI answer').item.json${k}`;
        f.if('Unhappy customer?', [[ex(rv('.needs_follow_up')), 'boolean:true']]);
        f.slack('Flag in Slack', `=⚠️ {{ ${rv('.stars')} ? ${rv('.stars')} + '★' : 'Unrated' }} review on {{ ${rv('.product')} || 'a product' }} from {{ ${rv('.reviewer')} || 'a customer' }} ({{ [].concat(${rv('.topics')}).join(', ') }})
"{{ ${rv('.review_text')} }}"

Suggested public reply:
{{ ${rv('.public_reply')} }}
{{ ${rv('.reviewer_email')} ? 'A private follow-up is waiting in Gmail drafts.' : 'No email in the notification: reply through your review app.' }}`);
        f.if('Can we email them?', [[ex(rv('.reviewer_email')), 'string:notEmpty'], [ex(rv('.private_body')), 'string:notEmpty']]);
        f.gmailDraft('Draft a private follow-up', { to: ex(rv('.reviewer_email')), subject: ex(rv('.private_subject')), message: ex(rv('.private_body')) });
        f.chain('New review email', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Read the email', 'Read the review', 'Read the AI answer', 'Is it a review?', 'Row for the sheet', 'Save to Reviews', 'Unhappy customer?', 'Flag in Slack', 'Can we email them?', 'Draft a private follow-up');
      },
    },
    {
      slug: '06-support-inbox-triage',
      name: 'Support inbox triage',
      summary: 'Every customer email is sorted (where’s my order, returns, product questions, complaints), matched to their Shopify order and answered with a draft that uses the real order status and tracking link. Urgent ones are flagged in Slack.',
      accounts: ['Gmail', 'Shopify', 'Google Sheets', 'Slack', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Checks your support inbox every minute for new emails.',
      setup: [
        'Connect the Gmail account customers write to. The **New support email** node watches `in:inbox is:unread -category:promotions -category:social`; narrow it (for example `to:help@example.com`) if the inbox is shared.',
        'Use the Shopify custom app from **New order alert** (`read_orders` scope) and fill **shopSubdomain**. Order details are only used when the order’s email matches the sender, so nobody sees someone else’s order.',
        'Write your **returnsPolicy** and **deliveryTimes** in Settings in plain words; the AI only uses those and the order data.',
        'Leave **autoSendOrderUpdates** off at first. When on, clear “where’s my order” replies with tracking are sent straight away; everything else stays a draft in the same thread.',
      ],
      test: 'Click **Test workflow**. The sample asks where order #1043 is: the order is found, the reply draft includes its tracking link, and the email is logged in Support log.',
      build(f) {
        gmailTrigger(f, 'New support email', 'in:inbox is:unread -category:promotions -category:social');
        f.manual(); f.sample([{
          id: '18c4b0c1d2e3f405', threadId: '18c4b0c1d2e3f405', date: '2026-12-14T08:40:00.000Z',
          subject: 'Where is my order?',
          from: { text: 'Olivia Brown <olivia.brown@example.com>', value: [{ address: 'olivia.brown@example.com', name: 'Olivia Brown' }] },
          text: 'Hi, I ordered a throw and mugs last week (order #1043) with express delivery and it still hasn’t arrived. It’s a birthday present for Saturday. Can you tell me where it is?\n\nThanks, Olivia',
        }]);
        f.settings([...BASE, ...SHOP, ['slackChannel', '#support'], ['signOff', 'Alex, Your Store'], ['autoSendOrderUpdates', false],
          ['returnsPolicy', 'Returns accepted within 30 days of delivery, unused and in original packaging. Customers pay return postage unless the item is faulty. Refunds go back to the original payment method within 5 working days of us receiving the return.'],
          ['deliveryTimes', 'Standard: 2-4 working days. Express: next working day if ordered before 2pm.']]);
        f.code('Read the email', `const e = $json;
const v = (e.from && e.from.value && e.from.value[0]) || {};
const text = String(e.text || e.textPlain || e.snippet || '').slice(0, 5000);
const m = (String(e.subject || '') + ' ' + text).match(/(?:order|#)\\s*(?:no\\.?|number|nr)?\\s*:?\\s*#?(\\d{3,8})\\b/i);
return { json: { messageId: e.id, threadId: e.threadId, fromEmail: String(v.address || '').toLowerCase(), fromName: v.name || '', subject: String(e.subject || ''), text, orderNumber: m ? m[1] : '' } };`, { each: true });
        shopifyGet(f, 'Look up the order', `orders.json?status=any&name={{ encodeURIComponent('#' + ($json.orderNumber || '0')) }}&fields=name,email,created_at,financial_status,fulfillment_status,cancelled_at,fulfillments,line_items,shipping_lines`,
          { orders: [{ name: '#1043', email: 'olivia.brown@example.com', created_at: '2026-12-10T10:21:07+00:00', financial_status: 'paid', fulfillment_status: 'fulfilled', cancelled_at: null,
            shipping_lines: [{ title: 'Express (next working day)' }], line_items: [{ title: 'Merino Wool Throw', quantity: 1 }, { title: 'Stoneware Mug Set', quantity: 2 }],
            fulfillments: [{ created_at: '2026-12-11T15:02:00+00:00', tracking_company: 'Royal Mail', tracking_number: 'RM123456789GB', tracking_url: 'https://tracking.example.com/RM123456789GB', shipment_status: 'in_transit' }] }] });
        f.code('Add the order status', `const e = $('Read the email').item.json;
const orders = ($json.orders || []).filter(o => e.orderNumber && String(o.name).replace('#', '') === e.orderNumber);
// Only use the order if it belongs to the person writing in.
const o = orders.find(x => String(x.email || '').toLowerCase() === e.fromEmail);
let facts = 'No order number in the email.';
if (e.orderNumber && !orders.length) facts = 'Order #' + e.orderNumber + ' was not found.';
else if (e.orderNumber && !o) facts = 'Order #' + e.orderNumber + ' exists but its email does not match the sender, so no details can be shared.';
else if (o) {
  const f = (o.fulfillments || []).slice(-1)[0];
  facts = 'Order ' + o.name + ' placed ' + String(o.created_at).slice(0, 10) + '. Payment: ' + o.financial_status + '. '
    + (o.cancelled_at ? 'Cancelled on ' + String(o.cancelled_at).slice(0, 10) + '. ' : '')
    + 'Fulfilment: ' + (o.fulfillment_status || 'not yet shipped') + '. Shipping: ' + (o.shipping_lines || []).map(s => s.title).join(', ') + '. '
    + 'Items: ' + (o.line_items || []).map(l => l.quantity + ' x ' + l.title).join(', ') + '. '
    + (f ? 'Shipped ' + String(f.created_at).slice(0, 10) + ' with ' + (f.tracking_company || 'the courier') + (f.tracking_number ? ', tracking ' + f.tracking_number : '') + (f.tracking_url ? ' (' + f.tracking_url + ')' : '') + (f.shipment_status ? ', courier status: ' + f.shipment_status : '') + '.' : 'No tracking yet.');
}
return { json: { ...e, orderFound: !!o, orderStatus: o ? (o.cancelled_at ? 'cancelled' : o.fulfillment_status || 'unfulfilled') : '', orderFacts: facts } };`, { each: true });
        f.ai('Triage and draft a reply', {
          system: ex(`'You are the customer support assistant for ' + ${S('storeName')} + ', an online shop. Use ONLY the order facts and the policies given. Never invent delivery dates, refunds, replacements, discounts or stock. If you cannot fully answer from the facts, say a member of the team will look into it today. Be warm and brief. Reply ONLY with a JSON object, no other text.\\nReturns policy: ' + ${S('returnsPolicy')} + '\\nDelivery times: ' + ${S('deliveryTimes')}`),
          prompt: `=From: {{ $json.fromName }} <{{ $json.fromEmail }}>
Subject: {{ $json.subject }}
Message:
{{ $json.text }}

Order facts: {{ $json.orderFacts }}

Return JSON with these keys:
- category: "where_is_my_order", "return_or_exchange", "product_question", "order_change", "complaint" or "other"
- urgency: "high" (angry, a deadline, damaged or wrong item, payment problem), "normal" or "low"
- summary: one sentence for the support log
- fully_answered: true only if the reply answers everything from the facts given
- reply_body: the email reply, under 130 words. Greet by first name, answer using the facts (include the tracking link if there is one), ask for the order number if it is missing, sign off as {{ $('Settings').first().json.signOff }}.`,
          mock: '{"category":"where_is_my_order","urgency":"high","summary":"Olivia asks where express order #1043 is; needed for a birthday on Saturday.","fully_answered":true,"reply_body":"Hi Olivia,\\n\\nThanks for getting in touch, and I’m sorry it hasn’t reached you yet. Your order #1043 (the Merino Wool Throw and two mug sets) was shipped on 11 December with Royal Mail, and it’s showing as in transit.\\n\\nYou can follow it here: https://tracking.example.com/RM123456789GB (tracking number RM123456789GB).\\n\\nIf it hasn’t arrived by tomorrow, just reply to this email and we’ll chase Royal Mail for you.\\n\\nAlex, Your Store"}',
        });
        f.code('Read the AI answer', parseAi('Triage and draft a reply', 'Add the order status', { category: 'other', urgency: 'normal', summary: 'Not triaged (AI reply unreadable)', fully_answered: false, reply_body: '' }), { each: true });
        f.code('Row for the sheet', `${NOW_FN}
const t = $json;
const auto = ${S('autoSendOrderUpdates')} && t.category === 'where_is_my_order' && t.fully_answered === true && t.orderFound && !!t.reply_body;
return { json: { Date: stamp(), From: t.fromEmail, Subject: t.subject, Category: t.category, Urgency: t.urgency, Order: t.orderNumber ? '#' + t.orderNumber : '', 'Order status': t.orderStatus,
  Summary: t.summary, Status: auto ? 'Replied' : t.reply_body ? 'Draft ready' : 'Needs a reply' } };`, { each: true });
        f.sheetAppend('Save to Support log', 'Support log');
        const t = k => `$('Read the AI answer').item.json${k}`;
        f.if('Urgent?', [[ex(t('.urgency')), 'string:equals', 'high']]);
        f.slack('Flag in Slack', `=🚨 Urgent support email from {{ ${t('.fromName')} || ${t('.fromEmail')} }}: {{ ${t('.subject')} }}
{{ ${t('.summary')} }}
Order: {{ ${t('.orderNumber')} ? '#' + ${t('.orderNumber')} + ' (' + (${t('.orderStatus')} || 'not matched') + ')' : 'none given' }} · {{ ${t('.category')} }}`);
        f.if('Has a reply?', [[ex(t('.reply_body')), 'string:notEmpty']]);
        f.if('Send automatically?', [[ex(`${S('autoSendOrderUpdates')} && ${t('.category')} === 'where_is_my_order' && ${t('.fully_answered')} === true && ${t('.orderFound')}`), 'boolean:true']]);
        f.raw('Reply in the thread', 'n8n-nodes-base.gmail', 2.1, { operation: 'reply', messageId: ex(t('.messageId')), emailType: 'text', message: ex(t('.reply_body')), options: { appendAttribution: false } }, { external: true });
        f.raw('Save reply as draft', 'n8n-nodes-base.gmail', 2.1, { resource: 'draft', subject: ex(`'Re: ' + ${t('.subject')}`), emailType: 'text', message: ex(t('.reply_body')), options: { sendTo: ex(t('.fromEmail')), threadId: ex(t('.threadId')) } }, { external: true });
        f.chain('New support email', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Read the email', 'Look up the order', 'Add the order status', 'Triage and draft a reply', 'Read the AI answer', 'Row for the sheet', 'Save to Support log', 'Urgent?', 'Flag in Slack', 'Has a reply?', 'Send automatically?', 'Reply in the thread');
        f.link('Urgent?', 'Has a reply?', { out: 1 });
        f.link('Send automatically?', 'Save reply as draft', { out: 1 });
      },
    },
  ],
};
