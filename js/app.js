/* Sukhan Daily — frontend (data-driven from /data/*.json) */
(function () {
  'use strict';
  var S = window.SITE || {};
  var PAGE = document.body.getAttribute('data-page') || '';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var norm = function (s) { return String(s || '').toLowerCase().replace(/[ً-ٰٟ]/g, ''); };
  var params = new URLSearchParams(location.search);
  var cache = {};
  function getJSON(n) {
    if (!cache[n]) cache[n] = fetch('data/' + n + '.json').then(function (r) { if (!r.ok) throw new Error(n); return r.json(); });
    return cache[n];
  }
  var ITEMS = {}; // id -> item (quotes + poetry)
  var CATS = [], CATMAP = {};
  var GR = [['#0f766e', '#134e4a'], ['#1e40af', '#1e1b4b'], ['#6d28d9', '#1e1b4b'], ['#be123c', '#7f1d1d'], ['#4b5563', '#111827'], ['#b45309', '#78350f'], ['#047857', '#064e3b'], ['#c2410c', '#7c2d12'], ['#0369a1', '#164e63'], ['#15803d', '#14532d'], ['#a21caf', '#581c87'], ['#475569', '#1e293b']];
  function gi(slug) { var i = CATS.findIndex(function (c) { return c.slug === slug; }); return i < 0 ? 0 : i % 12; }
  function catName(slug) { return CATMAP[slug] ? CATMAP[slug].en : slug; }

  /* ---------- layout ---------- */
  var NAV = [['home', 'index.html', 'Home'], ['quotes', 'quotes.html', 'Quotes'], ['poetry', 'poetry.html', 'Poetry'], ['stories', 'stories.html', 'Stories'], ['categories', 'categories.html', 'Categories']];
  function layout() {
    var links = NAV.map(function (n) { return '<a href="' + n[1] + '"' + (PAGE === n[0] || (PAGE === 'story' && n[0] === 'stories') || (PAGE === 'quote' && n[0] === 'quotes') ? ' class="on" aria-current="page"' : '') + '>' + n[2] + '</a>'; }).join('');
    var sform = '<form action="quotes.html" method="get" role="search"><label class="sr" for="hq">Search</label><input id="hq" type="search" name="q" placeholder="Search quotes…" autocomplete="off"></form>';
    var h = $('#site-header');
    if (h) h.outerHTML = '<header class="hd"><div class="wrap"><a class="logo" href="index.html"><b>سخ</b><span>' + esc(S.name) + '<small>Urdu quotes · poetry · stories</small></span></a><nav class="nav" aria-label="Main">' + links + '</nav><div class="hsearch">' + sform + '</div><button class="burger" id="burger" aria-label="Menu" aria-expanded="false" aria-controls="drawer">☰</button></div><div class="drawer" id="drawer">' + sform.replace('id="hq"', 'id="hq2"').replace('for="hq"', 'for="hq2"') + links + '</div></header>';
    var f = $('#site-footer');
    if (f) f.outerHTML = '<footer class="ft"><div class="wrap"><nav aria-label="Footer"><a href="about.html">About Us</a><a href="contact.html">Contact Us</a><a href="privacy.html">Privacy Policy</a><a href="terms.html">Terms &amp; Conditions</a><a href="disclaimer.html">Disclaimer</a></nav><p>© ' + new Date().getFullYear() + ' ' + esc(S.name) + ' — original Urdu quotes, poetry &amp; stories.</p></div></footer><button class="top" id="top" aria-label="Scroll to top">↑</button><div class="toast" id="toast" role="status"></div>';
    var b = $('#burger'), d = $('#drawer');
    if (b) b.addEventListener('click', function () { var o = d.classList.toggle('open'); b.setAttribute('aria-expanded', o); b.textContent = o ? '✕' : '☰'; });
    var t = $('#top');
    if (t) { window.addEventListener('scroll', function () { t.classList.toggle('show', window.scrollY > 600); }, { passive: true }); t.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); }); }
  }
  var tt;
  function toast(m) { var t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('show'); }, 2200); }

  /* ---------- rendering ---------- */
  function kindOf(it) { return it.id.charAt(0) === 'p' ? 'poetry' : 'quote'; }
  function card(it) {
    ITEMS[it.id] = it;
    var g = gi(it.cat);
    return '<article class="card"><a class="tile" style="--c:var(--g' + g + ')" href="quote.html?id=' + it.id + '" aria-label="Open"><span class="tag">' + esc(catName(it.cat)) + '</span><p class="ur">' + esc(it.ur) + '</p></a><div class="cbody"><p class="en">' + esc(it.en) + '</p>' + actions(it.id) + '</div></article>';
  }
  function actions(id) {
    return '<div class="acts"><button data-act="copy" data-id="' + id + '" aria-label="Copy">📋 Copy</button><button data-act="wa" data-id="' + id + '" aria-label="Share on WhatsApp">💬 WhatsApp</button><button data-act="img" data-id="' + id + '" aria-label="Download image">🖼️ Image</button></div>';
  }
  function storyCard(s) {
    var i = Math.abs(s.id.split('').reduce(function (a, c) { return a + c.charCodeAt(0); }, 0)) % 12;
    return '<article class="card scard"><a class="tile" style="--c:var(--g' + i + ')" href="story.html?id=' + encodeURIComponent(s.id) + '"><span class="tag">' + esc(storyCatName(s.cat)) + '</span><p class="ur">' + esc(s.title) + '</p></a><div class="cbody"><h3>' + esc(s.title_en || '') + '</h3><p>' + esc(s.en) + '</p><a class="rd" href="story.html?id=' + encodeURIComponent(s.id) + '">Read story →</a></div></article>';
  }
  var SCATS = [];
  function storyCatName(slug) { var c = SCATS.find(function (x) { return x.slug === slug; }); return c ? c.en : slug; }
  function chipsHTML(list, active, hrefFn, countFn) {
    return list.map(function (c) { return '<a class="chip' + (c.slug === active ? ' on' : '') + '" href="' + hrefFn(c.slug) + '" data-slug="' + c.slug + '">' + (c.emoji ? c.emoji + ' ' : '') + esc(c.en) + (countFn ? '<i>' + countFn(c.slug) + '</i>' : '') + '</a>'; }).join('');
  }

  /* ---------- actions ---------- */
  function shareUrl(id) { var base = (S.url && S.url.indexOf('YOUR-DOMAIN') < 0) ? S.url.replace(/\/$/, '') + '/' : location.href.replace(/[^\/]*(\?.*)?$/, ''); return base + 'quote.html?id=' + id; }
  function plain(it) { return it.ur; }
  function wrapText(ctx, text, maxW) {
    var out = [];
    text.split('\n').forEach(function (para) {
      var words = para.split(/\s+/), line = '';
      words.forEach(function (w) { var t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; });
      if (line) out.push(line);
    });
    return out;
  }
  function downloadImage(it) {
    var go = function () {
      var W = 1080, H = 1080, c = document.createElement('canvas'); c.width = W; c.height = H;
      var x = c.getContext('2d'), g = GR[gi(it.cat)];
      var gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, g[0]); gr.addColorStop(1, g[1]); x.fillStyle = gr; x.fillRect(0, 0, W, H);
      var rg = x.createRadialGradient(180, 200, 20, 180, 200, 600); rg.addColorStop(0, 'rgba(255,255,255,.18)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(0, 0, W, H);
      var size = 58; x.direction = 'rtl'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.textBaseline = 'middle';
      var lines;
      for (; size >= 30; size -= 4) { x.font = '600 ' + size + 'px "Noto Nastaliq Urdu", serif'; lines = wrapText(x, it.ur, W - 220); if (lines.length * size * 2.1 < H - 340) break; }
      var lh = size * 2.1, y = (H - lines.length * lh) / 2 + lh / 2;
      lines.forEach(function (l, i) { x.fillText(l, W / 2, y + i * lh); });
      x.direction = 'ltr'; x.font = '600 30px Inter, sans-serif'; x.fillStyle = 'rgba(255,255,255,.8)'; x.fillText((S.name || '') + ' · ' + catName(it.cat), W / 2, H - 70);
      c.toBlob(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (S.name || 'quote').toLowerCase().replace(/\s+/g, '-') + '-' + it.id + '.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); toast('Image saved'); }, 'image/png');
    };
    if (document.fonts && document.fonts.load) document.fonts.load('600 40px "Noto Nastaliq Urdu"', it.ur).then(go, go); else go();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var it = ITEMS[b.getAttribute('data-id')]; if (!it) return;
    var act = b.getAttribute('data-act');
    if (act === 'copy') {
      var txt = plain(it) + '\n\n— ' + (S.name || '');
      var ok = function () { toast('Copied!'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(ok, function () { fallbackCopy(txt, ok); }); else fallbackCopy(txt, ok);
    } else if (act === 'wa') {
      window.open('https://wa.me/?text=' + encodeURIComponent(plain(it) + '\n\n' + shareUrl(it.id)), '_blank', 'noopener');
    } else if (act === 'img') { downloadImage(it); }
    else if (act === 'share') { if (navigator.share) navigator.share({ title: S.name, text: plain(it), url: shareUrl(it.id) }).catch(function () { }); else toast('Share not supported'); }
  });
  function fallbackCopy(t, ok) { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (e) { toast('Copy failed'); } a.remove(); }

  function waBanner() {
    var ch = S.whatsappChannel;
    return '<div class="wab"><div><b>📣 Daily Urdu quotes on WhatsApp</b><br><span>' + (ch ? 'Join our WhatsApp channel for fresh quotes every day.' : 'Share Sukhan Daily with family and friends on WhatsApp.') + '</span></div>' +
      (ch ? '<a class="btn wa" href="' + esc(ch) + '" target="_blank" rel="noopener">Join WhatsApp Channel</a>' : '<a class="btn wa" href="https://wa.me/?text=' + encodeURIComponent((S.name || '') + ' — ' + (S.url || location.origin)) + '" target="_blank" rel="noopener">Share on WhatsApp</a>') + '</div>';
  }

  /* ---------- pages ---------- */
  function loadAll() {
    return Promise.all([getJSON('categories'), getJSON('quotes'), getJSON('poetry'), getJSON('stories'), getJSON('story-categories')]).then(function (r) {
      CATS = r[0]; r[0].forEach(function (c) { CATMAP[c.slug] = c; }); SCATS = r[4];
      r[1].concat(r[2]).forEach(function (i) { ITEMS[i.id] = i; });
      return { cats: r[0], quotes: r[1], poetry: r[2], stories: r[3], scats: r[4] };
    });
  }
  function byDate(a, b) { return b.date < a.date ? -1 : b.date > a.date ? 1 : 0; }

  function home(D) {
    var q = D.quotes.slice().sort(byDate), p = D.poetry.slice().sort(byDate), st = D.stories.slice().sort(byDate);
    var day = Math.floor(Date.now() / 864e5), f = D.poetry[day % D.poetry.length];
    var h = '';
    h += '<section class="hero wrap"><h1>Urdu Quotes, Poetry &amp; Stories<span class="ur">اردو اقوال، شاعری اور کہانیاں</span></h1><p>Fresh, original Urdu content — sad, romantic, Islamic, motivational and more.</p><form action="quotes.html" role="search"><label class="sr" for="hero-q">Search</label><input id="hero-q" type="search" name="q" placeholder="Search quotes, poetry…" autocomplete="off"></form></section>';
    h += '<section class="wrap"><div class="chips" aria-label="Categories">' + chipsHTML(D.cats, '', function (s) { return 'quotes.html?cat=' + s; }) + '</div></section>';
    ITEMS[f.id] = f;
    h += '<section class="sec wrap"><div class="feat" style="--g0:' + GR[gi(f.cat)].join(',') + '"><span class="lbl">✨ آج کا نمایاں کلام</span><p class="ur">' + esc(f.ur) + '</p><p class="en">' + esc(f.en) + '</p><div class="row"><a class="btn alt" href="poetry.html">مزید شاعری پڑھیں</a><button class="btn wa" data-act="wa" data-id="' + f.id + '">WhatsApp Share</button></div></div></section>';
    h += '<section class="sec wrap">' + waBanner() + '</section>';
    h += '<section class="sec wrap"><div class="sec-h"><h2>Latest Quotes<span class="ur">تازہ ترین اقوال</span></h2><a href="quotes.html">View all ' + D.quotes.length + ' →</a></div><div class="grid">' + q.slice(0, 12).map(card).join('') + '</div><div class="more"><a class="btn" href="quotes.html">More Quotes</a></div></section>';
    h += '<section class="sec wrap"><div class="sec-h"><h2>Poetry<span class="ur">شاعری</span></h2><a href="poetry.html">View all ' + D.poetry.length + ' →</a></div><div class="grid">' + p.slice(0, 6).map(card).join('') + '</div></section>';
    h += '<section class="sec wrap"><div class="sec-h"><h2>Stories<span class="ur">کہانیاں</span></h2><a href="stories.html">View all ' + D.stories.length + ' →</a></div><div class="grid">' + st.slice(0, 6).map(storyCard).join('') + '</div></section>';
    h += '<section class="sec wrap"><div class="sec-h"><h2>Browse by Topic<span class="ur">موضوعات</span></h2><a href="categories.html">All →</a></div><div class="cats">' + catCards(D) + '</div></section>';
    $('#app').innerHTML = h;
  }
  function catCards(D) {
    return D.cats.map(function (c, i) {
      var n = D.quotes.filter(function (x) { return x.cat === c.slug; }).length, m = D.poetry.filter(function (x) { return x.cat === c.slug; }).length;
      return '<a class="cat" style="--c:var(--g' + (i % 12) + ')" href="quotes.html?cat=' + c.slug + '"><span class="e">' + c.emoji + '</span><span class="ur">' + esc(c.ur) + '</span><b>' + esc(c.en) + '</b><small>' + n + ' quotes · ' + m + ' poetry</small></a>';
    }).join('');
  }

  function listPage(D, type) {
    var all = (type === 'poetry' ? D.poetry : D.quotes).slice().sort(byDate);
    var state = { cat: params.get('cat') || '', q: params.get('q') || '', n: S.perPage || 24 };
    var base = type === 'poetry' ? 'poetry.html' : 'quotes.html';
    $('#app').innerHTML = '<div class="wrap"><div class="crumb"><a href="index.html">Home</a> / ' + (type === 'poetry' ? 'Poetry' : 'Quotes') + '</div><h1 class="page">' + (type === 'poetry' ? 'Urdu Poetry <span class="ur">شاعری</span>' : 'Urdu Quotes <span class="ur">اقوال</span>') + '</h1><p class="lead" id="lead"></p><label class="sr" for="fq">Search</label><input id="fq" type="search" placeholder="Search in Urdu or English…" value="' + esc(state.q) + '"><div class="chips" id="chips" style="margin-top:10px"></div><div class="grid" id="grid"></div><div class="more" id="more"></div></div>';
    function filtered() { var nq = norm(state.q); return all.filter(function (i) { return (!state.cat || i.cat === state.cat) && (!nq || norm(i.ur + ' ' + i.en + ' ' + catName(i.cat)).indexOf(nq) >= 0); }); }
    function draw() {
      var list = filtered(), shown = list.slice(0, state.n);
      var counts = {}; all.forEach(function (i) { counts[i.cat] = (counts[i.cat] || 0) + 1; });
      $('#chips').innerHTML = '<a class="chip' + (!state.cat ? ' on' : '') + '" href="#" data-slug="">All<i>' + all.length + '</i></a>' + chipsHTML(D.cats.filter(function (c) { return counts[c.slug]; }), state.cat, function () { return '#'; }, function (s) { return counts[s]; });
      $('#grid').innerHTML = shown.length ? shown.map(card).join('') : '<p class="empty" style="grid-column:1/-1">No results found. Try another word or category.</p>';
      $('#lead').textContent = list.length + (list.length === 1 ? ' item' : ' items') + (state.cat ? ' in ' + catName(state.cat) : '');
      $('#more').innerHTML = list.length > shown.length ? '<button class="btn" id="lm">Load more (' + (list.length - shown.length) + ' left)</button>' : '';
      var u = new URLSearchParams(); if (state.cat) u.set('cat', state.cat); if (state.q) u.set('q', state.q);
      try { history.replaceState(null, '', base + (u.toString() ? '?' + u : '')); } catch (e) { }
      document.title = (state.cat ? catName(state.cat) + ' ' : '') + (type === 'poetry' ? 'Urdu Poetry' : 'Urdu Quotes') + ' — ' + S.name;
    }
    $('#fq').addEventListener('input', function (e) { state.q = e.target.value; state.n = S.perPage || 24; draw(); });
    $('#chips').addEventListener('click', function (e) { var a = e.target.closest('.chip'); if (!a) return; e.preventDefault(); state.cat = a.getAttribute('data-slug'); state.n = S.perPage || 24; draw(); });
    $('#more').addEventListener('click', function (e) { if (e.target.id === 'lm') { state.n += S.perPage || 24; draw(); } });
    draw();
  }

  function storiesPage(D) {
    var all = D.stories.slice().sort(byDate), state = { cat: params.get('cat') || '', q: params.get('q') || '' };
    $('#app').innerHTML = '<div class="wrap"><div class="crumb"><a href="index.html">Home</a> / Stories</div><h1 class="page">Urdu Stories <span class="ur">کہانیاں</span></h1><p class="lead">Moral stories for kids and short true-to-life lessons.</p><label class="sr" for="fq">Search</label><input id="fq" type="search" placeholder="Search stories…"><div class="chips" id="chips" style="margin-top:10px"></div><div class="grid" id="grid"></div></div>';
    function draw() {
      var nq = norm(state.q), list = all.filter(function (s) { return (!state.cat || s.cat === state.cat) && (!nq || norm(s.title + ' ' + (s.title_en || '') + ' ' + s.en).indexOf(nq) >= 0); });
      $('#chips').innerHTML = '<a class="chip' + (!state.cat ? ' on' : '') + '" href="#" data-slug="">All<i>' + all.length + '</i></a>' + D.scats.map(function (c) { return '<a class="chip' + (state.cat === c.slug ? ' on' : '') + '" href="#" data-slug="' + c.slug + '">' + esc(c.en) + '</a>'; }).join('');
      $('#grid').innerHTML = list.length ? list.map(storyCard).join('') : '<p class="empty" style="grid-column:1/-1">No stories found.</p>';
    }
    $('#fq').addEventListener('input', function (e) { state.q = e.target.value; draw(); });
    $('#chips').addEventListener('click', function (e) { var a = e.target.closest('.chip'); if (!a) return; e.preventDefault(); state.cat = a.getAttribute('data-slug'); draw(); });
    draw();
  }

  function storyPage(D) {
    var s = D.stories.find(function (x) { return x.id === params.get('id'); });
    if (!s) { $('#app').innerHTML = notFound('Story not found'); return; }
    document.title = (s.title_en || s.title) + ' — ' + S.name;
    var md = document.querySelector('meta[name=description]'); if (md) md.setAttribute('content', s.en);
    var rel = D.stories.filter(function (x) { return x.id !== s.id; }).slice(0, 3);
    $('#app').innerHTML = '<div class="wrap"><div class="art"><div class="crumb" style="padding-top:0"><a href="index.html">Home</a> / <a href="stories.html">Stories</a></div><h1 class="ur-title ur">' + esc(s.title) + '</h1><h1 style="font-size:1.1rem;color:var(--muted);font-weight:600">' + esc(s.title_en || '') + '</h1><p class="lead">' + esc(s.en) + '</p><div class="story-body">' + s.body.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div><div class="moral"><b>Moral · سبق</b><p class="ur">' + esc(s.moral) + '</p></div><a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(s.title + '\n' + location.href) + '">Share on WhatsApp</a></div><div class="sec-h"><h2>More stories</h2></div><div class="grid">' + rel.map(storyCard).join('') + '</div></div>';
  }

  function quotePage(D) {
    var it = ITEMS[params.get('id')];
    if (!it) { $('#app').innerHTML = notFound('Quote not found'); return; }
    document.title = catName(it.cat) + ' — ' + it.en.slice(0, 60) + ' | ' + S.name;
    var md = document.querySelector('meta[name=description]'); if (md) md.setAttribute('content', it.en);
    var pool = (kindOf(it) === 'poetry' ? D.poetry : D.quotes).filter(function (x) { return x.cat === it.cat && x.id !== it.id; }).slice(0, 6);
    $('#app').innerHTML = '<div class="wrap"><div class="art"><div class="crumb" style="padding-top:0"><a href="index.html">Home</a> / <a href="' + (kindOf(it) === 'poetry' ? 'poetry' : 'quotes') + '.html?cat=' + it.cat + '">' + esc(catName(it.cat)) + '</a></div><div class="tile big-tile" style="--c:var(--g' + gi(it.cat) + ')"><span class="tag">' + esc(catName(it.cat)) + '</span><p class="ur">' + esc(it.ur) + '</p></div><p class="lead" style="margin-top:14px">' + esc(it.en) + '</p>' + actions(it.id) + '</div><div class="sec-h"><h2>More ' + esc(catName(it.cat)) + '</h2><a href="' + (kindOf(it) === 'poetry' ? 'poetry' : 'quotes') + '.html?cat=' + it.cat + '">See all →</a></div><div class="grid">' + pool.map(card).join('') + '</div></div>';
  }
  function notFound(m) { return '<div class="wrap"><p class="empty">' + esc(m) + '. <a href="index.html" style="color:var(--brand)">Go home</a></p></div>'; }

  function categoriesPage(D) {
    $('#app').innerHTML = '<div class="wrap"><div class="crumb"><a href="index.html">Home</a> / Categories</div><h1 class="page">Categories <span class="ur">موضوعات</span></h1><p class="lead">Pick a mood or topic.</p><div class="cats">' + catCards(D) + '</div></div>';
  }

  /* ---------- boot ---------- */
  layout();
  if (!$('#app')) return;
  loadAll().then(function (D) {
    ({ home: home, quotes: function (d) { listPage(d, 'quotes'); }, poetry: function (d) { listPage(d, 'poetry'); }, stories: storiesPage, story: storyPage, quote: quotePage, categories: categoriesPage }[PAGE] || function () { })(D);
  }).catch(function (e) {
    $('#app').innerHTML = '<div class="wrap"><p class="empty">Could not load content (' + esc(e.message) + '). If you opened this file directly from your phone storage, host the site (GitHub Pages / any server) — browsers block loading data files from file://.</p></div>';
  });
})();
