# SukhanDaily

**Daily Urdu Quotes, Poetry & Moral Stories**

A complete, modern, multi-page static website built with pure HTML + CSS + JavaScript.  
Original brand — not a copy of any existing site.

---

## What’s included

- **Brand**: SukhanDaily (new name, unique design)
- **Polished dark UI** with cyan/gold accents, custom form controls, soft cards
- **10 real posts** with actual Urdu content (Yaad, Iqbal, Hazrat Ali, Mohsin Naqvi, Barish, Tanhai, Motivational, Sister-Brother, 2 moral stories)
- **Categories**: Quotes, Poetry, Stories, Blog, Islamic
- **Admin panel** (`/admin/`)
  - Password: `sukhan2024`
  - Add / Edit / Delete posts
  - Export / Import JSON
  - **Generate full HTML page** for any post (one-click download)
- **Client-side search** (custom styled search box)
- **Custom dropdowns & inputs** matching the theme
- **Full SEO**: meta, Open Graph, Twitter, Schema.org (WebSite, Organization, Article, Person entities)
- **About, Contact, Privacy** pages
- **GitHub Actions workflow** to auto-generate HTML pages from `data/posts.json`
- **Page generator script** (`scripts/generate-pages.js`)

---

## Quick start

1. Unzip / open the folder
2. Open `index.html` in a browser
3. Admin → `/admin/` → password `sukhan2024`

---

## Publishing workflow (recommended)

1. Use the Admin panel to create/edit posts
2. Click **Export JSON**
3. Replace `data/posts.json` in your GitHub repository with the exported file
4. Push to `main`
5. GitHub Action automatically generates individual HTML pages and commits them

You can also click the **HTML** button next to any post in the admin to download a ready-to-upload page immediately.

---

## Local generation

```bash
node scripts/generate-pages.js
```

This reads `data/posts.json` and creates/updates HTML files inside `quotes/`, `poetry/`, `stories/`, `blog/`.

---

## Deploy

Upload the whole folder to any static host:

- Cloudflare Pages
- Netlify
- GitHub Pages
- Vercel
- Any shared hosting

---

## Customize

- Change admin password in `js/admin.js` → `ADMIN_PASSWORD`
- Update WhatsApp / social links
- Add more posts via Admin or by editing `data/posts.json`
- Colors & design → `css/style.css`

---

## File structure

```
sukhandaily/
├── index.html
├── about.html, contact.html, privacy.html
├── css/style.css
├── js/main.js, js/admin.js
├── admin/index.html
├── data/posts.json
├── scripts/generate-pages.js
├── .github/workflows/generate-posts.yml
├── quotes/   (index + individual posts)
├── poetry/
├── stories/
├── blog/
├── robots.txt
└── README.md
```

---

Made with care for Urdu literature lovers.
