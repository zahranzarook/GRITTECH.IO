// Journal post (answer type). Facts checked on 14 Dec 2026 against Anthropic's docs:
// platform.claude.com/docs/en/agents-and-tools/agent-skills/overview, code.claude.com/docs/en/skills,
// support.claude.com articles 12512180 (using skills) and 12512198 (custom skills); GRIT facts from src/ai-skills.js.
// Left out on purpose: which Claude plans include Skills and the description length limit (Anthropic's pages disagree).
export default {
  slug: 'what-are-claude-skills',
  kicker: 'AI skills',
  title: 'What are Claude skills and how do you install them?',
  seoTitle: 'What Are Claude Skills and How Do You Install Them? | GRIT',
  desc: 'Claude skills are folders with a SKILL.md file that teach Claude a specific job. What is inside one, how Claude uses it, and how to install it in the Claude app and Claude Code.',
  published: '2026-12-14',
  updated: '2026-12-14',
  readMinutes: 5,
  about: { '@type': 'Thing', name: 'Claude Agent Skills' },
  answer: 'Claude skills are folders of instructions that teach Claude how to do a specific job. Each one has a <code>SKILL.md</code> file with a name, a short description and step-by-step guidance. Claude reads only the name and description until a task needs the skill, then loads the rest. You install them in the Claude app or in Claude Code.',
  image: {
    src: '/media/journal/what-are-claude-skills.webp', width: 1600, height: 900,
    alt: 'The AI Skills page on GRIT Market: 100+ specialised AI skills for Claude, ChatGPT and Gemini',
    caption: 'GRIT Market’s AI Skills page, where each industry collection is a set of ready-made SKILL.md files.',
  },
  sections: [
    {
      h2: 'What is inside a Claude skill?',
      paras: [
        'A skill is a folder. The one file it must have is <code>SKILL.md</code>: a short header with a <code>name</code> and a <code>description</code>, then plain Markdown instructions that tell Claude how to do the job.',
        'A skill can also carry extra files: reference notes, templates or scripts Claude can run. The name uses lowercase letters, numbers and hyphens only, up to 64 characters.',
      ],
    },
    {
      h2: 'How does Claude decide when to use a skill?',
      paras: [
        'Claude loads skills in stages. At first it sees only each skill’s name and description, about 100 tokens per skill. When your request matches a description, it reads the full instructions. Extra files load only if the task needs them.',
        'That is why the description matters most: it is how Claude knows the skill exists. It also means you can install many skills without filling up the conversation.',
      ],
    },
    {
      h2: 'How do you install a skill in the Claude app?',
      ordered: true,
      list: [
        'Turn on code execution in <strong>Settings › Capabilities</strong> (it may be labelled “Create and edit files”). Skills need it.',
        'ZIP the skill folder, so the folder itself sits at the root of the ZIP: <code>my-skill.zip</code> → <code>my-skill/SKILL.md</code>.',
        'Open <strong>Customize › Skills</strong>, click <strong>+</strong> and choose to upload a skill.',
        'Make sure the skill is switched on. Claude now uses it whenever a request matches its description.',
      ],
      after: ['Menu names change from time to time. Anthropic keeps the current steps in its help article, <a href="https://support.claude.com/en/articles/12512180-using-skills-in-claude" rel="noopener">Using Skills in Claude</a>.'],
    },
    {
      h2: 'How do you install a skill in Claude Code?',
      paras: ['Claude Code reads skills straight from folders on your computer. No upload needed.'],
      list: [
        '<strong>For you, in every project:</strong> put the folder at <code>~/.claude/skills/&lt;skill-name&gt;/SKILL.md</code>.',
        '<strong>For one project and its team:</strong> put it at <code>.claude/skills/&lt;skill-name&gt;/SKILL.md</code> and commit it with the code.',
        '<strong>To use it:</strong> type <code>/skill-name</code>, or just ask, and Claude loads it when the description fits.',
      ],
      after: ['Full details are in the <a href="https://code.claude.com/docs/en/skills" rel="noopener">Claude Code skills docs</a>. Skills you add in the Claude app, in Claude Code or through the API are kept separately, so add a skill in each place you want it.'],
    },
    {
      h2: 'Can you use Claude skills in ChatGPT or Gemini?',
      paras: [
        'Not as a built-in feature, but the file still works. A <code>SKILL.md</code> is plain Markdown, so you can add it to a custom GPT or a Project in ChatGPT, or paste it into a Gem in Gemini. Codex, Cursor and other agents that read Markdown instructions can use it too.',
      ],
    },
    {
      h2: 'Where can you get ready-made skills?',
      paras: [
        'You can write your own, or start from ready-made ones. <a href="/market/ai-skills/">GRIT Market’s AI Skills</a> has 100+ specialised skills grouped by industry, from marketing and finance to real estate and legal work. The Content Creation and Ecommerce &amp; Retail collections are free to download. Every other industry starts at $4.99, paid once, and the files are yours to keep.',
      ],
    },
  ],
  product: {
    label: 'GRIT Market',
    name: 'AI Skills for Claude, ChatGPT & Gemini',
    blurb: '100+ ready-made SKILL.md files by industry. Two collections free; the rest from $4.99, yours to keep.',
    cta: 'Explore AI Skills →',
    href: '/market/ai-skills/',
  },
  faq: [
    ['Are Claude skills free?', 'Writing your own skill costs nothing: it is a text file. Ready-made skills vary. On GRIT Market, the Content Creation and Ecommerce & Retail collections are free, and other industries start at $4.99, paid once.'],
    ['Do I need to code to make a Claude skill?', 'No. A SKILL.md file is plain Markdown: a name, a description and written instructions. You only need code if you want the skill to include scripts for Claude to run.'],
    ['What is the difference between a skill and a prompt?', 'You type a prompt into one chat. A skill is saved once, Claude loads it on its own whenever a task matches, and it can bring along templates, reference files and scripts.'],
    ['Can I use GRIT AI skills for client work?', 'Yes. Use them in your own business and in work you do for clients. The files themselves may not be resold or shared.'],
  ],
};
