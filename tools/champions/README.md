# Pokémon Champions data

`build.py` writes `data/champions.json` for the app's Champions page. It needs only Python 3.9+ and runs
every six hours in GitHub Actions (`.github/workflows/champions.yml`), which commits the file to `main` and
`gh-pages` when it changed.

What it reads, fresh on every run:

- **Pokémon Showdown** (raw files from GitHub): the newest Champions regulation and its rules in
  `config/formats.ts`, and what is usable in `data/mods/champions` on top of the base data: Pokémon,
  Mega Evolutions, items, moves, abilities and move numbers.
- **Usage statistics**: Smogon's monthly reports of the Showdown ladder as converted by pkmn
  (`pkmn/smogon`: `data/stats/gen9championsvgc2026.json` and `gen9championsbattlestadiumsingles.json`,
  matched to their month and regulation through `smogon/latest.json`). The top 40 Pokémon of Doubles and
  Singles are kept with their moves, items, abilities, natures with stat points, and teammates.
  For the team builder (`data/champions-game.json`) every Pokémon on at least 0.1 % of teams gets usage
  numbers and up to four builds; the app marks builds under 1 % as less common.
- **Season dates**: Bulbapedia's list of ranked seasons through the MediaWiki API, with Serebii's season
  pages as a fallback. New seasons are added; dates already in the file are never changed or removed.

`state.json` is what the last run saw. When a run finds something new (Pokémon, Megas, items, moves,
abilities, changed move numbers, a new regulation), it adds an entry to the update history with the date
it first saw it. `--history <pokemon-showdown clone>` rebuilds that history from the Showdown commits that
mark each regulation (`HISTORY_REFS`).
