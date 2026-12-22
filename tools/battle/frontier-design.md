# Battle Frontier: design

A roguelike run through one region, like PokéRogue and Slay the Spire. Fun comes first: every room is a choice,
every reward changes the run, and losing costs one evening at most. Code: `src/js/features/frontier/`.

## A run
- Region (8), starter (`STARTERS[g]`, Lv. 5, IVs of at least 20) and rank. Then one of three gifts: a second Pokémon,
  Rare Candies, a held item, a charm, Great Balls or money. It makes every start different and the first Gym fairer.
- Bag: 5 Poké Balls, 2 Potions, ₽3000. Items are used outside battle only.
- All Pokémon that can fight battle in party order; damage stays. All fainted = the run is over.
- Floors 1-8: the story between two Gym Leaders (`GD.prog.s[0]` gives the order, `prog.a[i]` the step of each area).
  Floor 9: the way to the League, then four of the Elite Four and the Champion without a Center.
- After a Gym Leader everyone rests: half of what a Pokémon Center heals at that rank.

## The map
- 4 rows (2 on floor 9) of 2-3 rooms, linked to the neighbours in the next row (always at least two ways on), then the boss.
- The last row always has a Center, a Mart is on every floor but the first, the rival or villain in row 3 or 4.
- Floor 1 has only wild Pokémon in its first row and few rooms without a battle: a lone starter has to grow.
- The level of a room climbs from the last Gym Leader's to this one's, but never far above your best Pokémon. Wild
  Pokémon are those that really live there at about that level.

## Rooms
- Wild: battle, throw a ball right away (full HP) or run. After a win throw balls with `catchP` (15% HP); a miss
  scares it away 1 time in 4. Running during a wild battle always works and keeps the damage.
- Trainer: 2-3 Pokémon by trainer class (a Bug Catcher likes Bug types), grown for their level; small reward (1 of 3).
- Rival or villain: the real team, the rival counters your starter; big reward (1 of 3).
- Events: item, hot spring, gambler, move tutor, trade, egg (3 battles), shrine (60% big reward, 40% lose 30% HP),
  legendary (rare, from floor 3, never runs away).
- Rewards can be rolled again for money; the price doubles each time.
- Charms last the whole run: Lucky Egg, Amulet Coin, Soothe Bell, Honey.

## Experience
- Generation 5 formula × 3 for everyone still standing. On top, the Gym Leader pulls everyone to their level
  (`frPace`): faster behind it, slower past it. Without that, a way through shops, events and Centers left the team far
  too weak for the boss, and a way with many battles outgrew the rest of the run.
- Evolutions without a level (stones, trades, friendship) happen at Lv. 32; branched ones ask.

## Ranks
| Rank | Levels of all foes | Think ahead | Center |
| --- | --- | --- | --- |
| Normal | as in the game | Gym Leaders from floor 5 on, League | 100% |
| Hard | up to +2 | rivals, villains, all bosses | 100% |
| Expert | up to +4 | every trainer | 50% |
| Master | up to +6 | every trainer | 25% |

## Balance
`node tools/battle/frontier_sim.mjs` plays whole runs with a simple bot. Aim on Normal: it gets past floor 1 in about
9 of 10 runs and becomes Champion in 10-20%. `frontier_xpsim.py` is the older check of the experience factor alone.
