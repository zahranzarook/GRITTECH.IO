---
title: "What is an n8n workflow, and does your business need one?"
slug: what-is-an-n8n-workflow
seo_title: "What Is an n8n Workflow? Do You Need One? | GRIT Journal"
description: "What an n8n workflow is, how it runs repetitive tasks across your apps with AI, what it costs, and how to tell if your business needs one."
date: 2026-12-15
updated: 2026-12-15
type: answer
category: Automation
about: n8n workflow automation
answer: "An n8n workflow is a chain of steps that runs on its own. Something happens, like a new form entry or email, and n8n moves the data through your apps: it saves it to a sheet, asks AI to draft a reply and sends an alert. Your business needs one if you repeat the same steps by hand every week."
cover: /media/journal/what-is-an-n8n-workflow/cover.webp
cover_alt: "GRIT Journal cover: What is an n8n workflow, and does your business need one?"
cover_topic: "n8n · Automation"
links:
  - /market/ai-workflows/
  - /services/ai-automation/
try:
  label: GRIT Market
  name: AI Workflows for n8n
  blurb: "Ready-to-import n8n workflows by industry, each with a setup guide, sample data and a local-AI version. Two packs free; the rest $4.99 each."
  cta: Explore AI Workflows →
  href: /market/ai-workflows/
screenshot:
  src: /media/journal/what-is-an-n8n-workflow/grit-market-ai-workflows-page.webp
  alt: "The AI Workflows page on GRIT Market: ready-to-run n8n automations grouped by industry"
  caption: "GRIT Market’s AI Workflows: n8n packs for 12 industries."
sources:
  - name: "n8n README (official npm package)"
    url: https://www.npmjs.com/package/n8n
  - name: "n8n Sustainable Use License"
    url: https://github.com/n8n-io/n8n/blob/master/LICENSE.md
faq:
  - q: Is n8n free?
    a: "You can self-host n8n for your own internal business use under its fair-code licence, so the software costs nothing. You pay for your own server or computer, or for n8n’s cloud plan if you prefer not to host it."
  - q: Do I need to code to use n8n?
    a: "No for most workflows. You connect nodes visually and fill in settings. You can add JavaScript or Python when you need custom logic, and ready-made workflows save the building."
  - q: How long does a ready-made n8n workflow take to set up?
    a: "Each GRIT workflow’s guide puts setup at about 10 minutes: import the file, fill in one Settings node, connect your accounts and run the built-in test with sample data."
  - q: Can n8n workflows use AI?
    a: "Yes. n8n has AI nodes for models such as OpenAI, Anthropic Claude and Google Gemini, and it can use a local model through Ollama so the data stays on your machine."
---
## What does an n8n workflow actually do?

n8n is a workflow automation tool. In its own words, it gives teams “the flexibility of code with the speed of no-code”, with 400+ integrations and built-in AI features.

A **workflow** is one automation you build in it. Every workflow has the same shape:

1. **A trigger.** Something that starts it: a website form, a new email, a new order, a time of day.
2. **Steps, called nodes.** Each node does one thing: clean up data, ask an AI model, add a row to a Google Sheet, send an email.
3. **Decisions.** “If” nodes send the data down different paths. Is this lead hot? Is the payment overdue?

Once it is switched on, it runs by itself every time the trigger happens. You check the results, not the steps.

## What does a real n8n workflow look like?

Here is a simplified version of one of our own workflows, the instant lead reply from the Real Estate pack:

![A real n8n workflow: website form, clean up the lead, AI qualifies and drafts a reply, save to Google Sheets, then send or save the reply as a draft and alert the agent about hot leads](/media/journal/what-is-an-n8n-workflow/n8n-lead-reply-workflow-diagram.svg "Six steps that used to be someone’s job, every time an enquiry came in.")

A buyer fills in the website form. Within a minute, the lead is tidied up and scored hot, warm or cold by AI. A reply is drafted and the lead is saved to a sheet. Then the reply is either sent or left as a Gmail draft for you to check, and hot leads trigger an alert to the agent.

None of it is clever on its own. The value is that it happens every single time, at 2am on a Sunday too.

## Does your business need one?

Probably yes, if you can answer yes to any of these:

- **You copy the same details between apps.** From forms to sheets, from emails to a CRM.
- **Leads wait for a reply.** Someone enquires and hears back hours later, or never.
- **You chase people by hand.** Unpaid invoices, missing documents, appointment confirmations.
- **You write similar messages again and again.** Reminders, follow-ups, review requests.
- **Things slip when you’re busy.** Low stock, contract renewals, no-shows.

Probably not yet, if the task happens a few times a month, changes every time, or needs careful human judgement each time. Automating something rare or messy often takes longer than doing it.

## Where should you start?

Pick one workflow, not ten. The best first ones are frequent, predictable and low-risk:

- **Instant reply to new enquiries**, saved as drafts at first.
- **Appointment or booking reminders**, which cut no-shows.
- **A daily digest** of sales, bookings or new leads in your inbox.
- **Review requests** after a job, visit or delivery.

Start with drafts, not automatic sending. Watch what the workflow produces for a week, fix the prompts, then let it send on its own. One workflow running well for a month teaches you more than ten half-finished ones, and it shows you exactly which task to automate next.

## Where does n8n run?

You have two options, according to n8n’s own README:

- **Self-hosted:** run it on your own computer or server. The quickest start is `npx n8n` with Node.js installed, then open the editor at `localhost:5678`. Your data stays on infrastructure you control.
- **n8n Cloud:** a hosted version run by n8n, so there is nothing to install or maintain.

n8n is “fair-code” under its Sustainable Use License. In plain terms, you can use and modify it for your own internal business purposes for free. Offering n8n itself to others as a paid product is not allowed under that licence.

## What does it cost to run, and what can go wrong?

The running costs are usually small, but they are not zero:

- **Hosting:** your own computer or server if you self-host, or n8n’s cloud plan.
- **AI usage:** cloud AI models such as OpenAI bill for what each step uses. A local model through Ollama costs nothing per message, but needs a capable computer.
- **Your apps:** Gmail, Google Sheets or your CRM, which you probably pay for already.

The common problems are just as predictable. AI can misread an enquiry, so keep replies as drafts until you trust them. Webhooks and email approval buttons only work if your n8n can be reached from the internet, which n8n Cloud always can. And when an app changes its login, the workflow stops until you reconnect it, so check its run history once a week.

## How do you get a workflow without building it?

Building from a blank canvas takes time: choosing nodes, writing AI prompts, handling errors and testing. Ready-made workflows skip most of that.

[GRIT Market’s AI Workflows](/market/ai-workflows/) are n8n packs for 12 industries, from real estate and clinics to restaurants, finance and recruiting. Every workflow comes with:

- the n8n file, plus a version that runs on a local AI model through Ollama
- a short setup guide and sample data, so you can test it before connecting your accounts
- one Settings node for all your details, and no keys stored in the file

The Content Creators and Ecommerce packs are free to download. Every other pack is $4.99, or $19.99 for all of them.

Prefer not to set it up yourself? GRIT’s [AI and automation service](/services/ai-automation/) installs and adapts workflows for your business.
