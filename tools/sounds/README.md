# Battle sounds

`snd/*.mp3` are cut from CC0 sound effects (public domain, no credit needed, credited anyway):

| Sounds | Source | Author |
| --- | --- | --- |
| hit1–3, hith1–3 (punches) | Impact Sounds | Kenney |
| crack (chop), metal (metal pot), slash (knife slice) | RPG Audio | Kenney |
| boom, blast, slime | Sci-fi Sounds | Kenney |
| click, toggle, ping, ding | Interface Sounds | Kenney |
| start, win, lose | Music Jingles | Kenney |
| fire, water, elec, ice, rain, snow | Basic Spell Impacts | lentikula |
| grass, earth, wind, sand | Druid Spell Impacts | lentikula |
| heal, buff, sparkle, recall, down, change, psychic, fairy, sun | Healing Spell Impacts | lentikula |
| throw, whoosh | Air Woosh Move | Almitory |
| pop | 3 Pop Sounds | wubitog |
| thud, rock | 75 CC0 breaking/falling/hit SFX | rubberduck |

Most come from untamedpixels' compilation [150 Combat Sound Effects](https://opengameart.org/content/150-combat-sound-effects)
(its `LICENSES.txt` lists the original packs), the others from OpenGameArt; single files were taken from the
[zuujis-cc0](https://github.com/zuujis-cc0) mirrors (`opengameart-sound-effect*`, `opengameart-kenney-sound-effect`).

`build_sounds.py` cuts each file, plays some backwards, fades them, sets them all to the same loudness and
encodes mono MP3s (44.1 kHz, 96 kbit/s): `python3 -I build_sounds.py <downloads> <out>`.
