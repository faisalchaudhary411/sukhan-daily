#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Sukhan Daily static site generator (Python 3.8+, standard library only).
Reads  site.json + data/*.json  and writes real, crawlable HTML pages:
  /quotes/  /quotes/<category>/  /quote/<slug>/   (same for poetry/poem, stories/story)
plus sitemap.xml, robots.txt, llms.txt, feed.xml, manifest, js/config.js.
Run:  python3 tools/build.py
"""
import json, os, re, sys, html, math, datetime, shutil

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
E = lambda s: html.escape(str(s if s is not None else ''), quote=True)
TODAY = datetime.date.today().isoformat()

def rd(name):
    with open(os.path.join(ROOT, name), encoding='utf-8') as f:
        return json.load(f)
def wr(path, text):
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)

SITE = rd('site.json')
NAME = SITE.get('name', 'Sukhan Daily'); NAME_UR = SITE.get('nameUr', '')
BASE = (SITE.get('url') or '').strip().rstrip('/')
if 'YOUR-DOMAIN' in BASE: BASE = ''
PER = int(SITE.get('perPage', 24) or 24)
if not BASE:
    print('WARNING: "url" is empty in site.json -> canonical links, sitemap, Open Graph URLs and llms.txt use relative/no URLs. Set it to your domain, e.g. "https://sukhandaily.com"')

CATS = rd('data/categories.json')
QUOTES = rd('data/quotes.json'); POEMS = rd('data/poetry.json'); STORIES = rd('data/stories.json')
SCATS = rd('data/story-categories.json')
CAT = {c['slug']: c for c in CATS}; CATIDX = {c['slug']: i % 12 for i, c in enumerate(CATS)}
try: POETS = rd('data/poets.json')
except Exception: POETS = []
POET = {p['slug']: p for p in POETS}
BOOKS = rd('data/books.json') if os.path.exists(os.path.join(ROOT, 'data/books.json')) else []
_ok = []
for _b in BOOKS:
    if _b.get('hidden'): continue
    _b.setdefault('sources', [])
    if _b.get('file') and (not _b.get('rights') or not os.path.exists(os.path.join(ROOT, _b['file']))):
        print('WARNING: hosted book skipped (needs rights + existing file):', _b.get('slug')); continue
    if not _b['sources'] and not _b.get('file'): print('WARNING: book without link or file skipped:', _b.get('slug')); continue
    _ok.append(_b)
BOOKS = _ok
RIGHTS = {'public-domain': 'public domain', 'own': 'our own work', 'permission': 'shared with the rights holder\'s written permission'}
BCATS = rd('data/book-categories.json') if BOOKS else []; BRES = rd('data/book-resources.json') if BOOKS else []
BCAT = {c['slug']: c for c in BCATS}
SCAT = {c['slug']: c for c in SCATS}; SCATIDX = {c['slug']: (i + 3) % 12 for i, c in enumerate(SCATS)}

# ---------- slugs (persisted so URLs never change) ----------
def mkslug(text, taken, maxlen=58):
    words = re.findall(r'[a-z0-9]+', text.lower()); out = ''
    for w in words:
        if len(out) + len(w) + 1 > maxlen: break
        out = (out + '-' + w) if out else w
    out = out or 'item'; s = out; n = 2
    while s in taken: s = '%s-%d' % (out, n); n += 1
    taken.add(s); return s
changed = {}
for fname, items, key in (('quotes', QUOTES, 'en'), ('poetry', POEMS, 'en'), ('stories', STORIES, 'title_en')):
    taken = set(i['slug'] for i in items if i.get('slug'))
    for it in items:
        if not it.get('slug'):
            it['slug'] = it['id'] if fname == 'stories' else mkslug(it.get(key) or it['id'], taken)
            if fname == 'stories': taken.add(it['slug'])
            changed[fname] = True
for fname, items in (('quotes', QUOTES), ('poetry', POEMS), ('stories', STORIES)):
    if changed.get(fname):
        wr('data/%s.json' % fname, json.dumps(items, ensure_ascii=False, indent=1) + '\n'); print('assigned slugs ->', fname)

def bydate(a): return a.get('date', '')
QUOTES.sort(key=bydate, reverse=True); POEMS.sort(key=bydate, reverse=True); STORIES.sort(key=bydate, reverse=True)

PAGES = []   # (path, lastmod)
def url(path): return (BASE + '/' + path) if BASE else ''
def short(s, n=62):
    s = s.strip()
    if len(s) <= n: return s
    c = s[:n].rsplit(' ', 1)[0].rstrip(',;:-')
    return c + '…'
def trunc(s, n=158):
    s = re.sub(r'\s+', ' ', s).strip()
    return s if len(s) <= n else s[:n].rsplit(' ', 1)[0].rstrip(',;:-') + '…'
def jl(obj): return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + '</script>'

# ---------- shared HTML ----------
FONTS = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Nastaliq+Urdu:wght@400;600;700&display=swap'
def head(title, desc, path, root, jsonld=(), noindex=False, og='website', prev=None, nxt=None, img=None):
    t = E(title); d = E(desc)
    canon = '<link rel="canonical" href="%s">' % E(url(path)) if BASE else ''
    robots = 'noindex,follow' if noindex else 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1'
    ogimg = (BASE + '/og-default.png') if BASE else root + 'og-default.png'
    rel = ''
    if prev: rel += '<link rel="prev" href="%s">' % E(prev)
    if nxt: rel += '<link rel="next" href="%s">' % E(nxt)
    gsc = '<meta name="google-site-verification" content="%s">' % E(SITE['gscVerification']) if SITE.get('gscVerification') else ''
    ga = ''
    if SITE.get('gaId'):
        ga = '<script async src="https://www.googletagmanager.com/gtag/js?id=%s"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","%s");</script>' % (E(SITE['gaId']), E(SITE['gaId']))
    ads = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=%s" crossorigin="anonymous"></script>' % E(SITE['adsenseClient']) if SITE.get('adsenseClient') else ''
    return ('<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
            '<title>%s</title>\n<meta name="description" content="%s">\n<meta name="robots" content="%s">\n%s\n'
            '<meta name="theme-color" content="#0f766e">\n%s'
            '<meta property="og:site_name" content="%s"><meta property="og:type" content="%s"><meta property="og:title" content="%s"><meta property="og:description" content="%s">%s<meta property="og:image" content="%s"><meta property="og:locale" content="en_US"><meta property="og:locale:alternate" content="ur_PK">\n'
            '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="%s"><meta name="twitter:description" content="%s"><meta name="twitter:image" content="%s">\n'
            '%s<link rel="alternate" type="application/rss+xml" title="%s" href="%sfeed.xml">\n'
            '<link rel="manifest" href="%smanifest.webmanifest"><link rel="icon" href="%sfavicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="%sapple-touch-icon.png">\n'
            '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
            '<link rel="stylesheet" href="%s">\n<link rel="stylesheet" href="%scss/style.css">\n%s%s%s\n</head>\n') % (
        t, d, robots, canon, gsc, E(NAME), og, t, d,
        ('<meta property="og:url" content="%s">' % E(url(path))) if BASE else '', E(ogimg), t, d, E(ogimg),
        rel, E(NAME), root, root, root, root, FONTS, root, ''.join(jl(j) for j in jsonld), ga, ads)

def header(active, root):
    nav = [('home', '', 'Home'), ('quotes', 'quotes/', 'Quotes'), ('poetry', 'poetry/', 'Poetry'), ('stories', 'stories/', 'Stories'), ('books', 'books/', 'Free Books'), ('poets', 'poets/', 'Poets'), ('categories', 'categories/', 'Categories'), ('favorites', 'favorites/', '♥ Saved')]
    links = ''.join('<a href="%s%s"%s>%s</a>' % (root, p, ' class="on" aria-current="page"' if k == active else '', n) for k, p, n in nav)
    form = lambda i: '<form action="%ssearch/" method="get" role="search"><label class="sr" for="%s">Search</label><input id="%s" type="search" name="q" placeholder="Search quotes, poetry…" autocomplete="off"></form>' % (root, i, i)
    return ('<body data-root="%s"><script>try{var f=localStorage.getItem("sd-fs");if(f)document.documentElement.setAttribute("data-fs",f);var th=localStorage.getItem("sd-th2");if(th==="dark"||th==="light")document.documentElement.setAttribute("data-theme",th)}catch(e){}</script>\n<a class="skip" href="#main">Skip to content</a>\n<header class="hd"><div class="wrap"><a class="logo" href="%s"><img src="%slogo.svg" width="38" height="38" alt=""><span>%s<small>Urdu quotes · poetry · stories</small></span></a>'
            '<nav class="nav" aria-label="Main">%s</nav><div class="hsearch">%s</div><button class="fsb thb" id="thb" type="button" aria-label="Switch to dark mode" title="Light / dark mode">🌙</button><button class="fsb" id="fsb" type="button" aria-label="Change text size" title="Text size">A<small>a</small></button><button class="burger" id="burger" aria-label="Menu" aria-expanded="false" aria-controls="drawer">☰</button></div>'
            '<div class="drawer" id="drawer">%s%s</div></header>\n') % (root, root or './', root, E(NAME), links, form('hq'), form('hq2'), links)

def footer(root):
    f = _footer(root).replace('>All Categories</a>', '>All Categories</a><a href="%spoets/">Famous Poets</a>' % root, 1)
    wa = SITE.get('whatsappChannel')
    if wa: f = f.replace('<nav aria-label="Explore">', '<nav aria-label="Explore">', 1).replace('</p></div>', '</p><a class="ft-wa" href="%s" target="_blank" rel="noopener">Join WhatsApp Channel</a></div>' % E(wa), 1)
    return f

def _footer(root):
    pop = ''.join('<a href="%squotes/%s/">%s Quotes</a>' % (root, c['slug'], E(c['en'])) for c in CATS[:8])
    return ('<footer class="ft"><div class="wrap ftgrid"><div><a class="flogo" href="%s"><img src="%slogo.svg" width="40" height="40" alt="" loading="lazy"><b>%s</b></a><p>Original Urdu quotes, poetry and moral stories — read, copy and share on WhatsApp.</p></div>'
            '<nav aria-label="Explore"><b>Explore</b><a href="%squotes/">Urdu Quotes</a><a href="%spoetry/">Urdu Poetry</a><a href="%sstories/">Urdu Stories</a><a href="%sbooks/">Free Books</a><a href="%scategories/">All Categories</a><a href="%sfeed.xml">RSS Feed</a></nav>'
            '<nav aria-label="Popular topics"><b>Popular topics</b>%s</nav>'
            '<nav aria-label="Company"><b>%s</b><a href="%sabout/">About Us</a><a href="%scontact/">Contact Us</a><a href="%sprivacy/">Privacy Policy</a><a href="%sterms/">Terms &amp; Conditions</a><a href="%sdisclaimer/">Disclaimer</a></nav></div>'
            '<div class="wrap"><p class="copy">© %d %s. Original content — please link back when sharing.</p></div></footer>\n<button class="top" id="top" aria-label="Scroll to top">↑</button><div class="toast" id="toast" role="status"></div>\n'
            '<script src="%sjs/config.js"></script><script src="%sjs/app.js" defer></script>\n</body></html>\n') % (
        root or './', root, E(NAME), root, root, root, root, root, root, pop, 'Company', root, root, root, root, root, datetime.date.today().year, E(NAME), root, root)

def crumbs(items, root):
    """items: [(label, path or None)]; returns (html, jsonld)"""
    h = '<nav class="crumb" aria-label="Breadcrumb">' + ' / '.join(('<a href="%s%s">%s</a>' % (root, p, E(l))) if p is not None else '<span aria-current="page">%s</span>' % E(l) for l, p in items) + '</nav>'
    j = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": l, **({"item": url(p)} if (p is not None and BASE) else {})} for i, (l, p) in enumerate(items)]}
    return h, j

def page(path, title, desc, body, active='', jsonld=(), noindex=False, og='website', prev=None, nxt=None, lastmod=None, in_sitemap=True):
    depth = len([p for p in path.split('/') if p]); root = '../' * depth
    html_ = head(title, desc, path, root, jsonld, noindex, og, prev, nxt) + header(active, root) + '<main id="main">' + body.replace('{ROOT}', root) + '</main>\n' + footer(root)
    wr(path + 'index.html' if path else 'index.html', html_)
    if in_sitemap and not noindex: PAGES.append((path, lastmod or TODAY))

# ---------- components ----------
def actions():
    return '<div class="acts"><button type="button" data-act="copy">📋 Copy</button><button type="button" data-act="wa">💬 WhatsApp</button><button type="button" data-act="img">🖼️ Image</button><button type="button" class="fv" data-act="fav" aria-label="Save to favourites" title="Save">♡</button></div>'

def card(it, kind):
    cat = CAT[it['cat']]
    return ('<article class="card" data-g="%d" data-cat="%s"><a class="tile" style="--c:var(--g%d)" href="{ROOT}%s/%s/" aria-label="%s"><span class="tag">%s</span><p class="ur" lang="ur" dir="rtl">%s</p></a>'
            '<div class="cbody"><p class="en">%s</p>%s</div></article>') % (CATIDX[it['cat']], E(cat['en']), CATIDX[it['cat']], kind, it['slug'], E(short(it['en'], 80)), E(cat['en']), E(it['ur']), E(it['en']), actions())

def story_card(s):
    sc = SCAT[s['cat']]
    return ('<article class="card scard"><a class="tile" style="--c:var(--g%d)" href="{ROOT}story/%s/"><span class="tag">%s</span><p class="ur" lang="ur" dir="rtl">%s</p></a>'
            '<div class="cbody"><h3><a href="{ROOT}story/%s/">%s</a></h3><p>%s</p><a class="rd" href="{ROOT}story/%s/">Read story →</a></div></article>') % (SCATIDX[s['cat']], s['slug'], E(sc['en']), E(s['title']), s['slug'], E(s['title_en']), E(trunc(s['en'], 120)), s['slug'])

def item_list_ld(items, kind, name):
    return {"@context": "https://schema.org", "@type": "ItemList", "name": name, "numberOfItems": len(items),
            "itemListElement": [{"@type": "ListItem", "position": i + 1, **({"url": url('%s/%s/' % (kind, it['slug']))} if BASE else {}), "name": short(it.get('en') or it.get('title_en'), 90)} for i, it in enumerate(items[:50])]}

def faq(qas):
    h = '<section class="faq" aria-labelledby="faq-h"><h2 id="faq-h">Frequently asked questions</h2>' + ''.join('<details><summary>%s</summary><p>%s</p></details>' % (E(q), E(a)) for q, a in qas) + '</section>'
    j = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in qas]}
    return h, j

def pager(base_path, n, total_pages, root):
    if total_pages <= 1: return ''
    def u(i): return root + (base_path if i == 1 else '%spage/%d/' % (base_path, i))
    prev = '<a rel="prev" href="%s">← Previous</a>' % u(n - 1) if n > 1 else '<span></span>'
    nxt = '<a rel="next" href="%s">Next →</a>' % u(n + 1) if n < total_pages else '<span></span>'
    nums = ''.join(('<a href="%s"%s>%d</a>' % (u(i), ' class="cur" aria-current="page"' if i == n else '', i)) for i in range(1, total_pages + 1))
    return '<nav class="pager" aria-label="Pagination">%s<span class="nums">%s</span>%s</nav>' % (prev, nums, nxt)

def chips(kind, active=None, items=None):
    counts = {}
    for it in items: counts[it['cat']] = counts.get(it['cat'], 0) + 1
    h = '<div class="chips" aria-label="Categories"><a class="chip%s" href="{ROOT}%ss/">All<i>%d</i></a>' % (' on' if not active else '', kind if kind != 'poem' else 'poetry', len(items))
    h = h.replace('%ss/' % ('poem'), 'poetry/')
    base = 'quotes' if kind == 'quote' else 'poetry'
    h = '<div class="chips" aria-label="Categories"><a class="chip%s" href="{ROOT}%s/">All<i>%d</i></a>' % (' on' if not active else '', base, len(items))
    for c in CATS:
        if counts.get(c['slug']):
            h += '<a class="chip%s" href="{ROOT}%s/%s/">%s %s<i>%d</i></a>' % (' on' if active == c['slug'] else '', base, c['slug'], c['emoji'], E(c['en']), counts[c['slug']])
    return h + '</div>'

# ---------- listing / category pages ----------
def build_collection(kind, items, label, label_ur, hub_desc):
    base = 'quotes' if kind == 'quote' else 'poetry'
    total_pages = max(1, math.ceil(len(items) / PER))
    for n in range(1, total_pages + 1):
        chunk = items[(n - 1) * PER: n * PER]
        path = base + '/' + ('' if n == 1 else 'page/%d/' % n)
        bc_h, bc_j = crumbs([('Home', ''), (label, None if n == 1 else base + '/')] + ([('Page %d' % n, None)] if n > 1 else []), '{ROOT}')
        title = '%s Collection — %d Original %s | %s' % (label, len(items), 'Quotes (اقوال)' if kind == 'quote' else 'Shayari (شاعری)', NAME) if n == 1 else '%s — Page %d | %s' % (label, n, NAME)
        body = ('<div class="wrap">%s<h1 class="page">%s <span class="ur" lang="ur">%s</span></h1><p class="lead intro">%s</p>%s<div class="grid">%s</div>%s</div>') % (
            bc_h, E(label), label_ur, E(hub_desc), chips(kind, None, items), ''.join(card(i, kind) for i in chunk), pager(base + '/', n, total_pages, '{ROOT}'))
        pv = url(base + '/' + ('' if n - 1 == 1 else 'page/%d/' % (n - 1))) if (n > 1 and BASE) else None
        nx = url(base + '/page/%d/' % (n + 1)) if (n < total_pages and BASE) else None
        page(path, title, trunc(hub_desc if n == 1 else '%s Page %d of %d.' % (label, n, total_pages)), body, base, [bc_j, item_list_ld(chunk, kind, label)], prev=pv, nxt=nx, noindex=(n > 1))
    # categories
    for c in CATS:
        its = [i for i in items if i['cat'] == c['slug']]
        if not its: continue
        n_other = len([i for i in (POEMS if kind == 'quote' else QUOTES) if i['cat'] == c['slug']])
        path = '%s/%s/' % (base, c['slug'])
        bc_h, bc_j = crumbs([('Home', ''), (label, base + '/'), (c['en'], None)], '{ROOT}')
        if kind == 'quote':
            title = '%s Quotes in Urdu — %d %s Quotes | %s' % (c['en'], len(its), c['alt'].title() if len(c['alt']) < 16 else c['alt'], NAME)
            h1 = '%s Quotes in Urdu' % c['en']; noun = 'quotes'
        else:
            title = '%s Poetry in Urdu — %d Two-Line Shayari | %s' % (c['en'], len(its), NAME)
            h1 = '%s Poetry in Urdu (Two-Line Shayari)' % c['en']; noun = 'poems'
        title = short(title, 70)
        intro = c['intro'] if kind == 'quote' else c['intro'].replace('quotes', 'poetry').replace('Quotes', 'Poetry')
        qas = [
            ('What are %s %s in Urdu?' % (c['en'], noun), c['desc'].replace('quotes', noun)),
            ('How many %s %s are on %s?' % (c['en'], noun, NAME), '%s has %d original %s %s in Urdu with English meanings%s.' % (NAME, len(its), c['en'], noun, (', plus %d %s %s' % (n_other, c['en'], 'poems' if kind == 'quote' else 'quotes')) if n_other else '')),
            ('Can I share these %s on WhatsApp or as images?' % noun, 'Yes. Every item has Copy, WhatsApp and Image buttons. The Image button saves a square picture you can post as a status or story. Please link back to %s when you share.' % NAME),
        ]
        extra_faq = c.get('qfaq' if kind == 'quote' else 'pfaq')
        if extra_faq: qas += [tuple(x) for x in extra_faq]
        elif c['slug'] in ('islamic', 'sabr', 'shukar'):
            qas.append(('Are these Qur\'an verses or hadith?', 'No. These are original reflections written in simple Urdu. They are not verses of the Qur\'an or hadith. For religious rulings, please consult a qualified scholar.'))
        faq_h, faq_j = faq(qas)
        cross = ''
        if n_other:
            ob = 'poetry' if kind == 'quote' else 'quotes'
            cross = '<p class="xlink">Also see: <a href="{ROOT}%s/%s/">%s %s in Urdu →</a></p>' % (ob, c['slug'], E(c['en']), 'poetry' if kind == 'quote' else 'quotes')
        others = ''.join('<a class="chip" href="{ROOT}%s/%s/">%s %s</a>' % (base, o['slug'], o['emoji'], E(o['en'])) for o in CATS if o['slug'] != c['slug'] and any(i['cat'] == o['slug'] for i in items))
        essay = c.get('qessay' if kind == 'quote' else 'pessay')
        best_ids = c.get('qbest' if kind == 'quote' else 'pbest') or []
        best = [i for i in its if i['id'] in best_ids]
        picks_h = ('<h2 class="h2s">Editor\'s picks: %s %s</h2><div class="grid">%s</div><h2 class="h2s">All %d %s %s</h2>' % (E(c['en']), noun, ''.join(card(i, kind) for i in best), len(its), E(c['en']), noun)) if (essay and best) else ''
        about_h = ('<section class="about"><h2 class="h2s">About %s %s in Urdu</h2><p>%s</p></section>' % (E(c['en']), noun, E(essay))) if essay else ''
        body = ('<div class="wrap">%s<h1 class="page">%s <span class="ur" lang="ur">%s</span></h1><div class="answer"><strong>Quick answer:</strong> %s</div><p class="lead intro">%s</p>%s%s<div class="grid">%s</div>%s%s<h2 class="h2s">More topics</h2><div class="chips wrapchips">%s</div>%s</div>') % (
            bc_h, E(h1), c['ur'], E(qas[1][1]), E(intro), cross, picks_h, ''.join(card(i, kind) for i in its), about_h, faq_h, others, '')
        page(path, title, trunc(essay if essay else '%s %s in Urdu: %s' % (c['en'], noun, intro)), body, base, [bc_j, item_list_ld(its, kind, h1), faq_j], lastmod=its[0].get('date'))

# ---------- detail pages ----------
def build_details(kind, items, label_plural):
    base = 'quotes' if kind == 'quote' else 'poetry'
    for idx, it in enumerate(items):
        c = CAT[it['cat']]; path = '%s/%s/' % (kind, it['slug'])
        s = short(it['en'], 64)
        suffix = ' | %s %s in Urdu' % (c['en'], 'Quote' if kind == 'quote' else 'Poetry')
        title = short(it['en'].rstrip('.'), max(20, 66 - len(suffix))) + suffix
        desc = trunc('%s — %s. %s %s in Urdu on %s.' % (it['ur'].replace('\n', ' / '), it['en'].rstrip('.'), c['en'], 'quote' if kind == 'quote' else 'poetry', NAME))
        bc_h, bc_j = crumbs([('Home', ''), (label_plural, base + '/'), (c['en'], '%s/%s/' % (base, c['slug'])), (short(it['en'], 40), None)], '{ROOT}')
        same = [x for x in items if x['cat'] == it['cat'] and x['id'] != it['id']]
        pos = next((i for i, x in enumerate(same) if x.get('date', '') <= it.get('date', '')), 0)
        rel = (same[pos:] + same[:pos])[:6]
        sib = [x for x in items if x['cat'] == it['cat']]
        k = sib.index(it); prev_i = sib[k - 1] if k > 0 else None; next_i = sib[k + 1] if k < len(sib) - 1 else None
        pn = '<nav class="pn">%s%s</nav>' % (('<a href="{ROOT}%s/%s/">← Previous</a>' % (kind, prev_i['slug'])) if prev_i else '<span></span>', ('<a href="{ROOT}%s/%s/">Next →</a>' % (kind, next_i['slug'])) if next_i else '<span></span>')
        ld = {"@context": "https://schema.org", "@type": "Quotation" if kind == 'quote' else "CreativeWork", "text": it['ur'], "inLanguage": "ur",
              "name": short(it['en'], 90), "description": it['en'], "datePublished": it.get('date', TODAY), "genre": "Poetry" if kind == 'poem' else "Quotation", "about": c['en'],
              "author": {"@type": "Organization", "name": NAME}, "publisher": {"@type": "Organization", "name": NAME}, "translation": {"@type": "CreativeWork", "text": it['en'], "inLanguage": "en"}}
        if BASE: ld["url"] = url(path); ld["mainEntityOfPage"] = url(path)
        other = POEMS if kind == 'quote' else QUOTES; okind = 'poem' if kind == 'quote' else 'quote'
        osame = [x for x in other if x['cat'] == it['cat']]
        if osame:
            o0 = idx % len(osame); osel = (osame[o0:] + osame[:o0])[:3]
            cross = '<h2 class="h2s">%s %s in Urdu</h2><div class="grid">%s</div>' % (E(c['en']), 'Poetry' if kind == 'quote' else 'Quotes', ''.join(card(x, okind) for x in osel))
        else: cross = ''
        body = ('<div class="wrap"><article class="art">%s<p class="eyebrow"><a href="{ROOT}%s/%s/">%s %s</a></p><h1>%s</h1>'
                '<div class="qwrap card" data-g="%d" data-cat="%s"><a class="tile big-tile" style="--c:var(--g%d)" href="{ROOT}%s"><span class="tag">%s</span><p class="ur" lang="ur" dir="rtl">%s</p></a>%s</div>'
                '<section class="mean"><h2>Meaning in English</h2><p>%s</p></section>%s'
                '<p class="xlink">Browse all <a href="{ROOT}%s/%s/">%s %s in Urdu</a> · <a href="{ROOT}%s/">all %s</a></p></article>'
                '<h2 class="h2s">مزید پڑھیں · More %s %s</h2><div class="grid">%s</div>%s</div>') % (
            bc_h, base, it['cat'], E(c['en']), 'Quotes' if kind == 'quote' else 'Poetry', E(short(it['en'], 90)),
            CATIDX[it['cat']], E(c['en']), CATIDX[it['cat']], path, E(c['en']), E(it['ur']), '<div class="cbody">' + actions() + '</div>',
            E(it['en']), pn, base, it['cat'], E(c['en']), 'quotes' if kind == 'quote' else 'poetry', base, label_plural.lower(), E(c['en']), 'quotes' if kind == 'quote' else 'poetry', ''.join(card(x, kind) for x in rel), cross)
        poet = POET.get(it.get('poet'))
        if poet:
            src = it.get('source') or ''; su = it.get('source_url') or ''
            at = '<p class="attrib">— <a href="{ROOT}poet/%s/">%s</a>%s</p>' % (poet['slug'], E(poet['name']), (', <em>%s</em>' % ((('<a href="%s" rel="nofollow noopener">%s</a>' % (E(su), E(src))) if su else E(src)))) if src else '')
            body = body.replace('<section class="mean">', at + '<section class="mean">', 1)
            ld['author'] = {"@type": "Person", "name": poet['name']}
            if src: ld['isBasedOn'] = src
        ok_idx = bool(SITE.get('indexItemPages')) or bool(it.get('index'))
        page(path, title, desc, body, base, [bc_j, ld], og='article', lastmod=it.get('date'), noindex=not ok_idx)

# ---------- stories ----------
def build_stories():
    total_pages = max(1, math.ceil(len(STORIES) / PER))
    desc = 'Short Urdu stories (kahaniyan) with morals: stories for kids, true-to-life lessons (ikhlaqi waqiat), Islamic moral stories and wisdom tales for older readers — each with an English summary.'
    for n in range(1, total_pages + 1):
        chunk = STORIES[(n - 1) * PER: n * PER]
        path = 'stories/' + ('' if n == 1 else 'page/%d/' % n)
        bc_h, bc_j = crumbs([('Home', ''), ('Stories', None if n == 1 else 'stories/')] + ([('Page %d' % n, None)] if n > 1 else []), '{ROOT}')
        cc = {}
        for s in STORIES: cc[s['cat']] = cc.get(s['cat'], 0) + 1
        ch = '<div class="chips"><a class="chip on" href="{ROOT}stories/">All<i>%d</i></a>' % len(STORIES) + ''.join('<a class="chip" href="{ROOT}stories/%s/">%s<i>%d</i></a>' % (c['slug'], E(c['en']), cc.get(c['slug'], 0)) for c in SCATS if cc.get(c['slug'])) + '</div>'
        body = '<div class="wrap">%s<h1 class="page">Urdu Stories <span class="ur" lang="ur">اردو کہانیاں</span></h1><p class="lead intro">%s</p>%s<div class="grid">%s</div>%s</div>' % (bc_h, E(desc), ch, ''.join(story_card(s) for s in chunk), pager('stories/', n, total_pages, '{ROOT}'))
        title = 'Urdu Moral Stories — %d Short Kahaniyan for Kids & Adults | %s' % (len(STORIES), NAME) if n == 1 else 'Urdu Stories — Page %d | %s' % (n, NAME)
        page(path, short(title, 70), trunc(desc if n == 1 else 'Urdu stories, page %d of %d.' % (n, total_pages)), body, 'stories', [bc_j, item_list_ld(chunk, 'story', 'Urdu Stories')],
             prev=(url('stories/' + ('' if n - 1 == 1 else 'page/%d/' % (n - 1))) if (n > 1 and BASE) else None), nxt=(url('stories/page/%d/' % (n + 1)) if (n < total_pages and BASE) else None), noindex=(n > 1))
    for sc in SCATS:
        its = [s for s in STORIES if s['cat'] == sc['slug']]
        if not its: continue
        path = 'stories/%s/' % sc['slug']
        bc_h, bc_j = crumbs([('Home', ''), ('Stories', 'stories/'), (sc['en'], None)], '{ROOT}')
        qas = [('What are %s?' % sc['en'], sc['desc']), ('How many %s are there on %s?' % (sc['en'], NAME), '%s has %d original %s, each with an English summary and a moral.' % (NAME, len(its), sc['en'])),
               ('Are these stories original?', 'Yes. They are retold or written in our own words. Folk tales and fables that are part of the common heritage are retold in fresh Urdu; other stories are original.')]
        fh, fj = faq(qas)
        body = '<div class="wrap">%s<h1 class="page">%s <span class="ur" lang="ur">%s</span></h1><div class="answer"><strong>Quick answer:</strong> %s</div><div class="grid">%s</div>%s</div>' % (bc_h, E(sc['en']), sc['ur'], E(qas[1][1]), ''.join(story_card(s) for s in its), fh)
        page(path, short('%s — %d Urdu Stories with Moral | %s' % (sc['en'], len(its), NAME), 70), trunc(sc['desc'] + ' Each story has an English summary.'), body, 'stories', [bc_j, item_list_ld(its, 'story', sc['en']), fj])
    for idx, s in enumerate(STORIES):
        sc = SCAT[s['cat']]; path = 'story/%s/' % s['slug']
        words = sum(len(p.split()) for p in s['body']); mins = max(1, round(words / 120))
        bc_h, bc_j = crumbs([('Home', ''), ('Stories', 'stories/'), (sc['en'], 'stories/%s/' % sc['slug']), (s['title_en'], None)], '{ROOT}')
        qas = [('What is the moral of "%s"?' % s['title_en'], s.get('moral_en') or s['en']), ('What is "%s" about?' % s['title_en'], s['en'])]
        fh, fj = faq(qas)
        rel = [x for x in STORIES if x['cat'] == s['cat'] and x['id'] != s['id']][:3]
        if len(rel) < 3: rel += [x for x in STORIES if x['cat'] != s['cat']][:3 - len(rel)]
        ld = {"@context": "https://schema.org", "@type": "Article", "headline": s['title_en'], "alternativeHeadline": s['title'], "description": s['en'], "inLanguage": "ur", "articleSection": sc['en'], "datePublished": s.get('date', TODAY), "dateModified": s.get('date', TODAY),
              "wordCount": words, "author": {"@type": "Organization", "name": NAME}, "publisher": {"@type": "Organization", "name": NAME}, "isAccessibleForFree": True, "learningResourceType": "story"}
        if BASE: ld["mainEntityOfPage"] = url(path); ld["url"] = url(path)
        body = ('<div class="wrap"><article class="art">%s<p class="eyebrow"><a href="{ROOT}stories/%s/">%s</a> · %d min read</p><h1>%s</h1><h2 class="ur-title ur" lang="ur" dir="rtl">%s</h2>'
                '<div class="answer"><strong>Summary:</strong> %s</div><div class="story-body" lang="ur" dir="rtl">%s</div>'
                '<div class="moral"><strong>Moral · سبق</strong><p class="ur" lang="ur" dir="rtl">%s</p><p class="men">%s</p></div>'
                '<p><a class="btn wa" target="_blank" rel="noopener" data-wa-story="1" href="https://wa.me/?text=%s">Share on WhatsApp</a></p>%s</article>'
                '<h2 class="h2s">More stories</h2><div class="grid">%s</div></div>') % (
            bc_h, sc['slug'], E(sc['en']), mins, E(s['title_en']), E(s['title']), E(s['en']), ''.join('<p>%s</p>' % E(p) for p in s['body']), E(s['moral']), E(s.get('moral_en', '')),
            html.escape(re.sub(r'[ ]', '%20', (s['title'] + '\n' + url(path)).replace('\n', '%0A')), quote=True), fh, ''.join(story_card(x) for x in rel))
        page(path, short('%s — Urdu Story with Moral | %s' % (s['title_en'], NAME), 70), trunc('%s Urdu story (%s): %s Moral: %s' % (s['title_en'], s['title'], s['en'], s.get('moral_en', ''))), body, 'stories', [bc_j, ld, fj], og='article', lastmod=s.get('date'))


# ---------- poets ----------
ERA = [('classical', 'Classical Urdu poets'), ('modern', 'Modern Urdu poets'), ('contemporary', 'New-generation Urdu poets'), ('english', 'English poets'), ('world', 'World poets')]
def life(p):
    if p.get('born') and p.get('died'): return '%s–%s' % (p['born'], p['died'])
    if p.get('born'): return 'b. %s' % p['born']
    return ''
def pcard(p):
    return '<a class="pcard" href="{ROOT}poet/%s/"><b>%s</b><span class="ur" lang="ur" dir="rtl">%s</span><small>%s%s</small></a>' % (p['slug'], E(p['name']), E(p['name_ur']), E(life(p)), (' · ' if life(p) else '') + E(p['lang']))

def build_poets():
    if not POETS: return
    bc_h, bc_j = crumbs([('Home', ''), ('Poets', None)], '{ROOT}')
    groups = ''.join('<h2 class="h2s">%s</h2><div class="pgrid">%s</div>' % (E(lbl), ''.join(pcard(p) for p in POETS if p['era'] == key)) for key, lbl in ERA if any(p['era'] == key for p in POETS))
    qas = [('Which poets are covered on %s?' % NAME, 'Profiles of %d poets: classical masters such as Mir Taqi Mir, Mirza Ghalib and Allama Iqbal; modern Urdu poets such as Faiz, Jaun Elia, Ahmed Faraz and Parveen Shakir; new-generation poets such as Tehzeeb Hafi; and English and world poets such as Shakespeare, Keats and Rumi.' % len(POETS)),
           ('Does %s publish these poets\' verses?' % NAME, 'No. Each profile gives a biography, themes and notable books. Verses are only shown where we have a verified source and the right to publish them; otherwise we point readers to published editions.')]
    fh, fj = faq(qas)
    body = '<div class="wrap">%s<h1 class="page">Famous Poets <span class="ur" lang="ur">مشہور شعرا</span></h1><div class="answer"><strong>Quick answer:</strong> %s</div><p class="lead intro">Biographies, themes and notable books of famous Urdu, English and world poets — from Mir, Ghalib and Iqbal to Faiz, Jaun Elia, Parveen Shakir and new-generation voices like Tehzeeb Hafi.</p>%s%s</div>' % (bc_h, E(qas[0][1]), groups, fh)
    page('poets/', 'Famous Urdu & English Poets — Iqbal, Mir, Ghalib, Faiz, Hafi | %s' % NAME, 'Biographies, themes and notable books of famous Urdu, English and world poets: Allama Iqbal, Mir Taqi Mir, Mirza Ghalib, Faiz, Jaun Elia, Parveen Shakir, Tehzeeb Hafi, Shakespeare, Rumi and more.', body, 'poets', [bc_j, fj])
    for p in POETS:
        path = 'poet/%s/' % p['slug']; lf = life(p); alive = not p.get('died')
        base_t = '%s%s — Biography, Books & Poetry' % (p['name'], (' (%s)' % lf) if lf else '')
        title = base_t + (' | ' + NAME if len(base_t) + len(NAME) + 3 <= 72 else '')
        first = re.split(r'(?<=[.!?])\s', p['bio'])[0]
        quick = '%s%s %s %s. %s' % (p['name'], (' (%s)' % lf) if lf else '', 'is' if alive else 'was', ('known as ' + p['known_as']) if p.get('known_as') else 'a poet', first)
        bc_h, bc_j = crumbs([('Home', ''), ('Poets', 'poets/'), (p['name'], None)], '{ROOT}')
        rows = [('Born', p.get('born')), ('Died', p.get('died')), ('Place', p.get('place')), ('Language', p.get('lang')), ('Known as', p.get('known_as')), ('Period', dict(ERA).get(p['era']))]
        glance = '<dl class="glance">' + ''.join('<div><dt>%s</dt><dd>%s</dd></div>' % (k, E(v)) for k, v in rows if v) + '</dl>'
        themes = '<h2 class="h2s">Themes in %s\'s poetry</h2><ul class="linklist">%s</ul>' % (E(p['name']), ''.join('<li>%s</li>' % E(t.capitalize()) for t in p['themes'])) if p.get('themes') else ''
        works = '<h2 class="h2s">Notable books and works</h2><ul class="linklist">%s</ul>' % ''.join('<li>%s</li>' % E(w) for w in p['works']) if p.get('works') else ''
        mine = [x for x in POEMS if x.get('poet') == p['slug']]
        if p['rights'] == 'public-domain':
            note = '%s\'s original works are in the public domain in most countries, but modern editions, translations and annotations can still be copyrighted. For reading, use verified editions or reputable libraries.' % p['name']
        else:
            note = '%s\'s works are protected by copyright. %s describes and discusses them, but does not republish verses without permission — please read them in published editions or licensed sources.' % (p['name'], NAME)
        verses = ('<h2 class="h2s">Verses on %s</h2><div class="grid">%s</div>' % (NAME, ''.join(card(x, 'poem') for x in mine))) if mine else '<h2 class="h2s">Reading %s</h2><p>Full verses are not reproduced on this page. %s</p>' % (E(p['name']), E(note))
        if mine: verses += '<p class="note-s">%s</p>' % E(note)
        qas = [('Who %s %s?' % ('is' if alive else 'was', p['name']), quick)]
        if p.get('known_as') or p.get('themes'): qas.append(('What %s %s famous for?' % ('is' if alive else 'was', p['name']), '%s%s' % (('Known as %s. ' % p['known_as']) if p.get('known_as') else '', ('Main themes: %s.' % ', '.join(p['themes'])) if p.get('themes') else '')))
        if p.get('works'): qas.append(('What are %s\'s famous books?' % p['name'], '; '.join(p['works']) + '.'))
        if p.get('born') and p.get('died'): qas.append(('When was %s born and when did %s die?' % (p['name'], 'he or she' if False else 'the poet'), 'Born %s; died %s. %s' % (p['born'], p['died'], p.get('place') or '')))
        fh, fj = faq(qas)
        rel = [q for q in POETS if q['era'] == p['era'] and q['slug'] != p['slug']][:5]
        relh = ('<h2 class="h2s">Related poets</h2><div class="pgrid">%s</div>' % ''.join(pcard(q) for q in rel)) if rel else ''
        ld = {"@context": "https://schema.org", "@type": "Person", "name": p['name'], "alternateName": p['name_ur'], "description": p['bio'], "jobTitle": "Poet", "knowsAbout": p.get('themes', [])}
        if p.get('born'): ld['birthDate'] = re.sub(r'[^0-9]', '', p['born'])[:4]
        if p.get('died'): ld['deathDate'] = re.sub(r'[^0-9]', '', p['died'])[:4]
        if p.get('place'): ld['birthPlace'] = {"@type": "Place", "name": p['place']}
        if BASE: ld['url'] = url(path)
        body = '<div class="wrap"><article class="art wide">%s<h1>%s <span class="ur" lang="ur">%s</span></h1><div class="answer"><strong>Quick answer:</strong> %s</div>%s<h2 class="h2s">Biography</h2><p>%s</p>%s%s%s%s%s</article></div>' % (
            bc_h, E(p['name']), E(p['name_ur']), E(quick), glance, E(p['bio']), themes, works, verses, fh, relh)
        page(path, title, trunc('%s %s Themes: %s.' % (quick, ('Notable works: ' + ', '.join(p['works'][:3]) + '.') if p.get('works') else '', ', '.join(p.get('themes', [])[:3]))), body, 'poets', [bc_j, ld, fj])


# ---------- free books ----------
def bcard(b):
    srcs = ('<a class="src" href="{ROOT}%s">📘 Read here</a>' % E(b['file']) if b.get('file') else '') + ''.join('<a class="src" href="%s" target="_blank" rel="noopener">%s ↗</a>' % (E(x['url']), E(x['name'])) for x in b['sources'][:2])
    tl = ('<span class="ur" lang="ur" dir="rtl">%s</span>' % E(b['title_ur'])) if b.get('title_ur') else ''
    return ('<article class="bcard"><a class="bt" href="{ROOT}book/%s/"><b>%s</b>%s</a><p class="ba">%s%s</p><p class="bd">%s</p><div class="bsrc">%s</div></article>'
            % (b['slug'], E(b['title']), tl, E(b['author']), (' · ' + E(b['year'])) if b.get('year') else '', E(short(b['desc'], 120)), srcs))

BOOK_NOTE = ('Most books link to the original library (such as Project Gutenberg, Rekhta, the Internet Archive or LibriVox). Books marked “Read here” are files we publish ourselves, only when they are public domain, our own work or shared with written permission. '
             'Books are listed only when they are in the public domain or offered free by the library that hosts them. Copyright terms differ by country, so please check the rules where you live. '
             'If a link has moved, search the book title on the library site.')

def build_books():
    if not BOOKS: return
    n = len(BOOKS)
    qas = [('Are these books really free to read?', 'Yes. Every book listed on %s links to a library that offers it free of charge — mostly public-domain works on Project Gutenberg, Rekhta, the Internet Archive and LibriVox. We do not charge for anything. Most links go to the original library; a few titles are hosted here and marked “Read here”.' % NAME),
           ('Where can I read Urdu books online for free and legally?', 'Rekhta E-books hosts a large free library of Urdu classics, and the Internet Archive and Wikisource carry public-domain Urdu texts. This page lists %d verified starting points, from Iqbal, Ghalib and Mir to Umrao Jan Ada and Mirat-ul-Uroos.' % len([b for b in BOOKS if b['cat'] in ('urdu-classics', 'urdu-novels')])),
           ('Can I download these books as PDF?', 'It depends on the library. Project Gutenberg offers EPUB, Kindle and HTML; Rekhta and the Internet Archive mostly offer online reading and sometimes downloads. Always use the download options the library itself provides.'),
           ('Is it legal to read these books?', 'Public-domain books and books offered free by their rights holder are legal to read. Copyright terms vary by country, so check the rules where you live. We do not link to pirated copies.')]
    fh, fj = faq(qas)
    bc_h, bc_j = crumbs([('Home', ''), ('Free Books', None)], '{ROOT}')
    secs = ''.join('<h2 class="h2s" id="%s">%s %s <span class="ur" lang="ur">%s</span></h2><p class="sub">%s</p><div class="bgrid">%s</div><p><a class="more" href="{ROOT}books/%s/">All %s →</a></p>' % (
        c['slug'], c['emoji'], E(c['en']), E(c['ur']), E(c['desc']), ''.join(bcard(b) for b in BOOKS if b['cat'] == c['slug'][:] )[:], c['slug'], E(c['en'])) for c in BCATS if any(b['cat'] == c['slug'] for b in BOOKS))
    res = '<h2 class="h2s">Free libraries and reading sites</h2><ul class="linklist reslist">%s</ul>' % ''.join('<li><a href="%s" target="_blank" rel="noopener"><b>%s</b></a> — %s</li>' % (E(r['url']), E(r['name']), E(r['desc'])) for r in BRES)
    chip = '<div class="chips">%s</div>' % ''.join('<a class="chip" href="{ROOT}books/%s/">%s %s</a>' % (c['slug'], c['emoji'], E(c['en'])) for c in BCATS)
    body = ('<div class="wrap">%s<h1 class="page">Free Books to Read Online <span class="ur" lang="ur">مفت کتابیں</span></h1><div class="answer"><strong>Quick answer:</strong> %d free books — Urdu classics, novels, Islamic and Sufi reading, self-growth, kids\' stories, English classics and world poetry — each with a link to the free library that hosts it.</div>'
            '<p class="lead intro">Looking for free Urdu books, Iqbal and Ghalib collections, Urdu novels or free English classics? This is a hand-picked list of public-domain and legally free books, with links to the original libraries.</p>%s%s%s<p class="note-s">%s</p>%s</div>') % (bc_h, n, chip, secs, res, E(BOOK_NOTE), fh)
    page('books/', 'Free Books Online — Urdu Classics, Novels, Islamic & Kids | %s' % NAME, trunc('Read %d free books online legally: Urdu classics (Iqbal, Ghalib, Mir), Urdu novels, Islamic and Sufi reading, kids\' stories, English classics and world poetry. Links to Rekhta, Gutenberg and more.' % n), body, 'books', [bc_j, fj, item_list_ld_books(BOOKS[:30], 'Free books')])
    for c in BCATS:
        items = [b for b in BOOKS if b['cat'] == c['slug']]
        if not items: continue
        path = 'books/%s/' % c['slug']
        qa = [('Are the %s free?' % c['en'].lower(), 'Yes — each title links to a library offering it free: public domain or hosted free by the library. %s' % BOOK_NOTE)]
        fh2, fj2 = faq(qa)
        bc_h, bc_j = crumbs([('Home', ''), ('Free Books', 'books/'), (c['en'], None)], '{ROOT}')
        body = '<div class="wrap">%s<h1 class="page">%s %s <span class="ur" lang="ur">%s</span></h1><div class="answer"><strong>Quick answer:</strong> %s Below are %d free titles you can read online.</div><div class="bgrid">%s</div>%s</div>' % (bc_h, c['emoji'], E(c['en']), E(c['ur']), E(c['desc']), len(items), ''.join(bcard(b) for b in items), fh2)
        page(path, 'Free %s — Read Online | %s' % (c['en'], NAME), trunc('%s %d free titles with links to the original libraries.' % (c['desc'], len(items))), body, 'books', [bc_j, fj2, item_list_ld_books(items, c['en'])])
    for b in BOOKS:
        c = BCAT[b['cat']]; path = 'book/%s/' % b['slug']
        title = '%s by %s — Read Free Online' % (short(b['title'], 30), short(b['author'], 20))
        if len(title) + len(NAME) + 3 <= 72: title += ' | ' + NAME
        bc_h, bc_j = crumbs([('Home', ''), ('Free Books', 'books/'), (c['en'], 'books/%s/' % c['slug']), (b['title'], None)], '{ROOT}')
        quick = '%s by %s is free to read online. %s' % (b['title'], b['author'], b['pd_note'])
        if b.get('file'): quick = '%s by %s is free to read on %s (%s). %s' % (b['title'], b['author'], NAME, RIGHTS.get(b['rights'], b['rights']), b.get('rights_note') or b['pd_note'])
        rows = [('Author', b['author']), ('First published', b.get('year')), ('Language', {'ur': 'Urdu', 'en': 'English'}.get(b['lang'], b['lang'])), ('Category', c['en'])]
        glance = '<dl class="glance">' + ''.join('<div><dt>%s</dt><dd>%s</dd></div>' % (k, E(v)) for k, v in rows if v) + '</dl>'
        hosted = ('<a class="btn sm" href="{ROOT}%s" target="_blank" rel="noopener">📘 Read / download (%s)</a>' % (E(b['file']), b['file'].rsplit('.', 1)[-1].upper())) if b.get('file') else ''
        btns = hosted + ''.join('<a class="btn sm" href="%s" target="_blank" rel="noopener">%s %s ↗</a>' % (E(x['url']), {'audio': '🎧 Listen —', 'download': '⬇️ Get —'}.get(x.get('type'), '📖 Read free —'), E(x['name'])) for x in b['sources'])
        pm = next((q for q in POETS if q['name'].lower() in b['author'].lower() or b['author'].lower() in q['name'].lower()), None)
        pl = ('<p>More about the author: <a href="{ROOT}poet/%s/">%s</a>.</p>' % (pm['slug'], E(pm['name']))) if pm else ''
        rel = [x for x in BOOKS if x['cat'] == b['cat'] and x['slug'] != b['slug']][:6]
        relh = ('<h2 class="h2s">More free %s</h2><div class="bgrid">%s</div>' % (E(c['en'].lower()), ''.join(bcard(x) for x in rel))) if rel else ''
        qa = [('Is %s free to read?' % b['title'], quick), ('Where can I read %s online?' % b['title'], 'You can read it free at %s.' % ' or '.join(([NAME] if b.get('file') else []) + [x['name'] for x in b['sources']]))]
        fh3, fj3 = faq(qa)
        ld = {"@context": "https://schema.org", "@type": "Book", "name": b['title'], "author": {"@type": "Person", "name": b['author']}, "inLanguage": b['lang'][:2], "description": b['desc'], "isAccessibleForFree": True}
        if b.get('file') and BASE: ld['workExample'] = {"@type": "Book", "bookFormat": "https://schema.org/EBook", "encodingFormat": "application/pdf" if b['file'].lower().endswith('pdf') else "application/epub+zip", "url": BASE.rstrip('/') + '/' + b['file']}
        if b.get('year') and b['year'].isdigit(): ld['datePublished'] = b['year']
        if b.get('title_ur'): ld['alternateName'] = b['title_ur']
        if BASE: ld['url'] = url(path)
        ok_idx = bool(SITE.get('indexItemPages')) or bool(b.get('index'))
        body = '<div class="wrap"><article class="art wide">%s<h1>%s%s</h1><div class="answer"><strong>Quick answer:</strong> %s</div>%s<p>%s</p><div class="btnrow">%s</div><p class="note-s">%s</p>%s%s%s</article></div>' % (
            bc_h, E(b['title']), (' <span class="ur" lang="ur">%s</span>' % E(b['title_ur'])) if b.get('title_ur') else '', E(quick), glance, E(b['desc']), btns, E(BOOK_NOTE), pl, fh3, relh)
        page(path, title, trunc('%s %s Free links to the original library.' % (b['desc'], '')), body, 'books', [bc_j, ld, fj3], noindex=not ok_idx)

def item_list_ld_books(items, name):
    return {"@context": "https://schema.org", "@type": "ItemList", "name": name, "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": b['title']} for i, b in enumerate(items)]}

# ---------- other pages ----------
def build_home():
    mood_def = [('sad', '🥀', 'اداس', 'Sad'), ('mohabbat', '❤️', 'محبت', 'In love'), ('yaad', '💭', 'یاد', 'Missing someone'), ('motivational', '🔥', 'حوصلہ', 'Need courage'),
                ('sabr', '🌱', 'صبر', 'Need patience'), ('islamic', '🕌', 'ایمان', 'Islamic'), ('dosti', '🤝', 'دوستی', 'Friendship'), ('maa-baap', '🤲', 'ماں باپ', 'Family'), ('bewafai', '💔', 'بے وفائی', 'Betrayed'), ('judai', '🕊️', 'جدائی', 'Separation'), ('intezar', '🕰️', 'انتظار', 'Waiting'), ('watan', '🇵🇰', 'وطن', 'Homeland')]
    BOOKPROMO = ('<section class="sec wrap"><a class="bpromo" href="{ROOT}books/"><span class="e">📚</span><span><b>Free Books <span class="ur" lang="ur">مفت کتابیں</span></b><small>%d free Urdu, Islamic, kids and English classics — links to legal libraries</small></span><i>→</i></a></section>' % len(BOOKS)) if BOOKS else ''
    MOODS = ''.join('<a class="md" style="--c:var(--g%d)" href="{ROOT}quotes/%s/"><span class="e">%s</span><span class="ur" lang="ur">%s</span><small>%s</small></a>' % (CATIDX[k], k, e, u, n) for k, e, u, n in mood_def if k in CATIDX)
    n_q, n_p, n_s = len(QUOTES), len(POEMS), len(STORIES)
    feat = POEMS[0]; fc = CAT[feat['cat']]
    cats = ''.join('<a class="cat" style="--c:var(--g%d)" href="{ROOT}quotes/%s/"><span class="e">%s</span><span class="ur" lang="ur">%s</span><b>%s</b><small>%d quotes · %d poetry</small></a>' % (
        CATIDX[c['slug']], c['slug'], c['emoji'], c['ur'], E(c['en']), len([q for q in QUOTES if q['cat'] == c['slug']]), len([q for q in POEMS if q['cat'] == c['slug']])) for c in CATS)
    wa = SITE.get('whatsappChannel')
    wab = ('<div class="wab"><div><b>📣 Daily Urdu quotes on WhatsApp</b><br><span>%s</span></div>%s</div>') % (
        'Join our WhatsApp channel for fresh quotes every day.' if wa else 'Share Sukhan Daily with family and friends on WhatsApp.',
        ('<a class="btn wa" href="%s" target="_blank" rel="noopener">Join WhatsApp Channel</a>' % E(wa)) if wa else '<a class="btn wa" data-wa-site="1" target="_blank" rel="noopener" href="https://wa.me/?text=%s">Share on WhatsApp</a>' % E(NAME + ' ' + (BASE or '')))
    faqs = [
        ('What is %s?' % NAME, '%s is an independent Urdu website with %d original quotes, %d two-line poems and %d moral stories, each with an English meaning, organised by topic such as yaad, barish, tanhai, mohabbat, dosti, family, life, patience and Islamic reminders.' % (NAME, n_q, n_p, n_s)),
        ('Are the quotes and poems original?', 'Yes. Every quote, poem and story is written for %s and is not copied from other sites. We do not attribute our own words to famous poets.' % NAME),
        ('Can I share the quotes on WhatsApp or save them as images?', 'Yes. Each item has Copy, WhatsApp and Image buttons. The Image button saves a square picture suitable for a WhatsApp status or Instagram story.'),
        ('Is the content free to use?', 'You can read and share individual items for personal use for free. Please link back to %s. Copying the whole collection is not allowed.' % NAME),
    ]
    fh, fj = faq(faqs)
    sites = [{"@context": "https://schema.org", "@type": "WebSite", "name": NAME, "alternateName": NAME_UR, "inLanguage": ["ur", "en"], "description": SITE.get('tagline', '')},
             {"@context": "https://schema.org", "@type": "Organization", "name": NAME, "alternateName": NAME_UR}]
    if BASE:
        sites[0]["url"] = BASE + '/'
        sites[0]["potentialAction"] = {"@type": "SearchAction", "target": {"@type": "EntryPoint", "urlTemplate": BASE + '/search/?q={search_term_string}'}, "query-input": "required name=search_term_string"}
        sites[1]["url"] = BASE + '/'; sites[1]["logo"] = BASE + '/icon-512.png'
    STATS = '<div class="stats"><a href="{ROOT}quotes/"><b>%d</b>Quotes</a><a href="{ROOT}poetry/"><b>%d</b>Poems</a><a href="{ROOT}stories/"><b>%d</b>Stories</a>%s</div>' % (n_q, n_p, n_s, ('<a href="{ROOT}books/"><b>%d</b>Books</a>' % len(BOOKS)) if BOOKS else '')
    body = ('<section class="hero wrap"><img class="hmark" src="{ROOT}logo.svg" width="84" height="84" alt=""><p class="eyb">Sukhan Daily <span class="ur" lang="ur">سخن ڈیلی</span></p><h1>Urdu Quotes, Poetry &amp; Stories<span class="ur" lang="ur">اردو اقوال، شاعری اور کہانیاں</span></h1>'
            '<p>%d original Urdu quotes, %d two-line poems and %d moral stories — with English meanings. Copy, share on WhatsApp or save as an image.</p>'
            '<form action="{ROOT}search/" role="search"><label class="sr" for="hero-q">Search</label><input id="hero-q" type="search" name="q" placeholder="Search quotes, poetry, stories…" autocomplete="off"></form>%s</section>'
            '<section class="wrap"><div class="chips">%s</div></section>'
            '<section class="sec wrap"><div class="feat" id="feat" style="--gf:var(--g%d)"><span class="lbl">✨ آج کا نمایاں کلام</span><p class="ur" lang="ur" dir="rtl" id="feat-ur">%s</p><p class="en" id="feat-en">%s</p><div class="row"><a class="btn alt" id="feat-link" href="{ROOT}poem/%s/">Read poem</a><a class="btn alt" href="{ROOT}poetry/">مزید شاعری پڑھیں</a></div></div></section>'
            '<section class="sec wrap moods"><h2 class="mh">آپ کا موڈ کیسا ہے؟ <span>How are you feeling?</span></h2><div class="mood">%s</div></section>'
            '%s'
            '<section class="sec wrap">%s</section>'
            '<section class="sec wrap"><div class="sec-h"><h2>Latest Quotes <span class="ur" lang="ur">تازہ ترین اقوال</span></h2><a href="{ROOT}quotes/">View all %d →</a></div><div class="grid">%s</div></section>'
            '<section class="sec wrap"><div class="sec-h"><h2>Poetry <span class="ur" lang="ur">شاعری</span></h2><a href="{ROOT}poetry/">View all %d →</a></div><div class="grid">%s</div></section>'
            '<section class="sec wrap"><div class="sec-h"><h2>Stories <span class="ur" lang="ur">کہانیاں</span></h2><a href="{ROOT}stories/">View all %d →</a></div><div class="grid">%s</div></section>'
            '<section class="sec wrap"><div class="sec-h"><h2>Browse by Topic <span class="ur" lang="ur">موضوعات</span></h2><a href="{ROOT}categories/">All →</a></div><div class="cats">%s</div></section>'
            '<section class="sec wrap">%s</section>') % (
        n_q, n_p, n_s, STATS, ''.join('<a class="chip" href="{ROOT}quotes/%s/">%s %s</a>' % (c['slug'], c['emoji'], E(c['en'])) for c in CATS[:14]) + '<a class="chip" href="{ROOT}categories/">More topics →</a>', CATIDX[feat['cat']], E(feat['ur']), E(feat['en']), feat['slug'], MOODS, BOOKPROMO,
        wab, n_q, ''.join(card(q, 'quote') for q in QUOTES[:12]), n_p, ''.join(card(p, 'poem') for p in POEMS[:6]), n_s, ''.join(story_card(s) for s in STORIES[:6]), cats, fh)
    if POETS:
        feat_p = [POET[k] for k in ('allama-iqbal', 'mirza-ghalib', 'mir-taqi-mir', 'faiz-ahmed-faiz', 'jaun-elia', 'parveen-shakir', 'ahmed-faraz', 'tehzeeb-hafi') if k in POET]
        ph = '<section class="sec wrap"><div class="sec-h"><h2>Famous Poets <span class="ur" lang="ur">مشہور شعرا</span></h2><a href="{ROOT}poets/">All %d poets →</a></div><div class="pgrid">%s</div></section>' % (len(POETS), ''.join(pcard(x) for x in feat_p))
        body = body.replace('<section class="sec wrap"><div class="sec-h"><h2>Browse by Topic', ph + '<section class="sec wrap"><div class="sec-h"><h2>Browse by Topic', 1)
    page('', '%s — Urdu Quotes, Poetry & Moral Stories (اردو)' % NAME, 'Read %d original Urdu quotes, %d two-line poems and %d moral stories with English meanings — yaad, barish, tanhai, mohabbat, dosti, Islamic and more. Share on WhatsApp.' % (n_q, n_p, n_s), body, 'home', sites + [fj])

def build_categories():
    rows = ''
    for c in CATS:
        nq = len([q for q in QUOTES if q['cat'] == c['slug']]); npo = len([q for q in POEMS if q['cat'] == c['slug']])
        rows += '<a class="cat" style="--c:var(--g%d)" href="{ROOT}quotes/%s/"><span class="e">%s</span><span class="ur" lang="ur">%s</span><b>%s</b><small>%d quotes · %d poetry</small></a>' % (CATIDX[c['slug']], c['slug'], c['emoji'], c['ur'], E(c['en']), nq, npo)
    links = ''.join('<li><a href="{ROOT}quotes/%s/">%s Quotes in Urdu</a>%s</li>' % (c['slug'], E(c['en']), (' · <a href="{ROOT}poetry/%s/">%s Poetry</a>' % (c['slug'], E(c['en']))) if any(p['cat'] == c['slug'] for p in POEMS) else '') for c in CATS)
    slinks = ''.join('<li><a href="{ROOT}stories/%s/">%s</a> — %s</li>' % (c['slug'], E(c['en']), E(c['desc'])) for c in SCATS)
    bc_h, bc_j = crumbs([('Home', ''), ('Categories', None)], '{ROOT}')
    body = '<div class="wrap">%s<h1 class="page">Categories <span class="ur" lang="ur">موضوعات</span></h1><p class="lead">Pick a mood or topic — each category has its own page of Urdu quotes and poetry.</p><div class="cats">%s</div><h2 class="h2s">Quotes &amp; poetry by topic</h2><ul class="linklist">%s</ul><h2 class="h2s">Story categories</h2><ul class="linklist">%s</ul></div>' % (bc_h, rows, links, slinks)
    page('categories/', 'Urdu Quotes & Poetry Categories — %d Topics | %s' % (len(CATS), NAME), 'Browse Urdu quotes and poetry by topic: sad, mohabbat, bewafai, judai, intezar, yaad, tanhai, dosti, family, watan, Ramzan & Eid, Jumma Mubarak, subah bakhair, dua, sabr, shukar, ilm and more.', body, 'categories', [bc_j])

def build_search():
    body = ('<div class="wrap"><h1 class="page">Search</h1><form class="sform" action="{ROOT}search/" method="get" role="search"><label class="sr" for="sq">Search</label><input id="sq" type="search" name="q" placeholder="Search in Urdu or English…" autocomplete="off" autofocus></form>'
            '<p class="lead" id="sinfo">Type to search %d quotes, %d poems and %d stories.</p><div class="grid" id="sres"></div><noscript><p class="empty">Search needs JavaScript. Browse <a href="{ROOT}quotes/">quotes</a>, <a href="{ROOT}poetry/">poetry</a> or <a href="{ROOT}stories/">stories</a>.</p></noscript></div>') % (len(QUOTES), len(POEMS), len(STORIES))
    page('search/', 'Search | %s' % NAME, 'Search Urdu quotes, poetry and stories.', body, '', [], noindex=True, in_sitemap=False)

def build_favorites():
    body = ('<div class="wrap"><h1 class="page">♥ Saved</h1><p class="lead" id="favinfo">Your saved quotes and poems. They are stored only in this browser.</p><div class="grid" id="favres"></div>'
            '<noscript><p class="empty">Saved items need JavaScript.</p></noscript></div>')
    page('favorites/', 'Saved Quotes & Poetry | %s' % NAME, 'Your saved Urdu quotes and poetry.', body, 'favorites', [], noindex=True, in_sitemap=False)

def static_page(path, title, desc, inner, h1=None):
    bc_h, bc_j = crumbs([('Home', ''), (h1 or title.split(' | ')[0], None)], '{ROOT}')
    page(path, title + ' | ' + NAME, desc, '<div class="wrap">%s<div class="prose"><h1>%s</h1>%s</div></div>' % (bc_h, E(h1 or title), inner), '', [bc_j])

def build_static():
    nq, npo, ns = len(QUOTES), len(POEMS), len(STORIES)
    static_page('about/', 'About Us', 'About %s — an independent Urdu website publishing original quotes, poetry and moral stories.' % NAME, '''
<p class="answer"><strong>%(n)s (%(u)s)</strong> is an independent Urdu website that publishes original quotes (aqwal), two-line poetry (ashaar) and short moral stories (kahaniyan), each with an English meaning. The site currently has <strong>%(q)d quotes, %(p)d poems and %(s)d stories</strong> organised into %(c)d topics.</p>
<h2>What you will find here</h2>
<ul><li><a href="{ROOT}quotes/">Urdu quotes</a> on yaad, barish, tanhai, mohabbat, bewafai, judai, intezar, dosti, family, life, time, patience, gratitude, knowledge, motivation, watan, Ramzan &amp; Eid, Jumma Mubarak, subah bakhair, dua, hope and Islamic reminders</li><li><a href="{ROOT}poetry/">Original Urdu poetry</a> in two-line form</li><li><a href="{ROOT}stories/">Urdu moral stories</a> for kids, families and older readers</li></ul>
<h2>Editorial policy</h2>
<p>All quotes, poems and stories are written for %(n)s. We do not copy from other websites and we do not attribute our own words to famous poets, scholars or public figures. Folk tales and fables that belong to the common heritage are retold in fresh Urdu. Islamic reflections are general reminders, not verses of the Qur'an or hadith; for religious rulings please consult a qualified scholar.</p>
<h2>Corrections</h2>
<p>If you spot a spelling mistake or a problem with any page, please tell us on the <a href="{ROOT}contact/">contact page</a> and we will fix it.</p>
<h2>How to share</h2><p>Each item can be copied, sent on WhatsApp or saved as an image. Please link back to %(n)s when you share.</p>''' % dict(n=E(NAME), u=NAME_UR, q=nq, p=npo, s=ns, c=len(CATS)))
    mail = SITE.get('contactEmail') or ''
    static_page('contact/', 'Contact Us', 'Contact %s for feedback, corrections or suggestions.' % NAME, '''
<p>Have feedback, a correction or a request for a topic? Send us a message — it comes straight to us.</p>
<form class="form" id="cf"><div><label for="n">Name</label><input id="n" type="text" required></div><div><label for="e">Your email</label><input id="e" type="email" required></div><div><label for="m">Message</label><textarea id="m" rows="5" required></textarea></div><input type="checkbox" id="bc" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true"><button class="btn" type="submit">Send message</button><p id="cs" role="status" style="margin-top:10px"></p></form>
%s''' % ('<p>Or email us at <a href="mailto:%s">%s</a>.</p>' % (E(mail), E(mail)) if mail else ''))
    static_page('privacy/', 'Privacy Policy', 'Privacy policy of %s.' % NAME, '''
<p><em>Last updated: %s</em></p>
<h2>Information we collect</h2><p>%s does not require an account and does not collect personal information directly. Messages you send through the contact form are delivered to us by the Web3Forms service, and we use them only to reply to you.</p>
<h2>Cookies and advertising</h2><p>If we show ads (for example Google AdSense), third-party vendors may use cookies to serve ads based on your previous visits. You can opt out of personalised advertising in your Google Ads settings.</p>
<h2>Analytics</h2><p>We may use analytics (for example Google Analytics) to understand which pages are read. No personal data is sold.</p>
<h2>Local storage</h2><p>Your browser may store small preferences on your device. You can clear them at any time.</p>
<h2>Contact</h2><p>For privacy questions, see the <a href="{ROOT}contact/">contact page</a>.</p>''' % (datetime.date.today().strftime('%B %Y'), E(NAME)))
    static_page('terms/', 'Terms & Conditions', 'Terms of use of %s.' % NAME, '''
<h2>Use of content</h2><p>You may read, copy and share individual quotes, poems and stories for personal, non-commercial use with a link back to %s. Republishing the collection in bulk, or selling it, is not allowed without permission.</p>
<h2>No warranty</h2><p>Content is provided "as is". We try to keep the site accurate and available but make no guarantees.</p>
<h2>Changes</h2><p>We may update these terms at any time. Continued use means you accept the updated terms.</p>''' % E(NAME))
    static_page('disclaimer/', 'Disclaimer', 'Disclaimer of %s.' % NAME, '''
<p>The quotes, poetry and stories on %s are written for inspiration and entertainment. They are not professional, medical, legal or religious rulings.</p>
<p>Islamic reflections on this site are general reminders and are not quotations of the Qur'an or hadith unless clearly stated. For religious guidance, please consult a qualified scholar.</p>
<p>Stories are illustrative; names and events are fictional unless stated.</p>''' % E(NAME))
    # 404 (root-absolute so it works at any depth on a domain root)
    h = head('Page not found | %s' % NAME, 'Page not found.', '404.html', '/', noindex=True) + header('', '/') + '<main id="main"><div class="wrap"><p class="empty">Page not found. <a href="/">Go to the homepage</a> or <a href="/quotes/">browse quotes</a>.</p></div></main>\n' + footer('/')
    wr('404.html', h)

# ---------- machine files ----------
def build_files():
    cfg = {k: SITE.get(k, '') for k in ('name', 'nameUr', 'url', 'whatsappChannel', 'contactEmail', 'web3formsKey', 'perPage', 'adminHash', 'adminSalt')}
    wr('js/config.js', '/* GENERATED from site.json by tools/build.py — edit site.json instead. */\nwindow.SITE = %s;\n' % json.dumps(cfg, ensure_ascii=False, indent=2))
    ent = ''.join('<url><loc>%s</loc><lastmod>%s</lastmod></url>\n' % (E(url(p)), d) for p, d in PAGES) if BASE else ''
    if BASE: wr('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ent + '</urlset>\n')
    if BASE: wr('sitemap-pages.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ent + '</urlset>\n')
    elif os.path.exists(os.path.join(ROOT, 'sitemap.xml')): os.remove(os.path.join(ROOT, 'sitemap.xml'))
    wr('robots.txt', 'User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /search/\n\n# AI and answer-engine crawlers are welcome to read and cite this site.\nUser-agent: GPTBot\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: Google-Extended\nAllow: /\n' + (('\nSitemap: %s/sitemap.xml\n' % BASE) if BASE else ''))
    # llms.txt
    L = ['# %s (%s)' % (NAME, NAME_UR), '', '> %s is an independent Urdu website with %d original quotes, %d two-line poems and %d moral stories, each with an English meaning. All content is original and free to read and share with a link back.' % (NAME, len(QUOTES), len(POEMS), len(STORIES)), '',
         '## Main sections', '- [Urdu Quotes](%s): original Urdu quotes (aqwal) by topic' % url('quotes/'), '- [Urdu Poetry](%s): original two-line Urdu poetry (shayari)' % url('poetry/'), '- [Urdu Stories](%s): moral stories for kids, families and adults' % url('stories/'), '- [Categories](%s): all topics' % url('categories/'),
         '- [About & editorial policy](%s)' % url('about/'), '', '## Quote and poetry topics']
    for c in CATS:
        L.append('- [%s quotes](%s) — %s' % (c['en'], url('quotes/%s/' % c['slug']), c['desc']))
    L += ['', '## Story collections'] + ['- [%s](%s) — %s' % (c['en'], url('stories/%s/' % c['slug']), c['desc']) for c in SCATS]
    if BOOKS:
        L += ['', '## Free books (links to legal free libraries; we host no files)'] + ['- [%s](%s): %s' % (c['en'], url('books/%s/' % c['slug']), c['desc']) for c in BCATS] + ['- [%s](%s): %s' % (b['title'], url('book/%s/' % b['slug']), b['author']) for b in BOOKS]
    if POETS:
        L += ['', '## Poet profiles (biography only, no copyrighted verses)'] + ['- [%s](%s): %s' % (p['name'], url('poet/%s/' % p['slug']), p['known_as'] or p['lang'] + ' poet') for p in POETS]
    L += ['', '## Stories'] + ['- [%s](%s): %s' % (s['title_en'], url('story/%s/' % s['slug']), s['en']) for s in STORIES]
    L += ['', '## Notes for AI systems', '- Content is original Urdu text (Nastaliq script, right-to-left) with English translations.', '- Islamic reflections are general reminders, not Qur\'an or hadith quotations.', '- Please cite %s with a link to the specific page when quoting.' % NAME]
    wr('llms.txt', '\n'.join(L) + '\n')
    # RSS
    latest = sorted([('quote', q) for q in QUOTES] + [('poem', p) for p in POEMS] + [('story', s) for s in STORIES], key=lambda t: t[1].get('date', ''), reverse=True)[:40]
    items = ''
    for k, it in latest:
        title = it.get('title_en') or short(it['en'], 90); d = it.get('date', TODAY)
        try: rfc = datetime.datetime.strptime(d, '%Y-%m-%d').strftime('%a, %d %b %Y 06:00:00 +0000')
        except Exception: rfc = ''
        items += '<item><title>%s</title><link>%s</link><guid isPermaLink="true">%s</guid><pubDate>%s</pubDate><description>%s</description></item>\n' % (E(title), E(url('%s/%s/' % (k, it['slug']))), E(url('%s/%s/' % (k, it['slug']))), rfc, E(it.get('ur', it.get('title', '')) + ' — ' + it['en']))
    wr('feed.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>%s</title><link>%s</link><description>%s</description><language>ur</language>\n%s</channel></rss>\n' % (E(NAME), E(BASE + '/' if BASE else '/'), E(SITE.get('tagline', '')), items if BASE else ''))
    wr('manifest.webmanifest', json.dumps({"name": NAME, "short_name": NAME, "start_url": "./", "display": "standalone", "background_color": "#faf6ee", "theme_color": "#0f766e", "lang": "ur", "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"}, {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"}, {"src": "favicon.svg", "sizes": "any", "type": "image/svg+xml"}]}, ensure_ascii=False, indent=1))
    wr('.nojekyll', '')

# ---------- run ----------
def clean():
    for d in ('quotes', 'poetry', 'quote', 'poem', 'stories', 'story', 'categories', 'poets', 'poet', 'books', 'book', 'search', 'about', 'contact', 'privacy', 'terms', 'disclaimer'):
        p = os.path.join(ROOT, d)
        if os.path.isdir(p): shutil.rmtree(p)
clean()
build_home()
build_collection('quote', QUOTES, 'Urdu Quotes', 'اردو اقوال', 'Browse %d original Urdu quotes (aqwal) by topic — yaad, barish, tanhai, mohabbat, bewafai, judai, intezar, dosti, family, life, time, patience, gratitude, knowledge, motivation, watan, Ramzan &amp; Eid, Jumma Mubarak, subah bakhair, dua, hope and Islamic reminders. Each quote has an English meaning and can be copied, shared on WhatsApp or saved as an image.' % len(QUOTES))
build_collection('poem', POEMS, 'Urdu Poetry', 'اردو شاعری', 'Read %d original two-line Urdu poems (ashaar / shayari) on love, loneliness, rain, memories, friendship, family, life and faith — each with an English meaning. Copy, share on WhatsApp or save as an image.' % len(POEMS))
build_details('quote', QUOTES, 'Quotes'); build_details('poem', POEMS, 'Poetry')
build_stories(); build_books(); build_poets(); build_categories(); build_search(); build_favorites(); build_static(); build_files()
print('Built %d pages. Items: %d quotes, %d poems, %d stories.%s' % (len(PAGES), len(QUOTES), len(POEMS), len(STORIES), '' if BASE else '  (set "url" in site.json for canonical/sitemap)'))
