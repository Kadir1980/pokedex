"""Fetches Serebii's pages that say where each item and TM is found.

Per game the item list and the TM list (tools/items/raw/<game>-<page>.html), then each item's
own page in the Serebii itemdex (tools/items/raw/itemdex/<slug>.html, only its Locations part),
which lists every game and is more complete than the lists. tools/items/build_acquisition.py
turns them into data/items-<game>.json without asking the site again. Runs in GitHub Actions
("Item locations" workflow). One request every two seconds, with the app's own User-Agent.

  python3 tools/items/fetch_serebii.py
"""
import json
import os
import re
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'tools', 'items', 'raw')
UA = 'pokedex-pwa-item-locations/1.0 (+https://github.com/Kadir1980/pokedex)'

# our game id -> Serebii's folder (Red & Blue share Yellow's item locations closely, but not exactly)
GAMES = {
    'rb': ['rb', 'redblue', 'redbluegreen'], 'y': ['yellow'], 'gs': ['gs', 'goldsilver'], 'c': ['crystal'],
    'rs': ['rubysapphire'], 'e': ['emerald'], 'frlg': ['fireredleafgreen'], 'dp': ['diamondpearl'],
    'pt': ['platinum'], 'hgss': ['heartgoldsoulsilver'], 'bw': ['blackwhite'], 'b2w2': ['black2white2'],
    'xy': ['xy'], 'oras': ['omegarubyalphasapphire'], 'sm': ['sunmoon'], 'usum': ['ultrasunultramoon'],
    'lgpe': ['letsgopikachueevee'], 'swsh': ['swordshield'], 'bdsp': ['brilliantdiamondshiningpearl'],
    'pla': ['legendsarceus'], 'sv': ['scarletviolet'], 'za': ['legendsz-a'],
}
# the item list, and the TM list under the names Serebii has used over the years
PAGES = {'items': ['items.shtml'], 'tms': ['tm.shtml', 'tms.shtml', 'tmhm.shtml', 'technicalmachines.shtml', 'tr.shtml']}


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Encoding': 'identity'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.read()
    except Exception as e:
        log(f'  {url}: {e}')
        return None
    finally:
        time.sleep(1.5)


def norm(s):
    return re.sub(r'[^a-z0-9]', '', s.lower().replace('é', 'e'))


def itemdex_slugs():
    """item name -> Serebii's itemdex slug, from the links on the item lists; a guess otherwise."""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from serebii_parse import tables, text  # noqa: E402
    seen = {}
    for f in sorted(os.listdir(OUT)):
        if not f.endswith('-items.html'):
            continue
        raw = open(os.path.join(OUT, f), 'rb').read()
        try:
            html = raw.decode('utf-8')
        except UnicodeDecodeError:
            html = raw.decode('cp1252', errors='replace')
        for m in re.finditer(r'href="/itemdex/([^"]+?)\.shtml"[^>]*>([^<]+)<', html):
            seen.setdefault(norm(m.group(2)), m.group(1))
    with open(os.path.join(ROOT, 'data', 'items.json'), encoding='utf-8') as fh:
        names = sorted({r[1] for r in json.load(fh)['i']})
    out = {}
    for n in names:
        out[n] = seen.get(norm(n)) or seen.get(norm(n.replace(' Feather', ' Wing'))) or \
            re.sub(r"[\s'’]", '', n.lower().replace('é', 'e'))
    return out


def locations_part(html):
    i = html.find('>Locations<')
    if i < 0:
        i = html.find('Locations')
    return html[max(0, i - 2000):i + 150000] if i >= 0 else ''


def main():
    os.makedirs(OUT, exist_ok=True)
    for gid, folders in GAMES.items():
        for page, names in PAGES.items():
            found = False
            for folder in folders:
                for name in names:
                    url = f'https://www.serebii.net/{folder}/{name}'
                    raw = get(url)
                    if raw and len(raw) > 5000:
                        suffix = '' if page == 'items' else '-' + name.split('.')[0]
                        with open(os.path.join(OUT, f'{gid}-{page}{suffix}.html'), 'wb') as f:
                            f.write(raw)
                        log(f'{gid} {page}: {url} ({len(raw)} bytes)')
                        found = True
                        if page == 'items':
                            break
                if found:
                    break
            if not found:
                log(f'{gid} {page}: none')
    os.makedirs(os.path.join(OUT, 'itemdex'), exist_ok=True)
    slugs, missing = itemdex_slugs(), []
    for i, (name, slug) in enumerate(slugs.items()):
        raw = get(f'https://www.serebii.net/itemdex/{slug}.shtml')
        if not raw:
            missing.append(name)
            continue
        try:
            html = raw.decode('utf-8')
        except UnicodeDecodeError:
            html = raw.decode('cp1252', errors='replace')
        with open(os.path.join(OUT, 'itemdex', slug + '.html'), 'w', encoding='utf-8') as fh:
            fh.write(f'<!-- item: {name} -->\n' + locations_part(html))
        if i % 50 == 0:
            log(f'itemdex {i}/{len(slugs)}')
    log(f'itemdex: {len(slugs) - len(missing)} pages, missing: {missing}')


if __name__ == '__main__':
    main()
