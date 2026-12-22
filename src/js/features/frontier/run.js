/* ---------------- Battle Frontier: a roguelike run through a region ----------------
   Start with one of the region's starters at level 5 and climb nine floors. Each floor is a stretch of the real game
   (Route 1, Viridian Forest...) with a small map of rooms to choose from: wild Pokémon of those places at their
   levels, trainers, the rival and villain battles of that stretch, mystery events, Poké Marts and Pokémon Centers.
   The floor ends with its Gym Leader and their real team; the last floor is the Elite Four and the Champion.
   Experience, evolutions and new moves work like in the games, damage stays from one battle to the next, and one
   lost battle ends the run. After trainer battles you pick one of three rewards; wild Pokémon can be caught.
   Ideas from PokéRogue (no healing between battles, catching, stacking rewards), Slay the Spire (a map of rooms,
   ascension ranks) and the Battle Factory. */
// g: the game (story, places, teams, rules), max: highest species number in that generation, ace: region tile
const FR_REGIONS = [
  { k: 'kanto', n: 'Kanto', g: 'frlg', gen: 3, max: 386, ace: 6 },
  { k: 'johto', n: 'Johto', g: 'hgss', gen: 4, max: 493, ace: 149 },
  { k: 'hoenn', n: 'Hoenn', g: 'oras', gen: 6, max: 721, ace: 376 },
  { k: 'sinnoh', n: 'Sinnoh', g: 'pt', gen: 4, max: 493, ace: 445 },
  { k: 'unova', n: 'Unova', g: 'b2w2', gen: 5, max: 649, ace: 612 },
  { k: 'kalos', n: 'Kalos', g: 'xy', gen: 6, max: 721, ace: 282 },
  { k: 'galar', n: 'Galar', g: 'swsh', gen: 8, max: 905, ace: 887 },
  { k: 'paldea', n: 'Paldea', g: 'sv', gen: 9, max: 1025, ace: 970 },
];
const frRegion = (k) => FR_REGIONS.find((r) => r.k === k) || FR_REGIONS[0];
// ranks: stronger trainers, smarter trainers, less healing
const FR_RANK_LV = [0, 2, 4, 6], FR_HEAL = [1, 1, 0.5, 0.25];
const frSmart = (run, kind) => kind === 'boss' ? run.rank > 0 || run.floor >= 8 : kind === 'elite' ? run.rank > 0 : run.rank > 1;
const FR_FLOORS = 9, FR_ROWS = 4, FR_PARTY = 6, FR_EXP = 3, FR_START_LV = 5, FR_FLEE = 0.25, FR_SHINY = 1 / 64;
// the ways of meeting wild Pokémon that are open from the start (no Surf, no Good Rod, no gifts or legends)
const FR_WILD = new Set([1, 2, 8, 9, 10, 14, 15, 16, 17, 38, 44, 56, 57, 63, 64, 65, 66, 900]);
// items: ids in the items list
const FR_IT = { ball: 2220, great: 2221, ultra: 2222, potion: 17, super: 26, hyper: 25, max: 24, revive: 28, maxrev: 29, candy: 50 };
const FR_HEALS = { potion: 20, super: 50, hyper: 200, max: 9999 }; // HP a potion gives back
const FR_BALL = { ball: 1, great: 1.5, ultra: 2 };
const FR_PRICE = { ball: 200, great: 600, ultra: 1200, potion: 300, super: 700, hyper: 1200, revive: 1500, max: 2500 };
// run-long charms: the relics of this roguelike, each at most once
const FR_CHARMS = { egg: 208, coin: 200, bell: 195, honey: 94 };
// held items a reward can bring: [item id, first generation]
const FR_HELD = [[211, 2], [197, 3], [274, 4], [264, 4], [247, 4], [252, 4], [135, 3], [134, 3], [245, 4], [683, 6], [583, 5], [230, 3], [209, 2], [194, 2], [244, 4], [243, 4], [682, 6], [1178, 8], [584, 5], [180, 3], [178, 3], [181, 3], [191, 3], [1698, 9], [1701, 9], [1702, 9], [1176, 8], [190, 2]];

const frRun = () => store.get('fr.run', null);
const frSave = (run) => store.set('fr.run', run);
const frMeta = () => Object.assign({ rank: 0, best: {}, clear: {}, hof: [], runs: 0, wins: 0 }, store.get('fr.meta', {}));
const frMem = (run, u) => run.party.find((m) => m.u === u);
const frAlive = (run) => run.party.filter((m) => m.hp > 0 && !m.egg);
const frRand = (a) => a[Math.floor(Math.random() * a.length)];
const frInt = (a, z) => a + Math.floor(Math.random() * (z - a + 1));
const frShuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const frWeighted = (list) => { const sum = list.reduce((a, x) => a + x[1], 0); let r = Math.random() * sum; for (const x of list) { r -= x[1]; if (r <= 0) return x[0]; } return list[list.length - 1][0]; };

// the game of a region, kept once loaded so results can be worked out at once
const FR_GD = {};
const frLoad = (R) => (FR_GD[R.g] ? Promise.resolve(FR_GD[R.g]) : gameData(R.g).then((d) => (FR_GD[R.g] = d)));
const frReady = (R) => !!FR_GD[R.g];

/* ---------------- Pokémon: levels, experience, moves, evolutions ---------------- */
// experience needed for a level, by growth rate (1 slow, 2 medium fast, 3 fast, 4 medium slow, 5 erratic, 6 fluctuating)
function frExpAt(g, n) {
  if (n <= 1) return 0;
  const c = n ** 3;
  if (g === 3) return Math.floor((4 * c) / 5);
  if (g === 2) return c;
  if (g === 4) return Math.max(0, Math.floor(1.2 * c - 15 * n * n + 100 * n - 140));
  if (g === 1) return Math.floor((5 * c) / 4);
  if (g === 5) return n < 50 ? Math.floor((c * (100 - n)) / 50) : n < 68 ? Math.floor((c * (150 - n)) / 100) : n < 98 ? Math.floor((c * Math.floor((1911 - 10 * n) / 3)) / 500) : Math.floor((c * (160 - n)) / 100);
  if (g === 6) return n < 15 ? Math.floor((c * (Math.floor((n + 1) / 3) + 24)) / 50) : n < 36 ? Math.floor((c * (n + 14)) / 50) : Math.floor((c * (Math.floor(n / 2) + 32)) / 50);
  return c;
}
const frGrowth = (pid) => SP[MON.get(pid).sid].growth || 2;
const frLevelOf = (pid, e) => { const g = frGrowth(pid); let n = 1; while (n < 100 && frExpAt(g, n + 1) <= e) n++; return n; };
// the level-up moves of a Pokémon in the region's game
const frLearn = (R, pid) => { const L = FR_GD[R.g].learn; const row = L[pid] || L[SP[MON.get(pid).sid].forms[0]]; return (row && row[0]) || []; };
// what a Pokémon knows at a level: its last four level-up moves, like a wild one
function frMovesAt(R, pid, lv) {
  const out = [];
  for (const [l, id] of frLearn(R, pid).slice().sort((a, b) => a[0] - b[0])) {
    if (l > lv) break;
    const i = out.indexOf(id);
    if (i >= 0) out.splice(i, 1);
    if (MOVE.has(id)) out.push(id);
  }
  return out.slice(-4).length ? out.slice(-4) : [33];
}
// a new Pokémon: random IVs and nature, one of its usual abilities
function frMon(run, pid, lv, from, extra) {
  const R = frRegion(run.r), m = MON.get(pid), abs = (m.abil || []).filter((a) => !a[1]).map((a) => a[0]);
  const shiny = Math.random() < FR_SHINY * (run.charms && run.charms.includes('honey') ? 4 : 1);
  return Object.assign({ u: ++run.n, pid, lv, exp: frExpAt(frGrowth(pid), lv), hp: 1, iv: Array.from({ length: 6 }, () => frInt(shiny ? 10 : 0, 31)), nat: frInt(0, 24), ab: abs.length ? frRand(abs) : 0, m: frMovesAt(R, pid, lv), i: 0, ko: 0, f: 0, from, shiny }, extra || {});
}
// max HP, for potions that heal a fixed amount
function frMaxHp(run, m) {
  const gen = frRegion(run.r).gen, b = MON.get(m.pid).stats[0];
  if (m.pid === 292) return 1;
  return Math.floor(((2 * b + (m.iv ? m.iv[0] : 15) + (gen >= 3 ? Math.floor(Math.min(252, m.lv * 2) / 4) : 0)) * m.lv) / 100) + m.lv + 10;
}
// experience from beating a Pokémon (Generation 5 formula), times FR_EXP since a run has fewer battles than a journey
const frExpFor = (b, L, Lp, trainer) => Math.floor(((b * L) / 5) * Math.pow((2 * L + 10) / (L + Lp + 10), 2.5) + 1) * (trainer ? 1.5 : 1);
// evolutions a Pokémon can make at its level: level ones at their level, everything else (stones, trade, friendship) at 32
function frEvos(R, pid, lv) {
  return (EVO_FROM.get(pid) || []).filter(([to]) => MON.has(to) && MON.get(to).sid <= R.max && (to < 10000 || pid > 10000)).map(([to, ms]) => {
    const lvs = ms.map((x) => x[5]).filter((x) => x > 0);
    return [to, lvs.length ? Math.min(...lvs) : 32];
  }).filter(([, l]) => l <= lv);
}
// Give experience to everyone who can still fight; level-ups queue their new moves and evolutions.
// Returns [[u, from, to]] for the levels gained.
function frGrant(run, foes, trainer) {
  const R = frRegion(run.r), boost = run.charms && run.charms.includes('egg') ? 1.5 : 1, lv = [];
  for (const m of frAlive(run)) {
    const from = m.lv;
    for (const f of foes) m.exp += Math.floor(FR_EXP * boost * frExpFor(MON.get(f.pid).exp || 60, f.lv, m.lv, trainer));
    m.exp = Math.min(m.exp, frExpAt(frGrowth(m.pid), 100));
    m.lv = frLevelOf(m.pid, m.exp);
    if (m.lv > from) { lv.push([m.u, from, m.lv]); m.no = []; frLevelUp(run, m, from); }
  }
  return lv;
}
function frLevelUp(run, m, from) {
  const R = frRegion(run.r);
  for (const [l, id] of frLearn(R, m.pid)) if (l > from && l <= m.lv && MOVE.has(id) && !m.m.includes(id)) frLearnMove(run, m, id);
  const evo = frEvos(R, m.pid, m.lv).filter(([to]) => !(m.no || []).includes(to));
  if (evo.length && !run.queue.some((q) => q.k === 'evo' && q.u === m.u)) run.queue.push({ k: 'evo', u: m.u, to: evo.map((x) => x[0]) });
}
// a move to learn: straight in while there is room, else a question
function frLearnMove(run, m, id) {
  if (m.m.includes(id) || run.queue.some((q) => q.k === 'move' && q.u === m.u && q.mv === id)) return;
  if (m.m.length < 4) { m.m.push(id); (run.learned = run.learned || []).push([m.u, id]); }
  else run.queue.push({ k: 'move', u: m.u, mv: id });
}
function frEvolve(run, m, to) {
  const R = frRegion(run.r), share = m.hp, abs = (MON.get(to).abil || []).filter((a) => !a[1]).map((a) => a[0]);
  m.pid = to;
  m.hp = share;
  if (abs.length && !abs.includes(m.ab)) m.ab = abs[0];
  // moves the new form learns on evolving (level 0) or at its level
  for (const [l, id] of frLearn(R, to)) if ((l === 0 || l === m.lv) && MOVE.has(id)) frLearnMove(run, m, id);
  // it may evolve again right away (a Rare Candy past two levels)
  frLevelUp(run, m, m.lv);
}

/* ---------------- the floors ---------------- */
// Nine floors from the game's story: the places between one Gym and the next, the rival and villain battles there,
// and the Gym Leader; the ninth is the way to the League with the Elite Four and the Champion.
const FR_FLOOR_CACHE = {};
function frFloors(R) {
  if (FR_FLOOR_CACHE[R.k]) return FR_FLOOR_CACHE[R.k];
  const d = FR_GD[R.g], pr = d.prog || { s: [[]], a: [] }, s = pr.s[0], byId = new Map(d.boss.map((b) => [b.id, b]));
  const kind = (id) => (byId.get(id) || {}).c;
  const gyms = s.map((id, i) => [id, i]).filter(([id]) => kind(id) === 'gym').slice(0, 8);
  const champAt = s.findIndex((id) => kind(id) === 'champ');
  const seenE4 = new Set(), e4 = s.filter((id) => kind(id) === 'e4' && !seenE4.has(byId.get(id).n) && seenE4.add(byId.get(id).n)).slice(0, 4);
  const step = (i) => { const a = pr.a[i]; if (!a) return -1; const k = (Array.isArray(a) ? a : [a]).filter((x) => x >= 0); return k.length ? Math.min(...k) : -1; };
  const out = [];
  let prev = -1, lastPool = [];
  const segs = gyms.map(([id, at]) => ({ boss: id, to: at })).concat([{ boss: s[champAt] || (d.boss.find((b) => b.c === 'champ') || {}).id, to: champAt >= 0 ? champAt : s.length, league: true }]);
  for (const sg of segs) {
    const b = byId.get(sg.boss), top = b ? Math.max(...bossTeam(b).map((p) => p[1])) : 50;
    const areas = new Set(d.areas.map((_, i) => i).filter((i) => { const k = step(i); return k > prev && k <= sg.to; }));
    let pool = d.enc.filter((r) => areas.has(r[2]) && FR_WILD.has(r[3]) && r[4] != null && r[5] != null && r[5] <= top && MON.has(r[0]) && MON.get(r[0]).sid <= R.max);
    if (!pool.length) pool = lastPool;
    lastPool = pool;
    const elites = s.slice(prev + 1, sg.to).filter((id) => ['rival', 'evil'].includes(kind(id)));
    const names = [...new Set(pool.map((r) => r[2]))].slice(0, 3).map((i) => d.areas[i]);
    out.push({ boss: sg.boss, league: !!sg.league, e4: sg.league ? e4 : [], pool, elites, places: names, top });
    prev = sg.to;
  }
  return (FR_FLOOR_CACHE[R.k] = out.slice(0, FR_FLOORS));
}
const frFloor = (run) => frFloors(frRegion(run.r))[run.floor];
const frBoss = (R, id) => FR_GD[R.g].boss.find((b) => b.id === id);

// The map of a floor: rows of up to three rooms, each linked to the rooms beside it in the next row, then the boss.
// The ninth floor has two rows on the way to the League, then the Elite Four and the Champion one after the other.
function frMakeMap(run) {
  const F = frFloor(run), rows = F.league ? 2 : FR_ROWS, nodes = [];
  for (let r = 0; r < rows; r++) {
    const cols = r === 0 ? frShuffle([0, 1, 2]).slice(0, frInt(2, 3)).sort() : frShuffle([0, 1, 2]).slice(0, frInt(2, 3)).sort();
    for (const c of cols) nodes.push({ r, c, k: '', next: [] });
  }
  const row = (r) => nodes.filter((n) => n.r === r);
  for (let r = 0; r < rows - 1; r++) {
    const a = row(r), b = row(r + 1);
    for (const n of a) n.next = b.filter((x) => Math.abs(x.c - n.c) <= 1).map((x) => nodes.indexOf(x));
    for (const n of a) if (!n.next.length) n.next = [nodes.indexOf(b.reduce((p, x) => (Math.abs(x.c - n.c) < Math.abs(p.c - n.c) ? x : p)))];
    for (const x of b) if (!a.some((n) => n.next.includes(nodes.indexOf(x)))) { const n = a.reduce((p, y) => (Math.abs(y.c - x.c) < Math.abs(p.c - x.c) ? y : p)); n.next.push(nodes.indexOf(x)); }
  }
  // what is in each room
  const last = rows - 1, elites = F.elites.slice(), early = run.floor < 2;
  for (const n of nodes) {
    if (n.r === 0) n.k = frWeighted([['wild', 6], ['trainer', 4]]);
    else if (n.r === last) n.k = frWeighted([['wild', 3], ['trainer', 3], ['event', 2]]);
    else n.k = frWeighted([['wild', 4], ['trainer', 4], ['event', 3], ['mart', early ? 1 : 2]]);
  }
  const put = (r, k) => { const c = row(r).filter((n) => !['center', 'mart', 'elite'].includes(n.k)); if (c.length) frRand(c).k = k; };
  put(last, 'center'); // always a chance to heal before the boss
  if (!nodes.some((n) => n.k === 'mart')) put(Math.max(0, last - 1), 'mart');
  if (elites.length) { const r = F.league ? 0 : frInt(1, last); const c = row(r).filter((n) => !['center', 'mart'].includes(n.k)); if (c.length) Object.assign(frRand(c), { k: 'elite', b: elites[elites.length - 1] }); }
  run.map = { nodes, at: -1, path: [], boss: F.league ? [...F.e4, F.boss] : [F.boss], bi: 0 };
}
// rooms you can go to now: the first row, then those linked from where you are; after the last row, the boss
function frReach(run) {
  const M = run.map;
  if (M.at === -1) return M.nodes.map((n, i) => (n.r === 0 ? i : -1)).filter((i) => i >= 0);
  if (M.at === -2) return [];
  return M.nodes[M.at].next;
}
const frAtBoss = (run) => run.map.at >= 0 && !run.map.nodes[run.map.at].next.length || run.map.at === -2;

/* ---------------- who you meet ---------------- */
const frLvAdd = (run) => FR_RANK_LV[run.rank];
function frWildMon(run, pool) {
  const r = frWeighted((pool || frFloor(run).pool).map((x) => [x, x[6] || 10]));
  return { pid: r[0], lv: Math.min(100, frInt(r[4], r[5]) + frLvAdd(run)) };
}
// a trainer: one to three Pokémon of these places, a little stronger than the wild ones
function frTrainer(run) {
  const F = frFloor(run), n = run.floor < 2 ? frInt(1, 2) : frInt(2, 3), maxWild = Math.max(...F.pool.map((r) => r[5]));
  const lv = Math.min(F.top - 1, maxWild + frInt(1, 2)) + frLvAdd(run), team = [], sids = new Set();
  for (let k = 0; k < 20 && team.length < n; k++) {
    const x = frWildMon(run);
    if (sids.has(MON.get(x.pid).sid)) continue;
    sids.add(MON.get(x.pid).sid);
    team.push({ pid: x.pid, lv: Math.max(2, lv - frInt(0, 2)) });
  }
  const R = frRegion(run.r);
  return { cls: frRand(t('frTrainers')), team: team.map((x) => ({ ...x, m: frMovesAt(R, x.pid, x.lv), iv: 10 })) };
}
// the rival knows which starter you took, like in the games
const frStarterKey = (run) => ['grass', 'fire', 'water'][run.starter] || 'grass';
// a boss's real team at its real levels (plus the rank), with the moves the game gives it
function frBossTeam(run, b) {
  return bossTeam(b, frStarterKey(run)).map((p) => ({ pid: p[0], lv: Math.min(100, p[1] + frLvAdd(run)), raw: p }));
}
// what a room holds, made the first time you step in so it stays the same after a reload
function frEnter(run, i) {
  const n = run.map.nodes[i];
  if (n.k === 'wild') n.foe = n.foe || { team: [frWildMon(run)] };
  else if (n.k === 'trainer') n.foe = n.foe || frTrainer(run);
  else if (n.k === 'elite') n.foe = n.foe || { b: n.b, team: frBossTeam(run, frBoss(frRegion(run.r), n.b)) };
  else if (n.k === 'event') n.ev = n.ev || frEvent(run);
  else if (n.k === 'mart') n.shop = n.shop || frShop(run);
  if (n.foe && n.k === 'wild') n.foe.team.forEach((x) => { if (x.shiny == null) x.shiny = Math.random() < FR_SHINY * (run.charms.includes('honey') ? 4 : 1); });
  run.map.at = i;
  run.map.path.push(i);
  run.node = i;
  run.phase = n.k === 'center' ? 'center' : n.k === 'mart' ? 'mart' : n.k === 'event' ? 'event' : 'foe';
}
function frEnterBoss(run) {
  const R = frRegion(run.r), id = run.map.boss[run.map.bi], b = frBoss(R, id);
  run.map.at = -2;
  run.node = -2;
  run.bossFoe = { b: id, team: frBossTeam(run, b) };
  run.phase = 'foe';
}
// the foe of the room you are in
const frFoeNow = (run) => (run.node === -2 ? run.bossFoe : run.map.nodes[run.node] && run.map.nodes[run.node].foe);
const frKindNow = (run) => (run.node === -2 ? 'boss' : run.map.nodes[run.node] ? run.map.nodes[run.node].k : '');

/* ---------------- events ---------------- */
// mystery rooms: a find, a risk or a deal
function frEvent(run) {
  const F = frFloor(run), list = [['item', 4], ['spring', 2], ['gamble', 2], ['tutor', 2], ['trade', 2], ['egg', run.party.length < FR_PARTY ? 2 : 0], ['shrine', 2], ['legend', run.floor >= 2 ? 1 : 0]];
  const k = frWeighted(list.filter((x) => x[1] > 0));
  const ev = { k };
  if (k === 'item') ev.item = frWeighted([['ball', 3], ['great', run.floor >= 2 ? 2 : 0], ['potion', 3], ['super', run.floor >= 2 ? 2 : 0], ['revive', 2], ['candy', 2]].filter((x) => x[1] > 0)), ev.n = { ball: 3, great: 2, potion: 2 }[ev.item] || 1;
  if (k === 'gamble') ev.bet = 200 + 150 * run.floor;
  if (k === 'tutor') { const tm = frTmFor(run); if (!tm) return frEvent(run); ev.mv = tm.mv; }
  if (k === 'trade') ev.mon = frWildMon(run);
  if (k === 'legend') {
    const R = frRegion(run.r), d = FR_GD[R.g], stat = d.enc.filter((r) => r[3] === 20 && MON.has(r[0]) && MON.get(r[0]).sid <= R.max);
    if (!stat.length) return frEvent(run);
    const r = frRand(stat);
    ev.mon = { pid: r[0], lv: Math.min(F.top + 3, Math.max(r[4] || F.top, F.top - 2)) + frLvAdd(run) };
  }
  return ev;
}
// a TM move from the region's game that someone in the party can learn and does not know
function frTmFor(run) {
  const R = frRegion(run.r), d = FR_GD[R.g], tms = Object.keys(d.tm || {}).map(Number).filter((id) => MOVE.has(id) && (MOVE.get(id).power || 0) >= 50);
  const can = (m, id) => { const row = d.learn[m.pid] || d.learn[SP[MON.get(m.pid).sid].forms[0]]; return row && row[1] && row[1].includes(id) && !m.m.includes(id); };
  const opts = frShuffle(tms.slice()).filter((id) => frAlive(run).some((m) => can(m, id)) || run.party.some((m) => !m.egg && can(m, id)));
  return opts.length ? { mv: opts[0], can } : null;
}
const frCanTm = (run, m, id) => { const d = FR_GD[frRegion(run.r).g], row = d.learn[m.pid] || d.learn[SP[MON.get(m.pid).sid].forms[0]]; return !m.egg && !!(row && row[1] && row[1].includes(id)) && !m.m.includes(id); };

/* ---------------- shops and rewards ---------------- */
function frShop(run) {
  const f = run.floor, out = [{ k: 'ball' }, { k: 'potion' }];
  if (f >= 2) out.push({ k: 'great' }, { k: 'super' });
  if (f >= 4) out.push({ k: 'ultra' }, { k: 'hyper' });
  out.push({ k: 'revive' });
  if (Math.random() < 0.5) { const tm = frTmFor(run); if (tm) out.push({ k: 'tm', mv: tm.mv, p: 2000 + 300 * f }); }
  else out.push({ k: 'held', i: frRand(frHeldPool(run)), p: 2500 + 300 * f });
  return out.map((x) => ({ ...x, p: x.p || FR_PRICE[x.k] }));
}
function frHeldPool(run) {
  const gen = frRegion(run.r).gen, have = new Set(run.party.map((m) => m.i));
  const all = FR_HELD.filter(([, g]) => g <= gen).map(([id]) => id), fresh = all.filter((id) => !have.has(id));
  return fresh.length ? fresh : all;
}
// After a trainer: three small rewards (balls, potions, a candy, money). After a rival, villain or boss: three big
// ones (held items, TMs, Rare Candies, charms that last the whole run).
function frCards(run, big) {
  const f = run.floor, down = run.party.some((m) => m.hp <= 0 && !m.egg), hurt = frAlive(run).some((m) => m.hp < 1);
  const pool = big ? [
    ['held', 4], ['tm', frTmFor(run) ? 3 : 0], ['candy3', 3], ['maxrev', down ? 3 : 1], ['charm', Object.keys(FR_CHARMS).some((k) => !run.charms.includes(k)) ? 2 : 0], ['money', 1],
  ] : [
    ['balls', 4], ['potions', hurt ? 4 : 2], ['revive', down ? 4 : 1], ['candy', 2], ['money', 2],
  ];
  const out = [], used = new Set();
  while (out.length < 3 && pool.some((x) => x[1] > 0 && !used.has(x[0]))) {
    const k = frWeighted(pool.filter((x) => x[1] > 0 && !used.has(x[0])));
    used.add(k);
    if (k === 'held') out.push({ k, i: frRand(frHeldPool(run)) });
    else if (k === 'tm') out.push({ k, mv: frTmFor(run).mv });
    else if (k === 'charm') out.push({ k, c: frRand(Object.keys(FR_CHARMS).filter((x) => !run.charms.includes(x))) });
    else if (k === 'balls') out.push({ k, it: f >= 4 ? 'ultra' : f >= 2 ? 'great' : 'ball', n: f >= 4 ? 2 : 3 });
    else if (k === 'potions') out.push({ k, it: f >= 5 ? 'hyper' : f >= 2 ? 'super' : 'potion', n: 2 });
    else if (k === 'money') out.push({ k, n: (big ? 1000 : 400) + (big ? 300 : 150) * f });
    else out.push({ k });
  }
  return out;
}

/* ---------------- the battle ---------------- */
// a Pokémon as the engine wants it
function frSetMsg(run, x, hp) {
  const R = frRegion(run.r), gen = R.gen, m = MON.get(x.pid), nat = (INF.natures[x.nat] || INF.natures[8])[0];
  const iv = Array.isArray(x.iv) ? x.iv : Array(6).fill(x.iv == null ? 15 : x.iv);
  const ev = x.u ? Math.min(252, x.lv * 2) : 0; // your Pokémon have trained a little on the way
  const o = { species: SP[m.sid].name, form: m.pid > 10000 ? m.label : '', level: x.lv, moves: (x.m || frMovesAt(R, x.pid, x.lv)).map((id) => (MOVE.get(id) || {}).name).filter(Boolean), ability: gen >= 3 && x.ab ? (ABIL.get(x.ab) || {}).name || '' : '', item: x.i ? INF.items[x.i] || ITEM_EN(x.i) : '', nature: x.nat != null ? nat : 'Hardy', ivs: Object.fromEntries(BSTAT.map((k, i) => [k, iv[i]])), evs: six(ev), pid: x.pid };
  if (hp != null && hp < 1) o.hp = hp;
  return o;
}
function frMsg(st) {
  const run = frRun(), foe = run && frFoeNow(run);
  if (!foe) return null;
  const R = frRegion(run.r), kind = frKindNow(run);
  const p1 = frAlive(run).map((m) => frSetMsg(run, m, m.hp));
  const p2 = foe.team.map((x) => (x.raw && st.foeB ? { ...bossSet([x.pid, x.lv, ...x.raw.slice(2)], st.foeB, st.foeD), pid: x.pid } : frSetMsg(run, x)));
  const name = kind === 'wild' ? t('frWildName') : st.foeB ? foeName(st.foeB) : foe.cls || 'Trainer';
  return { format: battleFormat(R.g), ai: frSmart(run, kind) ? 'smart' : '', p1: { name: BATTLE_ME, team: p1 }, p2: { name, team: p2 } };
}
// A finished battle, once: HP back into the party, then experience, money and what comes next, or the end of the run.
function frRecord(st) {
  if (st.replay || st.frDone === st.id || !['win', 'loss', 'tie'].includes(st.over)) return;
  st.frDone = st.id;
  const run = frRun();
  if (!run || run.phase !== 'battle') return;
  const foe = frFoeNow(run), kind = frKindNow(run), win = st.over === 'win', end = st.end || [];
  const fought = frAlive(run);
  fought.forEach((m, i) => { m.hp = typeof end[i] === 'number' ? end[i] : win ? m.hp : 0; m.f++; });
  for (const [who, k] of Object.entries(st.ko || {})) { const pid = bPid(st, 'p1', who), m = fought.find((x) => x.pid === pid); if (m) m.ko += k; run.st.ko += k; }
  run.st.turns += st.turn || 0;
  const R = frRegion(run.r), b = foe.b ? frBoss(R, foe.b) : null;
  if (!win) {
    run.phase = 'over';
    run.end = { b: foe.b || '', cls: foe.cls || '', wild: kind === 'wild' ? foe.team[0].pid : 0, floor: run.floor, best: frMetaEnd(run, false) };
    frSave(run);
    return;
  }
  run.st.w++;
  if (run.charms.includes('bell')) frAlive(run).forEach((m) => { m.hp = Math.min(1, m.hp + 0.1); });
  run.queue = run.queue || [];
  run.learned = [];
  const lv = frGrant(run, foe.team, kind !== 'wild');
  const top = Math.max(...foe.team.map((x) => x.lv));
  const money = kind === 'wild' ? 0 : Math.round(top * (kind === 'boss' ? 100 : kind === 'elite' ? 80 : 40) * (run.charms.includes('coin') ? 2 : 1));
  run.money += money;
  // eggs hatch after three battles
  for (const m of run.party) if (m.egg && --m.egg <= 0) frHatch(run, m);
  run.after = { kind, lv, money, learned: run.learned, badge: kind === 'boss' && !frFloor(run).league ? { b: foe.b, t: b && b.t } : null, hatched: run.hatched || [] };
  run.hatched = [];
  if (run.after.badge) run.badges.push(run.after.badge);
  if (kind === 'wild') run.catch = { pid: foe.team[0].pid, lv: foe.team[0].lv, shiny: !!foe.team[0].shiny, tries: 0 };
  else run.cards = frCards(run, kind !== 'trainer');
  run.phase = 'after';
  frSave(run);
}
// what follows the battle's results: catching, a reward, the next room, the next floor, or the Hall of Fame
function frAfterNext(run) {
  const kind = run.after ? run.after.kind : '';
  if (kind === 'boss') {
    if (run.map.bi < run.map.boss.length - 1) { run.map.bi++; run.phase = 'between'; return; }
    if (run.floor >= FR_FLOORS - 1) { run.phase = 'won'; run.end = { floor: run.floor, best: frMetaEnd(run, true) }; return; }
    run.floor++;
    frMakeMap(run);
    run.phase = 'floor';
    return;
  }
  run.phase = 'map';
}
function frHatch(run, m) {
  const R = frRegion(run.r), pool = [];
  for (let sid = 1; sid <= R.max; sid++) { const p = SP[sid] && SP[sid].forms[0]; if (p && MON.has(p) && !EVO_TO.has(p) && !(SP[sid].flags & 3) && frLearn(R, p).length) pool.push(p); }
  const pid = frRand(pool.length ? pool : [1]), baby = frMon(run, pid, FR_START_LV, 'egg');
  baby.shiny = baby.shiny || Math.random() < 1 / 16;
  Object.assign(m, baby, { u: m.u, egg: 0 });
  (run.hatched = run.hatched || []).push(m.u);
}
function frStart(rk, rank, starter) {
  const R = frRegion(rk), pid = (STARTERS[R.g] || STARTERS.frlg)[starter];
  const run = { v: 2, r: rk, rank, floor: 0, phase: 'floor', party: [], money: 3000, bag: { ball: 5, potion: 2 }, charms: [], badges: [], queue: [], starter, n: 0, st: { w: 0, ko: 0, turns: 0, caught: 0 }, t0: Date.now() };
  run.party.push(frMon(run, pid, FR_START_LV, 'starter'));
  frMakeMap(run);
  frSave(run);
  const meta = frMeta();
  meta.runs++;
  store.set('fr.meta', meta);
  return run;
}
// records, ranks and the Hall of Fame; true when the run went further than any before in this region
function frMetaEnd(run, won) {
  const meta = frMeta(), reach = won ? FR_FLOORS + 1 : run.floor + 1, prev = meta.best[run.r] || 0, best = reach > prev;
  if (best) meta.best[run.r] = reach;
  if (won) {
    meta.wins++;
    const c = meta.clear[run.r] || [];
    if (!c.includes(run.rank)) c.push(run.rank);
    meta.clear[run.r] = c;
    meta.rank = Math.max(meta.rank, Math.min(FR_RANK_LV.length - 1, run.rank + 1));
    meta.hof.unshift({ r: run.r, rank: run.rank, d: Date.now(), team: run.party.filter((m) => !m.egg).map((m) => [m.pid, m.lv, m.shiny ? 1 : 0]) });
    meta.hof = meta.hof.slice(0, 30);
  }
  store.set('fr.meta', meta);
  return best;
}
const frFloorName = (run, f = run.floor) => (f >= FR_FLOORS - 1 ? t('frLeague') : t('frFloorN', f + 1));
const frBestName = (reach) => (reach > FR_FLOORS ? t('frChampion') : reach >= FR_FLOORS ? t('frLeague') : t('frFloorN', reach));
// the chance that a ball catches a Pokémon: weakened after a battle, at full HP when thrown right away
function frCatchP(run, c, ball, full) {
  const rate = SP[MON.get(c.pid).sid].capture || 45, hpMax = 100, hp = full ? 100 : 15;
  return Math.min(1, catchP(rate, hpMax, hp, FR_BALL[ball], 1) * (run.charms.includes('honey') ? 1.25 : 1));
}
