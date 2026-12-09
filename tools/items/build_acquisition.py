"""Builds where each item and TM is found in every game from Serebii's pages.

Reads the pages fetch_serebii.py saved (tools/items/raw/, or --raw DIR) and adds three keys to
each data/items-<game>.json, next to what is already there (the exact item spots, shops and
prices from the pret projects stay as they are):

  ap  places:  [[English, German], ...]
  an  notes:   [[English, German], ...]   e.g. "With Dowsing Machine", "Gift from Cheren"
  aq  sources: {item id or 'm'+move id: [[kind, place, note], ...]}
      kind 0 found, 1 shop, 2 raid, 3 other (Item Printer, rewards…); note -1 when there is none;
      a fourth number counts how often the place is listed (several items lying there)

German place names come from the app's own data (each game's places) and PokéAPI's location
names; notes are translated where the pattern is known and stay English otherwise.

  python3 tools/items/build_acquisition.py [--raw DIR] [--report]
"""
import csv
import io
import json
import os
import re
import sys
import unicodedata
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from serebii_parse import href, lines, tables, text  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = os.path.join(ROOT, 'data')
POKEAPI_CSV = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/location_names.csv'
GAMES = ['rb', 'y', 'gs', 'c', 'rs', 'e', 'frlg', 'dp', 'pt', 'hgss', 'bw', 'b2w2', 'xy', 'oras', 'sm', 'usum',
         'lgpe', 'swsh', 'bdsp', 'pla', 'sv', 'za']

KIND_FOUND, KIND_SHOP, KIND_RAID, KIND_OTHER = 0, 1, 2, 3
HEADERS = {'shop': KIND_SHOP, 'shops': KIND_SHOP, 'raid battles': KIND_RAID, 'max raid battles': KIND_RAID,
           'tera raid battles': KIND_RAID}
NOTE_HEADERS = {'hidden items on overworld': 'Hidden', 'hidden items': 'Hidden', 'hidden': 'Hidden'}
SKIP_HEADERS = {'wild encounter', 'carried by pokémon', 'carried by alpha pokémon', 'carried by pokemon'}
REGION_HEADERS = {'isle of armor', 'the crown tundra', 'kitakami', 'the teal mask', 'blueberry academy',
                  'the indigo disk', 'terarium', 'mega dimension', 'lumiose city'}

# Serebii's older spellings -> the item's name today
ALIASES = {
    'parlyzheal': 'paralyzeheal', 'blackglasses': 'blackglasses', 'twistedspoon': 'twistedspoon',
    'nevermeltice': 'nevermeltice', 'silverpowder': 'silverpowder', 'deepseatooth': 'deepseatooth',
    'deepseascale': 'deepseascale', 'thunderstone': 'thunderstone', 'kingsrock': 'kingsrock',
    'brightpowder': 'brightpowder', 'balmmushroom': 'balmmushroom', 'tinymushroom': 'tinymushroom',
    'bigmushroom': 'bigmushroom', 'xdefend': 'xdefense', 'xspecial': 'xspatk', 'xspdef': 'xspdef',
    'xspatk': 'xspatk', 'pokeballs': 'pokeball', 'energypowder': 'energypowder', 'pokedoll': 'pokedoll',
    'stardust': 'stardust', 'exprshare': 'expshare', 'expshare': 'expshare', 'hp up': 'hpup',
    'upgrade': 'upgrade', 'dubiousdisc': 'dubiousdisc', 'protector': 'protector', 'oldamber': 'oldamber',
    'lightball': 'lightball', 'leek': 'leek', 'stick': 'leek', 'luckypunch': 'luckypunch',
    'metalpowder': 'metalpowder', 'quickpowder': 'quickpowder', 'thickclub': 'thickclub',
    'leftovers': 'leftovers', 'ppmax': 'ppmax', 'ppup': 'ppup', 'guardspec': 'guardspec',
    'direhit': 'direhit', 'blkapricorn': 'blackapricorn', 'blkapricon': 'blackapricorn',
    'whtapricorn': 'whiteapricorn', 'pnkapricorn': 'pinkapricorn', 'grnapricorn': 'greenapricorn',
    'bluapricorn': 'blueapricorn', 'ylwapricorn': 'yellowapricorn', 'redapricorn': 'redapricorn',
    'mysteryberry': 'mysteryberry', 'goldberry': 'goldberry', 'przcureberry': 'przcureberry',
    'mintberry': 'mintberry', 'iceberry': 'iceberry', 'burntberry': 'burntberry', 'bitterberry': 'bitterberry',
    'miracleberry': 'miracleberry', 'berry': 'berry', 'pinkbow': 'pinkbow', 'polkadotbow': 'polkadotbow',
    'silphscope': 'silphscope', 'cardkey': 'cardkey', 'oldrod': 'oldrod', 'goodrod': 'goodrod',
    'superrod': 'superrod', 'bicycle': 'bicycle', 'townmap': 'townmap', 'itemfinder': 'itemfinder',
    'dowsingmchn': 'dowsingmachine', 'dowsingmachine': 'dowsingmachine', 'storagekey': 'storagekey',
    'rmtincase': 'rmtincase', 'tmcase': 'tmcase', 'vsseeker': 'vsseeker', 'kingsleaf': 'kingsleaf',
}

# the way a few notes are written -> German; anything else stays English
NOTE_DE = [
    (r'^With Dowsing Machine$', 'Mit Itemradar'), (r'^Dowsing Machine$', 'Mit Itemradar'), (r'^With Dowsing MCHN$', 'Mit Itemradar'),
    (r'^With Itemfinder$', 'Mit Detektor'), (r'^Dustcloud$', 'Staubwolke'), (r'^Dirtclouds?$', 'Staubwolken'),
    (r'^Berry Master$', 'Beerenmeister'), (r"^Mom's Savings$", 'Von Mamas Ersparnissen'), (r'^Gym$', 'Arena'),
    (r'^Post-National Dex$', 'Nach dem Nationalen Pokédex'), (r'^Main Access$', 'Haupteingang'), (r'^Winter Only$', 'Nur im Winter'), (r'^Spring Only$', 'Nur im Frühling'),
    (r'^Summer Only$', 'Nur im Sommer'), (r'^Autumn Only$', 'Nur im Herbst'), (r'^Black Only$', 'Nur in Schwarz'),
    (r'^White Only$', 'Nur in Weiß'), (r'^Diamond Only$', 'Nur in Diamant'), (r'^Pearl Only$', 'Nur in Perl'),
    (r'^Scarlet Only$', 'Nur in Karmesin'), (r'^Violet Only$', 'Nur in Purpur'), (r'^Sword Only$', 'Nur in Schwert'),
    (r'^Shield Only$', 'Nur in Schild'), (r'^X Only$', 'Nur in X'), (r'^Y Only$', 'Nur in Y'),
    (r'^(?:Omega )?Ruby Only$', 'Nur in Rubin'), (r'^(?:Alpha )?Sapphire Only$', 'Nur in Saphir'),
    (r'^Random Chance$', 'Zufällig'), (r'^Wild Area$', 'Naturzone'), (r'^Mystery Gift$', 'Geheimgeschäft'), (r'^Hidden$', 'Versteckt'), (r'^Hidden Item$', 'Verstecktes Item'),
    (r'^Gift from (.+)$', r'Geschenk von \1'), (r'^From (.+)$', r'Von \1'), (r'^Gift$', 'Geschenk'),
    (r'^Random Seller$', 'Zufälliger Händler'), (r'^Battle Tower prize$', 'Preis im Kampfturm'),
    (r'^Requires Surf$', 'Benötigt Surfer'), (r'^Requires Strength$', 'Benötigt Stärke'), (r'^Requires Cut$', 'Benötigt Zerschneider'), (r'^Requires Rock Smash$', 'Benötigt Zertrümmerer'), (r'^Requires Waterfall$', 'Benötigt Kaskade'), (r'^Requires (.+)$', r'Benötigt \1'), (r'^Rematch$', 'Revanche'), (r'^Souvenir$', 'Souvenir'),
    (r'^Prize$', 'Preis'), (r'^Reward$', 'Belohnung'), (r'^Fishing$', 'Beim Angeln'),
    (r'^Post-?game$', 'Nach dem Abspann'), (r'^After (?:defeating|beating) the Elite Four$', 'Nach der Top Vier'),
    (r'^Game Corner$', 'Spielhalle'), (r'^Department Store$', 'Kaufhaus'), (r'^Day Care$', 'Pension'),
]
SOURCE_DE = {
    'Item Printer': 'Item-Drucker', 'Shop': 'Laden', 'Raid Battles': 'Raids', 'PokéMart': 'Pokémon-Markt',
    'Poke Mart': 'Pokémon-Markt', 'Poké Mart': 'Pokémon-Markt', 'Department Store': 'Kaufhaus',
    'Game Corner': 'Spielhalle', 'Battle Tower': 'Kampfturm', 'Battle Frontier': 'Kampfzone',
    'Battle Maison': 'Kampfschloss', 'Battle Tree': 'Kampfbaum', 'Battle Subway': 'Kampfmetro',
    'Delibird Presents': 'Botogel-Geschenke', 'Mystery Gift': 'Geheimgeschäft', 'Underground': 'Untergrund',
    'Grand Underground': 'Untergrund', 'Poké Pelago': 'Poké-Resort', 'Festival Plaza': 'Festival-Plaza',
    'Watts Trader': 'Watt-Händler', 'Digging Duo': 'Graber-Brüder',
}
NUMBERS = {'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5', 'six': '6', 'seven': '7', 'eight': '8',
           'nine': '9', 'ten': '10'}


def log(*a):
    print(*a, file=sys.stderr)


def norm(s):
    s = unicodedata.normalize('NFD', s or '')
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower().replace('ß', 'ss')
    return re.sub(r'[^a-z0-9]', '', s)


PLACE_FIX = {'vermillioncity': 'Vermilion City', 'pokemontower': 'Pokémon Tower', 'pokemonmansion': 'Pokémon Mansion',
             'ssanne': 'S.S. Anne', 'silphco': 'Silph Co.'}


def place_key(s):
    s = unicodedata.normalize('NFD', s or '')
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()
    s = re.sub(r'\b(' + '|'.join(NUMBERS) + r')\b', lambda m: NUMBERS[m.group(1)], s)
    s = re.sub(r'\b(area|zone)\b', '', s)
    s = re.sub(r'\ba(?=\s*\d)', '', s)
    return re.sub(r'[^a-z0-9]', '', s)


def read_html(path):
    raw = open(path, 'rb').read()
    try:
        s = raw.decode('utf-8')
    except UnicodeDecodeError:  # Serebii's older pages are Windows-1252
        s = raw.decode('cp1252', errors='replace')
    return s.replace('PokÃ©', 'Poké').replace('Ã©', 'é')


def load_json(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


# ---------------------------------------------------------------- German names

def german_places():
    """normalised English place name -> German, from the app's data and PokéAPI."""
    out = {}

    def add(en, de):
        k = place_key(en)
        if k and de and k not in out:
            out[k] = de

    for g in GAMES:
        p = os.path.join(DATA, f'items-{g}.json')
        if os.path.exists(p):
            d = load_json(p)
            for en, de in d.get('loc', []) + d.get('pl', []):
                add(en, de)
        gp, dp = os.path.join(DATA, f'game-{g}.json'), os.path.join(DATA, f'de-game-{g}.json')
        if os.path.exists(gp) and os.path.exists(dp):
            for en, de in zip(load_json(gp).get('areas', []), load_json(dp).get('areas', [])):
                add(en, de)
                add(re.sub(r'\s*\(.*\)$', '', en), re.sub(r'\s*\(.*\)$', '', de))
    try:
        req = urllib.request.Request(POKEAPI_CSV, headers={'User-Agent': 'pokedex-pwa-item-locations/1.0'})
        rows = list(csv.DictReader(io.StringIO(urllib.request.urlopen(req, timeout=60).read().decode('utf-8'))))
        names = {}
        for r in rows:
            names.setdefault(r['location_id'], {})[r['local_language_id']] = r['name']
        for n in names.values():
            if '9' in n and '6' in n:
                add(n['9'], n['6'])
    except Exception as e:
        log('PokéAPI location names not available:', e)
    return out


# place and source names that the app's data and PokéAPI don't translate: fixed names first, then patterns
PLACE_DE = {
    'floating Poke Ball': 'Schwebender Pokéball', 'Gold Bonus Poke Ball': 'Goldener Bonus-Pokéball',
    'Drop reward from Max Raid Battles': 'Belohnung aus Dyna-Raids', 'Raid Battles of this type': 'Raids dieses Typs',
    'Wild Area': 'Naturzone', 'Rocket Hideout': 'Rocket-Versteck', 'Hidden items on overworld': 'Versteckte Items im Gelände',
    'From Fan in Contest Hall': 'Von einem Fan in der Wettbewerbshalle', 'Dropped Item': 'Von wilden Pokémon fallen gelassen',
    'PickUp Item': 'Durch Mitnahme', 'Pickup': 'Durch Mitnahme', 'Super Training': 'Supertraining', 'The Sewers': 'Illumina-Kanalisation',
    'Lumiose Sewers': 'Illumina-Kanalisation', 'Vernal Avenue': 'Frühlingsallee', 'Estival Avenue': 'Sommerallee',
    'Autumnal Avenue': 'Herbstallee', 'Hibernal Avenue': 'Winterallee', 'North Boulevard': 'Nordring', 'South Boulevard': 'Südring',
    'Centrico Plaza': 'Zentral-Plaza', 'Quasartico Inc.': 'Quazar Corporation', 'Victory Road B2W2': 'Siegesstraße',
    'From Secret Pal in Secret Base': 'Von einem Geheimfreund in der Geheimbasis', 'Talk to Following Pokémon': 'Mit dem Begleit-Pokémon reden',
    'Tin Tower': 'Zinnturm', 'Burnt Tower': 'Turmruine', 'Request Rewards': 'Belohnung für Aufträge', 'Battle Frontier Shop': 'Laden der Kampfzone',
    'Return with a Pokémon from a PokéJob': 'Mitbringsel von einem Poké-Job', 'Crafting': 'Herstellen', 'Partner Pokémon Gift': 'Geschenk des Partner-Pokémon',
    'Café gift': 'Geschenk im Café', 'Berry Trees in all areas': 'Beerenbäume überall', 'Exchange at Game Arcade': 'Tausch in der Spielhalle',
    'Exchange from Game Arcade': 'Tausch in der Spielhalle', 'Unobtainable': 'Nicht erhältlich', 'Fishing': 'Beim Angeln',
    'Loto-ID Reward in Pokémon Centers': 'Loto-ID im Pokémon-Center', 'Must transfer from Ruby, Sapphire or Emerald': 'Nur per Übertragung aus Rubin, Saphir oder Smaragd',
    'Transfer from DPt': 'Per Übertragung aus Diamant, Perl oder Platin', 'Capture Reward': 'Belohnung fürs Fangen',
    'Wyndon Stadium': 'Stadion von Score City', 'Ramanas Park': 'Ramanas-Park', 'Space-time Distortion Items': 'Items in Raum-Zeit-Verzerrungen',
    'On floor in Space-time Distortions': 'Am Boden in Raum-Zeit-Verzerrungen', 'Boxes in Cobalt Coastlands': 'Kisten im Kobalt-Küstenland',
    'Pokémon World Tournament': 'Pokémon World Tournament', 'Battle Maison Prize': 'Preis im Kampfschloss', 'Destroy': 'Zerstören',
    'Click Here for Full Details': '', 'Farm Harvest': 'Ernte', 'Sightseeing': 'Sightseeing', 'Treehouse': 'Baumhaus',
    'Walk with a Pokémon in the PokéBall Plus': 'Mit einem Pokémon im Pokéball Plus spazieren gehen',
    'Walk with a Pokémon in a Poké Ball Plus': 'Mit einem Pokémon im Pokéball Plus spazieren gehen',
    'From wild Pokémon that come into your Camp': 'Von wilden Pokémon, die ins Camp kommen', 'Town Outskirts': 'Stadtrand',
    'Galactic Warehouse': 'Galaktik-Lagerhaus', 'Team Galactic Warehouse': 'Galaktik-Lagerhaus', 'Veilstone Galactic Building': 'Galaktik-Gebäude in Schleiede',
    'Eterna Galactic Building': 'Galaktik-Gebäude in Ewigenau', 'Aqua Hideout': 'Aqua-Versteck', 'Mirage Island': 'Illusionsinsel',
}
# Z-A: Serebii's English district colours -> the German names ("Vert Sector 8" -> "Verte-Bezirk 8")
ZA_COLOUR = {'Vert': ('Verte', 'Vert', 'Verte'), 'Magenta': ('Rose', 'Rose', 'Rose'), 'Rouge': ('Rouge', 'Rouge', 'Rouge'),
             'Jaune': ('Jaune', 'Jaune', 'Jaune'), 'Bleu': ('Cyan', 'Cyan', 'Cyan')}
PLACE_RULES = [
    (r'^(Vert|Magenta|Rouge|Jaune|Bleu) Sector (\d+)(.*)$', lambda m: f'{ZA_COLOUR[m[1]][0]}-Bezirk {m[2]}{m[3]}'),
    (r'^(Vert|Magenta|Rouge|Jaune|Bleu) District$', lambda m: f'{ZA_COLOUR[m[1]][0]}-Bezirk'),
    (r'^(Vert|Magenta|Rouge|Jaune|Bleu) Street$', lambda m: f'Boulevard {ZA_COLOUR[m[1]][1]}'),
    (r'^(Vert|Magenta|Rouge|Jaune|Bleu) Plaza$', lambda m: f'Place {ZA_COLOUR[m[1]][2]}'),
    (r'^Wild Zone (\d+)$', lambda m: f'Wildsektor {m[1]}'),
    (r'^(\d) Star Raids$', lambda m: f'{m[1]}-Sterne-Raids'),
    (r'^Side Mission (\d+)(.*)$', lambda m: f'Nebenmission {m[1]}{m[2]}'),
    (r'^(Lumiose|Paldea|Kitakami|Blueberry|Hisui) Poké[Dd]ex Completion Reward$',
     lambda m: f'Belohnung für den vollständigen {dict(Lumiose="Illumina", Blueberry="Blaubeer").get(m[1], m[1])}-Pokédex'),
    (r'^Crafting Recipe: Defeat Team Star Boss (.+)$', lambda m: f'Rezept: Team-Star-Boss {m[1]} besiegen'),
    (r'^Gift for completion of (.+)$', lambda m: f'Geschenk für den Abschluss von {m[1]}'),
    (r'^Catch/Transfer lots of (.+)$', lambda m: f'Viele {SPECIES_DE.get(norm(m[1]), m[1])} fangen oder verschicken'),
    (r'^Exchange (\d+)W with an? (.+) in the Wild Area$', lambda m: f'Für {m[1]} W bei {m[2]} in der Naturzone tauschen'),
]
SPECIES_DE = {}
_ZA = '(Vert|Magenta|Rouge|Jaune|Bleu)'
NOTE_RULES = [  # notes name Z-A places too ("Vert Sector 7, Mega Shard Shop"), Pokéwalker steps, raid levels
    (r'\b' + _ZA + r' Sector (\d+)', lambda m: f'{ZA_COLOUR[m[1]][0]}-Bezirk {m[2]}'),
    (r'\b' + _ZA + r' Street\b', lambda m: f'Boulevard {ZA_COLOUR[m[1]][1]}'),
    (r'\b' + _ZA + r' Plaza\b', lambda m: f'Place {ZA_COLOUR[m[1]][2]}'),
    (r'\bWild Zone (\d+)', lambda m: f'Wildsektor {m[1]}'),
    (r'^in (\d) Star Hyperspace Zone with relevant Item Power$', lambda m: f'in einer {m[1]}-Sterne-Hyperraum-Zone mit passender Item-Kraft'),
    (r'^(\d+)\+ Steps, Pokéwalker$', lambda m: f'ab {m[1]} Schritten, Pokéwalker'),
    (r'\bMega Shard Shop\b', lambda m: 'Mega-Splitter-Laden'),
    (r'^B(\d)F$', lambda m: f'UG{m[1]}'),
]


def place_de(p, de_places):
    if p in SOURCE_DE:
        return SOURCE_DE[p]
    if p in PLACE_DE:
        return PLACE_DE[p]
    got = de_places.get(place_key(p))
    if got:
        return got
    for pat, fn in PLACE_RULES:
        m = re.match(pat, p)
        if m:
            return fn(m)
    # "Lilycove City PokéMart", "Celadon City Department Store": the shop, in the German town
    m = re.match(r'^(.+?)\s+(PokéMart|Poké Mart|Department Store|Dept\.? Store|Store|Mart|Herb Shop|Game Corner)$', p)
    if m:
        town = de_places.get(place_key(m[1])) or de_places.get(place_key(m[1] + ' City')) or m[1]
        shop = {'PokéMart': 'Pokémon-Markt', 'Poké Mart': 'Pokémon-Markt', 'Herb Shop': 'Kräuterladen',
                'Game Corner': 'Spielhalle'}.get(m[2], 'Kaufhaus')
        return f'{shop} in {town}'
    return p


def note_de(s):
    s = s.strip()
    if s in ('/', '-'):
        return s
    for pat, fn in NOTE_RULES:
        s = re.sub(pat, fn, s)
    for pat, rep in NOTE_DE:
        if re.match(pat, s, re.I):
            return re.sub(pat, rep, s, flags=re.I)
    return s


# ---------------------------------------------------------------- parsing

SMALL_WORDS = {'of', 'the', 'de', 'del', 'la', 'le', 'on', 'in', 'at', 'to', 'and', 'only', 'a', 'du', 'des'}


def is_sentence(line):
    """Free text on the older pages ("Must transfer from Ruby, Sapphire or Emerald"): keep it whole."""
    words = re.findall(r"[A-Za-z][A-Za-z'.]*", ' '.join(t[1] for t in line if t[0] == 't'))
    return any(w[0].islower() and w.lower() not in SMALL_WORDS for w in words)


def split_commas(s):
    """Splits at commas outside parentheses and not inside numbers (1,000)."""
    out, depth, cur = [], 0, ''
    for i, ch in enumerate(s):
        depth += ch == '('
        depth -= ch == ')'
        if ch == ',' and depth <= 0 and not (i and s[i - 1].isdigit() and s[i + 1:i + 2].isdigit()):
            out.append(cur)
            cur = ''
        else:
            cur += ch
    out.append(cur)
    return out


def split_entries(line):
    """One line of a location cell -> [(name, note, special)]; names are split at commas."""
    entries, cur = [], None
    whole = is_sentence(line) and not any(t[0] == 'a' for t in line)

    def start(name, special=False):
        nonlocal cur
        cur = {'name': name.strip(), 'notes': [], 'special': special}
        entries.append(cur)

    for tok in line:
        kind = tok[0]
        if kind == 'a':
            label = tok[1].strip()
            if cur is not None and re.search(r'\b(from|in|at|with|by|of|during|after)$', cur['name'], re.I):
                cur['name'] += ' ' + label  # "Drop reward from" + "Max Raid Battles"
            elif cur is None or cur['name']:
                start(label, tok[3])
            else:
                cur['name'], cur['special'] = label, tok[3]
        elif kind in ('i', 'b') and cur is not None and kind == 'i':
            cur['notes'].append(tok[1])
        elif kind in ('t', 'b'):
            parts = [tok[1]] if whole else split_commas(tok[1])
            for i, part in enumerate(parts):
                if i > 0:
                    cur = None
                part = part.strip()
                if not part:
                    continue
                if cur is not None and part.startswith('('):
                    cur['notes'].append(part)
                elif cur is not None and not cur['name']:
                    cur['name'] = part
                elif cur is not None and i == 0 and cur['name']:
                    cur['notes'].append(part)
                else:
                    start(part, kind == 'b')
    out = []
    for e in entries:
        name = e['name']
        notes = [n for n in e['notes']]
        m = re.match(r'^(.*?)\s*\((.+)\)\s*$', name, re.S)
        if m and m.group(1):
            name, notes = m.group(1), [m.group(2)] + notes
        m = re.match(r'^(.*?)\s+-\s+(.+)$', name)
        if m:
            name, notes = m.group(1), [m.group(2)] + notes
        name = name.strip(' :-')
        notes = [x for n in notes for x in re.split(r'\)\s*\(', n)]
        note = ', '.join(n.strip(' ()-:') for n in notes if n.strip(' ()-:'))
        name = PLACE_FIX.get(norm(name), name)
        if name:
            out.append((name, note, e['special']))
    return out


def location_column(header):
    h = [text(c).lower() for c in header]
    for i, x in enumerate(h):
        if x in ('location', 'locations', 'found', 'where'):
            return i
    if 'effect' in h:  # Black 2 & White 2 leave the location column without a heading
        return h.index('effect') + 1
    return None


SPECIES = set()


def parse_cell(cell):
    """A location cell -> [(kind, place, note)]."""
    out, kind, default_note = [], KIND_FOUND, ''
    for line in lines(cell):
        plain = [t for t in line if t[0] != 'img']
        is_head = plain and all(t[0] == 'b' or (t[0] == 'a' and t[3] and not t[1].endswith(':')) for t in plain) \
            and not any(t[0] == 'a' and '/pokearth/' in t[2] for t in plain)
        head = text(plain).strip(' :').lower() if is_head else ''
        if is_head and (head in HEADERS or head in SKIP_HEADERS or head in REGION_HEADERS or head in NOTE_HEADERS):
            kind = HEADERS.get(head, -1 if head in SKIP_HEADERS else KIND_FOUND)
            default_note = NOTE_HEADERS.get(head, '')
            continue
        if kind == -1:
            continue
        # raid lists: "<b>5 Star Raids</b>: Pokémon, Pokémon…" -> one entry, without the list
        if plain and plain[0][0] == 'a' and plain[0][3] and (plain[0][1].endswith(':') or
                                                            (len(plain) > 1 and plain[1][1].strip().startswith(':'))):
            out.append((KIND_RAID if kind in (KIND_RAID, KIND_FOUND) else kind, plain[0][1].strip(' :'), ''))
            continue
        if plain and plain[0][0] in ('t', 'b') and re.match(r'\s*Location:?\s*$', plain[0][1]):
            plain = plain[1:]
        for name, note, special in split_entries(plain):
            if re.fullmatch(r'[\d,.\s₽$]+', name) or name.lower() in ('location', 'locations', 'n/a') \
                    or norm(name) in SPECIES:
                continue
            note = note or default_note
            k = KIND_OTHER if special and kind == KIND_FOUND and name not in ('Shop',) else kind
            out.append((k, name, note[:80]))
    return out


def parse_items(html, items_by_norm, unknown):
    found = {}
    for t in tables(html):
        if len(t) < 2:
            continue
        li = location_column(t[0])
        if li is None:
            continue
        for row in t[1:]:
            if len(row) <= li:
                continue
            ref = href(row[0], '/itemdex/') or href(row[1], '/itemdex/') if len(row) > 1 else None
            name = ''
            for c in row[:li]:
                if href(c, '/itemdex/'):
                    name = text(c)
                    break
            if not name:
                name = text(row[1] if len(row) > 2 and not text(row[0]) else row[0])
            key = norm(name)
            iid = items_by_norm.get(ALIASES.get(key, key))
            if iid is None and ref:
                slug = norm(re.sub(r'.*/itemdex/|\.shtml$', '', ref))
                iid = items_by_norm.get(ALIASES.get(slug, slug))
            if iid is None:
                if key:
                    unknown.add(name)
                continue
            got = parse_cell(row[li])
            if got:
                found.setdefault(str(iid), []).extend(got)
    return found


# Serebii's game labels on the itemdex pages -> our game ids
LABELS = {
    'red': ['rb'], 'blue': ['rb'], 'green': ['rb'], 'yellow': ['y'], 'gold': ['gs'], 'silver': ['gs'],
    'crystal': ['c'], 'ruby': ['rs'], 'sapphire': ['rs'], 'emerald': ['e'], 'firered': ['frlg'],
    'leafgreen': ['frlg'], 'diamond': ['dp'], 'pearl': ['dp'], 'platinum': ['pt'], 'heartgold': ['hgss'],
    'soulsilver': ['hgss'], 'pokewalker': ['hgss'], 'black': ['bw'], 'white': ['bw'], 'black2': ['b2w2'],
    'white2': ['b2w2'], 'x': ['xy'], 'y': ['xy'], 'omegaruby': ['oras'], 'alphasapphire': ['oras'],
    'sun': ['sm'], 'moon': ['sm'], 'ultrasun': ['usum'], 'ultramoon': ['usum'], 'letsgopikachu': ['lgpe'],
    'letsgoeevee': ['lgpe'], 'sword': ['swsh'], 'shield': ['swsh'], 'isleofarmor': ['swsh'],
    'thecrowntundra': ['swsh'], 'crowntundra': ['swsh'], 'brilliantdiamond': ['bdsp'], 'shiningpearl': ['bdsp'],
    'legendsarceus': ['pla'], 'scarlet': ['sv'], 'violet': ['sv'], 'thetealmask': ['sv'], 'theindigodisk': ['sv'],
    'legendsza': ['za'], 'megadimension': ['za'],
}
# version names a note can carry ("Route 123 - Emerald"): the entry then belongs to those games only
VERSION_NOTES = {
    'emerald': {'e'}, 'ruby': {'rs'}, 'sapphire': {'rs'}, 'rubysapphire': {'rs'}, 'red': {'rb'}, 'blue': {'rb'},
    'redblue': {'rb'}, 'yellow': {'y'}, 'gold': {'gs'}, 'silver': {'gs'}, 'goldsilver': {'gs'}, 'crystal': {'c'},
}


def parse_itemdex(html):
    """One item's Serebii page -> {game id: [(kind, place, note)]} from its Locations and Shopping tables."""
    out = {}
    for t in tables(html):
        if not t or not t[0]:
            continue
        title = text(t[0][0]).lower()
        kind = KIND_FOUND if title == 'locations' else KIND_SHOP if title.startswith('shopping') else None
        if kind is None:
            continue
        for row in t[1:]:
            if len(row) < 2:
                continue
            games, extra = [], ''
            for c in row[:-1]:
                lab = norm(text(c))
                for g in LABELS.get(lab, []):
                    if g not in games:
                        games.append(g)
                if lab == 'pokewalker':
                    extra = 'Pokéwalker'
            if not games:
                continue
            cell = [(tok[0], re.sub(r'^\s*(Kanto|Johto|Hoenn|Sinnoh|Unova|Kalos|Alola|Galar|Paldea|Kitakami)\s*:\s*', '', tok[1]),
                     *tok[2:]) if tok[0] in ('t', 'b', 'a') else tok for tok in row[-1]]
            entries = parse_cell(cell)
            for g in games:
                for k, name, note in entries:
                    vn = VERSION_NOTES.get(norm(note))
                    if vn is not None:
                        if g not in vn:
                            continue
                        note = ''
                    elif re.fullmatch(r'(.+?)\s*(?:&|and|/)\s*(.+)', note or '') and all(
                            norm(x) in VERSION_NOTES for x in re.split(r'\s*(?:&|and|/)\s*', note)):
                        if not any(g in VERSION_NOTES[norm(x)] for x in re.split(r'\s*(?:&|and|/)\s*', note)):
                            continue
                        note = ''
                    out.setdefault(g, []).append((KIND_SHOP if kind == KIND_SHOP else k, name,
                                                  ', '.join(x for x in (note, extra) if x)))
    return out


def parse_tms(html, tm_to_move):
    found = {}
    for t in tables(html):
        rows = [r for r in t if r]
        for i, row in enumerate(rows):
            m = re.fullmatch(r'(TM|TR|HM)?\s*(\d{1,3})', text(row[0]))
            if not m:
                continue
            prefix = m.group(1) or 'TM'
            num = m.group(2)
            move = None
            for width in (3, 2):
                move = tm_to_move.get(f'{prefix}{int(num):0{width}d}')
                if move:
                    break
            if not move:
                continue
            cell = None
            if len(row) >= 3 and text(row[-1]) and not re.fullmatch(r'[\d\-%]+', text(row[-1])):
                last = text(row[-1])
                if len(row) > 3 or last.lower().startswith('location') or len(row) == 3:
                    cell = row[-1]
            for nxt in rows[i + 1:i + 3]:
                if nxt and text(nxt[0]).lower().startswith('location'):
                    cell = nxt[0]
                    break
            if cell is None:
                continue
            got = parse_cell([(t[0], re.sub(r'^Location:\s*', '', t[1]), *t[2:]) if t[0] in ('t', 'b') else t
                              for t in cell])
            if got:
                found.setdefault('m' + str(move), []).extend(got)
    return found


# ---------------------------------------------------------------- main

def main():
    raw = sys.argv[sys.argv.index('--raw') + 1] if '--raw' in sys.argv else os.path.join(ROOT, 'tools', 'items', 'raw')
    report = '--report' in sys.argv
    items = load_json(os.path.join(DATA, 'items.json'))['i']
    items_by_norm = {norm(r[1]): r[0] for r in items}
    for r in items:  # Serebii still calls the feathers "Wings"
        if r[1].endswith(' Feather'):
            items_by_norm.setdefault(norm(r[1][:-8] + ' Wing'), r[0])
    SPECIES.update(norm(r[1]) for r in load_json(os.path.join(DATA, 'core.json'))['species'])
    de_sp = load_json(os.path.join(DATA, 'de.json')).get('sp') or {}
    for r in load_json(os.path.join(DATA, 'core.json'))['species']:
        if str(r[0]) in de_sp:
            SPECIES_DE[norm(r[1])] = de_sp[str(r[0])][0]
    de_places = german_places()
    dex = {}  # game id -> item id -> rows, from the itemdex pages
    ddir = os.path.join(raw, 'itemdex')
    for f in sorted(os.listdir(ddir)) if os.path.isdir(ddir) else []:
        html = read_html(os.path.join(ddir, f))
        m = re.match(r'<!-- item: (.+?) -->', html)
        iid = items_by_norm.get(norm(m.group(1))) if m else None
        if iid is None:
            continue
        for g, rows in parse_itemdex(html).items():
            dex.setdefault(g, {})[str(iid)] = rows
    for g in GAMES:
        ip = os.path.join(raw, f'{g}-items.html')
        if not os.path.exists(ip):
            log(f'{g}: no item page')
            continue
        unknown = set()
        aq = parse_items(read_html(ip), items_by_norm, unknown)
        aq.update(dex.get(g, {}))  # each item's own page is more complete than the game's list
        game = load_json(os.path.join(DATA, f'game-{g}.json'))
        tm_to_move = {v: int(k) for k, v in (game.get('tm') or {}).items()}
        for f in sorted(os.listdir(raw)):
            if f.startswith(f'{g}-tms-'):
                for k, v in parse_tms(read_html(os.path.join(raw, f)), tm_to_move).items():
                    aq.setdefault(k, []).extend(v)
        path = os.path.join(DATA, f'items-{g}.json')
        d = load_json(path)
        keep = set(map(str, d['a'])) | {k for k in aq if k.startswith('m')}
        places, notes, out = {}, {}, {}
        for key in sorted(aq, key=lambda k: (k[0] == 'm', int(k.lstrip('m')))):
            if key not in keep:
                continue
            rows, seen = [], {}
            for kind, name, note in aq[key]:
                if PLACE_DE.get(name) == '':
                    continue
                if (kind, name, note) in seen:
                    seen[(kind, name, note)][3:] = [seen[(kind, name, note)][3] + 1 if len(seen[(kind, name, note)]) > 3 else 2]
                    continue
                if name not in places:
                    places[name] = len(places)
                ni = -1
                if note:
                    if note not in notes:
                        notes[note] = len(notes)
                    ni = notes[note]
                row = [kind, places[name], ni]
                seen[(kind, name, note)] = row
                rows.append(row)
            out[key] = rows
        d['ap'] = [[p, place_de(p, de_places)] for p in places]
        d['an'] = [[n, note_de(n)] for n in notes]
        d['aq'] = out
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(d, f, ensure_ascii=False, separators=(',', ':'))
        n_de = sum(1 for en, de in d['ap'] if de != en or place_key(en) in de_places)
        log(f'{g}: {sum(1 for k in out if not k.startswith("m"))} items, {sum(1 for k in out if k.startswith("m"))} TMs,'
            f' {len(places)} places ({n_de} with a German name), {len(notes)} notes'
            + (f'; not matched: {sorted(unknown)[:30]}' if report and unknown else ''))


if __name__ == '__main__':
    main()
