"""Move details for the move page: flags (contact, sound, punch…), targets, Z-Move / Max Move power.

Reads Pokémon Showdown's data/moves.ts as data (never executed) and the app's info.json, and writes
data/movemeta.json:
  t   target names (index used in m)
  m   {move id: [flag bits, target index, z, max, multi]}
        z     explicit Z-Move power, or the Z-Power effect of a status move ('atk1', 'heal', …), or 0
        max   explicit Max Move power, or 0 (the app uses the standard tables otherwise)
        multi 1 when the move hits 2–5 times (Z-Move power is worked out from three times its power)
  z   [physical id, special id] of the type's Z-Move, by type id
  x   the Max Move id by type id, and x[0] = Max Guard

usage: python3 -I movemeta.py <moves.ts> <info.json> <out.json>
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'champions'))
from build import ts_table, to_id  # noqa: E402  (our own parser, no code from the data runs)

FLAGS = ['contact', 'sound', 'punch', 'bite', 'pulse', 'slicing', 'wind', 'bullet', 'powder', 'dance',
         'protect', 'reflectable', 'snatch', 'mirror', 'bypasssub', 'heal', 'defrost', 'gravity', 'charge', 'recharge']
TARGETS = ['normal', 'self', 'adjacentAlly', 'adjacentAllyOrSelf', 'adjacentFoe', 'allAdjacentFoes', 'allAdjacent',
           'all', 'allySide', 'foeSide', 'allies', 'allyTeam', 'any', 'randomNormal', 'scripted']
TYPES = ['Normal', 'Fighting', 'Flying', 'Poison', 'Ground', 'Rock', 'Bug', 'Ghost', 'Steel', 'Fire', 'Water', 'Grass',
         'Electric', 'Psychic', 'Ice', 'Dragon', 'Dark', 'Fairy']
ZNAMES = ['Breakneck Blitz', 'All-Out Pummeling', 'Supersonic Skystrike', 'Acid Downpour', 'Tectonic Rage',
          'Continental Crush', 'Savage Spin-Out', 'Never-Ending Nightmare', 'Corkscrew Crash', 'Inferno Overdrive',
          'Hydro Vortex', 'Bloom Doom', 'Gigavolt Havoc', 'Shattered Psyche', 'Subzero Slammer', 'Devastating Drake',
          'Black Hole Eclipse', 'Twinkle Tackle']
XNAMES = ['Max Strike', 'Max Knuckle', 'Max Airstream', 'Max Ooze', 'Max Quake', 'Max Rockfall', 'Max Flutterby',
          'Max Phantasm', 'Max Steelspike', 'Max Flare', 'Max Geyser', 'Max Overgrowth', 'Max Lightning',
          'Max Mindstorm', 'Max Hailstorm', 'Max Wyrmwind', 'Max Darkness', 'Max Starfall']
STATS = {'atk': 'atk', 'def': 'def', 'spa': 'spa', 'spd': 'spd', 'spe': 'spe', 'accuracy': 'acc', 'evasion': 'eva'}


def main(moves_ts, info_path, out_path):
    with open(moves_ts, encoding='utf-8') as f:
        sd = ts_table(f.read())
    with open(info_path, encoding='utf-8') as f:
        info = json.load(f)
    by_id = {}
    for k, d in sd.items():
        if isinstance(d, dict) and d.get('name'):
            by_id[to_id(d['name'])] = d
    out, miss = {}, []
    for row in info['moves']:
        mid, name = row[0], row[1]
        d = by_id.get(to_id(name))
        if not d:
            miss.append(name)
            continue
        if d.get('isZ') or d.get('isMax'):
            continue
        bits = 0
        flags = d.get('flags') or {}
        for i, f in enumerate(FLAGS):
            if flags.get(f):
                bits |= 1 << i
        tgt = TARGETS.index(d['target']) if d.get('target') in TARGETS else 0
        z = 0
        zm = d.get('zMove')
        if isinstance(zm, dict):
            if isinstance(zm.get('basePower'), int):
                z = zm['basePower']
            elif isinstance(zm.get('boost'), dict):
                z = '+'.join(f"{STATS.get(s, s)}{n}" for s, n in zm['boost'].items())
            elif isinstance(zm.get('effect'), str):
                z = zm['effect']
        x = 0
        mm = d.get('maxMove')
        if isinstance(mm, dict) and isinstance(mm.get('basePower'), int):
            x = mm['basePower']
        multi = 1 if isinstance(d.get('multihit'), list) else 0
        out[str(mid)] = [bits, tgt, z, x, multi]
    names = {}
    for row in info['moves']:
        names.setdefault(row[1], []).append((row[0], row[3]))
    zt, xt = [None], [None]
    for n in ZNAMES:
        ids = sorted(names.get(n, []))
        phys = next((i for i, c in ids if c == 2), ids[0][0] if ids else None)
        spec = next((i for i, c in ids if c == 3), phys)
        zt.append([phys, spec])
    for n in XNAMES:
        xt.append((names.get(n) or [(None, 0)])[0][0])
    xt[0] = (names.get('Max Guard') or [(None, 0)])[0][0]
    res = {'t': TARGETS, 'f': FLAGS, 'm': out, 'z': zt, 'x': xt}
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(res, f, separators=(',', ':'), ensure_ascii=False)
    print('moves', len(out), 'missing', len(miss), miss[:30])


if __name__ == '__main__':
    main(*sys.argv[1:4])
