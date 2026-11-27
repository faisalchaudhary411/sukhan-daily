/**
 * SukhanDaily — Generate static HTML pages from data/posts.json
 * Run locally: node scripts/generate-pages.js
 * Or via GitHub Actions on every change to posts.json
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const POSTS_FILE = path.join(ROOT, 'data', 'posts.json');

const folderMap = {
  quotes: 'quotes',
  islamic: 'quotes',
  poetry: 'poetry',
  stories: 'stories',
  blog: 'blog'
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPage(post) {
  const folder = folderMap[post.category] || 'quotes';
  const title = escapeHtml(post.title);
  const excerpt = escapeHtml(post.excerpt || '');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} | SukhanDaily</title>
  <meta name="description" content="${excerpt}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://sukhandaily.com/${folder}/${post.slug}.html" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${excerpt}" />
  <meta property="og:type" content="article" />
  <link rel="stylesheet" href="../css/style.css" />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": "${title}",
    "description": "${excerpt}",
    "datePublished": "${post.date}",
    "author": { "@type": "Organization", "name": "SukhanDaily" },
    "publisher": { "@type": "Organization", "name": "SukhanDaily" },
    "inLanguage": ["en", "ur"]
  }
  </script>
</head>
<body>
  <header class="header">
    <div class="container">
      <nav class="nav">
        <a href="../index.html" class="logo">Sukhan<span>Daily</span></a>
        <button class="nav-toggle" aria-label="Menu">☰</button>
        <ul class="nav-links">
          <li><a href="../index.html">Home</a></li>
          <li><a href="../quotes/index.html">Quotes</a></li>
          <li><a href="../poetry/index.html">Poetry</a></li>
          <li><a href="../stories/index.html">Stories</a></li>
          <li><a href="../about.html">About</a></li>
          <li><a href="../contact.html">Contact</a></li>
        </ul>
      </nav>
    </div>
  </header>

  <main>
    <article>
      <header class="post-header">
        <div class="container">
          <span class="post-cat">${escapeHtml(post.category)}</span>
          <h1>${title}</h1>
          <div class="post-meta" style="justify-content:center;margin-top:12px">
            <span>📅 ${post.date}</span>
            <span>✍️ SukhanDaily</span>
          </div>
        </div>
      </header>
      <div class="container">
        <div class="post-content">
          ${post.content || ''}
          <p style="margin-top:36px"><a href="../${folder}/index.html" class="btn btn-ghost">← Back</a></p>
        </div>
      </div>
    </article>
  </main>

  <footer class="footer">
    <div class="container">
      <div class="footer-bottom" style="border:none;padding-top:0">
        <span>© 2024–2026 SukhanDaily</span>
        <a href="../index.html">Home</a>
      </div>
    </div>
  </footer>
  <a href="https://whatsapp.com/channel/example" class="wa-float" target="_blank" rel="noopener" aria-label="WhatsApp">
    <svg viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
  </a>
  <script src="../js/main.js"></script>
</body>
</html>`;
}

function main() {
  if (!fs.existsSync(POSTS_FILE)) {
    console.error('data/posts.json not found');
    process.exit(1);
  }

  const posts = JSON.parse(fs.readFileSync(POSTS_FILE, 'utf8'));
  let count = 0;

  for (const post of posts) {
    if (!post.slug || !post.title) continue;
    const folder = folderMap[post.category] || 'quotes';
    const dir = path.join(ROOT, folder);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    const filePath = path.join(dir, `${post.slug}.html`);
    fs.writeFileSync(filePath, buildPage(post), 'utf8');
    console.log('Generated:', filePath);
    count++;
  }

  console.log(`Done. ${count} pages generated.`);
}

main();
