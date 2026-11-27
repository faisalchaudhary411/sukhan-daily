/* SukhanDaily Admin — Hardened client-side admin
   Features: password change, recovery code, session timeout
*/

const STORAGE_KEY = "sukhandaily_posts";
const AUTH_KEY = "sukhandaily_auth";
const SESSION_KEY = "sukhan_admin_session";
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

const DEFAULTS = {
  passwordHash: simpleHash("sukhan2024"),
  recoveryCode: "SUKHAN-RECOVER-8821"
};

function simpleHash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h) ^ str.charCodeAt(i);
  return "h" + (h >>> 0).toString(16);
}

function getAuth() {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (raw) return JSON.parse(raw);
  } catch(e) {}
  const auth = Object.assign({}, DEFAULTS);
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  return auth;
}

function saveAuth(auth) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
}

function isLoggedIn() {
  const sess = sessionStorage.getItem(SESSION_KEY);
  if (!sess) return false;
  try {
    const data = JSON.parse(sess);
    if (Date.now() - data.ts > SESSION_TIMEOUT_MS) {
      sessionStorage.removeItem(SESSION_KEY);
      return false;
    }
    data.ts = Date.now();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    return true;
  } catch(e) { return false; }
}

function login(password) {
  const auth = getAuth();
  if (simpleHash(password) === auth.passwordHash) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ts: Date.now() }));
    return true;
  }
  return false;
}

function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  location.href = "index.html";
}

function changePassword(current, next) {
  const auth = getAuth();
  if (simpleHash(current) !== auth.passwordHash) return { ok: false, msg: "Current password is incorrect" };
  if (!next || next.length < 6) return { ok: false, msg: "New password must be at least 6 characters" };
  auth.passwordHash = simpleHash(next);
  auth.recoveryCode = "SUKHAN-" + Math.random().toString(36).slice(2, 8).toUpperCase() + "-" + Math.floor(1000 + Math.random() * 9000);
  saveAuth(auth);
  return { ok: true, msg: "Password updated successfully.", recovery: auth.recoveryCode };
}

function recoverPassword(code, newPass) {
  const auth = getAuth();
  if (code.trim().toUpperCase() !== (auth.recoveryCode || "").toUpperCase()) return { ok: false, msg: "Invalid recovery code" };
  if (!newPass || newPass.length < 6) return { ok: false, msg: "New password must be at least 6 characters" };
  auth.passwordHash = simpleHash(newPass);
  auth.recoveryCode = "SUKHAN-" + Math.random().toString(36).slice(2, 8).toUpperCase() + "-" + Math.floor(1000 + Math.random() * 9000);
  saveAuth(auth);
  return { ok: true, msg: "Password reset successful.", recovery: auth.recoveryCode };
}

function getPosts() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) { try { return JSON.parse(stored); } catch(e) {} }
  const seed = [];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  return seed;
}

function savePosts(posts) { localStorage.setItem(STORAGE_KEY, JSON.stringify(posts)); }

function escapeHtml(t) {
  const d = document.createElement("div");
  d.textContent = t;
  return d.innerHTML;
}

function showLogin() {
  document.getElementById("login-section") && document.getElementById("login-section").classList.remove("hidden");
  document.getElementById("recover-section") && document.getElementById("recover-section").classList.add("hidden");
  document.getElementById("admin-dashboard") && document.getElementById("admin-dashboard").classList.add("hidden");
}
function showRecover() {
  document.getElementById("login-section") && document.getElementById("login-section").classList.add("hidden");
  document.getElementById("recover-section") && document.getElementById("recover-section").classList.remove("hidden");
  document.getElementById("admin-dashboard") && document.getElementById("admin-dashboard").classList.add("hidden");
}
function showDashboard() {
  document.getElementById("login-section") && document.getElementById("login-section").classList.add("hidden");
  document.getElementById("recover-section") && document.getElementById("recover-section").classList.add("hidden");
  document.getElementById("admin-dashboard") && document.getElementById("admin-dashboard").classList.remove("hidden");
  renderStats();
  renderTable();
}

function renderStats() {
  const posts = getPosts();
  const el = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  el("stat-total", posts.length);
  el("stat-quotes", posts.filter(p => p.category === "quotes" || p.category === "islamic").length);
  el("stat-poetry", posts.filter(p => p.category === "poetry").length);
  el("stat-stories", posts.filter(p => p.category === "stories").length);
}

function renderTable() {
  const posts = getPosts().sort((a, b) => new Date(b.date) - new Date(a.date));
  const tbody = document.getElementById("posts-tbody");
  if (!tbody) return;
  tbody.innerHTML = "";
  if (!posts.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">No posts yet. Add your first post or Import JSON.</td></tr>';
    return;
  }
  posts.forEach(p => {
    const badge = { quotes: "badge-quotes", poetry: "badge-poetry", stories: "badge-stories", blog: "badge-blog", islamic: "badge-islamic" }[p.category] || "badge-quotes";
    const tr = document.createElement("tr");
    tr.innerHTML = '<td><strong>' + escapeHtml(p.title) + '</strong></td><td><span class="badge ' + badge + '">' + p.category + '</span></td><td>' + p.date + '</td><td>' + p.status + '</td><td style="white-space:nowrap"><button class="btn btn-sm btn-ghost" onclick="editPost(' + p.id + ')">Edit</button> <button class="btn btn-sm btn-ghost" onclick="generateHTML(' + p.id + ')">HTML</button> <button class="btn btn-sm btn-danger" onclick="deletePost(' + p.id + ')">Del</button></td>';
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
  document.getElementById("post-excerpt").value = p.excerpt || "";
  document.getElementById("post-content").value = p.content || "";
  document.getElementById("post-date").value = p.date;
  document.getElementById("post-modal").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("post-modal") && document.getElementById("post-modal").classList.add("hidden");
  document.getElementById("password-modal") && document.getElementById("password-modal").classList.add("hidden");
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
  if (!slug) slug = title.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, "-").replace(/(^-|-$)/g, "");
  let posts = getPosts();
  if (id) {
    const idx = posts.findIndex(p => p.id === Number(id));
    if (idx > -1) posts[idx] = Object.assign({}, posts[idx], { title: title, slug: slug, category: category, excerpt: excerpt, content: content, date: date });
  } else {
    const newId = posts.length ? Math.max.apply(null, posts.map(function(p){return p.id;})) + 1 : 1;
    posts.push({ id: newId, title: title, slug: slug, category: category, excerpt: excerpt, content: content, date: date, status: "published" });
  }
  savePosts(posts);
  closeModal();
  renderStats();
  renderTable();
  alert("Post saved!");
}

function deletePost(id) {
  if (!confirm("Delete this post permanently?")) return;
  savePosts(getPosts().filter(function(p){ return p.id !== id; }));
  renderStats();
  renderTable();
}

function generateHTML(id) {
  const p = getPosts().find(function(x){ return x.id === id; });
  if (!p) return;
  const folder = { quotes: "quotes", islamic: "quotes", poetry: "poetry", stories: "stories", blog: "blog" }[p.category] || "quotes";
  const html = "<!DOCTYPE html><html lang=en><head><meta charset=UTF-8><meta name=viewport content=\\"width=device-width, initial-scale=1.0\\"><title>" + escapeHtml(p.title) + " | SukhanDaily</title><meta name=description content=\\"" + escapeHtml(p.excerpt||"") + "\\"><link rel=stylesheet href=../css/style.css></head><body><header class=header><div class=container><nav class=nav><a href=../index.html class=logo>Sukhan<span>Daily</span></a></nav></div></header><main><article><header class=post-header><div class=container><span class=post-cat>" + escapeHtml(p.category) + "</span><h1>" + escapeHtml(p.title) + "</h1></div></header><div class=container><div class=post-content>" + (p.content||"") + "</div></div></article></main><script src=../js/main.js></script></body></html>";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  a.download = p.slug + ".html";
  a.click();
  alert("HTML downloaded. Place in /" + folder + "/");
}

function exportJSON() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(getPosts(), null, 2)], { type: "application/json" }));
  a.download = "sukhandaily-posts.json";
  a.click();
}

function importJSON(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(ev) {
    try {
      const data = JSON.parse(ev.target.result);
      if (Array.isArray(data)) { savePosts(data); renderStats(); renderTable(); alert("Imported!"); }
      else alert("Invalid format");
    } catch(err) { alert("Error: " + err.message); }
  };
  reader.readAsText(file);
}

function openPasswordModal() {
  document.getElementById("password-modal") && document.getElementById("password-modal").classList.remove("hidden");
  ["current-pass","new-pass","confirm-pass"].forEach(function(id){ var e=document.getElementById(id); if(e) e.value=""; });
}

document.addEventListener("DOMContentLoaded", function() {
  if (isLoggedIn()) showDashboard();
  else showLogin();

  document.getElementById("login-form") && document.getElementById("login-form").addEventListener("submit", function(e) {
    e.preventDefault();
    if (login(document.getElementById("admin-password").value)) showDashboard();
    else alert("Incorrect password");
  });

  document.getElementById("recover-form") && document.getElementById("recover-form").addEventListener("submit", function(e) {
    e.preventDefault();
    var res = recoverPassword(document.getElementById("recovery-code").value, document.getElementById("recover-new-pass").value);
    alert(res.msg);
    if (res.ok) { showLogin(); if (res.recovery) alert("SAVE THIS NEW RECOVERY CODE:\\n\\n" + res.recovery); }
  });

  document.getElementById("password-form") && document.getElementById("password-form").addEventListener("submit", function(e) {
    e.preventDefault();
    var np = document.getElementById("new-pass").value;
    if (np !== document.getElementById("confirm-pass").value) return alert("Passwords do not match");
    var res = changePassword(document.getElementById("current-pass").value, np);
    alert(res.msg);
    if (res.ok) { closeModal(); if (res.recovery) alert("IMPORTANT — Save your new recovery code:\\n\\n" + res.recovery); }
  });

  document.getElementById("post-form") && document.getElementById("post-form").addEventListener("submit", savePost);
});
