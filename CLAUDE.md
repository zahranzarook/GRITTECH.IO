# grittech.io — CLAUDE.md

Website + store of GRIT Technologies FZE LLC (Vite + Tailwind, Matte Tactile `mt-` design system, Firebase Hosting; payments via the Ziina Cloudflare Worker in `workers/pay`). See README.md for structure and deploy.

## Working rules
- Surgical, scoped edits only: change exactly what was asked, leave everything else untouched.
- Every change (tools, assets, pages) goes into this repo so there is always a version.
- Store copy says "Figma-ready" (SVG + PNG); never promise Figma (.fig) files.
- Merging to `main` deploys the live site: work on a branch and open a PR (it gets a preview link); merge only when Zahran says so.
- SEO, AEO and GEO on every change (new products, removed products, copy edits, new pages): unique title of 65 characters or fewer, description of 70–160, one H1, canonical, og:image; structured data that matches the visible text (Product/Offer, SoftwareApplication, Service, FAQPage, BreadcrumbList); clear question-and-answer copy that AI answers can quote; llms.txt and the sitemap stay current; no links to removed pages. Run `npm run build` then `python3 tools/seo_audit.py` before opening the PR; it should report no issues.

## Model routing (harness)
The main session (Opus) plans, decides and does the hard work. Hand light work to cheaper agents in `.claude/agents/`:

| Agent | Model | Use for |
| --- | --- | --- |
| grunt | Haiku, low effort | find where things live, summarise files/logs, copy and text edits, new entries in `src/data.js`, renames, boilerplate that copies an existing pattern |
| checker | Haiku, low effort | run `npm run build`, `npm run test:pay`, `npm run test:academy` and report only the errors |
| builder | Opus, high effort | new themes / UI elements, refactors, hard bugs, `workers/pay`, `firestore.rules`, auth, anything ending in a deploy |

- Delegate a task to grunt only when it is small and clear; doing a 2-minute task directly is cheaper than briefing an agent.
- Never give grunt or checker payments, auth, security rules, builds-to-deploy or merges.
- After grunt edits, have checker run the build before calling it done.
