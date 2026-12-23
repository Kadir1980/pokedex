/* ---------------- Battle Frontier: encounters ----------------
   One room on every floor where a Pokémon can join. A scene is a place with one thing in it (props.js), a sentence
   (meet-text.js) and the Pokémon it can happen to. Whoever walks up to it is tested: it fights to see what you can do,
   then comes along with a Friend Ball. Sometimes there is more to it, and nobody says so before. */
// id: [the lands it needs (none: anywhere), the Pokémon, first floor]. The id is also the thing in the picture.
const FR_MEETS = {
  bins: [[], [172, 52, 568, 88, 263, 509, 300, 431, 209]],
  box: [[], [133, 58, 37, 216, 506, 835, 926, 667, 403, 744, 175]],
  ice: [['snow'], [131, 220, 361, 363, 712, 613, 215, 582, 872, 974, 86]],
  house: [[], [92, 200, 353, 607, 355, 708, 854, 778]],
  cage: [[], [359, 228, 123, 246, 447, 624, 570, 83, 127]],
  fire: [[], [446, 674, 322, 324, 316, 935, 631, 206, 819]],
  net: [['coast'], [120, 116, 341, 692, 747, 72, 98, 278, 963, 690, 223]],
  grave: [[], [104, 562, 971, 425, 622, 442, 679, 353]],
  log: [['meadow', 'autumn', 'blossom', 'murk'], [16, 163, 276, 396, 519, 661, 821, 177, 333, 714, 190]],
  pylon: [[], [81, 239, 100, 179, 595, 694, 602, 417, 587, 921, 309]],
  well: [[], [50, 343, 194, 60, 339, 270, 54, 79, 848]],
  statue: [[], [185, 74, 95, 438, 299, 874, 932, 524, 703, 410]],
  flowers: [['meadow', 'blossom', 'coast'], [187, 43, 742, 315, 548, 669, 420, 415, 191, 761, 764]],
  ring: [['meadow', 'murk', 'autumn', 'blossom'], [46, 285, 590, 755, 859, 280, 856, 35]],
  suitcase: [[], [707, 360, 174, 173, 440, 439, 677, 702, 25]],
  snowman: [['snow'], [459, 238, 225, 10103, 613, 361, 215]],
  cake: [[], [684, 868, 420, 316, 446, 682, 840, 819, 173]],
  puddle: [[], [418, 60, 453, 296, 66, 236, 183, 532, 307]],
  hill: [[], [35, 774, 577, 605, 337, 338, 39, 120, 280]],
  lava: [['volcano'], [218, 240, 837, 322, 324, 850, 636, 228, 757, 776]],
  bones: [['canyon'], [27, 328, 551, 104, 331, 449, 443, 557, 843, 451, 968]],
  bucket: [['coast', 'meadow', 'autumn'], [129, 349, 223, 118, 170, 456, 746, 846, 318, 602]],
  post: [[], [66, 447, 296, 532, 538, 539, 559, 56, 739, 870, 214, 236]],
  lamp: [[], [48, 313, 314, 265, 193, 412, 872, 824, 919, 595, 636, 41]],
  poster: [[], [198, 302, 509, 215, 827, 52, 559, 859, 551]],
  books: [[], [63, 325, 677, 79, 54, 686, 96, 517, 574, 577, 177]],
  boat: [['coast'], [781, 90, 131, 320, 592, 138, 140, 769, 222, 564]],
  nest: [[], [147, 371, 610, 704, 714, 782, 633, 443, 885, 996, 566, 142], 2],
  scarecrow: [['autumn', 'meadow'], [198, 331, 353, 710, 708, 946, 163, 273]],
  leaf: [['meadow', 'murk', 'blossom'], [704, 270, 540, 194, 580, 753, 672, 357, 588, 616]],
  // these have to be opened first (unlocks.js)
  road: [[], [143, 289, 446, 626, 760, 128, 713, 901, 115], 2],
  tv: [[], [479, 137, 81, 702, 877, 309, 877, 587, 462, 940]],
  song: [[], [131, 39, 728, 333, 441, 79, 60, 349, 592, 751, 938]],
  mirror: [[], [570, 132, 778, 202, 122, 302, 436, 280, 859, 439]],
  train: [[], [58, 506, 744, 835, 926, 676, 309, 228, 209, 133]],
  crater: [[], [374, 35, 774, 173, 337, 338, 120, 605, 137, 299], 1],
};
// what can be behind it: how often, compared with the others. FR_TWIST: how often there is anything at all.
const FR_TWISTS = { hurt: 3, gift: 3, parent: 2.5, owner: 2.5, gifted: 2, hungry: 2, old: 2, fake: 1.2, cursed: 1.2, thief: 1.2, twins: 0.8 }, FR_TWIST = 0.42, FR_FRIEND = 454, FR_FRIEND_P = 0.92;
const FR_FOODS = ['potion', 'super', 'hyper', 'candy'];
// the family a Pokémon belongs to, by its first form
function frFamily(pid) { for (let k = 0; k < 3 && EVO_TO.has(pid); k++) { const e = EVO_TO.get(pid), from = Array.isArray(e) ? (Array.isArray(e[0]) ? e[0][0] : e[0]) : e; if (!from || !MON.has(from) || from === pid) break; pid = from; } return MON.get(pid).sid; }
// Rolls the encounter of a floor when the map is made: a scene that fits the land, best one you have not seen for a
// while, and a Pokémon of the region that is not in your team yet.
function frMeetRoll(run, land, not = []) {
  const R = frRegion(run.r), have = new Set([...run.party, ...frBoxed(run)].filter((m) => !m.egg).map((m) => m.pid).concat(not).map(frFamily)), seen = run.met || (run.met = []), ever = frMeta().met || {}, first = !run.floor;
  // a lone starter is tested by somebody its size, whom it can touch
  const strong = [340, 400, 460][run.floor] || 999, sum = (pid) => MON.get(pid).stats.reduce((a, x) => a + x, 0);
  const fits = (pid) => MON.has(pid) && sum(pid) <= strong && (run.floor || !MON.get(pid).types.includes(8)) && MON.get(pid).sid <= R.max && !have.has(frFamily(pid)) && frMovesAt(R, pid, FR_START_LV).length > 0;
  const list = Object.entries(FR_MEETS).map(([id, [lands, pids, from]]) => ({ id, own: lands.includes(land), ok: (!lands.length || lands.includes(land)) && run.floor >= (from || 0) && !frLocked('m', id), pids: pids.filter(fits) })).filter((x) => x.ok && x.pids.length && !seen.includes(x.id));
  if (!list.length) return null;
  const s = frWeighted(list.map((x) => [x, (x.own ? 2.2 : 1) / (1 + (ever[x.id] || 0))]));
  let tw = Math.random() < FR_TWIST ? frWeighted(Object.entries(FR_TWISTS).filter(([k]) => !(first && ['thief', 'parent', 'owner', 'old'].includes(k)))) : '';
  let pid = frRand(s.pids);
  const big = (EVO_FROM.get(pid) || []).map(([to]) => to).filter((to) => MON.has(to) && to < 10000 && MON.get(to).sid <= R.max && frMovesAt(R, to, 20).length);
  if (tw === 'parent' && !big.length) tw = '';
  seen.push(s.id);
  return { id: s.id, pid, tw, big: tw === 'parent' ? frRand(big) : 0 };
}
// its level: like yours at this point of the floor, so it can fight along at once
function frMeetLv(run, i) {
  const best = Math.max(...frAlive(run).map((m) => m.lv), 2);
  return Math.max(3, Math.min(best - (run.floor ? 0 : 1), Math.max(Math.round(frRoomLv(run, i)), best - 3)));
}
// what the encounter is made of, once you stand in front of it
function frMeetSet(run, n, i) {
  const q = n.meet, R = frRegion(run.r), meta = frMeta();
  if (q.lv) return;
  q.lv = frMeetLv(run, i) + (q.tw === 'old' ? 3 : 0);
  // late in a run the small ones have grown up, unless they are the point of it
  const grown = q.tw !== 'parent' && q.lv > 30 ? frGrown(R, q.pid, q.lv - 6) : q.pid;
  q.pid = grown;
  q.real = q.tw === 'fake' ? (R.max >= 571 && Math.random() < 0.6 && q.pid !== 570 ? 570 : 132) : q.pid;
  if (q.tw === 'fake' && !frMovesAt(R, q.real, q.lv).length) { q.real = q.pid; q.tw = ''; }
  const m = frMon(run, q.real, q.lv, 'wild');
  if (q.tw === 'parent' || q.tw === 'old') m.iv = m.iv.map((x) => Math.max(x, 22));
  q.mon = { pid: m.pid, lv: m.lv, iv: m.iv, nat: m.nat, ab: m.ab, m: m.m, shiny: m.shiny };
  meta.met = meta.met || {};
  meta.met[q.id] = (meta.met[q.id] || 0) + 1;
  store.set('fr.meta', meta);
}
// You walk up to it. Gives what happens: 'fight' (it tests you), 'come' (it follows without a fight), 'gone'.
function frMeetGo(run) {
  const n = frRoom(run), q = n.meet;
  if (q.tw === 'thief') {
    q.lost = Math.min(run.money, Math.max(200, Math.round((run.money * 0.18) / 10) * 10));
    run.money -= q.lost;
    if (Math.random() < 0.5) { q.item = frRand(frHeldPool(run)); run.held.push(q.item); }
    n.done = 1;
    return 'gone';
  }
  if (q.tw === 'hungry') {
    const food = FR_FOODS.find((k) => frHas(run, k));
    if (food) { frSpend(run, food); q.ate = food; run.after = null; run.catch = frMeetCatch(run, n); run.phase = 'after'; return 'come'; }
    q.tw = '';
  }
  if (q.tw === 'owner') n.foe = Object.assign(frTrainer(run, run.map.at), { meet: 1 });
  else if (q.tw === 'parent') { const b = frMon(run, q.big, q.lv + 1, 'wild'); n.foe = { wild: 1, meet: 1, team: [{ pid: b.pid, lv: b.lv, m: b.m, iv: b.iv, nat: b.nat, ab: b.ab }] }; } else n.foe = { wild: 1, meet: 1, team: [Object.assign({}, q.mon, { lv: q.lv - (run.floor ? 0 : 1) }, q.tw === 'hurt' ? { hp: 0.5 } : {})] };
  return 'fight';
}
// the Pokémon that wants to come along, for the page where you throw the ball
function frMeetCatch(run, n) {
  const q = n.meet, c = Object.assign({}, q.mon, { friend: 1, tries: 0, tw: q.tw });
  if (q.tw === 'hurt') c.hp = 0.35;
  if (q.tw === 'gift') c.i = q.item = q.item || frRand(frHeldPool(run));
  if (q.tw === 'gifted') c.b = [q.boon = q.boon || frRollBoon(run, [55, 40, 5])];
  if (q.tw === 'cursed') c.b = [q.boon = q.boon || frRollBoon(run, [0, 80, 20]), q.curse = q.curse || frRollCurse(run, c)];
  if (q.tw === 'twins') { const m = frMon(run, q.real, q.lv, 'wild'); c.twin = { pid: m.pid, lv: m.lv, iv: m.iv, nat: m.nat, ab: m.ab, m: m.m, shiny: m.shiny }; }
  return c;
}
// the line that tells what was behind it
function frMeetTold(run, q) {
  const x = t('frTwist')[q.tw], n = monName(q.tw === 'fake' ? q.pid : q.real || q.pid);
  if (!x) return '';
  return x(n, q.tw === 'gift' ? itemName(q.item) : q.tw === 'hungry' ? itemName(FR_IT[q.ate]) : q.tw === 'thief' ? frCash(q.lost) : '');
}
// Pokémon worth a ball of your own when you meet them in the wild
const frIsRare = (foe) => !!(foe && foe.wild && !foe.meet && (foe.alpha || foe.legend || foe.team[0].shiny));
