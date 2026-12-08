"""Battle gimmicks and side games: exclusive Z-Moves, G-Max moves, contest data and Pokéathlon stats.

usage: python3 -I build/build_gimmicks.py <showdown dir> <pokeapi csv dir> <app dir>   ->  data/gimmick.json
  z:   {species id: [[Z-Move id, base move id, Z-Crystal item id, form pid or 0], ...]}   (Showdown items.ts, read as data)
  gmax: {pid: [name, type id, effect]}                                                (Showdown moves.ts + text/moves.ts)
  ct:  {move id: [contest type, appeal, jam, contest effect, super appeal, super effect]}  (PokéAPI)
  cte / sce: {effect id: text}; ctt: {type id: [EN, DE]}
  ath: {pid: [[base, max] x 5]}, athn: [[EN, DE] x 5]                                     (PokéAPI, HeartGold & SoulSilver)
"""
import csv
import json
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'champions'))
from build import ts_table  # noqa: E402  our own parser; nothing in the data runs

PS, CSV, APP = sys.argv[1:4]


def nk(s):
    return re.sub(r'[^a-z0-9]', '', (s or '').lower().replace('é', 'e'))


def rows(name):
    with open(os.path.join(CSV, name + '.csv'), encoding='utf-8') as f:
        return list(csv.DictReader(f))


info = json.load(open(os.path.join(APP, 'data/info.json'), encoding='utf-8'))
items = json.load(open(os.path.join(APP, 'data/items.json'), encoding='utf-8'))
core = json.load(open(os.path.join(APP, 'data/core.json'), encoding='utf-8'))
MOVE = {nk(r[1]): r[0] for r in info['moves']}
ITEM = {nk(r[1]): r[0] for r in items['i']}
SPEC = {nk(r[1]): r[0] for r in core['species']}
have = {m[0] for m in core['mon']}
poke = {r['identifier']: int(r['id']) for r in rows('pokemon')}
TYPES = ['', 'Normal', 'Fighting', 'Flying', 'Poison', 'Ground', 'Rock', 'Bug', 'Ghost', 'Steel', 'Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Ice', 'Dragon', 'Dark', 'Fairy']


def pid_of(name):
    """Showdown species names ("Raichu-Alola", "Urshifu-Rapid-Strike") -> PokéAPI pokemon id."""
    ident = name.lower().replace(' ', '-').replace('.', '').replace("'", '')
    for cand in (ident, ident.split('-')[0]):
        if cand in poke and poke[cand] in have:
            return poke[cand]
        if nk(cand) in SPEC:
            return SPEC[nk(cand)]
    return None


out = {'z': {}, 'gmax': {}, 'ct': {}, 'cte': {}, 'sce': {}, 'ctt': {}, 'ath': {}, 'athn': []}
items_ts = ts_table(open(os.path.join(PS, 'data/items.ts'), encoding='utf-8').read())
for k, d in items_ts.items():
    if not isinstance(d, dict) or not isinstance(d.get('zMove'), str) or not d.get('zMoveFrom') or not d.get('itemUser'):
        continue
    zid, base, it = MOVE.get(nk(d['zMove'])), MOVE.get(nk(d['zMoveFrom'])), ITEM.get(nk(d['name']))
    if not zid or not base:
        continue
    for user in d['itemUser']:
        p = pid_of(user)
        if not p:
            continue
        sid = next((m[1] for m in core['mon'] if m[0] == p), p)
        e = [zid, base, it or 0, p if p != sid else 0]
        lst = out['z'].setdefault(str(sid), [])
        if e not in lst:
            lst.append(e)
moves_ts = ts_table(open(os.path.join(PS, 'data/moves.ts'), encoding='utf-8').read())
text_ts = ts_table(open(os.path.join(PS, 'data/text/moves.ts'), encoding='utf-8').read())
for k, d in moves_ts.items():
    if not isinstance(d, dict) or not isinstance(d.get('isMax'), str):
        continue
    p = pid_of(d['isMax'])
    if not p:
        continue
    txt = (text_ts.get(k) or {}).get('shortDesc') or (text_ts.get(k) or {}).get('desc') or ''
    out['gmax'][str(p)] = [d['name'], TYPES.index(d['type']) if d.get('type') in TYPES else 0, txt]
# contests
for r in rows('moves'):
    if r['contest_type_id']:
        ce = r['contest_effect_id']
        out['ct'][r['id']] = [int(r['contest_type_id']), 0, 0, int(ce) if ce else 0, 0, int(r['super_contest_effect_id'] or 0)]
eff = {r['id']: (int(r['appeal']), int(r['jam'])) for r in rows('contest_effects')}
sup = {r['id']: int(r['appeal']) for r in rows('super_contest_effects')}
for mid, e in out['ct'].items():
    if e[3]:
        e[1], e[2] = eff.get(str(e[3]), (0, 0))
    if e[5]:
        e[4] = sup.get(str(e[5]), 0)
for r in rows('contest_effect_prose'):
    if r['local_language_id'] == '9':
        out['cte'][r['contest_effect_id']] = r['flavor_text']
for r in rows('super_contest_effect_prose'):
    if r['local_language_id'] == '9':
        out['sce'][r['super_contest_effect_id']] = r['flavor_text']
for r in rows('contest_type_names'):
    if r['local_language_id'] in ('9', '6'):
        out['ctt'].setdefault(r['contest_type_id'], ['', ''])[0 if r['local_language_id'] == '9' else 1] = r['name']
# Pokéathlon
form_to_poke = {r['id']: int(r['pokemon_id']) for r in rows('pokemon_forms')}
for r in rows('pokemon_form_pokeathlon_stats'):
    p = form_to_poke.get(r['pokemon_form_id'])
    if p not in have:
        continue
    lst = out['ath'].setdefault(str(p), [[0, 0] for _ in range(5)])
    lst[int(r['pokeathlon_stat_id']) - 1] = [int(r['base_stat']), int(r['maximum_stat'])]
names = {}
for r in rows('pokeathlon_stat_names'):
    if r['local_language_id'] in ('9', '6'):
        names.setdefault(int(r['pokeathlon_stat_id']), ['', ''])[0 if r['local_language_id'] == '9' else 1] = r['name']
out['athn'] = [names.get(i, ['', '']) for i in range(1, 6)]
with open(os.path.join(APP, 'data/gimmick.json'), 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
print('z', len(out['z']), 'gmax', len(out['gmax']), 'contest moves', len(out['ct']), 'pokeathlon', len(out['ath']), out['athn'], list(out['ctt'].items())[:5])
