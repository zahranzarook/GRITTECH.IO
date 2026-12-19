---
title: "Astro 7.5 is out: we moved a build to a new folder and it just ran"
slug: astro-7-5-portable-builds-rust-images
seo_title: "Astro 7.5, Tested: Portable Builds and More | GRIT Journal"
description: "Astro 7.5 brings portable builds, a Rust-powered image service and two experimental content features. What dropped, what we tested and who should upgrade."
date: 2026-12-14
updated: 2026-12-14
type: news
category: Web frameworks
about: Astro 7.5
answer: "Astro 7.5 is a web framework release from 10 December 2026. It makes server builds portable, so you can build once and run the output from another folder or machine. It also adds @astrojs/image-napi, an optional Rust-powered image service, plus two experimental content collection features. Upgrade with npx @astrojs/upgrade."
cover: /media/journal/astro-7-5-portable-builds-rust-images/cover.webp
cover_alt: "GRIT Journal cover: Astro 7.5 is out, we moved a build to a new folder and it just ran"
cover_headline: "Astro 7.5: we moved a build to a new folder and it just ran"
cover_topic: "Astro 7.5 · Web framework"
links:
  - /services/websites/
try:
  label: GRIT Services
  name: Websites, built for you
  blurb: "Rather have someone else handle frameworks and hosting? GRIT designs and builds fast, mobile-friendly websites, with a written quote first."
  cta: See website services →
  href: /services/websites/
citation:
  name: "Astro 7.5 (Astro blog, 10 December 2026)"
  url: https://astro.build/blog/astro-750/
sources:
  - name: "Astro blog: Astro 7.5"
    url: https://astro.build/blog/astro-750/
  - name: "Astro docs: Experimental flags"
    url: https://docs.astro.build/en/reference/experimental-flags/
  - name: "Astro docs: Collection storage drivers"
    url: https://docs.astro.build/en/reference/experimental-flags/collection-storage-drivers/
credits:
  - "Screenshot and recording: our own Astro 7.5.1 test project, using GRIT’s own product covers as test images"
video:
  name: "Astro 7.5.1 test page with 24 optimised images"
  description: "A test page built with Astro 7.5.1 and served from a copied build folder, showing 24 images optimised at build time."
  src: /media/journal/astro-7-5-portable-builds-rust-images/astro-7-5-optimised-images-page-demo.mp4
  thumbnail: /media/journal/astro-7-5-portable-builds-rust-images/astro-7-5-optimised-images-page.webp
  uploaded: 2026-12-14
  duration: PT3S
faq:
  - q: When was Astro 7.5 released?
    a: "The Astro team announced Astro 7.5 on its blog on 10 December 2026. The 7.5.1 patch followed on npm on 11 December."
  - q: How do I upgrade to Astro 7.5?
    a: "Run npx @astrojs/upgrade in your project, which Astro recommends. You can also run npm install astro@latest. If you use @astrojs/node or @astrojs/mdx, upgrade those at the same time."
  - q: Is the new Rust image service faster than the default?
    a: "In our small test of 24 images, build times were about the same as the default service and files were slightly larger. Results depend on your images and machine, so test it on your own project."
  - q: Are collection storage drivers ready for production?
    a: "Not yet. Collection storage drivers and collection metadata are both experimental in Astro 7.5, switched on with flags. Experimental features can change between releases."
---
Build once, run it anywhere. That’s the promise of [Astro 7.5](https://astro.build/blog/astro-750/), which landed on 10 December. Its headline change is the kind you only notice when it saves your deploy.

So we tried it. We built a project, copied the output to a different folder, and started it there. It just ran.

## What dropped

According to the [Astro 7.5 release post](https://astro.build/blog/astro-750/) by Emanuele Stoppa, Florian Lefebvre and Erika:

- **Portable build output.** Astro says your build output is now portable across directories and machines. For the Node adapter in standalone mode, you deploy `dist/` with `node_modules/` next to it and run `node dist/server/entry.mjs`.
- **A Rust-powered image service.** The new `@astrojs/image-napi` package is an optional image service you switch on in your config.
- **Custom server islands prefix.** A new `serverIslands.routePrefix` option changes the URL path server islands use. The value must start and end with `/`.
- **Experimental: collection storage drivers.** Content collections can store their data with a driver, such as the new SQLite one.
- **Experimental: collection metadata.** A new `getCollectionsMetadata()` helper, behind its own flag.

## We tried it

We set up a fresh project with Astro 7.5.1 on Node 22, in a 4-core cloud container. The test page loads 24 images (our own product covers) through Astro’s `<Image>` component at 600px wide.

<video src="/media/journal/astro-7-5-portable-builds-rust-images/astro-7-5-optimised-images-page-demo.mp4" poster="/media/journal/astro-7-5-portable-builds-rust-images/astro-7-5-optimised-images-page.webp" width="1280" height="720" muted loop playsinline autoplay preload="none" aria-label="Scrolling through the Astro 7.5.1 test page with 24 optimised images"></video>

**Test 1: portable builds.** We built with the Node adapter in standalone mode. Then we copied `dist/`, `node_modules/` and `package.json` into a brand new folder and ran `node dist/server/entry.mjs` from there. The server started first time. Our test API route replied from the new location:

```json
{"ok":true,"from":".../moved/somewhere-else","at":"2026-12-14T13:49:07.751Z"}
```

That’s the whole point. Build in CI, ship the folder, run it. No rebuilding on the server.

**Test 2: the Rust image service.** We built the same page three times with the default image service and three times with `@astrojs/image-napi`.

| Image service | Build times (3 runs) | Output for 24 images |
|---|---|---|
| Default | 1.68 s, 1.51 s, 1.53 s | 388 KB |
| `@astrojs/image-napi` | 1.64 s, 1.65 s, 1.59 s | 416 KB |

On a page this small, we saw no speed difference, and the new service’s files came out about 7% larger. That’s a small test, not a benchmark. Bigger image sets or different machines may tell a different story, so measure your own project before switching.

## Who should care, who can ignore it

**Care:**

- Teams that build in CI and deploy the output to a server or container.
- Anyone self-hosting Astro on Node who has fought with paths after moving a build.
- Sites with lots of content who want to try storing collections in SQLite.

**Ignore for now:**

- Fully static Astro sites on a static host. Your deploys already work.
- Anyone happy with their image pipeline. The new service is optional, and our quick test showed no clear win.

## Try it in 5 minutes

1. In your Astro project, run `npx @astrojs/upgrade`.
2. If you use the Node adapter, upgrade `@astrojs/node` too, then build with `npm run build`.
3. Copy `dist/` and `node_modules/` somewhere new and run `node dist/server/entry.mjs`.
4. To try the image service, run `npm install @astrojs/image-napi` and add it to your config:

```js
import { defineConfig } from 'astro/config';
import { napiImageService } from '@astrojs/image-napi';

export default defineConfig({
  image: { service: napiImageService() },
});
```

5. Build again and compare the times and file sizes with your old build.
