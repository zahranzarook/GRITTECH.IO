// AI Skills: industry collections of SKILL.md files, sold one by one ($4.99) or all together ($19.99, was $29.99).
// FREE_SET_IDS are free to download (shown at the top, in this order). Every other collection stays paid.
// Shared by the site build (scripts/build-pages.mjs) and the payments server (via src/data.js -> PRODUCTS).
// Every collection starts as placeholder: true, so checkout refuses it until its zip is uploaded in Admin.
// Covers are drawn in code by tools/ai-skill-covers.mjs (public/media/store/<id>-1.webp).
export const SKILL_PRICE = 4.99;
export const SKILL_BUNDLE = { id: 'ai-skills-complete', price: 19.99, was: 29.99 };
export const FREE_SET_IDS = ['ai-skills-content-creation', 'ai-skills-ecommerce-retail'];

// accent: one brand paint colour per collection, next to lime (see the Ad & Motion guidelines).
// glyph: the line icon drawn on its cover.
export const SKILL_SETS = [
  { id: 'ai-skills-content-creation', name: 'Content Creation & Creator Economy', short: 'Content Creation', accent: '#e8742e', glyph: 'play',
    hook: 'Plan, script, package and grow a channel like a full creator team.',
    skills: ['AI Video Production', 'Audience Growth', 'Content Repurposing', 'Creator Analytics', 'Creator Monetisation', 'Faceless Channel Management', 'Newsletter Creation', 'Personal Branding', 'Podcast Production', 'Short-form Video Creation', 'Sponsorship & Brand Deal Management', 'Thumbnail Strategy', 'Video Scriptwriting', 'Video SEO', 'YouTube Channel Strategy'],
    tags: ['YouTube', 'Short-form', 'Podcast', 'Newsletter', 'Monetisation'] },
  { id: 'ai-skills-graphic-design', name: 'Graphic Design & Branding', short: 'Design & Branding', accent: '#d9a441', glyph: 'pen',
    hook: 'Turn your AI into a creative director with a real design process.',
    skills: ['Advertising Creative Design', 'Brand Guidelines Development', 'Brand Identity Design', 'Creative Direction', 'Design System Creation', 'Infographic & Data Visualisation', 'Logo Design Direction', 'Packaging Design', 'Presentation Design', 'Social Media Design', 'Typography & Layout', 'UI Design'],
    tags: ['Branding', 'Logo', 'Design systems', 'Packaging', 'UI'] },
  { id: 'ai-skills-travel-tourism', name: 'Travel & Tourism', short: 'Travel & Tourism', accent: '#3e9a8c', glyph: 'plane',
    hook: 'Itineraries, packages, visa research and support that read like an expert agent.',
    skills: ['Airline & Hotel Comparison', 'Destination Research', 'Group Tour & Holiday Planning', 'Hotel Marketing', 'Tour Package Development', 'Travel Agency Operations', 'Travel Business Strategy', 'Travel Content Creation', 'Travel Customer Support', 'Travel Itinerary Planning', 'Travel SEO & Advertising', 'Visa Research & Requirements'],
    tags: ['Itineraries', 'Tour packages', 'Visa', 'Hotels', 'Agencies'] },
  { id: 'ai-skills-legal-compliance', name: 'Legal & Compliance', short: 'Legal & Compliance', accent: '#d8d0be', glyph: 'scale',
    hook: 'Review, compare and organise legal work faster, ready for a qualified eye.',
    skills: ['Compliance Checklist Designer', 'Contract Comparison', 'Contract Review Assistant', 'Corporate Documentation Assistant', 'Legal Case Chronology Builder', 'Legal Document Summarisation', 'Legal Research Assistant', 'Policy Drafting Assistant', 'Privacy Policy Reviewer', 'Regulatory Change Monitor', 'Risk Assessment Analyst', 'Vendor Agreement Analyst'],
    tags: ['Contracts', 'Compliance', 'Policies', 'Privacy', 'Risk'] },
  { id: 'ai-skills-healthcare-admin', name: 'Healthcare Administration', short: 'Healthcare Admin', accent: '#c4513f', glyph: 'cross',
    hook: 'Run the front desk, rosters, billing and records with less admin.',
    skills: ['Appointment Management', 'Clinic Marketing', 'Clinic Operations', 'Clinic Performance Analyst', 'Healthcare Billing Administration', 'Healthcare Compliance Coordinator', 'Healthcare Content Creation', 'Healthcare Staff Scheduling', 'Medical Documentation Assistant', 'Medical Records Organisation', 'Patient Communication', 'Patient Experience Analyst'],
    tags: ['Clinics', 'Scheduling', 'Billing', 'Records', 'Patients'] },
  { id: 'ai-skills-digital-marketing', name: 'Digital Marketing', short: 'Digital Marketing', accent: '#e8742e', glyph: 'chart',
    hook: 'Ads, SEO, email and attribution, handled like a senior marketer.',
    skills: ['Brand Positioning Consultant', 'Content Repurposing Strategist', 'Conversion Rate Optimisation Auditor', 'Email Marketing Automation Architect', 'Google Ads Campaign Architect', 'Marketing Analytics Interpreter', 'Marketing Attribution Analyst', 'Marketing Strategy Architect', 'Meta Ads Performance Analyst', 'SEO Content Strategist', 'SEO Technical Auditor', 'Social Media Growth Strategist'],
    tags: ['Meta Ads', 'Google Ads', 'SEO', 'Email', 'Analytics'] },
  { id: 'ai-skills-ecommerce-retail', name: 'Ecommerce & Retail', short: 'Ecommerce & Retail', accent: '#d9a441', glyph: 'bag',
    hook: 'Find the leaks in your store and fix pricing, listings and retention.',
    skills: ['Cart Abandonment Analyst', 'Customer Review Intelligence Analyst', 'Ecommerce Customer Support Specialist', 'Ecommerce Pricing Strategist', 'Ecommerce Profitability Analyst', 'Ecommerce Retention Strategist', 'Inventory Reorder Planner', 'Marketplace Expansion Strategist', 'Product Bundle and Upsell Strategist', 'Product Listing Architect', 'Product Page Conversion Auditor', 'Product SEO Optimiser'],
    tags: ['Shopify', 'Marketplaces', 'Pricing', 'Inventory', 'Retention'] },
  { id: 'ai-skills-finance-accounting', name: 'Finance & Accounting', short: 'Finance & Accounting', accent: '#3e9a8c', glyph: 'ledger',
    hook: 'Close the month, chase invoices and forecast cash with a methodical analyst.',
    skills: ['Accounting Practice Engagement Manager', 'Accounts Payable Controls Analyst', 'Accounts Receivable and Collections Manager', 'Audit Readiness and Internal Controls Reviewer', 'Bank Reconciliation Assistant', 'Budget and Variance Analyst', 'Cash Flow Forecaster', 'Financial Statement Analyst', 'Financing Readiness Pack Builder', 'Month-End Close Coordinator', 'Transaction Categorisation and Chart of Accounts Designer', 'VAT/GST and E-Invoicing Compliance Assistant'],
    tags: ['Bookkeeping', 'Cash flow', 'VAT', 'Month-end', 'Audit'] },
  { id: 'ai-skills-real-estate', name: 'Real Estate', short: 'Real Estate', accent: '#d8d0be', glyph: 'house',
    hook: 'Price, list, qualify and close with an agent that never sleeps.',
    skills: ['Comparative Market Analyst', 'Property Description and SEO Specialist', 'Property Investment Analyst', 'Property Listing Optimiser', 'Property Management Operations Assistant', 'Property Viewing Conversion Assistant', 'Real Estate CRM Manager', 'Real Estate Due Diligence Assistant', 'Real Estate Lead Qualifier', 'Real Estate Marketing Strategist', 'Real Estate Social Content Creator', 'Rental Yield and Cash Flow Calculator'],
    tags: ['Listings', 'Leads', 'Investment', 'CRM', 'Property management'] },
];

export const SKILL_COUNT = SKILL_SETS.reduce((n, s) => n + s.skills.length, 0);
// What customers see. The library keeps growing, so never show the exact total.
export const SKILL_LABEL = '100+';
export const PLATFORMS = 'Claude (Skills and Projects), ChatGPT (custom GPTs and Projects), Gemini (Gems), Codex, Cursor and any agent that reads Markdown instructions';

const cover = id => [`/media/store/${id}-1.webp`];
const common = { cat: 'prompts', placeholder: true, added: '2026-12-07', version: '1.0', formats: ['SKILL.md', 'Markdown'], compatibility: PLATFORMS };

export const SKILL_PRODUCTS = [
  { ...common, id: SKILL_BUNDLE.id, title: 'Complete AI Skills Collection', price: SKILL_BUNDLE.price, wasPrice: SKILL_BUNDLE.was, badge: 'Best value', pop: 98, media: cover(SKILL_BUNDLE.id),
    seo: `Complete AI Skills Collection: ${SKILL_LABEL} Specialised Skills for Claude, ChatGPT & Gemini`,
    summary: `${SKILL_LABEL} specialised AI skills across ${SKILL_SETS.length} industries. One payment, yours to keep.`,
    about: `Stop getting generic answers. This is every GRIT AI skill in one download: ${SKILL_LABEL} specialised skills across ${SKILL_SETS.map(s => s.name).join(', ')}. Each skill is a ready-to-use SKILL.md file that gives your AI the knowledge, the step-by-step workflow and the quality checks a specialist would use, so it works like an expert instead of a chatbot. Drop them into Claude as Skills, or paste them into a ChatGPT custom GPT, a Gemini Gem or any agent that reads Markdown instructions.`,
    tags: ['All industries', 'Claude', 'ChatGPT', 'Gemini', 'Best value'],
    features: [`${SKILL_LABEL} specialised skills, ${SKILL_SETS.length} industry collections`, 'Ready-to-use SKILL.md files', 'Workflows, frameworks and quality checks built in', 'Works with Claude, ChatGPT, Gemini, Codex and more', 'One-time payment, permanent access to the files', 'Setup guide for every platform'],
    notes: [`Save ${Math.round((1 - SKILL_BUNDLE.price / SKILL_BUNDLE.was) * 100)}% on the regular $${SKILL_BUNDLE.was} price`, 'Includes every collection listed on the AI Skills page'] },
  ...SKILL_SETS.map((s, i) => ({ ...common, id: s.id, title: `${s.name} AI Skills`, pop: FREE_SET_IDS.includes(s.id) ? 100 - FREE_SET_IDS.indexOf(s.id) : 90 - i, media: cover(s.id),
    ...(FREE_SET_IDS.includes(s.id) ? { price: 0, wasPrice: SKILL_PRICE } : { price: SKILL_PRICE }),
    seo: `${s.name} AI Skills: ${s.skills.length} Specialised Skills for Claude, ChatGPT & Gemini`,
    summary: `${s.skills.length} specialised skills. ${s.hook}`,
    about: `${s.hook} This collection gives your AI ${s.skills.length} specialised skills for ${s.name.toLowerCase()}: ${s.skills.join(', ')}. Each one is a ready-to-use SKILL.md file with the knowledge, workflow and quality checks a specialist would use. Use them in Claude as Skills, or paste them into a ChatGPT custom GPT, a Gemini Gem or any agent that reads Markdown instructions.`,
    tags: s.tags, features: s.skills,
    notes: ['Ready-to-use SKILL.md files', 'Works with Claude, ChatGPT, Gemini, Codex and more', `Or get all ${SKILL_LABEL} skills for $${SKILL_BUNDLE.price}`] })),
];
