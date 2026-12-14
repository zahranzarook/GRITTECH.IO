// AI Workflows: industry packs of ready-to-run n8n workflows, sold one by one or all together.
// Shared by the site build (scripts/build-pages.mjs) and the payments server (via src/data.js -> PRODUCTS).
// The workflows themselves live in workflows/packs/<id>.mjs; tools/build-workflows.mjs zips them and stops
// if the names below don't match. Every pack stays placeholder: true until its zip is attached
// (tools/publish-files.mjs), so checkout refuses it until then.
// Covers are drawn in code by tools/ai-workflow-covers.mjs (public/media/store/<product id>-1.webp).
// Same model as AI Skills: $4.99 per pack, $19.99 for all, two packs free.
export const PACK_PRICE = 4.99;
// The bundle keeps the id of the old "Automation Workflow Pack", so its product page keeps its address.
export const WORKFLOW_BUNDLE = { id: 'agentic-blueprints', price: 19.99, was: 59.88 };
export const FREE_PACK_IDS = ['content-creators', 'ecommerce'];
export const NOT_ADVICE = 'Not professional advice. Have a qualified person check anything important before you rely on it.';
export const packProductId = id => `ai-workflows-${id}`;

// accent: one brand paint colour per pack. glyph: the line icon drawn on its cover.
// advice: accounting, legal, health and HR packs carry the "not professional advice" note.
export const WORKFLOW_PACKS = [
  { id: 'real-estate', name: 'Real Estate', accent: '#d8d0be', glyph: 'house',
    hook: 'Leads go cold in minutes. Reply to every enquiry straight away, text back missed calls and keep buyers and sellers updated on autopilot.',
    tags: ['Leads', 'Missed calls', 'Listings', 'Viewings', 'Follow-up'],
    workflows: ['Instant lead reply and scoring', 'Missed-call text back', 'Listing copy writer', 'Viewing reminders', 'New listing buyer match', 'Weekly seller update', 'Lead follow-up sequence'] },
  { id: 'home-services', name: 'Home Services & Trades', accent: '#e8742e', glyph: 'wrench',
    hook: 'Every missed call is a job for someone else. Text back instantly, send estimates fast, and chase quotes and reviews on autopilot.',
    tags: ['Quotes', 'Missed calls', 'Reviews', 'Reminders', 'Repeat work'],
    workflows: ['Missed-call text back', 'Quote request to estimate draft', 'Job reminders', 'Review request after the job', 'Quote follow-up chaser', 'Seasonal service reminders'] },
  { id: 'clinics', name: 'Clinics & Dental', accent: '#c4513f', glyph: 'cross', advice: true,
    hook: 'No-shows leave chairs empty. Remind, confirm and recall patients automatically, and keep the front-desk inbox under control.',
    tags: ['Reminders', 'No-shows', 'Intake', 'Recalls', 'Reviews'],
    workflows: ['Appointment reminders with confirm or cancel', 'No-show follow-up', 'New patient intake', 'Post-visit review request', 'Recall reminders', 'Front-desk inbox triage'] },
  { id: 'restaurants', name: 'Restaurants & Cafés', accent: '#d9a441', glyph: 'fork',
    hook: 'Bookings, reviews and enquiries pile up during service. Confirm, reply and plan the week while you run the kitchen.',
    tags: ['Bookings', 'Reviews', 'Catering', 'Social', 'Stock'],
    workflows: ['Booking confirmation and reminder', 'Review reply drafts', 'Catering and event enquiry reply', 'Daily sales and bookings digest', 'Weekly menu social posts', 'Supplier order reminder'] },
  { id: 'salons-fitness', name: 'Salons, Spas & Fitness Studios', accent: '#3e9a8c', glyph: 'scissors',
    hook: 'An empty slot is lost income. Remind, rebook and win back clients automatically, and keep the diary full.',
    tags: ['Appointments', 'Rebooking', 'Members', 'Reviews', 'Win-back'],
    workflows: ['Appointment reminders', 'No-show and late-cancel follow-up', 'Rebooking nudge', 'Birthday offer', 'Review request', 'New member welcome sequence', 'Win-back for inactive clients'] },
  { id: 'ecommerce', name: 'Ecommerce & Retail', accent: '#d9a441', glyph: 'bag',
    hook: 'Carts get abandoned and stock runs out without warning. Recover sales, catch low stock and answer “where’s my order?” for you.',
    tags: ['Shopify', 'Abandoned carts', 'Stock', 'Reviews', 'Support'],
    workflows: ['New order alert and order log', 'Abandoned cart recovery', 'Low-stock alert', 'Product description writer', 'Review sentiment and reply drafts', 'Support inbox triage'] },
  { id: 'marketing-agency', name: 'Marketing & Agencies', accent: '#e8742e', glyph: 'chart',
    hook: 'Client work leaves no time for your own pipeline. Score leads, ship reports and turn one post into a week of content.',
    tags: ['Leads', 'Client reports', 'Social', 'SEO', 'Onboarding'],
    workflows: ['Lead capture and scoring', 'Monthly client report summary', 'Blog to social posts', 'Competitor page change monitor', 'SEO title and description writer', 'New client onboarding'] },
  { id: 'content-creators', name: 'Content Creators', accent: '#e8742e', glyph: 'play',
    hook: 'Posting everywhere takes longer than making the video. Turn every upload into posts, newsletters and show notes, and never miss a sponsor email.',
    tags: ['YouTube', 'Repurposing', 'Newsletter', 'Podcast', 'Sponsors'],
    workflows: ['New video repurposer', 'Content idea bank', 'Sponsor enquiry triage', 'Podcast show notes', 'Weekly newsletter draft', 'Content calendar reminders'] },
  { id: 'finance-accounting', name: 'Finance & Accounting', accent: '#3e9a8c', glyph: 'ledger', advice: true,
    hook: 'Invoices hide in inboxes and late payers slip through. Extract, chase and categorise automatically, and see your cash every week.',
    tags: ['Invoices', 'Receipts', 'Collections', 'Expenses', 'Cash flow'],
    workflows: ['Invoice and receipt extraction', 'Overdue invoice reminders', 'Bank transaction categorisation', 'Expense approval', 'Month-end close checklist', 'Weekly cash snapshot'] },
  { id: 'legal', name: 'Legal & Compliance', accent: '#d8d0be', glyph: 'scale', advice: true,
    hook: 'Deadlines hide inside contracts. Summarise every contract on arrival, get reminded before renewals and chase client documents for you.',
    tags: ['Contracts', 'Renewals', 'Intake', 'Documents', 'Regulation'],
    workflows: ['Contract intake summary', 'Contract renewal reminders', 'Client intake and matter sheet', 'Document request chaser', 'Regulatory news digest', 'NDA request to draft'] },
  { id: 'recruiting-hr', name: 'Recruiting & HR', accent: '#c4513f', glyph: 'people', advice: true,
    hook: 'Good candidates disappear while CVs wait in an inbox. Shortlist faster, keep candidates informed and onboard new hires without the chaos.',
    tags: ['CV screening', 'Interviews', 'Candidates', 'Onboarding', 'Leave'],
    workflows: ['CV screening and shortlist', 'Interview reminders', 'Candidate status emails', 'New hire onboarding checklist', 'Leave request approval', 'Job post writer'] },
  { id: 'travel', name: 'Travel & Tourism', accent: '#3e9a8c', glyph: 'plane',
    hook: 'Enquiries go to whoever replies first. Send a draft itinerary fast, trip packs before departure and review requests when guests get home.',
    tags: ['Itineraries', 'Bookings', 'Reminders', 'Suppliers', 'Reviews'],
    workflows: ['Enquiry to itinerary draft', 'Booking confirmation pack', 'Pre-trip reminders', 'Post-trip review request', 'Supplier quote comparison', 'Travel FAQ inbox replies'] },
];

export const WORKFLOW_COUNT = WORKFLOW_PACKS.reduce((n, p) => n + p.workflows.length, 0);
export const AI_PROVIDERS = 'OpenAI, Claude, Gemini or a local model (Ollama)';

const cover = id => [`/media/store/${id}-1.webp`];
const common = { cat: 'files', placeholder: true, added: '2026-12-14', version: '1.0', formats: ['n8n JSON', 'Setup guide', 'Sample data'], compatibility: `n8n (Cloud or self-hosted) · ${AI_PROVIDERS}` };

export const WORKFLOW_PRODUCTS = [
  { ...common, id: WORKFLOW_BUNDLE.id, title: 'Complete AI Workflows Collection', price: WORKFLOW_BUNDLE.price, wasPrice: WORKFLOW_BUNDLE.was, badge: 'Best value', pop: 97, media: cover(WORKFLOW_BUNDLE.id),
    summary: `${WORKFLOW_COUNT} ready-to-run n8n workflows across ${WORKFLOW_PACKS.length} industries. Import, connect, run.`,
    about: `Every GRIT AI workflow in one download: ${WORKFLOW_COUNT} ready-to-run n8n automations across ${WORKFLOW_PACKS.map(p => p.name).join(', ')}. Each workflow is already built: import it into n8n, fill in one Settings node, connect your accounts and click Test. Every file comes with a setup guide, sample data and a diagram, in an OpenAI version (swap in Claude or Gemini) and a local Ollama version.`,
    tags: ['All industries', 'n8n', 'AI automation', 'Best value'],
    features: [`${WORKFLOW_COUNT} ready-to-run n8n workflows`, `${WORKFLOW_PACKS.length} industry packs`, 'Cloud AI or a local model (Ollama)', 'Setup guide, sample data and diagram for each', 'Tested by importing and running in n8n', 'One-time payment, files are yours to keep'],
    notes: [`Save ${Math.round((1 - WORKFLOW_BUNDLE.price / WORKFLOW_BUNDLE.was) * 100)}% on buying every pack on its own`, 'Includes every pack listed on the AI Workflows page'] },
  ...WORKFLOW_PACKS.map((p, i) => ({ ...common, id: packProductId(p.id), title: `${p.name} AI Workflows`, pop: FREE_PACK_IDS.includes(p.id) ? 96 : 90 - i, media: cover(packProductId(p.id)),
    ...(FREE_PACK_IDS.includes(p.id) ? { price: 0, wasPrice: PACK_PRICE } : { price: PACK_PRICE }),
    summary: `${p.workflows.length} ready-to-run n8n workflows. ${p.hook}`,
    about: `${p.hook} This pack has ${p.workflows.length} n8n workflows for ${p.name.toLowerCase()}: ${p.workflows.join(', ')}. Each one is already built: import it, fill in the Settings node, connect your accounts and run the test. Comes with a setup guide, sample data and a diagram for every workflow, in an OpenAI version and a local Ollama version.${p.advice ? ' ' + NOT_ADVICE : ''}`,
    tags: p.tags, features: p.workflows,
    notes: ['Import-ready n8n JSON', 'OpenAI, Claude, Gemini or local Ollama', `Or get all ${WORKFLOW_COUNT} workflows for $${WORKFLOW_BUNDLE.price}`] })),
];
