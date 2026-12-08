# Pokédex

An ad-free Pokédex for playing the main-series Pokémon games, in English and German. Pick your game and everything follows it: regional Pokédex, types and stats for that generation, moves, locations, Pokédex entries and the teams of Gym Leaders, the Elite Four and Champions.

Three tabs: **Home** shows your next battle on top and opens every tool (trainers, moves, items and TMs, locations, type chart, EV training, abilities, natures), **Pokédex** in the middle, **Team** on the right. Settings (language, game, offline use, My run, Living Dex) sit behind the gear in the top corner; My run and the Living Dex can be switched off there, and your progress stays saved.

The Team tab builds teams per game: level, nature, ability, moves, IVs and EVs (DVs in Generations 1–2), real stats, shared weaknesses, move coverage, an overview of every battle in the game grouped by place (how many opponents your team answers, and with which Pokémon), suggestions for gaps, a side-by-side comparison of two teams (from any games), and Pokémon Showdown import and export.

**Home → My run** is an overview of your playthrough: the next battle with its level cap and how your team does against it, your team with members above the cap, a box and a graveyard for Nuzlocke runs, the places still open before the next battle, the battles you won with the day, and rules (dupes clause, shiny clause, gifts as extras, level cap). Tick off the trainers you beat and the app also shows a Pokédex view of what you can catch so far and folds away the places behind you. The battle overview has a damage check for each opponent, every Pokémon page a catch-chance sheet, the Living Dex (switched on in the settings) marks caught and shiny Pokémon, **Home → EV training** ranks the places for each stat, the team page lists upcoming evolutions and moves, and teams can be shared as a link. The Pokédex search also finds moves, abilities, items, trainers and places.

The trainer list follows the story: every battle in the order you meet it, grouped by place (the Elite Four and the Champion share one group). Every trainer page also suggests counters: Pokémon you can catch before that battle in your game, ranked by an estimated 1-on-1 fight against each member of the opponent's team.

**Home → Items & TMs** lists the items of your game with their effect, price, who holds them (wild Pokémon and trainers), which evolutions need them and which Pokémon use them most in competitive play. For Generations 1–3, Platinum and HeartGold & SoulSilver it also shows where each item and TM lies on the map. In the team builder every Pokémon can hold an item: the most used items on Pokémon Showdown come first, and one tap applies the most common set (item, ability, moves, nature, EVs).

**Home → Battle** fights any trainer of your game, or classic battles from other games (Red on Mt. Silver, Cynthia, Leon…), with one of your teams. The battles run on Pokémon Showdown's battle engine with the rules of the opponent's game; the trainer picks moves like trainers in the games do and only switches when a Pokémon faints. It can also play 100 battles on its own and show how often your team wins. Battles are animated (Poké Balls, attacks in their type colour, Mega Evolution, Z-Moves, Dynamax, Tera, weather), with sound effects for every step (CC0 recordings and designed sounds); the speaker button in a battle or the settings turn them off. Turns that leave no choice, like the second turn of Dig or recharging after Hyper Beam, play on their own. Battle text is in English.

**Home → Pokémon Champions** keeps up with Pokémon Champions on its own. The start page always shows the current ranked season and how long it has left; the page behind it has the season and regulation dates, everything the current regulation added (Pokémon, Mega Evolutions, items, moves, balance changes), earlier updates back to launch, the most used Pokémon on the Showdown ladder with their builds (moves, items, ability, nature and stat points, teammates) for Doubles and Singles, all usable Pokémon, Megas and items, and the rules. A GitHub Action (`.github/workflows/champions.yml`) runs `tools/champions/build.py` every six hours and commits `data/champions.json` when something changed, with the date it first saw each change; the app loads the newest copy from GitHub and keeps the last one for offline use.

**Home → Who's that Pokémon?** is a mini game: guess the silhouette within 30 seconds, with a new hint every 5 seconds (type, generation, category, the letters of the name, the Pokédex entry).

## Install on an iPhone

1. Open https://kadir1980.github.io/pokedex/ in Safari.
2. Tap Share, then **Add to Home Screen**.
3. Open it from the new icon. It runs full screen, remembers your game, language and last screen, and works offline once you tap **Settings → Save for offline use**. While it's open it checks for new versions and offers to reload.

## Data

- Pokédex data, sprites and artwork: [PokéAPI](https://pokeapi.co) (pokeapi/pokeapi and pokeapi/sprites).
- Boss teams: [nuzlocke.data](https://github.com/domtronn/nuzlocke.data), checked against [diballesteros/nuzlocke](https://github.com/diballesteros/nuzlocke) and PokémonDB.
- Trainer pictures: the in-game sprites of Generations 1–5 from the [Smogon sprite repository](https://github.com/smogon/sprites) (canonical sprites only; property of Nintendo / Game Freak / The Pokémon Company).
- Battles: [Pokémon Showdown](https://github.com/smogon/pokemon-showdown)'s simulator (MIT License), packaged by [pkmn/ps](https://github.com/pkmn/ps) (MIT License), bundled into `battle-engine.js`.
- Battle sounds (`snd/`, all CC0): [Kenney](https://kenney.nl) (Impact Sounds, RPG Audio, Sci-fi Sounds, Interface Sounds, Music Jingles), [lentikula](https://lentikula.itch.io) (Basic, Druid and Healing Spell Impacts), Almitory (Air Woosh Move), wubitog (3 Pop Sounds) and rubberduck (75 CC0 breaking/falling/hit SFX), most of them from untamedpixels' [150 Combat Sound Effects](https://opengameart.org/content/150-combat-sound-effects) on OpenGameArt. How they were cut is in `tools/sounds`.
- Items and icons: PokéAPI. Item locations for Generations 1–3, Platinum and HeartGold & SoulSilver: the [pret](https://github.com/pret) disassemblies and decompilations (pokered, pokeyellow, pokegold, pokecrystal, pokeruby, pokeemerald, pokefirered, pokeplatinum, pokeheartgold).
- Pokémon Champions: regulation, roster, Megas, items and move changes from Pokémon Showdown's Champions data (`config/formats.ts`, `data/mods/champions`); meta builds from Smogon's monthly usage statistics as converted by [pkmn/smogon](https://github.com/pkmn/smogon); season dates from [Bulbapedia](https://bulbapedia.bulbagarden.net/wiki/Ranked_Battles_Seasons_in_Pok%C3%A9mon_Champions) (with Serebii as a fallback).
- Most used items and sets: Pokémon Showdown's public usage stats via [pkmn/smogon](https://github.com/pkmn/smogon); which items Sword & Shield and Scarlet & Violet still have: [@pkmn/dex](https://github.com/pkmn/ps) (MIT).

Pokémon and all related names are trademarks of Nintendo, Creatures and Game Freak. This is a personal fan reference.
