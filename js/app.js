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
  (function () {
    var b = document.getElementById('thb'); if (!b) return; var mq = window.matchMedia && matchMedia('(prefers-color-scheme: dark)');
    function cur() { return document.documentElement.getAttribute('data-theme') || (mq && mq.matches ? 'dark' : 'light'); }
    function paint() { var d = cur() === 'dark'; b.textContent = d ? '☀️' : '🌙'; b.setAttribute('aria-label', d ? 'Switch to light mode' : 'Switch to dark mode'); var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', d ? '#11151c' : '#0f766e'); }
    b.addEventListener('click', function () { var n = cur() === 'dark' ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', n); try { localStorage.setItem('sd-th2', n); } catch (e) { } paint(); });
    if (mq && mq.addEventListener) mq.addEventListener('change', function () { if (!document.documentElement.getAttribute('data-theme')) paint(); });
    paint();
  })();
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
  function drawCard(text, g, cat, W, H, logo) {
    var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), m = Math.round(W * 0.05);
    var gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, g[0]); gr.addColorStop(1, g[1]); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    var rg = x.createRadialGradient(W * .18, H * .15, 10, W * .18, H * .15, W * .8); rg.addColorStop(0, 'rgba(255,255,255,.2)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(0, 0, W, H);
    var rg2 = x.createRadialGradient(W * .9, H * .95, 10, W * .9, H * .95, W * .7); rg2.addColorStop(0, 'rgba(0,0,0,.25)'); rg2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = rg2; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(253,230,138,.55)'; x.lineWidth = 3; x.strokeRect(m, m, W - 2 * m, H - 2 * m);
    x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1.5; x.strokeRect(m + 14, m + 14, W - 2 * m - 28, H - 2 * m - 28);
    var cy0 = m + Math.round(H * .075);
    x.save(); x.beginPath(); x.rect(0, 0, W, H); x.arc(W / 2 + 12, cy0 - 6, 22, 0, 7); x.clip('evenodd'); x.fillStyle = '#fde68a'; x.beginPath(); x.arc(W / 2, cy0, 26, 0, 7); x.fill(); x.restore();
    x.direction = 'rtl'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.textBaseline = 'middle';
    var top = cy0 + 60, bottom = H - m - Math.round(H * .13), avail = bottom - top, maxW = W - 2 * m - 110, size = Math.round(W * .062), lines;
    for (; size >= 28; size -= 3) { x.font = '600 ' + size + 'px "Noto Nastaliq Urdu", serif'; lines = wrapLines(x, text, maxW); var lastW = lines.length > 1 ? lines[lines.length - 1].trim().split(/\s+/).length : 9; if (lines.length * size * 2.05 <= avail && (lastW > 1 || size <= 40)) break; }
    var lh = size * 2.05, y = top + (avail - lines.length * lh) / 2 + lh / 2;
    x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowBlur = 8; lines.forEach(function (l, i) { x.fillText(l, W / 2, y + i * lh); }); x.shadowBlur = 0;
    var ly = H - m - Math.round(H * .075);
    x.strokeStyle = 'rgba(253,230,138,.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(W / 2 - 60, ly - Math.round(H * .055)); x.lineTo(W / 2 + 60, ly - Math.round(H * .055)); x.stroke();
    x.direction = 'ltr'; x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = '700 ' + Math.round(W * .03) + 'px Inter, sans-serif';
    var lw = Math.round(W * .06), label = S.name || '', tw = x.measureText(label).width, gx = (W - (lw + 14 + tw)) / 2;
    if (logo) x.drawImage(logo, gx, ly - lw / 2, lw, lw); else gx -= lw / 2 + 7;
    x.fillText(label, gx + (logo ? lw + 14 : 0), ly - (cat ? 8 : 0));
    if (cat) { x.font = '500 ' + Math.round(W * .022) + 'px Inter, sans-serif'; x.fillStyle = 'rgba(255,255,255,.75)'; x.fillText(cat, gx + (logo ? lw + 14 : 0), ly + Math.round(W * .026)); }
    return c;
  }
  function saveImage(w, kind) {
    var text = textOf(w), g = GR[+w.getAttribute('data-g') || 0], cat = w.getAttribute('data-cat') || '';
    var W = 1080, H = kind === 'story' ? 1920 : kind === 'portrait' ? 1350 : 1080;
    var fin = function (logo) {
      var pr = prefs(), c = window.SDCard ? SDCard.draw({ text: text, en: enOf(w), showEn: pr.en, cat: cat, W: W, H: H, logo: logo, theme: pr.th, g: g, name: S.name, host: hostOf() }) : drawCard(text, g, cat, W, H, logo);
      c.toBlob(function (bl) {
        if (!bl) { if (logo) return fin(null); toast('Could not save image'); return; }
        var a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = (S.name || 'quote').toLowerCase().replace(/\s+/g, '-') + (kind === 'sq' ? '' : '-' + kind) + '.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); toast('Image saved');
      }, 'image/png');
    };
    var go = function () { var im = new Image(); var done = false; var run = function (l) { if (done) return; done = true; try { fin(l); } catch (e) { fin(null); } }; im.onload = function () { run(im); }; im.onerror = function () { run(null); }; im.src = ROOT + 'logo.svg'; setTimeout(function () { run(null); }, 1500); };
    var go2 = function () { if (document.fonts && document.fonts.load) document.fonts.load('600 40px "Noto Nastaliq Urdu"', text).then(go, go); else go(); };
    ensureCard(go2);
  }
  function enOf(w) { var e = w.querySelector('.en'); return e ? e.textContent.trim() : ''; }
  function hostOf() { return (S.url || location.host || '').replace(/^https?:\/\//, '').replace(/\/$/, ''); }
  function prefs() { var th = 0, en = false; try { th = +localStorage.getItem('sd-th') || 0; en = localStorage.getItem('sd-en') === '1'; } catch (e) { } return { th: th, en: en }; }
  function setPref(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function ensureCard(cb) { if (window.SDCard) return cb(); var sc = document.createElement('script'); sc.src = ROOT + 'js/card.js'; sc.onload = cb; sc.onerror = cb; document.head.appendChild(sc); }
  function sizeSheet(w) {
    var old = document.getElementById('sz'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'sz'; d.className = 'sz';
    ensureCard(function () {
      var pr = prefs(), sw = (window.SDCard ? SDCard.THEMES : []).map(function (t, i) { var b = t.auto ? ['#0f766e', '#1e40af'] : t.bg; return '<button type="button" class="th' + (i === pr.th ? ' on' : '') + '" data-t="' + i + '" title="' + t.n + '" aria-label="' + t.n + '" style="background:linear-gradient(135deg,' + b[0] + ',' + b[1] + ')"></button>'; }).join('');
      d.innerHTML = '<div class="szb"><b>Save as image</b><div class="ths">' + sw + '</div><label class="ten"><input type="checkbox" id="sz-en"' + (pr.en ? ' checked' : '') + '> Add English translation</label><button data-k="sq">⬜ Square post (1080×1080)</button><button data-k="portrait">🖼️ Instagram / Facebook (1080×1350)</button><button data-k="story">📱 Status / Story (1080×1920)</button><button data-k="x" class="cn">Cancel</button></div>';
    });
    d.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-t]'); if (t) { setPref('sd-th', t.getAttribute('data-t')); [].forEach.call(d.querySelectorAll('.th'), function (b) { b.classList.toggle('on', b === t); }); return; }
      if (e.target.id === 'sz-en') { setPref('sd-en', e.target.checked ? '1' : '0'); return; }
      var k = e.target.getAttribute && e.target.getAttribute('data-k'); if (k === 'sq' || k === 'story' || k === 'portrait') saveImage(w, k); if (k || e.target === d) d.remove();
    });
    document.body.appendChild(d);
  }
  document.addEventListener('click', function (e) {
    var bt = e.target.closest('[data-act]'); if (!bt) return;
    var w = wrapOf(bt); if (!w) return; var act = bt.getAttribute('data-act');
    if (act === 'copy') { var txt = textOf(w) + '\n\n— ' + (S.name || ''); var ok = function () { toast('Copied!'); }; if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(ok, function () { fallbackCopy(txt, ok); }); else fallbackCopy(txt, ok); }
    else if (act === 'wa') window.open('https://wa.me/?text=' + encodeURIComponent(textOf(w) + '\n\n' + urlOf(w)), '_blank', 'noopener');
    else if (act === 'img') sizeSheet(w);
    else if (act === 'fav') toggleFav(w);
  });


  /* favourites (stored in this browser only) */
  function favs() { try { return JSON.parse(localStorage.getItem('sd-fav') || '[]'); } catch (e) { return []; } }
  function keyOf(w) { var a = w.querySelector('a.tile'), m = a && a.getAttribute('href').match(/(quote|poem)\/([^\/]+)\/?$/); return m ? m[1] + '/' + m[2] : null; }
  function markFavs() {
    var f = favs(); document.querySelectorAll('[data-g]').forEach(function (w) { var b = w.querySelector('[data-act="fav"]'); if (!b) return; var on = f.indexOf(keyOf(w)) >= 0; b.textContent = on ? '♥' : '♡'; b.classList.toggle('on', on); });
  }
  function toggleFav(w) {
    var k = keyOf(w); if (!k) return; var f = favs(), i = f.indexOf(k);
    if (i >= 0) f.splice(i, 1); else f.unshift(k);
    try { localStorage.setItem('sd-fav', JSON.stringify(f)); } catch (e) { toast('Saving is blocked in this browser'); return; }
    markFavs(); toast(i >= 0 ? 'Removed from saved' : 'Saved ♥');
    if ($('#favres') && i >= 0) w.remove(), drawFavInfo();
  }
  function drawFavInfo() { var n = favs().length, el = $('#favinfo'); if (el) el.textContent = n ? n + ' saved item' + (n === 1 ? '' : 's') + ' (stored only in this browser).' : 'Nothing saved yet. Tap ♡ on any quote or poem to keep it here.'; }
  var fsb = $('#fsb');
  if (fsb) fsb.addEventListener('click', function () { var d = document.documentElement, n = ((+d.getAttribute('data-fs') || 0) + 1) % 3; if (n) d.setAttribute('data-fs', n); else d.removeAttribute('data-fs'); try { localStorage.setItem('sd-fs', n); } catch (e) { } toast(['Text size: normal', 'Text size: large', 'Text size: extra large'][n]); });
  markFavs();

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

  /* saved page */
  var favres = $('#favres');
  if (favres) {
    drawFavInfo();
    Promise.all([getJSON('categories'), getJSON('quotes'), getJSON('poetry')]).then(function (r) {
      var cats = {}, idx = {}; r[0].forEach(function (c, i) { cats[c.slug] = c; idx[c.slug] = i % 12; });
      favres.innerHTML = favs().map(function (key) {
        var p = key.split('/'), list = p[0] === 'quote' ? r[1] : r[2], i = list.filter(function (x) { return x.slug === p[1]; })[0]; if (!i) return '';
        var c = cats[i.cat] || { en: i.cat }, g = idx[i.cat] || 0;
        return '<article class="card" data-g="' + g + '" data-cat="' + esc(c.en) + '"><a class="tile" style="--c:var(--g' + g + ')" href="' + ROOT + p[0] + '/' + i.slug + '/"><span class="tag">' + esc(c.en) + '</span><p class="ur" lang="ur" dir="rtl">' + esc(i.ur) + '</p></a><div class="cbody"><p class="en">' + esc(i.en) + '</p><div class="acts"><button type="button" data-act="copy">📋 Copy</button><button type="button" data-act="wa">💬 WhatsApp</button><button type="button" data-act="img">🖼️ Image</button><button type="button" class="fv" data-act="fav" aria-label="Save">♡</button></div></div></article>';
      }).join(''); markFavs();
    }).catch(function () { var el = $('#favinfo'); if (el) el.textContent = 'Could not load saved items.'; });
  }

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
        return '<article class="card" data-g="' + g + '" data-cat="' + esc(c.en) + '"><a class="tile" style="--c:var(--g' + g + ')" href="' + ROOT + k + '/' + i.slug + '/"><span class="tag">' + esc(c.en) + '</span><p class="ur" lang="ur" dir="rtl">' + esc(i.ur) + '</p></a><div class="cbody"><p class="en">' + esc(i.en) + '</p><div class="acts"><button type="button" data-act="copy">📋 Copy</button><button type="button" data-act="wa">💬 WhatsApp</button><button type="button" data-act="img">🖼️ Image</button><button type="button" class="fv" data-act="fav" aria-label="Save">♡</button></div></div></article>';
      }).join(''); markFavs();
    }
    input.addEventListener('input', draw);
  }
})();
