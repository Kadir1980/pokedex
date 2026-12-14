"""Adds trainer pictures for the bosses that have none (mostly Generation 6 on) to the sprite sheet.

The sprites come from Pokémon Showdown's trainer avatars (https://play.pokemonshowdown.com/sprites/trainers/),
80×80 pictures in the style of the Generation 5 sprites. Many of them are drawn by Showdown's artists, and
Showdown asks to credit the artist when they are used elsewhere: the artists of the sprites used here are
kept in data/trainers.json ("src": sprite index -> Showdown file, "cr": sprite index -> artist) and shown
on the About page.

Keeps every picture already in img/trainers.webp and appends the new ones. Runs in GitHub Actions
("Trainer pictures" workflow), since the Showdown server is not reachable from everywhere.

  pip install pillow
  python3 tools/trainers/add_showdown_pics.py [--dry-run]
"""
import io
import json
import os
import re
import sys
import time
import urllib.request

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BASE = 'https://play.pokemonshowdown.com/sprites/trainers/'
CREDITS_SRC = 'https://raw.githubusercontent.com/smogon/pokemon-showdown-client/master/play.pokemonshowdown.com/sprites/trainers/index.php'
UA = 'pokedex-pwa-trainer-pictures/1.0 (+https://github.com/Kadir1980/pokedex)'

# the game's own version of a trainer comes first ("lusamine-gen7"), then the plain name
GAME_TAGS = {
    'xy': ['gen6xy', 'gen6', 'xy'], 'oras': ['gen6', 'oras'], 'sm': ['gen7', 'sm'], 'usum': ['gen7', 'usum', 'sm'],
    'lgpe': ['lgpe', 'gen7'], 'swsh': ['gen8', 'swsh'], 'bdsp': ['bdsp', 'gen8'], 'sv': ['gen9', 'sv'], 'pla': ['gen8', 'pla'], 'za': ['gen9', 'za'],
}
# names the plain rule doesn't find
ALIASES = {
    'Ultra Lusamine': ['lusamine-nihilego', 'lusamine'], 'Master Mustard': ['mustard-master', 'mustard'],
    'Champion Trace': ['trace', 'chase'], 'Champion Trace (rematch)': ['trace', 'chase'],
}
PREFIXES = r'^(Champion|Island Kahuna|Kahuna|Captain|Master|Elite Four|Gym Leader|Ultra|Professor|Boss)\s+'


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except Exception as e:
            if attempt == 2:
                raise
            log(f'  retry {url}: {e}')
            time.sleep(5)
        finally:
            time.sleep(0.5)


def slug(s):
    return re.sub(r'[^a-z0-9]', '', s.lower().replace('é', 'e'))


def candidates(name, game):
    if name in ALIASES:
        return ALIASES[name]
    n = re.sub(r'\s*\((optional|rematch)\)\s*$', '', name, flags=re.I)
    n = re.sub(r"'s?\s+trial$", '', n, flags=re.I)          # "Ilima's trial" -> Ilima
    n = re.split(r'\s+&\s+', n)[0]                           # "Faba & Employee" -> Faba
    n = re.sub(PREFIXES, '', n, flags=re.I)
    base = slug(n)
    return [f'{base}-{tag}' for tag in GAME_TAGS.get(game, [])] + [base]


def main():
    dry = '--dry-run' in sys.argv
    tp = json.load(open(os.path.join(ROOT, 'data', 'trainers.json'), encoding='utf-8'))
    species = {slug(r[1]) for r in json.load(open(os.path.join(ROOT, 'data', 'core.json'), encoding='utf-8'))['species']}
    listing = get(BASE).decode('utf-8', 'replace')
    avatars = set(re.findall(r'href="(?:\./)?([a-z0-9-]+)\.png"', listing)) | set(re.findall(r'([a-z0-9-]+)\.png', listing))
    log(f'{len(avatars)} Showdown avatars')
    credits = {}
    try:
        for f, who in re.findall(r'"([a-z0-9-]+)\.png"\s*=>\s*"([^"]+)"', get(CREDITS_SRC).decode('utf-8', 'replace')):
            credits[f] = who
    except Exception as e:
        log('no credits list:', e)
    log(f'{len(credits)} credited sprites')

    sheet = Image.open(os.path.join(ROOT, 'img', 'trainers.webp')).convert('RGBA')
    cols, cell = tp['cols'], tp['cell']
    new, missing, used = [], [], {}
    for game in GAME_TAGS:
        p = os.path.join(ROOT, 'data', f'game-{game}.json')
        if not os.path.exists(p):
            continue
        have = tp['g'].setdefault(game, {})
        for b in json.load(open(p, encoding='utf-8')).get('boss', []):
            name = b['n']
            if name in have:
                continue
            core = re.sub(r"'s?\s+trial$", '', re.sub(PREFIXES, '', name, flags=re.I), flags=re.I)
            if slug(core) in species:  # totem Pokémon and Titans: their own sprite shows instead
                continue
            cands = candidates(name, game)
            pick = next((c for c in cands if c in avatars), None)
            if not pick:  # a variant of the name ("nemona-v"): the plainest one
                pick = next(iter(sorted((a for a in avatars if a.startswith(cands[-1] + '-')), key=len)), None)
            if pick:
                log(f'  {game}: {name} -> {pick}')
            if not pick:
                missing.append(f'{game}: {name}')
                continue
            if pick not in used:
                used[pick] = len(tp['s']) + len(new)
                new.append(pick)
            have[name] = [used[pick]]
    log(f'{len(new)} new pictures; still without one: {missing}')
    if dry or not new:
        return
    total = len(tp['s']) + len(new)
    rows = (total + cols - 1) // cols
    out = Image.new('RGBA', (cols * cell, rows * cell), (0, 0, 0, 0))
    out.paste(sheet, (0, 0))
    for k, pick in enumerate(new):
        i = len(tp['s'])
        img = Image.open(io.BytesIO(get(f'{BASE}{pick}.png'))).convert('RGBA')
        if img.width > cell or img.height > cell:
            img.thumbnail((cell, cell), Image.NEAREST)
        box = img.getbbox() or (0, 0, img.width, img.height)
        img = img.crop(box)
        x, y = (cell - img.width) // 2, cell - img.height
        out.paste(img, ((i % cols) * cell + x, (i // cols) * cell + y))
        tp['s'].append([x, y, img.width, img.height])
        tp.setdefault('src', {})[str(i)] = pick
        assert used[pick] == i
    # the artist of every Showdown sprite in the sheet, also those added by earlier runs
    tp['cr'] = {i: credits[f] for i, f in tp.get('src', {}).items() if f in credits}
    cr = tp['cr']
    tp['w'], tp['h'] = out.size
    out.save(os.path.join(ROOT, 'img', 'trainers.webp'), 'WEBP', lossless=True, method=6, quality=100, exact=True)
    with open(os.path.join(ROOT, 'data', 'trainers.json'), 'w', encoding='utf-8') as f:
        json.dump(tp, f, ensure_ascii=False, separators=(',', ':'))
    log(f'sheet is now {out.size[0]}×{out.size[1]}, artists: {sorted(set(cr.values()))}')


if __name__ == '__main__':
    main()
