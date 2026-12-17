/* Sukhan Daily admin — runs fully in the browser. Edits are kept as a local draft until you Publish (GitHub) or Export JSON. */
(function () {
  'use strict';
  var CFG = window.SITE || {};
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---- pure-JS SHA-256 (works on http:// and file:// where crypto.subtle is missing) ---- */
  function sha256(str) {
    var utf8 = unescape(encodeURIComponent(str)), K = [], H = [], i, j;
    var rr = function (v, a) { return (v >>> a) | (v << (32 - a)); };
    var p = 0, isP = {}, cand;
    for (cand = 2; p < 64; cand++) { if (!isP[cand]) { for (i = 0; i < 313; i += cand) isP[i] = cand; H[p] = (Math.pow(cand, .5) * 4294967296) | 0; K[p++] = (Math.pow(cand, 1 / 3) * 4294967296) | 0; } }
    H = H.slice(0, 8);
    var words = [], bitLen = utf8.length * 8;
    for (i = 0; i < utf8.length; i++) words[i >> 2] |= utf8.charCodeAt(i) << ((3 - i) % 4) * 8;
    words[bitLen >> 5] |= 0x80 << (24 - bitLen % 32);
    words[(((bitLen + 64) >> 9) << 4) + 15] = bitLen;
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), old = H.slice(0);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2], a = H[0], e = H[4];
        var t1 = H[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & H[5]) ^ (~e & H[6])) + K[i] + (w[i] = i < 16 ? w[i] | 0 : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & H[1]) ^ (a & H[2]) ^ (H[1] & H[2]));
        H = [(t1 + t2) | 0].concat(H); H[4] = (H[4] + t1) | 0; H.length = 8;
      }
      for (i = 0; i < 8; i++) H[i] = (H[i] + old[i]) | 0;
    }
    var out = ''; for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (H[i] >> (j * 8)) & 255; out += (b < 16 ? '0' : '') + b.toString(16); }
    return out;
  }
  window.__sha256 = sha256;

  /* ---- session / login ---- */
  var SKEY = 'sd_admin_exp', LKEY = 'sd_admin_fail';
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { } }
  function loggedIn() { return +ssGet(SKEY) > Date.now(); }
  $('#lf').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = {}; try { f = JSON.parse(lsGet(LKEY) || '{}'); } catch (x) { }
    if (f.until && f.until > Date.now()) { $('#lerr').textContent = 'Too many attempts. Try again in ' + Math.ceil((f.until - Date.now()) / 1000) + 's.'; return; }
    var h = sha256((CFG.adminSalt || '') + $('#pw').value);
    if (!CFG.adminHash) { $('#lerr').textContent = 'No adminHash set in js/config.js'; return; }
    if (h === CFG.adminHash) { lsSet(LKEY, '{}'); ssSet(SKEY, String(Date.now() + 8 * 3600e3)); $('#pw').value = ''; $('#lerr').textContent = ''; start(); }
    else { f.n = (f.n || 0) + 1; if (f.n >= 5) { f.until = Date.now() + 30000; f.n = 0; } lsSet(LKEY, JSON.stringify(f)); $('#lerr').textContent = 'Wrong password.'; }
  });
  $('#logout').addEventListener('click', function () { ssSet(SKEY, '0'); location.reload(); });

  /* ---- data ---- */
  var FILES = { quotes: [], poetry: [], stories: [], poets: [], categories: [], 'story-categories': [], books: [], 'book-categories': [] };
  var DIRTY = {};
  var TAB = 'quotes', UI = { q: '', cat: '', n: 30 };
  function draftKey(n) { return 'sd_draft_' + n; }
  function loadAll() {
    return Promise.all(Object.keys(FILES).map(function (n) {
      return fetch('../data/' + n + '.json?t=' + Date.now()).then(function (r) { if (!r.ok) throw new Error(n + '.json ' + r.status); return r.json(); }).then(function (d) {
        var dr = lsGet(draftKey(n)); if (dr) { try { d = JSON.parse(dr); DIRTY[n] = true; } catch (e) { } } FILES[n] = d;
      });
    }));
  }
  function save(n) { DIRTY[n] = true; lsSet(draftKey(n), JSON.stringify(FILES[n])); badge(); }
  function badge() { var k = Object.keys(DIRTY).filter(function (x) { return DIRTY[x]; }); var b = $('#state'); b.textContent = k.length ? 'Unpublished changes: ' + k.join(', ') : 'Saved'; b.className = 'badge' + (k.length ? '' : ' ok'); }
  function catList(type) { return type === 'stories' ? FILES['story-categories'] : FILES.categories; }
  function catLabel(type, slug) { var c = catList(type).find(function (x) { return x.slug === slug; }); return c ? c.en : slug; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function nextId(type) { var pre = type === 'quotes' ? 'q' : 'p', m = 0; FILES[type].forEach(function (i) { var n = parseInt(i.id.slice(1), 10); if (n > m) m = n; }); return pre + String(m + 1).padStart(3, '0'); }
  function slugify(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'story-' + Date.now(); }
  function resolveCat(type, v) { v = String(v).trim().toLowerCase(); var c = catList(type).find(function (x) { return x.slug === v || x.en.toLowerCase() === v || x.ur === v.trim(); }); return c ? c.slug : null; }

  /* ---- UI ---- */
  var TABS = [['quotes', 'Quotes'], ['poetry', 'Poetry'], ['stories', 'Stories'], ['poets', 'Poets'], ['books', 'Books'], ['bulk', 'Bulk add'], ['publish', 'Publish'], ['settings', 'Settings']];
  function renderTabs() { $('#tabs').innerHTML = TABS.map(function (t) { return '<button class="tab' + (t[0] === TAB ? ' on' : '') + '" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join(''); }
  $('#tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (!b) return; TAB = b.getAttribute('data-t'); UI = { q: '', cat: '', n: 30 }; render(); });
  function render() { renderTabs(); badge(); ({ quotes: listView, poetry: listView, stories: listView, poets: poetsView, books: booksView, bulk: bulkView, publish: publishView, settings: settingsView })[TAB](); }

  function listView() {
    var type = TAB, items = FILES[type].slice().sort(function (a, b) { return (b.date || '') < (a.date || '') ? -1 : 1; });
    var q = UI.q.toLowerCase();
    var list = items.filter(function (i) { return (!UI.cat || i.cat === UI.cat) && (!q || (JSON.stringify(i)).toLowerCase().indexOf(q) >= 0); });
    var cats = catList(type);
    var h = '<div class="stats"><div><b>' + FILES.quotes.length + '</b>Quotes</div><div><b>' + FILES.poetry.length + '</b>Poetry</div><div><b>' + FILES.stories.length + '</b>Stories</div></div>';
    h += '<div class="bar"><input id="s" type="search" placeholder="Search…" value="' + esc(UI.q) + '"><select id="c"><option value="">All categories</option>' + cats.map(function (c) { return '<option value="' + c.slug + '"' + (UI.cat === c.slug ? ' selected' : '') + '>' + esc(c.en) + '</option>'; }).join('') + '</select><button class="btn" id="add">+ Add new</button></div>';
    h += '<p style="color:var(--mut);font-size:.85rem">' + list.length + ' item(s)</p>';
    h += list.slice(0, UI.n).map(function (i) {
      return '<div class="row"><div class="u">' + esc(type === 'stories' ? i.title : i.ur) + '</div>' + (type === 'stories' ? '<div style="font-size:.9rem">' + esc(i.title_en || '') + '</div>' : '<div style="font-size:.9rem;color:var(--mut)">' + esc(i.en) + '</div>') + '<div class="m"><span class="tag">' + esc(catLabel(type, i.cat)) + '</span><span>' + esc(i.id) + '</span><span>' + esc(i.date || '') + '</span></div><div class="a"><button class="btn ghost sm" data-edit="' + esc(i.id) + '">Edit</button><button class="btn danger sm" data-del="' + esc(i.id) + '">Delete</button></div></div>';
    }).join('');
    if (list.length > UI.n) h += '<p style="text-align:center"><button class="btn ghost" id="more">Show more</button></p>';
    $('#main').innerHTML = h;
    $('#s').addEventListener('input', function (e) { UI.q = e.target.value; UI.n = 30; var p = e.target.selectionStart; listView(); var s = $('#s'); s.focus(); try { s.setSelectionRange(p, p); } catch (x) { } });
    $('#c').addEventListener('change', function (e) { UI.cat = e.target.value; UI.n = 30; listView(); });
    $('#add').addEventListener('click', function () { editor(null); });
    var m = $('#more'); if (m) m.addEventListener('click', function () { UI.n += 30; listView(); });
  }
  $('#main').addEventListener('click', function (e) {
    var ed = e.target.closest('[data-edit]'), de = e.target.closest('[data-del]');
    if (ed) editor(ed.getAttribute('data-edit'));
    if (de && confirm('Delete this item?')) { FILES[TAB] = FILES[TAB].filter(function (i) { return i.id !== de.getAttribute('data-del'); }); save(TAB); listView(); }
  });


  /* social image generator */
  var GRAD = [['#0f766e', '#134e4a'], ['#1e40af', '#1e1b4b'], ['#6d28d9', '#1e1b4b'], ['#be123c', '#7f1d1d'], ['#4b5563', '#111827'], ['#b45309', '#78350f'], ['#047857', '#064e3b'], ['#c2410c', '#7c2d12'], ['#0369a1', '#164e63'], ['#15803d', '#14532d'], ['#a21caf', '#581c87'], ['#475569', '#1e293b']];
  function wrapL(ctx, text, maxW) { var out = []; text.split('\n').forEach(function (para) { var line = ''; para.split(/\s+/).forEach(function (w) { var t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }); if (line) out.push(line); }); return out; }
  function drawSocial(text, g, cat, W, H, logo) {
    var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), m = Math.round(W * .05);
    var gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, g[0]); gr.addColorStop(1, g[1]); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    var rg = x.createRadialGradient(W * .18, H * .15, 10, W * .18, H * .15, W * .8); rg.addColorStop(0, 'rgba(255,255,255,.2)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(253,230,138,.55)'; x.lineWidth = 3; x.strokeRect(m, m, W - 2 * m, H - 2 * m); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1.5; x.strokeRect(m + 14, m + 14, W - 2 * m - 28, H - 2 * m - 28);
    var cy0 = m + Math.round(H * .075);
    x.save(); x.beginPath(); x.rect(0, 0, W, H); x.arc(W / 2 + 12, cy0 - 6, 22, 0, 7); x.clip('evenodd'); x.fillStyle = '#fde68a'; x.beginPath(); x.arc(W / 2, cy0, 26, 0, 7); x.fill(); x.restore();
    x.direction = 'rtl'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.textBaseline = 'middle';
    var top = cy0 + 60, bottom = H - m - Math.round(H * .13), avail = bottom - top, maxW = W - 2 * m - 110, size = Math.round(W * .062), lines;
    for (; size >= 28; size -= 3) { x.font = '600 ' + size + 'px "Noto Nastaliq Urdu", serif'; lines = wrapL(x, text, maxW); var lw0 = lines.length > 1 ? lines[lines.length - 1].trim().split(/\s+/).length : 9; if (lines.length * size * 2.05 <= avail && (lw0 > 1 || size <= 40)) break; }
    var lh = size * 2.05, y = top + (avail - lines.length * lh) / 2 + lh / 2; x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowBlur = 8; lines.forEach(function (l, i) { x.fillText(l, W / 2, y + i * lh); }); x.shadowBlur = 0;
    var ly = H - m - Math.round(H * .075); x.strokeStyle = 'rgba(253,230,138,.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(W / 2 - 60, ly - Math.round(H * .055)); x.lineTo(W / 2 + 60, ly - Math.round(H * .055)); x.stroke();
    x.direction = 'ltr'; x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = '700 ' + Math.round(W * .03) + 'px Inter, sans-serif';
    var lw = Math.round(W * .06), label = CFG.name || '', tw = x.measureText(label).width, gx = (W - (lw + 14 + tw)) / 2;
    if (logo) x.drawImage(logo, gx, ly - lw / 2, lw, lw); else gx -= lw / 2 + 7;
    x.fillText(label, gx + (logo ? lw + 14 : 0), ly - (cat ? 8 : 0));
    if (cat) { x.font = '500 ' + Math.round(W * .022) + 'px Inter, sans-serif'; x.fillStyle = 'rgba(255,255,255,.75)'; x.fillText(cat, gx + (logo ? lw + 14 : 0), ly + Math.round(W * .026)); }
    return c;
  }
  function socialImage(text, catSlug, kind) {
    if (!text) { alert('Write the Urdu text first.'); return; }
    var ci = FILES.categories.findIndex(function (c) { return c.slug === catSlug; }), g = GRAD[(ci < 0 ? 0 : ci) % 12], cat = catLabel('quotes', catSlug);
    var W = 1080, H = kind === 'story' ? 1920 : kind === 'portrait' ? 1350 : 1080, th = 0, en = ''; try { th = +localStorage.getItem('sd-th') || 0; } catch (e) { }
    var sel = document.getElementById('si_th'); if (sel) th = +sel.value; try { localStorage.setItem('sd-th', th); } catch (e) { }
    var enEl = document.getElementById('f_en'), showEn = document.getElementById('si_en'); if (enEl && showEn && showEn.checked) en = (enEl.value || '').trim();
    var fin = function (logo) { var c = window.SDCard ? SDCard.draw({ text: text, en: en, showEn: !!en, cat: cat, W: W, H: H, logo: logo, theme: th, g: g, name: CFG.name, host: (CFG.url || '').replace(/^https?:\/\//, '').replace(/\/$/, '') }) : drawSocial(text, g, cat, W, H, logo); c.toBlob(function (bl) { if (!bl) { if (logo) return fin(null); alert('Could not create image'); return; } var a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = 'sukhan-' + kind + '-' + Date.now() + '.png'; document.body.appendChild(a); a.click(); a.remove(); }, 'image/png'); };
    var go = function () { var im = new Image(), done = false, run = function (l) { if (done) return; done = true; try { fin(l); } catch (e) { fin(null); } }; im.onload = function () { run(im); }; im.onerror = function () { run(null); }; im.src = '../logo.svg'; setTimeout(function () { run(null); }, 1500); };
    if (document.fonts && document.fonts.load) document.fonts.load('600 40px "Noto Nastaliq Urdu"', text).then(go, go); else go();
  }
  function overlay(html) { $('#ovbox').innerHTML = html; $('#ov').classList.add('on'); }
  function closeOv() { $('#ov').classList.remove('on'); }
  $('#ov').addEventListener('mousedown', function (e) { if (e.target.id === 'ov') closeOv(); });
  function editor(id) {
    var type = TAB, it = id ? FILES[type].find(function (i) { return i.id === id; }) : null, cats = catList(type);
    var catSel = '<label>Category</label><select id="f_cat">' + cats.map(function (c) { return '<option value="' + c.slug + '"' + (it && it.cat === c.slug ? ' selected' : '') + '>' + esc(c.en) + '</option>'; }).join('') + '</select>';
    var h = '<h1>' + (it ? 'Edit' : 'Add') + ' ' + (type === 'stories' ? 'story' : type === 'poetry' ? 'poetry' : 'quote') + '</h1>' + catSel;
    if (type === 'stories') {
      h += '<label>Title (Urdu)</label><input class="ur" id="f_title" value="' + esc(it ? it.title : '') + '"><label>Title (English)</label><input id="f_te" value="' + esc(it ? it.title_en : '') + '"><label>Story text (Urdu) — separate paragraphs with a blank line</label><textarea class="ur" id="f_body" rows="9">' + esc(it ? it.body.join('\n\n') : '') + '</textarea><label>Short summary (English)</label><textarea id="f_en" rows="2">' + esc(it ? it.en : '') + '</textarea><label>Moral (Urdu)</label><input class="ur" id="f_moral" value="' + esc(it ? it.moral : '') + '"><label>Moral (English)</label><input id="f_me" value="' + esc(it ? it.moral_en || '' : '') + '">';
    } else {
      h += '<label>Urdu text' + (type === 'poetry' ? ' (use a new line between the two misras)' : '') + '</label><textarea class="ur" id="f_ur" rows="' + (type === 'poetry' ? 3 : 4) + '">' + esc(it ? it.ur : '') + '</textarea><label>English meaning</label><textarea id="f_en" rows="3">' + esc(it ? it.en : '') + '</textarea>';
      if (type === 'poetry') {
        h += '<div class="note" style="margin-top:12px">Only add verses by a named poet if they are <b>public domain</b> or you have <b>permission</b>, and give the source. Leave Poet empty for your own original lines.</div><label>Poet (optional)</label><select id="f_poet"><option value="">— original (Sukhan Daily) —</option>' + FILES.poets.map(function (p) { return '<option value="' + esc(p.slug) + '"' + (it && it.poet === p.slug ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select><label>Source (book / edition / page)</label><input id="f_src" value="' + esc(it ? it.source || '' : '') + '"><label>Source link (optional)</label><input id="f_surl" value="' + esc(it ? it.source_url || '' : '') + '"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="f_rc" style="width:auto"' + (it && it.rights_confirmed ? ' checked' : '') + '> I confirm this verse is public domain or I have permission to publish it</label>';
      }
      h += '<label style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" id="f_idx" style="width:auto"' + (it && it.index ? ' checked' : '') + '> Let Google index this page (otherwise only category pages are indexed)</label>';
    }
    if (type !== 'stories') h += '<div class="note" style="margin-top:12px"><b>Social image</b> — make a picture of this text for WhatsApp / Instagram / Facebook<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px"><select id="si_th" style="width:auto">' + (window.SDCard ? SDCard.THEMES.map(function (t, i) { return '<option value="' + i + '">' + t.n + '</option>'; }).join('') : '') + '</select><label style="display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" id="si_en" style="width:auto"> English line</label></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn ghost sm" type="button" data-si="sq">⬜ Square</button><button class="btn ghost sm" type="button" data-si="portrait">🖼️ 4:5 Feed</button><button class="btn ghost sm" type="button" data-si="story">📱 Story</button></div></div>';
    h += '<p class="err" id="ferr"></p><div style="display:flex;gap:8px"><button class="btn" id="fs">Save</button><button class="btn ghost" id="fc">Cancel</button></div>';
    overlay(h);
    $('#fc').onclick = closeOv;
    Array.prototype.forEach.call(document.querySelectorAll('[data-si]'), function (b) { b.onclick = function () { socialImage(($('#f_ur').value || '').trim(), $('#f_cat').value, b.getAttribute('data-si')); }; });
    $('#fs').onclick = function () {
      var v = function (i) { return ($('#' + i).value || '').trim(); }, err = $('#ferr');
      if (type === 'stories') {
        if (!v('f_title') || !v('f_body')) { err.textContent = 'Title and story text are required.'; return; }
        var body = v('f_body').split(/\n\s*\n/).map(function (s) { return s.trim(); }).filter(Boolean);
        if (it) { it.cat = v('f_cat'); it.title = v('f_title'); it.title_en = v('f_te'); it.body = body; it.en = v('f_en'); it.moral = v('f_moral'); it.moral_en = v('f_me'); }
        else { var sl = slugify(v('f_te') || v('f_title')); while (FILES.stories.some(function (s) { return s.id === sl; })) sl += '-2'; FILES.stories.push({ id: sl, cat: v('f_cat'), title: v('f_title'), title_en: v('f_te'), body: body, en: v('f_en'), moral: v('f_moral'), moral_en: v('f_me'), date: today() }); }
      } else {
        if (!v('f_ur')) { err.textContent = 'Urdu text is required.'; return; }
        var extra = { index: $('#f_idx').checked };
        if (type === 'poetry') {
          extra.poet = v('f_poet'); extra.source = v('f_src'); extra.source_url = v('f_surl'); extra.rights_confirmed = $('#f_rc').checked;
          if (extra.poet && (!extra.source || !extra.rights_confirmed)) { err.textContent = 'For a named poet, enter the source and confirm you have the right to publish it.'; return; }
          if (!extra.poet) { delete extra.poet; delete extra.source; delete extra.source_url; delete extra.rights_confirmed; }
        }
        if (!extra.index) delete extra.index;
        if (it) { it.cat = v('f_cat'); it.ur = v('f_ur'); it.en = v('f_en'); ['poet', 'source', 'source_url', 'rights_confirmed', 'index'].forEach(function (k) { delete it[k]; }); Object.keys(extra).forEach(function (k) { it[k] = extra[k]; }); }
        else { var ni = { id: nextId(type), cat: v('f_cat'), ur: v('f_ur'), en: v('f_en'), date: today() }; Object.keys(extra).forEach(function (k) { ni[k] = extra[k]; }); FILES[type].push(ni); }
      }
      save(type); closeOv(); listView();
    };
  }

  function bulkView() {
    $('#main').innerHTML = '<div class="card"><h2>Bulk add quotes / poetry</h2><p class="h">One item per line: <code>category | Urdu text | English meaning</code>. For poetry, put <code> / </code> between the two lines. Category can be the slug or English name (e.g. <code>yaad</code>, <code>Maa Baap</code>).</p><label>Add to</label><select id="bt"><option value="quotes">Quotes</option><option value="poetry">Poetry</option></select><label>Lines</label><textarea class="ur" id="bl" rows="10" placeholder="yaad | یاد وہ مہمان ہے... | Memory is a guest..."></textarea><p class="err" id="berr"></p><button class="btn" id="bgo">Import</button></div><div class="card"><h2>Available categories</h2><p class="h">' + FILES.categories.map(function (c) { return '<code>' + esc(c.slug) + '</code>'; }).join(' · ') + '</p></div>';
    $('#bgo').onclick = function () {
      var type = $('#bt').value, lines = $('#bl').value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean), ok = 0, bad = [];
      lines.forEach(function (l, n) {
        var p = l.split('|').map(function (x) { return x.trim(); });
        var cat = p.length >= 3 ? resolveCat('quotes', p[0]) : null;
        if (!cat || !p[1]) { bad.push(n + 1); return; }
        var ur = type === 'poetry' ? p[1].replace(/\s+\/\s+/g, '\n') : p[1];
        var id = nextId(type); FILES[type].push({ id: id, cat: cat, ur: ur, en: p.slice(2).join(' | '), date: today() }); ok++;
      });
      if (ok) save(type);
      $('#berr').style.color = bad.length ? '' : '#16a34a';
      $('#berr').textContent = 'Imported ' + ok + ' item(s).' + (bad.length ? ' Skipped line(s): ' + bad.join(', ') + ' (check format/category).' : '');
      if (ok && !bad.length) $('#bl').value = '';
      badge();
    };
  }

  /* ---- publish ---- */
  function gh() { try { return JSON.parse(lsGet('sd_gh') || '{}'); } catch (e) { return {}; } }
  function b64(s) { return btoa(unescape(encodeURIComponent(s))); }
  function publishView() {
    var g = gh(), dirty = Object.keys(DIRTY).filter(function (k) { return DIRTY[k]; });
    $('#main').innerHTML = '<div class="note">Changes are saved as a draft in this browser. Choose <b>Publish to GitHub</b> to commit them to your repository (a GitHub Action then rebuilds every page automatically, and your host redeploys), or <b>Download JSON</b> and upload the files to <code>data/</code> yourself.</div>' +
      '<div class="card"><h2>Publish to GitHub</h2><p class="h">Needs a fine-grained personal access token with <b>Contents: Read and write</b> for this repo only. The token is stored only in this browser.</p><div class="grid2"><div><label>Owner</label><input id="g_o" value="' + esc(g.owner || '') + '" placeholder="your-github-username"></div><div><label>Repository</label><input id="g_r" value="' + esc(g.repo || '') + '"></div><div><label>Branch</label><input id="g_b" value="' + esc(g.branch || 'main') + '"></div><div><label>Data folder in repo</label><input id="g_p" value="' + esc(g.path || 'data/') + '"></div></div><label>Token</label><input id="g_t" type="password" value="' + esc(g.token || '') + '" autocomplete="off"><div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn" id="pub"' + (dirty.length ? '' : ' disabled') + '>Publish ' + (dirty.length ? '(' + dirty.join(', ') + ')' : '(nothing to publish)') + '</button></div><div class="log" id="log" hidden></div></div>' +
      '<div class="card"><h2>Download / import JSON</h2><p class="h">Export any data file, or replace one with a file you edited elsewhere.</p><div style="display:flex;gap:8px;flex-wrap:wrap">' + Object.keys(FILES).map(function (n) { return '<button class="btn ghost sm" data-dl="' + n + '">⬇ ' + n + '.json</button>'; }).join('') + '</div><label>Import (replaces the chosen file)</label><div class="grid2"><select id="imp_n">' + Object.keys(FILES).map(function (n) { return '<option>' + n + '</option>'; }).join('') + '</select><input type="file" id="imp_f" accept="application/json,.json"></div><p class="err" id="imp_e"></p></div>';
    var log = function (m) { var l = $('#log'); l.hidden = false; l.textContent += m + '\n'; l.scrollTop = l.scrollHeight; };
    $('#pub').onclick = function () {
      var cfg = { owner: $('#g_o').value.trim(), repo: $('#g_r').value.trim(), branch: $('#g_b').value.trim() || 'main', path: ($('#g_p').value.trim() || 'data/').replace(/^\/+/, '').replace(/\/?$/, '/'), token: $('#g_t').value.trim() };
      lsSet('sd_gh', JSON.stringify(cfg));
      if (!cfg.owner || !cfg.repo || !cfg.token) { log('Fill owner, repository and token first.'); return; }
      $('#pub').disabled = true; $('#log').textContent = '';
      var hd = { Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' };
      var chain = Promise.resolve();
      dirty.forEach(function (n) {
        chain = chain.then(function () {
          var url = 'https://api.github.com/repos/' + cfg.owner + '/' + cfg.repo + '/contents/' + cfg.path + n + '.json';
          log('→ ' + n + '.json: checking…');
          return fetch(url + '?ref=' + encodeURIComponent(cfg.branch), { headers: hd }).then(function (r) { if (r.status === 404) return null; if (!r.ok) throw new Error('GET ' + r.status); return r.json(); }).then(function (cur) {
            var body = { message: 'Update ' + n + '.json via admin panel', content: b64(JSON.stringify(FILES[n], null, 1) + '\n'), branch: cfg.branch }; if (cur && cur.sha) body.sha = cur.sha;
            return fetch(url, { method: 'PUT', headers: hd, body: JSON.stringify(body) });
          }).then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error('PUT ' + r.status + ' ' + t.slice(0, 160)); }); DIRTY[n] = false; try { localStorage.removeItem(draftKey(n)); } catch (e) { } log('✓ ' + n + '.json published'); });
        });
      });
      chain.then(function () { log('Done. Next: the GitHub Action rebuilds the static pages (about 1 minute), then the site updates.'); badge(); }).catch(function (e) { log('✗ ' + e.message); }).then(function () { $('#pub').disabled = false; badge(); });
    };
    $('#main').onclick = function (e) {
      var d = e.target.closest('[data-dl]'); if (!d) return; var n = d.getAttribute('data-dl');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(FILES[n], null, 1) + '\n'], { type: 'application/json' })); a.download = n + '.json'; document.body.appendChild(a); a.click(); a.remove();
    };
    $('#imp_f').onchange = function (e) {
      var f = e.target.files[0]; if (!f) return; var n = $('#imp_n').value, r = new FileReader();
      r.onload = function () { try { var d = JSON.parse(r.result); if (!Array.isArray(d)) throw new Error('JSON must be a list'); if (!confirm('Replace ' + n + '.json with ' + d.length + ' items?')) return; FILES[n] = d; save(n); $('#imp_e').style.color = '#16a34a'; $('#imp_e').textContent = 'Imported ' + d.length + ' items into ' + n; render(); } catch (x) { $('#imp_e').style.color = ''; $('#imp_e').textContent = 'Invalid file: ' + x.message; } };
      r.readAsText(f);
    };
  }


  function poetsView() {
    var h = '<div class="bar"><span style="align-self:center;color:var(--mut)">' + FILES.poets.length + ' poet profiles (biography only)</span><button class="btn" id="padd">+ Add poet</button></div>';
    h += FILES.poets.map(function (p) { return '<div class="row"><div><b>' + esc(p.name) + '</b> <span class="u" style="display:inline">' + esc(p.name_ur) + '</span></div><div class="m"><span class="tag">' + esc(p.era) + '</span><span>' + esc(p.born || '') + (p.died ? '–' + esc(p.died) : '') + '</span><span>' + esc(p.rights) + '</span></div><div class="a"><button class="btn ghost sm" data-pedit="' + esc(p.slug) + '">Edit</button><button class="btn danger sm" data-pdel="' + esc(p.slug) + '">Delete</button></div></div>'; }).join('');
    $('#main').innerHTML = h;
    $('#padd').onclick = function () { poetEditor(null); };
  }
  function poetEditor(slug) {
    var p = slug ? FILES.poets.find(function (x) { return x.slug === slug; }) : null; p = p || { era: 'modern', rights: 'copyright', themes: [], works: [] };
    var sel = function (id, opts, cur) { return '<select id="' + id + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; };
    overlay('<h1>' + (slug ? 'Edit' : 'Add') + ' poet</h1><div class="note">Write the biography in your own words. Do not paste verses here — verses go in the Poetry tab with a source.</div><div class="grid2"><div><label>Name (English)</label><input id="p_n" value="' + esc(p.name || '') + '"></div><div><label>Name (Urdu)</label><input class="ur" id="p_u" value="' + esc(p.name_ur || '') + '"></div><div><label>Born (year)</label><input id="p_b" value="' + esc(p.born || '') + '"></div><div><label>Died (year, blank if living)</label><input id="p_d" value="' + esc(p.died || '') + '"></div></div><label>Place</label><input id="p_pl" value="' + esc(p.place || '') + '"><div class="grid2"><div><label>Language(s)</label><input id="p_l" value="' + esc(p.lang || 'Urdu') + '"></div><div><label>Known as</label><input id="p_k" value="' + esc(p.known_as || '') + '"></div><div><label>Period</label>' + sel('p_e', [['classical', 'Classical Urdu'], ['modern', 'Modern Urdu'], ['contemporary', 'New-generation Urdu'], ['english', 'English'], ['world', 'World']], p.era) + '</div><div><label>Copyright status of verses</label>' + sel('p_r', [['public-domain', 'Public domain'], ['copyright', 'Copyright protected']], p.rights) + '</div></div><label>Biography (2–4 sentences)</label><textarea id="p_bio" rows="5">' + esc(p.bio || '') + '</textarea><label>Themes (comma separated)</label><input id="p_t" value="' + esc((p.themes || []).join(', ')) + '"><label>Notable works (one per line)</label><textarea id="p_w" rows="4">' + esc((p.works || []).join('\n')) + '</textarea><p class="err" id="p_err"></p><div style="display:flex;gap:8px"><button class="btn" id="p_s">Save</button><button class="btn ghost" id="p_c">Cancel</button></div>');
    $('#p_c').onclick = closeOv;
    $('#p_s').onclick = function () {
      var v = function (i) { return ($('#' + i).value || '').trim(); };
      if (!v('p_n') || !v('p_bio')) { $('#p_err').textContent = 'Name and biography are required.'; return; }
      var o = { slug: p.slug || slugify(v('p_n')), name: v('p_n'), name_ur: v('p_u'), era: v('p_e'), lang: v('p_l'), born: v('p_b'), died: v('p_d'), place: v('p_pl'), known_as: v('p_k'), bio: v('p_bio'), themes: v('p_t').split(',').map(function (x) { return x.trim(); }).filter(Boolean), works: v('p_w').split('\n').map(function (x) { return x.trim(); }).filter(Boolean), rights: v('p_r') };
      if (slug) { var i = FILES.poets.findIndex(function (x) { return x.slug === slug; }); FILES.poets[i] = o; } else { if (FILES.poets.some(function (x) { return x.slug === o.slug; })) { $('#p_err').textContent = 'A poet with this name already exists.'; return; } FILES.poets.push(o); }
      save('poets'); closeOv(); poetsView();
    };
  }
  $('#main').addEventListener('click', function (e) {
    var ed = e.target.closest('[data-pedit]'), de = e.target.closest('[data-pdel]');
    if (ed) poetEditor(ed.getAttribute('data-pedit'));
    if (de && confirm('Delete this poet profile?')) { FILES.poets = FILES.poets.filter(function (x) { return x.slug !== de.getAttribute('data-pdel'); }); save('poets'); poetsView(); }
  });


  function booksView() {
    var h = '<div class="bar"><span style="align-self:center;color:var(--mut)">' + FILES.books.length + ' books (library links + your own hosted files)</span><button class="btn" id="badd">+ Add book</button></div>';
    h += FILES.books.map(function (b) { var c = FILES['book-categories'].find(function (x) { return x.slug === b.cat; }); return '<div class="row"><div><b>' + esc(b.title) + '</b> <span class="u" style="display:inline">' + esc(b.title_ur || '') + '</span><div style="color:var(--mut);font-size:.85rem">' + esc(b.author) + '</div></div><div class="m"><span class="tag">' + esc(c ? c.en : b.cat) + '</span><span>' + esc(b.lang) + '</span>' + (b.file ? '<span class="tag">📘 hosted</span>' : '') + (b.hidden ? '<span class="tag" style="background:#fee2e2;color:#991b1b">hidden</span>' : '') + '</div><div class="a"><button class="btn ghost sm" data-bedit="' + esc(b.slug) + '">Edit</button><button class="btn danger sm" data-bdel="' + esc(b.slug) + '">Delete</button></div></div>'; }).join('');
    $('#main').innerHTML = h; $('#badd').onclick = function () { bookEditor(null); };
  }
  function bookEditor(slug) {
    var b = slug ? FILES.books.find(function (x) { return x.slug === slug; }) : null; b = b || { cat: 'urdu-classics', lang: 'ur', sources: [] };
    var s0 = b.sources[0] || {}, s1 = b.sources[1] || {};
    var opts = FILES['book-categories'].map(function (c) { return '<option value="' + esc(c.slug) + '"' + (c.slug === b.cat ? ' selected' : '') + '>' + esc(c.en) + '</option>'; }).join('');
    overlay('<h1>' + (slug ? 'Edit' : 'Add') + ' free book</h1><div class="note">Add a book as a <b>library link</b>, or <b>upload your own file</b> (PDF/EPUB) — but only if it is <b>public domain</b>, <b>your own work</b>, or you have <b>written permission</b>. Never upload pirated or scanned copyrighted books. Write the description in your own words.</div>' +
      '<div class="grid2"><div><label>Title (English / roman)</label><input id="b_t" value="' + esc(b.title || '') + '"></div><div><label>Title (Urdu, optional)</label><input class="ur" id="b_tu" value="' + esc(b.title_ur || '') + '"></div><div><label>Author</label><input id="b_a" value="' + esc(b.author || '') + '"></div><div><label>Author (Urdu, optional)</label><input class="ur" id="b_au" value="' + esc(b.author_ur || '') + '"></div><div><label>Category</label><select id="b_c">' + opts + '</select></div><div><label>Language code (ur / en)</label><input id="b_l" value="' + esc(b.lang || 'ur') + '"></div><div><label>First published (year)</label><input id="b_y" value="' + esc(b.year || '') + '"></div></div>' +
      '<label>Description (45–70 words, your own words)</label><textarea id="b_d" rows="4">' + esc(b.desc || '') + '</textarea><label>Why it is free (one sentence)</label><input id="b_p" value="' + esc(b.pd_note || '') + '">' +
      '<div class="card" style="margin:10px 0"><h2>📘 Host the file on this site (optional)</h2><p class="h">Choose a PDF or EPUB (max 25 MB). It is uploaded straight to your GitHub repo at <code>files/books/</code>. Needs the GitHub token saved in the Publish tab.</p><input type="file" id="b_file" accept=".pdf,.epub,application/pdf,application/epub+zip"><button class="btn ghost sm" type="button" id="b_up" style="margin-top:8px">⬆️ Upload file</button> <span id="b_ups" class="h"></span><label>File path (filled after upload, or type one you added yourself)</label><input id="b_f" placeholder="files/books/my-book.pdf" value="' + esc(b.file || '') + '"><div class="grid2"><div><label>Rights (required for hosted files)</label><select id="b_r"><option value="">— choose —</option><option value="public-domain"' + (b.rights === 'public-domain' ? ' selected' : '') + '>Public domain</option><option value="own"' + (b.rights === 'own' ? ' selected' : '') + '>My own work</option><option value="permission"' + (b.rights === 'permission' ? ' selected' : '') + '>I have written permission</option></select></div><div><label>Rights note (e.g. author died 1938; permission from X)</label><input id="b_rn" value="' + esc(b.rights_note || '') + '"></div></div></div>' +
      '<div class="grid2"><div><label>Source 1 name</label><input id="b_n0" value="' + esc(s0.name || '') + '"></div><div><label>Source 1 link (https://…)</label><input id="b_u0" value="' + esc(s0.url || '') + '"></div><div><label>Source 2 name (optional)</label><input id="b_n1" value="' + esc(s1.name || '') + '"></div><div><label>Source 2 link (optional)</label><input id="b_u1" value="' + esc(s1.url || '') + '"></div></div>' +
      '<label><input type="checkbox" id="b_i"' + (b.index ? ' checked' : '') + '> Let Google index this book page</label><label><input type="checkbox" id="b_h"' + (b.hidden ? ' checked' : '') + '> Hide this book (e.g. its link is dead)</label><p class="err" id="b_err"></p><div style="display:flex;gap:8px"><button class="btn" id="b_s">Save</button><button class="btn ghost" id="b_c2">Cancel</button></div>');
    $('#b_c2').onclick = closeOv;
    $('#b_up').onclick = function () {
      var f = $('#b_file').files[0], st = $('#b_ups'), g = gh();
      if (!f) { st.textContent = 'Choose a file first.'; return; }
      if (!/\.(pdf|epub)$/i.test(f.name)) { st.textContent = 'Only PDF or EPUB.'; return; }
      if (f.size > 25 * 1024 * 1024) { st.textContent = 'File is over 25 MB.'; return; }
      if (!g.owner || !g.repo || !g.token) { st.textContent = 'Save your GitHub owner, repo and token in the Publish tab first.'; return; }
      var base = (b.slug || slugify(($('#b_t').value || '').trim() || f.name.replace(/\.[^.]+$/, ''))) || 'book', ext = f.name.match(/\.(pdf|epub)$/i)[1].toLowerCase(), path = 'files/books/' + base + '.' + ext;
      st.textContent = 'Uploading…'; $('#b_up').disabled = true;
      var rd = new FileReader();
      rd.onload = function () {
        var b64s = String(rd.result).split(',')[1], hd = { Authorization: 'Bearer ' + g.token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' }, url = 'https://api.github.com/repos/' + g.owner + '/' + g.repo + '/contents/' + path;
        fetch(url + '?ref=' + encodeURIComponent(g.branch || 'main'), { headers: hd }).then(function (r) { return r.status === 404 ? null : r.json(); }).then(function (cur) {
          var body = { message: 'Add book file ' + path + ' via admin panel', content: b64s, branch: g.branch || 'main' }; if (cur && cur.sha) body.sha = cur.sha;
          return fetch(url, { method: 'PUT', headers: hd, body: JSON.stringify(body) });
        }).then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error(r.status + ' ' + t.slice(0, 120)); }); $('#b_f').value = path; st.textContent = '✓ Uploaded. Now choose rights and Save, then Publish.'; })
          .catch(function (e) { st.textContent = '✗ ' + e.message; }).then(function () { $('#b_up').disabled = false; });
      };
      rd.onerror = function () { st.textContent = 'Could not read the file.'; $('#b_up').disabled = false; };
      rd.readAsDataURL(f);
    };
    $('#b_s').onclick = function () {
      var v = function (i) { return ($('#' + i).value || '').trim(); }, err = $('#b_err');
      var hasSrc = v('b_u0') && v('b_n0');
      if (!v('b_t') || !v('b_a') || !v('b_d') || (!hasSrc && !v('b_f'))) { err.textContent = 'Title, author, description and either a hosted file or one source (name + link) are required.'; return; }
      if (v('b_f') && !v('b_r')) { err.textContent = 'Choose the rights for the hosted file (public domain, your own work, or permission).'; return; }
      if (v('b_f') && !/^files\/books\/[A-Za-z0-9._-]+\.(pdf|epub)$/i.test(v('b_f'))) { err.textContent = 'File path must look like files/books/name.pdf'; return; }
      var srcs = []; if (hasSrc) srcs.push({ name: v('b_n0'), url: v('b_u0'), type: 'read' }); if (v('b_u1') && v('b_n1')) srcs.push({ name: v('b_n1'), url: v('b_u1'), type: 'read' });
      if (!srcs.every(function (x) { return /^https:\/\//.test(x.url); })) { err.textContent = 'Links must start with https://'; return; }
      var o = { slug: b.slug || slugify(v('b_t')), title: v('b_t'), title_ur: v('b_tu'), author: v('b_a'), author_ur: v('b_au'), lang: v('b_l') || 'ur', cat: v('b_c'), year: v('b_y'), desc: v('b_d'), pd_note: v('b_p') || 'Free to read at the linked library.', sources: srcs };
      if (v('b_f')) { o.file = v('b_f'); o.rights = v('b_r'); o.rights_note = v('b_rn'); }
      if ($('#b_h').checked) o.hidden = true;
      if ($('#b_i').checked) o.index = true;
      if (slug) { var i = FILES.books.findIndex(function (x) { return x.slug === slug; }); FILES.books[i] = o; } else { if (FILES.books.some(function (x) { return x.slug === o.slug; })) { err.textContent = 'A book with this title already exists.'; return; } FILES.books.push(o); }
      save('books'); closeOv(); booksView();
    };
  }
  $('#main').addEventListener('click', function (e) {
    var ed = e.target.closest('[data-bedit]'), de = e.target.closest('[data-bdel]');
    if (ed) bookEditor(ed.getAttribute('data-bedit'));
    if (de && confirm('Delete this book?')) { FILES.books = FILES.books.filter(function (x) { return x.slug !== de.getAttribute('data-bdel'); }); save('books'); booksView(); }
  });

  function settingsView() {
    $('#main').innerHTML = '<div class="card"><h2>Change password</h2><p class="h">Type a new password, copy the hash, and paste it as <code>adminHash</code> in <code>site.json</code> (edit on GitHub, then commit — the site rebuilds automatically).</p><label>New password</label><input id="np" type="text" autocomplete="off"><button class="btn" style="margin-top:10px" id="mk">Generate hash</button><label>Hash</label><textarea id="nh" rows="2" readonly></textarea></div>' +
      '<div class="card"><h2>Categories</h2><p class="h">Used by quotes &amp; poetry. Adding one here creates it in categories.json (publish to apply).</p>' + FILES.categories.map(function (c) { return '<span class="tag" style="display:inline-block;margin:2px">' + esc(c.emoji + ' ' + c.en + ' · ' + c.slug) + '</span>'; }).join('') + '<div class="grid2" style="margin-top:10px"><div><label>Slug (a-z, 0-9, -)</label><input id="k_s"></div><div><label>English name</label><input id="k_e"></div><div><label>Urdu name</label><input class="ur" id="k_u"></div><div><label>Emoji</label><input id="k_m" value="✨"></div></div><p class="err" id="k_err"></p><button class="btn" id="k_add">Add category</button></div>' +
      '<div class="card"><h2>Drafts</h2><p class="h">Discard unpublished changes and reload the published data.</p><button class="btn danger" id="rs">Discard all drafts</button></div>';
    $('#mk').onclick = function () { $('#nh').value = sha256((CFG.adminSalt || '') + $('#np').value); };
    $('#k_add').onclick = function () {
      var s = $('#k_s').value.trim().toLowerCase(), e = $('#k_e').value.trim(), u = $('#k_u').value.trim();
      if (!/^[a-z0-9-]+$/.test(s) || !e) { $('#k_err').textContent = 'Valid slug and English name required.'; return; }
      if (FILES.categories.some(function (c) { return c.slug === s; })) { $('#k_err').textContent = 'Slug already exists.'; return; }
      FILES.categories.push({ slug: s, ur: u, en: e, emoji: $('#k_m').value.trim() || '✨', desc: e }); save('categories'); settingsView();
    };
    $('#rs').onclick = function () { if (!confirm('Discard all unpublished drafts?')) return; Object.keys(FILES).forEach(function (n) { try { localStorage.removeItem(draftKey(n)); } catch (e) { } }); DIRTY = {}; start(); };
  }

  function start() {
    $('#login').hidden = true; $('#panel').hidden = false;
    loadAll().then(render).catch(function (e) { $('#main').innerHTML = '<div class="note">Could not load data files: ' + esc(e.message) + '. Open the site through a web server (not file://).</div>'; renderTabs(); });
  }
  if (loggedIn()) start();
})();
