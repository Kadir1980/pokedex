"""Fetches Serebii's item and TM pages for every game (they list where each item is found).

Saves the raw pages to tools/items/raw/<game>-<page>.html; tools/items/build_acquisition.py
turns them into data/items-<game>.json without asking the site again. Runs in GitHub Actions
("Item locations" workflow). One request every two seconds, with the app's own User-Agent.

  python3 tools/items/fetch_serebii.py
"""
import os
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
        time.sleep(2)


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


if __name__ == '__main__':
    main()
