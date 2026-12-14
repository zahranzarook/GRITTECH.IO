# Journal posts

One file per post: `src/journal/<slug>.js`, built to `/journal/<slug>/` by `scripts/journal-pages.mjs`
(the index at `/journal/` lists posts newest first). The build stops if a post breaks the rules below.

Fields: `slug`, `kicker`, `title` (the H1: the question as people type it), `seoTitle`, `desc`,
`published` and `updated` (YYYY-MM-DD), `readMinutes`, `answer` (40–60 words, shown first),
`sections` (each `{ h2, paras?, list?, ordered?, after? }`; every `h2` is a question),
`image` (`{ src, width, height, alt, caption }`, a real screenshot of the linked product in
`public/media/journal/`, plus a `-800.webp` copy), `product` (`{ label, name, blurb, cta, href }`),
`faq` (3–4 `[question, answer]` pairs, plain text; they also become FAQPage data).

Copy in `answer`, `paras`, `list` and `after` is HTML (links, `<strong>`, `<code>`). Copy rules: say "100+" AI
skills, never call paid programs free, keep it short, no Dubai/UAE mention.
