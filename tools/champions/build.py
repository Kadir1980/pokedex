#!/usr/bin/env python3
"""Build data/champions.json for the app's Pokémon Champions page.

Sources (all public; fetched fresh on every run):
  * Pokémon Showdown (github.com/smogon/pokemon-showdown, MIT licence): the current regulation
    and its rules (config/formats.ts), and the usable Pokémon, Mega Evolutions, items, moves and
    abilities (data/mods/champions on top of the base data).
  * Smogon's monthly usage statistics of the Showdown ladder, as converted by pkmn
    (github.com/pkmn/smogon): the most used Pokémon and their builds.
  * Season dates: Bulbapedia's list of ranked seasons (MediaWiki API), with Serebii's season
    pages as a fallback, merged with the dates already in the file. Dates are never removed.

Whatever changes between runs (new Pokémon, Megas, items, moves, abilities, changed move numbers,
a new regulation) goes into the update history with the date it was first seen, so the file
keeps its own record. Run it as often as you like: nothing changes when the sources don't.

  python3 -I tools/champions/build.py [--out data/champions.json]
  python3 -I tools/champions/build.py --history <pokemon-showdown clone>   # rebuild the history

Only the standard library is used, so it runs anywhere Python 3.9+ does (GitHub Actions included).
"""
import argparse
import datetime as dt
import hashlib
import json
import os
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request

PS_RAW = 'https://raw.githubusercontent.com/smogon/pokemon-showdown/master/'
PKMN_RAW = 'https://raw.githubusercontent.com/pkmn/smogon/main/'
BULBA_API = ('https://bulbapedia.bulbagarden.net/w/api.php?action=parse&format=json&formatversion=2'
             '&prop=wikitext&page=' + urllib.parse.quote('Ranked Battles Seasons in Pokémon Champions'))
SEREBII_SEASON = 'https://www.serebii.net/pokemonchampions/rankedbattle/seasonm-{n}.shtml'
UA = 'pokedex-pwa-champions-data/1.0 (+https://github.com/Kadir1980/pokedex)'

# What was known when this script was written (December 2026). Later runs add to it.
SEED_REGS = [
    # regulation, start (UTC), end (UTC), game version that brought it
    ('M-A', '2026-04-08T02:00Z', '2026-06-17T01:59Z', '1.0.0'),
    ('M-B', '2026-06-17T02:00Z', '2026-09-09T01:59Z', '1.1.0'),
    ('M-C', '2026-09-09T02:00Z', '2026-12-02T01:59Z', '1.2.0'),
    ('M-D', '2026-12-02T02:00Z', '2027-03-03T01:59Z', '1.3.0'),
]
SEED_SEASONS = [
    ('M-1', 'M-A', '2026-04-08T02:00Z', '2026-05-13T01:59Z'),
    ('M-2', 'M-A', '2026-05-13T02:00Z', '2026-06-17T01:59Z'),
    ('M-3', 'M-B', '2026-06-17T02:00Z', '2026-07-08T01:59Z'),
    ('M-4', 'M-B', '2026-07-08T02:00Z', '2026-08-05T01:59Z'),
    ('M-5', 'M-B', '2026-08-05T02:00Z', '2026-09-09T01:59Z'),
    ('M-6', 'M-C', '2026-09-09T02:00Z', '2026-10-07T01:59Z'),
    ('M-7', 'M-C', '2026-10-07T02:00Z', '2026-11-04T01:59Z'),
    ('M-8', 'M-C', '2026-11-04T02:00Z', '2026-12-02T01:59Z'),
    ('M-9', 'M-D', '2026-12-02T02:00Z', '2027-01-06T01:59Z'),
]
# Showdown commits that mark each regulation, for --history (the state just before the next one)
HISTORY_REFS = [('M-A', '665f507^'), ('M-B', '812501e^'), ('M-C', '273d6e7^'), ('M-D', 'HEAD')]

META_FORMATS = {  # our key -> (pkmn stats file, Smogon format prefix)
    'vgc': ('gen9championsvgc2026', 'gen9championsvgc'),
    'bss': ('gen9championsbattlestadiumsingles', 'gen9championsbss'),
}
META_TOP = 40
MOVE_FIELDS = ('basePower', 'accuracy', 'pp', 'priority', 'type', 'category', 'chance')


def log(*a):
    print(*a, file=sys.stderr)


# ---------------------------------------------------------------- fetching

def http(url, timeout=60):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Encoding': 'identity'})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        raw = r.read()
    try:
        return raw.decode('utf-8')
    except UnicodeDecodeError:  # some sites (Serebii) still serve Windows-1252
        return raw.decode('cp1252', errors='replace')


class Showdown:
    """Files of the Showdown repository: from GitHub, or from a local clone at a given commit."""

    def __init__(self, repo=None, ref='HEAD'):
        self.repo, self.ref, self.cache = repo, ref, {}

    def get(self, path):
        if path not in self.cache:
            if self.repo:
                out = subprocess.run(['git', '-C', self.repo, 'show', f'{self.ref}:{path}'],
                                     capture_output=True, check=True)
                self.cache[path] = out.stdout.decode('utf-8')
            else:
                self.cache[path] = http(PS_RAW + path)
        return self.cache[path]


# ---------------------------------------------------------------- reading Showdown's TypeScript tables

TOKEN = re.compile(r'''\s*(?:(?P<s>"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|(?P<n>-?\d+(?:\.\d+)?)|(?P<i>[A-Za-z_$][\w$]*)|(?P<p>[{}\[\]:,]))''')


def js_value(text):
    """Parse a JavaScript literal made of objects, arrays, strings, numbers and constants."""
    toks, pos = [], 0
    while True:
        m = TOKEN.match(text, pos)
        if not m:
            if text[pos:].strip():
                raise ValueError('not a literal: ' + text[pos:pos + 40])
            break
        pos = m.end()
        kind = m.lastgroup
        toks.append((kind, m.group(kind)))
    i = 0

    def val():
        nonlocal i
        kind, tok = toks[i]
        i += 1
        if kind == 's':
            return json.loads('"' + tok[1:-1].replace('\\\'', '\'').replace('"', '\\"') + '"') if tok[0] != '"' else json.loads(tok)
        if kind == 'n':
            return float(tok) if '.' in tok else int(tok)
        if kind == 'i':
            return {'true': True, 'false': False, 'null': None, 'undefined': None}.get(tok, tok)
        if tok == '[':
            out = []
            while toks[i][1] != ']':
                out.append(val())
                if toks[i][1] == ',':
                    i += 1
            i += 1
            return out
        if tok == '{':
            out = {}
            while toks[i][1] != '}':
                k = val()
                if toks[i][1] != ':':
                    raise ValueError('object without value')
                i += 1
                out[str(k)] = val()
                if toks[i][1] == ',':
                    i += 1
            i += 1
            return out
        raise ValueError('unexpected ' + tok)

    v = val()
    if i != len(toks):
        raise ValueError('trailing tokens')
    return v


FIELD = re.compile(r'^\t\t(?:"([^"]+)"|([A-Za-z_$][\w$]*)): (.*)$')


def entry_fields(lines):
    """The simple fields of one table entry (methods and anything unparseable are skipped)."""
    out, i = {}, 0
    while i < len(lines):
        line = lines[i]
        m = FIELD.match(line)
        if not m:
            i += 1
            continue
        key, rest = m.group(1) or m.group(2), m.group(3).rstrip()
        if rest.endswith(('{', '[', '(')) and not rest.endswith(('{}', '[]')):
            # a value spread over several lines: up to the line that closes it at this depth
            j = i + 1
            while j < len(lines) and not re.match(r'^\t\t[}\])]', lines[j]):
                j += 1
            text = rest + '\n' + '\n'.join(lines[i + 1:j]) + '\n' + (lines[j].strip().rstrip(',') if j < len(lines) else '')
            i = j + 1
        else:
            text = rest.rstrip(',')
            i += 1
        try:
            out[key] = js_value(text)
        except (ValueError, IndexError, json.JSONDecodeError):
            pass
    return out


def ts_table(text):
    """{id: fields} for an `export const X = { id: {...}, ... };` data table."""
    out, cur, body = {}, None, []
    for line in text.split('\n'):
        if cur is None:
            m = re.match(r'^\t(?:"([^"]+)"|([A-Za-z0-9_$]+)): \{(.*)$', line)
            if not m:
                continue
            key, tail = m.group(1) or m.group(2), m.group(3).strip()
            if tail.endswith('},') or tail == '},' or tail.endswith('}'):  # one-line entry
                try:
                    out[key] = js_value('{' + tail.rstrip(','))
                except (ValueError, IndexError, json.JSONDecodeError):
                    out[key] = {}
                continue
            cur, body = key, []
        elif re.match(r'^\t\},?\s*$', line):
            out[cur] = entry_fields(body)
            cur = None
        else:
            body.append(line)
    return out


def to_id(s):
    return re.sub(r'[^a-z0-9]', '', str(s).lower())


# ---------------------------------------------------------------- the state of the game at one commit

def reg_of(fmt_name):
    m = re.search(r'Reg ([A-Z]-[A-Z])\b', fmt_name)
    return m.group(1) if m else None


def champion_formats(text):
    """Champions VGC/BSS formats in config/formats.ts: name -> {ruleset, banlist, hidden}."""
    out = {}
    for m in re.finditer(r'name: "(\[Gen 9 Champions\] (?:VGC \d{4}|BSS) Reg [A-Z]-[A-Z])"', text):
        name = m.group(1)
        end = text.find('\n\t},', m.end())
        block = text[m.end():end if end > 0 else m.end() + 3000]
        f = {'hidden': 'searchShow: false' in block}
        for key in ('ruleset', 'banlist'):
            b = re.search(key + r': \[(.*?)\]', block, re.S)
            f[key] = re.findall(r"'((?:[^'\\]|\\.)*)'|\"([^\"]*)\"", b.group(1)) if b else []
            f[key] = [(x or y).replace("\\'", "'") for x, y in f[key]]
        out[name] = f
    return out


def current_reg(formats):
    """The newest Champions regulation Showdown offers, with its VGC and BSS formats."""
    best = None
    for name, f in formats.items():
        if '(Bo3)' in name:
            continue
        reg = reg_of(name)
        if best is None or reg > best[0]:
            best = (reg, reg)
    if not best:
        raise SystemExit('no Champions regulation found in config/formats.ts')
    reg = best[1]
    vgc = next((n for n in formats if reg_of(n) == reg and 'VGC' in n and '(Bo3)' not in n), None)
    bss = next((n for n in formats if reg_of(n) == reg and 'BSS' in n), None)
    return reg, vgc, bss


def snapshot(sd):
    """Everything usable in the game at the commit `sd` points to."""
    formats = champion_formats(sd.get('config/formats.ts'))
    reg, vgc, bss = current_reg(formats)
    bans = set()
    for n in (vgc, bss):
        if n:
            bans |= {to_id(x) for x in formats[n]['banlist']}
    rules = formats[vgc]['ruleset'] if vgc else []

    dex = ts_table(sd.get('data/pokedex.ts'))
    fd = ts_table(sd.get('data/mods/champions/formats-data.ts'))
    items_base = ts_table(sd.get('data/items.ts'))
    items_mod = ts_table(sd.get('data/mods/champions/items.ts'))
    moves_base = ts_table(sd.get('data/moves.ts'))
    moves_mod = ts_table(sd.get('data/mods/champions/moves.ts'))
    abil_base = ts_table(sd.get('data/abilities.ts'))
    try:
        abil_mod = ts_table(sd.get('data/mods/champions/abilities.ts'))
    except subprocess.CalledProcessError:
        abil_mod = {}
    try:
        learn_raw = ts_table(sd.get('data/mods/champions/learnsets.ts'))
    except Exception:  # older commits (history) may not have one
        learn_raw = {}

    def eff(base, mod, k, field):
        if k in mod and field in mod[k]:
            return mod[k][field]
        return base.get(k, {}).get(field)

    def usable(base, mod, k):  # in the base data, or a Champions-only entry with a name of its own
        return (k in base or 'name' in mod.get(k, {})) and not eff(base, mod, k, 'isNonstandard')

    items = {k for k in set(items_base) | set(items_mod) if usable(items_base, items_mod, k) and k not in bans}
    items_base = {**{k: v for k, v in items_mod.items() if 'name' in v}, **items_base}
    moves = {k for k in moves_base if usable(moves_base, moves_mod, k)
             and not moves_base[k].get('isMax') and not moves_base[k].get('isZ')
             and not str(moves_base[k].get('name', '')).startswith(('G-Max ', 'Max '))}
    abilities = {k for k in abil_base if usable(abil_base, abil_mod, k) and k != 'noability'}

    pokemon, megas = set(), set()
    for k, f in fd.items():
        if f.get('isNonstandard') or f.get('tier') == 'Illegal' or k not in dex:
            continue
        d = dex[k]
        if str(d.get('forme', '')).startswith('Mega') or k.endswith('mega'):
            megas.add(k)
            continue
        if d.get('battleOnly') or 'Mythical' in (d.get('tags') or []) or 'Restricted Legendary' in (d.get('tags') or []):
            continue
        if k in bans or to_id(d.get('baseSpecies', '')) + to_id(d.get('forme', '')) in bans:
            continue
        pokemon.add(k)
    # a Mega counts when its Pokémon isn't banned and its Mega Stone is in the game
    megas = {k for k in megas
             if to_id(dex[k].get('baseSpecies', '')) not in bans and k not in bans
             and (not dex[k].get('requiredItem') or to_id(dex[k]['requiredItem']) in items)}

    def move_numbers(k):
        out = {}
        for fld in MOVE_FIELDS:
            if fld == 'chance':
                sec = eff(moves_base, moves_mod, k, 'secondary')
                if isinstance(sec, dict) and sec.get('chance'):
                    out['chance'] = sec['chance']
            else:
                v = eff(moves_base, moves_mod, k, fld)
                if v is not None:
                    out[fld] = v
        return out

    # what each usable Pokémon can learn: its own list, else the one of the form it comes from
    learn = {}
    for k in pokemon:
        src = next((c for c in (k, to_id(dex[k].get('changesFrom', '')), to_id(dex[k].get('baseSpecies', '')))
                    if c and isinstance((learn_raw.get(c) or {}).get('learnset'), dict)), None)
        learn[k] = sorted(m for m in learn_raw[src]['learnset'] if m in moves) if src else []

    return {
        'reg': reg, 'vgc': vgc, 'bss': bss, 'rules': rules, 'bans': sorted(bans), 'learn': learn,
        'pokemon': pokemon, 'megas': megas, 'items': items, 'moves': moves, 'abilities': abilities,
        'movenums': {k: move_numbers(k) for k in moves},
        'sv_movenums': {k: {f: (moves_base[k].get('secondary') or {}).get('chance') if f == 'chance' else moves_base[k].get(f)
                            for f in MOVE_FIELDS} for k in moves_mod if k in moves_base and k in moves},
        'dex': dex, 'items_base': items_base, 'moves_base': moves_base, 'abil_base': abil_base,
    }


def text_table(sd, path):
    try:
        return ts_table(sd.get(path))
    except Exception as e:  # descriptions are a nice-to-have
        log('no descriptions from', path, e)
        return {}


# ---------------------------------------------------------------- comparing two states

def diff(a, b):
    """What changed from state a to state b."""
    out = {'add': {}, 'rem': {}, 'chg': []}
    for kind in ('pokemon', 'megas', 'items', 'moves', 'abilities'):
        add, rem = sorted(b[kind] - a[kind]), sorted(a[kind] - b[kind])
        if add:
            out['add'][kind] = add
        if rem:
            out['rem'][kind] = rem
    for k in sorted(a['moves'] & b['moves']):
        x, y = a['movenums'].get(k, {}), b['movenums'].get(k, {})
        for f in MOVE_FIELDS:
            if x.get(f) != y.get(f) and (x.get(f) is not None or y.get(f) is not None):
                out['chg'].append({'move': k, 'f': f, 'a': x.get(f), 'b': y.get(f)})
    return out


def empty(d):
    return not d['add'] and not d['rem'] and not d['chg']


def game_version(today):
    """The game version of a new regulation, from Showdown's recent commit messages ('Implement Champions v1.3.0 data')."""
    since = (today - dt.timedelta(days=21)).strftime('%Y-%m-%dT%H:%M:%SZ')
    url = ('https://api.github.com/repos/smogon/pokemon-showdown/commits?per_page=50&path=data/mods/champions&since=' + since)
    try:
        for c in json.loads(http(url, 30)):
            msg = c.get('commit', {}).get('message', '').split('\n')[0]
            m = re.search(r'Champions\b.*?\bv?(\d+\.\d+\.\d+)\b', msg)
            if m:
                return m.group(1)
    except Exception as e:
        log('no game version from GitHub:', e)
    return None


# ---------------------------------------------------------------- season dates

MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september',
          'october', 'november', 'december']
DATE = re.compile(r'(January|February|March|April|May|June|July|August|September|October|November|December)'
                  r'\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})(?:[^0-9]{0,40}?(\d{1,2}):(\d{2})\s*UTC)?', re.I)


def iso(y, mo, d, h=None, mi=None, end=False):
    if h is None:
        h, mi = (1, 59) if end else (2, 0)
    return f'{int(y):04d}-{int(mo):02d}-{int(d):02d}T{int(h):02d}:{int(mi):02d}Z'


def seasons_from_bulbapedia():
    for attempt in range(3):  # the wiki sometimes turns automated requests away for a moment
        try:
            wt = json.loads(http(BULBA_API, 30))['parse']['wikitext']
            break
        except Exception:
            if attempt == 2:
                raise
            time.sleep(20 * (attempt + 1))
    out = []
    parts = re.split(r'(?=Season M-\d+)', wt)
    for p in parts:
        m = re.match(r'Season M-(\d+)', p)
        if not m:
            continue
        reg = re.search(r'Regulation Set M-([A-Z])', p)
        dates = DATE.findall(p[:1500])
        if not reg or len(dates) < 2:
            if len(p) > 60:  # not just a name in passing: worth a look in the log
                log(f'bulbapedia: no dates for M-{m.group(1)}:', re.sub(r'\s+', ' ', p[:300]))
            continue
        (m1, d1, y1, h1, n1), (m2, d2, y2, h2, n2) = dates[0], dates[1]
        start = iso(y1, MONTHS.index(m1.lower()) + 1, d1, h1 or None, n1 or None)
        end = iso(y2, MONTHS.index(m2.lower()) + 1, d2, h2 or None, n2 or None, end=True)
        if sane(start, end):
            out.append({'id': f'M-{m.group(1)}', 'reg': f'M-{reg.group(1)}', 'start': start, 'end': end, 'src': 'bulbapedia'})
    return out


def sane(start, end):
    """Seasons have run for three to seven weeks; anything far outside that is a misread."""
    a = dt.datetime.strptime(start, '%Y-%m-%dT%H:%MZ')
    b = dt.datetime.strptime(end, '%Y-%m-%dT%H:%MZ')
    return dt.timedelta(days=10) <= b - a <= dt.timedelta(days=75)


def season_from_serebii(n):
    html = http(SEREBII_SEASON.format(n=n), 30)
    reg = re.search(r'Regulation M-([A-Z])', html)
    m = re.search(DATE.pattern + r'\s*-\s*' + DATE.pattern, re.sub(r'<[^>]+>', ' ', html), re.I)
    if not reg or not m:
        return None
    g = m.groups()
    start = iso(g[2], MONTHS.index(g[0].lower()) + 1, g[1])
    end = iso(g[7], MONTHS.index(g[5].lower()) + 1, g[6], end=True)
    return {'id': f'M-{n}', 'reg': f'M-{reg.group(1)}', 'start': start, 'end': end, 'src': 'serebii'} if sane(start, end) else None


def merge_schedule(old):
    regs = {r['id']: r for r in (old or {}).get('regs', [])}
    for rid, s, e, ver in SEED_REGS:
        regs.setdefault(rid, {'id': rid, 'start': s, 'end': e, 'ver': ver})
    seasons = {s['id']: s for s in (old or {}).get('seasons', [])}
    for sid, rid, s, e in SEED_SEASONS:
        seasons.setdefault(sid, {'id': sid, 'reg': rid, 'start': s, 'end': e})
    found = []
    try:
        found = seasons_from_bulbapedia()
        log(f'bulbapedia: {len(found)} seasons:', ', '.join(f"{x['id']} {x['reg']} {x['start']}–{x['end']}" for x in found))
    except Exception as e:
        log('bulbapedia unavailable:', e)
    if not found:
        last = max(int(k.split('-')[1]) for k in seasons)
        for n in (last, last + 1, last + 2):  # the last known one too, as a check that the page still reads right
            try:
                s = season_from_serebii(n)
            except Exception as e:
                log(f'serebii M-{n} unavailable:', e)
                break
            log(f'serebii M-{n}:', s or 'no dates on the page')
            if not s:
                break
            if n > last:
                found.append(s)
    for s in found:
        # new seasons are added; dates found earlier may be corrected by the wiki, the seed dates stay
        old_s = seasons.get(s['id'])
        if old_s is None or (old_s.get('src') and (old_s.get('src') == 'serebii' or s['src'] == 'bulbapedia')):
            seasons[s['id']] = s
    for s in seasons.values():  # a regulation we had no dates for starts with its first season
        r = regs.setdefault(s['reg'], {'id': s['reg'], 'start': s['start']})
        if s['start'] < r.get('start', '9'):
            r['start'] = s['start']
    order = lambda x: (len(x['id']), x['id'])
    return {'regs': sorted(regs.values(), key=order), 'seasons': sorted(seasons.values(), key=lambda x: int(x['id'].split('-')[1]))}


# ---------------------------------------------------------------- meta builds from usage statistics

def meta(raw=None):
    """The most used Pokémon per format for the page; `raw` collects the full statistics for the game file."""
    latest = json.loads(http(PKMN_RAW + 'smogon/latest.json'))
    out = {}
    for key, (file, prefix) in META_FORMATS.items():
        try:
            d = json.loads(http(PKMN_RAW + f'data/stats/{file}.json', 120))
        except Exception as e:
            log('no stats for', key, e)
            continue
        # which Smogon format and month the file was made from: the one with this many battles
        fmt, month = None, None
        for name, v in latest.items():
            if not name.startswith(prefix):
                continue
            pairs = v if isinstance(v[0], list) else [v]
            for mon, n in pairs:
                if n == d['battles']:
                    fmt, month = name, mon
        reg = None
        if fmt:
            m = re.search(r'reg(m[a-z])', fmt)
            reg = (m.group(1)[0] + '-' + m.group(1)[1]).upper() if m else None
        pct = lambda x: round(x * 100, 1)
        top = sorted(d['pokemon'].items(), key=lambda kv: -kv[1]['usage']['weighted'])[:META_TOP]
        mons = []
        for name, p in top:
            first = lambda dd, n: [[k, pct(v)] for k, v in sorted(dd.items(), key=lambda kv: -kv[1])[:n] if k != 'Nothing' and v >= 0.005]
            sp = []
            for k, v in sorted(p.get('spreads', {}).items(), key=lambda kv: -kv[1])[:4]:
                nat, _, pts = k.partition(':')
                sp.append([nat, pts, pct(v)])
            mons.append({'n': name, 'u': pct(p['usage']['weighted']), 'ab': first(p.get('abilities', {}), 3),
                         'it': first(p.get('items', {}), 5), 'mv': first(p.get('moves', {}), 8), 'sp': sp,
                         'tm': first(p.get('teammates', {}), 6)})
        out[key] = {'fmt': fmt, 'reg': reg, 'month': month, 'battles': d['battles'], 'top': mons}
        if raw is not None:
            raw[key] = {'reg': reg, 'month': month, 'battles': d['battles'], 'pokemon': d['pokemon']}
        log(f'meta {key}: {fmt} {month} {d["battles"]} battles')
    return out


# ---------------------------------------------------------------- team sheets from Showdown replays

REPLAY = 'https://replay.pokemonshowdown.com/'
NATURES = ['Adamant', 'Bashful', 'Bold', 'Brave', 'Calm', 'Careful', 'Docile', 'Gentle', 'Hardy', 'Hasty', 'Impish',
           'Jolly', 'Lax', 'Lonely', 'Mild', 'Modest', 'Naive', 'Naughty', 'Quiet', 'Quirky', 'Rash', 'Relaxed',
           'Sassy', 'Serious', 'Timid']
HARVEST_EVERY = dt.timedelta(hours=20)  # once a day is plenty, and kind to the replay server
HARVEST_MAX = 70                        # replays read per run
KEEP_DAYS = 45


def unpack_team(buf, now):
    """A team in Showdown's packed format (as shown with open team sheets) as plain sets."""
    dex, ib, mb, ab = now['dex'], now['items_base'], now['moves_base'], now['abil_base']
    sets = []
    for chunk in buf.split(']'):
        f = chunk.split('|')
        if len(f) < 6:
            continue
        name, species, item, ability, moves, nature = f[:6]
        d = dex.get(to_id(species)) or dex.get(to_id(name))
        if not d:
            continue
        if ability in ('', '0', '1', 'H', 'S'):
            abil = (d.get('abilities') or {}).get(ability or '0', '')
        else:
            abil = ab.get(to_id(ability), {}).get('name', '')
        sets.append({'s': d['name'], 'i': ib.get(to_id(item), {}).get('name', '') if item else '', 'a': abil,
                     'n': next((n for n in NATURES if n.lower() == nature.lower()), ''),
                     'm': [mb[to_id(x)]['name'] for x in moves.split(',') if to_id(x) in mb]})
    return sets if len(sets) >= 4 else []


def sheets_from_log(log_text, now):
    """(side, player, rating, team) for every open team sheet in a battle log."""
    players, teams = {}, {}
    for line in log_text.split('\n'):
        if line.startswith('|player|'):
            f = line.split('|')
            if len(f) >= 4 and f[3]:
                players[f[2]] = (f[3], int(f[5]) if len(f) > 5 and f[5].isdigit() else 0)
        elif line.startswith('|showteam|'):
            f = line.split('|', 3)
            if len(f) == 4:
                teams[f[2]] = unpack_team(f[3], now)
    return [(side, *players.get(side, ('', 0)), team) for side, team in teams.items() if team]


def harvest(now, path, today):
    """Read new high-rated Champions Doubles replays and keep their open team sheets."""
    st = {'last': '', 'seen': {}, 'sheets': []}
    if os.path.exists(path):
        with open(path, encoding='utf-8') as fh:
            st = json.load(fh)
    reg = now['reg'].replace('-', '').lower()
    st['sheets'] = [x for x in st['sheets'] if x.get('reg') == now['reg']
                    and today.timestamp() - x['t'] < KEEP_DAYS * 86400]
    if st['last'] and today - dt.datetime.fromisoformat(st['last']) < HARVEST_EVERY:
        return st, False
    fmts = [f'gen9championsvgc2026reg{reg}bo3', f'gen9championsvgc2026reg{reg}']
    cands, reached = {}, False
    for fmt in fmts:
        try:
            top = json.loads(http(f'{REPLAY}search.json?format={fmt}&sort=rating', 30))
            floor = max(1050, min((r.get('rating') or 0) for r in top) - 60) if top else 1050
            recent = json.loads(http(f'{REPLAY}search.json?format={fmt}', 30))
            if recent:
                recent += json.loads(http(f"{REPLAY}search.json?format={fmt}&before={recent[-1]['uploadtime']}", 30))
        except Exception as e:
            log('replay search unavailable for', fmt, e)
            continue
        reached = True
        for r in top + [x for x in recent if (x.get('rating') or 0) >= floor]:
            if r['id'] in st['seen'] or r.get('private') or any('bot' in p.lower() for p in r.get('players', [])):
                continue
            cands[r['id']] = r
    if not reached:
        return st, False
    picked = sorted(cands.values(), key=lambda r: -(r.get('rating') or 0))[:HARVEST_MAX]
    added = 0
    for r in picked:
        try:
            rep = json.loads(http(f"{REPLAY}{r['id']}.json", 30))
        except Exception as e:
            log('replay unavailable:', r['id'], e)
            continue
        finally:
            time.sleep(0.7)
        st['seen'][r['id']] = r['uploadtime']
        for side, player, rating, team in sheets_from_log(rep.get('log', ''), now):
            sig = '|'.join(sorted(f"{s['s']}@{s['i']}" for s in team))
            ph = hashlib.sha1(player.lower().encode()).hexdigest()[:10]
            # the same player with the same team across a best-of-three counts once
            st['sheets'] = [x for x in st['sheets'] if not (x['p'] == ph and x['sig'] == sig)]
            st['sheets'].append({'id': r['id'], 't': r['uploadtime'], 'r': rating or r.get('rating') or 0, 'p': ph,
                                 'sig': sig, 'reg': now['reg'], 'team': team})
            added += 1
    cutoff = today.timestamp() - 60 * 86400
    st['seen'] = {k: v for k, v in st['seen'].items() if v > cutoff}
    st['sheets'].sort(key=lambda x: x['t'])
    st['last'] = today.isoformat(timespec='seconds')
    log(f'replays: {len(picked)} read, {added} team sheets added, {len(st["sheets"])} kept')
    return st, True


def save_sheets(st, path):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as fh:  # one sheet per line keeps the daily diffs small
        fh.write('{"last":' + json.dumps(st['last']) + ',"seen":' + json.dumps(st['seen'], sort_keys=True) + ',"sheets":[\n')
        fh.write(',\n'.join(json.dumps(x, ensure_ascii=False, sort_keys=True) for x in st['sheets']))
        fh.write('\n]}\n')


# ---------------------------------------------------------------- the game file (team builder)

GAME_USAGE_MIN = 0.001  # Pokémon used on fewer teams than this get no usage entry or build. 0.1 % of a ladder with
                        # a million battles is still thousands of teams; the app marks builds under 1 % as less common
CHOICE_LIKE = ('Choice Band', 'Choice Specs', 'Choice Scarf', 'Assault Vest')


def game_file(now, sd, raw, sheets, today):
    dex, ib, mb, ab = now['dex'], now['items_base'], now['moves_base'], now['abil_base']
    mtext = text_table(sd, 'data/text/moves.ts')
    itext = text_table(sd, 'data/text/items.ts')
    ml = sorted(now['moves'], key=lambda k: mb[k]['name'])
    idx = {k: i for i, k in enumerate(ml)}

    def move_row(k):
        n, b = now['movenums'][k], mb[k]
        pp = min(n.get('pp', 0), 20)
        real = pp if b.get('noPPBoosts') else int((pp / 5 + 1) * 4)  # Champions' own PP rule
        acc = n.get('accuracy')
        return [b['name'], n.get('type', ''), n.get('category', ''), n.get('basePower', 0) or 0,
                acc if isinstance(acc, int) and not isinstance(acc, bool) else 0, real, n.get('priority', 0),
                (mtext.get(k) or {}).get('shortDesc', '')]

    cat = {mb[k]['name']: now['movenums'][k].get('category', '') for k in ml}
    stone_of = {}  # Mega Stone -> (base species, Mega species)
    for k in now['megas']:
        d = dex[k]
        if d.get('requiredItem'):
            stone_of[d['requiredItem']] = (d.get('baseSpecies', ''), d['name'])
    mega_name = {(b, s): m for s, (b, m) in stone_of.items()}

    def stats_key(species, item):  # usage statistics count a Mega Stone holder as its Mega Evolution
        b = dex.get(to_id(species), {}).get('baseSpecies', species)
        return mega_name.get((b, item)) or mega_name.get((species, item)) or species

    def base_of(name):  # the team-sheet species behind a usage entry ('Charizard-Mega-Y' -> 'Charizard')
        d = dex.get(to_id(name), {})
        return d.get('baseSpecies', name) if str(d.get('forme', '')).startswith('Mega') or to_id(name).endswith('mega') else name

    def spread_for(fmt, species, nature, item=''):
        p = (raw.get(fmt) or {}).get('pokemon', {})
        e = p.get(stats_key(species, item)) or p.get(species)
        if not e:
            return ''
        sp = sorted(e.get('spreads', {}).items(), key=lambda kv: -kv[1])
        for k, _ in sp:
            nat, _, pts = k.partition(':')
            if not nature or nat == nature:
                return pts
        return sp[0][0].partition(':')[2] if sp else ''

    # usage entries for the builder (most used items, moves, the default set)
    usage = {}
    for fmt, r in raw.items():
        u = {}
        for name, e in r['pokemon'].items():
            if e['usage']['weighted'] < GAME_USAGE_MIN:
                continue
            top = lambda dd, n: [[k, round(v * 100, 1)] for k, v in sorted(dd.items(), key=lambda kv: -kv[1])[:n] if k != 'Nothing' and v >= 0.01]
            sp = []
            for k, v in sorted(e.get('spreads', {}).items(), key=lambda kv: -kv[1])[:6]:
                nat, _, pts = k.partition(':')
                sp.append([nat, pts, round(v * 100, 1)])
            u[name] = [round(e['usage']['weighted'] * 100, 1), top(e.get('items', {}), 8), top(e.get('abilities', {}), 3),
                       top(e.get('moves', {}), 12), sp, top(e.get('teammates', {}), 6)]
        usage[fmt] = {'reg': r['reg'], 'month': r['month'], 'battles': r['battles'], 'p': u}

    # complete builds: from open team sheets (Doubles), and put together from the usage numbers
    builds = {}

    def add(base, fmt, b):
        builds.setdefault(base, {}).setdefault(fmt, []).append(b)

    by = {}
    for sh in sheets:
        for s in sh['team']:
            by.setdefault(s['s'], []).append(s)
    for species, sets in by.items():
        total = len(sets)
        groups = {}
        for s in sets:
            groups.setdefault((s['i'], s['a'], s['n']), []).append(s)
        ranked = sorted(groups.items(), key=lambda kv: -len(kv[1]))
        for (item, abil, nat), g in ranked[:4]:
            if len(g) < 2 and total >= 5:
                continue
            cnt = {}
            for s in g:
                for m in s['m']:
                    cnt[m] = cnt.get(m, 0) + 1
            moves = [m for m, _ in sorted(cnt.items(), key=lambda kv: -kv[1])[:4]]
            add(species, 'vgc', {'i': item, 'a': abil, 'n': nat, 'sp': spread_for('vgc', species, nat, item), 'm': moves,
                                 'c': len(g), 't': total, 'src': 'ots'})
    for fmt, r in raw.items():
        for name, e in sorted(r['pokemon'].items(), key=lambda kv: -kv[1]['usage']['weighted']):
            if e['usage']['weighted'] < GAME_USAGE_MIN:
                continue
            base = base_of(name)
            have = builds.get(base, {}).get(fmt, [])
            if len([b for b in have if b['src'] == 'ots']) >= 3:
                continue
            # the likeliest combinations of item, ability and nature, each read on its own from the numbers
            items = [(k, v) for k, v in sorted(e.get('items', {}).items(), key=lambda kv: -kv[1]) if k != 'Nothing' and v >= 0.08][:3] or [('', 1)]
            abils = [(k, v) for k, v in sorted(e.get('abilities', {}).items(), key=lambda kv: -kv[1]) if v >= 0.15][:2] or [('', 1)]
            nats = {}
            for k, v in e.get('spreads', {}).items():
                nats[k.partition(':')[0]] = nats.get(k.partition(':')[0], 0) + v
            nats = [(k, v) for k, v in sorted(nats.items(), key=lambda kv: -kv[1]) if v >= 0.15][:2] or [('', 1)]
            combos = sorted(((i, a, n, si * sa * sn) for i, si in items for a, sa in abils for n, sn in nats), key=lambda x: -x[3])
            moves_all = [k for k, _ in sorted(e.get('moves', {}).items(), key=lambda kv: -kv[1]) if k != 'Nothing']
            for item, abil, nat, score in combos[:4]:
                choice = item in CHOICE_LIKE
                mv = [m for m in moves_all if not (choice and cat.get(m) == 'Status' and m != 'Trick')][:4]
                if any(b['i'] == item and b['a'] == abil and b['n'] == nat for b in builds.get(base, {}).get(fmt, [])):
                    continue
                add(base, fmt, {'i': item, 'a': abil, 'n': nat, 'sp': spread_for(fmt, name, nat), 'm': mv,
                                'p': round(dict(items).get(item, 1) * 100, 1), 'u': round(e['usage']['weighted'] * 100, 1), 'src': 'use'})
    for base in builds:
        for fmt in builds[base]:
            builds[base][fmt] = builds[base][fmt][:4]

    # teams: the highest-rated recent sheet of each player
    teams, seen = [], set()
    for sh in sorted(sheets, key=lambda x: (-x['r'], -x['t'])):
        if sh['p'] in seen:
            continue
        seen.add(sh['p'])
        teams.append({'r': sh['r'], 'd': dt.datetime.fromtimestamp(sh['t'], dt.timezone.utc).strftime('%Y-%m-%d'), 'id': sh['id'],
                      'sets': [{**s, 'sp': spread_for('vgc', s['s'], s['n'], s['i'])} for s in sh['team']]})
        if len(teams) >= 24:
            break

    pk = {}
    for k in now['pokemon'] | now['megas']:
        d = dex[k]
        e = [d['name'], d.get('num', 0), d.get('types', [])]
        if k in now['megas']:
            bs = d.get('baseStats', {})
            e += [d.get('baseSpecies', ''), d.get('requiredItem', ''), [bs.get(x, 0) for x in ('hp', 'atk', 'def', 'spa', 'spd', 'spe')],
                  (d.get('abilities') or {}).get('0', '')]
        pk[k] = e
    return {
        'v': 1, 'built': today.strftime('%Y-%m-%dT%H:%MZ'), 'reg': now['reg'],
        'moves': [move_row(k) for k in ml],
        'learn': {k: [idx[m] for m in now['learn'].get(k, [])] for k in sorted(now['pokemon'])},
        'pk': pk,
        'items': [[ib.get(k, {}).get('name', k), (itext.get(k) or {}).get('shortDesc', ''), 1 if ib.get(k, {}).get('megaStone') else 0]
                  for k in sorted(now['items'], key=lambda k: ib.get(k, {}).get('name', k))],
        'usage': usage, 'builds': builds, 'teams': teams,
        'sheets': {'n': len(sheets), 'from': min((x['t'] for x in sheets), default=0), 'to': max((x['t'] for x in sheets), default=0)},
    }


# ---------------------------------------------------------------- the file

def names_for(state, upd_list, roster_extra=()):
    dex, ib, mb, ab = state['dex'], state['items_base'], state['moves_base'], state['abil_base']
    want = {'pokemon': set(state['pokemon']) | set(roster_extra), 'megas': set(state['megas']),
            'items': set(), 'moves': set(), 'abilities': set()}
    for u in upd_list:
        for part in ('add', 'rem'):
            for kind, ids in u.get(part, {}).items():
                want[kind].update(ids)
        for c in u.get('chg', []):
            want['moves'].add(c['move'])
    return want


def build(args):
    old = None
    if os.path.exists(args.out):
        with open(args.out, encoding='utf-8') as fh:
            old = json.load(fh)
    today = dt.datetime.now(dt.timezone.utc)
    sd = Showdown()
    now = snapshot(sd)
    log(f"now: {now['reg']} {len(now['pokemon'])} Pokémon, {len(now['megas'])} Megas, {len(now['items'])} items")

    if args.history:
        states = []
        for reg, ref in HISTORY_REFS:
            st = now if ref == 'HEAD' and not args.history_head else snapshot(Showdown(args.history, ref))
            log(f"{reg} @ {ref}: {st['reg']} {len(st['pokemon'])} Pokémon, {len(st['megas'])} Megas, {len(st['items'])} items, {len(st['moves'])} moves")
            states.append((reg, st))
        seeds = {r[0]: r for r in SEED_REGS}
        updates = []
        first = states[0][1]
        updates.append({'id': 'M-A', 'reg': 'M-A', 'date': seeds['M-A'][1][:10], 'ver': seeds['M-A'][3], 'launch': True,
                        'count': {k: len(first[k]) for k in ('pokemon', 'megas', 'items', 'moves', 'abilities')},
                        'chg': [{'move': k, 'f': f, 'a': first['sv_movenums'][k].get(f), 'b': first['movenums'][k].get(f)}
                                for k in sorted(first['sv_movenums']) for f in MOVE_FIELDS
                                if first['sv_movenums'][k].get(f) != first['movenums'][k].get(f)]})
        for (_, a), (reg, b) in zip(states, states[1:]):
            d = diff(a, b)
            updates.append({'id': reg, 'reg': reg, 'date': seeds[reg][1][:10], 'ver': seeds[reg][3], **d})
        updates.reverse()
    else:
        updates = list((old or {}).get('updates', []))
        prev = None
        if os.path.exists(args.state):
            with open(args.state, encoding='utf-8') as fh:
                prev = json.load(fh)
        if prev:
            a = {k: set(prev.get(k, [])) for k in ('pokemon', 'megas', 'items', 'moves', 'abilities')}
            a['movenums'] = prev.get('movenums', {})
            d = diff(a, now)
            if not empty(d) or prev.get('reg') != now['reg']:
                day = today.strftime('%Y-%m-%d')
                if prev.get('reg') != now['reg'] or not updates or updates[0]['reg'] != now['reg']:
                    sched = {r['id']: r for r in (old or {}).get('schedule', {}).get('regs', [])}
                    start = sched.get(now['reg'], {}).get('start', '')[:10] or day
                    entry = {'id': now['reg'], 'reg': now['reg'], 'date': start}
                    ver = game_version(today)
                    if ver:
                        entry['ver'] = ver
                    updates.insert(0, {**entry, **d})
                else:  # later changes within the same regulation: a dated entry of its own
                    updates.insert(0, {'id': f"{now['reg']}-{day}", 'reg': now['reg'], 'date': day, **d})
                log('changes:', json.dumps(d)[:400])

    # names, types and descriptions of everything the page mentions
    want = names_for(now, updates)
    want['items'] |= now['items']  # the page lists every usable item
    dex, ib, mb, ab = now['dex'], now['items_base'], now['moves_base'], now['abil_base']
    if args.history:  # Pokémon that left again still need a name
        for _, st in states:
            dex = {**st['dex'], **dex}
    itext = text_table(sd, 'data/text/items.ts')
    mtext = text_table(sd, 'data/text/moves.ts')
    atext = text_table(sd, 'data/text/abilities.ts')

    def mon(k):
        d = dex.get(k, {})
        o = {'n': d.get('name', k), 'num': d.get('num', 0), 't': d.get('types', [])}
        if k in now['megas'] or str(d.get('forme', '')).startswith('Mega'):
            bs = d.get('baseStats', {})
            o.update({'b': d.get('baseSpecies', ''), 'st': [bs.get(x, 0) for x in ('hp', 'atk', 'def', 'spa', 'spd', 'spe')],
                      'ab': (d.get('abilities') or {}).get('0', ''), 'it': d.get('requiredItem', '')})
        return o

    out = {
        'v': 1,
        'built': today.strftime('%Y-%m-%dT%H:%MZ'),
        'now': {'reg': now['reg'], 'vgc': now['vgc'], 'bss': now['bss'], 'rules': now['rules'], 'bans': now['bans']},
        'schedule': merge_schedule((old or {}).get('schedule')),
        'updates': updates,
        'roster': sorted(now['pokemon'], key=lambda k: (dex.get(k, {}).get('num', 9999), k)),
        'megas': sorted(now['megas'], key=lambda k: (dex.get(k, {}).get('num', 9999), k)),
        'itemlist': sorted(now['items'], key=lambda k: ib.get(k, {}).get('name', k)),
        'counts': {k: len(now[k]) for k in ('pokemon', 'megas', 'items', 'moves', 'abilities')},
        'pokemon': {k: mon(k) for k in sorted(want['pokemon'] | want['megas'])},
        'items': {k: [ib.get(k, {}).get('name', k), (itext.get(k) or {}).get('shortDesc') or (itext.get(k) or {}).get('desc', ''),
                      1 if ib.get(k, {}).get('megaStone') else 0]
                  for k in sorted(want['items'])},
        'moves': {k: {'n': mb.get(k, {}).get('name', k), 't': mb.get(k, {}).get('type', ''), 'c': mb.get(k, {}).get('category', ''),
                      'd': (mtext.get(k) or {}).get('shortDesc', '')} for k in sorted(want['moves'])},
        'abilities': {k: [ab.get(k, {}).get('name', k), (atext.get(k) or {}).get('shortDesc', '')] for k in sorted(want['abilities'])},
        'meta': {},
        'src': {'showdown': 'https://github.com/smogon/pokemon-showdown', 'stats': 'https://www.smogon.com/stats/',
                'pkmn': 'https://github.com/pkmn/smogon', 'seasons': 'https://bulbapedia.bulbagarden.net/wiki/Ranked_Battles_Seasons_in_Pok%C3%A9mon_Champions'},
    }
    raw = {}
    try:
        out['meta'] = meta(raw)
    except Exception as e:
        log('usage statistics unavailable, keeping the last ones:', e)
    if not out['meta'] and old:
        out['meta'] = old.get('meta', {})

    # the team builder's file: moves with Champions' numbers, learnsets, items, usage, builds, teams
    st, fresh = harvest(now, args.sheets, today)
    if fresh:
        save_sheets(st, args.sheets)
    old_game = None
    if os.path.exists(args.game_out):
        with open(args.game_out, encoding='utf-8') as fh:
            old_game = json.load(fh)
    if raw or not old_game:
        game = game_file(now, sd, raw, st['sheets'], today)
        if not raw and old_game:
            game['usage'] = old_game.get('usage', {})
        if not old_game or {k: v for k, v in game.items() if k != 'built'} != {k: v for k, v in old_game.items() if k != 'built'}:
            with open(args.game_out, 'w', encoding='utf-8') as fh:
                json.dump(game, fh, ensure_ascii=False, separators=(',', ':'))
            log(f'wrote {args.game_out}: {os.path.getsize(args.game_out) // 1024} KB, {len(game["builds"])} Pokémon with builds, {len(game["teams"])} teams')

    # what the next run compares against (kept out of the app's file)
    state = {'reg': now['reg'], **{k: sorted(now[k]) for k in ('pokemon', 'megas', 'items', 'moves', 'abilities')},
             'movenums': now['movenums']}
    old_state = None
    if os.path.exists(args.state):
        with open(args.state, encoding='utf-8') as fh:
            old_state = json.load(fh)
    if state != old_state:
        os.makedirs(os.path.dirname(os.path.abspath(args.state)), exist_ok=True)
        with open(args.state, 'w', encoding='utf-8') as fh:
            json.dump(state, fh, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    # unchanged sources: keep the old file byte for byte, so the daily job commits nothing
    if old:
        with open(args.out, encoding='utf-8') as fh:  # a fresh copy: `old` may share lists with `out`
            old = json.load(fh)
        same = {k: v for k, v in out.items() if k != 'built'} == {k: v for k, v in old.items() if k != 'built'}
        if same:
            log('no changes')
            return
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, 'w', encoding='utf-8') as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(',', ':'))
    log(f'wrote {args.out}: {os.path.getsize(args.out) // 1024} KB')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    ap.add_argument('--out', default='data/champions.json')
    ap.add_argument('--state', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'state.json'),
                    help='what the last run saw (default: state.json next to this script)')
    ap.add_argument('--game-out', default=None, help='the team builder file (default: champions-game.json next to --out)')
    ap.add_argument('--sheets', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'replays.json'),
                    help='open team sheets read from replays (default: replays.json next to this script)')
    ap.add_argument('--history', help='local pokemon-showdown clone: rebuild the update history from its commits')
    ap.add_argument('--history-head', action='store_true', help='with --history: read HEAD from the clone too')
    a = ap.parse_args()
    a.game_out = a.game_out or os.path.join(os.path.dirname(os.path.abspath(a.out)), 'champions-game.json')
    build(a)
