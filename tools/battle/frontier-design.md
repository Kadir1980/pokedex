# Battle Frontier v2: a floor roguelike (user asked 09:01: start at Lv 5, floors with events/enemies, real roguelike)

Keep from v1: engine change (start hp, end report), region list, ranks, Hall of Fame, meta, rewards cards UI,
Pokémon Center, end screens, party strip, bar, sheets, CSS base, battle hooks (frMsg/frRecord/frResult/frGuard).

## Run
- Region (8, same as v1) + rank. Start: pick one of the region's 3 starters (STARTERS[g]) at Lv 5, random IVs+nature,
  first non-hidden ability, moves = last 4 level-up moves <= level (FR_GD[g].learn[pid][0]).
- Bag: 5 Poké Balls, 2 Potions. Money ₽3000.
- Floors 1-8: story segment ending at gym k (GD.prog.s[0] order; areas whose prog.a step lies in the segment;
  hgss: first 8 gyms). Floor 9 "Pokémon League": Victory Road areas, then E4 x4 + Champion in a row.
- Floor map (Slay the Spire style): 4 rows x up to 3 columns, edges to |col diff|<=1, then the boss.
  Node kinds: wild, trainer, elite (rival/villain boss of that segment, real team), event (?), mart, center.
  Row 4 always has a center option; a mart somewhere in rows 2-3; elite in row 3 or 4 when the segment has one.
- Whole party (alive, in party order) fights; first is the lead. Reorder in party sheet. HP carries over.
  Lose = all fainted = run over.
- Wild node: encounter screen (sprite, level, types, shiny 1/64): Battle / Throw a ball now (full HP) / Run.
  After a win: catch screen, balls from bag, chance = catchP(rate, maxhp, 15%, ball); fail -> 25% flee.
- Trainer: 1-3 Pokémon from the floor pool at pool max +1..2; prize ₽40 x top level; small reward pick (3 cards).
- Elite/boss: real team (bossTeam + bossSet, real levels + rank). Prize ₽80/₽100 x top level. Big reward pick. Badge.
- Experience: Gen 5 formula x FR_EXP (tune), x1.5 trainers; every alive party member gets it (modern Exp. Share).
  Growth formulas per SP[sid].growth. Level-ups: new level-up moves (auto when <4, else prompt), evolutions at
  m[5] level (non-level methods: Lv 32; branched: choose). Evolution targets limited to sid <= region max.
- Rare Candy +1 level. Items used from the Bag outside battle.
- Mart: Poké/Great(floor>=3)/Ultra(floor>=5) Balls, Potion/Super/Hyper(floor>=4)/Revive, sometimes a TM or held item.
- Events: hidden item, hot spring (heal 50%), gambler (₽), old man tutor (TM move), shady trade, legendary sighting
  (rare), shiny swarm, mysterious egg (hatches after 3 nodes).
- Wild battle text: "A wild X appeared!" instead of "sent out".
- Rank: Normal +0, Hard +2 lv & smart bosses, Expert +4 & smart all & center half, Master +6 & centers 25%.
