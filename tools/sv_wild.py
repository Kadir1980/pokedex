"""Scarlet & Violet wild Pokémon with levels, forms and wild Tera Pokémon, from PKHeX's legality data.

usage: python3 -I build/sv_wild.py <PKHeX repo dir> <pokeapi csv dir> <app dir>
Replaces the "Wild" rows of data/game-sv.json (which had no levels and lumped regional forms together) with
PKHeX's slots: species and form, level range per area. Adds the fixed wild Tera Pokémon as method 903 with the
Tera type as condition 9000 + type id (the app names both).
"""
import csv
import json
import os
import re
import sys

PK, CSV, APP = sys.argv[1:4]
RES = os.path.join(PK, 'PKHeX.Core/Resources')


def nk(s):
    return re.sub(r'[^a-z0-9]', '', (s or '').lower())


def rows(name):
    with open(os.path.join(CSV, name + '.csv'), encoding='utf-8') as f:
        return list(csv.DictReader(f))


# (species, form) -> PokéAPI pokemon id: PokéAPI's form order within a species follows the game's form index
forms = {}
for r in rows('pokemon_forms'):
    if r['is_battle_only'] == '1' or r['is_mega'] == '1':
        continue
    forms.setdefault(int(r['pokemon_id']), []).append(r)
species_of = {int(r['id']): int(r['species_id']) for r in rows('pokemon')}
by_species = {}
for r in rows('pokemon'):
    by_species.setdefault(int(r['species_id']), []).append(int(r['id']))
core = json.load(open(os.path.join(APP, 'data/core.json'), encoding='utf-8'))
have = {m[0] for m in core['mon']}


# the game's form index follows PokéAPI's form_order within a species, cosmetic forms included: Floette's
# flower colours are forms 0-4 of one Pokémon, so form 2 is still Floette and not the next Pokémon entry
form_rows = {}
for pid_, lst_ in forms.items():
    for r in lst_:
        form_rows.setdefault(species_of.get(pid_, 0), []).append((int(r['form_order']), pid_))


def pid_of(species, form):
    lst = sorted(by_species.get(species, []))
    if not lst:
        return None
    fr = sorted(form_rows.get(species, []))
    if form < len(fr) and fr[form][1] in have:
        return fr[form][1]
    return lst[0] if lst[0] in have else None


def bin_linker(path):
    d = open(path, 'rb').read()
    n = int.from_bytes(d[2:4], 'little')
    offs = [int.from_bytes(d[4 + 4 * i:8 + 4 * i], 'little') for i in range(n + 1)]
    return [d[offs[i]:offs[i + 1]] for i in range(n)]


names = [l.rstrip('\n') for l in open(os.path.join(RES, 'text/locations/gen9/text_sv_00000_en.txt'), encoding='utf-8')]
NUM = {'One': '1', 'Two': '2', 'Three': '3', 'Four': '4', 'Five': '5', 'Six': '6'}


def our_name(n):
    n = re.sub(r'\(Area (\w+)\)', lambda m: f'(A{NUM.get(m.group(1), m.group(1))})', n)
    return n.replace('Tagtree Thicket', 'Tagree Thicket')


game_path = os.path.join(APP, 'data/game-sv.json')
game = json.load(open(game_path, encoding='utf-8'))
areas = game['areas']
akey = {}
for i, a in enumerate(areas):
    akey.setdefault(nk(a), []).append(i)
    akey.setdefault(nk(re.sub(r' (South|North)$', '', a)), []).append(i)

# version masks from the existing rows (Scarlet 1, Violet 2)
vmask = {}
for e in game['enc']:
    vmask[species_of.get(e[0], e[0])] = vmask.get(species_of.get(e[0], e[0]), 0) | e[1]
old_by_area = {}
for e in game['enc']:
    old_by_area.setdefault(e[2], set()).add(species_of.get(e[0], e[0]))

FORM_MASK = {10251: 1, 10252: 2}  # Paldean Tauros: Blaze Breed in Scarlet, Aqua Breed in Violet
slots = {}  # area index -> {pid: [lo, hi]}
ambiguous = set()
for blob in bin_linker(os.path.join(RES, 'legality/wild/Gen9/encounter_wild_paldea.pkl')):
    loc = blob[0]
    nm = our_name(names[loc]) if loc < len(names) else ''
    targets = akey.get(nk(nm), [])
    if len(targets) > 1:
        ambiguous.update(targets)
    for i in range(4, len(blob) - 7, 8):
        sp = int.from_bytes(blob[i:i + 2], 'little')
        form, lo, hi = blob[i + 2], blob[i + 4], blob[i + 5]
        p = pid_of(sp, form if form < 0x80 else 0)
        if not p:
            continue
        for a in targets:
            r = slots.setdefault(a, {}).setdefault(p, [lo, hi])
            r[0], r[1] = min(r[0], lo), max(r[1], hi)

new_enc = [e for e in game['enc'] if e[3] != 900 or e[2] not in slots]
for a, ps in slots.items():
    for p, (lo, hi) in ps.items():
        sp = species_of.get(p, p)
        if a in ambiguous and sp not in old_by_area.get(a, set()):
            continue  # Glaseado Mountain is one place in PKHeX: keep each half's own species
        new_enc.append([p, FORM_MASK.get(p) or vmask.get(sp, 3) or 3, a, 900, lo, hi, None, []])

# wild Tera Pokémon (fixed spawns with a set Tera type)
tera = 0
d = open(os.path.join(RES, 'legality/wild/Gen9/encounter_fixed_paldea.pkl'), 'rb').read()
for i in range(0, len(d) - 0x13, 0x14):
    r = d[i:i + 0x14]
    sp, form, lv, gem = int.from_bytes(r[0:2], 'little'), r[2], r[3], r[5]
    if not (2 <= gem <= 19):
        continue
    p = pid_of(sp, form)
    for loc in r[0x10:0x14]:
        if not loc or loc >= len(names):
            continue
        for a in akey.get(nk(our_name(names[loc])), []):
            new_enc.append([p, FORM_MASK.get(p) or vmask.get(species_of.get(p, p), 3) or 3, a, 903, lv, lv, None, [9000 + gem - 1]])
            tera += 1
# one row per Pokémon, level, area and Tera type
seen, out = set(), []
for e in new_enc:
    k = json.dumps(e)
    if k not in seen:
        seen.add(k)
        out.append(e)
game['enc'] = out
with open(game_path, 'w', encoding='utf-8') as f:
    json.dump(game, f, ensure_ascii=False, separators=(',', ':'))
print('areas with PKHeX slots', len(slots), 'rows', len(out), 'tera rows', tera)
