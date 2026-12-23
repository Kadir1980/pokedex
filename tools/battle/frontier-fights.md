# Battle Frontier: the fights

Real-time fights seen from above, in the manner of arenepokemon's videos. They replace the turn-based battles of the
Battle Frontier; the Battle page of the app stays turn-based. The rules know nothing about pictures (they run in the bot),
the pictures know nothing about the rules (they read what is there and what happened).

## What the player does

Everybody fights on their own. The player has four things, and every hall is built so that at least one of them matters:

1. **Who starts, and where.** Before the fight the first three stand on the field and can be dragged.
2. **Who is out there.** Tap somebody of yours: they run off. Tap somebody waiting: they come in, for whoever is worst off
   when the field is full. If you say nothing, the healthiest one comes.
3. **The bag.** Opens in slow motion: pick a potion, tap who gets it. Then it rests for three seconds of the fight (`FA_REST`)
   and fills up again, so nobody wins by drinking.
4. **A foe to go for.** Tap it. An option, never a must.

The arrows above the bag set the speed: one, two or three times as fast, kept for the next fight. The bag gives the same time
at any speed; words and scenes get shorter, but not by as much.

## Three on the field

Six against six with everybody out is noise. At most **three of each side** are on the field, the others wait. A test is a
duel, **one on one**. A pack of weak wild Pokémon may be more: there the crowd is the point.

## How it stays exciting

- **One big move at a time.** Everybody has one signature: the strongest of their moves. It charges for a moment, the rest
  of the field goes dark and slow, the camera goes in, the name stands big on the screen, then it lands with a stop and a
  shake. Never two at once, a breath between two of them, and the sides take turns.
- **The small stuff is quiet.** No names, no numbers for ordinary moves. You see them, that is enough.
- **Entrances.** Balls fly, light, a cry. A Leader's Pokémon has its name read out.
- **The last one.** When only one is left on a side it does not give up: a little stronger and tougher. For Leaders,
  rivals and villains that is a scene of its own: the picture fills the screen, then it comes down and everybody is pushed
  back. If it holds a Mega Stone (Diantha, Wally, Korrina), it changes for it (`FA_MEGA`).
- **The end.** The last hit in slow motion.

## How the Pokémon think

They go for foes they are good against and stay away from those who are bad for them, finish what is almost down, and step
in when a friend is in trouble. Whoever has nothing good to do fights from afar and behind friends. They keep out of danger
they can see (pools, pits, shadows of rocks, fire), but not perfectly, and they want what the hall offers (flowers, the belt).

## The halls

One rule for both sides, seen on the floor, never explained. Whoever has the type of the hall is at home in it.

| Hall | What happens | At home | What you can do about it |
| --- | --- | --- | --- |
| Normal | **Everybody is the same.** Types do not count, and every attack is the same pale colour. | | Forget the types, take your strongest |
| Fighting | **The belt.** It lies in the middle of the ring. Whoever wears it hits harder; whoever brings the wearer down takes it. Called back, they drop it. | wears it better | Go for the wearer; do not call your own champion back |
| Flying | **The wind turns.** It blows up or down the field. With it you are quick and your shots fly, against it you wade. | always carried by it | Hold on when it is against you, change over, strike when it turns |
| Poison | **It is coming through the floor.** Pools well up and stay. Whoever falls leaves one. Stepping in poisons. | bathes in it and heals | End it early; heal the poisoned by changing |
| Ground | **The floor gives way.** A funnel opens where the crowd is and drags everybody to its middle. | is not dragged | Call out whoever is stuck |
| Rock | **It comes from the ceiling.** First a shadow, then a boulder. It stays, and stops shots: cover, until it breaks. | is not hurt | Let the ones who fight up close play between them |
| Bug | **The swarm** goes for whoever was hit last and does not let go. Fire scatters it. | is left alone | Call them out: the swarm looks for somebody else |
| Ghost | **The fallen come back** and haunt whoever brought them down. | is not haunted | Do not leave the kill to somebody who is nearly down; call the haunted out |
| Steel | **Everybody comes in armour.** The first blows hit tin until it falls off. A rest on the bench rivets a new one. | thicker | Change in time and have it repaired |
| Fire | **Walls of fire.** A crack glows across the field, then it burns: whoever stands there is burned, and nobody crosses. | walks through | Three against one on your side of it |
| Water | **The tide.** It rises in five steps and runs off again. Two islands stay dry; deep water slows and drowns. | swims | Send swimmers at high tide, others at low tide |
| Grass | **The garden.** Flowers open; whoever gets there first eats one and feels better. In the end everything withers. | gets more out of it | Get to them; end it before the Leader is healthy again |
| Electric | **Hot potato.** A spark jumps onto somebody. Touch a foe and it is theirs. When the time is up, lightning strikes whoever has it. | loves it: quicker, no harm | Call the charged one out: the spark jumps to whoever is nearest |
| Psychic | **The clock runs backwards.** Every few seconds slow is fast and fast is slow. | | Have both kinds and change with the clock |
| Ice | **Slippery.** Nobody stops where they want, every hit sends them flying, and the walls are hard. | has grip | Keep the light ones away from the edge |
| Dragon | **It wakes up.** One eye after the other opens, and with each everybody hits harder. | | End it early, or save your best for the end |
| Dark | **Lights out.** You only see what is near yours, and attacks light up the room. Who is hit from behind is hit hard. | sees in the dark | Stay together |
| Fairy | **Three stars** hang over the hall. When a side is clearly behind, one falls onto whoever needs it most. | | Finish somebody at once instead of wearing everybody down |
| Champion | No trick. The best against the best. | | |

Everywhere else (wild, trainers, rivals, villains) the fight takes place in the land of the floor, painted like the map.

## Who you fight

- **Wild**: a small pack of what lives there, weaker one by one. Something rare or an alpha comes alone and takes more.
- **The test** of an encounter: a duel.
- **Trainers, rivals, villains, Leaders**: their team, at most three at a time. Smart ones call back who is in trouble.

## What stays after it

HP stays. On Normal whoever faints stays in the team with 0 HP and is back on their feet after a Center or a night; on the
harder ranks they are gone. Whoever was on the field has a chance of new levels, a better one for bringing somebody down, a small one for watching. If the app is closed in the
middle, the fight goes on from the last few seconds.

## Numbers

A second is about a third of a turn. A move needs `1.5 + power / 34` seconds before it can be used again; the signature
needs longer and hits half as hard again. Burn and poison take 1/24 every 1.4 seconds. Boosts last until somebody leaves.
How hard everybody hits is `FA_DM`; how much harder or softer foes hit is `FR_HIT_K` by rank and floor.

A wild fight should take 8 to 15 seconds, a trainer 15 to 25, a Leader 30 to 60. For a careful player a rival costs 20-40% of
the team's HP, a Leader 30-50%. Measure with `node tools/battle/frontier_sim.mjs`.
