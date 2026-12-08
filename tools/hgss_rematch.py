"""HeartGold & SoulSilver Gym Leader rematches (phone rematches after the Elite Four), from pret/pokeheartgold.

usage: python3 -I build/hgss_rematch.py <pokeheartgold files/poketool/trainer/trainers.json> <app dir>
Adds them to data/game-hgss.json as "rematch" battles (run again after bosses.py rebuilds that file)."""
import json
import os
import re
import sys

SRC, APP = sys.argv[1:3]


def nk(s):
    return re.sub(r'[^a-z0-9]', '', (s or '').lower().replace('é', 'e').replace('♀', 'f').replace('♂', 'm'))


core = json.load(open(os.path.join(APP, 'data/core.json'), encoding='utf-8'))
info = json.load(open(os.path.join(APP, 'data/info.json'), encoding='utf-8'))
items = json.load(open(os.path.join(APP, 'data/items.json'), encoding='utf-8'))
SPECIES = {nk(r[1]): r[0] for r in core['species']}
SPECIES.update({'nidoranf': 29, 'nidoranm': 32, 'mrmime': 122, 'farfetchd': 83, 'hooh': 250})
MOVES = {nk(r[1]): r[0] for r in info['moves']}
ITEMS = {nk(r[1]): r[0] for r in items['i']}
game_path = os.path.join(APP, 'data/game-hgss.json')
game = json.load(open(game_path, encoding='utf-8'))
trainers = json.load(open(SRC, encoding='utf-8'))['trainers']
gyms = {b['n']: b for b in game['boss'] if b['c'] == 'gym'}
game['boss'] = [b for b in game['boss'] if b['c'] != 'rematch']
added = []
for i in range(712, 728):  # the sixteen phone rematches, in the decompilation's order
    t = trainers[i]
    name = t['name'].replace('{TRNAME}', '')
    g = gyms.get(name)
    if not g:
        continue
    party = []
    for p in t['party']:
        pid = SPECIES.get(nk(p['species'].replace('SPECIES_', '')))
        if not pid:
            continue
        mv = [MOVES[nk(m.replace('MOVE_', ''))] for m in p.get('moves', []) if m != 'MOVE_NONE' and nk(m.replace('MOVE_', '')) in MOVES]
        it = ITEMS.get(nk(p.get('item', 'ITEM_NONE').replace('ITEM_', ''))) if p.get('item') not in (None, 'ITEM_NONE') else 0
        party.append([pid, p['level'], mv, 0, it or 0, '', 0])
    game['boss'].append({'id': 'rm' + g['id'], 'n': name + ' (rematch)', 't': g['t'], 'c': 'rematch', 'l': g['l'], 'v': 0, 'x': '', 'p': party})
    added.append((name, len(party)))
with open(game_path, 'w', encoding='utf-8') as f:
    json.dump(game, f, ensure_ascii=False, separators=(',', ':'))
print('rematches', added)
