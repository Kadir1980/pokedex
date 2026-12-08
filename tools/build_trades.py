"""In-game trades (what you give, what you get, nickname, original trainer, held item, where), from pret.

usage: python3 -I build/build_trades.py <pret clones dir> <pokeapi csv dir> <app dir>
Writes data/trades.json: {game: [[give pid, get pid, nickname EN, nickname DE, OT EN, OT DE, item id, version mask,
place EN, place DE, area index or -1, IVs or null], ...]}
Red/Blue, Yellow, Gold/Silver, Crystal, Ruby/Sapphire (with the German names), Emerald, FireRed/LeafGreen.
"""
import csv
import glob
import json
import os
import re
import sys

PRET, CSV, APP = sys.argv[1:4]


def nk(s):
    return re.sub(r'[^a-z0-9]', '', (s or '').lower().replace('é', 'e').replace('♀', 'f').replace('♂', 'm'))


def read(*p):
    with open(os.path.join(PRET, *p), encoding='utf-8', errors='replace') as f:
        return f.read()


def rows(name):
    with open(os.path.join(CSV, name + '.csv'), encoding='utf-8') as f:
        return list(csv.DictReader(f))


core = json.load(open(os.path.join(APP, 'data/core.json'), encoding='utf-8'))
items = json.load(open(os.path.join(APP, 'data/items.json'), encoding='utf-8'))
SPECIES = {nk(r[1]): r[0] for r in core['species']}
SPECIES.update({'nidoranf': 29, 'nidoranm': 32, 'mrmime': 122, 'farfetchd': 83})
ITEMS = {nk(r[1]): r[0] for r in items['i']}
ITEMS.update({'goldberry': ITEMS.get('sitrusberry'), 'bitterberry': ITEMS.get('persimberry'), 'przcureberry': ITEMS.get('cheriberry'),
              'mysteryberry': ITEMS.get('leppaberry'), 'xattack': ITEMS.get('xattack')})


def pid(const):
    return SPECIES.get(nk(re.sub(r'^SPECIES_', '', const)))


def item(const):
    k = nk(re.sub(r'^ITEM_', '', const or ''))
    return ITEMS.get(k) or 0


def title(s):
    return ' '.join(w[:1].upper() + w[1:].lower() for w in s.replace('_', ' ').split())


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


def place(region, label):
    """A map label (ROUTE_2_TRADE_HOUSE, CinnabarIsland_PokemonLab_Lounge) -> the town or route it is in."""
    words = re.sub(r'(?<=[a-z])(?=[A-Z0-9])', ' ', label).replace('_', ' ').split()
    locs = {}
    for r in region.split(','):  # Gold/Silver/Crystal and HeartGold/SoulSilver also visit Kanto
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
    t = title(' '.join(words))
    return [t, t]


def areas_of(gid):
    g = json.load(open(os.path.join(APP, f'data/game-{gid}.json'), encoding='utf-8'))
    return {nk(a): i for i, a in enumerate(g['areas'])}


def area_for(gid, en):
    return areas_of(gid).get(nk(en), -1)


out = {}

# ---- Generation 1: give, get, nickname; "used in MAP" comments
for gid, repo in (('rb', 'pokered'), ('y', 'pokeyellow')):
    lst = []
    for m in re.finditer(r'npctrade\s+(\w+),\s*(\w+),\s*\w+,\s*"([^"]+)"\s*;\s*used in (\w+)', read(repo, 'data/events/trades.asm')):
        g, r, nick, mp = m.groups()
        en, de = place('1', mp)
        lst.append([pid(g), pid(r), title(nick), title(nick), '', '', 0, 0, en, de, area_for(gid, en), None])
    out[gid] = [x for x in lst if x[0] and x[1]]

# ---- Generation 2: give, get, nickname, item, OT; the map that runs "trade NPC_TRADE_X"
for gid, repo in (('gs', 'pokegold'), ('c', 'pokecrystal')):
    used = {}
    for f in glob.glob(os.path.join(PRET, repo, 'maps/*.asm')):
        for t in re.findall(r'trade (NPC_TRADE_\w+)', open(f, encoding='utf-8', errors='replace').read()):
            used.setdefault(t, os.path.basename(f)[:-4])
    consts = re.findall(r'const (NPC_TRADE_\w+)', read(repo, 'constants/npc_trade_constants.asm'))
    lst = []
    for i, m in enumerate(re.finditer(r'npctrade\s+\w+,\s*(\w+),\s*(\w+),\s*"([^"]+)",\s*\$\w+,\s*\$\w+,\s*(\w+),\s*\d+,\s*"([^"]+)"', read(repo, 'data/events/npc_trades.asm'))):
        g, r, nick, it, ot = m.groups()
        mp = used.get(consts[i] if i < len(consts) else '', '')
        en, de = place('2,1', mp) if mp else ['', '']
        lst.append([pid(g), pid(r), title(nick), title(nick), title(ot), title(ot), item(it), 0, en, de, area_for(gid, en), None])
    out[gid] = [x for x in lst if x[0] and x[1]]


# ---- Generation 3
def gen3_entries(text):
    """Designated-initializer trades (Emerald, FireRed/LeafGreen); FireRed/LeafGreen mark version-only trades with #if."""
    res, ver = [], 0
    for line in text.split('\n'):
        s = line.strip()
        if s.startswith('#if defined(FIRERED)'):
            ver = 1
        elif s.startswith('#elif defined(LEAFGREEN)'):
            ver = 2
        elif s.startswith('#endif'):
            ver = 0
        m = re.match(r'\[(INGAME_TRADE_\w+)\]\s*=', s)
        if m:
            res.append({'k': m.group(1), 'v': ver, 'body': ''})
        elif res:
            res[-1]['body'] += s + '\n'
    out_ = []
    for e in res:
        b = e['body']
        f = lambda k: (re.search(r'\.' + k + r'\s*=\s*([^,\n]+)', b) or [None, None])[1]
        nick = re.search(r'\.nickname\s*=\s*_\("([^"]*)"\)', b)
        ot = re.search(r'\.otName\s*=\s*_\("([^"]*)"\)', b)
        ivs = re.search(r'\.ivs\s*=\s*\{([^}]*)\}', b)
        out_.append(dict(k=e['k'], v=e['v'], get=f('species'), give=f('requestedSpecies'), item=f('heldItem'), nick=nick and nick.group(1),
                         ot=ot and ot.group(1), ivs=[int(x) for x in ivs.group(1).split(',')] if ivs else None))
    return out_


for gid, repo, path in (('e', 'pokeemerald', 'src/data/trade.h'), ('frlg', 'pokefirered', 'src/data/ingame_trades.h')):
    region = '3' if gid == 'e' else '1'
    used = {}
    for f in glob.glob(os.path.join(PRET, repo, 'data/maps/*/scripts.inc')):
        for t in re.findall(r'setvar VAR_0x8008, (INGAME_TRADE_\w+)', open(f, encoding='utf-8', errors='replace').read()):
            used.setdefault(t, os.path.basename(os.path.dirname(f)))
    lst = []
    seen = set()
    for e in gen3_entries(read(repo, path)):
        mp = used.get(e['k'], '')
        en, de = place(region, mp) if mp else ['', '']
        key = (e['k'], e['v'])
        if key in seen or not e['get'] or not e['give']:
            continue
        seen.add(key)
        lst.append([pid(e['give']), pid(e['get']), title(e['nick'] or ''), title(e['nick'] or ''), title(e['ot'] or ''), title(e['ot'] or ''),
                    item(e['item']), e['v'], en, de, area_for(gid, en), e['ivs']])
    out[gid] = [x for x in lst if x[0] and x[1]]

# Ruby & Sapphire: positional table with English and German names; the maps pick trades 0-2 in this order
text = read('pokeruby', 'src/trade.c')
blk = text[text.index('gIngameTrades[]'):]
en_part = blk[blk.index('#if ENGLISH'):blk.index('#elif GERMAN')]
de_part = blk[blk.index('#elif GERMAN'):blk.index('#endif')]


def ruby(part):
    res = []
    for m in re.finditer(r'\{\s*_\("([^"]*)"\),\s*(SPECIES_\w+),\s*([\d,\s]+?),\s*(?:TRUE|FALSE),\s*\d+,\s*[\d,\s]+?,\s*0x\w+,\s*(ITEM_\w+),\s*-?\d+,\s*_\("([^"]*)"\),\s*\w+,\s*\d+,\s*(SPECIES_\w+)', part, re.S):
        nick, get, ivs, it, ot, give = m.groups()
        res.append([nick, get, [int(x) for x in ivs.replace('\n', ' ').split(',') if x.strip()], it, ot, give])
    return res


ren, rde = ruby(en_part), ruby(de_part)
maps = ['RustboroCity_House1', 'FortreeCity_House1', 'PacifidlogTown_House3']
lst = []
for i, e in enumerate(ren):
    d = rde[i] if i < len(rde) else e
    en, de = place('3', maps[i]) if i < len(maps) else ['', '']
    lst.append([pid(e[5]), pid(e[1]), title(e[0]), title(d[0]), title(e[4]), title(d[4]), item(e[3]), 0, en, de, area_for('rs', en), e[2][:6]])
out['rs'] = [x for x in lst if x[0] and x[1]]

with open(os.path.join(APP, 'data/trades.json'), 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
for k, v in out.items():
    print(k, len(v), [(x[2], x[8]) for x in v])
