"""Tidies place names in the app's data: typos from the sources (Vermillion, Fuschia, Virdian), PokéAPI's
lowercase sub-areas ("Bill's house", "2f", "Ss anne dock"), filler like "(Area)" or "Slateport City
(Slateport City)", numbered "Unknown area 303" parts, and German names that kept an English part.

usage: python3 -I tools/fix_names.py            (rewrites data/*.json in place; safe to run again)
Runs after tools/items/build_acquisition.py in the "Item locations" workflow, since Serebii spells some
gyms the old way too.
"""
import glob
import json
import os
import re

DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')

TYPOS = [('Vermillion', 'Vermilion'), ('Fuschia', 'Fuchsia'), ('Virdian', 'Viridian'), ('Cinnibar', 'Cinnabar'), ('Mt Moon', 'Mt. Moon')]

# English sub-area names as the games write them
EN = [
    ('Mt moon square', 'Mt. Moon Square'), ('Ss anne dock', 'S.S. Anne Dock'), ('Silph co', 'Silph Co.'), ('Poke Mart', 'Poké Mart'),
    ('Pokemon center', 'Pokémon Center'), ('Pokemon', 'Pokémon'), ('Department store', 'Dept. Store'), ('Dyes house', "Dye's House"),
    ('Trainers school', "Trainers' School"), ('Totems den', "Totem's Den"), ('Elite four', 'Elite Four'), ('team rocket', 'Team Rocket'),
    ('West Of', 'West of'), ('Poni island', 'Poni Island'), ('Ulaula island', "Ula'ula Island"), ('Hauoli outskirts', "Hau'oli Outskirts"),
    ('Pewter museum of science', 'Pewter Museum of Science'), ('Oreburgh mining museum', 'Oreburgh Mining Museum'),
    ('Magnet train station', 'Magnet Train Station'), ('Fossil restoration center', 'Fossil Restoration Center'),
    ('Ultra space wilds', 'Ultra Space Wilds'), ('Rumination field', 'Rumination Field'),
]
# a building or room after a name gets capitals: "Bill's house" -> "Bill's House", "Game corner" -> "Game Corner"
NOUN = re.compile(r"^(?:[A-Z][\w'’.]*\s)+(house|mansion|corner|gate|museum|dojo|association|station|condominiums|district|crater|deep sea|desert|forest|jungle|plant|ruin|cave|cliff|rocky|water)$")

DE = {
    'Main Area': 'Hauptgebiet', 'Entrance': 'Eingang', 'Inside': 'innen', 'Summit': 'Gipfel', 'Apex': 'Spitze', 'Cliff': 'Klippe', 'Crag': 'Felsen',
    'Cavern': 'Höhle', 'Deep': 'Tiefe', 'Waterfall': 'Wasserfall', 'Beachfront': 'Strand', 'High tide': 'Flut', 'Low tide': 'Ebbe', 'Center': 'Mitte',
    'Northwest': 'Nordwesten', 'West': 'Westen', '1F top': 'EG oben', 'Abandoned site': 'verlassene Stätte', 'Aether house': 'Æther-Haus',
    'Celadon mansion': 'Prismania-Villa', "Dye's House": 'Dyes Haus', 'East cave': 'Osthöhle', 'Elite four defeated': 'nach der Top Vier',
    'Eterna condominiums': 'Ewigenau-Apartments', 'Farthest hollow': 'hinterste Senke', 'Fighting dojo': 'Kampf-Dojo', 'Game corner': 'Spielhalle',
    'Island House': 'Inselhaus', "Leon's Room": 'Delions Zimmer', 'Magnet train station': 'Magnetbahnhof', 'Mt moon square': 'Mondberg-Platz',
    'Northwest House': 'Haus im Nordwesten', 'Southwest House': 'Haus im Südwesten', 'Oreburgh mining museum': 'Bergbaumuseum',
    'Outer cape': 'äußeres Kap', 'Pokemon center': 'Pokémon-Center', 'Poni island reached': 'ab Poni', 'Ulaula island reached': 'ab Ula-Ula',
    'Prize corner': 'Preisbörse', 'Shopping district': 'Einkaufsviertel', 'Silph co': 'Silph Co.', 'Ss anne dock': 'Anleger der M.S. Anne',
    'Surf association': 'Surfverband', 'Throne room': 'Thronsaal', 'Totems den': 'Herrscherbau', 'Trial site': 'Prüfungsort',
    'Ultra crater': 'Ultra-Krater', 'Ultra deep sea': 'Ultra-Tiefsee', 'Ultra desert': 'Ultra-Wüste', 'Ultra forest': 'Ultra-Wald',
    'Ultra jungle': 'Ultra-Dschungel', 'Ultra plant': 'Ultra-Kraftwerk', 'Ultra ruin': 'Ultra-Ruine', 'Ultra space wilds cave': 'Ultra-Wildnis, Höhle',
    'Ultra space wilds cliff': 'Ultra-Wildnis, Klippe', 'Ultra space wilds rocky': 'Ultra-Wildnis, Felsen', 'Ultra space wilds water': 'Ultra-Wildnis, Wasser',
    'Dark': 'Unlicht', 'Dragon': 'Drache', 'Electric': 'Elektro', 'Fairy': 'Fee', 'Fighting': 'Kampf', 'Fire': 'Feuer', 'Flying': 'Flug', 'Ghost': 'Geist',
    'Bug': 'Käfer', 'Ice': 'Eis', "Bill's Haus": 'Bills Haus', "Zygarde's Raum": 'Zygardes Raum', 'Item Raum': 'Item-Raum', 'Heatran Kammer': 'Heatran-Kammer',
    'rückseite': 'Rückseite', 'unterwasser': 'unter Wasser', 'Versteckte Lichtung – Inner area': 'Versteckte Lichtung – innerer Bereich',
    'Versteckte Lichtung – Outer area': 'Versteckte Lichtung – äußerer Bereich', 'Versteckte Lichtung – Near Youngster': 'Versteckte Lichtung – beim Knirps',
    'Versteckte Lichtung – Shrine': 'Versteckte Lichtung – Schrein',
    'Grass': 'Pflanze', 'Ground': 'Boden', 'Poison': 'Gift', 'Psychic': 'Psycho', 'Rock': 'Gestein', 'Steel': 'Stahl', 'Water': 'Wasser',
}
DIRS = {'North East of': 'nordöstlich von', 'South East of': 'südöstlich von', 'North of': 'nördlich von', 'South of': 'südlich von', 'East of': 'östlich von', 'West of': 'westlich von', 'West Of': 'westlich von'}


def typos(s):
    for a, b in TYPOS:
        s = s.replace(a, b)
    return s


def split(name):
    m = re.match(r'^(.*?) \(([^()]*)\)$', name)
    return (m.group(1), m.group(2)) if m else (name, None)


def en_area(name):
    name = typos(name)
    base, sub = split(name)
    if sub is None:
        return name
    if sub == 'Area' or sub == base or base.endswith(f'({sub})'):
        return base
    for a, b in EN:
        sub = re.sub(r'\b' + re.escape(a) + r'\b', b, sub)
    sub = re.sub(r'\b(B?\d+)f\b', lambda m: m.group(1) + 'F', sub)
    if NOUN.match(sub) or re.match(r'^(Ultra|Game|Prize|North|West|Cave|Fighting|Nacrene|Eterna|Surf|Police|Aether|Lighthouse|Throne|Dining|Shopping) [a-z]', sub):
        sub = ' '.join(w if w in ('of', 'the') or w[:1].isupper() else w[:1].upper() + w[1:] for w in sub.split(' '))
    return f'{base} ({sub})'


def de_area(name, en_name, en_to_de):
    base, sub = split(name)
    if sub is None:
        return name
    if sub == base or base.endswith(f'({sub})'):
        return base
    if sub in DE:
        return f'{base} ({DE[sub]})'
    m = re.match(r'^Area (\d+)$', sub)
    if m:
        return f'{base} (Bereich {m.group(1)})'
    m = re.match(r'^(B?)(\d+)f$', sub)  # floors the way the German games count them: 2F is 1.OG, B1F is 1.UG
    if m:
        n = int(m.group(2))
        return f"{base} ({n}.UG)" if m.group(1) else f"{base} ({'EG' if n == 1 else f'{n - 1}.OG'})"
    for k, v in DIRS.items():
        if sub.startswith(k + ' '):
            place = sub[len(k) + 1:]
            return f'{base} ({v} {en_to_de(place)})'
    return name


def place_de(table):
    def f(place):
        if place in table:
            return table[place]
        for k, v in table.items():
            if k.startswith(place + ' '):
                return v
        return place
    return f


def number_unknown(names, word):
    """'Victory Road (Unknown area 71)' and its siblings become 'Victory Road (Section 1)', 'Section 2'…"""
    count = {}
    out = []
    for n in names:
        m = re.match(r'^(.*) \((?:Unknown area|unbekannter Bereich) \d+\)$', n)
        if m:
            count[m.group(1)] = count.get(m.group(1), 0) + 1
            n = f'{m.group(1)} ({word} {count[m.group(1)]})'
        out.append(n)
    return out


def walk(x, f):
    if isinstance(x, str):
        return f(x)
    if isinstance(x, list):
        return [walk(v, f) for v in x]
    if isinstance(x, dict):
        return {f(k): walk(v, f) for k, v in x.items()}
    return x


def save(path, d, old):
    s = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    if s != old:
        with open(path, 'w', encoding='utf-8') as fh:
            fh.write(s)
        print('fixed', os.path.basename(path))


def main():
    for p in sorted(glob.glob(os.path.join(DATA, 'game-*.json'))):
        g = os.path.basename(p)[5:-5]
        old = open(p, encoding='utf-8').read()
        d = json.loads(old)
        en_old = d.get('areas', [])
        d['areas'] = number_unknown([en_area(a) for a in en_old], 'Section')
        for b in d.get('boss', []):
            for k in ('l', 'x', 'n'):
                if isinstance(b.get(k), str):
                    b[k] = typos(b[k])
        save(p, d, old)
        dp = os.path.join(DATA, f'de-game-{g}.json')
        if os.path.exists(dp):
            dold = open(dp, encoding='utf-8').read()
            dd = json.loads(dold)
            de = dd.get('areas', [])
            table = {}
            for e, x in zip(en_old, de):
                table.setdefault(split(e)[0], split(x)[0])
            dd['areas'] = number_unknown([de_area(x, e, place_de(table)) for x, e in zip(de, en_old)], 'Abschnitt')
            save(dp, dd, dold)
    for p in sorted(glob.glob(os.path.join(DATA, 'items-*.json'))) + [os.path.join(DATA, 'de.json')]:
        old = open(p, encoding='utf-8').read()
        save(p, walk(json.loads(old), typos), old)


if __name__ == '__main__':
    main()
