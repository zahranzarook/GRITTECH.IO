// Alternatives pages: /alternatives/ and /alternatives/<slug>/, built by scripts/alternatives-pages.mjs.
// Rules (from the SEO plan): claim GRIT replaces a tool only for the specific job it really does, list other good
// options too, and say when the other tool is the better choice. Other brands are named only to describe them,
// never with their logos. image = a GRIT picture for the page (needs a -800.webp copy), never another brand's. No competitor prices (they change); GRIT facts must match src/data.js and the product pages.
export const ALTERNATIVES_UPDATED = '2026-12-16';

export const ALTERNATIVES = [
  {
    slug: 'remove-background-without-photoshop',
    image: { src: '/media/alternatives/remove-background.webp', w: 1600, h: 450, alt: 'A logo on a white background, and the same logo after the free tool made the white transparent', caption: 'Made with the free tool: the white background on the left becomes transparent on the right (shown as a checkerboard).' },
    compareH2: 'How does the free tool compare with Photoshop?',
    tool: 'Photoshop',
    job: 'Remove a white background',
    title: 'Free Photoshop Alternative for White Backgrounds | GRIT',
    desc: 'Remove a white or plain background without Photoshop: free in your browser, no upload, no sign-up. When a free tool is enough, and when you still need an editor.',
    h1: 'A free Photoshop alternative for removing a white background',
    answer: 'For a logo, signature or product shot on a white or plain background, you do not need Photoshop. GRIT’s free Remove White Background tool makes that colour transparent in your browser and saves a PNG, with no upload and no sign-up. For busy or patterned backgrounds, an AI cut-out tool or a full photo editor is the better choice.',
    product: { name: 'Remove White Background', href: '/free-tools/remove-white-background/', cta: 'Remove a background free →', blurb: 'Free, in your browser. Pick the background colour, set the tolerance and soft edge, download a PNG.' },
    compare: {
      cols: ['GRIT Remove White Background', 'Photoshop'],
      rows: [
        ['Price', 'Free', 'Paid Adobe subscription'],
        ['Sign-up', 'None', 'Adobe account'],
        ['Where it runs', 'In your browser; the image is not uploaded', 'Desktop app or Adobe’s web version'],
        ['Best at', 'White or solid-colour backgrounds: logos, signatures, icons, studio product shots', 'Any background, hair and fine detail, plus full photo editing'],
        ['Learning curve', 'Three steps', 'A professional tool with many features'],
      ],
    },
    sections: [
      ['When is the free tool enough?', 'When the background is one plain colour. Logos on white, scanned signatures, icons and products shot on a studio backdrop come out clean. Tap the background to pick its colour, adjust the tolerance and soft edge, and download a transparent PNG.'],
      ['When should you use Photoshop or another tool instead?', 'When the background is a real scene, a pattern or a gradient, or the edge is hair or fur. The free tool removes colours close to the one you pick; it is not an AI cut-out. For those photos, an AI background remover or a full editor will do a cleaner job.'],
      ['What are the other good options?', 'GIMP is a free, open-source photo editor for Windows, Mac and Linux. Photopea is a free editor that runs in the browser and opens Photoshop files. AI background removers such as remove.bg handle busy photos automatically. Photoshop remains the most complete option if you edit photos every day.'],
    ],
    faq: [
      ['Is the GRIT background remover really free?', 'Yes. Every feature is free, with no sign-up, no limits and no watermark. It runs in your browser, so your image is not uploaded to GRIT or anyone else.'],
      ['Can it remove a background from a photo of a person?', 'Only if they stand against one plain colour, and even then hair may not come out cleanly. It is not an AI cut-out, so for portraits an AI background remover or a photo editor is the better choice.'],
      ['What file do I get?', 'A PNG with a transparent background, ready for a website, a presentation or a print design.'],
    ],
  },
  {
    slug: 'private-chatgpt-alternative',
    image: { src: '/media/products/grit-ai-office/office.webp', w: 1480, h: 1558, alt: 'GRIT AI Office: a 3D office where each AI teammate sits at a desk, with their teams listed below', caption: 'GRIT AI Office: each AI teammate has a desk in a 3D office on your computer.' },
    compareH2: 'How does GRIT AI Office compare with ChatGPT?',
    tool: 'ChatGPT',
    job: 'Run AI agents privately on your computer',
    title: 'Private ChatGPT Alternative That Runs Locally | GRIT',
    desc: 'GRIT AI Office runs a team of AI agents on your own Mac or Windows computer, on open-source models, with your files kept in your folders. How it compares with ChatGPT.',
    h1: 'A private ChatGPT alternative that runs on your computer',
    answer: 'If you want AI to work on your files without sending them to the cloud, GRIT AI Office runs a team of AI agents on your own Mac or Windows computer, using open-source models. They research, write, make videos and draft outreach on a schedule, and save real files in your folders. ChatGPT is still the stronger choice for the most capable models.',
    product: { name: 'GRIT AI Office', href: '/products/grit-ai-office/', cta: 'Try GRIT AI Office free →', blurb: 'Specialist AI teammates on your Mac or Windows computer. Free 7-day trial, then a one-time licence.' },
    compare: {
      cols: ['GRIT AI Office', 'ChatGPT'],
      rows: [
        ['Where the AI runs', 'On your computer, with open-source models', 'In OpenAI’s cloud'],
        ['Your files', 'Stay in your own folders', 'Uploaded to the service when you share them'],
        ['How you work', 'A team of agents with roles, schedules and shared tasks', 'A conversation you lead, plus agent features'],
        ['Pricing model', 'Free 7-day trial, then a one-time licence', 'Free tier and monthly subscriptions'],
        ['Model strength', 'Limited by your computer; 16 GB of memory is the sweet spot', 'Access to OpenAI’s most capable models'],
      ],
    },
    sections: [
      ['Who is a local AI office for?', 'Creators, founders and small teams who want content, research, leads and outreach done every day, keep their files private, and would rather not pay per message. You describe a job in plain words, an agent is created for it, and it works during the office hours you set.'],
      ['When is ChatGPT the better choice?', 'When you need the most capable model for hard reasoning, coding or analysis, when your computer is older or has little memory, or when you just want quick answers in a chat. Local models are smaller than the largest cloud models.'],
      ['What are the other good options?', 'Ollama and LM Studio are free apps that run open-source models on your computer; they are great for chatting with a local model but leave building agents and workflows to you. Claude and Gemini are strong cloud assistants. GRIT AI Office sits on top of local models and adds the team, the schedule and the finished files.'],
    ],
    faq: [
      ['Does GRIT AI Office work without the internet?', 'The AI models run on your computer, so your files and the AI’s work stay with you. Jobs that research the web, such as competitor watch, need a connection to reach those websites.'],
      ['Will my computer handle it?', 'It checks your machine on first launch and picks an AI model that fits. 16 GB of memory is the sweet spot; smaller computers get a lighter model. It runs on Mac (Apple chip or Intel) and Windows 10 or 11.'],
      ['Is it free?', 'There is a free 7-day trial. After that, the office needs a one-time licence, with free updates for every 1.x version.'],
    ],
  },
  {
    slug: 'wix-alternative',
    image: { src: '/media/website-themes-1.webp', w: 1376, h: 768, alt: 'A GRIT website theme shown on a desktop monitor and a laptop', caption: 'A GRIT website theme on desktop and laptop.' },
    compareH2: 'How do GRIT website themes compare with Wix?',
    tool: 'Wix',
    job: 'A business website without a monthly builder fee',
    title: 'Wix Alternative With No Monthly Builder Fee | GRIT',
    desc: 'Own your website’s code instead of renting a builder: GRIT HTML website themes from $9.99, paid once, or a custom site built for you. When Wix is still the better fit.',
    h1: 'A Wix alternative: a website you own, with no monthly builder fee',
    answer: 'If you want a business website without a monthly website-builder plan, start from a GRIT HTML website theme: you pay once, from $9.99, own the code and host it anywhere, including on free static hosting. If you would rather not edit code, GRIT can build the site for you. Wix is still the easier choice if you want to drag and drop every change yourself.',
    product: { name: 'GRIT website themes', href: '/market/website-themes/', cta: 'Browse website themes →', blurb: 'HTML, CSS and vanilla JS themes for restaurants, travel, real estate, car rental and salons. From $9.99, paid once.' },
    compare: {
      cols: ['GRIT HTML theme', 'Wix'],
      rows: [
        ['Pricing model', 'One payment, from $9.99', 'Free plan with Wix branding; paid plans for your own domain'],
        ['Who owns the site', 'You own the code', 'The site lives on Wix’s platform'],
        ['Hosting', 'Anywhere, including free static hosting', 'Hosted by Wix'],
        ['Editing', 'Edit HTML and CSS, or ask an AI coding tool', 'Drag-and-drop editor'],
        ['Speed', 'Plain HTML, CSS and vanilla JS: little to load', 'Depends on the template and apps added'],
      ],
    },
    sections: [
      ['How does an HTML theme replace a website builder?', 'A theme is a finished website made of plain files. You change the text, photos and colours, upload the folder to any host, and point your domain at it. There is no builder to keep paying for, and nothing locks the site to one company.'],
      ['When is Wix the better choice?', 'When you want to make every change yourself without touching code, need built-in tools such as an online store or bookings set up in minutes, and are happy to pay a monthly plan for that convenience.'],
      ['What are the other good options?', 'WordPress is free, open-source software with thousands of themes, but it needs hosting, updates and plugins kept up to date. Squarespace is a polished paid builder. Free static hosts such as GitHub Pages, Netlify and Cloudflare Pages can serve an HTML theme at no cost for most small sites.'],
      ['What if you don’t want to edit code at all?', 'GRIT builds websites for businesses as one-time packages, starting with Launch at $99, with domains and paid hosting billed separately. You own the finished site.'],
    ],
    faq: [
      ['Can I edit an HTML theme without being a developer?', 'Yes, for text and photos: they sit in plain HTML files you can open in any editor. For bigger changes, an AI coding tool can make them from a plain-English request, or GRIT can make them for you.'],
      ['Where do I host an HTML theme?', 'Anywhere that serves static files. Free static hosts such as GitHub Pages, Netlify and Cloudflare Pages suit most small business sites, or use the hosting you already have.'],
      ['Is an HTML website good for SEO?', 'Yes. Plain HTML loads fast and search engines read it directly. Add a clear title and description to each page and submit a sitemap in Google Search Console.'],
    ],
  },
];
