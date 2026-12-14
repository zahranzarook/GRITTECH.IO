# GRIT Journal posts

One Markdown file per post: `src/journal/posts/<slug>.md`. `scripts/journal-pages.mjs` builds
`/journal/<slug>/`, the index at `/journal/` (newest first, with category chips) and `/journal/feed.xml` (RSS).
The build stops if a post breaks the rules below, so nothing off-spec goes live.

## Front matter

Required: `title` (the H1, worded as people search it), `slug` (same as the file name), `seo_title`
(60 characters or fewer, ends "| GRIT Journal"), `description` (155 characters or fewer), `date`, `updated`,
`type` (answer, how-to, comparison, build-in-public, news, roundup), `category`, `answer` (40–60 words, shown
first), `faq` (3–4 `q`/`a` pairs, plain text), `links` (the URLs it promotes, main one first), `cover`, and
`try` (`label`, `name`, `blurb`, `cta`, `href`; `href` must equal the first `links` entry).

Optional: `cover_alt`, `cover_headline`, `cover_topic`, `about`, `screenshot` (`src`, `alt`, `caption`),
`sources` (`name`, `url`), `credits`, `video` (`name`, `description`, `src`, `thumbnail`, `uploaded`; adds
VideoObject data). News posts ("AI, Actually") also need `sources` and `citation` (`name`, `url`: the official
announcement).

## Body

Markdown. Every H2 is a question (except news and roundup posts). Core posts are 900–1,500 words; news posts
600–900. Images are `![alt](/media/journal/<slug>/<descriptive-name>.webp "caption")`; width and height are read
from the file. Diagrams are SVG in the same folder.

## Covers

`node tools/journal-covers.mjs <slug>` draws `public/media/journal/<slug>/cover.webp` (1200×630) from the front
matter. Commit it with the post.

## Rules (from the Journal brief)

Answer first. Facts only from official sources, linked. "100+" AI skills, never an exact total. "Figma-ready
(SVG + PNG)", never .fig. "Programs", not "courses". Never call a paid program free. No Dubai/UAE/GCC except in
posts selling GRIT's own services. Accounting, HR and legal topics carry a "not professional advice" note.
Draft, then Zahran approves, then publish.
