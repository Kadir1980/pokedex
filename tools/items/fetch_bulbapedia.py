"""Fetches the Bulbapedia pages that say where each item and TM is found.

Saves the raw wikitext of each page's acquisition part to tools/items/raw/, one JSON file per
group (items, tms), so tools/items/build_acquisition.py can turn it into data/items-<game>.json
without asking the wiki again. Run in GitHub Actions ("Item locations" workflow): the wiki is
not reachable from everywhere.

  python3 tools/items/fetch_bulbapedia.py [--only items|tms]
"""
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tools', 'items', 'raw')
API = 'https://bulbapedia.bulbagarden.net/w/api.php'
UA = 'pokedex-pwa-item-locations/1.0 (+https://github.com/Kadir1980/pokedex)'
BATCH = 50


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def http_json(params):
    url = API + '?' + urllib.parse.urlencode(params)
    for attempt in range(4):  # the wiki sometimes turns automated requests away for a moment
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Encoding': 'identity'})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.loads(r.read().decode('utf-8'))
        except Exception as e:
            if attempt == 3:
                raise
            log(f'  retry after {e}')
            time.sleep(15 * (attempt + 1))


def pages(titles):
    """title asked for -> (page title, wikitext); follows redirects."""
    out = {}
    for i in range(0, len(titles), BATCH):
        chunk = titles[i:i + BATCH]
        d = http_json({'action': 'query', 'prop': 'revisions', 'rvprop': 'content', 'rvslots': 'main',
                       'format': 'json', 'formatversion': '2', 'redirects': '1', 'titles': '|'.join(chunk)})
        q = d.get('query', {})
        back = {}
        for n in q.get('normalized', []):
            back[n['to']] = n['from']
        for r in q.get('redirects', []):
            back[r['to']] = back.get(r['from'], r['from'])
        for p in q.get('pages', []):
            asked = back.get(p['title'], p['title'])
            if p.get('missing') or not p.get('revisions'):
                out[asked] = (p['title'], None)
                continue
            out[asked] = (p['title'], p['revisions'][0]['slots']['main']['content'])
        log(f'  {min(i + BATCH, len(titles))}/{len(titles)}')
        time.sleep(1.5)
    return out


def section(wt, names):
    """The text of the first == section == whose heading is one of names, with its subsections."""
    for m in re.finditer(r'^(=+)\s*([^=\n]+?)\s*\1\s*$', wt, re.M):
        if m.group(2).strip().lower() in names:
            level = len(m.group(1))
            rest = wt[m.end():]
            end = re.search(r'^={1,%d}[^=\n].*?=+\s*$' % level, rest, re.M)
            return rest[:end.start()] if end else rest
    return None


def item_titles():
    with open(os.path.join(ROOT, 'data', 'items.json'), encoding='utf-8') as f:
        return sorted({row[1] for row in json.load(f)['i']})


def tm_titles():
    return [f'TM{n:02d}' for n in range(0, 230)] + [f'HM{n:02d}' for n in range(1, 9)]


def save(name, data):
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, name + '.json'), 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=0, sort_keys=True)


def main():
    only = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None
    if only in (None, 'items'):
        log('items')
        got, out, missing = pages(item_titles()), {}, []
        for asked, (title, wt) in got.items():
            if wt is None:
                missing.append(asked)
                continue
            acq = section(wt, {'acquisition', 'obtaining', 'locations', 'location'})
            out[asked] = {'title': title, 'acq': acq}
        save('items', out)
        log(f'items: {len(out)} pages, {sum(1 for v in out.values() if v["acq"])} with an acquisition part,'
            f' missing: {missing}')
    if only in (None, 'tms'):
        log('tms')
        got = pages(tm_titles())
        out = {asked: {'title': title, 'text': wt} for asked, (title, wt) in got.items() if wt}
        save('tms', out)
        log(f'tms: {len(out)} pages')


if __name__ == '__main__':
    main()
