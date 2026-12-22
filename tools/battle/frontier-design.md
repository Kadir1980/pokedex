# Battle Frontier: design

A roguelike run through one region, with ideas from The Binding of Isaac (rooms to explore, boons, deals), PokéRogue
(catching, growing) and Slay the Spire (ranks). Fun comes first: no two runs should feel the same, and luck may
overpower you. Code: `src/js/features/frontier/`.

## A run
- Region (8), starter (`STARTERS[g]`, Lv. 5, IVs of at least 20) and rank. Then one of three gifts: a second Pokémon,
  a boon, Rare Candies, a held item, a charm, Ultra Balls or money.
- Bag: 2 Poké Balls, 3 Potions, ₽3000. Items are used outside battle only.
- All Pokémon that can fight battle in party order; damage stays. All fainted = the run is over.
- Floors 1-8: the story between two Gym Leaders (`GD.prog.s[0]` gives the order, `prog.a[i]` the step of each area).
  Floor 9: the way to the League, then four of the Elite Four and the Champion back to back.

## The map (`map.js`)
- Rooms are dug on a grid of 3 lanes and 13 rows with doors between neighbours, then moved off their places (`frLay`).
  Each floor draws one of four shapes (`FR_SHAPES`): a long trail, a tree of side ways, or ways that meet again.
  The Gym Leader stands at the end of the longest way; treasure, special rooms, the Mart and the Center are in dead ends.
- The map is one to three screens tall and scrolls. It is a painted world (`world.js`): every floor rolls a land that fits
  the Gym's type, an hour of the day, maybe weather, and how much water, forest and rock there is (`frMood`), never the
  same land twice in a row. Rivers, bridges, cliffs, groves and wild Pokémon grow around the rooms.
- Rooms are buildings and things in that world. Land nobody has seen lies under clouds that part. Your lead walks along the
  roads and the page follows. Tap a wild Pokémon and it jumps and cries; nobody tells the player.
- You see the rooms you have been in and those behind their doors. Known land is bright, the rest of the floor is dark.
- Floors grow: about 12 rooms on the first, 20 on the eighth. A run is about 100 rooms and 70 battles.
- The Gym Leader's door stays shut until every rival and villain of the floor is beaten (`frShut`). They stand anywhere.
- After the Gym Leader the stairs are open; the rest of the floor can still be explored. Whoever has seen every room
  finds a secret one.
- The level of a room climbs from the last Gym Leader's to this one's with the distance and with every room you have
  been in, but never far above your best Pokémon.

## Rooms
- Encounter (`meet.js`, one per floor, on floor 1 next to the start): the only regular way to a new teammate. 30 places
  with a story (`FR_MEETS`: land, Pokémon, first floor), the words in `meet-text.js`, the picture in `props.js`. You can
  walk on. Whoever goes to it is tested in a battle, then it comes along with a free Friend Ball: 92% a throw, as often
  as it takes, it never runs away. In 42% of them there is more to it (`FR_TWISTS`: hurt, a gift, a boon, a curse, its
  parent, its owner, twins, a thief, a disguise...), and nobody says so before. On the map it is a dark shape behind a
  bush. On floors 1-3 only small ones test you, and no Ghosts while all you have may be Tackle.
- Wild: battle or run. An ordinary one stays wild; a win gives experience and sometimes drops something (34%), then the
  walk goes on by itself. Only a shiny one, an alpha or a legendary one can be caught, right away or after a win
  (`catchP`, 35% HP); a miss scares it away 1 time in 3. Running always works and keeps the damage.
- Trainer: 2-3 Pokémon by trainer class; small reward (1 of 3). Rival or villain: the real team; big reward.
  Before a battle you see the trainer, their top level and their Poké Balls, never the team, and you can turn back; they
  wait, and the way past them stays closed.
- Events: item, hot spring, gambler, move tutor, trade, egg (3 battles), shrine (60% big reward, 40% lose 30% HP),
  legendary (rare, from floor 3, never runs away).
- Pokémon Center: one per floor, asks first, works once. Poké Mart: a few of everything (`FR_STOCK`), more on every
  floor, never filled up again. Above Normal it has more medicine instead of Revives.
- Special rooms: treasure (a boon), library (one of three moves), cursed room (20% HP to get in, one of three cards),
  sacrifice (20% to 50% HP a step; it can kill, even the last one, and that ends the run), dice, Game Corner, lab,
  alpha (a wild Pokémon with a boon), secret.
- After a Gym Leader a door may open (40%, or 80% when nobody fainted): a dark deal (a strong boon for a price) or a
  light gift. Taking dark deals closes the light for the rest of the run; walking away opens it more often.

## Boons, curses, omens (`boons.js`)
- 34 powers in three tiers, about 95 abilities and 98 moves nobody should have, 18 type infusions; 20 curses. They
  belong to one Pokémon and stay for the run. Stat factors, HP and types go through `FrontierStream` in `engine.mjs`.
- Foes get boons too: Gym Leaders from floor 2 on, rivals and villains from floor 3 on (`frAura`).
- From floor 2 on nearly every second floor has an omen; it changes a rule and can be seen in the sky.

## Screens
- `frStage` draws every room as a place that fills the page (`stage.js` has the backdrops as SVG, `indoor.js` makes pixel
  pictures of them, with dust, sparks, bubbles or eyes in the dark; 390 x 750 units, `--u` in the
  CSS is one unit). The sky follows the climb: morning on floor 1, night at the League.
- Foe on the right in the distance, your lead on the left in front, the party in a row at the bottom, the way out bottom
  left, the main action bottom right. Orbs, dice, coins, cards and items are touched where they lie.
- Pokémon are as large as they are in life (`frSize`), so a scene has to work with a tiny one and with an Onix.
- Boons and curses are things you recognise (`pics.js`): a glass cannon, a ball and chain. An ability is a figurine of
  the Pokémon known for it, a move an open book with its Pokémon, a type a heart, a vial, a soul or a stone. Rare ones
  shine violet, mythic ones have golden rays, around a curse the air is dark.
- Between the map and a room the picture closes around you and opens again; a fight flashes and runs in as stripes.
- The next two of your team follow on the map, leave prints in snow and sand, and sweat when badly hurt.
- Every place has a quiet sound (`ambience.js`), softer in battle; the switch is in the bag.
- Nothing is explained. Names, a picture and at most a catchphrase; numbers only where the games show them too.

## Experience
- Generation 5 formula x 3 for everyone still standing, pulled to a goal (`frGoal`) that climbs from the last Gym
  Leader's level to this one's with every room you have been in: much faster below it, hardly anything above it
  (`frPace`). Whoever clears a whole floor is ready for its Gym Leader, not stronger than them.
- Rivals and villains have trained too (`frLift`): met late they are as strong as your best three, up to just below the
  Gym Leader, never weaker than in their story.
  On floor 1 they are as strong as you, even when their story says more, and send out two Pokémon at most (floor 2: three).
- The team grows by about one a floor. Balls are only ever found, never sold, and only good for the rare ones.
- Evolutions without a level (stones, trades, friendship) happen at Lv. 32; branched ones ask.

## Ranks
| Rank | Levels of all foes | Think ahead | Center | Fainted |
| --- | --- | --- | --- | --- |
| Normal | as in the game | Gym Leaders from floor 5 on, League | 100% | stay in the team |
| Hard | +1 | rivals, villains, all bosses | 100% | gone for good, their item stays |
| Expert | up to +2 | every trainer | 50% | gone for good |
| Master | up to +4 | every trainer | 25% | gone for good |

## Balance
`node tools/battle/frontier_sim.mjs [regions] [rank] [runs per starter]` plays whole runs with a simple bot. On Normal it
wins 15-25% and gets past floor 1 in more than 9 of 10 runs; on Hard about 5%, on Expert 2%, on Master hardly ever.
