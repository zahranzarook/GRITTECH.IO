// Journal post (answer type). Facts come from the free GRIT Academy program it links to,
// src/academy/courses/the-new-way-of-building.js (definition, workflow, tools, risks, the coffee-shop exercise).
export default {
  slug: 'what-is-vibe-coding',
  kicker: 'Vibe coding',
  title: 'What is vibe coding?',
  seoTitle: 'What Is Vibe Coding? A Plain-English Guide for Beginners | GRIT',
  desc: 'Vibe coding means building software by describing what you want in plain language and letting AI write the code. How it works, the tools, the risks, and a free program to learn it.',
  published: '2026-12-14',
  updated: '2026-12-14',
  readMinutes: 4,
  about: { '@type': 'Thing', name: 'Vibe coding' },
  answer: 'Vibe coding is building software by describing what you want in plain language and letting AI write, change and fix the code. You review the result, say what to change, and repeat until it works. It lets non-coders build websites and apps, but you still need judgement to test what the AI makes.',
  image: {
    src: '/media/journal/what-is-vibe-coding.webp', width: 1600, height: 900,
    alt: 'The New Way of Building, a free GRIT Academy program on vibe coding and AI-powered work',
    caption: 'The New Way of Building: GRIT Academy’s free program on vibe coding and AI coding agents.',
  },
  sections: [
    {
      h2: 'How does vibe coding work?',
      paras: ['You start with an idea instead of code. Then you work in a loop:'],
      ordered: true,
      list: [
        '<strong>Your idea:</strong> “I want to build a fitness tracking app.”',
        '<strong>Your instructions:</strong> describe the features, the look and how it should behave.',
        '<strong>AI builds:</strong> it writes and changes the project’s code.',
        '<strong>A first version:</strong> you review it, test it and ask for changes.',
      ],
      after: ['Each round is a plain request: “Add a booking form.” “Make this page work better on mobile.” “Change the colour scheme.”'],
    },
    {
      h2: 'What tools do people use for vibe coding?',
      paras: [
        'There are two kinds. Chat assistants such as ChatGPT or Gemini explain and generate code you copy into your project. Coding agents work inside the project itself: depending on their permissions, they can read your files, make edits, run commands and check the result.',
        'Popular coding tools include Claude Code, OpenAI Codex, Cursor and Google Antigravity. The tools change fast, so the skill worth learning is giving clear instructions and checking the work.',
      ],
    },
    {
      h2: 'What can you build with vibe coding?',
      list: [
        '<strong>Websites:</strong> a real estate site with property listings, filters and enquiry forms.',
        '<strong>Mobile apps:</strong> a habit tracker where people add habits and track daily progress.',
        '<strong>Business tools:</strong> a dashboard to record customer enquiries and their status.',
        '<strong>Online services:</strong> a booking page where customers pick a service and request a slot.',
      ],
    },
    {
      h2: 'What are the risks of vibe coding?',
      paras: [
        'AI-generated code can contain mistakes. Features need testing, personal information needs protecting, and someone still has to make the decisions. Not writing the code yourself is not the same as not needing to understand it.',
        'It helps to know what a website or app is made of, what data it stores, how to spot when something is broken, and how to check that the result is safe and reliable.',
      ],
    },
    {
      h2: 'How do you write a good vibe coding prompt?',
      paras: [
        'Be specific about three things: what it should show, what people can do, and how it should look and feel. Compare “Make me a website for a coffee shop” with this:',
        '“Create a modern, mobile-friendly website for a neighbourhood coffee shop. Show the menu with prices, opening hours, our location on a map and photos of the café. Visitors should be able to order ahead for pickup, book a table and send us a message through a simple contact form. Use warm colours and a friendly tone.”',
        'The clearer your thinking, the better the result.',
      ],
    },
    {
      h2: 'How can you learn vibe coding for free?',
      paras: [
        '<a href="/learn/the-new-way-of-building/">The New Way of Building</a> is a free GRIT Academy program for beginners. In five short chapters, about 25–30 minutes, it covers what vibe coding is, how coding agents work, what one person can build today and how to go from experimenting to building something real. Finish it to earn the AI Builder Mindset badge.',
      ],
    },
  ],
  product: {
    label: 'GRIT Academy · Free program',
    name: 'The New Way of Building',
    blurb: 'Vibe coding and AI-powered work for beginners. Five chapters, about 25–30 minutes, free.',
    cta: 'Start the free program →',
    href: '/learn/the-new-way-of-building/',
  },
  faq: [
    ['Do I need to know how to code to start vibe coding?', 'No. You can start by describing what you want in plain language. Learning what a website or app is made of helps you guide the AI and spot problems.'],
    ['Is vibe coding the same as programming?', 'It is a different way in. Traditional programming starts with writing code by hand. Vibe coding starts with an idea you describe, then AI writes the code while you review and direct it.'],
    ['Is vibe coding safe for a business website?', 'It can be, with checks. AI-made code can contain mistakes, so test every feature, protect any personal data you collect, and have important changes reviewed before they go live.'],
    ['How long does the free vibe coding program take?', 'The New Way of Building has five chapters and takes about 25–30 minutes. It is free, beginner friendly and ends with the AI Builder Mindset badge.'],
  ],
};
