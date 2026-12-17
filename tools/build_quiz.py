"""data/quiz.json: a small file for the "Guess the Pokémon" widget in the Claude app (about 70 KB instead of
core.json's 290 KB). One row per species in its default form:
[national number, English name, genus, generation, first type, second type ("" if none), [base stats]].
The widget opens a guessed Pokémon in the app with …/pokedex/#mon=<number>.

usage: python3 -I tools/build_quiz.py   (after core.json changes; build_app.py then updates files.json)
"""
import json
import os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def main():
    core = json.load(open(os.path.join(ROOT, 'data', 'core.json'), encoding='utf-8'))
    types = {t[0]: t[1] for t in core['types']}
    species = {s[0]: s for s in core['species']}
    rows = []
    for m in core['mon']:
        pid, sid, name, _label, ts, stats = m[:6]
        if pid != sid or sid not in species:
            continue
        s = species[sid]
        rows.append([pid, name, s[2], s[3], types[ts[0]], types[ts[1]] if len(ts) > 1 else '', stats])
    rows.sort()
    out = os.path.join(ROOT, 'data', 'quiz.json')
    with open(out, 'w', encoding='utf-8') as fh:
        json.dump({'v': 1, 'p': rows}, fh, ensure_ascii=False, separators=(',', ':'))
    print(len(rows), 'Pokémon,', os.path.getsize(out) // 1024, 'KB')


if __name__ == '__main__':
    main()
