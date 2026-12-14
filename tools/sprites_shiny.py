#!/usr/bin/env python3
"""Shiny sprites and shiny artwork, packed exactly like the normal atlases (same cell for each Pokémon).
usage: sprites_shiny.py <sprites/pokemon dir> <app dir>   ->  img/sps-<n>.webp (lossless), img/ars-<n>.webp"""
import json, os, sys
from PIL import Image

SRC, APP = sys.argv[1], sys.argv[2]
mon = json.load(open(os.path.join(APP, 'data', 'core.json')))['mon']
default_of = {}
for m in mon:
    default_of.setdefault(m[1], m[0])
SPR, SPR_COLS, SPR_PER = 96, 16, 352
ART, ART_COLS, ART_PER = 256, 6, 36
missing = {'spr': 0, 'art': 0}


def first(paths):
    for p in paths:
        if os.path.exists(p):
            return Image.open(p).convert('RGBA')
    return None


def get_sprite(m):
    ids = (m[0], default_of[m[1]])
    img = first([os.path.join(SRC, 'shiny', '%d.png' % i) for i in ids])
    if img is None:
        missing['spr'] += 1
        img = first([os.path.join(SRC, '%d.png' % i) for i in ids])
    return img


def get_art(m):
    ids = (m[0], default_of[m[1]])
    img = first([os.path.join(SRC, 'other', 'official-artwork', 'shiny', '%d.png' % i) for i in ids])
    if img is None:
        missing['art'] += 1
        img = first([os.path.join(SRC, 'other', 'official-artwork', '%d.png' % i) for i in ids])
    return img


def sheet(cell, cols, per, getter, save):
    total = 0
    for s in range((len(mon) + per - 1) // per):
        chunk = mon[s * per:(s + 1) * per]
        rows = (len(chunk) + cols - 1) // cols
        im = Image.new('RGBA', (cols * cell, rows * cell), (0, 0, 0, 0))
        for i, m in enumerate(chunk):
            img = getter(m)
            if img is None:
                continue
            if img.size != (cell, cell):
                img = img.resize((cell, cell), Image.LANCZOS)
            im.paste(img, ((i % cols) * cell, (i // cols) * cell), img)
        total += save(im, s)
    return total


def save_spr(im, s):
    p = os.path.join(APP, 'img', 'sps-%d.webp' % s)
    im.save(p, 'WEBP', lossless=True, method=6, quality=100, exact=True)
    return os.path.getsize(p)


def save_art(im, s):
    p = os.path.join(APP, 'img', 'ars-%d.webp' % s)
    im.save(p, 'WEBP', quality=78, method=6)
    return os.path.getsize(p)


a = sheet(SPR, SPR_COLS, SPR_PER, get_sprite, save_spr)
b = sheet(ART, ART_COLS, ART_PER, get_art, save_art)
print('shiny sprites %.2f MB, shiny art %.2f MB, missing' % (a / 1048576, b / 1048576), missing)
