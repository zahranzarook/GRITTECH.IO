// GRIT Academy — Free Course 01: Understanding AI.
// Content is data only: the learning engine (src/academy/) renders it. Card text follows the course document.
// Items marked `drafted: true` were written to complete an activity or knowledge check the document described
// but did not spell out in full. Review them before launch.
export default {
  id: 'understanding-ai',
  kind: 'free',
  title: 'Understanding AI',
  subtitle: 'From Generative AI to AI Agents',
  label: 'Free · Mini program',
  noun: 'program',
  level: 'Beginner friendly',
  estMinutes: '25–30',
  intro: [
    'Artificial intelligence is changing how we work, create and interact with technology. But AI is much bigger than asking ChatGPT a question.',
    'In this interactive mini program, discover what AI actually is, how generative AI works, what makes AI agents different, and where this technology is heading.',
    'No programming knowledge required. Just curiosity.',
  ],
  badge: { id: 'ai-explorer', name: 'AI Explorer', icon: 'b-compass' },
  cover: '/media/academy/understanding-ai/cover.webp',
  hashtags: ['#LearningAI', '#UnderstandingAI', '#GenerativeAI', '#GritTechIO'],

  videos: {
    evolution: {
      title: 'The Evolution of AI — From Smart Machines to AI Agents',
      src: '/media/academy/understanding-ai/evolution-of-ai-720.mp4',
      poster: '/media/academy/understanding-ai/evolution-of-ai-poster.webp',
      seconds: 157,
      transcript: [
        'Imagine having a computer that could recognise your face, understand your voice, write a story, create an image and even help you complete your daily tasks.',
        'Sounds futuristic?',
        'Well, some of this is already happening.',
        "But artificial intelligence didn't begin with ChatGPT.",
        'For years, AI has been working quietly behind the scenes.',
        'It helps email systems detect spam, maps predict traffic, streaming platforms recommend videos and banks identify unusual transactions.',
        'This is often called traditional AI.',
        'These systems are designed to recognise patterns, analyse information and make predictions.',
        'Then something big happened.',
        'Generative AI.',
        'Instead of only analysing information, AI systems could now create things.',
        'Write an email. Generate an image. Produce a video. Write computer code. Explain a complicated topic.',
        'Tools like ChatGPT and Gemini brought this technology into everyday life.',
        'At the centre of many of these experiences are Large Language Models, or LLMs.',
        'These models learn patterns in language and use them to generate responses to our instructions.',
        "But here's where things get even more interesting.",
        "What if AI didn't just answer your questions?",
        'What if it could actually help you complete tasks?',
        'Imagine asking an AI assistant to research five businesses.',
        'Instead of simply telling you how to do it, the system could search for information, organise the results, compare the businesses and prepare a report.',
        'This is where AI agents come in.',
        'An AI agent can use a model, tools, information and instructions to work towards a goal.',
        'Some systems can even coordinate multiple agents and applications to complete larger workflows.',
        "And that's an important shift.",
        "We're moving from AI that mainly helps us generate content to AI systems that can help us take action.",
        'Of course, these systems still need proper permissions, security and human oversight.',
        'So where are we heading?',
        'More capable assistants. Smarter applications. Automated workflows. AI-powered businesses.',
        'And technology that allows people to build things that once required entire teams.',
        "You don't need to become an AI engineer to understand this shift.",
        'But understanding the foundations will help you use these tools more confidently, recognise their limitations and see the opportunities ahead.',
        'Welcome to the world of AI.',
        "Let's explore it together.",
      ],
    },
  },

  modules: [
    { id: 'm1', title: 'Understanding AI', lessonIds: ['c01', 'c02', 'c03', 'c04', 'c05'] },
  ],

  lessons: [
    {
      id: 'c01', number: 1, moduleId: 'm1', estMinutes: 4,
      title: 'AI Is Bigger Than You Think',
      video: 'evolution',
      objectives: [
        'Understand what artificial intelligence means.',
        'Recognise AI in everyday life.',
        'Understand the difference between traditional AI and generative AI.',
      ],
      cards: [
        { title: 'What is AI?', body: [
          'Artificial Intelligence (AI) is technology that allows computers to perform tasks that normally require some form of human intelligence.',
          'These tasks can include recognising images, understanding language, identifying patterns, making predictions and helping solve problems.',
          "AI doesn't mean a computer is automatically thinking or feeling like a human. It means a computer system is performing tasks using techniques designed to produce intelligent-looking results.",
        ] },
        { title: "You've been using AI for years.", body: ["AI isn't something that started with ChatGPT.", 'Think about:'],
          list: ['Your phone recognising your face.', 'Google Maps estimating traffic.', 'Email systems identifying spam.', 'Streaming platforms recommending videos.', 'Banks detecting unusual transactions.'],
          after: ['These are examples of AI being used to recognise patterns, make predictions or support decisions.'] },
        { title: 'Traditional AI vs Generative AI.', body: [
          'Traditional AI is often designed to analyse information, recognise patterns, classify things or make predictions.',
          'Generative AI can create new content, such as text, images, audio, video and code.',
          'For example:',
        ], list: ['Traditional AI: Identify whether an email looks like spam.', 'Generative AI: Write an email based on your instructions.'] },
      ],
      activities: [
        { type: 'sort', id: 'c01-sort', title: 'Traditional or Generative?',
          prompt: 'Sort each example into the right kind of AI.',
          buckets: ['Traditional AI', 'Generative AI'],
          items: [
            { text: 'Your email system identifies a suspicious message.', bucket: 0, why: 'It analyses a message and classifies it. That is traditional AI.' },
            { text: 'An AI tool creates a product advertisement from a text instruction.', bucket: 1, why: 'It creates new content from an instruction. That is generative AI.' },
            { text: 'A streaming platform recommends a movie.', bucket: 0, why: 'It finds patterns in what you watch and makes a prediction.' },
            { text: 'An AI tool generates a picture of a futuristic city.', bucket: 1, why: 'It creates a brand-new image.' },
            { text: 'Your phone recognises your face.', bucket: 0, why: 'It recognises a pattern. Nothing new is created.', drafted: true },
            { text: 'An AI writes an email based on your instructions.', bucket: 1, why: 'It writes new text for you.', drafted: true },
          ] },
      ],
      keyTerms: [
        { term: 'Artificial Intelligence', definition: 'Technology that lets computers perform tasks that normally need some form of human intelligence, like recognising images or understanding language.' },
        { term: 'Generative AI', definition: 'AI that creates new content, such as text, images, audio, video and code.' },
      ],
      quiz: [
        { q: 'Which of these is the best description of AI?', options: [
          'Technology that lets computers perform tasks that normally need some form of human intelligence.',
          'A computer that thinks and feels exactly like a human.',
          'Any program that connects to the internet.',
        ], correctIndex: 0, explanation: "AI performs tasks that produce intelligent-looking results. It doesn't mean the computer is thinking or feeling like a human.", drafted: true },
        { q: 'Banks detecting unusual transactions is an example of…', options: ['Traditional AI', 'Generative AI', 'Not AI at all'], correctIndex: 0,
          explanation: 'Spotting unusual transactions means recognising patterns and making predictions. That is traditional AI.', drafted: true },
      ],
      recall: [
        { prompt: 'AI that can create new content, like text, images and code, is called ___ AI.', answer: 'Generative', accept: ['generative', 'generative ai'], drafted: true },
      ],
    },

    {
      id: 'c02', number: 2, moduleId: 'm1', estMinutes: 5,
      title: 'Generative AI: AI That Creates',
      objectives: ['Understand generative AI.', 'Recognise common types of generated content.', 'Understand the role of prompts.'],
      cards: [
        { title: 'What does generative mean?', body: ['Generative means creating something new.', 'Generative AI systems can produce text, images, music, speech, video and computer code based on patterns learned during training.'] },
        { title: 'One technology, many possibilities.', body: ['Examples include:'],
          list: ['Text: ChatGPT and Gemini.', 'Images: AI image generators.', 'Audio: AI voice and music generation.', 'Video: AI video generation tools.', 'Code: AI coding assistants.'],
          after: ['The tools may look different, but they share the ability to generate content from instructions or other inputs.'] },
        { title: 'What is a prompt?', body: ['A prompt is the instruction or input you give an AI system.', 'Compare these two prompts:'],
          compare: ['“Write something about marketing.”', '“Write a friendly 100-word Instagram caption introducing a new coffee shop in Dubai.”'],
          after: ['The second gives the AI more useful direction.', "Better instructions often lead to more relevant results, although they don't guarantee accuracy."] },
        { title: 'Is AI always correct?', tone: 'warning', body: ['No.', 'Generative AI can produce convincing but incorrect information. This is sometimes called a hallucination.', 'Always review important information, especially facts, calculations, legal matters and business decisions.'] },
      ],
      activities: [
        { type: 'multi', id: 'c02-prompt', title: 'Improve the prompt',
          prompt: 'Weak prompt: “Write something about marketing.” Which details would make it more useful? Pick all that apply.',
          options: [
            { text: 'Say what to write: an Instagram caption.', correct: true },
            { text: 'Give a length: about 100 words.', correct: true },
            { text: 'Say what it is about: a new coffee shop in Dubai.', correct: true },
            { text: 'Set the tone: friendly.', correct: true },
            { text: 'Repeat the same request three times.', correct: false },
            { text: 'Add “be creative” and nothing else.', correct: false },
          ],
          explanation: 'Format, length, topic and tone all give the AI useful direction. Repeating yourself or saying “be creative” adds nothing it can act on.', drafted: true },
      ],
      keyTerms: [
        { term: 'Prompt', definition: 'The instruction or input you give an AI system.' },
        { term: 'Hallucination', definition: 'When generative AI produces information that sounds convincing but is incorrect.' },
      ],
      quiz: [
        { q: 'Which prompt gives the AI more useful direction?', options: [
          '“Write a friendly 100-word Instagram caption introducing a new coffee shop in Dubai.”',
          '“Write something about marketing.”',
        ], correctIndex: 0, explanation: 'It says what to write, how long, the tone and the topic.', drafted: true },
        { q: 'Does a better prompt guarantee a correct answer?', options: ['No, you should still review important information.', 'Yes, a detailed prompt is always accurate.'], correctIndex: 0,
          explanation: "Better instructions often lead to more relevant results, but they don't guarantee accuracy.", drafted: true },
      ],
      recall: [
        { prompt: 'When AI produces convincing but incorrect information, it is called a ___.', answer: 'Hallucination', accept: ['hallucination', 'hallucinations'], drafted: true },
      ],
    },

    {
      id: 'c03', number: 3, moduleId: 'm1', estMinutes: 4,
      title: 'Meet the LLM',
      objectives: ['Understand what an LLM is.', 'Understand tokens in simple terms.', 'Know why AI sometimes forgets or makes mistakes.'],
      cards: [
        { title: 'What is an LLM?', body: ['LLM stands for Large Language Model.', "It's a type of AI model trained on large amounts of text and other language data to recognise patterns and generate language.", 'ChatGPT, Gemini and many other conversational AI tools use language models.'] },
        { title: 'How does it answer?', body: ['An LLM processes the information you provide and generates a response based on patterns it has learned.', 'A simplified way to understand this is that it predicts what text should come next, piece by piece, based on the context.', "It doesn't simply search the internet for every answer, and it doesn't automatically know whether everything it generates is true."] },
        { title: 'What are tokens?', body: ['AI models process text in smaller pieces called tokens.', 'A token might represent a complete word, part of a word or punctuation.', 'The number of tokens matters because models have limits on how much information they can process in one interaction.'] },
        { title: 'What is a context window?', body: ['A context window is the amount of information a model can consider during an interaction.', "Think of it as the model's working space.", "A larger context window can allow it to handle longer conversations or documents, but it doesn't mean the model has unlimited memory."] },
      ],
      activities: [
        { type: 'tokens', id: 'c03-tokens', title: 'Token explorer',
          prompt: 'Tap “Split into tokens” to see how a model might break this sentence into pieces.',
          sentence: 'Tokenisation helps chatbots understand language.',
          pieces: ['Token', 'isation', ' helps', ' chat', 'bots', ' understand', ' language', '.'],
          note: 'This split is only an illustration. Real tokenisation depends on the model.' },
      ],
      keyTerms: [
        { term: 'Large Language Model', definition: 'An AI model trained on large amounts of text to recognise patterns and generate language. Often shortened to LLM.' },
        { term: 'Token', definition: 'A small piece of text a model processes: a whole word, part of a word or punctuation.' },
        { term: 'Context Window', definition: "The amount of information a model can consider during one interaction: its working space, not unlimited memory." },
      ],
      quiz: [
        { q: 'A simplified way to describe how an LLM answers is that it…', options: [
          'Predicts what text should come next, piece by piece.',
          'Searches the internet for every answer.',
          'Always knows whether its answer is true.',
        ], correctIndex: 0, explanation: "An LLM generates text from learned patterns. It doesn't search the web for every answer or automatically know what's true.", drafted: true },
        { q: 'What does a larger context window allow?', options: ['Longer conversations or documents.', 'Unlimited memory.', 'Perfect accuracy.'], correctIndex: 0,
          explanation: "A larger context window helps with longer inputs, but it doesn't mean unlimited memory.", drafted: true },
      ],
      recall: [
        { prompt: 'LLM stands for Large ___ Model.', answer: 'Language', accept: ['language'], drafted: true },
      ],
    },

    {
      id: 'c04', number: 4, moduleId: 'm1', estMinutes: 7,
      title: 'Agentic AI: From Answering to Doing',
      objectives: ['Understand what an AI agent is.', 'Identify the difference between a chatbot and an agent.', 'Understand tools, memory, planning and orchestration.'],
      cards: [
        { title: 'Chatbot vs AI Agent.', body: ['A chatbot usually responds to your messages.', 'An AI agent can use an AI model, tools and information to work through a task towards a goal.', 'A chatbot might tell you how to research five businesses.', 'An agent might search for those businesses, collect information, organise the results and prepare a report.'] },
        { title: 'Agents can use tools.', body: ['An AI agent may be connected to:'],
          list: ['Web search.', 'Files and documents.', 'Email services.', 'Databases.', 'APIs.', 'Other software applications.'],
          after: ['These tools allow an agent to interact with information and systems beyond the conversation itself.'] },
        { title: 'Planning and execution.', body: ['Instead of completing everything in one response, an agent can break a task into smaller steps.', 'For example, to prepare a market research report, it might:'],
          list: ['Understand the request.', 'Search for relevant businesses.', 'Collect useful information.', 'Organise and compare results.', 'Prepare a report.'], ordered: true },
        { title: 'What is agent memory?', body: ['Some agents can use stored information from previous interactions or task steps.', 'Memory can help an agent retain relevant context, preferences or results.', "However, memory isn't unlimited or automatically perfect. Systems need to manage what is stored, retrieved and updated."] },
        { title: 'What is orchestration?', body: ['Orchestration is coordinating different tools, agents and processes so they work together.', 'Imagine one agent researching, another organising information and a third checking the final output.', 'A coordinating system manages how the work moves between them.'] },
        { title: 'Do agents work completely on their own?', tone: 'warning', body: ['Not necessarily.', "Agents can make mistakes, use incorrect information or take actions you didn't intend.", 'They need appropriate permissions, clear limits and human oversight.'] },
      ],
      activities: [
        { type: 'compare', id: 'c04-compare', title: 'Chatbot or AI agent?',
          sides: [{ label: 'Chatbot', text: 'Explains how to find five businesses.' }, { label: 'AI Agent', text: 'Uses search tools to find and organise five businesses.' }],
          q: 'Which one is completing the task rather than just explaining it?', options: ['Chatbot', 'AI Agent'], correctIndex: 1,
          explanation: 'The agent uses tools to actually do the work. The chatbot only explains how.' },
        { type: 'order', id: 'c04-order', title: 'Build your first AI workflow',
          prompt: 'Goal: “Research three local businesses and prepare a comparison.” Tap the steps in the order an agent would do them.',
          steps: [
            { text: 'Understand the goal.', why: 'The agent needs to know what “done” looks like before it starts.' },
            { text: 'Search for information.', why: 'It uses a web search tool to find the businesses.' },
            { text: 'Collect relevant results.', why: 'It keeps only what matters for the comparison.' },
            { text: 'Compare the results.', why: 'It lines the businesses up side by side.' },
            { text: 'Prepare a report.', why: 'It writes the comparison into a document you can use.' },
          ] },
        { type: 'multi', id: 'c04-tools', title: 'Pick the tools',
          prompt: 'Which tools does this agent need most for that goal? Pick all that apply.',
          options: [
            { text: 'Web search', correct: true },
            { text: 'Files and documents', correct: true },
            { text: 'Email services', correct: false },
            { text: 'Databases', correct: false },
          ],
          explanation: 'Web search finds the businesses, and files and documents hold the finished comparison. Email or a database could help later, but the task doesn’t need them.', drafted: true },
      ],
      keyTerms: [
        { term: 'AI Agent', definition: 'A system that uses an AI model, tools and information to work through a task towards a goal.' },
        { term: 'Tool', definition: 'Something an agent is connected to, like web search, files, email, databases or APIs, so it can act beyond the conversation.' },
        { term: 'Orchestration', definition: 'Coordinating different tools, agents and processes so they work together.' },
      ],
      quiz: [
        { q: 'What is the main difference between a chatbot and an AI agent?', options: [
          'An agent can use tools to work through a task towards a goal.',
          'A chatbot can only answer in one language.',
          'An agent never makes mistakes.',
        ], correctIndex: 0, explanation: 'A chatbot usually responds to messages. An agent uses a model, tools and information to complete a task.', drafted: true },
        { q: 'Why do agents need human oversight?', options: [
          "They can make mistakes or take actions you didn't intend.",
          'They stop working without a person watching.',
          'They are not allowed to use tools.',
        ], correctIndex: 0, explanation: 'Agents need appropriate permissions, clear limits and human oversight.', drafted: true },
        { q: 'Coordinating different tools, agents and processes so they work together is called…', options: ['Orchestration', 'Tokenisation', 'Prompting'], correctIndex: 0,
          explanation: 'Orchestration manages how work moves between agents and tools.', drafted: true },
      ],
      recall: [
        { prompt: 'An agent breaks a big task into smaller steps. This is called ___ and execution.', answer: 'Planning', accept: ['planning'], drafted: true },
      ],
    },

    {
      id: 'c05', number: 5, moduleId: 'm1', estMinutes: 5,
      title: 'Where Is AI Heading?',
      objectives: ['Understand emerging AI capabilities.', 'Recognise how AI may change everyday work.', 'Understand why learning the fundamentals matters.'],
      cards: [
        { title: 'AI is moving beyond conversations.', body: ['AI is increasingly being connected to tools, applications, data and business workflows.', 'Instead of simply generating a response, AI systems can help complete multi-step tasks.'] },
        { title: 'The rise of AI assistants.', body: ['Imagine an assistant that can help organise your calendar, analyse documents, prepare reports and interact with the applications you use.', 'This is the direction many AI products are moving towards.'] },
        { title: 'AI-powered businesses.', body: ['Businesses can use AI to support customer service, marketing, research, software development, administration and internal operations.', "The opportunity isn't simply replacing people. It's finding ways for people and technology to work together more effectively."] },
        { title: 'What should you learn?', body: ["You don't need to become an AI researcher.", 'But understanding AI models, APIs, applications, automation, agents and data will help you make better decisions when using and building with these technologies.'] },
      ],
      activities: [
        { type: 'scenarios', id: 'c05-future', title: 'Choose the future',
          prompt: 'For each scenario, pick the technologies and capabilities it needs.',
          choices: ['Traditional AI', 'Generative AI', 'Tools', 'Planning', 'Memory', 'Orchestration'],
          scenarios: [
            { text: 'A bank flags an unusual card payment.', answer: ['Traditional AI'], why: 'Spotting unusual patterns is classic traditional AI.' },
            { text: 'A shop writes product descriptions from a short brief.', answer: ['Generative AI'], why: 'Writing new text from instructions is generative AI.' },
            { text: 'An assistant checks your calendar, finds a free slot and emails the attendees.', answer: ['Tools', 'Planning'], why: 'It needs tools (calendar, email) and a plan of steps.' },
            { text: 'Three agents research, organise and check a market report together, remembering your preferred format.', answer: ['Orchestration', 'Memory'], why: 'Several agents need coordinating, and remembering your format is memory.' },
          ], drafted: true },
      ],
      keyTerms: [],
      quiz: [
        { q: 'According to this chapter, what is the real opportunity of AI in business?', options: [
          'Finding ways for people and technology to work together more effectively.',
          'Replacing every employee.',
          'Only writing marketing posts.',
        ], correctIndex: 0, explanation: "The opportunity isn't simply replacing people. It's people and technology working together.", drafted: true },
        { q: 'Do you need to become an AI researcher to build with AI?', options: ['No, understanding the fundamentals is enough to make better decisions.', 'Yes, it is required.'], correctIndex: 0,
          explanation: 'Understanding models, APIs, applications, automation, agents and data helps you use and build with AI.', drafted: true },
      ],
      recall: [
        { prompt: 'AI connected to tools can help complete ___-step tasks.', answer: 'Multi', accept: ['multi', 'multiple', 'multi step'], drafted: true },
      ],
    },
  ],

  completion: {
    title: "You've completed Understanding AI!",
    lead: 'You explored the foundations of modern AI.',
    message: [
      "You've explored the foundations of artificial intelligence, from traditional AI and generative AI to large language models and autonomous agents.",
      'You now understand more than just how to use an AI chatbot.',
      "You have a foundation for understanding the technology that's shaping the next generation of software.",
      'But understanding AI is only one part of the picture.',
    ],
    next: {
      eyebrow: 'Ready to understand how it all works?',
      text: "You've learned about AI models and agents. But what about the websites, applications, databases, APIs and software systems behind them?",
      title: 'From Vibe Coder to Confident Developer',
      meta: '40 lessons · 8 modules · Beginner-friendly · Self-paced',
      price: '$19.99',
      priceNote: 'One-time payment · Lifetime access to this program',
      tagline: 'Understand what happens behind the code. Build with confidence.',
      cta: 'Explore the flagship program',
      href: '/pricing/#academy',
    },
  },
};
