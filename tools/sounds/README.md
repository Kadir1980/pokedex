# Sounds

## Jingles, hits and places: `build_music.py`

Short pieces of our own, written down as notes in the script (`PIECES`) and played with recorded instruments:
harp, glockenspiel, marimba, strings, brass, woodwinds, timpani, cymbals and drums of
[VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) (CC0).

found, levelup, won, win, badge, setoff, lose, start, heal, buff, down, change, recall, sparkle, ding, ping, ko, fell,
curse, secret, hit1–3, hith1–3, boom, thud

The places of the Battle Frontier (`snd/air`) are cut from the field recordings of
[Blanket](https://github.com/rafaelmardojai/blanket) (`SOUNDS_LICENSING.md` there): birds (kvgarlic, CC0), wind
(felix.blume, CC0), stream (gluckose, CC0), fire (ezwa, public domain), night (Lisa Redfern, public domain), people
(stephan, public domain), rain (alex36917, CC BY), waves (Luftrum, CC BY).

`python3 -I build_music.py <vsco-2-ce> <blanket> <effects of build_sounds.py> <out> [name ...]` (needs numpy, scipy and
ffmpeg). It also gives some dull effects more of what a phone can play (`LIFT`). An iPhone's speaker has nothing below
about 350 Hz: check that a new sound has at least a third of its energy above that.

## Effects: `build_sounds.py`

Cut from CC0 sound effects (public domain, no credit needed, credited anyway):

| Sounds | Source | Author |
| --- | --- | --- |
| crack (chop), metal (metal pot), slash (knife slice) | RPG Audio | Kenney |
| blast, slime | Sci-fi Sounds | Kenney |
| click, toggle | Interface Sounds | Kenney |
| fire, water, elec, ice, rain, snow | Basic Spell Impacts | lentikula |
| grass, earth, wind, sand | Druid Spell Impacts | lentikula |
| psychic, fairy, sun | Healing Spell Impacts | lentikula |
| throw, whoosh | Air Woosh Move | Almitory |
| pop | 3 Pop Sounds | wubitog |
| rock | 75 CC0 breaking/falling/hit SFX | rubberduck |

Most come from untamedpixels' compilation [150 Combat Sound Effects](https://opengameart.org/content/150-combat-sound-effects)
(its `LICENSES.txt` lists the original packs), the others from OpenGameArt; single files were taken from the
[zuujis-cc0](https://github.com/zuujis-cc0) mirrors (`opengameart-sound-effect*`, `opengameart-kenney-sound-effect`).

`build_sounds.py` cuts each file, plays some backwards, fades them, sets them all to the same loudness and
encodes mono MP3s (44.1 kHz, 96 kbit/s): `python3 -I build_sounds.py <downloads> <out>`. The names in the first list
above are made by `build_music.py` now.
