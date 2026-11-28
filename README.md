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
