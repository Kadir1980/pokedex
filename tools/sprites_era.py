#!/usr/bin/env python3
"""Each game's own sprites (Generations 1-5), one sheet per game, for the "game sprites" setting.
usage: sprites_era.py <sprites/pokemon/versions dir> <app dir>
Writes img/era-<game>.png and data/era.json: {game: [cell px, columns, rows, [pid, ...] in cell order]}."""
import glob, json, os, sys
from PIL import Image

SRC, APP = sys.argv[1], sys.argv[2]
core = json.load(open(os.path.join(APP, 'data', 'core.json')))
mon = core['mon']
sid_of = {m[0]: m[1] for m in mon}
order = {m[0]: i for i, m in enumerate(mon)}
GAMES = {
    'rb': ('generation-i/red-blue/transparent', 151), 'y': ('generation-i/yellow/transparent', 151),
    'gs': ('generation-ii/gold/transparent', 251), 'c': ('generation-ii/crystal/transparent', 251),
    'rs': ('generation-iii/ruby-sapphire', 386), 'e': ('generation-iii/emerald', 386), 'frlg': ('generation-iii/firered-leafgreen', 386),
    'dp': ('generation-iv/diamond-pearl', 493), 'pt': ('generation-iv/platinum', 493), 'hgss': ('generation-iv/heartgold-soulsilver', 493),
    'bw': ('generation-v/black-white', 649),
}
COLS = 16
out, total = {}, 0
for gid, (folder, maxsid) in GAMES.items():
    files = {}
    for f in glob.glob(os.path.join(SRC, folder, '*.png')):
        stem = os.path.basename(f)[:-4]
        if stem.isdigit() and int(stem) in sid_of and sid_of[int(stem)] <= maxsid:
            files[int(stem)] = f
    pids = sorted(files, key=lambda p: order[p])
    imgs = [Image.open(files[p]).convert('RGBA') for p in pids]
    cell = max(max(im.size) for im in imgs)
    rows = (len(pids) + COLS - 1) // COLS
    sheet = Image.new('RGBA', (COLS * cell, rows * cell), (0, 0, 0, 0))
    for i, im in enumerate(imgs):
        x, y = (i % COLS) * cell + (cell - im.size[0]) // 2, (i // COLS) * cell + (cell - im.size[1])
        sheet.paste(im, (x, y), im)
    p = os.path.join(APP, 'img', 'era-%s.png' % gid)
    # palette PNGs are far smaller for pixel art; keep full colour if the sprites use too many colours
    if len(sheet.getcolors(1 << 24) or []) <= 256:
        sheet.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(p, optimize=True)
    else:
        sheet.save(p, optimize=True)
    total += os.path.getsize(p)
    out[gid] = [cell, COLS, rows, pids]
    print(gid, len(pids), 'sprites', cell, 'px', round(os.path.getsize(p) / 1024), 'KB')
out['b2w2'] = 'bw'
json.dump(out, open(os.path.join(APP, 'data', 'era.json'), 'w'), separators=(',', ':'))
print('total %.2f MB' % (total / 1048576))
