// Builds data/arena-moves.json: what every move does in the real-time fights of the Battle Frontier.
//
//   node tools/battle/arena_moves.mjs <folder with node_modules/@pkmn/sim>
//
// Type, power, accuracy and category come from the app's own data (they differ between the games); this file adds the
// effects from Pokémon Showdown's move data (MIT) and how a move looks and travels. An entry only holds what applies:
//   s  shape: t touch, d dash and touch, b ball, m beam, j jet, l lightning, k a few small shots, e crescent blades,
//      r stars that find their way, g drain, y grip of the mind, f falls from above, p breaks out of the ground,
//      v whirlwind, w ring around the user, q the same in the ground, n sound, c sweeps over everybody in front, u powder,
//      a on one foe, o on itself, i on friends
//   f  flags: c contact, s sound, p punch, b bite, u pulse, l slicing, w wind, o bullet, d powder, n dance, h healing,
//      r can be thrown back (Magic Bounce)
//   a  [status, chance]; b [boosts of the target, chance]; u [own boosts, chance]; dr drains, rc recoil, hl heals (parts of 1)
//   h  hits [from, to]; pr priority; cr critical hits (9: always); fl flinch and cf confusion chance
//   ch charges; va vanishes first (air, dig, dive, dark); re has to rest; sd faints; oh one hit; fx fixed damage; tr traps
//   al hits everybody it reaches; w  weather; te terrain; sc side condition; fo drives away; ou runs back; x a rule of its own (rules in fight/moves.js)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { Dex } = createRequire(path.resolve(process.argv[2] || '.') + '/')('@pkmn/sim');
const inf = JSON.parse(fs.readFileSync(path.join(root, 'data/info.json'), 'utf8'));
const set = (s) => new Set(s.split(',').map((x) => x.trim()));

const FLAG = { contact: 'c', sound: 's', punch: 'p', bite: 'b', pulse: 'u', slicing: 'l', wind: 'w', bullet: 'o', powder: 'd', dance: 'n', heal: 'h', reflectable: 'r' };
const WEATHER = { RainDance: 'rain', raindance: 'rain', sunnyday: 'sun', Sandstorm: 'sand', sandstorm: 'sand', hail: 'hail', snowscape: 'hail', snow: 'hail' };
const TERRAIN = { electricterrain: 'electric', grassyterrain: 'grassy', psychicterrain: 'psychic', mistyterrain: 'misty' };
// how it looks, by name; everything else follows from what the move is
const LOOK = {
  m: set('Hyper Beam,Solar Beam,Ice Beam,Aurora Beam,Psybeam,Signal Beam,Flash Cannon,Dragon Pulse,Dark Pulse,Water Pulse,Origin Pulse,Charge Beam,Giga Impact,Luster Purge,Roar of Time,Moongeist Beam,Dynamax Cannon,Eternabeam,Meteor Beam,Photon Geyser,Prismatic Laser,Steel Beam,Tachyon Cutter,Fickle Beam,Simple Beam,Techno Blast,Light of Ruin,Fleur Cannon,Ice Burn,Freeze Shock,Oblivion Wing,Hydro Cannon,Tri Attack,Power Gem,Moonblast,Electro Shot,Armor Cannon,Spacial Rend,Make It Rain,Freeze-Dry,Glaciate,Mirror Shot,Doom Desire,Judgment,Core Enforcer,Tera Blast,Tera Starstorm,Malignant Chain,Relic Song,Fairy Wind,Psyshock,Psystrike'),
  j: set('Flamethrower,Water Gun,Hydro Pump,Scald,Heat Wave,Dragon Breath,Overheat,Steam Eruption,Snipe Shot,Gunk Shot,Sludge,Acid,Acid Spray,Belch,Blast Burn,Mystical Fire,Flame Burst,Incinerate,Burn Up,Fiery Dance,Torch Song,Octazooka,Brine,Clear Smog,Smog,Frost Breath,Powder Snow,Bitter Malice,Searing Shot,Matcha Gotcha,Chilling Water,Hydro Steam,Dragon Rage,Apple Acid,Chloroblast,Mind Blown,Inferno,Poison Gas,Toxic,Will-O-Wisp,Fire Pledge,Water Pledge,Grass Pledge,Dire Claw'),
  f: set('Rock Slide,Rock Tomb,Icicle Crash,Draco Meteor,Avalanche,Thousand Waves,Dragon Ascent,Grav Apple,Ancient Power,Meteor Mash,Thunder,Eruption,Water Spout,Fire Pledge,Sky Attack,Behemoth Bash,Glacial Lance,Hail,Seed Flare'),
  p: set('Stone Edge,Sacred Fire,Precipice Blades,Frenzy Plant,Earth Power,Land’s Wrath,Diamond Storm,Magma Storm,Grass Knot,Bulldoze,Fissure,Spirit Shackle,Lava Plume,Ice Hammer,Thousand Arrows,Rock Wrecker,Scorching Sands,Ivy Cudgel,Bone Rush,Splishy Splash,Leech Seed,Ingrain'),
  v: set('Gust,Twister,Hurricane,Whirlpool,Fire Spin,Sand Tomb,Leaf Tornado,Whirlwind,Bleakwind Storm,Wildbolt Storm,Sandsear Storm,Springtide Storm,Infestation,Leaf Storm,Petal Dance,Razor Wind,Ominous Wind,Silver Wind,Magma Storm,Defog'),
  k: set('Ember,Bubble,Bubble Beam,Poison Sting,Pin Missile,Spike Cannon,Icicle Spear,Bullet Seed,Rock Blast,Mud-Slap,Mud Shot,Egg Bomb,Twineedle,Water Shuriken,Barrage,Pay Day,Swift,Spit Up,String Shot,Icy Wind,Powder Snow,Fire Spin,Smack Down,Rock Throw,Mud Bomb,Scale Shot,Seed Bomb,Struggle Bug,Snarl,Bonemerang,Dragon Darts,Attack Order,Mist Ball,Parabolic Charge,Synchronoise'),
  e: set('Air Slash,Air Cutter,Razor Leaf,Psycho Cut,Aeroblast,Magical Leaf,Secret Sword,Esper Wing,Aqua Cutter,Night Daze,Solar Blade,Petal Blizzard,Secret Power,Sonic Boom'),
  y: set('Psychic,Psycho Boost,Confusion,Extrasensory,Night Shade,Dream Eater,Hex,Zen Headbutt,Future Sight,Mystical Power,Seismic Toss,Psywave,Stored Power,Expanding Force,Crush Grip,Nature’s Madness,Ruination,Infernal Parade,Spectral Thief,Final Gambit'),
  l: set('Thunder Shock,Shock Wave,Fusion Bolt,Thunderbolt,Thunder Wave,Zing Zap,Discharge,Nuzzle,Parabolic Charge,Eerie Impulse,Thunder Cage,Rising Voltage,Overdrive,Thunderclap,Electro Drift'),
  b: set('Fire Blast,Electro Ball,Zap Cannon,Energy Ball,Shadow Ball,Aura Sphere,Focus Blast,Sludge Bomb,Weather Ball,Hidden Power,Ice Ball,Sticky Web,Pollen Puff,Fusion Flare,Blue Flare,Flash,Magnet Bomb,Gyro Ball'),
};
const FAST = set('Quick Attack,Extreme Speed,Mach Punch,Aqua Jet,Bullet Punch,Ice Shard,Shadow Sneak,Vacuum Wave,Accelerock,Sucker Punch,Feint,First Impression,Fake Out,Jet Punch,Volt Tackle,Flare Blitz,Double-Edge,Take Down,Brave Bird,Wild Charge,Head Charge,Skull Bash,Flame Charge,Aerial Ace,Wing Attack,U-turn,Volt Switch,Flip Turn,Acrobatics,Wave Crash,Head Smash,Aqua Step,Collision Course,Spark,Flame Wheel,Rollout,Horn Attack,Megahorn,Pounce,Lunge,Facade,Psyblade,Behemoth Blade,Sunsteel Strike,Giga Impact');
// rules of their own, by name
const RULE = {
  flail: 'Flail,Reversal', full: 'Eruption,Water Spout,Dragon Energy', light: 'Low Kick,Grass Knot', heavy: 'Heavy Slam,Heat Crash', slow: 'Gyro Ball', fast: 'Electro Ball',
  boost: 'Stored Power,Power Trip', luck: 'Magnitude,Present', back: 'Counter,Mirror Coat,Metal Burst,Comeuppance,Bide', half: 'Super Fang,Nature’s Madness,Ruination', level: 'Seismic Toss,Night Shade,Psywave',
  equal: 'Endeavor', gambit: 'Final Gambit', facade: 'Facade', hex: 'Hex,Infernal Parade', venom: 'Venoshock,Barb Barrage', brine: 'Brine', acro: 'Acrobatics', wake: 'Wake-Up Slap,Smelling Salts',
  revenge: 'Revenge,Avalanche,Payback,Assurance,Lash Out', pursuit: 'Pursuit', knock: 'Knock Off', weather: 'Weather Ball', wring: 'Wring Out,Crush Grip,Hard Press', roll: 'Rollout,Ice Ball,Fury Cutter,Echoed Voice,Round',
  fallen: 'Last Respects,Retaliate', beat: 'Beat Up', rampage: 'Thrash,Petal Dance,Outrage,Raging Fury', dream: 'Dream Eater', snore: 'Snore', first: 'Fake Out,First Impression', caught: 'Sucker Punch,Thunderclap', focus: 'Focus Punch',
  body: 'Body Press', foul: 'Foul Play', psyshock: 'Psyshock,Psystrike,Secret Sword', freezedry: 'Freeze-Dry', hits: 'Fake Tears', clear: 'Clear Smog,Haze', spin: 'Rapid Spin,Mortal Spin,Tidy Up,Defog', metronome: 'Metronome', copy: 'Mirror Move,Copycat,Me First,Mimic,Sketch,Nature Power,Assist',
  transform: 'Transform', splash: 'Splash', rest: 'Rest', sub: 'Substitute,Shed Tail', root: 'Spider Web,Mean Look,Block,Octolock,Fairy Lock', curse: 'Curse', nightmare: 'Nightmare', shield: 'Protect,Detect,Endure,King’s Shield,Spiky Shield,Baneful Bunker,Obstruct,Silk Trap,Burning Bulwark,Magic Coat,Max Guard',
  drum: 'Belly Drum', bond: 'Destiny Bond,Grudge', perish: 'Perish Song', aim: 'Mind Reader,Lock-On,Laser Focus,Focus Energy,Dragon Cheer', charm: 'Attract', talk: 'Sleep Talk', cure: 'Heal Bell,Aromatherapy,Refresh,Jungle Healing,Take Heart,Purify', split: 'Pain Split', away: 'Teleport,Baton Pass',
  slowdown: 'Encore,Disable,Torment,Spite,Embargo,Quash', taunt: 'Taunt', follow: 'Follow Me,Rage Powder', charge: 'Charge', help: 'Helping Hand', swapitem: 'Trick,Switcheroo', wish: 'Wish', ring: 'Aqua Ring,Ingrain', yawn: 'Yawn', gravity: 'Gravity', wishlast: 'Healing Wish,Lunar Dance', acupressure: 'Acupressure',
  shift: 'Psycho Shift', rise: 'Magnet Rise,Telekinesis', trick: 'Trick Room', psychup: 'Psych Up', flip: 'Topsy-Turvy', heart: 'Heart Swap', heal: 'Heal Pulse,Floral Healing', sapheal: 'Strength Sap', soak: 'Soak', magic: 'Magic Powder', leech: 'Leech Seed', noretreat: 'No Retreat', thief: 'Thief,Covet', convert: 'Conversion,Conversion 2,Camouflage,Reflect Type',
};
const ruleOf = {};
for (const [k, l] of Object.entries(RULE)) for (const n of l.split(',')) ruleOf[n] = k;
const VANISH = { Fly: 'air', Bounce: 'air', 'Sky Drop': 'air', Dig: 'dig', Dive: 'dive', 'Shadow Force': 'dark', 'Phantom Force': 'dark' };
const ALLY = set('Helping Hand,Heal Pulse,Floral Healing,Life Dew,Jungle Healing,Lunar Blessing,Aromatherapy,Heal Bell,Howl,Coaching,Decorate,Aromatic Mist,Dragon Cheer,Purify,Magnetic Flux,Gear Up,Flower Shield,Rototiller');

const out = {}, lost = [], idle = [];
for (const r of inf.moves) {
  const name = r[1], m = Dex.moves.get(name), o = {};
  if (!m.exists) { lost.push(name); continue; }
  const dmg = m.category !== 'Status', f = m.flags, own = m.target === 'self' || m.target === 'allySide' || m.target === 'all' || m.target === 'allyTeam';
  const flags = Object.keys(FLAG).filter((k) => f[k]).map((k) => FLAG[k]).join('');
  if (flags) o.f = flags;
  const sec = [...(m.secondaries || []), ...(m.secondary ? [m.secondary] : [])].filter((x, i, a) => a.indexOf(x) === i);
  for (const s of sec) {
    const c = s.chance || 100;
    if (s.status) o.a = o.a || [s.status, c];
    if (s.volatileStatus === 'flinch') o.fl = c;
    if (s.volatileStatus === 'confusion') o.cf = c;
    if (s.boosts) o.b = [s.boosts, c];
    if (s.self && s.self.boosts) o.u = [s.self.boosts, c];
  }
  if (name === 'Tri Attack') o.a = ['any', 20];
  if (name === 'Dire Claw') o.a = ['any', 40];
  if (m.status) o.a = [m.status === 'tox' ? 'tox' : m.status, 100];
  if (name === 'Toxic Thread' || name === 'Toxic') o.a = ['tox', 100];
  if (m.volatileStatus === 'confusion') o.cf = 100;
  if (m.boosts) { if (own || ALLY.has(name)) o.u = [m.boosts, 100]; else o.b = [m.boosts, 100]; }
  if (m.self && m.self.boosts) o.u = [m.self.boosts, 100];
  if (m.selfBoost && m.selfBoost.boosts) o.u = [m.selfBoost.boosts, 100];
  if (m.drain) o.dr = +(m.drain[0] / m.drain[1]).toFixed(2);
  if (m.recoil) o.rc = +(m.recoil[0] / m.recoil[1]).toFixed(2);
  if (m.mindBlownRecoil || m.struggleRecoil) o.rc = 0.5;
  if (m.hasCrashDamage) o.cd = 1;
  if (m.heal) o.hl = +(m.heal[0] / m.heal[1]).toFixed(2);
  if (['Morning Sun', 'Synthesis', 'Moonlight', 'Shore Up'].includes(name)) o.hl = 0.5;
  if (m.multihit) o.h = Array.isArray(m.multihit) ? m.multihit : [m.multihit, m.multihit];
  if (m.priority > 0 && dmg) o.pr = m.priority;
  if (m.willCrit) o.cr = 9; else if ((m.critRatio || 1) > 1) o.cr = m.critRatio - 1;
  if (f.charge) o.ch = 1;
  if (VANISH[name]) o.va = VANISH[name];
  if (f.recharge) o.re = 1;
  if (m.selfdestruct) o.sd = 1;
  if (m.ohko) o.oh = 1;
  if (typeof m.damage === 'number') o.fx = m.damage;
  if (m.volatileStatus === 'partiallytrapped' || (m.secondary && /trap/i.test(String(m.secondary.onHit || '')))) o.tr = 1;
  if (m.weather) o.w = WEATHER[m.weather] || 'hail';
  if (name === 'Chilly Reception') o.w = 'hail';
  if (m.terrain) o.te = TERRAIN[m.terrain];
  if (m.sideCondition && !['wideguard', 'quickguard', 'craftyshield', 'matblock'].includes(m.sideCondition)) o.sc = m.sideCondition;
  if (['wideguard', 'quickguard', 'craftyshield', 'matblock'].includes(m.sideCondition)) o.x = 'shield';
  if (['allAdjacent', 'allAdjacentFoes', 'foeSide', 'all'].includes(m.target) && !own) o.al = 1;
  if (m.forceSwitch) o.fo = 1;
  if (m.selfSwitch && dmg) o.ou = 1;
  if (ruleOf[name]) o.x = ruleOf[name];
  if (name === 'Burn Up') o.rc = 0.1;
  // how it looks
  const by = Object.keys(LOOK).find((k) => LOOK[k].has(name));
  let s;
  if (!dmg) s = ALLY.has(name) ? 'i' : own ? 'o' : f.powder ? 'u' : f.sound ? 'n' : by || 'a';
  else if (m.selfdestruct) s = 'w';
  else if (by && !f.contact) s = by;
  else if (/^(Earthquake|Magnitude|High Horsepower|Mud Slap)$/.test(name)) s = f.contact ? 't' : 'q';
  else if (f.sound) s = 'n';
  else if (f.contact) s = FAST.has(name) || o.pr ? 'd' : 't';
  else if (m.target === 'allAdjacent') s = 'w';
  else if (m.target === 'allAdjacentFoes') s = 'c';
  else if (o.h) s = 'k';
  else if (m.drain) s = 'g';
  else if (f.slicing) s = 'e';
  else if (m.type === 'Electric') s = 'l';
  else if (m.type === 'Fire' || m.type === 'Water') s = 'j';
  else if (m.type === 'Psychic') s = 'y';
  else s = 'b';
  if (name === 'Swift') s = 'r';
  if (dmg && m.drain && !f.contact) s = 'g';
  if (['Surf', 'Discharge', 'Lava Plume', 'Sludge Wave', 'Petal Blizzard', 'Sparkling Aria', 'Parabolic Charge', 'Bulldoze', 'Searing Shot'].includes(name)) s = name === 'Bulldoze' ? 'q' : 'w';
  if (['Blizzard', 'Heat Wave', 'Icy Wind', 'Muddy Water', 'Dazzling Gleam', 'Glaciate', 'Razor Wind', 'Fiery Wrath', 'Astral Barrage', 'Powder Snow', 'Electroweb', 'Bleakwind Storm'].includes(name)) s = 'c';
  o.s = s;
  // a status move that does nothing here is never chosen
  if (!dmg && !['a', 'b', 'u', 'cf', 'hl', 'w', 'te', 'sc', 'x', 'fo'].some((k) => o[k])) { idle.push(name); continue; }
  out[r[0]] = o;
}
const file = path.join(root, 'data/arena-moves.json');
fs.writeFileSync(file, `{\n${Object.entries(out).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n')}\n}\n`);
console.log(Object.keys(out).length, 'moves,', fs.statSync(file).size, 'bytes');
console.log('not in the move data:', lost.join(', '));
console.log('do nothing here:', idle.join(', '));
const by = {}; for (const [k, v] of Object.entries(out)) (by[v.s] = by[v.s] || []).push(inf.moves.find((r) => r[0] === +k)[1]);
if (process.argv.includes('-v')) for (const k in by) console.log(k, by[k].length, by[k].join(', '));
