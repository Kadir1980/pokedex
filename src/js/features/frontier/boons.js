/* ---------------- Battle Frontier: boons, curses and omens ----------------
   What makes every run its own story, after The Binding of Isaac: a boon or a curse belongs to one Pokémon and stays
   for the whole run. It is an id in the Pokémon's list `b`:
     a37   an ability it could never have          m221  a move it could never learn
     t16   a second type                           giant, leech, morph...  stats and strange powers (FR_POWERS)
     xlead curses start with an x
   Tiers: 1 common, 2 rare, 3 mythic. A mythic one on the first floor can carry a run, and that is the point. */
// mul: factors on the stats; now: happens once; everything else is looked up where it matters
const FR_POWERS = {
  giant: { t: 1, mul: { hp: 1.25 } }, brute: { t: 1, mul: { atk: 1.2 } }, sage: { t: 1, mul: { spa: 1.2 } },
  stone: { t: 1, mul: { def: 1.25 } }, veil: { t: 1, mul: { spd: 1.25 } }, wind: { t: 1, mul: { spe: 1.3 } },
  duelist: { t: 1, mul: { atk: 1.12, spe: 1.12 } }, mystic: { t: 1, mul: { spa: 1.12, spd: 1.12 } }, bulwark: { t: 1, mul: { hp: 1.1, def: 1.12 } },
  glass: { t: 2, mul: { atk: 1.4, spa: 1.4, def: 0.7, spd: 0.7 } }, turtle: { t: 2, mul: { hp: 1.25, def: 1.25, spd: 1.25, spe: 0.5 } },
  berserk: { t: 2, mul: { atk: 1.3, spa: 1.3, spe: 1.2 } }, whole: { t: 2, mul: { hp: 1.12, atk: 1.12, def: 1.12, spa: 1.12, spd: 1.12, spe: 1.12 } },
  colossus: { t: 3, mul: { hp: 1.3, atk: 1.25, def: 1.25, spa: 1.25, spd: 1.25, spe: 1.1 } },
  leech: { t: 1 }, medic: { t: 1 }, midas: { t: 1 }, scavenger: { t: 1 }, sprout: { t: 1 }, teacher: { t: 1 },
  magnet: { t: 1 }, merchant: { t: 1 }, spurt: { t: 1, now: 1 }, star: { t: 1, now: 1 },
  phoenix: { t: 2 }, scholar: { t: 2 }, limitless: { t: 2 }, lucky: { t: 2 }, bloom: { t: 2, now: 1 }, morph: { t: 2, now: 1 }, twin: { t: 2, now: 1 },
  miracle: { t: 3, now: 1 }, apex: { t: 3, now: 1 }, immortal: { t: 3 },
  // these have to be opened first (unlocks.js); live: factors that depend on how the run is going
  avenger: { t: 1, live: (run) => { const k = 1 + Math.min(0.6, 0.12 * ((run.lost || []).length + run.party.filter((m) => !m.egg && m.hp <= 0).length)); return { atk: k, spa: k }; } },
  loner: { t: 2, live: (run) => { const k = 1 + 0.08 * (6 - run.party.length); return { atk: k, spa: k }; } },
  tycoon: { t: 2, live: (run) => { const k = 1 + Math.min(0.4, run.money / 25000); return { atk: k, spa: k }; } },
  nightowl: { t: 1, live: (run) => (frLate(run) ? { atk: 1.25, spa: 1.25, spe: 1.25 } : {}) },
  veteran: { t: 1, live: (run, m) => { const k = 1 + Math.min(0.45, 0.02 * (m.ko || 0)); return { atk: k, spa: k, def: 1 + (k - 1) / 2, spd: 1 + (k - 1) / 2 }; } },
  joker: { t: 1, live: (run, m) => { const rnd = frMul32(run.st.w * 131 + m.u * 7 + run.floor); return Object.fromEntries(['atk', 'def', 'spa', 'spd', 'spe'].map((s) => [s, 0.8 + rnd() * 0.75])); } },
};
const FR_CURSES = {
  xheart: { mul: { hp: 0.7 } }, xfrail: { mul: { def: 0.65 } }, xthin: { mul: { spd: 0.65 } }, xlead: { mul: { spe: 0.5 } },
  xdull: { mul: { atk: 0.7 } }, xdim: { mul: { spa: 0.7 } }, xill: { mul: { hp: 0.9, atk: 0.9, def: 0.9, spa: 0.9, spd: 0.9, spe: 0.9 } },
  xlazy: { ab: 'Truant' }, xstart: { ab: 'Slow Start' }, xdefeat: { ab: 'Defeatist' }, xklutz: { ab: 'Klutz' },
  xwound: {}, xsleepy: {}, xgreed: {}, xshun: {}, xstomach: {},
  xback: { now: 1 }, xforget: { now: 1 }, xhex: { now: 1 }, xdrop: { now: 1 },
};
// abilities and moves by their English names, so the lists stay readable; a region only offers what its games know
const FR_AB_T = {
  1: 'Intimidate,Levitate,Thick Fat,Guts,Rough Skin,Static,Flame Body,Water Absorb,Volt Absorb,Flash Fire,Serene Grace,Compound Eyes,Shed Skin,Marvel Scale,Clear Body,Hyper Cutter,Technician,Sniper,Super Luck,Iron Fist,Filter,Motor Drive,Reckless,Sturdy,Storm Drain,Sap Sipper,Iron Barbs,Justified,Defiant,Infiltrator,Analytic,Competitive,Strong Jaw,Mega Launcher,Bulletproof,Stamina,Fluffy,Queenly Majesty,Steelworker,Punk Rock,Steely Spirit,Sharpness,Rocky Payload,Earth Eater,Well-Baked Body,Thermal Exchange,Wind Rider',
  2: 'Speed Boost,Drizzle,Drought,Sand Stream,Magic Guard,Adaptability,Tinted Lens,Solid Rock,Unaware,No Guard,Moxie,Multiscale,Sheer Force,Regenerator,Magic Bounce,Protean,Gale Wings,Tough Claws,Aerilate,Pixilate,Refrigerate,Fur Coat,Beast Boost,Soul-Heart,Prism Armor,Electric Surge,Psychic Surge,Grassy Surge,Triage,Shadow Shield,Libero,Intrepid Sword,Dauntless Shield,Ice Scales,Transistor,Dragon\'s Maw,Good as Gold,Purifying Salt,Supreme Overlord,Orichalcum Pulse,Hadron Engine,Sword of Ruin,Beads of Ruin,Toxic Debris',
  3: 'Huge Power,Wonder Guard,Pure Power,Parental Bond',
};
const FR_MV_T = {
  1: 'Slash,Crabhammer,Cross Chop,Megahorn,Leaf Blade,Blaze Kick,Hydro Cannon,Recover,Swords Dance,Drill Peck,Sludge Bomb,Shadow Ball,Hyper Voice,Rock Slide,Ice Punch,Thunder Punch,Fire Punch,Dragon Claw,Dark Pulse,Air Slash,Aura Sphere,Gunk Shot,Brave Bird,Wood Hammer,Power Gem,Hurricane,Scald,Moonblast,Play Rough,Drain Punch',
  2: 'Sacred Fire,Aeroblast,Spore,Extreme Speed,Meteor Mash,Psycho Boost,Luster Purge,Mist Ball,Water Spout,Eruption,Volt Tackle,Dragon Dance,Superpower,Nasty Plot,Judgment,Spacial Rend,Roar of Time,Magma Storm,Crush Grip,Seed Flare,Shadow Force,Close Combat,Head Smash,Flare Blitz,Bolt Strike,Blue Flare,Secret Sword,Fusion Flare,Fusion Bolt,Quiver Dance,Sacred Sword,Night Daze,Searing Shot,Oblivion Wing,Thousand Arrows,Origin Pulse,Precipice Blades,Dragon Ascent,Boomburst,Diamond Storm,Light of Ruin,Moongeist Beam,Sunsteel Strike,Spectral Thief,Fleur Cannon,Behemoth Blade,Dynamax Cannon,Surging Strikes,Wicked Blow,Glacial Lance,Astral Barrage,Thunder Cage,Fiery Wrath,Pyro Ball,Collision Course,Electro Drift,Gigaton Hammer,Bitter Blade,Armor Cannon,Population Bomb,Flower Trick,Torch Song,Aqua Step,Make It Rain,Kowtow Cleave',
  3: 'V-create,Shell Smash,Geomancy',
};
// what a tier is made of: [kind, weight]
const FR_MIX = { 1: [['power', 9], ['type', 4], ['ab', 4], ['mv', 0.35]], 2: [['power', 6], ['ab', 5], ['mv', 0.5]], 3: [['power', 5], ['ab', 4], ['mv', 0.2]] };
const FR_TIERS = [77, 20, 3];

const frBoonKind = (id) => (/^x\d+$/.test(id) ? 'hex' : /^a\d+$/.test(id) ? 'ab' : /^m\d+$/.test(id) ? 'mv' : /^t\d+$/.test(id) ? 'type' : id[0] === 'x' && FR_CURSES[id] ? 'curse' : 'power');
const frBoonDef = (id) => FR_POWERS[id] || FR_CURSES[id] || {};
const FR_BOON_LISTS = {};
// every boon of a region, by tier and kind
function frBoonLists(R) {
  const key = R.k + frOpened().length;
  if (FR_BOON_LISTS[key]) return FR_BOON_LISTS[key];
  const out = {};
  for (const t of [1, 2, 3]) out[t] = {
    power: Object.keys(FR_POWERS).filter((k) => FR_POWERS[k].t === t && !frLocked('b', k)),
    ab: FR_AB_T[t].split(',').map(abilIdOf).filter((id) => id && ABIL.get(id).gen <= R.gen).map((id) => 'a' + id),
    mv: FR_MV_T[t].split(',').map(moveOf).filter((o) => o && o.gen <= R.gen).map((o) => 'm' + o.id),
    type: t === 1 ? Array.from({ length: R.gen >= 6 ? 18 : 17 }, (_, i) => 't' + (i + 1)) : [],
  };
  return (FR_BOON_LISTS[key] = out);
}
function frBoonTier(R, id) { for (const t of [3, 2, 1]) if (Object.values(frBoonLists(R)[t]).some((l) => l.includes(id))) return t; return 1; }
// one boon at random; tiers: weights of common, rare and mythic; ones already met in this run come up again only late
// a book is only worth something when somebody in the team can learn what it says
const frBooks = (run, t) => frBoonLists(frRegion(run.r))[t].mv.filter((id) => run.party.some((m) => frCanLearn(run, m, +id.slice(1))));
// who can be given a boon: a book only whoever can learn the move, everything else everyone
const frTakes = (run, m, id) => !m.egg && (frBoonKind(id) !== 'mv' || frCanLearn(run, m, +id.slice(1)));
function frRollBoon(run, tiers = FR_TIERS, not = []) {
  const L = frBoonLists(frRegion(run.r)), seen = run.seen || (run.seen = []);
  for (let k = 0; k < 40; k++) {
    const t = frWeighted([[1, tiers[0]], [2, tiers[1]], [3, tiers[2]]]), kind = frWeighted(FR_MIX[t].filter((x) => L[t][x[0]].length)), id = frRand(kind === 'mv' ? frBooks(run, t) : L[t][kind]);
    if (!id) continue;
    if (not.includes(id) || (k < 25 && seen.includes(id)) || (id === 'lucky' && frAny(run, 'lucky')) || (id === 'merchant' && frAny(run, 'merchant'))) continue;
    seen.push(id);
    return id;
  }
  return 'giant';
}
function frRollCurse(run, m) {
  const gen = frRegion(run.r).gen, l = Object.keys(FR_CURSES).filter((k) => !(m && frB(m, k)) && (!FR_CURSES[k].ab || (ABIL.get(abilIdOf(FR_CURSES[k].ab)) || { gen: 99 }).gen <= gen) && !(m && k === 'xdrop' && !m.i) && !(m && k === 'xforget' && m.m.length < 2) && !(m && k === 'xback' && m.lv < 8));
  return frRand(l);
}
const frB = (m, id) => !!(m.b && m.b.includes(id));
// someone who can still fight has this power
const frAny = (run, id) => run.party.some((m) => !m.egg && m.hp > 0 && frB(m, id));
const frCursed = (m) => (m.b || []).filter((id) => id[0] === 'x');

/* what boons change about a Pokémon; worked out from its list each time, so taking one away undoes it */
function frMul(m, run) {
  const f = {};
  for (const id of m.b || []) {
    const q = frBoonDef(id), d = q.mul || (q.live && run ? q.live(run, m) : null) || (/^t\d+$/.test(id) && m.pid && MON.get(m.pid).types.includes(+id.slice(1)) ? { atk: 1.15, spa: 1.15 } : null);
    for (const k in d) f[k] = (f[k] || 1) * d[k];
  }
  return f;
}
// its ability: the last one given to it, else its own
function frAbOf(m) {
  for (const id of (m.b || []).slice().reverse()) { if (/^a\d+$/.test(id)) return +id.slice(1); const d = FR_CURSES[id]; if (d && d.ab) return abilIdOf(d.ab); }
  return m.ab;
}
// its types: the first one stays, a boon adds or replaces the second; the hex of a curse takes both
function frTypesOf(run, m) {
  const own = rcTypes(m.pid, frRegion(run.r).gen);
  let ty = own;
  for (const id of m.b || []) { if (/^t\d+$/.test(id) && !own.includes(+id.slice(1))) ty = [ty[0], +id.slice(1)]; if (/^x\d+$/.test(id)) ty = [+id.slice(1)]; }
  return ty;
}

/* giving them */
const frBst = (pid) => MON.get(pid).stats.reduce((a, x) => a + x, 0);
// another Pokémon to turn into: clearly stronger, or for a miracle something that others only dream of
function frMorphTo(run, m, miracle) {
  const R = frRegion(run.r), now = frBst(m.pid), l = [];
  for (let sid = 1; sid <= R.max; sid++) {
    const p = SP[sid] && SP[sid].forms[0];
    if (!p || !MON.has(p) || p === m.pid || !frLearn(R, p).length) continue;
    const b = frBst(p), leg = SP[sid].flags & 3;
    if (miracle ? b >= 570 && b <= 720 && !/Slaking|Regigigas/.test(SP[sid].name) : !leg && b >= now + 30 && b <= Math.max(now + 170, 430)) l.push(p);
  }
  return l.length ? frRand(l) : 0;
}
function frMorph(run, m, to) {
  frCount('fool');
  const R = frRegion(run.r), abs = frAbils(R, to);
  m.pid = to;
  m.exp = frExpAt(frGrowth(to), m.lv);
  m.ab = abs.length ? frRand(abs) : 0;
  // it brings its own moves, and at least one it can win with
  const keep = m.m.filter((id) => (m.b || []).includes('m' + id)), own = frMovesAt(R, to, Math.max(m.lv, 12)).filter((id) => !keep.includes(id));
  const best = frLearn(R, to).filter(([l, id]) => l <= m.lv + 20 && (frMove(R, id).power || 0) >= 40 && frMove(R, id).power <= 90 && MOVE.has(id)).map((x) => x[1])[0];
  if (best && !own.some((id) => (frMove(R, id).power || 0) >= 40)) own.unshift(best);
  m.m = [...keep, ...own].slice(0, 4);
  m.no = [];
}
const frLevels = (run, m, n) => { const from = m.lv; if (n < 0) m.low = (m.low || 0) - n; m.lv = Math.max(2, Math.min(100, m.lv + n)); m.exp = frExpAt(frGrowth(m.pid), m.lv); m.no = []; if (n > 0) frLevelUp(run, m, from); };
// give a boon or a curse to a Pokémon; big changes of shape go through the questions, so the page can show them
function frGiveBoon(run, m, id) {
  const R = frRegion(run.r), k = frBoonKind(id);
  m.b = m.b || [];
  if (k === 'mv') { if (!m.b.includes(id)) m.b.push(id); frLearnMove(run, m, +id.slice(1)); return; }
  if (id === 'spurt') return frLevels(run, m, 2);
  if (id === 'apex') return frLevels(run, m, 5);
  if (id === 'star') { m.shiny = true; m.iv = Array(6).fill(31); if (!m.b.includes(id)) m.b.push(id); return; }
  if (id === 'bloom') { const e = (EVO_FROM.get(m.pid) || []).map((x) => x[0]).filter((to) => MON.has(to) && MON.get(to).sid <= R.max && (to < 10000 || m.pid > 10000) && frLearn(R, to).length); if (e.length) run.queue.push({ k: 'evo', u: m.u, to: e, sure: 1 }); else frLevels(run, m, 3); return; }
  if (id === 'morph' || id === 'miracle') { const to = frMorphTo(run, m, id === 'miracle'); if (to) run.queue.push({ k: 'evo', u: m.u, to: [to], sure: 1, morph: 1 }); else frLevels(run, m, 3); return; }
  if (id === 'twin') { const c = JSON.parse(JSON.stringify(m)); Object.assign(c, { u: ++run.n, i: 0, ko: 0, f: 0, from: 'twin' }); frJoin(run, c); return; }
  if (id === 'xback') return frLevels(run, m, -3);
  if (id === 'xforget') { const own = m.m.map((x, i) => i); if (own.length > 1) m.m.splice(frRand(own), 1); return; }
  if (id === 'xdrop') { m.i = 0; return; }
  if (id === 'xhex') { m.b = m.b.filter((x) => !/^x\d+$/.test(x)); m.b.push('x' + frRand(Array.from({ length: R.gen >= 6 ? 18 : 17 }, (_, i) => i + 1).filter((t) => !frTypesOf(run, m).includes(t)))); return; }
  if (!m.b.includes(id)) m.b.push(id);
}
const frCleanse = (run) => run.party.forEach((m) => { if (m.b) m.b = m.b.filter((id) => id[0] !== 'x'); });

/* after every won battle: who heals, who bleeds, who finds something. Nobody is told: it shows on the Pokémon, the money and the bag */
function frBoonsAfter(run) {
  for (const m of run.party) {
    if (m.egg || !m.b) continue;
    if (m.hp <= 0) {
      if (frB(m, 'immortal')) m.hp = 0.3; else if (frB(m, 'phoenix')) { m.hp = 0.5; m.b = m.b.filter((id) => id !== 'phoenix'); } // the feather burns once
      continue;
    }
    if (frB(m, 'leech') && m.hp < 1) { m.hp = Math.min(1, m.hp + 0.15); }
    if (frB(m, 'berserk')) m.hp = Math.max(0.05, m.hp - 0.12);
    if (frB(m, 'xwound')) { m.hp = Math.max(0.05, m.hp - 0.12); }
    if (frB(m, 'midas')) { const n = 12 * m.lv; run.money += n; }
    if (frB(m, 'xgreed') && run.money > 0) { const n = Math.ceil(run.money * 0.06); run.money -= n; }
    if (frB(m, 'scavenger') && Math.random() < 0.2) { const it = frWeighted([['potion', 3], ['ball', 3], ['super', run.floor > 1 ? 4 : 1], ['great', 2]]); frGain(run, it); }
    if (frB(m, 'sprout')) { m.sp = (m.sp || 0) + 1; if (m.sp % 6 === 0 && m.lv < 100) { frLevels(run, m, 1); } }
  }
  const med = run.party.filter((m) => !m.egg && m.hp > 0 && frB(m, 'medic')).length;
  if (med) frAlive(run).forEach((m) => { m.hp = Math.min(1, m.hp + 0.05 * med); });
}
// how much faster or slower a Pokémon learns
function frLearnRate(run, m) { return (frB(m, 'scholar') ? 1.6 : 1) * (frB(m, 'xsleepy') ? 0.4 : 1) * (run.party.some((x) => x !== m && x.hp > 0 && frB(x, 'teacher')) ? 1.3 : 1) * (run.sign === 'study' ? 1.5 : 1); }

/* ---------------- omens: what hangs over a floor ---------------- */
// good: 1 a gift, 0 a price with something to make up for it
const FR_SIGNS = {
  fog: { good: 0 }, blind: { good: 0 }, blood: { good: 0 }, greed: { good: 0 }, drought: { good: 0 }, hush: { good: 0 },
  sight: { good: 1 }, plenty: { good: 1 }, calm: { good: 1 }, sale: { good: 1 }, stars: { good: 1 }, study: { good: 1 }, titans: { good: 1 },
};
function frRollSign(run) {
  if (!run.floor || Math.random() > 0.45) return '';
  return frWeighted(Object.keys(FR_SIGNS).filter((k) => k !== run.lastSign).map((k) => [k, FR_SIGNS[k].good ? 5 - run.rank : 5 + run.rank]));
}

/* ---------------- special rooms ---------------- */
const FR_SPECIAL = ['treasure', 'curse', 'sacrifice', 'dice', 'arcade', 'library', 'lab', 'alpha'];
// Special rooms are special: many floors have none. Which one it is; not: those the floor has, lately seen ones are rarer.
function frRollSpecial(run, ...not) {
  const w = run.floor === 0 ? { treasure: 3, dice: 1.5, lab: 2, alpha: 3, curse: 1.5 } : { treasure: 3, curse: 3, sacrifice: 2.5, dice: 2, arcade: 2, library: 0.5, lab: 2, alpha: 3 }, seen = run.sps || (run.sps = []);
  if (![1, 2, 3].some((t) => frBooks(run, t).length)) delete w.library;
  const k = frWeighted(Object.entries(w).filter(([x]) => !not.includes(x)).map(([x, n]) => [x, n * (seen.slice(-3).includes(x) ? 0.15 : 1)]));
  seen.push(k);
  return k;
}
// behind the secret door: a boon and something else to choose from
function frSecretCards(run) {
  return frShuffle([{ k: 'boon', id: frRollBoon(run, [55, 40, 5]) }, ...frCards(run, 2).filter((c) => c.k !== 'boon').slice(0, 2)]);
}
// a wild Pokémon with a boon of its own: stronger, worth more, and it keeps the boon when you catch it
function frAlphaFoe(run, x) {
  const foe = frWildFoe(run, x, { alpha: 1 }), a = foe.team[0], L = frBoonLists(frRegion(run.r));
  const id = frRand([...L[1].power.filter((k) => FR_POWERS[k].mul), ...L[1].ab, 'whole', 'glass', 'turtle', ...L[2].ab.slice(0, 8)]);
  a.b = [id];
  if (a.lv > 6) a.lv += 1;
  return foe;
}
function frSpecial(run, k, i) {
  if (k === 'treasure') return { k, id: frRollBoon(run) };
  if (k === 'library') { const l = [[1, 6], [2, 3], [3, 0.5]].flatMap(([t, w]) => frBooks(run, t).map((id) => [id, w])), a = []; while (a.length < 3 && l.length) { const id = frWeighted(l); a.push(id); l.splice(l.findIndex((x) => x[0] === id), 1); } return a.length ? { k, ids: a } : { k: 'treasure', id: frRollBoon(run) }; }
  if (k === 'curse') return { k, cards: frShuffle([frCurseCard(run), frCurseCard(run), frCurseCard(run)]) };
  if (k === 'sacrifice') return { k, n: 0, log: [] };
  if (k === 'arcade') return { k, n: 0, price: 150 + 100 * run.floor };
  return { k };
}
// what lies under a card of the cursed room: a boon, a big find or a curse
function frCurseCard(run) {
  const x = Math.random();
  if (x < 0.42) return { k: 'boon', id: frRollBoon(run, [58, 36, 6]) };
  if (x < 0.68) return frCards(run, 2).filter((c) => c.k !== 'boon')[0];
  return { k: 'x' };
}
// the sacrifice: a Pokémon gives part of its max HP; each step costs more and can bring more
const FR_SAC = [0.2, 0.25, 0.3, 0.35, 0.4, 0.5];
function frSacrifice(run, sp, m) {
  const n = sp.n, r = Math.random();
  m.hp = Math.max(0, m.hp - FR_SAC[n]);
  if (m.hp < 0.005) m.hp = 0;
  let out;
  const thing = (it, c = 1) => { frGain(run, it, c); return { k: 'bag', it, n: c }; }, cash = (x) => { const c = Math.round((x * (1 + run.floor * 0.35)) / 50) * 50; run.money += c; return { k: 'money', n: c }; };
  const boon = (w) => { const id = frRollBoon(run, w); run.orbs.push(id); return { k: 'boon', id }; }, curse = () => { const id = frRollCurse(run, m); frGiveBoon(run, m, id); return { k: 'curse', id, u: m.u }; };
  if (n === 0) out = r < 0.5 ? cash(600) : { k: 'none' };
  else if (n === 1) out = r < 0.35 ? { k: 'none' } : r < 0.7 ? cash(1000) : thing('super', 2);
  else if (n === 2) out = r < 0.25 ? curse() : r < 0.75 ? thing('super', 2) : cash(1800);
  else if (n === 3) out = r < 0.3 ? { k: 'none' } : r < 0.75 ? boon([90, 10, 0]) : (() => { const i = frRand(frHeldPool(run)); run.held.push(i); return { k: 'held', i }; })();
  else if (n === 4) out = r < 0.25 ? curse() : boon([45, 53, 2]);
  else out = r < 0.15 ? curse() : boon([0, 80, 20]);
  sp.n++;
  sp.last = out;
  frBury(run, true); // what was given here is not given back, on any rank
  if (sp.n >= FR_SAC.length) sp.done = 1;
  // whoever gives the last one that could still fight has nothing left
  if (!frAlive(run).length) { run.phase = 'over'; run.end = { sac: 1, floor: run.floor, best: frMetaEnd(run, false) }; }
  return out;
}
// the die: every number does something to the whole team
function frRollDie(run, sp) {
  const d = frInt(1, 6);
  sp.d = d;
  sp.done = 1;
  if (d === 1) frAlive(run).forEach((m) => { m.hp = Math.max(0.05, m.hp * 0.5); });
  if (d === 2) { const all = run.party.filter((m) => m.i); all.forEach((m) => { m.i = frRand(frHeldPool(run)); }); if (!all.length) { const i = frRand(frHeldPool(run)); run.held.push(i); } }
  if (d === 3) { const m = frRand(frAlive(run)), to = frMorphTo(run, m); sp.u = m.u; if (to) run.queue.push({ k: 'evo', u: m.u, to: [to], sure: 1, morph: 1 }); }
  if (d === 4) run.money = Math.max(1000, run.money * 2);
  if (d === 5) run.party.forEach((m) => { if (!m.egg) frLevels(run, m, 1); });
  if (d === 6) { sp.id = frRollBoon(run, [20, 70, 10]); run.orbs.push(sp.id); }
  return d;
}
// the machine: three symbols; it breaks some time
function frSpin(run, sp) {
  if (sp.done || run.money < sp.price) return null;
  run.money -= sp.price;
  sp.n++;
  const f = run.floor, k = frWeighted([['none', 52], ['balls', 13], ['med', 16], ['cash', 14], ['candy', 0.8], ['boon', 3.4], ['jack', 0.8]]);
  const S = ['ball', 'med', 'coin', 'candy', 'star', 'seven'], sym = { balls: 'ball', med: 'med', cash: 'coin', candy: 'candy', boon: 'star', jack: 'seven' }[k];
  sp.reels = sym ? [sym, sym, sym] : (() => { const a = frShuffle(S.slice()).slice(0, 3); if (Math.random() < 0.5) a[1] = a[0]; return a; })();
  if (k === 'balls') { const it = f >= 4 ? 'ultra' : f >= 1 ? 'great' : 'ball'; frGain(run, it, 1); sp.won = { k: 'bag', it, n: 1 }; } else if (k === 'med') { const it = f >= 4 ? 'hyper' : 'super'; frGain(run, it, 1); sp.won = { k: 'bag', it, n: 1 }; } else if (k === 'cash') { run.money += sp.price * 4; sp.won = { k: 'money', n: sp.price * 4 }; } else if (k === 'candy') { frGain(run, 'candy', 1); sp.won = { k: 'bag', it: 'candy', n: 1 }; } else if (k === 'boon' || k === 'jack') { const id = frRollBoon(run, k === 'jack' ? [0, 70, 30] : [75, 23, 2]); run.orbs.push(id); sp.won = { k: 'boon', id }; } else sp.won = null;
  if (k === 'jack') frCount('luck');
  if (sp.n >= 3 && Math.random() < 0.22) sp.done = 1;
  return sp.won;
}
// the lab: a needle, and nobody knows what is in it
function frInject(run, sp, m) {
  const r = Math.random();
  if (r < 0.27) { const to = frMorphTo(run, m); sp.r = 'morph'; if (to) run.queue.push({ k: 'evo', u: m.u, to: [to], sure: 1, morph: 1 }); } else if (r < 0.72) { sp.r = 'boon'; sp.id = frRand([...frBoonLists(frRegion(run.r))[1].type, ...['whole', 'glass', 'turtle', 'berserk', 'giant', 'wind']]); frGiveBoon(run, m, sp.id); } else if (r < 0.8) { sp.r = 'none'; } else { sp.r = 'curse'; sp.id = frRollCurse(run, m); frGiveBoon(run, m, sp.id); }
  sp.u = m.u;
  sp.done = 1;
}

/* ---------------- after a Gym Leader: a dark deal or a light gift ---------------- */
// A door opens more often when nobody fainted against the boss. Whoever takes dark deals never sees the light again;
// whoever walks away from one sees it more often.
const FR_PRICES = ['heart', 'curse', 'mate', 'blood', 'levels', 'purse', 'bag'];
function frDoor(run, flawless) {
  if (Math.random() > (flawless ? 0.4 : 0.18)) return null;
  const light = !run.pact && Math.random() < (run.spurned ? 0.7 : 0.3);
  if (light) { const a = frRollBoon(run, [50, 44, 6]), b = frRollBoon(run, [50, 44, 6], [a]); return { k: 'light', ids: [a, b] }; }
  const pay = frShuffle(FR_PRICES.filter((p) => (p !== 'mate' || run.party.filter((m) => !m.egg).length > 2) && (p !== 'purse' || run.money > 1500) && (p !== 'bag' || Object.values(run.bag).reduce((a, x) => a + x, 0) > 5))), ids = [];
  while (ids.length < 3) ids.push(frRollBoon(run, [15, 72, 13], ids));
  return { k: 'dark', offers: ids.map((id, i) => ({ id, pay: pay[i % pay.length] })) };
}
function frPay(run, o, m) {
  if (o.pay === 'heart') m.b.push('xheart'); // each deal takes another part
  if (o.pay === 'curse') { o.curse = frRollCurse(run, m); frGiveBoon(run, m, o.curse); }
  if (o.pay === 'mate') { const l = run.party.filter((x) => x !== m && !x.egg), gone = frRand(l); if (gone) { if (gone.i) run.held.push(gone.i); run.party = run.party.filter((x) => x !== gone); o.gone = gone.pid; } }
  if (o.pay === 'blood') run.party.forEach((x) => { if (!x.egg && x.hp > 0) x.hp = Math.max(0.05, x.hp * 0.4); });
  if (o.pay === 'levels') frLevels(run, m, -5);
  if (o.pay === 'purse') run.money = 0;
  if (o.pay === 'bag') run.bag = {};
  run.pact = (run.pact || 0) + 1;
}
