# Sukhan Daily — static Urdu quotes / poetry / stories site

Pure static HTML (hostable on GitHub Pages, Netlify, Nginx...). Pages are *generated* from `data/*.json` by `tools/build.py` (Python 3, no dependencies).

## Files you edit
- `site.json` — name, **domain url**, WhatsApp channel, contact email, GA / Search Console / AdSense ids, admin password hash
- `data/*.json` — all content (quotes, poetry, stories, poets, categories, story-categories)
- `/admin/` — content manager (login, add/edit/delete, bulk add, publish to GitHub)

## Build
`python3 tools/build.py`  → writes every page, sitemap.xml, robots.txt, llms.txt, feed.xml, js/config.js.
On GitHub the Action in `.github/workflows/build.yml` runs it automatically whenever `data/` or `site.json` changes (so Admin → Publish updates the live site).

## URL structure
`/quotes/` `/quotes/<category>/` `/quote/<slug>/` · `/poetry/` `/poetry/<category>/` `/poem/<slug>/` · `/stories/` `/stories/<category>/` `/story/<slug>/` · `/poets/` `/poet/<slug>/` · `/categories/` `/search/` `/about/` `/contact/` `/privacy/` `/terms/` `/disclaimer/`

See `SEO-GUIDE.md` for the SEO / AEO / GEO setup and keyword map.
Admin password: change via admin → Settings → Change password → paste hash into `site.json`. (Client-side gate; real write-protection is your GitHub token.)


## v8 additions
- Logo (`logo.svg`, `favicon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `og-default.png`).
- Image card: Square 1080x1080, Feed 1080x1350 and Story 1080x1920, with logo.
- Home: "How are you feeling?" mood buttons; WhatsApp channel button in footer when `whatsappChannel` is set.
- Saved (♥) quotes/poems in the browser, `/favorites/` page; text-size button (Aa).
- Detail pages: "More ..." plus 3 cross-links (poetry on quote pages, quotes on poem pages).
- Admin: "Social image" buttons (Square / 4:5 / Story) in the quote and poetry editor.
- Contact form uses Web3Forms when `web3formsKey` is set in `site.json`.
- 368 quotes, 179 poems, 49 stories, 22 poet profiles.


## v9 additions
- Free Books section (`data/books.json`, `data/book-categories.json`, `data/book-resources.json`): /books/, /books/<cat>/, /book/<slug>/. Links only, no hosted files. Admin has a Books tab.
- 10 new categories: bewafai, judai, intezar, khuddari, watan, ramzan-eid, jumma, subah-bakhair, dua, ummeed.
- Bulk content: 527 quotes, 348 poems, 60 stories, 58 books.

## v11 additions
- **Image cards:** 8 colour themes + optional English line (`js/card.js`, used by the site "Image" button and the admin "Social image").
- **Own books:** admin → Books → "Host the file on this site". Upload goes to `files/books/` (needs the GitHub token from the Publish tab). A rights choice is required. The build skips hosted books without rights or without the file.
- **Hide / check links:** `python3 tools/check_links.py` lists dead book links; add `--hide` to hide books whose links are all dead. Or tick "Hide this book" in the admin.
- When deploying a zip, keep the `files/` folder (your uploaded books live there).
