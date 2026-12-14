---
title: "What are Claude skills, and how do you install them?"
slug: what-are-claude-skills
seo_title: "What Are Claude Skills? How to Install Them | GRIT Journal"
description: "Claude skills are folders with a SKILL.md file that teach Claude a specific job. What’s inside one, how Claude uses it, and how to install it step by step."
date: 2026-12-14
updated: 2026-12-14
type: how-to
category: AI skills
about: Claude Agent Skills
answer: "Claude skills are folders of instructions that teach Claude how to do a specific job. Each one has a SKILL.md file with a name, a short description and step-by-step guidance. Claude reads only the name and description until a task needs the skill, then loads the rest. You install them in the Claude app or in Claude Code."
cover: /media/journal/what-are-claude-skills/cover.webp
cover_alt: "GRIT Journal cover: What are Claude skills, and how do you install them?"
cover_topic: "Claude · SKILL.md"
links:
  - /market/ai-skills/
  - /learn/understanding-ai/
try:
  label: GRIT Market
  name: AI Skills for Claude, ChatGPT & Gemini
  blurb: "100+ ready-made SKILL.md files, grouped by industry. Two collections are free; the rest start at $4.99, paid once."
  cta: Explore AI Skills →
  href: /market/ai-skills/
screenshot:
  src: /media/journal/what-are-claude-skills/grit-market-ai-skills-page.webp
  alt: "The AI Skills page on GRIT Market: 100+ specialised AI skills for Claude, ChatGPT and Gemini, grouped by industry"
  caption: "GRIT Market’s AI Skills page. Each industry collection is a set of ready-made SKILL.md files."
sources:
  - name: "Anthropic: Agent Skills overview"
    url: https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview
  - name: "Claude Help Center: Using Skills in Claude"
    url: https://support.claude.com/en/articles/12512180-using-skills-in-claude
  - name: "Claude Help Center: How to create custom Skills"
    url: https://support.claude.com/en/articles/12512198-how-to-create-custom-skills
  - name: "Claude Code docs: Skills"
    url: https://code.claude.com/docs/en/skills
faq:
  - q: Are Claude skills free?
    a: "Writing your own skill costs nothing: it is a text file. Ready-made skills vary. On GRIT Market, the Content Creation and Ecommerce & Retail collections are free, and other industries start at $4.99, paid once."
  - q: Do I need to code to make a Claude skill?
    a: "No. A SKILL.md file is plain Markdown: a name, a description and written instructions. You only need code if you want the skill to include scripts for Claude to run."
  - q: What is the difference between a skill and a prompt?
    a: "You type a prompt into one chat. A skill is saved once, Claude loads it on its own whenever a task matches, and it can bring along templates, reference files and scripts."
  - q: Do skills I add in the Claude app also work in Claude Code?
    a: "Not automatically. Anthropic keeps custom skills separate on each surface: the Claude app, Claude Code and the API. Add the skill in each place you want to use it."
---
## What is inside a Claude skill?

A skill is a folder. The one file it must have is `SKILL.md`. It starts with a short header holding two fields, `name` and `description`. Below that, plain Markdown instructions tell Claude how to do the job.

Here is a small but complete example:

```markdown
---
name: invoice-chaser
description: Writes polite, firm payment reminders for overdue invoices. Use when the user asks to chase, follow up or remind a client about an unpaid invoice.
---

# Invoice chaser

1. Ask for the client name, invoice number, amount and due date if they are missing.
2. Match the tone to how late the payment is: friendly at 7 days, firm at 30.
3. Always include the amount, the due date and one clear way to pay.
4. Keep it under 120 words. No threats, no guilt.
```

A skill can also carry extra files: reference notes, templates or scripts that Claude can run. The name uses lowercase letters, numbers and hyphens only, up to 64 characters.

## How does Claude decide when to use a skill?

Claude loads skills in three stages, which Anthropic calls progressive disclosure.

![Inside a skill folder, and the three stages Claude uses to load it: name and description always, instructions when a task matches, extra files only if needed](/media/journal/what-are-claude-skills/claude-skill-loading-diagram.svg "Only the name and description sit in Claude’s memory until a task needs the skill.")

1. **Always:** Claude sees each skill’s name and description. Anthropic puts this at about 100 tokens per skill.
2. **When a task matches:** Claude reads the full instructions in `SKILL.md`.
3. **Only if needed:** it opens extra files, such as templates or scripts.

Two things follow from this. First, the description is the most important line you write. It is how Claude knows the skill exists and when to use it, so say what it does *and* when to use it. Second, you can install many skills without filling up the conversation.

## How do you install a skill in the Claude app?

In the Claude app on the web at claude.ai, you upload a skill as a ZIP file.

1. **Turn on code execution.** Go to **Settings › Capabilities**. In newer versions the switch may be called “Create and edit files”. Skills need it.
2. **ZIP the folder.** The folder itself must sit at the root of the ZIP: `invoice-chaser.zip` contains `invoice-chaser/SKILL.md`. Keep the folder name the same as the skill’s `name`.
3. **Upload it.** Open **Customize › Skills**, click **+**, then choose to upload a skill and pick your ZIP.
4. **Switch it on.** Check the skill is enabled in the list. Claude now uses it whenever a request matches its description.

On Team and Enterprise plans, an owner may need to allow skills in the organisation settings first.

Menu names change from time to time. Anthropic keeps the current steps in its help article, [Using Skills in Claude](https://support.claude.com/en/articles/12512180-using-skills-in-claude).

## How do you install a skill in Claude Code?

Claude Code reads skills straight from folders on your computer. There is nothing to upload.

- **For you, in every project:** put the folder at `~/.claude/skills/<skill-name>/SKILL.md`.
- **For one project and its team:** put it at `.claude/skills/<skill-name>/SKILL.md` and commit it with the code.

For example, in a terminal:

```bash
mkdir -p ~/.claude/skills/invoice-chaser
# then save your SKILL.md inside that folder
```

To use it, type `/invoice-chaser`, or just ask for the task and Claude loads the skill when the description fits. Full details are in the [Claude Code skills docs](https://code.claude.com/docs/en/skills).

## How do you write a skill that actually gets used?

Most skills that “don’t work” have a weak description. Claude can’t use what it can’t recognise. A few rules help:

- **Say when, not just what.** “Writes payment reminders” is weaker than “Use when the user asks to chase or follow up an unpaid invoice.”
- **One job per skill.** A skill that does everything triggers at the wrong times.
- **Write steps, not essays.** Numbered steps, clear rules and one good example beat long background text.
- **Test it with real requests.** Ask for the task in three different ways and check the skill loads each time.
- **Keep it current.** When your process changes, update the steps. An out-of-date skill repeats old mistakes with total confidence.

A short, focused skill that loads at the right moment is worth more than a long one Claude never reaches for.

## Can you use Claude skills in ChatGPT or Gemini?

Not as a built-in feature, but the file still helps. A `SKILL.md` is plain Markdown. You can add it to a custom GPT or a Project in ChatGPT, or paste it into a Gem in Gemini. Codex, Cursor and other agents that read Markdown instructions can use it too.

Inside Claude, keep in mind that custom skills don’t sync between surfaces. A skill uploaded in the Claude app isn’t automatically in Claude Code or the API, so add it in each place.

## Where can you get ready-made skills?

You can write your own, or start from skills someone has already built and tested. [GRIT Market’s AI Skills](/market/ai-skills/) has 100+ specialised skills grouped by industry, from marketing and finance to real estate and legal work. The Content Creation and Ecommerce & Retail collections are free to download. Every other industry starts at $4.99, paid once, and the files are yours to keep.

New to how AI tools like Claude work in the first place? The free [Understanding AI](/learn/understanding-ai/) program explains generative AI and AI agents in plain words.
