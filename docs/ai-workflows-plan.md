# AI Workflows: research, plan and what was built

Status: **built, waiting for Zahran's review**. Nothing is live until the PR is merged.

## 1. Research summary (December 2026)

Sources are linked at the end. Most market numbers online come from vendors or template sellers, so this summary uses them only for direction, never as claims on the site.

**What people use and buy**
- The free n8n template gallery is huge (over 11,000 community workflows), and AI is its most popular category. Free alone doesn't win. What sells is **curated, tested, industry-specific packs with a setup guide**.
- Paid formats seen: Etsy and Gumroad bundles ("13 AI automations for small business, lead follow-up, inbox, review replies, chatbot, illustrated setup guide"), vertical packs sold per industry (one seller has 33 verticals: bookkeeping, legal, healthcare, gyms, restaurants, YouTube, real estate), single premium templates on n8n's Creator Hub, and giant "3,500 templates" dumps of doubtful quality.
- On one template marketplace the most-copied items were an AI chatbot with human handoff and **AI email triage → CRM update**. Curated lists keep featuring lead enrichment, RAG chatbots and content pipelines.
- n8n's own forum asks the key question: *"Do people pay for templates, or only for someone to set them up?"* → buyers want things that **work on day one**. Hence the Settings node, the sample-data test run, and the "set it up for me" upsell to GRIT's AI & automation service.

**Which automations earn their keep (service businesses)**
Sources consistently rank, in this order:
1. **Missed-call text back** and **speed-to-lead** (reply to a form within a minute).
2. **Appointment reminders and no-show recovery.**
3. **Review requests** sent right after a good job (and only to happy customers).
4. **Re-engagement** of past customers and quiet leads.
Back-office wins: **data entry into a sheet or CRM**, **invoice/receipt extraction**, inbox triage. Surveys (SBE Council, Network Solutions) show most small businesses already use some AI or automation, and owners who automate many tasks report far more time saved than those who automate a few.

**Gaps in the market** (where we can stand out)
- Few packs for dental/clinics, home services, gyms or recruiting; most sellers are generic.
- Most templates assume you already know n8n: no single place to fill in settings, no test data, no local-AI option.
- Local/private AI is rarely offered, though clinics, law firms and accountants care about data leaving the building.

## 2. How we position it

> **Pick your industry. The workflow is already built.**
> Real estate? Import the pack into n8n, add your details, connect your accounts, and your lead replies, reminders and follow-ups are running. No building from scratch.

Honest version of "just put it in n8n and it's done": the automation logic, prompts and test data are finished; the buyer still connects their own accounts (Google, Twilio, their AI key), which takes minutes per account and is explained step by step. We say that on the page and offer done-for-you setup. No invented "save X hours / $Y" claims: we don't have our own data, and the copy rules forbid made-up stats.

## 3. What's in the product

**12 industry packs, 74 workflows** (names live in `src/ai-workflows.js`):

| Pack | Workflows |
| --- | --- |
| Real Estate (pilot) | Instant lead reply and scoring · Missed-call text back · Listing copy writer · Viewing reminders · New listing buyer match · Weekly seller update · Lead follow-up sequence |
| Home Services & Trades | Missed-call text back · Quote request to estimate draft · Job reminders · Review request after the job · Quote follow-up chaser · Seasonal service reminders |
| Clinics & Dental* | Appointment reminders with confirm or cancel · No-show follow-up · New patient intake · Post-visit review request · Recall reminders · Front-desk inbox triage |
| Restaurants & Cafés | Booking confirmation and reminder · Review reply drafts · Catering and event enquiry reply · Daily sales and bookings digest · Weekly menu social posts · Supplier order reminder |
| Salons, Spas & Fitness Studios | Appointment reminders · No-show and late-cancel follow-up · Rebooking nudge · Birthday offer · Review request · New member welcome sequence · Win-back for inactive clients |
| Ecommerce & Retail | New order alert and order log · Abandoned cart recovery · Low-stock alert · Product description writer · Review sentiment and reply drafts · Support inbox triage |
| Marketing & Agencies | Lead capture and scoring · Monthly client report summary · Blog to social posts · Competitor page change monitor · SEO title and description writer · New client onboarding |
| Content Creators (free) | New video repurposer · Content idea bank · Sponsor enquiry triage · Podcast show notes · Weekly newsletter draft · Content calendar reminders |
| Finance & Accounting* | Invoice and receipt extraction · Overdue invoice reminders · Bank transaction categorisation · Expense approval · Month-end close checklist · Weekly cash snapshot |
| Legal & Compliance* | Contract intake summary · Contract renewal reminders · Client intake and matter sheet · Document request chaser · Regulatory news digest · NDA request to draft |
| Recruiting & HR* | CV screening and shortlist · Interview reminders · Candidate status emails · New hire onboarding checklist · Leave request approval · Job post writer |
| Travel & Tourism | Enquiry to itinerary draft · Booking confirmation pack · Pre-trip reminders · Post-trip review request · Supplier quote comparison · Travel FAQ inbox replies |

\* Carries the one-line "Not professional advice" note. AI never makes the final call (CV screening suggests, a person decides; no clinical decisions).

**Every workflow ships with**
- `workflow.json` (OpenAI; swap in Claude or Gemini by replacing one model node) and `workflow-local-ollama.json` (local model, nothing leaves the machine).
- A **Settings** node: every sheet ID, email, number and option in one place.
- A **Test with sample data** trigger, so it runs before anything real is connected.
- A "Start here" sticky note on the canvas, a README (accounts, setup, test run), `sample-input.json`, and `diagram.svg` drawn from the workflow itself.
- Sheet templates (CSV per tab) where a pack shares a Google Sheet.
- **No credentials or keys**, enforced by the build (it fails on anything that looks like a key or a non-example email).

**Make.com:** not included. We can't verify Make blueprints here, so the listing no longer promises Make or Python.

## 4. Pricing (set by Zahran, same model as AI Skills)
| Item | Price |
| --- | --- |
| Each industry pack | **$4.99** |
| Complete collection (all 12 packs) | **$19.99** (shown against $59.88, the 12 packs bought one by one). Keeps the old listing's URL (`/market/ai-workflows/agentic-blueprints/`). |
| Free | **Content Creators** and **Ecommerce & Retail**, free with a GRIT account (like the two free AI Skills sets) |

Change `PACK_PRICE`, `WORKFLOW_BUNDLE` and `FREE_PACK_IDS` in `src/ai-workflows.js`; live prices can also be overridden in Admin as usual.

## 5. How it's built (same pattern as AI Skills)
- `src/ai-workflows.js`: packs, prices, free pack, products (imported by `src/data.js`).
- `workflows/lib/n8n.mjs`: a small builder that writes n8n JSON (one source → OpenAI + Ollama files).
- `workflows/packs/<id>.mjs`: the workflows.
- `tools/build-workflows.mjs`: checks and zips every pack to `downloads/packages/ai-workflows-<id>-v1.0.zip` and the bundle to `agentic-blueprints-v1.0.zip`.
- `tools/verify-workflows.mjs`: parameter check against n8n's own node definitions, `n8n import:workflow` of every shipped file, and `n8n execute` of every workflow with mocked accounts. Report: `docs/ai-workflows-verification.md`.
- `scripts/ai-workflows-page.mjs`: the /market/ai-workflows/ landing page. `tools/ai-workflow-covers.mjs`: covers drawn in code. `src/product-seo.js`: search copy for every pack.
- Delivery: `.github/workflows/product-files.yml` now builds the packs, and `tools/publish-files.mjs` uploads the zips to R2 and attaches them on merge. Until a pack's zip is attached it stays "coming soon" at checkout.

## Sources
- [Best n8n Templates to Sell in 2026 (AFFStudio)](https://affstudio.org/2026/06/17/best-n8n-templates-to-sell-in-2026-15-automation-ideas-that-businesses-actually-pay-for/)
- [Best n8n Templates 2026 (Goodspeed)](https://goodspeed.studio/blog/n8n-templates) · [ConnectSafely](https://connectsafely.ai/articles/n8n-templates-workflow-automation-examples) · [n8nplace](https://n8nplace.com/)
- [Etsy: n8n bundle, 13 AI automations for small business](https://www.etsy.com/listing/4588826302/n8n-workflow-templates-bundle-13-ai)
- [n8n community: 33 automation packs for business verticals](https://community.n8n.io/t/33-n8n-automation-packs-for-specific-business-verticals-free-sample-workflows-included/300418)
- [n8n community: do people pay for templates?](https://community.n8n.io/t/do-people-actually-pay-for-n8n-templates-or-only-for-someone-to-set-them-up/326627)
- [Intuz: n8n templates and use cases](https://www.intuz.com/blog/best-n8n-workflow-templates/)
- [Network Solutions small business AI survey](https://www.networksolutions.com/blog/small-business-ai-usage-survey/) · [Futurelume: small business automation 2026](https://futurelume.net/automation/business-automation/small-business-automation-in-2026-58-are-already-in-heres-what-theyre-actually-automating/)
- [GoHighLevel: missed calls to appointments](https://www.gohighlevel.com/post/turn-missed-calls-into-booked-appointments-automatically) · [Make: automation for home service businesses](https://www.make.com/en/how-to-guides/essential-automation-for-home-service-business-make-quo) · [RaftLabs: home service lead follow-up](https://www.raftlabs.com/blog/automate-follow-up-home-service-leads)
- [DEV: n8n for restaurants](https://dev.to/flowkithq/n8n-for-restaurants-hospitality-5-automations-that-slash-no-shows-and-boost-revenue-free-3j52)

## 6. What the verification does not cover
See `docs/ai-workflows-verification.md` for the per-workflow table (74 of 74 pass; 148 of 148 files import).
- Nothing was run against real Google, Twilio, Slack, Telegram, Shopify or AI accounts. Those nodes are mocked, but every recipient, subject and message template in them is evaluated for real during the test run.
- Branches that need a real file are not executed: reading a PDF attached to an email (Finance invoice extraction) and downloading a CSV from Google Drive (Finance bank categorisation). Their Code nodes were syntax-checked. The Legal contract and Recruiting CV flows ship a real sample PDF, and the PDF reader was run on it.
- Gmail "Approve / Decline" buttons (leave and expense approval) only work when the buyer's n8n can be reached from the internet. The setup guides say so.
- Shopify order lookup uses the REST `orders.json?name=` filter. Its parameters pass n8n's checks, but it hasn't been tried on a live store.
- Ollama versions were imported and checked, not run with a real local model. Real model replies replace the mocks, and `parseAi` falls back to safe defaults if a reply isn't valid JSON.
- Example sheet rows with dates are generated on the build date, so test instructions tell buyers which dates to move.
