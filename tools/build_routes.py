"""Route pages: who you battle on each route and where it leads, from the pret disassemblies/decompilations.

usage: python3 -I build/build_routes.py <pret clones dir> <pokeapi csv dir> <app dir>

Writes data/routes-<game>.json for the games the map data covers:
  {"a": {area index: {"t": [trainer index, ...], "c": [[target area or -1, EN, DE, direction], ...]}},
   "t": [[class EN, class DE, name EN, name DE, double battle, [[pid, level], ...]], ...]}
Trainers: Red/Blue, Yellow, Gold/Silver, Crystal, Ruby/Sapphire, Emerald, FireRed/LeafGreen (first battle only).
Connections: the same games, plus HeartGold/SoulSilver (Crystal's map), Omega Ruby/Alpha Sapphire (Emerald's)
and Let's Go (Red's), where the routes connect the same way.
German trainer classes and names come from the German Ruby files in pokeruby.
"""
import csv
import glob
import json
import os
import re
import sys

PRET, CSV, APP = sys.argv[1:4]


def nk(s):
    s = (s or '').lower().replace('é', 'e').replace('♀', 'f').replace('♂', 'm')
    return re.sub(r'[^a-z0-9]', '', s)


def read(*p):
    with open(os.path.join(PRET, *p), encoding='utf-8', errors='replace') as f:
        return f.read()


def title(s):
    s = re.sub(r'^#', 'POKé', s)  # the Gold/Silver/Crystal font draws "POKé" as one character, written # in pokecrystal
    s = re.sub(r'POKé(?=[A-Z])', lambda m: 'Poké·', s)  # POKéFAN -> Poké·FAN, capitalised below
    s = s.replace('{PKMN}', 'Pokémon ').replace('POKéMON', 'Pokémon').replace('POKé', 'Poké').replace('PKMN', 'Pokémon')
    s = re.sub(r'\s+', ' ', s).strip()
    out = []
    for w in s.split(' '):
        if w in ('&',) or w.startswith('Pokémon') or w.startswith('Poké'):
            out.append(w)
            continue
        out.append('-'.join(p[:1].upper() + p[1:].lower() for p in w.split('-')))
    out = [re.sub(r'^Poké·(\w)(\w*)', lambda m: 'Poké' + m.group(1).upper() + m.group(2).lower(), w) for w in out]
    return ' '.join(out).replace('Jr.trainer', 'Jr. Trainer').replace('Pokémon -trainer', 'Pokémon-Trainer').replace('Pokémon -', 'Pokémon-')


def csv_rows(name):
    with open(os.path.join(CSV, name + '.csv'), encoding='utf-8') as f:
        return list(csv.DictReader(f))


# ---- species names -> pid
CORE = json.load(open(os.path.join(APP, 'data/core.json'), encoding='utf-8'))
SPECIES = {nk(r[1]): r[0] for r in CORE['species']}
SPECIES.update({'nidoranf': 29, 'nidoranm': 32, 'mrmime': 122, 'farfetchd': 83, 'hooh': 250, 'mimejr': 439})


def pid_of(const):
    k = nk(re.sub(r'^SPECIES_', '', const))
    return SPECIES.get(k)


# ---- PokéAPI place names (for places without an area page)
LOC = {}  # (region, key) -> [EN, DE]
names = {}
for r in csv_rows('location_names'):
    if r['local_language_id'] in ('9', '6'):
        names.setdefault(r['location_id'], {})[r['local_language_id']] = r['name']
for r in csv_rows('locations'):
    key = re.sub(r'^(kanto|johto|hoenn|sinnoh|unova|kalos|alola|galar|paldea)-', '', r['identifier'])
    nm = names.get(r['id'], {})
    if nm.get('9'):
        LOC[(r['region_id'], nk(key))] = [nm['9'], nm.get('6') or nm['9']]


def pretty(label):
    s = re.sub(r'(?<=[a-z])(?=[A-Z0-9])|(?<=[0-9])(?=[A-Z][a-z])', ' ', label.replace('_', ' '))
    return re.sub(r'\s+', ' ', s).strip()


def place_name(region, label):
    k = nk(label)
    for cand in (k, re.sub(r'(b?\d+f|outside|inside|entrance|north|south|east|west)$', '', k)):
        if (region, cand) in LOC:
            return LOC[(region, cand)]
    p = pretty(label)
    return [p, p]


# ---- German trainer classes and names from Ruby
def ruby_names():
    en = re.findall(r'_\("([^"]*)"\)', read('pokeruby/src/data/text/trainer_class_names_en.h'))
    de = re.findall(r'_\("([^"]*)"\)', read('pokeruby/src/data/text/trainer_class_names_de.h'))
    cls_de = {}
    for a, b in zip(en, de):
        cls_de.setdefault(title(a), title(b))
    tr_de = {}
    ten = dict(re.findall(r'\[(TRAINER_\w+)\]\s*=\s*\{[^}]*?\.trainerName = _\("([^"]*)"\)', read('pokeruby/src/data/trainers_en.h'), re.S))
    tde = dict(re.findall(r'\[(TRAINER_\w+)\]\s*=\s*\{[^}]*?\.trainerName = _\("([^"]*)"\)', read('pokeruby/src/data/trainers_de.h'), re.S))
    for k, v in ten.items():
        if k in tde:
            tr_de[(k, v)] = tde[k]
    return cls_de, tr_de


CLS_DE, TR_DE = ruby_names()
# Kanto and Johto classes that Ruby does not have
CLS_DE.update({'Jr. Trainer♂': 'Jr. Trainer♂', 'Jr. Trainer♀': 'Jr. Trainer♀', 'Super Nerd': 'Supernerd', 'Cue Ball': 'Rowdy',
               'Rocket': 'Rocket', 'Team Rocket': 'Team Rocket', 'Rival1': 'Rivale', 'Rival2': 'Rivale', 'Rival3': 'Rivale', 'Rival': 'Rivale'})


CLS_ALIAS = {'Fisher': 'Fisherman', 'Blackbelt': 'Black Belt', 'Bird Keeper': 'Bird Keeper', 'Cooltrainer': 'Cooltrainer',
             'Pokémaniac': 'Poké Maniac', 'Juggler': 'Juggler', 'Sr.and Jr.': 'Sr. And Jr.'}


def tr(cls_en, name_en, double, party, const=None):
    c = title(cls_en)
    n = title(name_en)
    nd = TR_DE.get((const, name_en)) if const else None
    return [c, CLS_DE.get(c) or CLS_DE.get(CLS_ALIAS.get(c, '')) or c, n, title(nd) if nd else n, 1 if double else 0, party]


# ---------------------------------------------------------------- Generation 3
def gen3(repo, region):
    maps = {}
    for f in glob.glob(os.path.join(PRET, repo, 'data/maps/*/map.json')):
        with open(f, encoding='utf-8') as fh:
            d = json.load(fh)
        maps[d['name']] = d
    by_id = {d['id']: n for n, d in maps.items()}
    # script label -> (TRAINER_X, double?)
    scripts = {}
    files = glob.glob(os.path.join(PRET, repo, 'data/maps/*/scripts.inc')) + glob.glob(os.path.join(PRET, repo, 'data/scripts/trainers.inc'))
    for f in files:
        with open(f, encoding='utf-8', errors='replace') as fh:
            text = fh.read()
        for m in re.finditer(r'^(\w+)::.*?\n(.*?)(?=^\w+::|\Z)', text, re.S | re.M):
            b = re.search(r'trainerbattle(_\w+)?\s+(?:\d+,\s*)?(TRAINER_\w+)', m.group(2))
            if b:
                scripts[m.group(1)] = (b.group(2), (b.group(1) or '').startswith('_double') or 'double' in (b.group(1) or ''))
    tfile = 'src/data/trainers_en.h' if repo == 'pokeruby' else 'src/data/trainers.h'
    ttext = read(repo, tfile)
    trainers = {}
    for m in re.finditer(r'\[(TRAINER_\w+)\]\s*=\s*\{(.*?)\n\s*\},', ttext, re.S):
        body = m.group(2)
        cls = re.search(r'\.trainerClass = (TRAINER_CLASS_\w+)', body)
        nm = re.search(r'\.trainerName = _\("([^"]*)"\)', body)
        party = re.search(r'(?:sParty_|gTrainerParty_)(\w+)', body)
        dbl = re.search(r'\.doubleBattle = (TRUE|FALSE)', body)
        if cls and nm and party:
            trainers[m.group(1)] = (cls.group(1), nm.group(1), party.group(1), dbl and dbl.group(1) == 'TRUE')
    ptext = read(repo, 'src/data/trainer_parties.h')
    parties = {}
    for m in re.finditer(r'(?:sParty_|gTrainerParty_)(\w+)\[\]\s*=\s*\{(.*?)\n\};', ptext, re.S):
        mons = re.findall(r'\.(?:lvl|level)\s*=\s*(\d+),\s*\.species\s*=\s*(SPECIES_\w+)', m.group(2))
        parties[m.group(1)] = [[pid_of(s), int(lv)] for lv, s in mons if pid_of(s)]
    # class names
    if repo == 'pokeruby':
        enum = re.search(r'enum\s*\{\s*(TRAINER_CLASS_\w+,.*?)\};', read(repo, 'include/constants/trainers.h'), re.S)
        consts = re.findall(r'(TRAINER_CLASS_\w+)', enum.group(1)) if enum else []
        names_ = re.findall(r'_\("([^"]*)"\)', read(repo, 'src/data/text/trainer_class_names_en.h'))
        cls_name = dict(zip(consts, names_))
    else:
        cls_name = dict(re.findall(r'\[(TRAINER_CLASS_\w+)\]\s*=\s*_\("([^"]*)"\)', read(repo, 'src/data/text/trainer_class_names.h')))
    out = {}
    for name, d in maps.items():
        seen, trs = set(), []
        for o in d.get('object_events', []):
            if o.get('trainer_type', 'TRAINER_TYPE_NONE') == 'TRAINER_TYPE_NONE':
                continue
            sc = scripts.get(o.get('script'))
            if not sc or sc[0] in seen or sc[0] not in trainers:
                continue
            seen.add(sc[0])
            cls, nm, party, dbl = trainers[sc[0]]
            mons = parties.get(party, [])
            if mons:
                trs.append(tr(cls_name.get(cls, cls.replace('TRAINER_CLASS_', '')), nm, dbl or sc[1], mons, sc[0]))
        conns = []
        for c in d.get('connections') or []:
            tgt = by_id.get(c['map'])
            if tgt:
                conns.append([tgt, {'up': 'n', 'down': 's', 'left': 'w', 'right': 'e', 'dive': 'dive', 'emerge': 'emerge'}.get(c['direction'], c['direction'])])
        warps = [by_id.get(w['dest_map']) for w in d.get('warp_events') or []]
        out[name] = {'t': trs, 'c': conns, 'w': [w for w in warps if w]}
    return out, region


# ---------------------------------------------------------------- Generation 2
def gen2(repo, region):
    consts = re.findall(r'^\s*trainerclass (\w+)', read(repo, 'constants/trainer_constants.asm'), re.M)
    cls_names = re.findall(r'^\s*li "([^"]*)"', read(repo, 'data/trainers/class_names.asm'), re.M)
    cls_name = {c: (cls_names[i - 1] if 0 < i <= len(cls_names) else c) for i, c in enumerate(consts)}
    # id constants per class, in order
    ids = {}
    cur = None
    for line in read(repo, 'constants/trainer_constants.asm').split('\n'):
        m = re.match(r'\s*trainerclass (\w+)', line)
        if m:
            cur = m.group(1)
            ids[cur] = []
            continue
        m = re.match(r'\s*const (\w+)', line)
        if m and cur:
            ids[cur].append(m.group(1))
    # parties: "; CLASS (n)" then db "NAME@", TYPE then db level, species ... until db -1
    parties = {}
    cur = None
    for line in read(repo, 'data/trainers/parties.asm').split('\n'):
        m = re.match(r'\s*;\s*(\w+)\s*\((\d+)\)', line)
        if m:
            cur = [m.group(1), int(m.group(2)), None, []]
            parties[(cur[0], cur[1])] = cur
            continue
        if cur is None:
            continue
        m = re.match(r'\s*db "([^"@]*)@?"', line)
        if m and cur[2] is None:
            cur[2] = m.group(1)
            continue
        m = re.match(r'\s*db\s+(\d+),\s*(\w+)', line)
        if m and cur[2] is not None:
            p = pid_of(m.group(2))
            if p:
                cur[3].append([p, int(m.group(1))])
    maps, conns = {}, {}
    for f in glob.glob(os.path.join(PRET, repo, 'maps/*.asm')):
        label = os.path.basename(f)[:-4]
        with open(f, encoding='utf-8', errors='replace') as fh:
            text = fh.read()
        heads = dict(re.findall(r'^(\w+):\s*\n\s*trainer (\w+, \w+)', text, re.M))
        trs, seen = [], set()
        for m in re.finditer(r'object_event[^\n]*OBJECTTYPE_TRAINER,\s*\d+,\s*(\w+)', text):
            h = heads.get(m.group(1))
            if not h or h in seen:
                continue
            seen.add(h)
            cls, tid = [x.strip() for x in h.split(',')]
            try:
                n = ids.get(cls, []).index(tid) + 1
            except ValueError:
                continue
            p = parties.get((cls, n))
            if p and p[3]:
                trs.append(tr(cls_name.get(cls, cls), p[2] or '', False, p[3]))
        warps = re.findall(r'warp_event\s+\d+,\s*\d+,\s*(\w+)', text)
        maps[label] = {'t': trs, 'c': [], 'w': warps}
    cur = None
    for line in read(repo, 'data/maps/attributes.asm').split('\n'):
        m = re.match(r'\s*map_attributes (\w+),', line)
        if m:
            cur = m.group(1)
            continue
        m = re.match(r'\s*connection (\w+), (\w+),', line)
        if m and cur:
            conns.setdefault(cur, []).append([m.group(2), m.group(1)[0]])
    for k, v in conns.items():
        maps.setdefault(k, {'t': [], 'c': [], 'w': []})['c'] = v
    return resolve_warps(maps), region


# ---------------------------------------------------------------- Generation 1
def gen1(repo, region):
    consts = re.findall(r'^\s*trainer_const (\w+)', read(repo, 'constants/trainer_constants.asm'), re.M)  # NOBODY first
    names_ = re.findall(r'^\s*li "([^"]*)"', read(repo, 'data/trainers/names.asm'), re.M)
    cls_name = {c: names_[i - 1] for i, c in enumerate(consts) if 0 < i <= len(names_)}
    order = re.findall(r'^\s*dw (\w+)Data', read(repo, 'data/trainers/parties.asm'), re.M)
    parties, cur = {}, None
    for line in read(repo, 'data/trainers/parties.asm').split('\n'):
        m = re.match(r'^(\w+)Data:', line)
        if m:
            cur = m.group(1)
            parties[cur] = []
            continue
        m = re.match(r'\s*db (.*)', line)
        if not m or cur is None:
            continue
        vals = [v.strip() for v in m.group(1).split(';')[0].split(',') if v.strip()]
        if not vals:
            continue
        if vals[0] == '$FF':
            pairs = vals[1:]
            mons = [[pid_of(pairs[i + 1]), int(pairs[i])] for i in range(0, len(pairs) - 1, 2) if pairs[i] != '0' and pid_of(pairs[i + 1])]
        else:
            lv = int(vals[0]) if vals[0].isdigit() else 0
            mons = [[pid_of(s), lv] for s in vals[1:] if s != '0' and pid_of(s)]
        parties[cur].append(mons)
    data_of = dict(zip(consts[1:], order))  # trainer const -> XData label
    maps = {}
    for f in glob.glob(os.path.join(PRET, repo, 'data/maps/objects/*.asm')):
        label = os.path.basename(f)[:-4]
        with open(f, encoding='utf-8', errors='replace') as fh:
            text = fh.read()
        trs, seen = [], set()
        for m in re.finditer(r'object_event[^\n]*?,\s*OPP_(\w+),\s*(\d+)', text):
            cls, n = m.group(1), int(m.group(2))
            if (cls, n) in seen:
                continue
            seen.add((cls, n))
            lst = parties.get(data_of.get(cls, ''), [])
            if 0 < n <= len(lst) and lst[n - 1]:
                trs.append(tr(cls_name.get(cls, cls), '', False, lst[n - 1]))
        warps = [w for w in re.findall(r'warp_event\s+\d+,\s*\d+,\s*(\w+)', text) if w != 'LAST_MAP']
        maps[label] = {'t': trs, 'c': [], 'w': warps}
    for f in glob.glob(os.path.join(PRET, repo, 'data/maps/headers/*.asm')):
        with open(f, encoding='utf-8', errors='replace') as fh:
            text = fh.read()
        m = re.search(r'map_header (\w+),', text)
        if not m:
            continue
        c = [[t, d[0]] for d, t in re.findall(r'connection (\w+), (\w+),', text)]
        maps.setdefault(m.group(1), {'t': [], 'c': [], 'w': []})['c'] = c
    return resolve_warps(maps), region


def resolve_warps(maps):
    """Warps name map constants (UNION_CAVE_1F): turn them into labels, and walk through gates."""
    lab = {nk(k): k for k in maps}
    for k, d in maps.items():
        out = []
        for w in d['w']:
            t = lab.get(nk(w))
            if not t or t == k:
                continue
            if 'Gate' in t:  # one step through a gate house to what lies behind it
                for w2 in maps[t]['w']:
                    t2 = lab.get(nk(w2))
                    if t2 and t2 != k and 'Gate' not in t2:
                        out.append(t2)
            else:
                out.append(t)
        d['w'] = out
    return maps


# ---------------------------------------------------------------- per game
SOURCES = {
    'rb': ('pokered', gen1, '1', True), 'y': ('pokeyellow', gen1, '1', True), 'lgpe': ('pokered', gen1, '1', False),
    'gs': ('pokegold', gen2, '2', True), 'c': ('pokecrystal', gen2, '2', True), 'hgss': ('pokecrystal', gen2, '2', False),
    'rs': ('pokeruby', gen3, '3', True), 'e': ('pokeemerald', gen3, '3', True), 'oras': ('pokeemerald', gen3, '3', False),
    'frlg': ('pokefirered', gen3, '1', True),
}
cache = {}
for gid, (repo, fn, region, with_tr) in SOURCES.items():
    if repo not in cache:
        cache[repo] = fn(repo, region)[0]
    maps = cache[repo]
    game = json.load(open(os.path.join(APP, f'data/game-{gid}.json'), encoding='utf-8'))
    areas = game['areas']
    exact = {}
    base = {}
    for i, a in enumerate(areas):
        exact.setdefault(nk(a), []).append(i)
        base.setdefault(nk(re.sub(r'\s*\(.*\)\s*$', '', a)), []).append(i)

    def area_of(label):
        k = nk(label)
        return exact.get(k) or base.get(k) or []

    tlist, tidx, out = [], {}, {}
    for label, d in maps.items():
        ais = area_of(label)
        if not ais:
            continue
        trs = []
        if with_tr:
            for t in d['t']:
                key = json.dumps(t, ensure_ascii=False)
                if key not in tidx:
                    tidx[key] = len(tlist)
                    tlist.append(t)
                trs.append(tidx[key])
        cs, seen = [], set()
        for tgt, dr in d['c'] + [[w, 'in'] for w in d['w']]:
            ta = area_of(tgt)
            if dr == 'in' and not ta:  # houses, Pokémon Centers and gates: not worth a line
                continue
            k = (ta[0] if ta else tgt, dr)
            if k in seen or (ta and set(ta) & set(ais)):
                continue
            seen.add(k)
            en, de = place_name(region, tgt)
            cs.append([ta[0] if ta else -1, en, de, dr])
        for i in ais:
            e = out.setdefault(str(i), {'t': [], 'c': []})
            e['t'] += [x for x in trs if x not in e['t']]
            e['c'] += [x for x in cs if x not in e['c']]
    out = {k: {kk: vv for kk, vv in v.items() if vv} for k, v in out.items() if v['t'] or v['c']}
    res = {'a': out, 't': tlist}
    with open(os.path.join(APP, f'data/routes-{gid}.json'), 'w', encoding='utf-8') as f:
        json.dump(res, f, ensure_ascii=False, separators=(',', ':'))
    print(gid, 'areas with data', len(out), 'of', len(areas), 'trainers', len(tlist))
