#!/usr/bin/env python3
"""Regenerate sitemap.xml + robots.txt.  Usage: python3 tools/make_sitemap.py https://your-domain.com"""
import json, sys, os, datetime
dom = (sys.argv[1] if len(sys.argv) > 1 else "https://YOUR-DOMAIN").rstrip("/")
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
ld = lambda n: json.load(open(os.path.join(root, "data", n + ".json"), encoding="utf-8"))
today = datetime.date.today().isoformat()
urls = [("", "1.0"), ("quotes.html", "0.9"), ("poetry.html", "0.9"), ("stories.html", "0.8"), ("categories.html", "0.7"),
        ("about.html", "0.3"), ("contact.html", "0.3"), ("privacy.html", "0.2"), ("terms.html", "0.2"), ("disclaimer.html", "0.2")]
for c in ld("categories"):
    urls += [(f"quotes.html?cat={c['slug']}", "0.7"), (f"poetry.html?cat={c['slug']}", "0.6")]
urls += [(f"quote.html?id={i['id']}", "0.5") for i in ld("quotes") + ld("poetry")]
urls += [(f"story.html?id={s['id']}", "0.6") for s in ld("stories")]
x = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
for u, p in urls:
    x.append(f"<url><loc>{dom}/{u}</loc><lastmod>{today}</lastmod><priority>{p}</priority></url>".replace("&", "&amp;"))
x.append("</urlset>")
open(os.path.join(root, "sitemap.xml"), "w", encoding="utf-8").write("\n".join(x) + "\n")
open(os.path.join(root, "robots.txt"), "w").write(f"User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: {dom}/sitemap.xml\n")
print(len(urls), "urls")
