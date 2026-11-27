# Sukhan Daily (static Urdu quotes / poetry / stories site)

Pure static site — host on GitHub Pages, Netlify, or any web server. No build step.

## Structure
- `index.html, quotes.html, poetry.html, stories.html, story.html, quote.html, categories.html` + About / Contact / Privacy / Terms / Disclaimer / 404
- `data/*.json` — ALL content (180 quotes, 55 poetry, 12 stories, 12 categories). Pages render from these files.
- `js/config.js` — site name, domain, WhatsApp channel link, admin password hash
- `admin/` — content manager (login, add/edit/delete, bulk add, publish to GitHub)
- `tools/make_sitemap.py` — regenerates sitemap.xml/robots.txt

## Before going live
1. Edit `js/config.js`: set `url`, `contactEmail`, `whatsappChannel`.
2. Replace `YOUR-DOMAIN` in sitemap.xml / robots.txt (or run `python3 tools/make_sitemap.py https://yourdomain`).
3. Change the admin password (admin → Settings → Change password → paste hash into config.js).

## Admin
Open `/admin/`. Edits are drafts in your browser until you Publish (GitHub token, Contents read/write on this one repo) or download the JSON and upload it to `data/`.
Note: admin login is a client-side gate. Real protection of your content is the GitHub token (nobody can change the live data without it).
