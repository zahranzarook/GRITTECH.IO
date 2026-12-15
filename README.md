# grittech.io

Website of GRIT Technologies FZE LLC. Static site built with Vite and Tailwind CSS (Matte Tactile design system, `mt-` components), hosted on Firebase Hosting.

## Develop
```bash
npm install
npm run dev      # local server
npm run build    # production build in dist/
```

## Deploy
- Every pull request gets a temporary preview link (GitHub Actions → Firebase preview channel).
- Merging to `main` deploys the live site.
- Requires the repository secret `FIREBASE_SERVICE_ACCOUNT` (Firebase service-account JSON).

## Service and store pages
- All service and store content lives in `src/data.js` (services, store categories, products, cover media).
- `scripts/build-pages.mjs` generates `/services/<slug>/` and `/store/<slug>/` and refreshes the homepage tiles. It runs automatically before `npm run dev` and `npm run build`; the generated folders are not committed.
- Cover images/videos: put the file in `public/media/` and set `media: '/media/<file>'` in `src/data.js`.
- Recent work items live in the `work` list in the homepage script.


## Member area (`/account`)
- Firebase Authentication (email + password, Google) and Firestore (lite client).
- Data: `users/{uid}` profile; `purchases`, `projects`, `enrollments` sub-collections are written only by GRIT (admin / Cloud Functions).
- Rules live in `firestore.rules` and publish automatically when they change on `main`.
- Local preview with sample data: `npm run dev`, then open `/account/?demo`.

## Insights dashboard (`/admin`)
- Opens only for a verified **@grittech.io** account (checked in the page and again in `firestore.rules`). `/admin/?demo` shows sample data.
- `src/track.js` counts visits without cookies or personal data: `stats/{YYYY-MM-DD}` (Dubai time) holds views, visitors, pages, time zones (shown as countries), sources and devices. Only counts on grittech.io / grittech-io.web.app, never on previews or localhost.
- Enquiries use one guided flow everywhere (`src/enquiry-flow.js`: homepage contact, Start a Project dialog, website and ads pages); it and the waitlist/notify forms save to `leads`. The flow's structured fields (path, details, budget, reply_via, …) need the current `firestore.rules`; until those are published, leads save with the core fields only. The dashboard merges members + leads into one email list with CSV export.
- After changing `firestore.rules`, publish them in the Firebase console (Firestore → Rules) before merging.

## Structure
- `index.html` — homepage markup and page script
- `account/index.html` + `src/account.js` — member sign-in and dashboard
- `src/firebase.js` — Firebase web config (public by design)
- `src/main.css` — Tailwind + Matte Tactile tokens and components
- `public/` — static files served as-is (favicon, later images and videos)

## AI Workflows (GRIT Market)
- Industry packs of n8n workflows. Packs, prices and the free pack: `src/ai-workflows.js`. Workflows: `workflows/packs/<id>.mjs` (built with `workflows/lib/n8n.mjs`).
- `node tools/build-workflows.mjs` zips every pack (and the complete collection) into `downloads/packages/`; `.github/workflows/product-files.yml` runs it on `main` and `tools/publish-files.mjs` attaches the zips.
- Verify in a real n8n before shipping: `N8N_DIR=<folder with n8n installed> node tools/verify-workflows.mjs` (writes `docs/ai-workflows-verification.md`).
- Covers: `NODE_PATH=$(npm root -g) node tools/ai-workflow-covers.mjs` (Playwright + sharp).
