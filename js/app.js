/* Sukhan Daily — light progressive enhancement. All pages are static HTML; this adds buttons, search and the daily pick. */
(function () {
  'use strict';
  var S = window.SITE || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ROOT = document.body.getAttribute('data-root') || '';
  var GR = [['#0f766e', '#134e4a'], ['#1e40af', '#1e1b4b'], ['#6d28d9', '#1e1b4b'], ['#be123c', '#7f1d1d'], ['#4b5563', '#111827'], ['#b45309', '#78350f'], ['#047857', '#064e3b'], ['#c2410c', '#7c2d12'], ['#0369a1', '#164e63'], ['#15803d', '#14532d'], ['#a21caf', '#581c87'], ['#475569', '#1e293b']];

  /* menu + scroll-top + toast */
  var b = $('#burger'), d = $('#drawer');
  if (b && d) b.addEventListener('click', function () { var o = d.classList.toggle('open'); b.setAttribute('aria-expanded', o); b.textContent = o ? '✕' : '☰'; });
  var t = $('#top');
  if (t) { window.addEventListener('scroll', function () { t.classList.toggle('show', window.scrollY > 600); }, { passive: true }); t.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); }); }
  var tt;
  function toast(m) { var el = $('#toast'); if (!el) return; el.textContent = m; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(function () { el.classList.remove('show'); }, 2200); }

  /* share helpers (read everything from the DOM, no data needed) */
  function wrapOf(btn) { return btn.closest('[data-g]'); }
  function textOf(w) { var u = w.querySelector('.ur'); return u ? u.textContent.trim() : ''; }
  function urlOf(w) { var a = w.querySelector('a.tile'); return a ? a.href : location.href; }
  function fallbackCopy(txt, ok) { var a = document.createElement('textarea'); a.value = txt; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (e) { toast('Copy failed'); } a.remove(); }
  function wrapLines(ctx, text, maxW) {
    var out = [];
    text.split('\n').forEach(function (para) { var words = para.split(/\s+/), line = ''; words.forEach(function (w) { var tt2 = line ? line + ' ' + w : w; if (ctx.measureText(tt2).width > maxW && line) { out.push(line); line = w; } else line = tt2; }); if (line) out.push(line); });
    return out;
  }
  function saveImage(w) {
    var text = textOf(w), g = GR[+w.getAttribute('data-g') || 0], cat = w.getAttribute('data-cat') || '';
    var go = function () {
      var W = 1080, c = document.createElement('canvas'); c.width = W; c.height = W; var x = c.getContext('2d');
      var gr = x.createLinearGradient(0, 0, W, W); gr.addColorStop(0, g[0]); gr.addColorStop(1, g[1]); x.fillStyle = gr; x.fillRect(0, 0, W, W);
      var rg = x.createRadialGradient(180, 200, 20, 180, 200, 600); rg.addColorStop(0, 'rgba(255,255,255,.18)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(0, 0, W, W);
      x.direction = 'rtl'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.textBaseline = 'middle';
      var size = 58, lines; for (; size >= 30; size -= 4) { x.font = '600 ' + size + 'px "Noto Nastaliq Urdu", serif'; lines = wrapLines(x, text, W - 220); if (lines.length * size * 2.1 < W - 340) break; }
      var lh = size * 2.1, y = (W - lines.length * lh) / 2 + lh / 2; lines.forEach(function (l, i) { x.fillText(l, W / 2, y + i * lh); });
      x.direction = 'ltr'; x.font = '600 30px Inter, sans-serif'; x.fillStyle = 'rgba(255,255,255,.8)'; x.fillText((S.name || '') + (cat ? ' · ' + cat : ''), W / 2, W - 70);
      c.toBlob(function (bl) { var a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = (S.name || 'quote').toLowerCase().replace(/\s+/g, '-') + '.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); toast('Image saved'); }, 'image/png');
    };
    if (document.fonts && document.fonts.load) document.fonts.load('600 40px "Noto Nastaliq Urdu"', text).then(go, go); else go();
  }
  document.addEventListener('click', function (e) {
    var bt = e.target.closest('[data-act]'); if (!bt) return;
    var w = wrapOf(bt); if (!w) return; var act = bt.getAttribute('data-act');
    if (act === 'copy') { var txt = textOf(w) + '\n\n— ' + (S.name || ''); var ok = function () { toast('Copied!'); }; if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(ok, function () { fallbackCopy(txt, ok); }); else fallbackCopy(txt, ok); }
    else if (act === 'wa') window.open('https://wa.me/?text=' + encodeURIComponent(textOf(w) + '\n\n' + urlOf(w)), '_blank', 'noopener');
    else if (act === 'img') saveImage(w);
  });

  /* WhatsApp links that need the live URL when no domain is configured */
  document.querySelectorAll('[data-wa-site]').forEach(function (a) { a.href = 'https://wa.me/?text=' + encodeURIComponent((S.name || '') + ' ' + (S.url && S.url.indexOf('YOUR-') < 0 ? S.url : location.origin + '/')); });
  document.querySelectorAll('[data-wa-story]').forEach(function (a) { var h1 = $('h2.ur-title'); a.href = 'https://wa.me/?text=' + encodeURIComponent((h1 ? h1.textContent : '') + '\n' + location.href); });

  /* contact form (mailto) */
  var cf = $('#cf');
  if (cf) cf.addEventListener('submit', function (e) {
    e.preventDefault(); var st = $('#cs'), btn = cf.querySelector('button'), say = function (m) { if (st) st.textContent = m; };
    if ($('#bc') && $('#bc').checked) return;
    if (!S.web3formsKey) { var to = S.contactEmail || ''; location.href = 'mailto:' + to + '?subject=' + encodeURIComponent('Message from ' + (S.name || 'website')) + '&body=' + encodeURIComponent('Name: ' + $('#n').value + '\nEmail: ' + $('#e').value + '\n\n' + $('#m').value); return; }
    btn.disabled = true; say('Sending…');
    fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: S.web3formsKey, subject: 'Message from ' + (S.name || 'website'), from_name: S.name || 'website', name: $('#n').value, email: $('#e').value, message: $('#m').value }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.success) { say('Thank you! Your message has been sent.'); cf.reset(); } else { say('Could not send. ' + ((d && d.message) || 'Please try again.')); } btn.disabled = false; })
      .catch(function () { say('Network error. Please try again.'); btn.disabled = false; });
  });

  /* daily poem on the home page */
  var feat = $('#feat');
  function getJSON(n) { return fetch(ROOT + 'data/' + n + '.json').then(function (r) { if (!r.ok) throw new Error(n); return r.json(); }); }
  if (feat) getJSON('poetry').then(function (p) {
    if (!p.length) return; var it = p[Math.floor(Date.now() / 864e5) % p.length]; if (!it.slug) return;
    $('#feat-ur').textContent = it.ur; $('#feat-en').textContent = it.en; $('#feat-link').href = ROOT + 'poem/' + it.slug + '/';
  }).catch(function () { });

  /* search page */
  var sres = $('#sres');
  if (sres) {
    var info = $('#sinfo'), input = $('#sq'), DATA = null;
    var norm = function (s) { return String(s || '').toLowerCase().replace(/[ً-ٰٟ]/g, ''); };
    Promise.all([getJSON('categories'), getJSON('quotes'), getJSON('poetry'), getJSON('stories')]).then(function (r) { DATA = r; draw(); }).catch(function () { info.textContent = 'Could not load search data.'; });
    var q0 = new URLSearchParams(location.search).get('q') || ''; input.value = q0;
    function draw() {
      if (!DATA) return; var q = norm(input.value).trim();
      if (!q) { info.textContent = 'Type to search ' + DATA[1].length + ' quotes, ' + DATA[2].length + ' poems and ' + DATA[3].length + ' stories.'; sres.innerHTML = ''; return; }
      var cats = {}, idx = {}; DATA[0].forEach(function (c, i) { cats[c.slug] = c; idx[c.slug] = i % 12; });
      var out = [];
      DATA[1].forEach(function (i) { if (norm(i.ur + ' ' + i.en + ' ' + (cats[i.cat] || {}).en).indexOf(q) >= 0) out.push(['quote', i]); });
      DATA[2].forEach(function (i) { if (norm(i.ur + ' ' + i.en + ' ' + (cats[i.cat] || {}).en).indexOf(q) >= 0) out.push(['poem', i]); });
      DATA[3].forEach(function (i) { if (norm(i.title + ' ' + i.title_en + ' ' + i.en).indexOf(q) >= 0) out.push(['story', i]); });
      info.textContent = out.length + ' result' + (out.length === 1 ? '' : 's') + ' for “' + input.value.trim() + '”';
      sres.innerHTML = out.slice(0, 60).map(function (o) {
        var k = o[0], i = o[1]; if (!i.slug) return '';
        if (k === 'story') return '<article class="card scard"><a class="tile" style="--c:var(--g5)" href="' + ROOT + 'story/' + i.slug + '/"><span class="tag">Story</span><p class="ur" lang="ur" dir="rtl">' + esc(i.title) + '</p></a><div class="cbody"><h3><a href="' + ROOT + 'story/' + i.slug + '/">' + esc(i.title_en) + '</a></h3><p>' + esc(i.en) + '</p></div></article>';
        var c = cats[i.cat] || { en: i.cat }, g = idx[i.cat] || 0;
        return '<article class="card" data-g="' + g + '" data-cat="' + esc(c.en) + '"><a class="tile" style="--c:var(--g' + g + ')" href="' + ROOT + k + '/' + i.slug + '/"><span class="tag">' + esc(c.en) + '</span><p class="ur" lang="ur" dir="rtl">' + esc(i.ur) + '</p></a><div class="cbody"><p class="en">' + esc(i.en) + '</p><div class="acts"><button type="button" data-act="copy">📋 Copy</button><button type="button" data-act="wa">💬 WhatsApp</button><button type="button" data-act="img">🖼️ Image</button></div></div></article>';
      }).join('');
    }
    input.addEventListener('input', draw);
  }
})();
