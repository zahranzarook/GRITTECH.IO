// Paid program: Running a Business with AI. Content follows the program document (24 lessons, 8 chapters,
// 20 key terms, 15-question final assessment). Paid: $9.99 one-time, lifetime access, unlocked after purchase.
// Wording uses "program" (not "course") and does not name the Academy. Examples are kept location-neutral.
// Videos are not added yet: add `video: 'intro'` and a `videos.intro` entry on a lesson when they are ready.
export default {
  id: 'running-business-with-ai',
  kind: 'paid',
  price: 9.99,
  noun: 'program',
  title: 'Running a Business with AI',
  subtitle: 'Work smarter. Stay human. Build a better business.',
  label: 'Paid · Program',
  level: 'Beginner to intermediate',
  estMinutes: '90–120',
  intro: [
    'AI can help a business save time, improve communication, create better marketing, organise operations and discover new opportunities.',
    'But using AI everywhere isn’t necessarily smart business. Customers still want genuine communication, accurate information, reliable service and a business that understands their needs.',
    'This program teaches you how to introduce AI into your business without losing its personality. No programming experience is required.',
  ],
  badge: { id: 'ai-powered-business-builder', name: 'AI-Powered Business Builder', icon: 'b-trophy' },
  cover: '/media/academy/running-business-with-ai/cover.webp',
  hashtags: ['#AIForBusiness', '#SmallBusiness', '#WorkSmarter', '#GritTechIO'],

  // Video placeholder: none yet. Add videos.intro and a lesson `video: 'intro'` when they are ready.
  videos: {},

  modules: [
    { id: 'ch1', title: 'Chapter 01 · Understanding AI in Business', lessonIds: ['l01', 'l02', 'l03'] },
    { id: 'ch2', title: 'Chapter 02 · Keep Your Business Human', lessonIds: ['l04', 'l05', 'l06'] },
    { id: 'ch3', title: 'Chapter 03 · Communicating with AI', lessonIds: ['l07', 'l08', 'l09'] },
    { id: 'ch4', title: 'Chapter 04 · Your Business AI Toolkit', lessonIds: ['l10', 'l11', 'l12'] },
    { id: 'ch5', title: 'Chapter 05 · AI Marketing & Customer Experience', lessonIds: ['l13', 'l14', 'l15'] },
    { id: 'ch6', title: 'Chapter 06 · Automation & AI Workflows', lessonIds: ['l16', 'l17', 'l18'] },
    { id: 'ch7', title: 'Chapter 07 · Business Knowledge, Privacy & Safety', lessonIds: ['l19', 'l20', 'l21'] },
    { id: 'ch8', title: 'Chapter 08 · Implementing AI in Your Business', lessonIds: ['l22', 'l23', 'l24'] },
  ],

  lessons: [
    // ---------------------------------------------------------------- Chapter 01
    {
      id: 'l01', number: 1, moduleId: 'ch1', estMinutes: 5,
      title: 'AI Is Becoming Part of Everyday Business',
      objectives: ['See where AI fits into everyday business work.', 'Separate tasks that need judgement from repetitive ones.', 'Understand that AI is a tool, not a strategy.'],
      cards: [
        { title: 'AI is no longer just for tech companies.', body: [
          'A small salon can use AI to prepare marketing ideas. A restaurant can use it to organise customer feedback. A freelancer can use it to draft proposals. An online store can use it to prepare product descriptions.',
          'You don’t need to build your own AI model to benefit from this technology. You can use existing tools to assist with work that previously required more time and manual effort.',
        ] },
        { title: 'Think about a typical working day.', body: [
          'You might answer enquiries, prepare documents, create marketing content, check competitors, organise appointments and follow up with customers.',
          'Some of these tasks require your experience and judgement. Others are repetitive and follow a predictable pattern. That distinction matters.',
          'AI is especially useful when it helps reduce unnecessary effort without compromising the quality of your work.',
        ] },
        { title: 'Example: a small real estate agency.', body: [
          'An agent might spend time preparing property descriptions, researching neighbourhoods, responding to enquiries, preparing viewing schedules, creating marketing content and organising client information.',
          'AI can help prepare drafts, organise information and summarise research. But the agent still needs to verify property details, understand the buyer’s requirements and provide accurate advice.',
        ] },
        { title: 'Remember.', tone: 'warning', body: ['AI is a business tool, not a business strategy by itself.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['AI can support several everyday business functions. It does not need to replace the whole process, and the best starting point is a real business problem.'] },
      ],
      activities: [],
      keyTerms: [
        { term: 'Generative AI', definition: 'AI that creates content such as text, images and audio. Example: drafting a product description from a few facts you provide.' },
        { term: 'LLM', definition: 'A large language model: an AI system that understands and generates language. Example: the engine behind many writing and assistant tools.' },
      ],
      quiz: [
        { q: 'What is the most sensible way for a small business to begin using AI?', options: ['Replace every manual business activity immediately.', 'Buy as many AI subscriptions as possible.', 'Identify a repetitive task where AI can provide useful assistance.', 'Allow AI to make all business decisions.'], correctIndex: 2,
          explanation: 'Start with a real problem. Test whether AI improves the task before introducing it more widely.' },
      ],
      recall: [],
    },
    {
      id: 'l02', number: 2, moduleId: 'ch1', estMinutes: 5,
      title: 'The Five Areas Where AI Can Help',
      objectives: ['Recognise the five recurring business areas where AI helps.', 'Know when a task is not worth using AI for.'],
      cards: [
        { title: 'Five areas to look at.', body: ['Most businesses perform a number of recurring activities. Many can benefit from AI assistance.'],
          table: { head: ['Area', 'Where AI can help'], rows: [
            ['Marketing', 'Campaign ideas, captions, content calendars, audience research, adapting content for platforms'],
            ['Customer communication', 'Response drafts, FAQs, conversation summaries, categorising enquiries, follow-up messages'],
            ['Administration', 'Proposals, meeting summaries, organised documents, checklists, report summaries, internal procedures'],
            ['Research and planning', 'Competitor research, organising customer feedback, comparing ideas, research questions, initial plans'],
            ['Operations', 'Documenting processes, organising tasks, internal notifications, connecting apps, scheduling and reporting'],
          ] } },
        { title: 'Not every task needs AI.', body: ['If something is already quick, simple and reliable, adding another tool may create more work than it removes.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['The objective is better business performance, not maximum AI usage.'] },
      ],
      activities: [],
      keyTerms: [],
      quiz: [
        { q: 'Which activity is a good candidate for AI assistance?', options: ['Automatically approving every refund without checking the situation.', 'Drafting a weekly internal report from approved business information.', 'Inventing customer testimonials.', 'Making financial commitments without approval.'], correctIndex: 1,
          explanation: 'Preparing a report is a repeatable task that AI can assist with. Important business decisions and customer commitments need appropriate human oversight.' },
      ],
      recall: [],
    },
    {
      id: 'l03', number: 3, moduleId: 'ch1', estMinutes: 6,
      title: 'Finding Your First AI Opportunity',
      objectives: ['Judge a task by time, frequency, predictability, risk and value.', 'Choose a first AI experiment for your own business.'],
      cards: [
        { title: 'Start with where your business needs help.', body: ['Before choosing an AI tool, identify where your business needs help. Imagine you run a small clothing store that spends two hours on social media content, one hour answering common questions, three hours organising product information and thirty minutes on a weekly sales summary.', 'Which task should you start with? There isn’t one universal answer. Consider:'],
          list: ['Time: how long does this activity take?', 'Frequency: how often do you repeat it?', 'Predictability: does the task follow a consistent process?', 'Risk: what happens if the result is incorrect?', 'Value: would improving the task make a meaningful difference?'] },
        { title: 'A simple way to prioritise.', tone: 'takeaway', body: ['Begin with a frequent, repetitive, low-risk activity. Preparing draft captions may be a better first experiment than automating refund approvals.'] },
      ],
      activities: [
        { type: 'sort', id: 'l03-opportunity', title: 'AI Opportunity Finder',
          prompt: 'Sort each business activity: is it a good first AI opportunity, a task AI can assist with but a person must review, or a decision that stays human-led?',
          buckets: ['Good first AI opportunity', 'AI can assist, but needs human review', 'Keep this decision human-led'],
          items: [
            { text: 'Drafting social media captions.', bucket: 0, why: 'Frequent, low-risk and easy to review before posting.' },
            { text: 'Preparing a customer complaint response.', bucket: 1, why: 'AI can draft it, but a person should check the tone and facts.' },
            { text: 'Organising meeting notes.', bucket: 0, why: 'A repeatable task with little risk.' },
            { text: 'Approving a large customer refund.', bucket: 2, why: 'A financial decision that needs a person to approve it.' },
            { text: 'Summarising a weekly sales report.', bucket: 0, why: 'A good first opportunity, provided the data is verified.' },
          ] },
      ],
      keyTerms: [],
      projectPrompt: 'Write one task from your own business: how often it happens, roughly how long it takes, whether it includes sensitive information, and how AI might help. Save it as your first AI opportunity.',
      quiz: [],
      recall: [],
    },

    // ---------------------------------------------------------------- Chapter 02
    {
      id: 'l04', number: 4, moduleId: 'ch2', estMinutes: 5,
      title: 'Why AI Business Content Looks Generic',
      objectives: ['Understand why generic instructions produce generic content.', 'Compare a generic caption with a personal one.'],
      cards: [
        { title: 'Everyone sounds the same.', body: ['You have probably seen businesses publishing content that feels almost identical: the same expressions, the same promotional language, the same exaggerated promises and the same artificial-looking images.', 'AI tools work with patterns. If you provide a generic instruction, you often receive a generic result.'] },
        { title: 'The AI doesn’t know your business.', body: ['Asked to “write an Instagram caption for a luxury salon”, an assistant doesn’t know what makes your salon different, how your staff speak to customers, what customers appreciate, what your business believes in or what experience you actually provide.', 'So it produces a general answer based on common patterns.'] },
        { title: 'Example: generic versus personal.', columns: [
          { label: 'Generic AI caption', items: ['Experience the ultimate luxury and indulge in our premium beauty treatments. Book now and transform yourself!'] },
          { label: 'More personal version', good: true, items: ['Thinking about trying a new treatment? Our team can help you understand the options and choose something that suits your needs. Send us a message if you’d like to know more.'] },
        ], after: ['The second version is more natural and focuses on a real customer concern. It doesn’t need exaggerated language to communicate value.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['Generic instructions produce generic content. Give AI the real details about your business.'] },
      ],
      activities: [],
      keyTerms: [],
      quiz: [
        { q: 'Why does AI often produce generic business content?', options: ['AI cannot understand any business information.', 'The user may not have provided enough specific business context.', 'AI always uses the same sentence structure.', 'Human editing makes content less professional.'], correctIndex: 1,
          explanation: 'AI needs relevant context. Without information about the business, customers and brand personality, it may rely on generic patterns.' },
      ],
      recall: [],
    },
    {
      id: 'l05', number: 5, moduleId: 'ch2', estMinutes: 6,
      title: 'Teaching AI Your Brand Voice',
      objectives: ['Explain what a brand voice is and why consistency matters.', 'Write the five sections of a brand voice guide.'],
      cards: [
        { title: 'Your brand voice is how you communicate.', body: ['Two businesses can sell exactly the same service but communicate very differently. A premium property consultancy may use formal, concise language. A neighbourhood café may be friendly and conversational. A children’s clothing store may be playful. There is no single correct style. The important thing is consistency.'] },
        { title: 'Build your brand voice guide.', body: ['Create a document with five sections:'], ordered: true,
          list: ['Business identity: what does your business do, who does it serve and what makes it different?', 'Personality: choose three to five words that describe your business, such as friendly, confident, professional, approachable, playful, premium, direct or helpful.', 'Communication style: do you prefer short messages? Simple language? Are emojis appropriate? Do you use local expressions?', 'Words and phrases: list words you commonly use and words you want to avoid.', 'Brand boundaries: explain what the business should never claim, promise or communicate.'] },
        { title: 'Example: a speciality coffee shop.', body: ['Friendly and relaxed. Knowledgeable but not pretentious. Simple, natural language. Avoid exaggerated luxury expressions. Focus on the coffee, the people and the experience.', 'This gives AI a much better reference.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['Brand voice should be documented, so AI has a reference to work from.'] },
      ],
      activities: [],
      keyTerms: [
        { term: 'Brand Voice', definition: 'The recognisable way a business communicates. Example: a café that always sounds friendly, simple and unpretentious.' },
      ],
      quiz: [
        { q: 'What is the best way to teach an AI assistant your brand voice?', options: ['Tell it to sound professional.', 'Ask it to copy a competitor.', 'Provide your business context, preferred communication style, examples and boundaries.', 'Let it choose a personality.'], correctIndex: 2,
          explanation: 'The more relevant information you provide, the more closely the output can reflect your actual brand.' },
      ],
      recall: [],
    },
    {
      id: 'l06', number: 6, moduleId: 'ch2', estMinutes: 6,
      title: 'The Human Touch: What AI Should Not Replace',
      objectives: ['Identify the customer moments that should stay personal.', 'Rewrite a generic message into a human one.'],
      cards: [
        { title: 'Customers remember how they were treated.', body: ['A business is more than its marketing content. Customers remember how they were treated, whether their problems were understood and whether the business delivered what it promised. AI can help prepare communication, but it should not remove genuine human interaction.'] },
        { title: 'Keep these things personal.', list: ['Customer complaints: a generic automated reply can make a frustrating situation worse.', 'High-value sales conversations: important purchases need explanation, reassurance and individual attention.', 'Customer relationships: remembering preferences and following up thoughtfully builds loyalty.', 'Business opinions: AI can suggest ideas, but your judgement should shape the final message.', 'Real business stories: your team’s experiences and achievements are part of your identity.'] },
        { title: 'The human touch formula.', body: ['AI assistance + real business knowledge + human judgement = a better customer experience.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['Real experiences make communication distinctive. Keep customer relationships human wherever personal attention matters.'] },
      ],
      activities: [
        { type: 'write', id: 'l06-human', title: 'Make It Human',
          prompt: 'The generic AI message is: “Dear valued customer, we are delighted to provide you with an exceptional experience. Your satisfaction is our highest priority. Thank you for choosing us.” Rewrite it for this situation: a customer contacted a salon because their appointment was delayed by 20 minutes. Try a friendly tone, a short length, and an apology plus a solution.',
          placeholder: 'Hi, we’re sorry…',
          example: 'Hi! We’re sorry your appointment has been delayed. We understand your time is important. Our team is checking the schedule and will update you shortly. Thank you for your patience. This is still a draft: confirm the actual situation before sending it.',
          tips: ['Tone: friendly, professional or warm', 'Length: short or medium', 'Personal touch: apology, explanation or solution'] },
      ],
      keyTerms: [],
      quiz: [],
      recall: [],
    },

    // ---------------------------------------------------------------- Chapter 03
    {
      id: 'l07', number: 7, moduleId: 'ch3', estMinutes: 6,
      title: 'Asking vs Instructing',
      objectives: ['Tell a search-box question from a proper instruction.', 'Use the six-part business prompt framework.'],
      cards: [
        { title: 'Don’t use AI like a search box.', body: ['Many people ask a short question and expect a complete business solution, such as “Give me a marketing plan.” That isn’t necessarily a bad starting point, but it leaves too many questions unanswered: what business, what audience, what budget, what goal, which platform?', 'A better instruction gives the AI a clear task and enough context.'] },
        { title: 'The six-part business prompt framework.', ordered: true, list: ['Role', 'Context', 'Task', 'Audience', 'Style', 'Output format'] },
        { title: 'Example.', columns: [
          { label: 'Weak', items: ['Create social media content.'] },
          { label: 'Improved', good: true, items: ['You are helping me as a marketing assistant. I run a small perfume shop selling Arabic perfumes, oud and gift sets. Our audience includes people looking for personal fragrances and gifts. Prepare five Instagram content ideas for the coming week. Keep the tone warm, modern and elegant. Avoid exaggerated claims. Present each idea with a suggested visual and a short caption angle.'] },
        ], after: ['The second instruction gives the AI a direction.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['Provide relevant context and clear expectations. That is what turns a general answer into a useful one.'] },
      ],
      activities: [],
      keyTerms: [
        { term: 'Prompt', definition: 'An instruction given to an AI system. Example: “Write five captions for our spring treatment, warm and simple.”' },
        { term: 'Prompt Engineering', definition: 'Designing and improving instructions to get better results. Example: adding your audience and output format to a vague request.' },
      ],
      quiz: [
        { q: 'Which instruction is most useful?', options: ['“Make something good.”', '“Help me sell more.”', 'A prompt explaining the business, audience, task, style and expected output.', '“Act like the world’s best AI.”'], correctIndex: 2,
          explanation: 'Clear context and expectations make it easier for AI to produce relevant work.' },
      ],
      recall: [],
    },
    {
      id: 'l08', number: 8, moduleId: 'ch3', estMinutes: 6,
      title: 'Working With AI Through Follow-Up Instructions',
      objectives: ['Refine an AI answer with follow-up instructions.', 'Use AI to challenge your ideas.'],
      cards: [
        { title: 'The first answer is not the final result.', body: ['Think of AI as a junior assistant. You can review its work, explain what is wrong and ask for improvements.', 'Useful follow-up instructions include:'], list: ['“This sounds too formal. Make it more natural.”', '“Use shorter sentences.”', '“You misunderstood our audience. Here is more information.”', '“Give me three alternative approaches.”', '“Remove exaggerated claims.”', '“Use only the facts I have provided.”', '“Ask me questions before preparing the final version.”', '“Explain why you recommended this option.”'] },
        { title: 'Ask AI to challenge your ideas.', body: ['AI can be a critical thinking partner. Instead of asking it to agree with you, ask:'], list: ['What could go wrong?', 'What am I overlooking?', 'What assumptions am I making?', 'What are the disadvantages?', 'What would a customer dislike about this?', 'What information do I still need?'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['AI outputs can be refined. Your business knowledge should guide the process.'] },
      ],
      activities: [],
      keyTerms: [
        { term: 'Hallucination', definition: 'When AI produces false or unsupported information. Example: an invented opening date or a made-up customer quote. Always check facts.' },
      ],
      quiz: [
        { q: 'You receive a marketing plan from AI, but it doesn’t suit your customers. What should you do?', options: ['Publish it anyway.', 'Delete the tool.', 'Explain the missing context and ask AI to revise the plan.', 'Assume AI knows your customers better than you do.'], correctIndex: 2,
          explanation: 'AI outputs can be refined. Your business knowledge should guide the process.' },
      ],
      recall: [],
    },
    {
      id: 'l09', number: 9, moduleId: 'ch3', estMinutes: 6,
      title: 'Building Reusable Business Prompts',
      objectives: ['Turn a repeated task into a reusable prompt.', 'Build your own business prompt with the prompt builder.'],
      cards: [
        { title: 'Don’t start from zero every time.', body: ['If you perform the same task regularly, create reusable instructions. Examples include a weekly marketing planner, a customer response assistant, a product description writer, a proposal preparation assistant, a competitor research assistant and a meeting summary assistant.', 'A reusable prompt holds the information that rarely changes. You add the specific task details each time.'] },
        { title: 'Example: a weekly content planner.', body: ['“You are my business content assistant. Business: [business description]. Audience: [target customers]. Brand voice: [brand personality]. Services: [main services]. Every time I request a weekly content plan, prepare: 1. Three educational content ideas. 2. Two promotional content ideas. 3. One behind-the-scenes idea. 4. One customer-focused post. 5. Suggested captions and visuals. Avoid generic marketing expressions and unsupported claims. Ask me for missing information before preparing the final plan.”', 'This prompt can be reused and improved.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['Provide AI with relevant context, use the framework, refine with follow-ups and keep reusable instructions for repeated work.'] },
      ],
      activities: [
        { type: 'write', id: 'l09-builder', title: 'Prompt Builder',
          prompt: 'Fill in the details in one message: business type, main service or product, target audience, location, brand personality, the task you want AI to perform and your preferred output format. Then combine them into one reusable business prompt you can copy and reuse.',
          placeholder: 'Business type: … Main product or service: … Audience: … Brand personality: … Task: … Output format: …',
          example: 'You are my business content assistant. I run a small perfume shop selling Arabic perfumes, oud and gift sets. My audience is people looking for personal fragrances and gifts. Brand personality: warm, modern and elegant. Every week, prepare five Instagram ideas with a suggested visual and caption angle. Avoid exaggerated claims and ask me for any missing details first.' },
      ],
      keyTerms: [],
      projectPrompt: 'Save the reusable prompt you built and use it once this week for a real task. Note what you changed afterwards.',
      quiz: [],
      recall: [],
    },

    // ---------------------------------------------------------------- Chapter 04
    {
      id: 'l10', number: 10, moduleId: 'ch4', estMinutes: 5,
      title: 'General AI Assistants',
      objectives: ['Recognise the main general AI assistants.', 'Choose one to learn well before adding another.'],
      cards: [
        { title: 'General assistants cover many everyday tasks.', body: ['General AI assistants can support brainstorming, writing, research, planning and many other business tasks. Examples include ChatGPT, Claude, Google Gemini and Microsoft Copilot. Each connects to different services and features.', 'You don’t need to subscribe to all of them. Choose one that fits your daily work, learn to use it properly and only then add another subscription.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['A general assistant is a sensible starting point for varied everyday tasks.'] },
      ],
      activities: [],
      keyTerms: [],
      quiz: [
        { q: 'A small business wants help drafting emails, brainstorming offers and preparing documents. What should it explore first?', options: ['A complex automation platform.', 'A general AI assistant.', 'A custom-built AI model.', 'A video editing application.'], correctIndex: 1,
          explanation: 'A general assistant is a sensible starting point for varied everyday tasks.' },
      ],
      recall: [],
    },
    {
      id: 'l11', number: 11, moduleId: 'ch4', estMinutes: 6,
      title: 'Specialist Tools for Business Activities',
      objectives: ['Match tool categories to business problems.', 'Check a tool before you pay for it.'],
      cards: [
        { title: 'Different tools solve different problems.', table: { head: ['Area', 'Examples and use'], rows: [
          ['Design and content', 'Canva (marketing graphics, presentations, templates), Adobe Express (promotional designs), CapCut (video editing, subtitles, short-form content)'],
          ['Research and documents', 'Perplexity (online research and source discovery), NotebookLM (working with your own documents)'],
          ['Automation', 'Zapier and Make (connecting apps and creating automated workflows)'],
          ['Business organisation', 'Notion (documentation, projects, knowledge), HubSpot (contacts, leads, customer relationships)'],
        ] } },
        { title: 'Before choosing one, ask:', list: ['Does it solve a current problem?', 'Does it work with my existing software?', 'Is the free plan sufficient?', 'What data does it access?', 'Does it support my team’s needs?', 'What happens if I cancel the subscription?'], body: ['These tools are examples, not mandatory purchases.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['Specialist tools solve specific problems. Choose them based on actual needs, and check pricing, data policies and permissions.'] },
      ],
      activities: [],
      keyTerms: [
        { term: 'CRM', definition: 'Software for managing customer information and relationships. Example: a list of leads with the date of each enquiry and the next follow-up.' },
      ],
      quiz: [
        { q: 'You want to connect a website enquiry form to a spreadsheet and notify a team member. Which category of tool should you explore?', options: ['Video editing.', 'Workflow automation.', 'Image generation.', 'Presentation design.'], correctIndex: 1,
          explanation: 'Workflow automation tools connect applications and trigger actions when specific events occur.' },
      ],
      recall: [],
    },
    {
      id: 'l12', number: 12, moduleId: 'ch4', estMinutes: 6,
      title: 'Choosing a Toolkit Without Subscription Overload',
      objectives: ['Build a small starter toolkit.', 'Score a tool before you subscribe.'],
      cards: [
        { title: 'Collecting tools is the common mistake.', body: ['A small business may end up paying for five AI assistants, three design platforms and several automation services that overlap. That creates unnecessary expenses.', 'A simple starting point could be a general AI assistant, a design tool, a video editor, a research tool, a document assistant, an automation tool, an organisation tool and a customer management tool. Most businesses need only two or three of these to begin.'] },
        { title: 'Score each tool against five questions.', ordered: true, list: ['Does it solve a real problem?', 'Does it save time or improve quality?', 'Can I use it without unnecessary complexity?', 'Is the cost justified?', 'Are its privacy and access controls suitable?'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['Avoid unnecessary overlapping subscriptions. Choose tools that solve a problem you already have.'] },
      ],
      activities: [
        { type: 'sort', id: 'l12-toolkit', title: 'Build Your Starter Toolkit',
          prompt: 'Match each business need to the tool category that fits it best.',
          buckets: ['General AI assistant', 'Design', 'Video editing', 'Research', 'Automation', 'Customer management'],
          items: [
            { text: 'Writing and planning.', bucket: 0, why: 'A general assistant handles writing, planning and brainstorming.' },
            { text: 'Designing marketing content.', bucket: 1, why: 'Design tools create graphics, presentations and templates.' },
            { text: 'Editing videos.', bucket: 2, why: 'Video editors handle cutting, subtitles and short-form content.' },
            { text: 'Researching competitors.', bucket: 3, why: 'Research tools find and organise sources.' },
            { text: 'Automating repetitive tasks.', bucket: 4, why: 'Automation tools connect apps and trigger actions.' },
            { text: 'Organising customer relationships.', bucket: 5, why: 'Customer management tools track contacts and leads.' },
          ] },
        { type: 'write', id: 'l12-mytoolkit', title: 'My Starter AI Toolkit',
          prompt: 'Choose up to three tool categories you would start with. Write why you selected them, and what you will test first.',
          placeholder: 'Tool category 1, 2, 3… Why I chose them… What I will test first…',
          example: 'Tool category: general AI assistant, for writing and planning. Why: it solves my weekly content and email tasks. What I will test first: a weekly content plan from my reusable prompt, checked before I publish.' },
      ],
      keyTerms: [],
      quiz: [],
      recall: [],
    },

    // ---------------------------------------------------------------- Chapter 05
    {
      id: 'l13', number: 13, moduleId: 'ch5', estMinutes: 6,
      title: 'AI-Assisted Marketing That Still Feels Real',
      objectives: ['Plan content in four categories.', 'Spot unsupported claims in marketing.'],
      cards: [
        { title: 'Four content categories.', table: { head: ['Category', 'What it does', 'Example'], rows: [
          ['Educational', 'Helps customers understand something useful', 'A salon explaining how to prepare for a treatment'],
          ['Behind the scenes', 'Shows the people and work behind the business', 'A restaurant showing how a dish is prepared'],
          ['Customer-focused', 'Answers common questions and explains how you help', 'A property agent explaining what buyers should check'],
          ['Promotional', 'Explains an actual offer or product', 'A perfume shop introducing a real gift collection'],
        ] } },
        { title: 'Ideas from AI, substance from you.', body: ['AI can help plan all four categories. But real photographs, accurate information, genuine opinions and actual experiences should shape the final content.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['Combine AI assistance with real business knowledge, original content and human editing. Do not invent testimonials, claims, offers or product details.'] },
      ],
      activities: [
        { type: 'multi', id: 'l13-review', title: 'Marketing Content Review',
          prompt: 'This fictional caption appears in a salon’s feed: “THE BEST SALON IN TOWN! Guaranteed to transform your appearance. Every customer loves us. Book now before it’s too late!” Select every problem you can see.',
          options: [
            { text: 'Unsupported superiority claim', correct: true },
            { text: 'Unverified customer claim', correct: true },
            { text: 'Unrealistic guarantee', correct: true },
            { text: 'Artificial urgency', correct: true },
            { text: 'No actual service information', correct: true },
          ],
          explanation: 'All five are problems. Rewrite it with real services, real availability and no claims you cannot back up.' },
        { type: 'write', id: 'l13-rewrite', title: 'Rewrite the caption',
          prompt: 'Rewrite the caption so it is honest and helpful.',
          placeholder: 'Looking for…',
          example: 'Looking for a little time for yourself? Explore our hair and beauty services, meet our team and find a treatment that suits your needs. Message us to check available appointments. Check this against your actual services and availability before publishing.' },
      ],
      keyTerms: [],
      quiz: [
        { q: 'Which is the strongest approach to AI-assisted marketing?', options: ['Publish AI-generated posts without checking them.', 'Use only AI-generated images.', 'Combine AI assistance with real business knowledge, original content and human editing.', 'Copy competitor content and ask AI to rewrite it.'], correctIndex: 2,
          explanation: 'AI can help with production, but the business must provide its own identity, facts and perspective.' },
      ],
      recall: [],
    },
    {
      id: 'l14', number: 14, moduleId: 'ch5', estMinutes: 5,
      title: 'Understanding Your Customers With AI',
      objectives: ['Use AI to group customer feedback into themes.', 'Verify AI conclusions before acting on them.'],
      cards: [
        { title: 'Organise feedback faster.', body: ['Imagine a restaurant receiving 100 customer comments. AI can help group them into themes such as food quality, waiting time, delivery, pricing, staff service and menu variety. The owner can then see which areas need attention.', 'AI summaries should not replace checking the original feedback. It may misread sarcasm, miss context or group unrelated comments together.'] },
        { title: 'Useful customer research tasks.', list: ['Categorise survey responses.', 'Summarise common complaints.', 'Identify frequently asked questions.', 'Prepare interview questions.', 'Organise customer suggestions.', 'Compare different customer segments.'], body: ['Never treat an AI-generated customer profile as a verified fact about every person in that group.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['AI can help organise information, but the business must verify important conclusions.'] },
      ],
      activities: [],
      keyTerms: [],
      quiz: [
        { q: 'A business uses AI to analyse customer feedback. What should the owner do with the result?', options: ['Treat every AI conclusion as fact.', 'Check the original feedback and verify important findings.', 'Delete negative comments.', 'Publish customer information publicly.'], correctIndex: 1,
          explanation: 'AI can help organise information, but the business must verify important conclusions.' },
      ],
      recall: [],
    },
    {
      id: 'l15', number: 15, moduleId: 'ch5', estMinutes: 5,
      title: 'Personalised Customer Communication',
      objectives: ['Tell real personalisation from inserting a name.', 'Know when a person should take over.'],
      cards: [
        { title: 'Personalisation starts with the customer’s situation.', body: ['Personalisation is making communication relevant to an individual. It is not putting someone’s name into a generic message.', 'Examples: a returning customer asking about a product they bought before, a customer requesting a particular appointment time, a buyer asking about a property with specific needs, or a customer following up on an unresolved issue.'] },
        { title: 'Example: an online store.', body: ['Customer: “Is this perfume suitable as a gift for someone who likes oud?” An AI-assisted response might retrieve verified product information and prepare a suggested reply. A person should check that the product matches the description and that the answer doesn’t invent characteristics.'] },
        { title: 'Important principle.', tone: 'warning', body: ['Personalisation must respect privacy. Use customer information only in ways they would reasonably expect, and collect only what the service needs.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['AI can prepare responses using approved information. A person should handle situations that need judgement, sensitivity or negotiation.'] },
      ],
      activities: [],
      keyTerms: [],
      quiz: [],
      recall: [],
    },

    // ---------------------------------------------------------------- Chapter 06
    {
      id: 'l16', number: 16, moduleId: 'ch6', estMinutes: 5,
      title: 'What Is Business Automation?',
      objectives: ['Describe a workflow step by step.', 'Know when AI is not needed for automation.'],
      cards: [
        { title: 'Automation is a sequence of steps.', body: ['Automation means using software to complete a sequence of tasks with less manual effort. A customer submits a website form. The system saves the details, notifies the right team member, sends an acknowledgement and creates a follow-up task. This is a workflow.', 'AI can make workflows more flexible by interpreting information, categorising requests or preparing draft responses. But AI is not required for every automation. A simple rule-based workflow may be cheaper, more reliable and easier to maintain.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['Automation connects repeatable steps. Use AI where interpretation helps, and keep simple rules where they work.'] },
      ],
      activities: [],
      keyTerms: [
        { term: 'Workflow', definition: 'A sequence of steps that moves a task toward completion. Example: enquiry in, team notified, reply sent, follow-up created.' },
        { term: 'Automation', definition: 'Using software to perform tasks with reduced manual effort. Example: sending a reminder automatically one day before an appointment.' },
      ],
      quiz: [
        { q: 'What is the best description of a workflow?', options: ['A random collection of applications.', 'A sequence of steps that moves a task toward completion.', 'A type of AI image.', 'A business logo.'], correctIndex: 1,
          explanation: 'A workflow describes how information or tasks move through a process.' },
      ],
      recall: [],
    },
    {
      id: 'l17', number: 17, moduleId: 'ch6', estMinutes: 6,
      title: 'AI Agents and Human Approval',
      objectives: ['Explain what an AI agent does and why it needs controls.', 'Choose the right level of automation.'],
      cards: [
        { title: 'Agents can act, so they need limits.', body: ['An AI agent works toward a goal, uses available tools and completes several steps within its permissions. A business research agent might search for companies, collect public information, organise the findings, prepare a summary and save a report for review.', 'That is different from a chatbot that only answers. But an agent’s ability to act brings risks: it may misread information, pick the wrong record, produce an inaccurate result, use a tool incorrectly, or take an action that needs human judgement.'] },
        { title: 'Three levels of AI-assisted work.', ordered: true, list: ['Assisted: AI prepares a draft and a person completes the task.', 'Human-approved: AI prepares an action and a person approves it before it runs.', 'Controlled automatic execution: the system performs a predefined, low-risk task within limited permissions.'], body: ['Start with the first level. Move toward more autonomy only after testing and adding controls.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['More autonomy requires stronger controls. Keep human approval for sensitive and consequential actions.'] },
      ],
      activities: [],
      keyTerms: [
        { term: 'AI Agent', definition: 'An AI system that pursues a goal and uses tools within assigned permissions. Example: an agent that drafts refund notes but cannot issue refunds.' },
        { term: 'Human-in-the-loop', definition: 'A process where a person reviews or approves an AI action before it happens. Example: a staff member approves every outgoing refund message.' },
      ],
      quiz: [
        { q: 'An AI agent prepares a customer refund. What is the safest approach for a business that has not yet established a trusted refund automation?', options: ['Allow it to issue the refund automatically.', 'Let the agent decide whether the customer deserves a refund.', 'Require a responsible employee to check and approve the refund.', 'Give the agent unrestricted access to the payment system.'], correctIndex: 2,
          explanation: 'Financial actions need suitable permissions and human approval. Automation should be introduced gradually.' },
      ],
      recall: [],
    },
    {
      id: 'l18', number: 18, moduleId: 'ch6', estMinutes: 7,
      title: 'Design Your First Business Workflow',
      objectives: ['Map a booking workflow in the right order.', 'Find the steps that need human approval.'],
      cards: [
        { title: 'Scenario: a salon gets booking enquiries.', body: ['Today the owner checks each form, messages the customer, checks the calendar, confirms the appointment and sends a reminder. Some steps can be improved.', 'A possible AI-assisted workflow: a customer submits an enquiry (the trigger). The system saves it and notifies the team. It sends an acknowledgement saying the team will confirm availability. AI may categorise the service or prepare a suggested response. A staff member checks the calendar and confirms. The system sends a reminder.', 'Notice what has not been automated: the system does not invent availability or make an unapproved booking.'] },
        { title: 'Key terms.', table: { head: ['Term', 'Meaning'], rows: [
          ['Trigger', 'The event that starts a workflow'],
          ['Action', 'Something the workflow does after the trigger'],
          ['Integration', 'A connection between two applications'],
          ['API', 'A method that lets software systems communicate'],
          ['Human approval', 'A person checks or authorises an action before it happens'],
        ] } },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['Human approval should remain for checking availability, confirming bookings and handling unusual requests.'] },
      ],
      activities: [
        { type: 'order', id: 'l18-sequence', title: 'Build a Workflow',
          prompt: 'Arrange the booking workflow in the correct order. Tap the steps in sequence.',
          steps: [
            { text: 'Customer submits enquiry.' },
            { text: 'Save enquiry information.' },
            { text: 'Notify team member.' },
            { text: 'Prepare suggested response.' },
            { text: 'Check appointment availability.' },
            { text: 'Confirm booking.' },
            { text: 'Send appointment reminder.' },
          ] },
        { type: 'multi', id: 'l18-approval', title: 'Which steps need a person?',
          prompt: 'Select the steps that should require human approval.',
          options: [
            { text: 'Checking appointment availability', correct: true },
            { text: 'Confirming the booking', correct: true },
            { text: 'Handling unusual requests', correct: true },
            { text: 'Saving the enquiry details', correct: false },
            { text: 'Sending the reminder for a confirmed appointment', correct: false },
          ],
          explanation: 'Availability, confirmations and unusual requests need a person. Saving details and sending confirmed reminders can be automated.' },
      ],
      keyTerms: [
        { term: 'Trigger', definition: 'The event that starts a workflow. Example: a customer submits a booking form.' },
        { term: 'Integration', definition: 'A connection between two applications. Example: a form tool sending entries to a spreadsheet.' },
        { term: 'API', definition: 'A method that lets software systems communicate. Example: a booking app sharing appointments with a calendar.' },
      ],
      projectPrompt: 'Map one repetitive task in your business: the trigger, each step, the information needed, and where a person must approve.',
      quiz: [],
      recall: [],
    },

    // ---------------------------------------------------------------- Chapter 07
    {
      id: 'l19', number: 19, moduleId: 'ch7', estMinutes: 5,
      title: 'Build Your Business Knowledge Base',
      objectives: ['List what a business knowledge base contains.', 'Build the six basic reference documents.'],
      cards: [
        { title: 'Give AI reliable information.', body: ['A knowledge base is an organised collection of information to use as a reference. It may include your business profile, products and services, pricing, FAQs, brand guidelines, policies and internal procedures.', 'If a customer asks, “Do you offer home delivery, and how much does it cost?”, an AI assistant can answer well only if the business has a verified delivery policy. Without reliable information, AI makes assumptions.'] },
        { title: 'Build six basic reference documents.', ordered: true, list: ['Business profile', 'Brand voice guide', 'Product and service information', 'Frequently asked questions', 'Business policies', 'Standard operating procedures'], body: ['Keep the documents updated and make sure old information is not accidentally used.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['A knowledge base helps AI access reliable business information instead of guessing.'] },
      ],
      activities: [],
      keyTerms: [
        { term: 'Knowledge Base', definition: 'An organised collection of reference information. Example: one document with your delivery areas, fees and opening hours.' },
        { term: 'RAG', definition: 'Retrieval-augmented generation: a method that looks up relevant information to help ground AI answers. Example: an assistant reading your FAQ before replying.' },
        { term: 'SOP', definition: 'A standard operating procedure: a documented way to complete a recurring task. Example: the steps for handling a delivery complaint.' },
      ],
      quiz: [
        { q: 'Why should a business create a knowledge base before using AI for business-specific questions?', options: ['To make AI sound more complicated.', 'To provide reliable business information instead of relying on guesses.', 'To replace every employee.', 'To remove the need for human review.'], correctIndex: 1,
          explanation: 'AI needs accurate reference information to prepare useful business-specific responses.' },
      ],
      recall: [],
    },
    {
      id: 'l20', number: 20, moduleId: 'ch7', estMinutes: 6,
      title: 'Understanding Privacy and Data Protection',
      objectives: ['Recognise information that needs care before it goes into an AI tool.', 'Apply data minimisation.'],
      cards: [
        { title: 'Business information can be sensitive.', body: ['Before uploading information to an AI tool, consider what it contains and whether you are authorised to share it. Examples needing care include customer contact details, payment information, passwords, employee records, confidential contracts, private financial documents, and medical or other sensitive personal information.', 'Do not assume a tool is safe for every type of data because it is popular or has a paid plan. Review the provider’s current data usage policies, retention settings, privacy controls, access permissions, business account features and contract terms.'] },
        { title: 'Data minimisation.', body: ['Only provide the information required for the task. To improve the wording of a customer email, you may not need the customer’s full name, address or phone number. Remove unnecessary personal details first.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['Share only what the task needs, and check the rules before you upload anything sensitive.'] },
      ],
      activities: [],
      keyTerms: [
        { term: 'Data Minimisation', definition: 'Sharing or collecting only the information needed. Example: removing a customer’s address before asking AI to rewrite an email.' },
      ],
      quiz: [
        { q: 'You want AI to help rewrite a customer email. The email contains the customer’s full name, phone number and home address. What is the better approach?', options: ['Upload everything without checking.', 'Share the information publicly.', 'Remove unnecessary personal details before using an appropriate tool.', 'Include the customer’s account password too.'], correctIndex: 2,
          explanation: 'Only share the information needed for the task and follow your business’s privacy requirements.' },
      ],
      recall: [],
    },
    {
      id: 'l21', number: 21, moduleId: 'ch7', estMinutes: 6,
      title: 'The Do’s and Don’ts of AI in Business',
      objectives: ['Use a permanent checklist for responsible AI use.', 'Judge real situations as acceptable, needs review or not acceptable.'],
      cards: [
        { title: 'Do.', list: ['Start with a real business problem.', 'Give AI accurate context.', 'Review important outputs.', 'Verify prices, facts and claims.', 'Use real business knowledge.', 'Protect customer information.', 'Test workflows before launch.', 'Give team members clear instructions.', 'Keep records of important processes.', 'Measure whether AI improves results.', 'Make it possible for customers to reach a human.', 'Review tool permissions regularly.'] },
        { title: 'Don’t.', tone: 'warning', list: ['Publish everything AI generates.', 'Allow AI to invent testimonials.', 'Misrepresent products using generated images.', 'Upload sensitive information without checking the rules.', 'Let AI handle complaints without appropriate oversight.', 'Automate important financial decisions blindly.', 'Give agents unnecessary access.', 'Assume paid tools automatically guarantee privacy.', 'Buy tools simply because they are trending.', 'Make your entire brand sound generic.', 'Use AI to make promises your business cannot keep.'] },
        { title: 'Three situations.', columns: [
          { label: 'AI prepares a product description; you check and edit it', good: true, items: ['Good practice'] },
          { label: 'AI creates a testimonial from someone who never bought', items: ['Not acceptable'] },
          { label: 'AI drafts a refund reply; staff review and send it', good: true, items: ['Good practice'] },
        ] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['Keep people responsible for important decisions, and control what AI can access.'] },
      ],
      activities: [
        { type: 'scenarios', id: 'l21-safety', title: 'Business AI Safety Check',
          prompt: 'For each situation, choose whether it is acceptable, needs review, or is not acceptable. Choose one answer per situation.',
          choices: ['Acceptable', 'Needs review', 'Not acceptable'],
          scenarios: [
            { text: 'AI creates a promotional caption containing an unverified claim.', answer: ['Needs review'], why: 'Check every claim before publishing.' },
            { text: 'A team member uploads an entire customer database to an AI assistant.', answer: ['Not acceptable'], why: 'Only with proper authorisation, safeguards and a justified need. Otherwise it is not acceptable.' },
            { text: 'An AI agent is given access to send emails without approval.', answer: ['Needs review'], why: 'It needs controls and approval before it sends anything.' },
            { text: 'AI prepares a draft reply to a routine question using an approved FAQ.', answer: ['Acceptable'], why: 'Acceptable with a suitable review before sending.' },
            { text: 'AI creates a fake customer review to make the business appear more popular.', answer: ['Not acceptable'], why: 'Fake reviews are never acceptable.' },
          ] },
      ],
      keyTerms: [
        { term: 'AI Governance', definition: 'The rules, responsibilities and controls for using AI in a business. Example: a written list of who may approve AI-drafted refunds.' },
      ],
      quiz: [],
      recall: [],
    },

    // ---------------------------------------------------------------- Chapter 08
    {
      id: 'l22', number: 22, moduleId: 'ch8', estMinutes: 5,
      title: 'Start Small, Then Improve',
      objectives: ['Run a small AI experiment on one task.', 'Measure whether it made the work better.'],
      cards: [
        { title: 'Start with one task.', body: ['You do not need a complete AI transformation project. A small online store that wants to improve its product descriptions could: prepare an approved product information sheet, create a reusable description prompt, generate three drafts, check the details, edit the final version, then publish and review the results.', 'After testing the process, decide whether it saves time and improves consistency. Only then consider automating more.'] },
        { title: 'Measure the result.', list: ['Time spent before and after', 'Number of corrections required', 'Quality of the final output', 'Customer response', 'Total tool cost'], body: ['If the result is not better, change the process or stop using the tool.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['AI should be measured by its impact on the business, not by how much it is used.'] },
      ],
      activities: [],
      keyTerms: [
        { term: 'KPI', definition: 'A measurable indicator of business performance. Example: hours saved per week on weekly reporting.' },
      ],
      quiz: [
        { q: 'A business introduces AI to prepare weekly reports. What should it measure?', options: ['How many AI tools it owns.', 'How impressive the technology looks.', 'Time saved, accuracy, quality and actual business value.', 'How many times employees use AI each day.'], correctIndex: 2,
          explanation: 'AI should be measured by its impact on the business, not by usage alone.' },
      ],
      recall: [],
    },
    {
      id: 'l23', number: 23, moduleId: 'ch8', estMinutes: 6,
      title: 'Your Seven-Day Business AI Plan',
      objectives: ['Follow a seven-day plan to introduce AI.', 'Review results honestly at the end of the week.'],
      cards: [
        { title: 'Day by day.', table: { head: ['Day', 'What to do'], rows: [
          ['1: Identify an opportunity', 'List five repetitive activities. Select one low-risk task to improve.'],
          ['2: Set up your assistant', 'Choose a suitable AI assistant. Give it your business profile and brand voice guide.'],
          ['3: Improve your marketing', 'Use AI to prepare a small content plan. Edit it with real information and your brand personality.'],
          ['4: Improve customer communication', 'Identify five common questions. Prepare accurate, approved answers. Decide which need a human.'],
          ['5: Organise your information', 'Create a basic knowledge base: profile, services, FAQs and policies.'],
          ['6: Test one workflow', 'Map its trigger, steps, information needs and approval points. Test before real customers see it.'],
          ['7: Review your results', 'Ask the questions on the next card.'],
        ] } },
        { title: 'Review questions for Day 7.', list: ['Did I save time?', 'Was the quality acceptable?', 'Did I protect customer information?', 'Did the business still feel personal?', 'Did I create unnecessary costs?', 'What should I improve next?'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['Start with one useful improvement, test it, then expand.'] },
      ],
      activities: [],
      keyTerms: [],
      quiz: [],
      recall: [],
    },
    {
      id: 'l24', number: 24, moduleId: 'ch8', estMinutes: 8,
      title: 'Your Business AI Blueprint',
      practiceLabel: 'Final assessment',
      objectives: ['Bring the whole program into one business blueprint.', 'Pass the final assessment.'],
      cards: [
        { title: 'Bring everything together.', body: ['You have learned about AI assistants, tools, brand voice, marketing, automation, knowledge bases and safety. Your business doesn’t need every AI feature. It needs a practical system that helps people do better work.', 'Your blueprint covers eight parts: business profile, AI opportunity, selected tool, brand voice, workflow, human approval, privacy and success measurement.'] },
        { title: 'Chapter takeaway', tone: 'takeaway', body: ['Begin with one useful improvement. Test before you expand. Measure, protect the customer experience and keep people responsible for important decisions.'] },
      ],
      activities: [
        { type: 'write', id: 'l24-blueprint', title: 'Build My AI Business Blueprint',
          prompt: 'Answer each field, then copy the blueprint and keep it. 1. Business profile. 2. AI opportunity. 3. Selected tool and why. 4. Brand voice. 5. Workflow. 6. Human approval points. 7. Information that should not be shared. 8. How you will measure success.',
          placeholder: 'Business: … First opportunity: … Selected tool: … Brand voice: … Workflow: … Human approval: … Privacy: … Success measure: …',
          example: 'Business: a small perfume shop. First opportunity: weekly Instagram ideas. Selected tool: a general AI assistant with my reusable prompt. Brand voice: warm, modern, elegant, no exaggerated claims. Workflow: AI drafts five ideas, I choose and edit. Human approval: I approve every post before it goes live. Privacy: no customer names or order details. Success measure: 2 hours saved a week with no more than one correction per post.' },
      ],
      keyTerms: [],
      // Final assessment (15 questions, from the program document).
      quiz: [
        { q: 'A small business wants to introduce AI. What should it do first?', options: ['Automate every department.', 'Identify a real problem where AI could help.', 'Purchase multiple AI subscriptions.', 'Replace all customer communication.'], correctIndex: 1, explanation: 'Begin with a clear business problem and test a suitable solution.' },
        { q: 'Why might AI-generated content sound generic?', options: ['It cannot generate sentences.', 'The business may not have provided sufficient context.', 'It always uses formal language.', 'It cannot understand instructions.'], correctIndex: 1, explanation: 'Specific business information and brand guidelines help improve relevance.' },
        { q: 'Which information is most useful when creating a brand voice guide?', options: ['Only the business logo.', 'Competitors’ passwords.', 'Brand personality, communication examples and language preferences.', 'Random social media captions.'], correctIndex: 2, explanation: 'A brand voice guide explains how the business communicates.' },
        { q: 'Which prompt is most effective?', options: ['“Write something nice.”', '“Create content.”', 'A detailed instruction containing business context, audience, task and output requirements.', '“Be creative.”'], correctIndex: 2, explanation: 'Useful context and clear instructions improve AI results.' },
        { q: 'You want to connect a website form to a spreadsheet and send a notification. What category of tool should you explore?', options: ['Video editing.', 'Workflow automation.', 'Image generation.', 'Presentation design.'], correctIndex: 1, explanation: 'Automation tools connect applications and trigger actions.' },
        { q: 'A customer complains about poor service. What is the best use of AI?', options: ['Automatically send a generic response without checking.', 'Ignore the complaint.', 'Prepare a response draft that a responsible team member reviews.', 'Delete the customer’s record.'], correctIndex: 2, explanation: 'AI can help with drafting, but complaints need appropriate human attention.' },
        { q: 'Which is an example of responsible AI marketing?', options: ['Inventing testimonials.', 'Creating misleading product photographs.', 'Using real business information and reviewing AI-generated content before publication.', 'Copying competitors’ advertisements.'], correctIndex: 2, explanation: 'AI-assisted marketing should be authentic and factually accurate.' },
        { q: 'What is a hallucination?', options: ['An AI-generated image.', 'A false or unsupported answer generated by AI.', 'A database.', 'An automation trigger.'], correctIndex: 1, explanation: 'AI can produce convincing but incorrect information.' },
        { q: 'An AI system is preparing a refund. What should a business do?', options: ['Give it unrestricted financial access.', 'Allow it to decide every refund.', 'Introduce suitable permissions and human approval.', 'Let it modify all customer accounts.'], correctIndex: 2, explanation: 'Financial actions require suitable controls and accountability.' },
        { q: 'Why is a business knowledge base useful?', options: ['It eliminates every mistake.', 'It provides AI with approved business information to reference.', 'It replaces customer service.', 'It automatically increases sales.'], correctIndex: 1, explanation: 'Reliable reference material helps AI produce more business-specific responses.' },
        { q: 'What is the best approach when using AI to rewrite a customer email containing personal information?', options: ['Share every detail.', 'Include passwords for additional context.', 'Remove unnecessary personal information and use an appropriate approved tool.', 'Publish the email publicly.'], correctIndex: 2, explanation: 'Data minimisation helps reduce unnecessary exposure of personal information.' },
        { q: 'What is a trigger in an automated workflow?', options: ['The event that starts the workflow.', 'The final report.', 'The company logo.', 'A customer review.'], correctIndex: 0, explanation: 'A trigger initiates the workflow.' },
        { q: 'A business wants to measure whether AI-assisted reporting is useful. What should it track?', options: ['Number of AI subscriptions.', 'Number of AI-generated words.', 'Time saved, accuracy and usefulness.', 'Number of employees who know the tool’s name.'], correctIndex: 2, explanation: 'Measure real business impact.' },
        { q: 'Which approach best preserves the human touch?', options: ['Automate all customer interactions.', 'Use AI to assist repetitive tasks while keeping important customer interactions personal.', 'Replace real photographs with generated images.', 'Remove individual opinions from all content.'], correctIndex: 1, explanation: 'AI should support the customer experience, not remove genuine relationships.' },
        { q: 'What is the best long-term approach to AI adoption?', options: ['Introduce every available AI tool.', 'Let AI control the entire business.', 'Start small, measure results, introduce controls and improve gradually.', 'Avoid reviewing AI outputs.'], correctIndex: 2, explanation: 'Sustainable AI adoption is gradual, measured and appropriate to the business.' },
      ],
      recall: [],
    },
  ],

  completion: {
    title: 'You’ve completed Running a Business with AI!',
    lead: 'You now understand how to identify AI opportunities, select useful tools, improve business communication, automate repetitive work and protect your business while keeping its human identity.',
    explored: ['Where AI genuinely helps a business', 'Keeping your brand human', 'Instructing AI well and reusing prompts', 'Choosing a practical toolkit', 'Marketing and customer experience with AI', 'Automation, agents and human approval', 'Knowledge bases, privacy and safety', 'Your seven-day plan and business blueprint'],
    message: ['AI should improve the way your business works, not remove the human qualities that make people want to do business with you.'],
    next: [{ program: 'vibe-coder-to-developer', eyebrow: 'Your next step', text: 'Ready to go beyond using AI and start building with it properly? Learn the foundations behind the websites and applications you will create.', cta: 'See the flagship program' }],
  },
};
