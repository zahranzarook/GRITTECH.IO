// Free program 02: The New Way of Building. Content follows the program document, with wording aligned to
// program 01 ("program", no "Academy"). Items marked `drafted: true` complete an activity, term or answer the
// document described but did not spell out. Review them before launch.
export default {
  id: 'the-new-way-of-building',
  kind: 'free',
  noun: 'program',
  title: 'The New Way of Building',
  subtitle: 'Vibe Coding & AI-Powered Work',
  label: 'Free · Mini program',
  level: 'Beginner friendly',
  estMinutes: '25–30',
  intro: [
    "How AI is changing the way we work, create and build, even if you don't know how to code.",
    'AI has changed more than how we search for information or generate content. It has changed who can build things. Today, one person with an idea and the right AI tools can create websites, applications, business tools and even software products.',
    "In this program, you'll explore this new way of building, understand vibe coding, discover coding agents and see the opportunities AI has opened up for individuals.",
  ],
  badge: { id: 'ai-builder-mindset', name: 'AI Builder Mindset', icon: 'b-rocket' },
  cover: '/media/academy/the-new-way-of-building/cover.webp',
  hashtags: ['#VibeCoding', '#AIBuilder', '#LearningAI', '#GritTechIO'],

  videos: {
    intro: {
      title: 'One Person. One Idea. A New Way to Build.',
      src: '/media/academy/the-new-way-of-building/one-person-one-idea-720.mp4',
      poster: '/media/academy/the-new-way-of-building/one-person-one-idea-poster.webp',
      seconds: 146,
      transcript: [],
    },
  },

  modules: [
    { id: 'm1', title: 'The New Way of Building', lessonIds: ['c01', 'c02', 'c03', 'c04', 'c05'] },
  ],

  lessons: [
    {
      id: 'c01', number: 1, moduleId: 'm1', estMinutes: 5,
      title: 'A New Era of Building',
      video: 'intro',
      objectives: ['See how AI is changing who can build software.', 'Compare the traditional and AI-assisted ways of building.', 'Understand the new advantages AI gives individuals.'],
      cards: [
        { title: 'Ideas used to wait for developers.', body: [
          'For a long time, creating software was something most people had to outsource.',
          'Imagine a small business owner who wanted a website. They needed to find a designer, hire a developer, explain the idea, wait for the work and pay for the result.',
          'If they wanted a mobile application or a custom business system, the process could become even more complicated.',
          'That created a barrier between people who had ideas and people who had the technical skills to turn those ideas into reality.',
          'AI is changing that relationship.',
        ] },
        { title: 'From consumers to creators.', body: [
          'Technology has traditionally been something most people consume. We use websites, applications and digital services created by other people.',
          'But AI is giving individuals more ability to create their own digital products. For example:',
        ], list: ['A shop owner can create a basic online store.', 'A freelancer can build a website for a client.', 'A student can turn an idea into an interactive project.', 'A business owner can create a simple internal tool.', "A creator can build a small software product around their audience's needs."],
          after: ["The important shift isn't that everyone suddenly becomes a professional developer. It's that the distance between having an idea and creating a first working version is getting smaller."] },
        { title: 'What has actually changed?', body: ['Compare the traditional process with the AI-assisted process.'],
          columns: [
            { label: 'Traditional approach', ordered: true, items: ['Find a developer or development team', 'Explain your idea and requirements', 'Wait for design and development', 'Review, request changes and test', 'Launch the finished product'] },
            { label: 'AI-assisted approach', good: true, ordered: true, items: ['Describe your idea to an AI assistant', 'Explore designs and possible approaches', 'Use AI tools to help build the first version', 'Test, review and improve it with AI assistance', 'Prepare and launch the product'] },
          ],
          after: ["The second approach doesn't eliminate every challenge. You still need to make decisions, check the results and understand what you're launching. But it can make experimentation and early development much more accessible."] },
        { title: 'The new advantage for individuals.', body: ['AI gives individuals access to capabilities that previously required more time, money or specialised support.'], ordered: true,
          list: ['Lower barriers to entry: you can begin exploring an idea without first becoming an expert programmer.', 'Faster experimentation: you can try different versions of an idea without starting from zero each time.', 'More independence: you can create prototypes and make changes without relying on someone else for every small task.', 'Greater creative freedom: you can explore ideas that previously seemed too expensive or complicated.', 'New earning opportunities: you can offer digital services, create products and solve problems for businesses.'] },
        { title: 'Important distinction.', tone: 'warning', body: ["AI makes starting easier. It doesn't guarantee that a product will succeed or generate income."] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['You no longer need to wait until you have a large team or a big budget just to experiment with an idea. AI is giving individuals a new way to create.'] },
      ],
      activities: [
        { type: 'compare', id: 'c01-before-after', title: 'Before AI vs After AI', sides: [],
          q: 'A local salon wants a website with its services, prices, contact details and appointment enquiries. How would you approach this project?',
          options: [
            'Hire separate people to handle every part, even before exploring a basic concept.',
            'Use AI to explore the idea, create an initial design and help build a working first version.',
            'Ask AI once and assume the finished website is automatically ready for customers.',
          ], correctIndex: 1,
          explanation: 'Good thinking. AI can help you explore and build the first version. You still need to review, test and prepare it properly.' },
      ],
      keyTerms: [
        { term: 'Prototype', definition: 'An early, working version of an idea that you can try, test and improve before building the full product.', drafted: true },
        { term: 'First version', definition: 'The simplest working version of a product that solves the main problem. You improve it step by step from there.', drafted: true },
      ],
      quiz: [], recall: [],
    },

    {
      id: 'c02', number: 2, moduleId: 'm1', estMinutes: 6,
      title: 'What Is Vibe Coding?',
      objectives: ['Explain what vibe coding is and how it differs from traditional development.', 'Learn what you can describe to AI.', 'Turn a vague idea into a clear instruction.'],
      cards: [
        { title: 'Imagine telling a computer…', body: [
          '“I want to build a modern website for a car rental company. It should have a vehicle catalogue, search filters, booking enquiries and a clean mobile-friendly design.”',
          'Instead of manually writing every line of code, you use an AI tool to help translate your instructions into a working project.',
          'You review the result, explain what you want changed and continue improving it.',
          'This is the basic idea behind vibe coding.',
        ] },
        { title: 'Understanding vibe coding.', body: [
          'Vibe coding is a way of building software by describing what you want in natural language and using AI to generate, modify and improve the code.',
          'Instead of beginning with every technical detail, you begin with an idea. For example:',
        ], list: ['“Make the navigation menu simpler.”', '“Add a booking form.”', '“Make this page work better on mobile.”', '“Change the colour scheme.”', '“Add a dashboard showing customer enquiries.”'],
          after: ['The AI helps translate these requests into code and changes to the project.'] },
        { title: 'Think of it this way.', body: [], ordered: true, list: [
          'Your idea: “I want to build a fitness tracking app.”',
          'Your instructions: describe features, appearance and behaviour.',
          'AI helps build: it generates and modifies the project code.',
          'A working first version: review, test and improve it.',
        ] },
        { title: 'How the building process changes.', body: [
          'Traditional programming often starts with learning a programming language, understanding its syntax and writing instructions manually.',
          'With vibe coding, the starting point can be different. You can describe the outcome you want, let AI suggest an approach, review the result and guide the next changes.',
          'But there is an important difference between not writing code yourself and not needing to understand anything. You still benefit from understanding:',
        ], list: ['What a website or application is made of.', 'How different features connect.', 'What information needs to be stored.', 'How to recognise when something is broken.', 'How to check whether the result is safe and reliable.'],
          after: ["Vibe coding changes how you interact with development. It doesn't remove the need for good judgement."] },
        { title: 'What can you describe to AI?', body: ['Here are some examples of natural-language instructions:'], list: [
          'Website: “Create a modern website for a real estate agency with property listings, filters and enquiry forms.”',
          'Mobile application: “Create a habit tracker app where users can add habits and track their daily progress.”',
          'Business tool: “Build a dashboard where I can record customer enquiries and track their status.”',
          'Online service: “Create a booking platform where customers can select a service and submit a reservation request.”',
        ] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['Vibe coding lets you start with an idea and use natural language to guide AI through the building process. The clearer your thinking, the better the instructions you can give.'] },
      ],
      activities: [
        { type: 'write', id: 'c02-improve', title: 'Improve the idea',
          prompt: 'Turn a vague instruction into a useful vibe coding request. Starting instruction: “Make me a website for a coffee shop.” Write a better instruction. Include what the website should show and what visitors should be able to do.',
          placeholder: 'Create a website for…',
          example: 'Create a modern, mobile-friendly website for a neighbourhood coffee shop. Show the menu with prices, opening hours, our location on a map and photos of the café. Visitors should be able to order ahead for pickup, book a table and send us a message through a simple contact form. Use warm colours and a friendly tone.',
          tips: ['What the site should show', 'What visitors can do', 'How it should look and feel'], drafted: true },
      ],
      keyTerms: [
        { term: 'Vibe Coding', definition: 'Building software by describing what you want in natural language and using AI to generate, modify and improve the code.' },
        { term: 'Natural Language', definition: 'Everyday human language, like English, instead of a programming language.', drafted: true },
      ],
      quiz: [], recall: [],
    },

    {
      id: 'c03', number: 3, moduleId: 'm1', estMinutes: 6,
      title: 'Meet Your New AI Coding Partners',
      objectives: ['Understand how AI assistants and coding agents help people build software.', 'Tell a chat assistant and a coding agent apart.', 'Meet some popular AI coding tools.'],
      cards: [
        { title: 'Beyond conversation.', body: [
          "You've probably used ChatGPT or Gemini to ask questions, write emails, generate ideas or explain something.",
          "But there's another category of AI tools that can work directly with software projects. These are AI coding assistants and coding agents.",
          'They take AI beyond conversation and bring it into the actual development process.',
        ] },
        { title: 'Chat assistants vs coding assistants.', body: [
          'A regular chat assistant responds to your messages. For example, you might ask: “How do I create a login page?” It can explain the process and generate example code.',
          'A coding assistant can work more directly with a project. Depending on the tool and permissions, it can inspect files, make edits, run commands and help you test the result.',
        ], columns: [
          { label: 'Chat assistant', items: ['Explains, suggests, answers and generates content.'] },
          { label: 'Coding assistant', good: true, items: ['Can work directly with your project files and development tools.'] },
        ] },
        { title: 'What is an AI coding agent?', body: [
          'A coding agent is an AI-powered system that can work towards a development goal by using tools and taking multiple steps.',
          'Imagine telling an agent: “Add a contact form to this website and make sure it works.” Depending on its capabilities and permissions, it might:',
        ], ordered: true, list: ['Inspect the existing website.', 'Identify where the form belongs.', 'Create or modify the necessary files.', 'Connect the form to the appropriate functionality.', 'Run the project and check for errors.', 'Make corrections when problems are found.'],
          after: ['Instead of only giving you a code snippet, it can help perform a sequence of actions inside the project.'] },
        { title: 'A simplified coding agent workflow.', body: [], ordered: true,
          list: ['Receive your instruction', 'Inspect the existing project', 'Plan the required changes', 'Use tools to make changes', 'Run checks and review the result', 'Report what was completed and what needs attention'],
          after: ["An agent doesn't have unlimited abilities. Its actions depend on the tools available, permissions granted, project setup and the quality of your instructions. Important changes still need human review."] },
        { title: 'Meet some popular tools.', body: ['These are examples you may come across. The tools and their capabilities can change over time.'], list: [
          'Claude Code: an agentic coding tool that can work with project files and developer tools through a terminal and supported integrations.',
          'OpenAI Codex: an AI coding agent that can help with software development tasks, including writing, reviewing and changing code.',
          'Cursor: a code editor built around AI assistance, helping developers understand and modify projects.',
          'Google Antigravity: an AI-first development environment designed around agent-driven software building.',
        ], links: [
          { text: 'Claude Code', href: 'https://www.anthropic.com/claude-code' },
          { text: 'OpenAI Codex', href: 'https://openai.com/codex/' },
          { text: 'Cursor', href: 'https://cursor.com' },
          { text: 'Google Antigravity', href: 'https://antigravity.google' },
        ] },
        { title: 'Why coding agents are different.', body: [
          'The important shift is moving from “AI, tell me how to do this.” to “AI, help me do this inside my project.”',
          'That is a significant change in how individuals can approach software development.',
        ] },
        { title: 'Keep control.', tone: 'warning', body: ['Agents can also make incorrect changes, misunderstand requirements or introduce security problems. You need to review their work and control what they can access.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['AI coding agents are not just answering questions. They can help perform real development work. Learning how to guide, supervise and review them is becoming an important skill.'] },
      ],
      activities: [
        { type: 'sort', id: 'c03-agent', title: 'What can a coding agent do?',
          prompt: 'For each statement, choose whether an AI coding agent can do it.',
          buckets: ['Yes', 'No'],
          items: [
            { text: 'Inspect an existing project and explain how its files are organised.', bucket: 0, why: 'Agents can read a project and describe its structure.', drafted: true },
            { text: 'Make changes to several files to add a new feature.', bucket: 0, why: 'Agents can edit several files as part of one task.', drafted: true },
            { text: 'Guarantee that an application has no security vulnerabilities.', bucket: 1, why: 'No tool can guarantee that. Security still needs human review and testing.', drafted: true },
            { text: 'Run a project command and inspect the result.', bucket: 0, why: 'With permission, agents can run commands and read the output.', drafted: true },
            { text: 'Know your business requirements without you explaining them.', bucket: 1, why: 'An agent only knows what you tell it. Clear requirements come from you.', drafted: true },
          ] },
      ],
      keyTerms: [
        { term: 'Chat Assistant', definition: 'An AI that responds to your messages: it explains, suggests, answers and generates content.' },
        { term: 'Coding Assistant', definition: 'An AI tool that can work directly with your project files and development tools.' },
        { term: 'Coding Agent', definition: 'An AI-powered system that works towards a development goal by using tools and taking multiple steps.' },
      ],
      quiz: [], recall: [],
    },

    {
      id: 'c04', number: 4, moduleId: 'm1', estMinutes: 6,
      title: 'What Can One Person Build Today?',
      objectives: ['Recognise the different types of projects you can create with AI.', 'Identify ways to turn AI-assisted building into services, products or business opportunities.'],
      cards: [
        { title: 'This is where it becomes real.', body: [
          "You don't need to imagine some futuristic technology. Think about the digital products and services people already use every day.",
          'Many of these can now be explored and prototyped with AI assistance.',
        ] },
        { title: 'Websites and online businesses.', body: ['A website is one of the most accessible starting points. With AI-assisted tools, you can work towards building:'],
          list: ['Business websites.', 'Restaurant and salon websites.', 'Real estate property websites.', 'Car rental websites.', 'Portfolio websites.', 'Online stores.', 'Booking and enquiry platforms.'],
          after: ['For example, a freelancer could create a website for a local business and charge for the service.', "But the value isn't simply generating a page. It is understanding what the business needs and delivering a working solution."] },
        { title: 'Mobile apps and web applications.', body: ['You can also explore more interactive products. Examples include:'],
          list: ['Fitness trackers.', 'Expense trackers.', 'Task management applications.', 'Appointment booking apps.', 'Customer portals.', 'Learning platforms.', 'Inventory management tools.'],
          after: ['A web application is a website that provides interactive functionality, often involving accounts, saved data or personalised experiences.', 'A mobile app is designed for use on mobile devices and can use device-specific features.', 'AI can help you build both, but the complexity depends on what you want the product to do.'] },
        { title: 'SaaS products and subscription tools.', body: [
          'One interesting opportunity is creating a small software product that solves a specific problem.',
          'SaaS stands for Software as a Service. Instead of selling a software download once, a business provides access to a software service, often through a subscription. Examples:',
        ], list: ['A booking management tool for salons.', 'A lead tracking dashboard for real estate agents.', 'An invoice management tool for freelancers.', 'A social content planning application.', 'A customer feedback platform.'],
          after: ["You don't need to build the next giant software platform. Sometimes a small tool that solves one annoying problem for a specific group of people can be valuable."] },
        { title: 'Turning skills into income.', body: ['AI-assisted building can open different routes to earning money.'], list: [
          'Freelance services: build websites, landing pages and simple business tools for clients.',
          'Digital products: create and sell website templates, UI assets, starter projects or other useful digital resources.',
          'Your own software product: build a tool around a specific problem and explore selling access to it.',
          'Business solutions: help businesses improve their processes using custom tools and AI-powered workflows.',
        ] },
        { title: 'A realistic reminder.', tone: 'warning', body: ["AI reduces some barriers to creating products, but it doesn't automatically provide customers, sales or business success. You still need to identify a real problem, deliver quality and find people willing to pay."] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['You can use AI-assisted building for freelance work, digital products, business solutions or your own software ideas. The opportunity starts with solving a real problem, not simply making something because AI can.'] },
      ],
      activities: [
        { type: 'pick', id: 'c04-build', title: 'What would you build?',
          prompt: 'Choose an idea and discover a possible direction. Which one interests you most?',
          options: [
            { text: 'A website for local businesses', label: 'Freelance service',
              summary: 'Find a local business with an outdated website. Create a better experience and offer website development as a service.',
              steps: ['Choose a business category.', 'Study what customers need from its website.', 'Create a design and first version with AI.', 'Test it on mobile and desktop.', 'Present the finished solution to the business.'] },
            { text: 'A simple mobile app', label: 'Your first app',
              summary: 'Pick one everyday task people repeat, like tracking habits or expenses, and build a small app that makes it easier.',
              steps: ['Choose one task and one type of user.', 'List the three screens the app needs.', 'Build a first version with AI.', 'Test it on your own phone for a week.', 'Ask a few people to try it and improve it.'], drafted: true },
            { text: 'A subscription software tool', label: 'Small SaaS product',
              summary: 'Solve one annoying problem for a specific group, like salons or freelancers, and offer the tool as a monthly service.',
              steps: ['Talk to people in one niche about their problems.', 'Pick the problem they would pay to solve.', 'Build the simplest useful version with AI.', 'Let a few users try it for free.', 'Improve it and decide on a fair price.'], drafted: true },
            { text: 'An AI-powered business workflow', label: 'Business solution',
              summary: 'Find a repetitive task in a business, like answering enquiries or preparing reports, and automate part of it with AI.',
              steps: ['Watch how the task is done today.', 'Write down each step and where time is lost.', 'Build a small workflow that handles one step.', 'Test it with real examples and check the results.', 'Show the business the time it saves.'], drafted: true },
          ] },
      ],
      keyTerms: [
        { term: 'Web Application', definition: 'A website that provides interactive functionality, often with accounts, saved data or personalised experiences.' },
        { term: 'Mobile App', definition: 'An application designed for mobile devices that can use device-specific features.' },
        { term: 'SaaS', definition: 'Software as a Service: access to software provided as a service, often through a subscription.' },
      ],
      quiz: [], recall: [],
    },

    {
      id: 'c05', number: 5, moduleId: 'm1', estMinutes: 5,
      title: 'From Experimenting to Building Something Real',
      objectives: ['Understand why testing, technical knowledge and human judgement still matter.', 'Identify a realistic first project you could start building.'],
      cards: [
        { title: 'Impressive is not the same as working.', body: [
          'You have seen how AI can help create websites, applications and software products.',
          'But there is a difference between generating something that looks impressive and building something that actually works.',
          'This final chapter explains why understanding the fundamentals still matters.',
        ] },
        { title: 'A demo vs a real product.', body: [
          'Imagine you ask AI to create a customer booking application. The first version looks beautiful. It has a calendar, booking buttons and a dashboard.',
          'But what happens when someone actually submits a booking?',
        ], list: ['Does the information get saved?', 'Can the customer return and see their booking?', 'Does the business receive the enquiry?', 'Can two customers accidentally book the same slot?', 'Is private customer information protected?'],
          after: ['A good-looking interface is only one part of an application. Real products also need working functionality, data handling, reliability, security and testing.'] },
        { title: 'Why understanding the basics matters.', body: ["You don't need to become an expert in every programming language. But you should understand the main building blocks."],
          table: { head: ['What to understand', 'Why it matters'], rows: [
            ['Frontend', 'What users see and interact with'],
            ['Backend', 'How application logic works'],
            ['Database', 'Where information is stored'],
            ['APIs', 'How different services communicate'],
            ['Authentication', 'How users sign in and access accounts'],
            ['Security', 'How to protect data and systems'],
            ['Deployment', 'How to make your project available online'],
          ] },
          after: ['These concepts help you give better instructions, recognise problems and make informed decisions when working with AI.'] },
        { title: 'Become the person who guides the AI.', body: [
          'The most useful mindset isn\'t: “I need AI to build everything for me.”',
          'It\'s: “I understand what I want to build, I can guide AI towards it, and I can evaluate the result.” A confident builder can:',
        ], list: ['Explain an idea clearly.', 'Break a large project into smaller tasks.', 'Choose appropriate tools.', 'Understand the components of a product.', 'Review AI-generated work.', 'Identify errors and ask better questions.', 'Test before releasing something to other people.'],
          after: ['AI can become a powerful working partner, but you remain responsible for the product.'] },
        { title: 'Your first project starts with a problem.', body: ['Before opening an AI coding tool, ask three simple questions:'], ordered: true,
          list: ['What problem am I trying to solve?', 'Who will use what I build?', 'What is the simplest useful version I can create?'],
          after: ["You don't have to start with a complicated project. A small, useful solution is often a better first step."] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['AI gives you a new way to build. Understanding the fundamentals gives you more control over what you build. The goal is not just to generate code. It is to create something useful that you can understand, test and improve.'] },
      ],
      activities: [
        { type: 'multi', id: 'c05-check', title: 'The real product check',
          prompt: 'AI has created a customer login page for your new application. It looks perfect. What should you check before releasing it? Select the checks you would perform.',
          options: [
            { text: 'Can users actually create accounts and sign in?', correct: true },
            { text: 'Are passwords and sensitive information handled securely?', correct: true },
            { text: 'Does the application protect pages that require login?', correct: true },
            { text: 'Does the system work on mobile devices?', correct: true },
            { text: 'Have I tested the main user journeys and errors?', correct: true },
          ],
          explanation: 'All five matter. A page that looks perfect still needs working sign-in, secure data, protected pages, mobile support and testing before real people use it.', drafted: true },
      ],
      keyTerms: [
        { term: 'Frontend', definition: 'The part of a product people see and interact with, like pages, buttons and forms.', drafted: true },
        { term: 'Backend', definition: 'The behind-the-scenes logic that processes requests and makes features work.', drafted: true },
        { term: 'Database', definition: 'Where an application stores its information, like users, bookings or orders.', drafted: true },
        { term: 'API', definition: 'A way for different services and applications to communicate with each other.', drafted: true },
        { term: 'Authentication', definition: 'How users sign in and prove who they are before accessing their accounts.', drafted: true },
      ],
      practiceLabel: 'Final assessment',
      // Final assessment (from the program document).
      quiz: [
        { q: 'What is vibe coding?', options: ['Writing every line of code manually', 'Using natural language and AI to help build software', 'Creating only AI-generated images'], correctIndex: 1,
          explanation: 'Vibe coding means describing what you want in natural language and using AI to help generate, modify and improve the code.' },
        { q: 'What is the main difference between a chat assistant and a coding agent?', options: ['A coding agent can work directly with project tools and files', 'A coding agent only generates longer answers', 'A chat assistant cannot understand questions'], correctIndex: 0,
          explanation: 'A coding agent can use tools and take multiple steps inside your project. A chat assistant mainly answers and explains.' },
        { q: 'Which of these could an individual explore building with AI?', options: ['Only simple text documents', 'Only images', 'Websites, apps, business tools and software products'], correctIndex: 2,
          explanation: 'One person can now explore websites, applications, business tools and even software products with AI assistance.' },
        { q: 'Does AI-generated software automatically become a reliable product?', options: ['Yes, if it looks professional', 'No, it needs testing, review and improvement', 'Yes, because AI checks everything'], correctIndex: 1,
          explanation: 'A good-looking result still needs working functionality, security, testing and review before it is a real product.' },
        { q: 'Why is learning software development fundamentals useful when using AI?', options: ['It helps you guide AI, understand problems and evaluate results', 'It means you never need AI again', 'It guarantees that every project will make money'], correctIndex: 0,
          explanation: 'Understanding the building blocks helps you give better instructions, spot problems and judge what AI produces.' },
      ],
      recall: [],
    },
  ],

  completion: {
    title: "You've completed The New Way of Building!",
    lead: "You've explored a new way of creating, working and building with AI.",
    explored: ['The changing world of AI-assisted building', 'Vibe coding and natural-language development', 'AI coding assistants and coding agents', 'Building websites, applications and software products', 'Turning ideas into practical projects and opportunities', 'Why development fundamentals still matter'],
    message: ["You now understand the possibilities. The next challenge is learning how to build confidently, understand what's happening behind the code and take control of your projects."],
    next: [{ program: 'vibe-coder-to-developer', eyebrow: 'Your next step', text: "You've discovered how AI can help you create software. Now learn the foundations that help you understand, guide, troubleshoot and build reliable websites and applications.", cta: 'See the flagship program' }],
  },
};
