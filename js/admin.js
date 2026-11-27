/* SukhanDaily Admin — localStorage + HTML page generator */

const ADMIN_PASSWORD = "sukhan2024";
const STORAGE_KEY = "sukhandaily_posts";

const defaultPosts = [
  {
    id: 1,
    title: "30 Yaad Quotes in Urdu",
    slug: "30-yaad-quotes",
    category: "quotes",
    excerpt: "Yaad quotes for those who miss their loved ones. Beautiful collection of missing someone quotes in pure Urdu.",
    content: `<p>Yaad quotes in Urdu un logon ke liye hain jo apne pyaron ko yaad karte hain.</p>
<div class="urdu-block">تمہاری یاد آتی ہے تو آنکھیں نم ہو جاتی ہیں<br>دل کہتا ہے کہ تمہیں بلا لوں مگر تم دور ہو</div>
<div class="urdu-block">کتنی یاد آتی ہو تم مجھے ہر لمحہ<br>جیسے سانس لینے کی بھی عادت ہو</div>
<div class="urdu-block">یادوں کے قیدی ہیں ہم<br>چھوٹنے کا نام نہیں لیتیں یہ یادیں</div>`,
    date: "2024-11-12",
    status: "published"
  },
  {
    id: 2,
    title: "Hazrat Ali Quotes in Urdu",
    slug: "hazrat-ali-quotes",
    category: "islamic",
    excerpt: "Deep wisdom from Hazrat Ali (R.A) on life, patience, friendship and justice.",
    content: `<p>Hazrat Ali ibn Abi Talib (R.A) ke aqwal zindagi ke har pehlu par deep guidance dete hain.</p>
<div class="urdu-block">تکلیف سے چشم پوشی کرو ورنہ کبھی خوش نہیں رہ سکتے۔<span class="author">— حضرت علی رضی اللہ عنہ</span></div>
<div class="urdu-block">قناعت وہ سرمایہ ہے جو ختم نہیں ہو سکتا۔<span class="author">— حضرت علی رضی اللہ عنہ</span></div>
<div class="urdu-block">صبر کی دو صورتیں ہیں: جو پسند نہ ہو اسے برداشت کرنا اور جو پسند ہو اس کا انتظار کرنا۔<span class="author">— حضرت علی رضی اللہ عنہ</span></div>`,
    date: "2024-09-15",
    status: "published"
  },
  {
    id: 3,
    title: "Best Allama Iqbal Poetry",
    slug: "allama-iqbal-poetry",
    category: "poetry",
    excerpt: "Famous couplets of Allama Iqbal on Khudi, freedom and self-realization.",
    content: `<p>Allama Muhammad Iqbal ki shayari khudi aur azadi ka paigham deti hai.</p>
<div class="urdu-block">خودی کو کر بلند اتنا کہ ہر تقدیر سے پہلے<br>خدا بندے سے خود پوچھے بتا تیری رضا کیا ہے<span class="author">— علامہ اقبال</span></div>
<div class="urdu-block">ستاروں سے آگے جہاں اور بھی ہیں<br>ابھی عشق کے امتحان اور بھی ہیں<span class="author">— علامہ اقبال</span></div>`,
    date: "2024-10-01",
    status: "published"
  },
  {
    id: 4,
    title: "Mohsin Naqvi 2 Lines Shayari",
    slug: "mohsin-naqvi-2-lines",
    category: "poetry",
    excerpt: "Short yet deep 2-line poetry by Mohsin Naqvi that stays in the heart.",
    content: `<p>Mohsin Naqvi ki 2 line shayari chand alfaaz mein gehra matlab samet leti hai.</p>
<div class="urdu-block">تمہیں بھولنے کا وعدہ کیا تھا میں نے<br>وعدہ تو کر لیا مگر بھول نہ سکا</div>
<div class="urdu-block">دل توڑنے والے کو کیا پتا<br>دل ٹوٹنے والے کی کیا کیفیت ہوتی ہے</div>`,
    date: "2024-10-18",
    status: "published"
  },
  {
    id: 5,
    title: "Barish Poetry in Urdu",
    slug: "barish-poetry",
    category: "poetry",
    excerpt: "Rain-inspired poetry that brings both joy and a soft sadness.",
    content: `<p>Barish ka mausam dil mein ajeeb si khushi aur udaasi dono le aata hai.</p>
<div class="urdu-block">بارش ہو رہی ہے اور میں تمہیں یاد کر رہا ہوں<br>کاش تم بھی اس بارش میں میرے ساتھ ہوتے</div>
<div class="urdu-block">یہ بارش بھی عجیب ہے<br>کبھی آنسو بن جاتی ہے کبھی مسکراہٹ</div>`,
    date: "2024-10-05",
    status: "published"
  },
  {
    id: 6,
    title: "40 Sister Brother Love Quotes",
    slug: "sister-brother-love",
    category: "quotes",
    excerpt: "Beautiful quotes celebrating the pure and sacred bond of brother and sister.",
    content: `<p>Behan bhai ka rishta duniya ka sab se pyara aur muqaddas rishta hai.</p>
<div class="urdu-block">بہن وہ ہے جو بغیر کہے تمہاری بات سمجھ لے<br>اور بھائی وہ ہے جو تمہاری حفاظت اپنی جان سے زیادہ کرے</div>`,
    date: "2024-11-05",
    status: "published"
  },
  {
    id: 7,
    title: "Best Tanhai Poetry",
    slug: "tanhai-poetry",
    category: "poetry",
    excerpt: "Poetry that captures the deep feelings of loneliness and solitude.",
    content: `<p>Tanhai ke gehre jazbaat ko bayan karti khoobsurat poetry.</p>
<div class="urdu-block">تنہائی میں بھی تمہاری یاد ساتھ رہتی ہے<br>اس سے بڑی سزا اور کیا ہو سکتی ہے</div>
<div class="urdu-block">اکیلے بیٹھے ہیں ہم<br>اور تمہاری یادوں کا میلا لگا ہے</div>`,
    date: "2024-09-20",
    status: "published"
  },
  {
    id: 8,
    title: "Motivational Quotes in Urdu",
    slug: "motivational-quotes",
    category: "quotes",
    excerpt: "Powerful motivational quotes in Urdu to lift your courage and keep you moving.",
    content: `<p>Zindagi ke mushkil waqton mein yeh quotes hosla badhate hain.</p>
<div class="urdu-block">گر تمہارا حوصلہ مضبوط ہے تو دنیا کی کوئی طاقت تمہیں نہیں روک سکتی</div>
<div class="urdu-block">ناکامی صرف اس وقت تک ہے جب تک تم کوشش چھوڑ نہیں دیتے</div>`,
    date: "2024-08-28",
    status: "published"
  },
  {
    id: 9,
    title: "Ek Moral Story — Sacha Dost",
    slug: "sacha-dost-story",
    category: "stories",
    excerpt: "A short moral story about true friendship that both kids and adults will love.",
    content: `<p>ایک گاؤں میں دو دوست رہتے تھے۔ ایک دن جنگل سے گزر رہے تھے کہ ایک ریچھ سامنے آ گیا۔</p>
<p>ایک دوست نے درخت پر چڑھ کر اپنی جان بچا لی جبکہ دوسرے نے خود کو مردہ بنا کر لیٹ گیا۔ ریچھ نے اسے سونگھا اور چلا گیا۔</p>
<p>پھر پہلے دوست نے پوچھا: ریچھ نے تمہارے کان میں کیا کہا؟ جواب ملا: <strong>سچا دوست وہ ہے جو مشکل میں ساتھ دے، بھاگ نہ جائے۔</strong></p>
<p><em>اخلاقی سبق: سچی دوستی مشکل وقت میں ثابت ہوتی ہے۔</em></p>`,
    date: "2024-08-15",
    status: "published"
  },
  {
    id: 10,
    title: "Kids Urdu Story — Mehnat ki Azmat",
    slug: "kids-mehnat-story",
    category: "stories",
    excerpt: "A simple kids story teaching the value of hard work and honesty.",
    content: `<p>ایک چھوٹا سا لڑکا ہر روز اپنے والد کے ساتھ کھیت میں کام کرتا تھا۔ اس کے دوست کھیلتے رہتے تھے مگر وہ محنت کرتا رہا۔</p>
<p>سال کے آخر میں اس کے والد نے اسے انعام دیا اور کہا: <strong>محنت کا پھل ہمیشہ میٹھا ہوتا ہے۔</strong></p>
<p>بچوں کے لیے سبق: محنت کرو، کامیابی ضرور ملے گی۔</p>`,
    date: "2024-07-22",
    status: "published"
  }
];

function getPosts() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try { return JSON.parse(stored); } catch { return [...defaultPosts]; }
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultPosts));
  return [...defaultPosts];
}

function savePosts(posts) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
}

function isLoggedIn() {
  return sessionStorage.getItem("sukhan_admin") === "true";
}

function login(password) {
  if (password === ADMIN_PASSWORD) {
    sessionStorage.setItem("sukhan_admin", "true");
    return true;
  }
  return false;
}

function logout() {
  sessionStorage.removeItem("sukhan_admin");
  location.href = "index.html";
}

function escapeHtml(t) {
  const d = document.createElement("div");
  d.textContent = t;
  return d.innerHTML;
}

function showLogin() {
  document.getElementById("login-section").classList.remove("hidden");
  document.getElementById("admin-dashboard").classList.add("hidden");
}

function showDashboard() {
  document.getElementById("login-section").classList.add("hidden");
  document.getElementById("admin-dashboard").classList.remove("hidden");
  renderStats();
  renderTable();
}

function renderStats() {
  const posts = getPosts();
  document.getElementById("stat-total").textContent = posts.length;
  document.getElementById("stat-quotes").textContent = posts.filter(p => p.category === "quotes" || p.category === "islamic").length;
  document.getElementById("stat-poetry").textContent = posts.filter(p => p.category === "poetry").length;
  document.getElementById("stat-stories").textContent = posts.filter(p => p.category === "stories").length;
}

function renderTable() {
  const posts = getPosts().sort((a, b) => new Date(b.date) - new Date(a.date));
  const tbody = document.getElementById("posts-tbody");
  tbody.innerHTML = "";

  if (!posts.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">No posts yet</td></tr>`;
    return;
  }

  posts.forEach(p => {
    const badge = {
      quotes: "badge-quotes", poetry: "badge-poetry", stories: "badge-stories",
      blog: "badge-blog", islamic: "badge-islamic"
    }[p.category] || "badge-quotes";

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${escapeHtml(p.title)}</strong></td>
      <td><span class="badge ${badge}">${p.category}</span></td>
      <td>${p.date}</td>
      <td>${p.status}</td>
      <td style="white-space:nowrap">
        <button class="btn btn-sm btn-ghost" onclick="editPost(${p.id})">Edit</button>
        <button class="btn btn-sm btn-ghost" onclick="generateHTML(${p.id})">HTML</button>
        <button class="btn btn-sm btn-danger" onclick="deletePost(${p.id})">Del</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

function openAddModal() {
  document.getElementById("modal-title").textContent = "Add New Post";
  document.getElementById("post-id").value = "";
  document.getElementById("post-title").value = "";
  document.getElementById("post-slug").value = "";
  document.getElementById("post-category").value = "quotes";
  document.getElementById("post-excerpt").value = "";
  document.getElementById("post-content").value = "";
  document.getElementById("post-date").value = new Date().toISOString().slice(0, 10);
  document.getElementById("post-modal").classList.remove("hidden");
}

function editPost(id) {
  const p = getPosts().find(x => x.id === id);
  if (!p) return;
  document.getElementById("modal-title").textContent = "Edit Post";
  document.getElementById("post-id").value = p.id;
  document.getElementById("post-title").value = p.title;
  document.getElementById("post-slug").value = p.slug;
  document.getElementById("post-category").value = p.category;
  document.getElementById("post-excerpt").value = p.excerpt;
  document.getElementById("post-content").value = p.content;
  document.getElementById("post-date").value = p.date;
  document.getElementById("post-modal").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("post-modal").classList.add("hidden");
}

function savePost(e) {
  e.preventDefault();
  const id = document.getElementById("post-id").value;
  const title = document.getElementById("post-title").value.trim();
  let slug = document.getElementById("post-slug").value.trim();
  const category = document.getElementById("post-category").value;
  const excerpt = document.getElementById("post-excerpt").value.trim();
  const content = document.getElementById("post-content").value.trim();
  const date = document.getElementById("post-date").value;

  if (!title) return alert("Title is required");

  if (!slug) {
    slug = title.toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }

  let posts = getPosts();
  if (id) {
    const idx = posts.findIndex(p => p.id === Number(id));
    if (idx > -1) posts[idx] = { ...posts[idx], title, slug, category, excerpt, content, date };
  } else {
    const newId = posts.length ? Math.max(...posts.map(p => p.id)) + 1 : 1;
    posts.push({ id: newId, title, slug, category, excerpt, content, date, status: "published" });
  }
  savePosts(posts);
  closeModal();
  renderStats();
  renderTable();
  alert("Post saved!");
}

function deletePost(id) {
  if (!confirm("Delete this post?")) return;
  savePosts(getPosts().filter(p => p.id !== id));
  renderStats();
  renderTable();
}

/* ========== GENERATE FULL HTML PAGE ========== */
function generateHTML(id) {
  const p = getPosts().find(x => x.id === id);
  if (!p) return;

  const folder = {
    quotes: "quotes", islamic: "quotes", poetry: "poetry",
    stories: "stories", blog: "blog"
  }[p.category] || "quotes";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(p.title)} | SukhanDaily</title>
  <meta name="description" content="${escapeHtml(p.excerpt)}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://sukhandaily.com/${folder}/${p.slug}.html" />
  <meta property="og:title" content="${escapeHtml(p.title)}" />
  <meta property="og:description" content="${escapeHtml(p.excerpt)}" />
  <meta property="og:type" content="article" />
  <link rel="stylesheet" href="../css/style.css" />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": "${escapeHtml(p.title)}",
    "description": "${escapeHtml(p.excerpt)}",
    "datePublished": "${p.date}",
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
          <span class="post-cat">${p.category}</span>
          <h1>${escapeHtml(p.title)}</h1>
          <div class="post-meta" style="justify-content:center;margin-top:12px">
            <span>📅 ${p.date}</span>
            <span>✍️ SukhanDaily</span>
          </div>
        </div>
      </header>
      <div class="container">
        <div class="post-content">
          ${p.content}
          <p style="margin-top:36px"><a href="../${folder}/index.html" class="btn btn-ghost">← Back to ${folder}</a></p>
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
  <script src="../js/main.js"></script>
</body>
</html>`;

  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${p.slug}.html`;
  a.click();
  URL.revokeObjectURL(url);
  alert(`HTML page "${p.slug}.html" downloaded!\nPlace it inside the /${folder}/ folder of your site.`);
}

function exportJSON() {
  const data = JSON.stringify(getPosts(), null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "sukhandaily-posts.json";
  a.click();
  URL.revokeObjectURL(url);
}

function importJSON(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const data = JSON.parse(ev.target.result);
      if (Array.isArray(data)) {
        savePosts(data);
        renderStats();
        renderTable();
        alert("Imported successfully!");
      } else alert("Invalid format");
    } catch (err) {
      alert("Error: " + err.message);
    }
  };
  reader.readAsText(file);
}

document.addEventListener("DOMContentLoaded", () => {
  if (isLoggedIn()) showDashboard();
  else showLogin();

  document.getElementById("login-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (login(document.getElementById("admin-password").value)) showDashboard();
    else alert("Wrong password. Demo: sukhan2024");
  });

  document.getElementById("post-form")?.addEventListener("submit", savePost);
});
