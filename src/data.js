import { UI_ELEMENT_COUNT } from './counts.js';
// Single source of content for the service pages and store pages.
// Edit here, then `npm run build` regenerates /services/* and /store/*.
// `media` = cover slides (16:9) in /public/media/: <slug>-1..4.webp plus an <slug>-N-800.webp for small screens.
// Order: 1 hero, 2 features, 3 examples, 4 process. An .mp4 path also works for a looping video slide.
import { SKILL_PRODUCTS } from './ai-skills.js';
import { WORKFLOW_PRODUCTS, WORKFLOW_PACKS, WORKFLOW_COUNT, PACK_PRICE } from './ai-workflows.js';
import { STUDIO_PRODUCTS } from './grit-studio.js';
const slides = slug => [1, 2, 3, 4].map(n => `/media/${slug}-${n}.webp`);

export const SERVICES = [
  {
    slug: 'websites', key: 'web', icon: 'i-web', name: 'Websites', media: slides('websites'),
    title: 'Websites that win customers.',
    tagline: 'A fast, mobile-friendly website that explains what you do and turns visitors into enquiries.',
    card: 'Business sites, landing pages and online stores.',
    build: [
      ['i-web', 'Business websites', 'Your company online: services, about, contact.'],
      ['i-theme', 'Landing pages', 'One focused page for a product, offer or campaign.'],
      ['i-bag', 'Online stores', 'Sell products with secure checkout.'],
      ['i-file', 'Booking & client portals', 'Let customers book, pay and log in.'],
      ['i-grid', 'Website redesigns', 'Bring an old site up to today\'s standard.'],
      ['i-shape', 'Search-friendly setup', 'Built so Google can find and understand you.'],
    ],
    steps: [
      ['Discovery call', 'We learn your business, your customers and what the site must achieve.'],
      ['Plan & quote', 'Pages, features, timeline and price, agreed in writing.'],
      ['Design', 'We design your key pages and refine them with your feedback.'],
      ['Build', 'We build it fast, secure and mobile-first.'],
      ['Review & launch', 'You test everything, we polish, then it goes live on your domain.'],
      ['Grow', 'Optional support to update, improve and add features over time.'],
    ],
    included: ['Mobile-first design', 'Fast loading', 'Contact & WhatsApp buttons', 'Google Maps & analytics', 'Domain & hosting setup', 'A walkthrough of your new site'],
    idealFor: 'Restaurants, clinics, salons, shops, consultants and startups.',
  },
  {
    slug: 'mobile-apps', key: 'app', icon: 'i-app', name: 'Mobile Apps', media: slides('mobile-apps'),
    demos: [['bite.', 'Food ordering app: browse, customise, check out, track the rider', '/demo/app-food/', '/media/store/bite-app-1.webp', '/media/store/bite-app.mp4'],
      ['GRIT Fit', 'Fitness tracker: activity rings, live workouts, progress and goals', '/demo/app-fitness/', '/media/store/grit-fit-app-1.webp', '/media/store/grit-fit-app.mp4']],
    title: 'Apps your customers will use.',
    tagline: 'iOS and Android apps, from first sketch to the app store.',
    card: 'iOS and Android apps, from idea to app store.',
    build: [
      ['i-app', 'Customer apps', 'Loyalty, ordering, bookings and more.'],
      ['i-bag', 'Ordering & booking apps', 'Take orders and appointments on the go.'],
      ['i-file', 'Internal business apps', 'Tools for your team in the field or the office.'],
      ['i-shape', 'Startup MVPs', 'Test your idea with real users, fast.'],
      ['i-grid', 'App design (UI/UX)', 'Screens people understand at first glance.'],
      ['i-auto', 'Backend & integrations', 'Accounts, payments and links to your systems.'],
    ],
    steps: [
      ['Discovery', 'We define who the app is for and the few things it must do brilliantly.'],
      ['Clickable prototype', 'You tap through the app on your phone before any code is written.'],
      ['Plan & quote', 'Features, stages, timeline and price, agreed in writing.'],
      ['Build in stages', 'You test each stage as it\'s ready, so there are no surprises.'],
      ['App store launch', 'We prepare the listing and publish to the App Store and Google Play.'],
      ['Improve', 'Optional updates and new features as your users grow.'],
    ],
    included: ['iOS & Android', 'App store submission', 'User accounts', 'Push notifications', 'Analytics', 'Admin dashboard'],
    idealFor: 'Service businesses, retailers, startups and teams that work on the move.',
  },
  {
    slug: 'ai-automation', key: 'ai', icon: 'i-auto', name: 'AI & Automation', media: slides('ai-automation'),
    title: 'AI that does real work.',
    tagline: 'Hand the repetitive jobs to AI that works around the clock.',
    seoDesc: 'AI agents, chatbots and automated workflows that take repetitive work off your team: calls, customer messages, documents and data, around the clock.',
    card: 'AI agents, chatbots and automated workflows.',
    build: [
      ['i-voice', 'NYRA AI receptionist', 'Answers calls and messages, books appointments.'],
      ['i-auto', 'Custom AI agents', 'Assistants that research, sort and follow up.'],
      ['i-file', 'Document & data automation', 'Read invoices and forms, file the data.'],
      ['i-prompt', 'Website & WhatsApp chatbots', 'Instant answers for your customers, any hour.'],
      ['i-lock', 'Private, on-site AI', 'AI that keeps your data on your own machines.'],
      ['i-tools', 'Workflow automation', 'Connect your apps so work moves on its own.'],
    ],
    steps: [
      ['Find the bottleneck', 'We map where your team loses the most time each week.'],
      ['Pick the right fix', 'We recommend the simplest tool that solves it, AI or not.'],
      ['Pilot', 'A small test on real work, so you see results before committing.'],
      ['Roll out', 'We connect it to your systems and train your team.'],
      ['Measure & improve', 'We track time saved and keep tuning it.'],
    ],
    included: ['Process review', 'Pilot on real work', 'Connection to your apps', 'Team training', 'Usage reports'],
    idealFor: 'Clinics, agencies, hotels, real estate and busy service teams.',
  },
  {
    slug: 'ads-video', key: 'creative', icon: 'i-play', name: 'AI Ads & Content', media: slides('ads-video'),
    title: 'One product photo. A whole campaign.',
    tagline: 'AI product shoots, video ads and motion graphics from $29, or a monthly content engine for $199. Art-directed by our team.',
    card: 'AI product shoots, video ads and motion graphics.',
    build: [
      ['i-shape', 'AI product shoots', 'One product photo turned into 5 luxury images. $29.'],
      ['i-play', 'AI video ads', '15–60 second ads built around your product. $29.'],
      ['i-film', 'Motion graphics', '1–2 minute videos for brands, SaaS and launches. $29.'],
      ['i-auto', 'Monthly content engine', 'Strategy, pillars and content every month. $199.'],
    ],
    steps: [
      ['Brief', 'Your product, audience, message and where the ads will run.'],
      ['Script & storyboard', 'You approve the idea before production starts.'],
      ['Produce', 'We generate, edit and art-direct every scene.'],
      ['Review', 'You give feedback, we refine.'],
      ['Deliver', 'Every format you need: 16:9, 9:16, 1:1, ready to post.'],
    ],
    included: ['Script & storyboard', 'Voice-over', 'Music & sound', 'Captions', 'All social formats'],
    idealFor: 'Product brands, startups, e-commerce stores and marketing teams.',
  },
];

// The Market (formerly the Store): ready-made files for developers, designers and creators. Pages live at /market/<slug>/.
export const STORE = [
  {
    slug: 'website-themes', cat: 'themes', icon: 'i-theme', name: 'Website Themes', media: slides('website-themes'),
    title: 'Website themes, ready to launch.',
    tagline: 'Complete website themes. Pick one, add your content, go live.',
    seoDesc: 'Complete website themes for businesses: pick one, add your content and go live. Fully responsive, easy to rebrand, with a setup guide.',
    card: 'Complete sites for businesses, SaaS and portfolios.',
    perks: ['Fully responsive', 'Easy to rebrand', 'Setup guide included', 'Free updates'],
  },
  {
    slug: 'app-themes', cat: 'apps', icon: 'i-app', name: 'App Themes', media: slides('app-themes'),
    title: 'App themes you can tap through.',
    tagline: 'Complete mobile app designs with working screens. Try the demo on your phone, then make it yours.',
    card: 'Mobile app UIs for ordering, booking and more.',
    perks: ['Working, clickable screens', 'iOS & Android look', 'Easy to rebrand', 'Free updates'],
  },
  {
    slug: 'ui-elements', cat: 'ui', icon: 'i-grid', name: 'UI Elements', media: slides('ui-elements'),
    title: 'UI elements you can drop in.',
    tagline: 'Buttons, cards, forms, switches and full sections. Copy, paste, ship.',
    card: 'Components, kits and full page sections.',
    perks: ['Copy-paste HTML + Tailwind', 'Figma-ready SVG designs', 'Accessible by default', 'Free updates'],
  },
  {
    slug: 'icons-assets', cat: 'assets', icon: 'i-shape', name: 'Icons & Assets', media: slides('icons-assets'),
    title: 'Icons and design assets.',
    tagline: 'Sharp icon sets, graphics and visual assets for your interfaces.',
    seoDesc: 'Icon sets, graphics and visual assets for websites and apps. Figma-ready (SVG + PNG), with a commercial licence.',
    card: 'Icon sets, graphics and visual assets.',
    perks: ['SVG and PNG, Figma-ready', 'Consistent style', 'Commercial licence', 'Free updates'],
  },
  {
    slug: 'ai-workflows', cat: 'files', icon: 'i-auto', name: 'AI Workflows',
    media: ['agentic-blueprints', 'ai-workflows-real-estate', 'ai-workflows-home-services', 'ai-workflows-clinics'].map(id => `/media/store/${id}-1.webp`),
    title: 'Stop doing the busywork. Import the workflow.',
    tagline: `${WORKFLOW_COUNT} ready-to-run n8n workflows across ${WORKFLOW_PACKS.length} industries. Import, connect your accounts, run.`,
    card: 'Ready-to-run n8n AI workflows by industry.',
    perks: ['Ready-to-run n8n workflows', 'OpenAI, Claude, Gemini or local AI', 'Two industries FREE to download', `From $${PACK_PRICE} per industry`],
  },
  {
    slug: 'ai-skills', cat: 'prompts', icon: 'i-prompt', name: 'AI Skills',
    media: ['ai-skills-complete', 'ai-skills-content-creation', 'ai-skills-real-estate', 'ai-skills-travel-tourism'].map(id => `/media/store/${id}-1.webp`),
    title: 'Stop chatting with AI. Start giving it skills.',
    tagline: '100+ specialised AI skills across 9 industries. Give Claude, ChatGPT and Gemini the playbook of a real expert.',
    card: '100+ specialised skills for Claude, ChatGPT and Gemini.',
    perks: ['100+ ready-to-use skills', 'Claude, ChatGPT, Gemini & more', 'Two industries FREE to download', 'From $4.99 per industry'],
  },
];

// Store catalogue. Each product gets its own page at /store/{category}/{id}/.
// tags = style / industry / technique (filterable); formats = what's in the download (filterable);
// badge = 'New' | 'Popular' | 'Premium' (Free is automatic when price is 0); pop = sort weight for "Most popular".
// demo = live preview URL; media = cover images (first is the card image).
// Items marked placeholder: true are not built yet: swap in real files, prices and previews before selling.
export const PRODUCTS = [
  { id: 'ember-restaurant', video: '/media/store/ember-restaurant.mp4', title: 'Ember & Salt Restaurant Theme', cat: 'themes', price: 9.99, badge: 'New', pop: 95, added: '2026-11-26', version: '1.0',
    seo: 'Ember & Salt: Restaurant Website Theme with Interactive Menu, Ordering & Table Booking',
    summary: 'Turn your menu into orders. Interactive menu, live basket and table booking, ready to launch in an afternoon.',
    about: 'A warm, modern website for restaurants, cafés and cloud kitchens. Guests filter the menu by category and diet, open any dish to pick add-ons, build an order with a live basket, then choose delivery or pick-up and watch a live order tracker. A table booking form handles day, time, guests and seating. Every dish illustration is drawn in code, so it stays sharp and swaps easily for your own photos. Desktop and mobile designs come Figma-ready as SVG and PNG, so your designer can bring them into Figma and adjust the look before you launch.',
    demo: '/demo/restaurant/', media: ['/media/store/ember-restaurant-1.webp', '/media/store/ember-restaurant-2.webp', '/media/store/ember-restaurant-3.webp', '/media/store/ember-restaurant-4.webp'],
    tags: ['Restaurant', 'Café', 'Food', 'Ordering', 'Booking', 'Animated'], formats: ['HTML', 'CSS', 'Vanilla JS', 'Figma-ready'], compatibility: 'Any web host (HTML, CSS, Vanilla JS), Figma-ready',
    features: ['Figma-ready desktop and mobile designs (SVG + PNG)', 'Menu tabs, search and dietary filters', 'Dish details with add-ons and quantity', 'Live basket, delivery or pick-up, order tracker', 'Table booking with day, time, guests and seating', 'Animated ember hero with pointer parallax', 'Setup guide and free updates'],
    notes: ['Menu lives in one simple file you can edit', 'Respects reduced-motion settings', 'Connect ordering to WhatsApp or your POS'] },
  { id: 'atlas-travel', video: '/media/store/atlas-travel-v2.mp4', title: 'Atlas Travel & Visa Theme', cat: 'themes', price: 9.99, badge: 'New', pop: 92, added: '2026-11-26', version: '1.0',
    seo: 'Atlas: Travel & Visa Agency Website Theme with Interactive 3D Globe',
    summary: 'Make visitors want to fly. A spinning 3D globe that turns browsers into travel and visa enquiries.',
    about: 'A premium website for travel agencies and visa consultants. The hero is a 3D dotted globe you can spin, with flight paths from your city to every destination. Visitors pick their passport and destination to see visa type, processing time and price, browse destination cards that tilt in 3D, explore visa types, tick off a document checklist and request a call back. Desktop and mobile designs come Figma-ready as SVG and PNG, so your designer can bring them into Figma and adjust the look before you launch.',
    demo: '/demo/travel/', media: ['/media/store/atlas-travel-v2-1.webp', '/media/store/atlas-travel-v2-2.webp', '/media/store/atlas-travel-v2-3.webp', '/media/store/atlas-travel-v2-4.webp'],
    tags: ['Travel', 'Visa', 'Agency', '3D', 'Globe', 'Lead generation'], formats: ['HTML', 'CSS', 'Vanilla JS', 'Figma-ready'], compatibility: 'Any web host (HTML, CSS, Vanilla JS, Three.js), Figma-ready',
    features: ['Figma-ready desktop and mobile designs (SVG + PNG)', 'Clay-style 3D globe (Three.js) with landmarks, clouds and flight routes', 'Visa checker by passport and destination', '3D tilt destination cards', 'Visa types, document checklist with progress ring', 'Scroll-linked "how it works" steps', 'Setup guide and free updates'],
    notes: ['No WebGL or libraries needed: runs on any modern browser', 'Destinations and visa details in one editable file', 'Respects reduced-motion settings'] },
  { id: 'haven-estates', video: '/media/store/haven-estates.mp4', title: 'Haven Estates Real Estate Theme', cat: 'themes', price: 9.99, badge: 'New', pop: 97, added: '2026-12-04', version: '1.0',
    seo: 'Haven Estates: Real Estate Agency Website Theme with 3D Property Cards, Floor Picker & Mortgage Calculator',
    summary: 'Sell the view before it\'s built. 3D property cards, a floor picker and a mortgage calculator.',
    about: 'A calm, editorial website for property agencies, developers and brokers. Listings sit on 3D cards that tilt with the cursor, with a save heart and quick specs. An interactive tower lets buyers pick a floor, open its plan and check each unit\'s size, price and status. Filters for buy, rent and off-plan re-order the grid smoothly, and every property page has a gallery with lightbox, a day-and-night photo slider, a mortgage calculator and a sticky agent card. All listings, areas and agents live in one data file.',
    demo: '/demo/haven-estates/', media: ['/media/store/haven-estates-1.webp', '/media/store/haven-estates-2.webp', '/media/store/haven-estates-3.webp', '/media/store/haven-estates-4.webp'],
    tags: ['Real Estate', 'Property', 'Agency', 'Off-plan', 'Animated', '3D'], formats: ['HTML', 'CSS', 'Vanilla JS'], compatibility: 'Any web host (HTML, CSS, Vanilla JS)',
    features: ['5 pages: home, listings, property, contact, 404', '3D property cards with tilt, sheen and save', 'Floor Picker: tower, floor plans and unit status', 'Buy / Rent / Off-plan filters with smooth re-ordering', 'Mortgage calculator with live monthly payment', 'Day-and-night image compare slider', 'Interactive area map with average prices', 'Listings, areas and agents in one data file', 'Setup guide and free updates'],
    notes: ['Includes demo photography (AI-generated): swap in your own listing photos', 'Smooth scroll and motion via GSAP and Lenis; respects reduced-motion', 'Forms validate and show success; connect them to your CRM or email'] },
  { id: 'velo-drive', video: '/media/store/velo-drive.mp4', title: 'Velo Drive Car Rental Theme', cat: 'themes', price: 9.99, badge: 'New', pop: 96, added: '2026-12-04', version: '1.0',
    seo: 'Velo Drive: Car Rental Website Theme with Animated Fleet, Booking Flow & Price Calculator',
    summary: 'Bookings in four taps. Drive-in cars, a draggable fleet and a booking flow customers actually finish.',
    about: 'A sleek website for car rental companies, chauffeur services and dealers. Cars drive into the hero with wheels that spin in sync, and switching category slides the next car in. Visitors drag through the whole fleet, filter by category, price, seats and fuel, and open any car to change its colour, rotate its angle and see the total for their dates and extras. A four-step booking flow (dates, car, extras, details) ends with a confirmation, and every car, price and branch lives in one fleet file.',
    demo: '/demo/velo-drive/', media: ['/media/store/velo-drive-1.webp', '/media/store/velo-drive-2.webp', '/media/store/velo-drive-3.webp', '/media/store/velo-drive-4.webp'],
    tags: ['Car Rental', 'Automotive', 'Chauffeur', 'Booking', 'Animated'], formats: ['HTML', 'CSS', 'Vanilla JS'], compatibility: 'Any web host (HTML, CSS, Vanilla JS)',
    features: ['6 pages: home, fleet, car, booking, contact, 404', 'Drive-in hero car with spinning wheels', 'Category switcher and inertia-drag fleet carousel', 'Fleet filters, sort and grid/list view', 'Car page: colour swap, drag-to-rotate angles, price calculator', '4-step booking flow with live summary', 'Daily, weekly, monthly and chauffeur plans', 'Every car and price in one fleet file', 'Setup guide and free updates'],
    notes: ['Includes demo car images (AI-generated, unbadged): swap in photos of your own fleet', 'Smooth motion via GSAP and Lenis; respects reduced-motion', 'Booking is front-end only; connect it to your system or WhatsApp'] },
  { id: 'bite-food-app', video: '/media/store/bite-app.mp4', title: 'bite. Food Ordering App Theme', cat: 'apps', price: 9.99, badge: 'New', pop: 90, added: '2026-12-03', version: '1.0',
    seo: 'bite.: Food Delivery & Ordering Mobile App Theme with Rider Tracking (HTML, CSS, JS)',
    summary: 'Your own delivery app, without the agency bill. Browse, customise, check out and track the rider.',
    about: 'A complete food delivery app for restaurants and cloud kitchens, built as working screens you can tap through. Customers browse restaurants, search, open a menu, customise dishes with extras, build a basket and check out, then watch the rider arrive on a live tracker. Orders and profile tabs are included. It looks and feels like a native iOS and Android app, so you can use it as the front end of your own app, a clickable prototype for investors, or the starting point for a real build.',
    demo: '/demo/app-food/', media: ['/media/store/bite-app-1.webp'],
    tags: ['Food', 'Delivery', 'Restaurant', 'Ordering', 'Mobile app', 'Animated'], formats: ['HTML', 'CSS', 'Vanilla JS'], compatibility: 'Any web host (HTML, CSS, Vanilla JS); ready to wrap for iOS and Android',
    features: ['Home, search, orders and profile tabs', 'Restaurant pages with menus', 'Dish customiser with extras and quantity', 'Live basket and checkout', 'Animated rider tracking', 'Restaurants and dishes in one editable file', 'Setup guide and free updates'],
    notes: ['Works in any modern mobile browser', 'Respects reduced-motion settings', 'Want it as a real app? We can build it for you'] },
  { id: 'grit-fit-app', video: '/media/store/grit-fit-app.mp4', title: 'GRIT Fit Fitness Tracker App Theme', cat: 'apps', price: 9.99, badge: 'New', pop: 90, added: '2026-12-08', version: '1.0',
    seo: 'GRIT Fit: Fitness Tracker & Workout App Theme for iOS and Android (Expo, React Native, TypeScript)',
    summary: 'Launch a fitness app people want to open every day. Rings, live workouts and progress, ready for iOS and Android.',
    about: 'A premium fitness tracker app with a soft 3D look that stands out in any app store. Members see their day at a glance with 3D activity rings, log sets and reps, run a live workout with set, rest and session timers, track water with a liquid hydration cup, and follow their progress through charts, goals and badges. Onboarding, sign in, sign up, notifications, profile and settings are all designed and built. It is real Expo and React Native code in TypeScript, so you can run it on your phone in minutes, connect Apple HealthKit, Health Connect or your own API, and publish to the App Store and Google Play. Gyms, personal trainers, coaches and studios get their own branded app without paying an agency to design one from scratch.',
    demo: '/demo/app-fitness/', media: ['/media/store/grit-fit-app-1.webp', '/media/store/grit-fit-app-2.webp', '/media/store/grit-fit-app-3.webp', '/media/store/grit-fit-app-4.webp', '/media/store/grit-fit-app-5.webp'],
    tags: ['Fitness', 'Workout', 'Health', 'Gym', 'Mobile app', 'Soft 3D'], formats: ['Expo', 'React Native', 'TypeScript', 'Figma-ready SVG'], compatibility: 'Expo SDK 52 and React Native 0.76 for iOS and Android. Runs in Expo Go; build for the stores with Expo EAS.',
    features: ['18 designed screens across 22 routes', 'Home, Activity, Workout, Progress and Profile tabs', 'Live workout session with set, rest and session timers', '3D activity rings, charts and heart-rate graph', 'Liquid hydration tracker, goals and achievement badges', 'Onboarding, sign in, sign up and settings', 'Colours, fonts and demo data in one place each', 'Figma-ready SVG and PNG screens, setup guides and free updates'],
    notes: ['Clickable browser preview included', 'Plug in Apple HealthKit, Health Connect or your own API', 'Want it built and published for you? We can do that too'] },
  { id: 'rishta-matrimony-app', title: 'Rishta Matrimony & Marriage Proposal App Theme', cat: 'apps', price: 49.99, badge: 'New', pop: 92, added: '2026-12-16', version: '1.0',
    seo: 'Rishta: Matrimony & Marriage Proposal App Theme with Proposals, Privacy Controls and Premium Plans (HTML, CSS, JS)',
    summary: 'Launch your own matrimony app for any faith or community. Profiles, matches, proposals, private chat and premium plans.',
    about: 'A family-first matrimony app for communities worldwide, built as working screens you can tap through. Members or parents sign up, pass the 18+ check and build a detailed profile in six steps. They browse daily matches, search with filters, send proposals and accept or decline the ones they receive. Photos, contact details and chat open up only after a proposal is accepted, and members can blur photos, block, report or delete their account. Free accounts get a daily proposal limit, and premium plans (3, 6 or 12 months) unlock unlimited proposals, advanced filters, who viewed you and boosts. Switch between four editions (global, Muslim, Christian and Hindu), or set your own name, colour, currency and free limit. The clean, modern look with thin type takes your brand colour in one place.',
    demo: '/demo/app-matrimony/', media: ['/media/store/rishta-matrimony-app-2.webp', '/media/store/rishta-matrimony-app-1.webp', '/media/store/rishta-matrimony-app-3.webp'],
    tags: ['Matrimony', 'Marriage', 'Dating', 'Community', 'Mobile app', 'Animated'], formats: ['HTML', 'CSS', 'Vanilla JS'], compatibility: 'Any web host (HTML, CSS, Vanilla JS); ready to wrap for iOS and Android',
    features: ['Sign up with phone code and 18+ check, for yourself or a family member', '6-step profile builder', 'Daily matches carousel, search and filters', 'Proposals with a daily free limit, received, sent and accepted tabs', 'Chat opens only after a proposal is accepted', 'Photo privacy, blur, block, report and delete account', 'Premium paywall with 3, 6 and 12 month plans, who viewed you and boost', '4 ready editions plus your own name, colour and currency', '20 sample profiles and AI-generated photos', 'Setup guide and free updates'],
    notes: ['Front end only: sample data is kept in the browser. Connect your own backend and payments', 'Demo photos are AI-generated: swap in your members', 'Want it built as a real iOS and Android app with an admin dashboard? We can do that'] },
  { id: 'lacquerie-nail-salon', title: 'Lacquerie Nail Salon Theme', media: ['/media/store/lacquerie-1.webp', '/media/store/lacquerie-2.webp', '/media/store/lacquerie-3.webp', '/media/store/lacquerie-4.webp'], cat: 'themes', price: 9.99, badge: 'New', pop: 90, added: '2026-12-06', version: '1.0',
    demo: '/demo/lacquerie-nail-salon/',
    seo: 'Lacquerie: Nail Salon Website Theme with Colour-Changing Hand, 3D Bottle & Set Builder',
    summary: 'Let clients try the colour before they book. A colour-changing hand, a 3D bottle and a nail set builder.',
    about: 'A calm, editorial one-page website for nail salons and beauty studios. A photographed hand takes the shade a visitor picks and changes pose as they scroll, and the whole page follows the colour. A 3D bottle, a set builder, menu, gallery, team, memberships and a booking widget sit on one scroll story. Services, prices, stylists and time slots live in one data file.',
    tags: ['Beauty', 'Nail Salon', 'Booking', 'Scroll Story', 'Animated', '3D'], formats: ['HTML', 'CSS', 'Vanilla JS'], compatibility: 'Any web host (HTML, CSS, Vanilla JS). Three.js and Lenis load from a CDN.',
    features: ['One-page site: menu, builder, gallery, team, memberships, booking, reviews', 'Colour-changing hand with Gloss, Matte and Chrome finishes', '3D bottle with a flat fallback', 'Nail set builder and booking ticket that follow the shade', 'Services, prices, stylists and times in one data file', 'Reduced-motion support and lazy-loaded images', 'Setup guide and free updates'],
    notes: ['Booking is front-end only: connect your own calendar or form endpoint', 'Reviews and team names are sample content: replace them', 'Brand name is a placeholder: rename it in index.html and the README steps'] },
  { id: 'nexus-saas-theme', title: 'Nexus SaaS Dashboard Theme', media: ['/media/store/nexus-saas-theme-1.webp'], cat: 'themes', price: 39, placeholder: true, pop: 75, added: '2026-12-08', version: '1.0',
    seo: 'Nexus: Dark SaaS Dashboard Theme with Charts, Customers and Reports (HTML)',
    summary: 'Start from a finished SaaS dashboard, not a blank screen. Frosted glass panels, live-feeling charts and a customer table, ready for your data.',
    about: 'Nexus is a complete SaaS dashboard in one HTML file. A frosted-glass sidebar leads to KPI cards with sparklines, interactive revenue charts, a searchable customer table with a detail panel, an activity timeline, reports, notifications, account, billing and preferences pages. Light and dark themes, a collapsible sidebar and a mobile drawer are built in. All data is sample data in one object, so you connect your own API and keep the design.',
    demo: '/demo/nexus-saas/', tags: ['SaaS', 'Dashboard', 'Admin', 'Charts', 'Dark', 'Light'], formats: ['HTML', 'CSS', 'Vanilla JS'], compatibility: 'Any static host or web server. No build step. Fonts load from Google Fonts.',
    features: ['Overview with KPI cards, sparklines and a day selector', 'Line, area and bar charts with range and series toggles', 'Customer table with search, filters, sorting, pagination and a detail panel', 'Activity timeline, notifications and reports', 'Account, security, billing and preferences pages', 'Light and dark themes, accent colour and density', 'Collapsible sidebar, mobile drawer and search shortcut', 'Sample data in one object, ready to swap for your API'],
    notes: ['Live demo is the full dashboard, with no sign-in needed', 'Connect your API by replacing the sample data object', 'Want it wired to your product? We can build that for you'] },
  { id: 'grit-ui-bundle', title: 'GRIT UI Bundle', cat: 'ui', price: 19, monthly: true, days: 30, badge: 'Monthly access', pop: 99, added: '2026-11-27', version: '1.0',
    seo: `GRIT UI Bundle: ${UI_ELEMENT_COUNT}+ Interactive & 3D UI Elements for Any Business, with GSAP Scroll Effects (HTML, CSS, JS)`,
    summary: `${UI_ELEMENT_COUNT} interactions your competitors don\'t have. The whole UI library for $19 per 30 days, every platform, Figma-ready, new elements included.`,
    about: 'All interactive elements from the GRIT UI library in one purchase: a shredder delete button, paper-plane send, gold price calculator, floor & view picker, delivery tracker, desert safari picker, tear-off tickets, 3D property cards, booking pickers, calculators, loaders and GSAP + Lenis scroll effects, grouped by industry. Every element is ready for every major platform: a working HTML page, a paste-in block for WordPress, Webflow, Shopify, Wix, Framer and Squarespace, a Web Component for any framework, and ready-made React / Next.js and Vue / Nuxt components. Each one is also Figma-ready: an SVG you can drop into Figma as editable layers, plus a 2x PNG, so designers can work with it too. Photos and libraries are included, so nothing depends on our servers. $19 unlocks the whole library for 30 days: download anything, including every new element we add while your access is active. Renew every 30 days to keep downloading new additions. Everything you download while active keeps its full commercial licence for projects you start in that time.',
    demo: '/market/ui-elements/', media: ['/media/store/grit-ui-library-1.webp'], video: '/media/store/grit-ui-library.mp4',
    tags: ['3D', 'Buttons', 'Cards', 'Booking', 'Scroll animation', 'Pointer physics', 'Gold', 'Real estate', 'Tourism'], formats: ['HTML', 'CSS', 'Vanilla JS', 'Web Component', 'React', 'Vue', 'Figma-ready', 'GSAP'], compatibility: 'HTML, React, Next.js, Vue, Nuxt, Svelte, Angular, Astro, WordPress, Webflow, Shopify, Wix, Framer and Squarespace; Figma-ready',
    features: [`All ${UI_ELEMENT_COUNT}+ elements, plus every new one added while your access is active`, 'Grouped by industry: gold, property, tourism, delivery, events and more', 'GSAP + Lenis scroll & motion set', 'Ready for HTML, React, Next.js, Vue, WordPress, Webflow, Shopify and more', 'Figma-ready: SVG + 2x PNG for every element', 'Photos and libraries included: works offline', 'Full commercial rights', 'Free updates'] },
  { id: 'portal-starter', title: 'Client Portal Starter', media: ['/media/store/portal-starter-1.webp'], cat: 'files', price: 69, placeholder: true, pop: 55, added: '2026-09-10',
    seo: 'Client Portal Starter: React Dashboard with Login, Billing & Files',
    summary: 'Skip the first month of setup. Login, billing and files already built into a client dashboard.', compatibility: 'React, TypeScript, Tailwind CSS',
    tags: ['Dashboard', 'SaaS', 'Auth', 'Billing'], formats: ['React', 'TypeScript', 'Tailwind'],
    features: ['Login and account screens', 'Billing and invoice tables', 'File upload area', 'Clean, commented code'] },
  { id: 'starter-prompts', title: 'Starter Prompt Pack', media: ['/media/store/starter-prompts-1.webp'], cat: 'prompts', price: 0, pop: 70, added: '2026-09-28',
    seo: 'Free AI Prompt Pack: Image, Video & Copy Prompts',
    summary: 'Free prompts for images, video and copy.', compatibility: 'Any AI image or text tool',
    tags: ['Image', 'Video', 'Copywriting', 'Beginner'], formats: ['PDF', 'Text'],
    features: ['Copy-paste prompts', 'Image, video and copy', 'Examples included', 'Free with a GRIT account'] },
  ...SKILL_PRODUCTS,
  ...WORKFLOW_PRODUCTS,
  ...STUDIO_PRODUCTS,
];

// GRIT Tools: our own software (GRIT Ventures). Each gets a page at /products/{slug}/.
// ways = how people get it: 'Download' (runs on your computer) and/or 'Subscribe' (we host it).
// "Build this for me" on every website and app theme: goes to the fixed-price build packages for its kind.
export const buildForMeUrl = p => p.cat === 'apps' ? '/services/mobile-apps/#packages' : p.cat === 'themes' ? '/services/websites/#packages' : '';

export const TOOLS = [
  { slug: 'grit-ai-office', icon: 'i-office', name: 'GRIT AI Office', label: 'Flagship', flagship: true, status: 'Free 7-day trial',
    seoTitle: 'GRIT AI Office: your own AI office, fully staffed | GRIT', seoDesc: 'A desktop office of AI teammates that research, write, make videos, find leads and draft outreach on your own computer. Free 7-day trial, Mac and Windows.',
    shots: ['office', 'spy', 'outreach', 'video'].map(n => `/media/products/grit-ai-office/${n}.webp`),
    line: 'Your own AI office, fully staffed.',
    title: 'Your own AI office. Running on your computer.',
    tagline: 'A virtual office of specialist AI teammates on your computer: research, writing, videos, leads, outreach emails, competitor watch and a daily brief. Hire new ones by describing the job.',
    ways: ['Download', 'Subscribe'],
    waysNote: 'Download it to run privately on your own computer, or subscribe to the cloud version if your computer isn\'t powerful enough.',
    features: [
      ['i-user', 'New hire, no code', 'Describe any job in plain words and an agent is created for it.'],
      ['i-auto', 'A team that works together', 'Agents share tasks, check each other and hold meetings.'],
      ['i-file', 'Real files, in your folders', 'Briefs, scripts, Word and Excel files, saved where you want them.'],
      ['i-tools', 'Runs on a schedule', 'Set the office hours. Your team works while you\'re away.'],
      ['i-lock', 'Private and local', 'Runs on open-source models on your computer. Your files stay with you.'],
      ['i-prompt', 'Chat with your office', 'Ask your assistant what the team did and give it new jobs.'],
      ['i-mail', 'Outreach you send', 'Personal emails and follow-ups to your leads, opened in your own email for you to send.'],
      ['i-search', 'Competitor watch', 'Daily checks on competitors\' websites and YouTube, with ideas for you.'],
    ],
    idealFor: 'Creators, founders and small teams who want content, research, leads and outreach done every day without paying per message.' },
  { slug: 'nyra', icon: 'i-voice', name: 'NYRA', label: 'AI receptionist', status: 'Pilot', media: '/media/products/nyra/overview.webp',
    seoTitle: 'NYRA: AI receptionist for calls and WhatsApp | GRIT', seoDesc: 'NYRA answers calls and WhatsApp messages, books appointments and passes on the important ones, day and night. An AI receptionist for service businesses.',
    shots: ['overview', 'live', 'bookings', 'whatsapp'].map(n => `/media/products/nyra/${n}.webp`),
    line: 'Answers calls and books appointments, 24/7.',
    title: 'NYRA answers when you can\'t.',
    tagline: 'An AI receptionist that answers calls and WhatsApp messages, books appointments and passes on the important ones, day and night.',
    ways: ['Subscribe'],
    waysNote: 'A monthly subscription. We set it up with your services, hours and booking calendar.',
    features: [
      ['i-phone', 'Answers every call', 'No missed calls, even after hours.'],
      ['i-social', 'WhatsApp too', 'Replies to messages with the same knowledge.'],
      ['i-file', 'Books appointments', 'Checks your calendar and confirms the slot.'],
      ['i-mail', 'Hands over the rest', 'Sends you a summary of anything that needs a person.'],
    ],
    idealFor: 'Clinics, salons, agencies, hotels and busy service businesses.' },
  { slug: 'grit-studio', icon: 'i-studio', name: 'Grit Studio', label: '44 desktop apps', status: 'Pay once, own forever', media: '/media/products/grit-studio/studio-all.webp',
    shots: ['/media/products/grit-studio/studio-all.webp'],
    line: '44 pro desktop apps for photo, video, 3D, office and AI.',
    title: 'Grit Studio: 44 pro apps you own.',
    tagline: 'Photo, video, 3D, office and AI apps for your computer. Pay once, keep them forever. No subscriptions.',
    ways: ['Download'],
    waysNote: 'Desktop installers, downloaded from your GRIT account.',
    features: [],
    idealFor: 'Creators, freelancers, studios and small businesses tired of paying rent on their tools.' },
  // Free web app, served by this site from public/prompter/ (open = where it lives; no waitlist, an Open button instead).
  { slug: 'grit-prompter', icon: 'i-film', name: 'Grit Prompter', label: 'Teleprompter app', status: 'Free', open: '/prompter/',
    seoTitle: 'Grit Prompter: free teleprompter app for your phone | GRIT', seoDesc: 'A free camera teleprompter for your phone. Paste your script, set the speed and record. Works offline, with no account and no uploads.',
    app: { category: 'MultimediaApplication', os: 'iOS, Android (web app)', price: 0 },
    shots: ['script', 'editor', 'settings'].map(n => `/media/products/grit-prompter/${n}.webp`),
    media: '/media/products/grit-prompter/script.webp',
    line: 'A free camera teleprompter for your phone.',
    title: 'Read your script. Look at the lens.',
    tagline: 'Paste your script and it scrolls over your camera picture while you record. Set the font, size and speed, mirror the text for a glass prompter, and save your takes to your phone. Works offline, with no account and no uploads.',
    ways: ['Phone app', 'Works offline'],
    waysNote: 'Opens in your phone\'s browser. Add it to your home screen and it works like an app, even without internet.',
    features: [
      ['i-prompt', 'Paste your script', 'Type or paste it in, and it scrolls over the live camera picture.'],
      ['i-tools', 'Font, size and speed', 'Set the text size, scroll speed and reading line the way you like.'],
      ['i-film', 'Record your take', 'Film with sound, up to 4K where your phone allows, and save it to your gallery.'],
      ['i-theme', 'Mirror text', 'Flip the script for a glass teleprompter rig.'],
      ['i-lock', 'No account, no uploads', 'Your script and your videos stay on your phone.'],
      ['i-down', 'Works offline', 'Add it to your home screen and it opens like an app, even without internet.'],
    ],
    // Save-as-app steps, shown right under the Open button.
    install: [
      ['iPhone', 'Open it in Safari, tap Share, then Add to Home Screen.'],
      ['Android', 'Open it in Chrome, tap the ⋮ menu, then Install app or Add to Home screen.'],
    ],
    installNote: 'Then open it from your home screen like any app, even offline. Allow the camera and mic the first time.',
    idealFor: 'Creators, coaches, founders and anyone who talks to camera for reels, YouTube, courses or ads.' },
  // Free Mac app, downloaded from its GitHub release (always the latest version; openLabel/openIcon/installTitle swap "Open" for a download).
  { slug: 'grit-film-studio', icon: 'i-film', name: 'GRIT Film Studio', label: 'Explainer video maker', status: 'Completely free', open: 'https://github.com/zahranzarook/GRIT-Film-Studio/releases/latest/download/GRIT-Film-Studio-mac.zip',
    seoTitle: 'GRIT Film Studio: free AI explainer video maker for Mac', seoDesc: 'Completely free Mac app: paste a script, pick one of 132 styles, and AI writes, voices and renders an explainer video. Use Claude, ChatGPT or free models.',
    app: { category: 'MultimediaApplication', os: 'macOS 11 or later', price: 0, version: '1.4.1', download: true },
    openLabel: 'Download for free', openIcon: 'i-down', installTitle: 'Set it up in 3 steps',
    shots: ['gallery', 'style', 'new', 'ready'].map(n => `/media/products/grit-film-studio/${n}.webp`),
    media: '/media/products/grit-film-studio/gallery.webp',
    line: 'Script in, finished explainer video out. Completely free.',
    title: 'Your script. 132 styles. A finished film. Free.',
    tagline: 'Paste a script or a topic, pick one of 132 video styles, and AI writes the scenes, records the voice, checks every frame and renders an MP4 on your Mac. Then ask for changes in plain words. GRIT Film Studio is completely free: no price, no account with us, no watermark.',
    ways: ['Download', 'Mac'],
    waysNote: 'Completely free to download and use. Connect Claude for the best films, or make videos at no cost with a free ChatGPT account or free open models.',
    features: [
      ['i-film', '132 video styles', 'Paper cut-outs, stick figures, 3D, maps, money charts, documentary and more, each with a live demo.'],
      ['i-prompt', 'Script or topic', 'Paste your own script, or give a topic and the AI writes one.'],
      ['i-voice', 'Voice included', 'Ten natural voices, timed to the scenes.'],
      ['i-search', 'Checks every frame', 'Overlapping or cut-off text is found and fixed before the render.'],
      ['i-auto', 'Ask for changes', 'Say what to change. Every version is kept.'],
      ['i-tools', 'Pick your AI', 'Claude (recommended), a free ChatGPT account, or free open models. A Usage tab shows what each video used.'],
    ],
    install: [
      ['Download', 'Unzip and drag GRIT Film Studio into Applications. The first time, macOS asks you to allow it: System Settings › Privacy & Security › Open Anyway.'],
      ['Install', 'Press Install. The app sets up everything it needs by itself, with no Terminal.'],
      ['Connect an AI', 'Sign in with Claude, or use a free ChatGPT account or free open models. Then pick a style and make your first video.'],
    ],
    installNote: 'Completely free, for Mac (macOS 11 or later). Your videos save to your Movies folder. Styles come from the open-source explainer-video engine (MIT).',
    idealFor: 'YouTubers, educators, founders and creators who want explainer videos for Shorts, Reels and YouTube without editing by hand.' },
];

// Plans: the Founder's Pass (Market), Noob to Nerd (Academy) and tool subscriptions. Each area prices on its own:
// the pass never includes Academy or Tools, and memberships never include the pass.
// kind 'monthly' = paid 30 days at a time (Ziina has no auto-renew yet), with a reminder email before it ends.
// (Older lifetime passes were kind 'pass'; the products they included stay owned.)
// soon: true = shown but not sold until switched on in Admin (catalog/{id}.live).
export const PLANS = [
  { id: 'founders-pass', kind: 'monthly', area: 'market', title: 'GRIT Founder\'s Pass', price: 49, days: 30,
    line: 'All of GRIT Market, unlimited, for 30 days.',
    worth: '150+',
    points: ['Unlimited downloads of everything in GRIT Market', 'Website themes, app themes, the UI Bundle, icons, 3D assets, AI skills and workflows', 'New themes, app themes, UI elements, 3D assets and AI skills added every month', 'Files you download keep their commercial licence', 'Stop any time'] },
  { id: 'noob-to-nerd', kind: 'monthly', area: 'academy', title: 'Noob to Nerd membership', price: 15, days: 30, allowance: { themes: 5, ui: 5 }, soon: true,
    line: 'Learn, build and grow with GRIT.',
    points: ['The full Noob to Nerd programme', 'All free Academy lessons', 'Progress tracking and student resources', '5 website themes + 5 UI kits to unlock every month'] },
];

// Software licences: one payment, a product key by email (made by workers/pay/src/licence.js).
// soon: true = not sold until "Selling" is switched on in Admin → Products (catalog/{id}.live); the price is set there too.
// Two licences after the free trial: Standard (the whole office) and Developer (adds developer mode, so your own AI agent can change the office).
export const LICENCES = [
  { id: 'grit-ai-office', kind: 'licence', area: 'tools', title: 'GRIT AI Office', plan: 'Standard', price: 49.99, edition: 'standard', maxMajor: 1, soon: true,
    line: 'Your own AI office on your computer. One payment, one product key.',
    points: ['The full office: departments, teams and every agent', 'Idea to finished video, on your computer', 'Free updates for every 1.x version', 'One key for one computer (move it any time)'] },
  { id: 'grit-ai-office-developer', kind: 'licence', area: 'tools', title: 'GRIT AI Office Developer', plan: 'Developer', price: 149.99, edition: 'developer', maxMajor: 1, soon: true,
    line: 'Everything in Standard, plus developer mode: your own AI coding agent can change the office.',
    points: ['Everything in Standard', 'Developer mode: connect your own AI coding agent', 'Your office\'s code to change, on your computer', 'Free updates for every 1.x version', 'One key for one computer (move it any time)'] },
];

// Paid Academy courses (one payment, lifetime access). Empty until the first course launches.
// { id, title, price, lessons, blurb }
export const COURSES = [
  { id: 'running-business-with-ai', title: 'Running a Business with AI', price: 9.99, lessons: 24,
    blurb: 'Find the AI opportunities in your business, keep it personal, and automate what should be automated.' },
];
