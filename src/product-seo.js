import { UI_ELEMENT_COUNT } from './counts.js';
// Search and AI-answer copy for each Market product page (/market/<category>/<id>/), from the SEO + AEO plan:
// - brand (optional) and phrase: the H1 is "brand: phrase" ("Velo Drive: Car Rental Website Template"), or just the phrase.
// - title: the <title>, 60 characters or fewer, ending "| GRIT".
// - desc: the meta description, 155 characters or fewer.
// - answer: 40–60 words under the H1: what it is, who it's for, what's inside, the price. {price} becomes the live price.
// - faq: product-specific questions. The page adds the general licence and support questions after them.
// Facts come from src/data.js; scripts/build-pages.mjs checks the lengths and stops the build if one is off.
// Copy rules: "100+" AI skills, never an exact total; "Figma-ready (SVG + PNG)", never .fig files; no Dubai/UAE.

const SKILLS_WHERE = 'Add it to Claude as a Skill, or paste it into a ChatGPT custom GPT, a Gemini Gem or any agent that reads Markdown instructions.';
const NOT_ADVICE = 'They help you prepare and organise work faster. They are not professional advice, so have a qualified professional check anything important.';
const skillSet = ({ name, n, area, who, what, free, advice }) => ({
  phrase: `Claude AI Skills for ${name}`,
  title: `Claude AI Skills for ${name} | GRIT`,
  desc: `${n} Claude AI skills for ${area}: ready-to-use SKILL.md files that also work in ChatGPT and Gemini. ${free ? 'Free with a GRIT account.' : '{price} one-time.'}`,
  answer: `${what} ${free ? 'Free to download with a GRIT account.' : 'One payment of {price}, and the files are yours to keep.'} Works with Claude, ChatGPT, Gemini and other AI agents.`,
  faq: [
    [`Who are these ${name.toLowerCase()} skills for?`, who],
    ['How do I install them?', `Each skill is a SKILL.md file. ${SKILLS_WHERE} A setup guide comes with the download.`],
    ...(advice ? [['Is this professional advice?', NOT_ADVICE]] : [['Can I get every industry at once?', 'Yes. The Complete AI Skills Collection includes 100+ skills across every industry, for one payment.']]),
  ],
});

// AI Workflows packs (src/ai-workflows.js).
const WF_SETUP = 'Yes. Each workflow imports into n8n Cloud or a self-hosted n8n. A setup guide, sample data and a diagram come with every workflow, and a test run works before you connect anything live.';
const WF_AI = 'Each workflow comes in two versions: one with OpenAI, where you can swap in Claude or Gemini in one click, and one with a local model through Ollama, so your data can stay on your own machine.';
const workflowPack = ({ name, n, area, what, who, free, advice }) => ({
  phrase: `n8n AI Workflows for ${name}`,
  title: `n8n AI Workflows for ${name} | GRIT`,
  desc: `${n} ready-to-run n8n workflows for ${area}, with setup guides and sample data. Cloud or local AI. ${free ? 'Free with a GRIT account.' : '{price} one-time.'}`,
  answer: `${what} ${free ? 'Free to download with a GRIT account.' : 'One payment of {price}, and the files are yours to keep.'}`,
  faq: [
    [`Who are these ${name.toLowerCase()} workflows for?`, who],
    ['Do I need n8n?', WF_SETUP],
    ['Which AI does it use?', WF_AI],
    ...(advice ? [['Is this professional advice?', 'No. The workflows organise and draft the work. They are not professional advice, so have a qualified person check anything important.']] : [['Can you set it up for me?', 'Yes. Our AI and automation team can install the workflows and adapt them to your business.']]),
  ],
});

export const PRODUCT_SEO = {
  'velo-drive': {
    brand: 'Velo Drive',
    phrase: 'Car Rental Website Template',
    title: 'Car Rental Website Template — HTML, Live Demo | GRIT',
    desc: 'Car rental website template in HTML: animated fleet, filters, a 4-step booking flow and price calculator. 6 pages, live demo, {price} one-time.',
    answer: 'Velo Drive is a car rental website template for rental companies, chauffeur services and dealers. It has 6 pages, a draggable fleet with filters, car pages with a price calculator and a 4-step booking flow. Every car and price lives in one file. Plain HTML, CSS and JavaScript, {price} one-time.',
    faq: [
      ['Does the booking form take real bookings?', 'The booking flow is front-end only. Connect it to your booking system, email or WhatsApp. We can do that for you as a service.'],
      ['Can I add my own cars and prices?', 'Yes. Every car, price and branch lives in one fleet file, so you add or change cars without touching the page code.'],
      ['Does it need WordPress or a database?', 'No. It is plain HTML, CSS and JavaScript, so it runs on any web host.'],
    ],
  },
  'haven-estates': {
    brand: 'Haven Estates',
    phrase: 'Real Estate Agency Website Template',
    title: 'Real Estate Agency Website Template, HTML | GRIT',
    desc: 'Real estate website template: 3D property cards, buy/rent/off-plan filters, a floor picker and mortgage calculator. 5 pages, live demo, {price}.',
    answer: 'Haven Estates is a real estate website template for agencies, developers and brokers. It has 5 pages, 3D property cards, buy, rent and off-plan filters, a floor picker with unit status, a mortgage calculator and an area map. All listings and agents live in one data file. Plain HTML, CSS and JavaScript, {price} one-time.',
    faq: [
      ['Can I add my own listings?', 'Yes. Listings, areas and agents all live in one data file. Swap the demo photos for your own listing photos.'],
      ['Does it work for off-plan projects?', 'Yes. The floor picker lets buyers choose a floor, open its plan and check each unit’s size, price and status.'],
      ['Where do enquiries go?', 'The forms validate and show a success message. Connect them to your CRM or email, or ask us to do it.'],
    ],
  },
  'atlas-travel': {
    brand: 'Atlas',
    phrase: 'Travel & Visa Agency Website Template',
    title: 'Travel & Visa Agency Website Template, 3D Globe | GRIT',
    desc: 'Travel and visa agency website template with a 3D globe, visa checker, destination cards and document checklist. Live demo, {price} one-time.',
    answer: 'Atlas is a travel and visa agency website template. A 3D globe shows flight paths to every destination, and a visa checker shows the visa type, processing time and price by passport and destination. It includes destination cards, a document checklist and call-back requests. Figma-ready (SVG + PNG) designs included, {price} one-time.',
    faq: [
      ['Can I change the destinations and visa details?', 'Yes. Destinations and visa details live in one editable file.'],
      ['Does the 3D globe slow the site down on phones?', 'It runs in any modern browser and respects reduced-motion settings, so people who turn off animation get a calmer page.'],
      ['Can my designer edit the look first?', 'Yes. Desktop and mobile designs come Figma-ready as SVG and PNG, so a designer can adjust them before you launch.'],
    ],
  },
  'ember-restaurant': {
    brand: 'Ember & Salt',
    phrase: 'Restaurant Website Template with Online Ordering',
    title: 'Restaurant Website Template with Online Ordering | GRIT',
    desc: 'Restaurant and café website template: interactive menu, dietary filters, live basket, order tracker and table booking. Live demo, {price} one-time.',
    answer: 'Ember & Salt is a restaurant website template for restaurants, cafés and cloud kitchens. Guests filter the menu, add dishes with extras to a live basket, choose delivery or pick-up and book a table. The menu lives in one file. Figma-ready (SVG + PNG) designs included. Plain HTML, CSS and JavaScript, {price} one-time.',
    faq: [
      ['Can customers actually pay and order?', 'The ordering flow is front-end, ready to connect to WhatsApp or your POS. We can connect it for you as a service.'],
      ['How do I change the menu?', 'The whole menu lives in one simple file. Edit dishes, prices and categories there.'],
      ['Can I use my own food photos?', 'Yes. The dish illustrations are drawn in code and swap easily for your own photos.'],
    ],
  },
  'lacquerie-nail-salon': {
    brand: 'Lacquerie',
    phrase: 'Nail Salon Website Template with Booking',
    title: 'Nail Salon Website Template with Booking | GRIT',
    desc: 'Nail salon website template: colour-changing hand, 3D bottle, nail set builder, gallery, memberships and booking. Live demo, {price} one-time.',
    answer: 'Lacquerie is a one-page nail salon website template for nail and beauty studios. Visitors pick a shade and a photographed hand changes colour, then they build a nail set and book. It includes a menu, gallery, team, memberships and reviews. Services, prices and times live in one data file. HTML, CSS and JavaScript, {price} one-time.',
    faq: [
      ['Does the booking widget connect to my calendar?', 'Booking is front-end only. Connect it to your own calendar or form endpoint, or ask us to set it up.'],
      ['Can I change the services and prices?', 'Yes. Services, prices, stylists and time slots all live in one data file.'],
      ['Can I rename it to my salon’s name?', 'Yes. The brand name is a placeholder. The README shows where to change it.'],
    ],
  },
  'nexus-saas-theme': {
    brand: 'Nexus',
    phrase: 'SaaS Dashboard Template in HTML',
    title: 'SaaS Dashboard Template — HTML, Dark & Light | GRIT',
    desc: 'SaaS dashboard template in one HTML file: KPI cards, charts, customer table, reports, billing and settings. Dark and light themes, {price}.',
    answer: 'Nexus is a SaaS dashboard template in one HTML file. It includes KPI cards with sparklines, interactive charts, a searchable customer table with a detail panel, reports, notifications, and account, billing and settings pages. Light and dark themes are built in. All data sits in one sample object, so you connect your API. {price} one-time.',
    faq: [
      ['Does it need a build step or framework?', 'No. It is plain HTML, CSS and JavaScript in one file and runs on any static host or web server.'],
      ['How do I connect my own data?', 'All data is sample data in one object. Replace it with calls to your API and keep the design.'],
      ['Does it work on phones?', 'Yes. It has a collapsible sidebar and a mobile drawer.'],
    ],
  },
  'bite-food-app': {
    brand: 'bite',
    phrase: 'Food Delivery App UI Template',
    title: 'Food Delivery App UI Template — HTML, Mobile | GRIT',
    desc: 'Food delivery app template with restaurant menus, dish customiser, basket, checkout and live rider tracking. Tap-through demo, {price} one-time.',
    answer: 'bite. is a food delivery app template for restaurants and cloud kitchens, built as working screens. Customers browse restaurants, customise dishes, build a basket, check out and track the rider. Orders and profile tabs are included. Use it as your app’s front end or an investor prototype. HTML, CSS and JavaScript, {price} one-time.',
    faq: [
      ['Is it a real iOS and Android app?', 'It is an HTML, CSS and JavaScript app that looks and feels native and is ready to wrap for iOS and Android. We can build it into a store-ready app for you.'],
      ['Can I add my own restaurants and dishes?', 'Yes. Restaurants and dishes live in one editable file.'],
      ['Can I try it before buying?', 'Yes. The live demo is the full tap-through app. Open it on your phone.'],
    ],
  },
  'grit-fit-app': {
    brand: 'GRIT Fit',
    phrase: 'Fitness App Template for iOS and Android',
    title: 'Fitness App Template — React Native, Expo | GRIT',
    desc: 'Fitness tracker app template in Expo and React Native: activity rings, live workouts, hydration, progress and onboarding. 18 screens, {price}.',
    answer: 'GRIT Fit is a fitness tracker app template for gyms, trainers and studios. It has 18 designed screens: activity rings, live workouts with timers, a hydration tracker, progress charts, goals and onboarding. It is real Expo and React Native code in TypeScript, ready for the App Store and Google Play. {price} one-time.',
    faq: [
      ['Can I connect Apple Health or Health Connect?', 'Yes. You can plug in Apple HealthKit, Health Connect or your own API.'],
      ['How do I run it on my phone?', 'It runs in Expo Go in minutes. Build for the App Store and Google Play with Expo EAS.'],
      ['Which versions does it use?', 'Expo SDK 52 and React Native 0.76, written in TypeScript.'],
    ],
  },
  'rishta-matrimony-app': {
    brand: 'Rishta',
    phrase: 'Matrimony App Template',
    title: 'Matrimony App Template — Marriage Proposal App | GRIT',
    desc: 'Matrimony app template: profile builder, matches, proposals, chat after acceptance, photo privacy and premium plans. 4 editions, {price}.',
    answer: 'Rishta is a matrimony and marriage proposal app template for any faith or community. Members or parents build a profile, browse matches and send proposals. Photos and chat open only after a proposal is accepted, and premium plans are built in. It comes in global, Muslim, Christian and Hindu editions. HTML, CSS and JavaScript, {price} one-time.',
    faq: [
      ['Is it a real iOS and Android app?', 'It is an HTML, CSS and JavaScript app that looks and feels native and is ready to wrap for iOS and Android. We can build it into a store-ready app with a backend, payments and an admin dashboard.'],
      ['Can I rebrand it for my community?', 'Yes. Pick one of four editions or set your own app name, brand colour, currency and free proposal limit.'],
      ['Does it include a backend?', 'No. Sample data is kept in the browser. Connect your own backend for accounts, payments and moderation, or ask us to build it.'],
    ],
  },
  'grit-ui-bundle': {
    brand: 'GRIT UI Bundle',
    phrase: `${UI_ELEMENT_COUNT}+ Animated and 3D UI Elements`,
    title: `${UI_ELEMENT_COUNT}+ Animated & 3D UI Elements Bundle | GRIT`,
    desc: `UI bundle of ${UI_ELEMENT_COUNT}+ interactive and 3D elements with GSAP scroll effects, for HTML, React, Vue, WordPress, Webflow and Shopify. {price} once, yours forever.`,
    answer: `The GRIT UI Bundle is ${UI_ELEMENT_COUNT}+ interactive and 3D UI elements, from booking pickers and calculators to 3D cards and GSAP scroll effects. Each one comes for HTML, React, Next.js, Vue, WordPress, Webflow, Shopify and more, and is Figma-ready (SVG + PNG). Pay {price} once and keep everything for good, including new elements as we add them.`,
    faq: [
      ['Is the GRIT UI Bundle a subscription?', 'No. It is a one-time payment of $19. The whole library is yours forever, and every new element we add later is included at no extra cost.'],
      ['Which platforms does it work with?', 'HTML, React, Next.js, Vue, Nuxt, Svelte, Angular, Astro, WordPress, Webflow, Shopify, Wix, Framer and Squarespace.'],
      ['Do the elements depend on your servers?', 'No. Photos and libraries are included, so the elements work offline and on your own hosting.'],
    ],
  },
  'portal-starter': {
    phrase: 'Client Portal Template in React',
    title: 'Client Portal Template — React, TypeScript | GRIT',
    desc: 'Client portal starter in React, TypeScript and Tailwind: login and account screens, billing and invoice tables, file uploads. {price} one-time.',
    answer: 'Client Portal Starter is a client dashboard template in React, TypeScript and Tailwind CSS. It includes login and account screens, billing and invoice tables and a file upload area, in clean, commented code. It saves agencies and SaaS teams the first weeks of setup. {price} one-time, with a commercial licence.',
    faq: [
      ['Which stack does it use?', 'React, TypeScript and Tailwind CSS.'],
      ['Does it include a backend?', 'It is the front end: screens and tables ready to connect to your own auth, billing and storage.'],
      ['Can you build the rest for me?', 'Yes. Start a project and we can connect it to your systems as a service.'],
    ],
  },
  'agentic-blueprints': {
    phrase: 'Ready-to-Run n8n AI Workflows for Every Industry',
    title: 'n8n AI Workflow Templates for 12 Industries | GRIT',
    desc: 'Every GRIT AI workflow in one download: ready-to-run n8n automations for 12 industries, with setup guides and sample data. {price} one-time.',
    answer: 'The Complete AI Workflows Collection is every GRIT n8n workflow in one download: lead replies, missed-call text back, reminders, review requests, invoice extraction and more, across 12 industries. Each one is already built. Import it, fill in one Settings node, connect your accounts and run the test. {price} one-time.',
    faq: [
      ['Which industries are included?', 'Real Estate, Home Services & Trades, Clinics & Dental, Restaurants & Cafés, Salons, Spas & Fitness Studios, Ecommerce & Retail, Marketing & Agencies, Content Creators, Finance & Accounting, Legal & Compliance, Recruiting & HR, and Travel & Tourism.'],
      ['Do I need n8n?', WF_SETUP],
      ['Which AI does it use?', WF_AI],
    ],
  },
  'ai-workflows-real-estate': workflowPack({ name: 'Real Estate', n: 7, area: 'real estate agents',
    what: 'Seven n8n workflows for estate agents: instant lead replies with scoring, missed-call text back, listing copy, viewing reminders, buyer matching, weekly seller updates and lead follow-ups. Import, connect Google and your AI, and run.',
    who: 'Estate and letting agents, brokers and small agency teams who want every enquiry answered fast.' }),
  'ai-workflows-home-services': workflowPack({ name: 'Home Services', n: 6, area: 'trades and home services',
    what: 'Six n8n workflows for trades: missed-call text back, quote requests turned into estimate drafts, job reminders, review requests, quote follow-ups and seasonal service reminders. Import, connect your accounts and run.',
    who: 'Plumbers, electricians, cleaners, HVAC, landscapers and other home service businesses.' }),
  'ai-workflows-clinics': workflowPack({ name: 'Clinics & Dental', n: 6, area: 'clinics and dental practices', advice: true,
    what: 'Six n8n workflows for clinics: appointment reminders with confirm or cancel, no-show follow-up, new patient intake, review requests, recall reminders and front-desk inbox triage. A local AI version keeps data in-house.',
    who: 'Dental practices, physio and private clinics, and their front-desk teams.' }),
  'ai-workflows-restaurants': workflowPack({ name: 'Restaurants', n: 6, area: 'restaurants and cafés',
    what: 'Six n8n workflows for restaurants: booking confirmations and reminders, review reply drafts, catering enquiry replies, a daily sales and bookings digest, weekly menu posts and supplier order reminders. Import, connect and run.',
    who: 'Restaurants, cafés, bars and caterers that take bookings and enquiries online.' }),
  'ai-workflows-salons-fitness': workflowPack({ name: 'Salons & Fitness', n: 7, area: 'salons, spas and studios',
    what: 'Seven n8n workflows for salons, spas and fitness studios: reminders, no-show follow-up, rebooking nudges, birthday offers, review requests, a welcome sequence for new members and win-backs for clients who stopped coming.',
    who: 'Hair and beauty salons, spas, barbers, gyms and fitness or yoga studios.' }),
  'ai-workflows-ecommerce': workflowPack({ name: 'Ecommerce Stores', n: 6, area: 'Shopify and online stores', free: true,
    what: 'Six n8n workflows for online stores: new order alerts and an order log, abandoned cart recovery, low-stock alerts, product descriptions, review sentiment with reply drafts and support inbox triage. Built for Shopify stores of any size.',
    who: 'Shopify store owners and small ecommerce teams.' }),
  'ai-workflows-marketing-agency': workflowPack({ name: 'Marketing Agencies', n: 6, area: 'marketers and agencies',
    what: 'Six n8n workflows for marketers and agencies: lead capture and scoring, monthly client report summaries, blog to social posts, competitor page monitoring, SEO titles and descriptions, and new client onboarding.',
    who: 'Marketing agencies, freelancers and in-house marketers.' }),
  'ai-workflows-content-creators': workflowPack({ name: 'Content Creators', n: 6, area: 'creators', free: true,
    what: 'Six n8n workflows for creators: turn each new video into posts and a newsletter, build an idea bank, sort sponsor emails, write podcast show notes, draft a weekly newsletter and get content calendar reminders.',
    who: 'YouTubers, podcasters, newsletter writers and anyone publishing every week.' }),
  'ai-workflows-finance-accounting': workflowPack({ name: 'Finance & Accounting', n: 6, area: 'bookkeeping and finance', advice: true,
    what: 'Six n8n workflows for finance work: invoice and receipt extraction into a sheet, overdue invoice reminders, bank transaction categorisation, expense approval, a month-end checklist and a weekly cash snapshot.',
    who: 'Bookkeepers, accountants and small business owners who do their own books.' }),
  'ai-workflows-legal': workflowPack({ name: 'Legal & Compliance', n: 6, area: 'law firms and compliance teams', advice: true,
    what: 'Six n8n workflows for legal work: contract summaries on arrival, renewal reminders, client intake into a matter sheet, document request chasers, a regulatory news digest and NDA drafts from your own template.',
    who: 'Small law firms, in-house legal and compliance teams, and business owners who manage contracts.' }),
  'ai-workflows-recruiting-hr': workflowPack({ name: 'Recruiting & HR', n: 6, area: 'recruiters and HR teams', advice: true,
    what: 'Six n8n workflows for hiring and HR: CV screening with a suggested shortlist for you to review, interview reminders, candidate status emails, an onboarding checklist, leave approvals and job post drafts.',
    who: 'Recruiters, HR teams and founders who hire.' }),
  'ai-workflows-travel': workflowPack({ name: 'Travel Agencies', n: 6, area: 'travel agencies and tour operators',
    what: 'Six n8n workflows for travel businesses: enquiry replies with an itinerary draft, booking confirmation packs, pre-trip reminders, post-trip review requests, supplier quote comparison and FAQ inbox replies. Import, connect your accounts and run.',
    who: 'Travel agencies, tour operators and holiday planners.' }),
  'starter-prompts': {
    phrase: 'Free AI Prompt Pack',
    title: 'Free AI Prompt Pack for Images, Video & Copy | GRIT',
    desc: 'A free pack of copy-paste AI prompts for images, video and copy, with examples. Works with any AI image or text tool. Free with a GRIT account.',
    answer: 'The Starter Prompt Pack is a free set of copy-paste AI prompts for images, video and marketing copy. Each prompt comes with an example, so you see what it produces before you use it. It works with any AI image or text tool. Download it as a PDF and text file, free with a GRIT account.',
    faq: [
      ['Is it really free?', 'Yes. Create a free GRIT account and download it.'],
      ['Which AI tools does it work with?', 'Any AI image or text tool. The prompts are plain text you copy and paste.'],
      ['Want more than prompts?', 'AI skills go further: ready-made SKILL.md files that teach your AI a whole specialist workflow.'],
    ],
  },
  'ai-skills-complete': {
    phrase: '100+ AI Skills for Claude, ChatGPT and Gemini',
    title: '100+ Claude AI Skills for Every Industry | GRIT',
    desc: 'Every GRIT AI skill in one download: 100+ ready-to-use SKILL.md files across 9 industries for Claude, ChatGPT and Gemini. {price} one-time.',
    answer: 'The Complete AI Skills Collection is every GRIT AI skill in one download: 100+ specialised skills across 9 industries, from marketing and finance to real estate and legal work. Each is a ready-to-use SKILL.md file with a specialist’s workflow and quality checks. Works with Claude, ChatGPT and Gemini, {price} one-time.',
    faq: [
      ['Which industries are included?', 'Content Creation, Graphic Design & Branding, Travel & Tourism, Legal & Compliance, Healthcare Administration, Digital Marketing, Ecommerce & Retail, Finance & Accounting, and Real Estate.'],
      ['How do I install them?', `Each skill is a SKILL.md file. ${SKILLS_WHERE} A setup guide comes with the download.`],
      ['Is it a one-time payment?', 'Yes. One payment, and the files are yours to keep.'],
    ],
  },
  'ai-skills-content-creation': skillSet({ name: 'Content Creators', n: 15, area: 'content creators', free: true,
    what: 'This collection gives your AI 15 creator skills, from video scripts and thumbnails to YouTube strategy, newsletters, podcasts and sponsorship deals. Each is a ready-to-use SKILL.md file.',
    who: 'YouTubers, podcasters, newsletter writers and anyone growing a channel or a personal brand.' }),
  'ai-skills-ecommerce-retail': skillSet({ name: 'Ecommerce Stores', n: 12, area: 'ecommerce stores', free: true,
    what: 'This collection gives your AI 12 ecommerce skills: cart abandonment, pricing, product listings, product SEO, retention, reviews and inventory planning. Each is a ready-to-use SKILL.md file.',
    who: 'Online store owners and ecommerce teams on Shopify, marketplaces or their own site.' }),
  'ai-skills-graphic-design': skillSet({ name: 'Graphic Design', n: 12, area: 'design and branding',
    what: 'This collection gives your AI 12 design and branding skills: brand identity, logo direction, brand guidelines, design systems, packaging, presentations and social media design. Each is a ready-to-use SKILL.md file.',
    who: 'Designers, brand studios and founders who want a creative director’s process from their AI.' }),
  'ai-skills-travel-tourism': skillSet({ name: 'Travel Agencies', n: 12, area: 'travel and tourism',
    what: 'This collection gives your AI 12 travel skills: itineraries, tour packages, visa research, airline and hotel comparison, travel content and customer support. Each is a ready-to-use SKILL.md file.',
    who: 'Travel agencies, tour operators, hotels and travel content creators.' }),
  'ai-skills-legal-compliance': skillSet({ name: 'Legal & Compliance', n: 12, area: 'legal and compliance work', advice: true,
    what: 'This collection gives your AI 12 legal skills: contract review and comparison, legal research, policy drafting, privacy policy review and compliance checklists. Ready-to-use SKILL.md files, ready for a qualified eye.',
    who: 'Law firms, in-house teams and business owners who handle contracts, policies and compliance.' }),
  'ai-skills-healthcare-admin': skillSet({ name: 'Healthcare Admin', n: 12, area: 'healthcare administration', advice: true,
    what: 'This collection gives your AI 12 clinic admin skills: appointments, staff scheduling, billing, medical records, patient communication and clinic marketing. Each is a ready-to-use SKILL.md file.',
    who: 'Clinic managers, practice owners and front-desk teams.' }),
  'ai-skills-digital-marketing': skillSet({ name: 'Digital Marketing', n: 12, area: 'digital marketing',
    what: 'This collection gives your AI 12 marketing skills: Google Ads, Meta Ads, SEO, email automation, conversion audits, analytics and attribution. Each is a ready-to-use SKILL.md file.',
    who: 'Marketers, agencies and business owners who run their own ads, SEO and email.' }),
  'ai-skills-finance-accounting': skillSet({ name: 'Finance & Accounting', n: 12, area: 'finance and accounting', advice: true,
    what: 'This collection gives your AI 12 finance skills: month-end close, bank reconciliation, cash flow forecasts, invoices and collections, budgets and VAT/GST compliance. Each is a ready-to-use SKILL.md file.',
    who: 'Bookkeepers, accountants, finance teams and small business owners.' }),
  'ai-skills-real-estate': skillSet({ name: 'Real Estate Agents', n: 12, area: 'real estate',
    what: 'This collection gives your AI 12 real estate skills: market analysis, listing copy, lead qualification, CRM, investment analysis and rental yield. Each is a ready-to-use SKILL.md file.',
    who: 'Real estate agents, brokers, property managers and investors.' }),
};
