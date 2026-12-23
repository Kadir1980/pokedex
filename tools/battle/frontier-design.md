# Battle Frontier: design

A roguelike run through one region, with ideas from The Binding of Isaac (rooms to explore, boons, deals), PokéRogue
(catching, growing) and Slay the Spire (ranks). Fun comes first: no two runs should feel the same, and luck may
overpower you. Code: `src/js/features/frontier/`.

## A run
- Region (8), starter (`STARTERS[g]`, Lv. 5, IVs of at least 20) and rank, and off you go: nothing to choose at the start.
- Bag: 1 Poké Ball, 2 Potions, ₽3000. Items are used outside battle only.
- All Pokémon that can fight battle in party order; damage stays. Whoever faints is gone for good on every rank, only
  their item stays; there are no Revives. All fainted = the run is over, whoever is still in the box. If both sides go
  down at once and it counts as a win, whoever struck last stays on their feet with 5% HP.
- The team is never larger than the one that waits at the end of the floor (`frCap`, 2 to 6; the Poké Balls under the
  shape at the start of a floor say how many). Everybody else rests in the box (`box.js`).
- Floors 1-8: the story between two Gym Leaders (`GD.prog.s[0]` gives the order, `prog.a[i]` the step of each area).
  Floor 9: the way to the League, then four of the Elite Four and the Champion back to back.

## The box (`box.js`)
- Somebody new with a full team: touch who makes room, or send the new one into the box. Nobody is ever let go.
- The team can be changed between any two rooms (the small PC on the map) and in a Pokémon Center (the big one). It was
  tried with a rule, Centers only: players did not understand it, and the bot got exactly as far without it.
- A floor with a smaller team at its end asks before you set off. In the box nobody learns; everybody gets half of their
  HP back between two floors.

## The map (`map.js`)
- Rooms are dug on a grid of 3 lanes and 13 rows with doors between neighbours, then moved off their places (`frLay`).
  Each floor draws one of four shapes (`FR_SHAPES`): a long trail, a tree of side ways, or ways that meet again.
  The Gym Leader stands at the end of the longest way; special rooms, the Mart and the Center are in dead ends.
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
- Encounter (`meet.js`, one per floor, two from floor 5 on, on floor 1 next to the start): the only regular way to a new teammate. 30 places
  with a story (`FR_MEETS`: land, Pokémon, first floor), the words in `meet-text.js`, the picture in `props.js`. You can
  walk on. Whoever goes to it is tested in a battle, then it comes along with a free Friend Ball: 92% a throw, as often
  as it takes, it never runs away. In 42% of them there is more to it (`FR_TWISTS`: hurt, a gift, a boon, a curse, its
  parent, its owner, twins, a thief, a disguise...), and nobody says so before. On the map it is a dark shape behind a
  bush. On floors 1-3 only small ones test you, and no Ghosts while all you have may be Tackle.
- Wild: battle or run. An ordinary one stays wild; a win gives experience and sometimes drops something (16%), then the
  walk goes on by itself. Only a shiny one, an alpha or a legendary one can be caught, right away or after a win
  (`catchP`, 35% HP); a miss scares it away 1 time in 3. Running always works and keeps the damage.
- Trainer: 1 Pokémon on floor 1, 2 up to floor 5, then 2-3, never more than your team may have; they pay, that is all.
  Rival or villain: the real team, no more than yours may have; one of three small things. Gym Leader: one of three things
  that last.
  Before a battle you see the trainer, their top level and their Poké Balls, never the team, and you can turn back; they
  wait, and the way past them stays closed.
- Events: item, hot spring, gambler, move tutor, trade, egg (3 battles), shrine (60% big reward, 40% lose 30% HP),
  legendary (rare, from floor 3, never runs away).
- Pokémon Center: one per floor, asks first, works once. Poké Mart: a few of everything (`FR_STOCK`), more on every
  floor, never filled up again. Medicine, one or two TMs somebody can use, later a held
  item; Rare Candies hardly ever (8%).
- Special rooms are special: about half of the floors have none, a few late ones have two, and the same one seldom comes
  back soon (`frRollSpecial`): treasure (a boon), library (one of three moves), cursed room (20% HP to get in, one of three cards),
  sacrifice (20% to 50% HP a step; it can kill, even the last one, and that ends the run), dice, Game Corner, lab,
  alpha (a wild Pokémon with a boon), secret.
- The hall of a Gym Leader or one of the Elite Four has a rule for both sides, made for its type: Normal everything hits the
  same; Fighting a knock-out makes stronger; Flying the wind doubles the Speed of one side, two turns each; Poison whoever is
  switched in is poisoned; Ground whoever stands on it gets slower; Rock an endless sandstorm; Bug a swarm bites whoever was
  hit (1/12); Ghost whoever knocks one out is cursed; Steel the first hit on a newcomer does half; Fire four turns on the floor
  burn; Water rises for five turns, hurts in the last two (1/12, 1/7), then drains; Grass heals 1/10 for six turns; Electric
  lightning every third turn (1/7); Psychic Trick Room on and off every two turns; Ice whoever does not attack freezes
  (1/8); Dragon 12% more damage every turn; Dark no HP to see, more critical hits; Fairy three wishes for whoever is worse
  off. Whoever has the type is safe from what hurts. The Champion needs no rule. The hall is known on arrival, so the box
  is where to prepare. In return Gym Leaders hit 6% softer.
- After a Gym Leader a door may open (18%, or 40% when nobody fainted): a dark deal (a strong boon for a price) or a
  light gift. Taking dark deals closes the light for the rest of the run; walking away opens it more often.

## Boons, curses, omens (`boons.js`)
- 40 powers in three tiers, about 95 abilities and 98 moves nobody should have, 18 type infusions; 20 curses. They
  belong to one Pokémon and stay for the run. Stat factors, HP and types go through `FrontierStream` in `engine.mjs`.
- A move (a book) is rare and only for somebody who can learn it in the region's game: by level, TM, egg or tutor, also
  before it evolved (`frCanLearn`, `frTakes`). None is offered that nobody in the team can use.
- Foes get boons too: Gym Leaders from floor 4 on, rivals and villains from floor 6 on, earlier on higher ranks (`frAura`).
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
- Sound is recorded, never made by the browser: jingles and hits played with real instruments, places with field recordings
  (`tools/sounds/build_music.py`), today's cries. A phone's speaker plays nothing below about 350 Hz, so every hit needs
  something above that. Places are quiet (`ambience.js`), softer in battle; the switch is in the bag.
- A new level: golden arrows keep rising past the Pokémon on the result page and on the map until the next step (`frRise`).
- Nothing is explained. Names, a picture and at most a catchphrase; numbers only where the games show them too.

## Experience
- The level of whoever waits at the end of the floor is a soft wall. A battle closes a part of the way there (`frGrant`):
  far below it you learn fast, near it hardly anything. A trainer counts 1.6 times a wild Pokémon, a rival 2.2 times.
  Whoever fought every battle of a floor ends up at about that level, never far above.
- Whoever only watched gets half of that (`FR_WATCH`); the log says who was on the field (`frSaw`).
- Rivals and villains have trained too (`frLift`): met late they are as strong as your best three, up to just below the
  Gym Leader, never weaker than in their story.
  On floor 1 they are as strong as you, even when their story says more, and send out two Pokémon at most (floor 2: three).
- The team grows by about one a floor. Balls are only ever found, never sold, and only good for the rare ones.
- Evolutions without a level (stones, trades, friendship) happen at Lv. 32; branched ones ask.

## Ranks
| Rank | Levels of all foes | Their training | Think ahead | Center |
| --- | --- | --- | --- | --- |
| Normal | as in the game | little, and they hit softer (`FR_HIT_K`) | Gym Leaders from floor 5 on, League | 100% |
| Hard | +1 | some | rivals, villains, all bosses | 100% |
| Expert | up to +2 | as good as yours | every trainer | 50% |
| Master | up to +4 | better than yours, and they hit harder | every trainer | 25% |

## Balance
`node tools/battle/frontier_sim.mjs [regions] [rank] [runs per starter]` plays whole runs with a simple bot. On Normal,
playing carefully, it gets past floor 1 in about 85% of its runs, past every later floor in about 70%, and wins 1-3%. That
is meant to be hard: a person picks the team by who waits at the end, knows held items and saves the Center, and does
clearly better. On Hard it gets past a later floor in about 60%.

What a floor gives (bot, Normal): about 2 things for the bag, 0.7 boons, 0.4 held items, TMs and charms, 0.5 special rooms.

## What a run leaves behind

24 things are closed at first: eight partners to start with, six encounters, six boons, four charms (`FR_LOCKS`). Most are
reached in lost runs. Everything in the game before them was never locked.

- Partners: Pikachu (first badge), Magikarp (lose on floor 1), Eevee (ten evolutions), Togepi (hatch an egg), Gastly
  (sacrifice somebody completely), Larvitar (floor 5), Ditto (be fooled, or change shape), Shedinja (30 fallen).
- Encounters: television (three lost runs), platform (floor 3), blocked road (a rival without losing anybody), lake (ten
  friends), mirror (win with the last one standing), crater (floor 6).
- Boons: Avenger (win although two fell), Loner (a Gym with one Pokémon), Tycoon (10,000), Night owl (ten wins in the dark),
  Veteran (15 knock-outs by one), Joker (three coins in a row, or the jackpot).
- Charms: old map (secret room) shows Mart, Center and Gym; regular's card (ten healings) heals twice per Center; voucher (15
  things bought) makes one thing in every Mart free; wooden flute (eight different halls) brings one more encounter.
- Partners as measured on Normal, past floor 1: Larvitar about 90%, Eevee 75%, Pikachu 70%, Gastly 65%, Magikarp 60%, Togepi 45%,
  Ditto and Shedinja 35%. They are meant to differ: the last ones are for people who want it hard.
