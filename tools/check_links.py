#!/usr/bin/env python3
"""Check every external book link in data/books.json.

Usage (Termux or any computer with internet):
    python3 tools/check_links.py            # just report
    python3 tools/check_links.py --hide     # also set "hidden": true on books whose links are ALL dead

A link counts as DEAD only for HTTP 404/410 or a DNS/connection failure.
403/429/5xx are reported as UNSURE (some libraries block scripts) and are never hidden.
Hosted books (with a "file") are checked for the file's existence instead.
"""
import json, os, sys, urllib.request, urllib.error, socket, concurrent.futures as cf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, 'data', 'books.json')
UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36'

def check(url):
    for method in ('HEAD', 'GET'):
        req = urllib.request.Request(url, method=method, headers={'User-Agent': UA, 'Accept': '*/*'})
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                return 'OK', r.status
        except urllib.error.HTTPError as e:
            if e.code in (404, 410): return 'DEAD', e.code
            if method == 'HEAD' and e.code in (403, 405, 400, 501): continue   # retry with GET
            return 'UNSURE', e.code
        except (urllib.error.URLError, socket.timeout, ConnectionError, OSError) as e:
            if method == 'HEAD': continue
            return 'DEAD', str(getattr(e, 'reason', e))[:60]
    return 'UNSURE', 0

def main():
    hide = '--hide' in sys.argv
    books = json.load(open(PATH, encoding='utf-8'))
    jobs = {}
    with cf.ThreadPoolExecutor(8) as ex:
        for b in books:
            for s in b.get('sources', []): jobs[(b['slug'], s['url'])] = ex.submit(check, s['url'])
        res = {k: f.result() for k, f in jobs.items()}
    changed = 0; dead_books = []
    for b in books:
        sts = [res[(b['slug'], s['url'])] for s in b.get('sources', [])]
        for s, (st, code) in zip(b.get('sources', []), sts):
            if st != 'OK': print('%-7s %-4s %-28s %s' % (st, code, b['slug'], s['url']))
        has_file = bool(b.get('file')) and os.path.exists(os.path.join(ROOT, b['file']))
        if b.get('file') and not has_file: print('MISSING FILE', b['slug'], b['file'])
        if sts and all(st == 'DEAD' for st, _ in sts) and not has_file:
            dead_books.append(b['slug'])
            if hide and not b.get('hidden'): b['hidden'] = True; changed += 1
    ok = sum(1 for v in res.values() if v[0] == 'OK')
    print('\nlinks: %d ok, %d dead, %d unsure' % (ok, sum(1 for v in res.values() if v[0] == 'DEAD'), sum(1 for v in res.values() if v[0] == 'UNSURE')))
    print('books with every link dead (%d): %s' % (len(dead_books), ', '.join(dead_books) or '-'))
    if hide and changed:
        json.dump(books, open(PATH, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); open(PATH, 'a').write('\n')
        print('Hidden %d books in data/books.json. Commit and push, the site rebuilds without them.' % changed)
    elif dead_books and not hide:
        print('Run again with --hide to hide them, or fix the links in the admin Books tab.')

if __name__ == '__main__':
    main()
