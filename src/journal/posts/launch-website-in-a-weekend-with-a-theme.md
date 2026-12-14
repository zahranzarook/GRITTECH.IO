---
title: "How to launch a professional website in a weekend with a ready-made theme"
slug: launch-website-in-a-weekend-with-a-theme
seo_title: "Launch a Website in a Weekend with a Theme | GRIT Journal"
description: "A two-day plan to launch a professional small business website from a ready-made HTML theme: choose, rebrand, add content, connect forms, host and go live."
date: 2026-12-15
updated: 2026-12-15
type: how-to
category: Websites
about: Launching a small business website
answer: "Pick a ready-made theme built for your industry and try its live demo. On Saturday, rebrand it: colours, logo, headlines, then swap in your own content and photos. On Sunday, connect the forms, upload the files to a web host, point your domain at it and test every page on your phone before you share the link."
cover: /media/journal/launch-website-in-a-weekend-with-a-theme/cover.webp
cover_alt: "GRIT Journal cover: How to launch a professional website in a weekend with a ready-made theme"
cover_headline: "Launch a professional website in a weekend"
cover_topic: "Website themes · How-to"
links:
  - /market/website-themes/
  - /market/ui-elements/
  - /services/websites/
try:
  label: GRIT Market
  name: Website Themes
  blurb: "Complete HTML websites for restaurants, travel agencies, real estate, car rental and salons. Live demos, setup guides, $9.99 each."
  cta: Browse website themes →
  href: /market/website-themes/
screenshot:
  src: /media/journal/launch-website-in-a-weekend-with-a-theme/grit-market-website-themes-page.webp
  alt: "The Website Themes page on GRIT Market: complete HTML website themes with live demos"
  caption: "GRIT Market’s Website Themes: pick one, add your content, go live."
credits:
  - "Screenshots: our own test of the Haven Estates theme; its demo photography is AI-generated, as the theme’s README notes"
faq:
  - q: Can I really launch a website in a weekend?
    a: "Yes, if your content is ready. Most of the time goes into writing text and choosing photos, not the build. Have your services, prices, photos and contact details collected before Saturday."
  - q: Do I need to know how to code to use an HTML theme?
    a: "Not much. Rebranding means changing a few values at the top of one file, and content lives in clearly marked files. A setup guide comes with every GRIT theme, and AI coding tools can help with bigger edits."
  - q: Where can I host an HTML website?
    a: "Almost anywhere. HTML themes are plain files with no database, so any web host or static hosting service can serve them. Upload the folder and point your domain at it."
  - q: Can someone set the theme up for me?
    a: "Yes. GRIT can set a theme up with your content, logo, domain and languages, and the theme is free when GRIT builds your site."
---
## What do you need before the weekend?

The build is the quick part. What slows people down is content. Before Saturday, collect:

- **Your logo**, ideally as an SVG or a large PNG.
- **Your text:** what you do, who it’s for, your services and prices, opening hours, and contact details.
- **Photos:** your team, your work, your premises. Real photos beat stock every time.
- **A domain name**, bought and ready, plus the login for wherever you bought it.
- **Where enquiries should go:** an email address, a CRM or WhatsApp.

With that folder ready, the weekend is about putting things in place, not deciding what to say.

## How do you choose the right theme?

Choose a theme built for your industry. A car rental theme already has a fleet, booking steps and price calculator. A restaurant theme already has a menu and table booking. You start with the features your customers expect instead of adding them later.

Then test before you buy:

1. **Open the live demo on your phone.** Most of your visitors will arrive on one.
2. **Click through every page.** Does the structure fit your business?
3. **Read the “What’s included” list.** Check the pages, the features and what needs connecting, such as forms.
4. **Check where content lives.** The best themes keep listings, menus or services in one data file, so updates don’t mean digging through code.

## Saturday morning: how do you rebrand a theme?

Unzip the theme and open `index.html` in your browser. A plain HTML theme works straight away, with no installation.

Good themes keep the whole look in one place. In our Haven Estates real estate theme, colours, fonts, corner radius and spacing all live in one `:root` block at the top of `assets/css/style.css`. To test this, we made three one-line edits:

1. Changed `--color-accent` in `style.css` to a new brand colour.
2. Rewrote the headline in `index.html`.
3. Renamed the featured listing in `assets/js/data.js`.

![The Haven Estates theme before rebranding, with its original headline and sand-coloured buttons](/media/journal/launch-website-in-a-weekend-with-a-theme/haven-estates-theme-before-rebrand.webp "Before: the theme as it ships.")

![The same Haven Estates theme after three one-line edits: a new headline and teal buttons](/media/journal/launch-website-in-a-weekend-with-a-theme/haven-estates-theme-after-rebrand.webp "After: new accent colour and headline, from three one-line edits.")

Then finish the brand:

- **Logo:** replace the logo file and the brand name in the navigation and footer.
- **Fonts:** keep the theme’s fonts, or change them in the same `:root` block.
- **Colours:** stick to one accent colour. Restraint looks more professional than a rainbow.

## Saturday afternoon: how do you add your content?

Work page by page, top to bottom:

- **Data files first.** Listings, menus, services, team members and prices usually live in one data file. Edit it once and every card, filter and detail page updates.
- **Photos next.** Replace demo images with your own, keeping roughly the same shape. A theme’s README usually lists the sizes. Many demo photos are placeholders, so replace every one.
- **Headlines and copy last.** Write for your customer, not about yourself: what you offer, who it’s for and what to do next.
- **Delete what you don’t need.** An empty “Blog” or a sample review does more harm than a missing section.

## Sunday morning: how do you make the forms work?

In most HTML themes, forms are front-end only. They check the fields and show a thank-you message, but nothing is sent until you connect them. This is the step people forget, so do it before launch:

1. Decide where messages go: email, a CRM or WhatsApp.
2. Connect the form, either to a form service or by adding your endpoint where the theme’s setup guide shows.
3. Send yourself a test enquiry from your phone and check that it arrives.

If you want replies to go out automatically, an n8n workflow can take each form entry, save it and draft a reply. Our post on [what an n8n workflow is](/journal/what-is-an-n8n-workflow/) explains how.

## Sunday afternoon: how do you go live?

1. **Upload the folder** to your web host. An HTML site is plain files with no database, so almost any host works.
2. **Point your domain** at the host, following the host’s instructions, and switch on HTTPS.
3. **Set a unique title and description** for each page. These are what Google shows in search results.
4. **Test on a real phone:** every link, every button, every form.
5. **Share it.** Add the link to your Google Business Profile, social bios and email signature.

In your first week, add the site to Google Search Console so you can see which searches bring people in, and ask your first customers for a Google review. Keep a running list of fixes and improvements, and make them one at a time rather than redesigning in a rush.

## How do you make it stand out later?

Launch first, polish later. Once the site is live, small interactive touches can make it memorable: a booking picker, a price calculator or 3D cards. The [GRIT UI Bundle](/market/ui-elements/) has 36+ interactive and 3D elements you can drop into an HTML site, or into WordPress, Webflow and Shopify.

## Where can you find a theme for your business?

[GRIT Market’s website themes](/market/website-themes/) are complete HTML sites for restaurants, travel agencies, real estate, car rental and nail salons. Each has a live demo, a setup guide and free updates, at $9.99. Some include Figma-ready designs (SVG + PNG) too.

Rather spend the weekend off? [GRIT builds websites](/services/websites/), and the theme is free when we build your site.
