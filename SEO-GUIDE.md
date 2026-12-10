# Sukhan Daily — SEO / AEO / GEO guide

## 1. What is already built in (automatic on every build)
| Layer | What it does |
|---|---|
| **Real URLs** | `/quotes/`, `/quotes/yaad/`, `/quote/<english-slug>/`, `/poetry/…`, `/poem/…`, `/stories/…`, `/story/…` — every item is a crawlable static page, no `?id=` or JavaScript needed to see content. Slugs are saved in `data/*.json` so URLs never change when you edit text. |
| **SEO** | Unique `<title>` + meta description per page, one `<h1>`, canonical, Open Graph/Twitter cards, `lang="ur" dir="rtl"` on Urdu text, breadcrumbs, pagination with prev/next, internal links (related items, category links in footer, "more topics"), sitemap.xml, robots.txt, RSS feed, `noindex` on search/admin. |
| **Structured data (schema.org)** | `WebSite` + `SearchAction`, `Organization`, `BreadcrumbList` (all pages), `ItemList` (lists), `FAQPage` (home, categories, stories), `Quotation` (quotes), `CreativeWork` (poems), `Article` (stories). |
| **AEO (answer engines / featured snippets)** | A "Quick answer" box at the top of every category page, "Summary" + "Moral" on stories, visible FAQ sections that match the FAQPage schema, "Meaning in English" on every quote — short direct answers that Google/Bing/voice assistants can lift. |
| **GEO (ChatGPT / Claude / Perplexity / Gemini citations)** | `llms.txt` (site map for AI systems), clear factual "what this site is" sentences on Home/About, editorial policy (E-E-A-T), explicit crawler allow-list in robots.txt, original content with English translations (easy to quote), consistent entity name "Sukhan Daily (سخن ڈیلی)". |
| **Speed / Core Web Vitals** | No images (CSS gradients), no framework, tiny JS, `font-display:swap`, static HTML. |
| **Mobile / PWA** | Mobile-first layout, web manifest, theme colour. |

## 2. Do these once (order matters)
1. In `site.json` set `"url": "https://yourdomain.com"` (no trailing slash). Without it canonical tags, sitemap and llms.txt cannot be generated. Then run `python3 tools/build.py` (or push — the GitHub Action rebuilds).
2. Add the site to **Google Search Console** → verify (paste the token in `site.json` → `gscVerification`) → Sitemaps → submit `https://yourdomain.com/sitemap.xml`. Do the same in **Bing Webmaster Tools** (import from GSC).
3. Optional: `gaId` (GA4 "G-XXXX") for analytics; `adsenseClient` ("ca-pub-…") when AdSense approves you; `whatsappChannel` to show the Join button; `contactEmail`.
4. Test a few pages in Google's **Rich Results Test** and **PageSpeed Insights**.
5. Make a WhatsApp Channel + Facebook/Instagram/Pinterest pages that post the **Image** download from each quote with the page link in the caption — this is the main traffic source in this niche.

## 3. Keyword map (what each page group targets)
Research method: live SERP checks for "sad poetry in urdu 2 lines", "urdu moral stories for kids", "islamic quotes in urdu with images". Findings: results are dominated by UrduPoint (poet-by-poet pages), Blogspot/Vercel "collection" posts (thin, little structure), image galleries, PDF/book listings and podcasts. **No search-volume data was available** — validate volumes in Google Search Console after 2–4 weeks and Google Keyword Planner (free with an Ads account).

| Page | Primary keywords (English / Roman / Urdu) |
|---|---|
| /quotes/ | urdu quotes, urdu aqwal, quotes in urdu with meaning, اردو اقوال |
| /poetry/ | urdu poetry, 2 line poetry in urdu, urdu shayari, اردو شاعری |
| /quotes/yaad/ & /poetry/yaad/ | yaad quotes in urdu, missing someone quotes urdu, yaad poetry, یاد شاعری |
| /…/barish/ | barish poetry, rain quotes in urdu, بارش شاعری |
| /…/tanhai/ | tanhai poetry, loneliness quotes urdu, تنہائی شاعری |
| /…/mohabbat/ | love quotes in urdu, mohabbat shayari, محبت اقوال |
| /…/sad/ | sad poetry in urdu 2 lines, sad quotes urdu, اداس شاعری |
| /…/dosti/ | dosti poetry, friendship quotes in urdu |
| /…/maa-baap/ | mother quotes in urdu, maa ki dua, باپ کے بارے میں اقوال |
| /…/behan-bhai/ | sister quotes urdu, behan bhai poetry |
| /…/zindagi/ | life quotes in urdu, zindagi quotes |
| /…/islamic/, /sabr/, /shukar/ | islamic quotes in urdu, sabr quotes in urdu, shukar quotes, gratitude quotes urdu |
| /…/motivational/ | motivational quotes in urdu, حوصلہ افزا اقوال |
| /…/waqt/, /ilm/ | waqt quotes urdu, education quotes in urdu |
| /stories/ | urdu moral stories, short urdu story with moral, bachon ki kahaniyan |
| /stories/bachon-ki-kahani/ | urdu stories for kids, bachon ki kahani |
| /stories/islami-kahaniyan/ | islamic moral stories in urdu, islami kahaniyan |
| /stories/sabaq-amoz-waqiat/ | sabaq amoz waqiat, ikhlaqi kahaniyan |
| /stories/hikmat-ki-baten/ | wisdom stories in urdu, hikmat bhari kahaniyan |
| every /quote/…/ & /story/… page | long-tail: the English meaning is the H1/title, the Urdu text is on the page (people search both) |

**Opportunity:** most competitors are thin or poet-name pages. You win with (a) unique original text, (b) English meaning + Quick answer, (c) one page per item, (d) fast mobile pages. Next content gaps to fill (ask for them any time): occasion pages (Eid, Jumma Mubarak, Ramadan, Independence Day, birthday wishes), "2 line poetry" by mood, "status" collections, long-form moral stories, and Roman-Urdu versions of the best quotes.

## 4. Ongoing routine (15 min/day)
- Add 5–10 new items per week in `/admin/` (Bulk add). Fresh content + RSS + sitemap lastmod = recrawling.
- Share each new item as an **Image** to WhatsApp Channel / Facebook / Pinterest / Instagram.
- In Search Console check "Pages" (indexing) and "Performance → Queries"; when a query gets impressions but few clicks, improve that page's title/first paragraph.
- Keep quality high: do not publish thousands of near-duplicate lines — Google's helpful-content systems and AdSense reviewers penalise thin/duplicate sites.

## 5. AdSense readiness checklist
About, Contact, Privacy, Terms, Disclaimer pages exist ✔ · original content ✔ · no copied poets ✔ · fast mobile ✔. Before applying: set your real domain + contact email, have 30–50 days of traffic history, and keep the editorial policy on the About page accurate.

## 6. Poets and thin-content protection (added in v7)
- `/poets/` and `/poet/<name>/` — 22 poet profiles (biography, themes, notable books, FAQ, `Person` schema). Biographies only: **no copyrighted verses are republished**. Add verses of a poet only in admin → Poetry → *Poet* + *Source* + the rights confirmation (public-domain or permission). Poets are managed in admin → Poets.
- **Single quote/poem pages are `noindex` by default** (`"indexItemPages": false` in `site.json`). Category, poet, story and hub pages carry the SEO weight; thin one-line pages stay out of Google's index and the sitemap but still work for sharing. Set `"indexItemPages": true` later, or tick *Let Google index this page* for individual items you have enriched.
- Grow gradually (about 20–50 quality items/week) and watch Search Console → Pages for "Crawled – currently not indexed" before adding more.


## 7. v9 additions — new categories, Free Books, keyword map

**Important:** I had no access to a keyword-volume tool, so the clusters below come from how Urdu poetry and book sites are organised and from search suggestions — not from measured volumes. Check real demand in Google Search Console (Performance → Queries) after 4–6 weeks and double down on what actually gets impressions.

### New poetry/quote categories (each has its own /quotes/<slug>/ and /poetry/<slug>/ pages)
| Category | Target searches (English / roman Urdu) |
|---|---|
| bewafai | bewafa poetry in urdu, bewafai shayari, betrayal quotes urdu |
| judai | judai poetry, separation poetry urdu, farewell shayari |
| intezar | intezar poetry, waiting poetry in urdu |
| khuddari | attitude poetry urdu, self respect quotes urdu |
| watan | 14 august poetry, pakistan quotes urdu, patriotic poetry urdu |
| ramzan-eid | ramzan quotes urdu, eid mubarak wishes urdu, eid poetry |
| jumma | jumma mubarak quotes urdu, jumma mubarak messages |
| subah-bakhair | good morning quotes urdu, subah bakhair poetry |
| dua | dua quotes urdu, prayer quotes urdu |
| ummeed | hope quotes urdu, positive quotes urdu |

Seasonal pages worth promoting on WhatsApp/Facebook a week early: Ramzan and Eid (date moves each year), 14 August (watan), every Friday (jumma), daily (subah bakhair).

### Free Books section
- Pages: /books/, /books/<category>/, /book/<slug>/ (book pages are noindex by default like single quotes — hub and category pages are indexed).
- Target searches: free urdu books online, urdu novels read online, iqbal books read online, umrao jan ada read online, free english classics, kids stories free.
- Legal rule: **link only** to the original library (Gutenberg, Rekhta, Internet Archive, LibriVox). Never upload PDFs and never link to pirated copies — that would hurt trust, AdSense approval and Google ranking.
- Re-check the links every few months (library pages sometimes move). Use the admin Books tab to fix or add books.

### What still needs a human
- Urdu proofreading of the new quotes and poems (rhymes especially).
- Roman-Urdu spellings ("bewafa shayari", "sad poetry") are a very large share of searches in Pakistan. The site is Urdu-script plus English; if you want Roman-Urdu pages, add them in small, high-quality batches rather than auto-transliterating thousands of items.
