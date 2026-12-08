"""Where items come from besides the map: shops (with prices), gifts from people and Game Corner prizes (coins).

usage: python3 -I build/build_sources.py <pret clones dir> <pokeapi csv dir> <app dir>
Adds to data/items-<game>.json:
  "src": {item key: [[kind, place index, cost], ...]}  kind 1 shop (price), 2 gift, 3 Game Corner prize (coins)
  "pl":  [[place EN, place DE], ...]
Item keys follow "w": item ids, or "m<move id>" for TMs and HMs. Generations 1-3 (from pret).
"""
import csv
import glob
import json
import os
import re
import sys

PRET, CSV, APP = sys.argv[1:4]


def nk(s):
    return re.sub(r'[^a-z0-9]', '', (s or '').lower().replace('é', 'e'))


def read(*p):
    with open(os.path.join(PRET, *p), encoding='utf-8', errors='replace') as f:
        return f.read()


def rows(name):
    with open(os.path.join(CSV, name + '.csv'), encoding='utf-8') as f:
        return list(csv.DictReader(f))


items = json.load(open(os.path.join(APP, 'data/items.json'), encoding='utf-8'))
info = json.load(open(os.path.join(APP, 'data/info.json'), encoding='utf-8'))
ITEM = {nk(r[1]): r[0] for r in items['i']}
ALIAS = {'parlyzheal': 'paralyzeheal', 'xdefend': 'xdefense', 'xspecial': 'xspatk', 'elixer': 'elixir', 'maxelixer': 'maxelixir',
         'pokedoll': 'pokedoll', 'guardspec': 'guardspec', 'thunderstone': 'thunderstone', 'goldberry': 'sitrusberry', 'berry': 'oranberry',
         'przcureberry': 'cheriberry', 'mintberry': 'chestoberry', 'psncureberry': 'pechaberry', 'iceberry': 'rawstberry', 'burntberry': 'aspearberry',
         'mysteryberry': 'leppaberry', 'bitterberry': 'persimberry', 'miracleberry': 'lumberry', 'xspdef': 'xspdef', 'brightpowder': 'brightpowder',
         'blackglasses': 'blackglasses', 'nevermeltice': 'nevermeltice', 'twistedspoon': 'twistedspoon', 'silverpowder': 'silverpowder', 'tinymushroom': 'tinymushroom'}
MOVE = {nk(r[1]): r[0] for r in info['moves']}
MACH = {}
for r in rows('machines'):
    MACH.setdefault(int(r['version_group_id']), {})[int(r['machine_number'])] = int(r['move_id'])
VG = {'rb': 1, 'y': 2, 'gs': 3, 'c': 4, 'rs': 5, 'e': 6, 'frlg': 7}


def key_of(gid, const):
    """ITEM_POTION / POTION / TM_THUNDER / ITEM_TM13 / ITEM_TM24_THUNDERBOLT / HM01 -> item key."""
    c = re.sub(r'^ITEM_', '', const)
    m = re.match(r'^(TM|HM)(\d+)(?:_(\w+))?$', c)
    if m:
        num = int(m.group(2)) + (100 if m.group(1) == 'HM' else 0)
        mv = MACH.get(VG[gid], {}).get(num)
        return f'm{mv}' if mv else None
    m = re.match(r'^(TM|HM)_(\w+)$', c)
    if m:
        mv = MOVE.get(nk(m.group(2))) or MOVE.get(nk(m.group(2).replace('_', ' ')))
        return f'm{mv}' if mv else None
    k = nk(c)
    k = ALIAS.get(k, k)
    i = ITEM.get(k)
    return str(i) if i else None


LOC = {}
names = {}
for r in rows('location_names'):
    if r['local_language_id'] in ('9', '6'):
        names.setdefault(r['location_id'], {})[r['local_language_id']] = r['name']
for r in rows('locations'):
    key = re.sub(r'^(kanto|johto|hoenn|sinnoh)-', '', r['identifier'])
    nm = names.get(r['id'], {})
    if nm.get('9'):
        LOC.setdefault(r['region_id'], {})[nk(key)] = [nm['9'], nm.get('6') or nm['9']]


# buildings whose name does not say which town they are in
OVR = {'copycatshouse': 'Saffron City', 'museum': 'Pewter City', 'silphco': 'Saffron City', 'oakslab': 'Pallet Town', 'wardenshouse': 'Fuchsia City',
       'mrpsychicshouse': 'Saffron City', 'charcoalkiln': 'Azalea Town', 'dancetheater': 'Ecruteak City', 'pokemonfanclub': 'Vermilion City',
       'mrpokemonshouse': 'Route 30', 'kurtshouse': 'Azalea Town', 'elmslab': 'New Bark Town', 'trainerhill': 'Trainer Hill', 'fastship': 'S.S. Aqua',
       'billshouse': 'Goldenrod City', 'safarizone': 'Safari Zone', 'gamecorner': None}


def place(regions, label):
    words = re.sub(r'(?<=[a-z])(?=[A-Z0-9])|(?<=[0-9])(?=[A-Z])', ' ', label).replace('_', ' ').split()
    k0 = nk(label)
    for pre, town in OVR.items():
        if k0.startswith(pre) and town:
            label, words = town, town.split()
            break
    locs = {}
    for r in regions.split(','):
        for kk, v in LOC.get(r, {}).items():
            locs.setdefault(kk, v)
    for n in range(len(words), 0, -1):
        k = nk(''.join(words[:n]))
        if k in locs:
            return locs[k]
        hits = [(kk, v) for kk, v in locs.items() if kk.startswith(k) and len(k) >= 5]
        town = [v for kk, v in hits if kk in (k + 'city', k + 'town', k + 'island')]
        if town:
            return town[0]
        if len(hits) == 1:
            return hits[0][1]
    t = ' '.join(words)
    return [t, t]


def gen1(gid, repo):
    out = []
    for label, body in re.findall(r'^(\w+?)Mart\w*ClerkText::\s*\n\s*script_mart (.*)', read(repo, 'data/items/marts.asm'), re.M):
        pl = place('1', label)
        for it in body.split(','):
            out.append((it.strip(), 1, pl, None))
    text = read(repo, 'data/events/prizes.asm')
    tms = re.search(r'PrizeMenuTMsEntries:(.*?)db "@"', text, re.S)
    cost = re.search(r'PrizeMenuTMsCost:(.*?)db "@"', text, re.S)
    if tms and cost:
        for it, c in zip(re.findall(r'db (TM_\w+)', tms.group(1)), re.findall(r'bcd2 (\d+)', cost.group(1))):
            out.append((it, 3, place('1', 'Celadon'), int(c)))
    # gifts: scripts that run "lb bc, ITEM, n / call GiveItem" (Gym Leaders' TMs are on the Gym pages)
    for f in glob.glob(os.path.join(PRET, repo, 'scripts/*.asm')):
        label = os.path.basename(f)[:-4]
        if 'Gym' in label:
            continue
        for it in re.findall(r'lb bc, (\w+), \d+\s*\n\s*call GiveItem', open(f, encoding='utf-8', errors='replace').read()):
            out.append((it.replace('_M', '') if re.match(r'^TM_\w+_M$', it) else it, 2, place('1', label), None))
    prices = {}
    lines = re.findall(r'bcd3 (\d+)\s*;\s*(\w+)', read(repo, 'data/items/prices.asm'))
    for p, it in lines:
        prices[it] = int(p)
    return out, prices


def gen2(gid, repo):
    out = []
    marts = re.findall(r'^\s*dw (Mart\w+)', read(repo, 'data/items/marts.asm'), re.M)
    text = read(repo, 'data/items/marts.asm')
    for lab in marts:
        m = re.search(r'^' + lab + r':\s*\n\s*db \d+.*?\n(.*?)\s*db -1', text, re.S | re.M)
        if not m:
            continue
        pl = place('2,1', re.sub(r'\d+(F\d*)?$', '', lab[4:]).replace('Dex', ''))
        for it in re.findall(r'db (\w+)', m.group(1)):
            out.append((it, 1, pl, None))
    prices = {}
    attr = read(repo, 'data/items/attributes.asm')
    for it, p in re.findall(r';\s*(\w+)\s*\n\s*item_attribute (\d+)', attr):
        prices[it] = int(p)
    for f in glob.glob(os.path.join(PRET, repo, 'maps/*.asm')):
        label = os.path.basename(f)[:-4]
        src = open(f, encoding='utf-8', errors='replace').read()
        coins = dict(re.findall(r'DEF (\w+_COINS)\s+EQU (\d+)', src))
        for block in re.split(r'\n(?=\w+:)', src):
            c = re.search(r'checkcoins (\w+)', block)
            for kind_it in re.findall(r'(?:verbose)?giveitem (\w+)', block):
                if kind_it in ('ITEM_FROM_MEM',):
                    continue
                if c and c.group(1) in coins:
                    out.append((kind_it, 3, place('2,1', label), int(coins[c.group(1)])))
                elif 'GameCorner' not in label:
                    out.append((kind_it, 2, place('2,1', label), None))
    return out, prices


def gen3(gid, repo, region):
    out, prices = [], {}
    if repo == 'pokefirered':
        for it in json.load(open(os.path.join(PRET, repo, 'src/data/items.json'), encoding='utf-8'))['items']:
            prices[it['itemId']] = it.get('price', 0)
    else:
        txt = read(repo, 'src/data/items.h' if repo == 'pokeemerald' else 'src/data/items_en.h')
        for it, p in re.findall(r'\.itemId = (ITEM_\w+),\s*\.price = (\d+)', txt):
            prices[it] = int(p)
    for f in glob.glob(os.path.join(PRET, repo, 'data/maps/*/scripts.inc')):
        label = os.path.basename(os.path.dirname(f))
        src = open(f, encoding='utf-8', errors='replace').read()
        pl = place(region, label)
        for m in re.finditer(r'pokemart \w+\s*\n.*?\n((?:\s*\.2byte ITEM_\w+\s*\n)+)', src, re.S):
            for it in re.findall(r'\.2byte (ITEM_\w+)', m.group(1)):
                if it != 'ITEM_NONE':
                    out.append((it, 1, pl, None))
        sets = dict(re.findall(r'\.set (\w+_COINS), (\d+)', src))
        for tm in re.findall(r'removecoins (TM_\w+)_COINS', src):
            if tm + '_COINS' in sets:
                out.append(('ITEM_' + tm, 3, pl, int(sets[tm + '_COINS'])))
        for it, c in re.findall(r'setvar VAR_TEMP_1, (ITEM_\w+)\s*\n\s*setvar VAR_TEMP_2, (\d+)', src):
            out.append((it, 3, pl, int(c)))
        if 'GameCorner' in label or 'Mart' in label:
            continue
        for it in re.findall(r'giveitem(?:_msg [^,]+,)? (ITEM_\w+)', src):
            out.append((it, 2, pl, None))
    return out, prices


SOURCES = {'rb': (gen1, 'pokered'), 'y': (gen1, 'pokeyellow'), 'gs': (gen2, 'pokegold'), 'c': (gen2, 'pokecrystal'),
           'rs': (gen3, 'pokeruby', '3'), 'e': (gen3, 'pokeemerald', '3'), 'frlg': (gen3, 'pokefirered', '1')}
for gid, spec in SOURCES.items():
    fn, repo = spec[0], spec[1]
    raw, prices = fn(gid, repo) if fn is not gen3 else fn(gid, repo, spec[2])
    path = os.path.join(APP, f'data/items-{gid}.json')
    data = json.load(open(path, encoding='utf-8'))
    pl, plidx, src = [], {}, {}
    miss = set()
    for const, kind, place_, cost in raw:
        k = key_of(gid, const)
        if not k:
            miss.add(const)
            continue
        if kind == 1:
            cost = prices.get(const) or prices.get(re.sub(r'^ITEM_', '', const)) or prices.get('ITEM_' + const) or 0
            if not cost and k.startswith('m'):  # Gold/Silver/Crystal list TM prices by number
                num = next((n for n, mv in MACH.get(VG[gid], {}).items() if mv == int(k[1:])), None)
                cost = prices.get('TM%02d' % num, 0) if num and num < 100 else 0
        pk = tuple(place_)
        if pk not in plidx:
            plidx[pk] = len(pl)
            pl.append(list(place_))
        e = [kind, plidx[pk], cost or 0]
        lst = src.setdefault(k, [])
        if e not in lst:
            lst.append(e)
    data['src'] = src
    data['pl'] = pl
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    kinds = {1: 0, 2: 0, 3: 0}
    for v in src.values():
        for e in v:
            kinds[e[0]] += 1
    print(gid, 'items', len(src), 'shop/gift/prize', kinds, 'places', len(pl), 'unmatched', sorted(miss)[:12])
