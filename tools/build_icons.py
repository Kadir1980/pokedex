#!/usr/bin/env python3
"""Builds the small pictures of the Battle Frontier from https://github.com/smogon/sprites:

- img/mons.webp: a 40x30 pixel icon of every Pokémon, 32 in a row, in the order of data/core.json "mon"
  (src/minisprites/pokemon/gen6). Forms without an icon of their own get their species' icon.
- img/classes.webp: ordinary trainers from the third generation, 64x64, in the order of FR_CLASSES in run.js.

Run it after new Pokémon were added:

    git clone --depth 1 https://github.com/smogon/sprites /tmp/sprites
    python3 tools/build_icons.py /tmp/sprites
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
W, H, COLS = 40, 30, 32
REGION = {'alolan': 'alola', 'galarian': 'galar', 'hisuian': 'hisui', 'paldean': 'paldea'}
# forms the app names differently
SPECIAL = {10250: 'tauros-opaldea_combat', 10251: 'tauros-opaldea_blaze', 10252: 'tauros-opaldea_aqua'}


FRLG, RS = 'firered-leafgreen', 'ruby-sapphire'
CLASSES = [(FRLG, 'Youngster'), (FRLG, 'Lass'), (FRLG, 'Bug_Catcher'), (FRLG, 'Hiker'), (FRLG, 'Bird_Keeper'), (FRLG, 'Swimmer'),
           (FRLG, 'Psychic'), (FRLG, 'Camper'), (FRLG, 'Cooltrainer'), (FRLG, 'Blackbelt'), (FRLG, 'Scientist'), (FRLG, 'Fisherman'),
           (RS, 'Hex_Maniac'), (FRLG, 'Biker'), (RS, 'Poke__0301mon_Breeder'), (RS, 'Kindler'), (RS, 'Dragon_Tamer')]


def slug(s):
    s = unicodedata.normalize('NFKD', s.replace('♀', ' f').replace('♂', ' m').replace('’', '').replace("'", ''))
    return re.sub(r'[^a-z0-9]+', '_', s.encode('ascii', 'ignore').decode().lower()).strip('_')


def classes(root):
    src = root / 'src/_uncategorized/canonical/trainers/gen3'
    sheet = Image.new('RGBA', (64 * len(CLASSES), 64))
    for i, (game, name) in enumerate(CLASSES):
        im = Image.open(src / game / f'{name}.png').convert('RGBA')
        im = im.crop(im.getbbox())
        sheet.paste(im, (i * 64 + (64 - im.width) // 2, 64 - im.height))
    out = ROOT / 'img/classes.webp'
    sheet.save(out, 'WEBP', lossless=True, quality=100, method=6)
    print(f'{len(CLASSES)} trainer classes, {out.stat().st_size // 1024} kB')


def main():
    classes(Path(sys.argv[1]))
    src = Path(sys.argv[1]) / 'src/minisprites/pokemon/gen6'
    core = json.loads((ROOT / 'data/core.json').read_text())
    files = {p.name[1:-4].replace('-vsmogon', ''): p for p in sorted(src.glob('s*.png'))}
    flat = {k.replace('_', ''): p for k, p in files.items()}
    names = {m[0]: m[2] for m in core['mon']}
    sheet = Image.new('RGBA', (COLS * W, -(-len(core['mon']) // COLS) * H))
    bases, missing = 0, []
    for i, m in enumerate(core['mon']):
        pid, sid, label = m[0], m[1], slug(m[3] or '')
        sp = slug(names.get(sid, m[2]))
        form = REGION.get(label.split('_')[0], label)
        form = re.sub(r'_(form|forme|style|mode|breed|mask|rider|plumage|cloak)$', '', form)
        tries = [SPECIAL.get(pid), f'{sp}-o{form}' if form else None, sp]
        hit = next((flat[t.replace('_', '')] for t in tries if t and t.replace('_', '') in flat), None)
        if not hit:
            missing.append((pid, m[2], sp))
            continue
        if form and hit == flat.get(sp.replace('_', '')):
            bases += 1
        im = Image.open(hit).convert('RGBA')
        # feet on the ground: the icon sits in the middle of the bottom edge of its cell
        box = im.getbbox()
        im = im.crop(box) if box else im
        if im.width > W or im.height > H:
            im = im.crop(((im.width - W) // 2 if im.width > W else 0, max(0, im.height - H), min(im.width, (im.width + W) // 2), im.height))
        sheet.paste(im, ((i % COLS) * W + (W - im.width) // 2, (i // COLS) * H + H - im.height))
    out = ROOT / 'img/mons.webp'
    sheet.save(out, 'WEBP', lossless=True, quality=100, method=6)
    print(f'{len(core["mon"])} icons, {out.stat().st_size // 1024} kB; {bases} forms show their species; missing: {missing}')


if __name__ == '__main__':
    main()
