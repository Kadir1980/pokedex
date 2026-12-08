"""Shiny-locked encounters per game, from PKHeX's encounter definitions (data the legality checker uses).
usage: python3 -I build/shinylock.py <PKHeX repo dir> <app dir>   ->  data/shinylock.json {game: [[species, "Name @ Place"], ...]}"""
import json, os, re, sys

PK, APP = sys.argv[1:3]
D = os.path.join(PK, 'PKHeX.Core/Legality/Encounters/Data')
FILES = {'hgss': 'Gen4/Encounters4HGSS.cs', 'bw': 'Gen5/Encounters5BW.cs', 'b2w2': 'Gen5/Encounters5B2W2.cs', 'xy': 'Gen6/Encounters6XY.cs',
         'oras': 'Gen6/Encounters6AO.cs', 'sm': 'Gen7/Encounters7SM.cs', 'usum': 'Gen7/Encounters7USUM.cs', 'lgpe': 'Gen7/Encounters7GG.cs',
         'swsh': 'Gen8/Encounters8.cs', 'bdsp': 'Gen8/Encounters8b.cs', 'sv': 'Gen9/Encounters9.cs'}
out = {}
for gid, f in FILES.items():
    seen, lst = set(), []
    for line in open(os.path.join(D, f), encoding='utf-8'):
        if not re.search(r'Shiny = (Shiny\.)?Never', line):
            continue
        m = re.search(r'Species = (\d+)', line)
        if not m:
            continue
        sp = int(m.group(1))
        note = (line.split('//', 1)[1].strip() if '//' in line else '')
        note = re.sub(r'\s+', ' ', note)[:60]
        if (sp, note) in seen:
            continue
        seen.add((sp, note))
        lst.append([sp, note])
    out[gid] = lst
    print(gid, len(lst), [x[1] for x in lst][:6])
json.dump(out, open(os.path.join(APP, 'data/shinylock.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
