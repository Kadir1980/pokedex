/* ---------------- Battle Frontier: a roguelike run through a region ----------------
   Start with one of the region's starters at level 5 and climb nine floors. Each floor is a stretch of the real game
   (Route 1, Viridian Forest...) with a small map of rooms to choose from: wild Pokémon of those places at their
   levels, trainers, the rival and villain battles of that stretch, mystery events, Poké Marts and Pokémon Centers.
   The floor ends with its Gym Leader and their real team; the last floor is the Elite Four and the Champion.
   Evolutions and new moves work like in the games, damage stays from one battle to the next, whoever faints is gone for
   good, and one lost battle ends the run. The team is never larger than the one waiting at the end of the floor; everyone
   else is in the box.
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
const FR_RANK_LV = [0, 1, 2, 4], FR_HEAL = [1, 1, 0.5, 0.25];
const frSmart = (run, kind) => (kind === 'boss' ? run.rank > 0 || run.floor >= 4 : kind === 'elite' ? run.rank > 0 : kind === 'trainer' && run.rank > 1);
const FR_FLOORS = 9, FR_START_LV = 5, FR_FLEE = 0.35, FR_WEAK = 35, FR_SHINY = 1 / 64;
// the ways of meeting wild Pokémon that are open from the start (no Surf, no Good Rod, no gifts or legends)
const FR_WILD = new Set([1, 2, 8, 9, 10, 14, 15, 16, 17, 38, 44, 56, 57, 63, 64, 65, 66, 900]);
// items: ids in the items list
const FR_IT = { ball: 4, great: 3, ultra: 2, master: 1, potion: 17, super: 26, hyper: 25, max: 24, candy: 50 };
const FR_HEALS = { potion: 20, super: 50, hyper: 200, max: 9999 }; // HP a potion gives back
const FR_BALL = { ball: 1, great: 1.5, ultra: 2, master: 255 };
const FR_PRICE = { ball: 200, great: 600, ultra: 1000, potion: 300, super: 700, hyper: 1200, max: 2500 };
// how many of each a Poké Mart has, floor by floor: few at the start, full shelves before the League
const FR_STOCK = {
  potion: [3, 2, 0, 0, 0, 0, 0, 0, 0], super: [0, 3, 4, 4, 3, 2, 2, 0, 0], hyper: [0, 0, 0, 1, 2, 3, 3, 4, 5], max: [0, 0, 0, 0, 0, 0, 0, 1, 2],
  tm: [1, 1, 1, 1, 1, 1, 2, 2, 2], held: [0, 0, 1, 1, 1, 1, 1, 2, 2],
};
// run-long charms: the relics of this roguelike, each at most once
// (the picture is an item, or painted by pics.js: 0). What the last four do: map.js, page.js (Center) and frShop.
const FR_CHARMS = { egg: 208, coin: 200, bell: 195, honey: 94, atlas: 0, card: 0, ticket: 0, flute: 0 };
// held items a reward can bring: [item id, first generation]
const FR_HELD = [[211, 2], [197, 3], [274, 4], [264, 4], [247, 4], [252, 4], [135, 3], [134, 3], [245, 4], [683, 6], [583, 5], [230, 3], [209, 2], [194, 2], [244, 4], [243, 4], [682, 6], [1178, 8], [584, 5], [180, 3], [178, 3], [181, 3], [191, 3], [1698, 9], [1701, 9], [1702, 9], [1176, 8], [190, 2]];

// items that strengthen the moves of one type: the small brother of the held items above
const FR_TYPE_IT = { 1: 228, 2: 218, 3: 221, 4: 222, 5: 214, 6: 215, 7: 199, 8: 224, 9: 210, 10: 226, 11: 220, 12: 216, 13: 219, 14: 225, 15: 223, 16: 227, 17: 217 };

const frRun = () => { const r = store.get('fr.run', null); return r && r.v === 2 ? r : null; };
// every step of a run is saved, and with it whatever it has opened
const frSave = (run) => { const neu = frDeeds(run); if (neu.length) { run.opened = [...(run.opened || []), ...neu]; run.tell = [...(run.tell || []), ...neu]; } store.set('fr.run', run); };
const frMeta = () => Object.assign({ rank: 0, best: {}, clear: {}, hof: [], runs: 0, wins: 0 }, store.get('fr.meta', {}));
const frMem = (run, u) => run.party.find((m) => m.u === u) || frBoxed(run).find((m) => m.u === u);
const frAlive = (run) => run.party.filter((m) => m.hp > 0 && !m.egg);
// The team is as large as the one that waits at the end of the floor. Everybody else is in the box.
const frCap = (run) => Math.max(1, Math.min(6, bossTeam(frBoss(frRegion(run.r), frFloor(run).boss), frStarterKey(run)).length));
const frRoomFor = (run) => run.party.length < frCap(run);
// somebody new: straight into the team while there is room, else you are asked who goes into the box
const frJoin = (run, m) => { if (frRoomFor(run)) run.party.push(m); else run.queue.push({ k: 'full', mon: m }); };
const frBoxed = (run) => run.box || (run.box = []);
// off onto the floor; whoever is one too many has to stay in the box first
const frSetOff = (run) => { run.phase = run.party.length > frCap(run) ? 'box' : 'map'; };
function frFromBox(run, u) {
  const i = frBoxed(run).findIndex((m) => m.u === u);
  if (i < 0 || !frRoomFor(run)) return false;
  run.party.push(...run.box.splice(i, 1));
  return true;
}
function frToBox(run, u) {
  const i = run.party.findIndex((m) => m.u === u), m = run.party[i];
  if (!m || (!m.egg && frAlive(run).length < 2 && m.hp > 0)) return false; // somebody has to walk
  run.box.push(...run.party.splice(i, 1));
  return true;
}
const frRand = (a) => a[Math.floor(Math.random() * a.length)];
const frInt = (a, z) => a + Math.floor(Math.random() * (z - a + 1));
const frShuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const frWeighted = (list) => { const sum = list.reduce((a, x) => a + x[1], 0); let r = Math.random() * sum; for (const x of list) { r -= x[1]; if (r <= 0) return x[0]; } return list[list.length - 1][0]; };

// the game of a region, kept once loaded so results can be worked out at once
const FR_GD = {};
async function frLoad(R) {
  const d = await gameData(R.g);
  d.boss.forEach((b) => { b.g = R.g; }); // names and pictures of this region even while another game is picked
  if (LANG === 'de') {
    await ensureDE();
    if (!DEG[R.g]) DEG[R.g] = await getJSON(vq(`data/de-game-${R.g}.json`));
  }
  await ensureItems();
  if (!IG[R.g]) { const x = await getJSON(vq(`data/items-${R.g}.json`)); x.set = new Set(x.a); IG[R.g] = x; } // the game's own item texts
  FR_GD[R.g] = d;
}
const frReady = (R) => !!(FR_GD[R.g] && ITEMS && (LANG !== 'de' || (DE && DEG[R.g])));
// the name of a place in the region's game
const frArea = (R, i) => (isDE() && DEG[R.g] && DEG[R.g].areas[i]) || FR_GD[R.g].areas[i] || '';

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
// a move as it is in the region's game: type, power and accuracy of that time, and before Generation 4 the type decides
// whether it is physical or special
const FR_MV = new Map();
function frMove(R, id) {
  const key = `${R.g}.${id}`;
  if (FR_MV.has(key)) return FR_MV.get(key);
  const o = { ...(MOVE.get(id) || {}) }, vgo = gameById(R.g).vgo;
  ['type', 'power', 'pp', 'acc', 'prio'].forEach((f, i) => {
    let best = null;
    for (const r of CHG.get(id) || []) if (r[0] > vgo && r[i + 1] != null && (!best || r[0] < best[0])) best = r;
    if (best) o[f] = best[i + 1];
  });
  if (R.gen <= 3 && o.cat !== 1) o.cat = PHYS.has(o.type) ? 2 : 3;
  FR_MV.set(key, o);
  return o;
}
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
// the usual (not hidden) abilities of a Pokémon in the region's generation
function frAbils(R, pid) {
  if (R.gen < 3) return [];
  const slots = {};
  let i = 1;
  for (const [a, h] of MON.get(pid).abil || []) if (!h) slots[i++] = a;
  const best = {};
  for (const [g, slot, a] of PA.get(pid) || []) if (slot < 3 && g >= R.gen && (!best[slot] || g < best[slot][0])) best[slot] = [g, a];
  for (const k in best) { if (best[k][1] == null) delete slots[k]; else slots[k] = best[k][1]; }
  return Object.keys(slots).sort().map((k) => slots[k]).filter((a) => ABIL.has(a) && ABIL.get(a).gen <= R.gen);
}
// a new Pokémon: random IVs and nature, one of its usual abilities
function frMon(run, pid, lv, from, extra) {
  const R = frRegion(run.r), abs = frAbils(R, pid);
  const shiny = Math.random() < FR_SHINY * (run.charms && run.charms.includes('honey') ? 4 : 1) * (run.sign === 'stars' ? 10 : 1);
  return Object.assign({ u: ++run.n, pid, lv, exp: frExpAt(frGrowth(pid), lv), hp: 1, iv: Array.from({ length: 6 }, () => frInt(shiny ? 10 : 0, 31)), nat: frInt(0, 24), ab: abs.length ? frRand(abs) : 0, m: frMovesAt(R, pid, lv), i: 0, ko: 0, f: 0, from, shiny }, extra || {});
}
const FR_EV = 128; // your Pokémon train on the way: a little effort in every stat
// max HP, for potions that heal a fixed amount
function frMaxHp(run, m) {
  const gen = frRegion(run.r).gen, b = MON.get(m.pid).stats[0];
  if (m.pid === 292) return 1;
  return Math.max(1, Math.floor((frMul(m).hp || 1) * (Math.floor(((2 * b + (m.iv ? m.iv[0] : 15) + (gen >= 3 ? FR_EV / 4 : 0)) * m.lv) / 100) + m.lv + 10)));
}
// evolutions a Pokémon can make at its level: level ones at their level, everything else (stones, trade, friendship) at 32
function frEvos(R, pid, lv) {
  return (EVO_FROM.get(pid) || []).filter(([to]) => MON.has(to) && MON.get(to).sid <= R.max && (to < 10000 || pid > 10000)).map(([to, ms]) => {
    const lvs = ms.map((x) => x[5]).filter((x) => x > 0);
    return [to, lvs.length ? Math.min(...lvs) : 32];
  }).filter(([to, l]) => l <= lv && frLearn(R, to).length);
}
// the form a trainer's Pokémon has at its level
function frGrown(R, pid, lv) {
  for (let k = 0; k < 2; k++) { const e = frEvos(R, pid, lv); if (!e.length) break; pid = frRand(e)[0]; }
  return pid;
}
// Experience. The level of whoever waits at the end of the floor is a soft wall: a battle closes a part of the way there, so
// the nearer you are, the less you learn from it. Somebody who fought every battle of the floor ends up just below it.
// Whoever only watched gets FR_WATCH of that. FR_LEFT: the part of the way that is left then.
const FR_LEFT = 0.03, FR_WATCH = 0.5, FR_WORTH = { wild: 1, meet: 1, alpha: 2, trainer: 1.6, elite: 2.2, boss: 1.5 };
const frTopLv = (run) => Math.min(100, frFloor(run).top + frLvAdd(run));
// a level with its fraction, and the experience that belongs to it
const frFine = (m) => { const g = frGrowth(m.pid), a = frExpAt(g, m.lv), z = frExpAt(g, m.lv + 1); return m.lv + Math.max(0, Math.min(0.999, (m.exp - a) / Math.max(1, z - a))); };
const frFineExp = (pid, x) => { const g = frGrowth(pid), n = Math.floor(x), a = frExpAt(g, n); return Math.ceil(a + (frExpAt(g, n + 1) - a) * (x - n)); };
// used: who was on the field. Level-ups queue their new moves and evolutions. Returns [[u, from, to]] for the levels gained.
function frGrant(run, kind, used) {
  const all = run.map.nodes.reduce((a, n) => a + (n.k === 'boss' ? 0 : FR_WORTH[n.k] || 0), 0), step = (Math.log(1 / FR_LEFT) / Math.max(6, all)) * (FR_WORTH[kind] || 1);
  const top = frTopLv(run), boost = run.charms.includes('egg') ? 1.25 : 1, lv = [];
  for (const m of frAlive(run)) {
    const from = m.lv, x = frFine(m), rate = boost * frLearnRate(run, m) * (used.has(m.u) ? 1 : FR_WATCH), gap = Math.max(frB(m, 'limitless') ? 1.2 : 0, top + 1 - x);
    const y = Math.min(100, x + gap * (1 - Math.exp(-step * rate)) + 0.04 * rate);
    m.exp = Math.max(m.exp, frFineExp(m.pid, y));
    m.lv = Math.max(from, frLevelOf(m.pid, m.exp));
    if (m.lv > from) { lv.push([m.u, from, m.lv]); m.no = []; frLevelUp(run, m, from); }
  }
  return lv;
}
// who was on the field in this battle, as [Pokémon, level] of the log
function frSaw(st, items) { for (const x of items) if (['switch', 'drag', 'replace'].includes(x.k) && String(x.a[0]).startsWith('p1')) (st.saw = st.saw || {})[`${bid(String(x.a[1]).split(',')[0])}.${(String(x.a[1]).match(/, L(\d+)/) || [])[1] || 100}`] = 1; }
function frFought(st, fought) {
  const ids = (st.names && st.names.p1) || [], saw = Object.keys(st.saw || {}), used = new Set();
  fought.forEach((m, i) => { if (saw.some((k) => { const [id, lv] = k.split('.'); return +lv === m.lv && (id === ids[i] || (ids[i] || '').startsWith(id) || id.startsWith(ids[i] || '-')); })) used.add(m.u); });
  return used;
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
  frCount('evo');
  const R = frRegion(run.r), had = frAbils(R, m.pid).indexOf(m.ab), abs = frAbils(R, to);
  m.pid = to;
  m.ab = abs[had] || abs[0] || 0;
  if (m.lv > 1) m.exp = Math.max(m.exp, frExpAt(frGrowth(to), m.lv));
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
    let pool = (d.enc || []).filter((r) => areas.has(r[2]) && FR_WILD.has(r[3]) && r[4] != null && r[5] != null && r[5] <= top && MON.has(r[0]) && MON.get(r[0]).sid <= R.max);
    if (!pool.length) pool = lastPool;
    lastPool = pool;
    // the rival and villain battles of the stretch; of a long list only the later, stronger ones
    const lvOf = (id) => Math.max(...bossTeam(byId.get(id)).map((p) => p[1]));
    let elites = s.slice(prev + 1, sg.to).filter((id) => ['rival', 'evil'].includes(kind(id)) && lvOf(id) <= top + 4);
    const hi = Math.max(0, ...elites.map(lvOf));
    elites = elites.filter((id) => lvOf(id) >= hi * 0.8);
    pool.sort((a, z) => a[4] + a[5] - z[4] - z[5]);
    // places in the order you meet them in the story
    const places = [...new Set(pool.map((r) => r[2]))].sort((a, z) => step(a) - step(z));
    out.push({ boss: sg.boss, league: !!sg.league, e4: sg.league ? e4 : [], pool, elites, places, top });
    prev = sg.to;
  }
  return (FR_FLOOR_CACHE[R.k] = out.slice(0, FR_FLOORS));
}
const frFloor = (run) => frFloors(frRegion(run.r))[run.floor];
const frBoss = (R, id) => FR_GD[R.g].boss.find((b) => b.id === id);

/* ---------------- who you meet ---------------- */
// a rank's extra levels, fewer on the first floors where every level counts for more
const frLvAdd = (run) => Math.round(FR_RANK_LV[run.rank] * Math.min(1, (run.floor + 3) / 7)) + (run.sign === 'blood' ? 2 : run.sign === 'calm' ? -2 : 0);
// the wild Pokémon of a room: those of the floor's places that live there at about the room's level
function frRowPool(run, i) {
  const F = frFloor(run), cap = Math.max(frRoomLv(run, i), F.pool[0][4]), near = (k) => F.pool.filter((r) => r[4] <= cap && r[5] >= cap * k);
  const low = [0.8, 0.65, 0.5].map(near).find((l) => new Set(l.map((r) => r[0])).size > 3) || [];
  return low.length ? low : F.pool.slice(0, Math.max(6, Math.ceil(F.pool.length / 5)));
}
function frWildMon(run, pool, cap = 100) {
  const r = frWeighted((pool || frFloor(run).pool).map((x) => [x, x[6] || 10]));
  return { pid: r[0], lv: Math.min(100, frInt(r[4], Math.max(r[4], Math.min(r[5], Math.ceil(cap)))) + frLvAdd(run)), at: r[2] };
}
// trainer classes: [types they like (none: anything), first floor, last floor]; the names are in the strings
const FR_CLASSES = [
  [[], 0, 4], [[], 0, 4], [[7], 0, 5], [[5, 6, 2], 1, 8], [[3], 0, 8], [[11], 1, 8], [[14], 2, 8], [[12, 5], 0, 5],
  [[], 4, 8], [[2], 1, 8], [[13, 9], 2, 8], [[11], 0, 6], [[8, 17], 2, 8], [[4, 17], 2, 8], [[], 2, 8], [[10], 1, 8], [[16], 5, 8],
];
// a trainer: one to three Pokémon of these places, a little stronger than the wild ones and grown for their level
function frTrainer(run, i) {
  const R = frRegion(run.r), F = frFloor(run), pool = frRowPool(run, i), n = Math.min(frCap(run), run.floor < 1 ? 1 : run.floor < 5 ? 2 : frInt(2, 3));
  const lv = Math.min(F.top - 1, Math.max(Math.round(frRoomLv(run, i)) + frInt(0, 1), pool[0][4] + 1)) + frLvAdd(run);
  const likes = (c) => (c[0].length ? pool.filter((r) => rcTypes(r[0], R.gen).some((x) => c[0].includes(x))) : pool);
  const fits = FR_CLASSES.map((c, k) => [k, c]).filter(([, c]) => run.floor >= c[1] && run.floor <= c[2] && new Set(likes(c).map((r) => r[0])).size >= (c[0].length ? 2 : 1));
  const [cls, c] = frRand(fits), own = likes(c), team = [], sids = new Set();
  for (let k = 0; k < 40 && team.length < n; k++) {
    const x = frWildMon(run, k < 25 ? own : pool), l = Math.max(2, lv - frInt(0, 2)), pid = Math.random() < 0.75 ? frGrown(R, x.pid, l) : x.pid;
    if (sids.has(MON.get(pid).sid)) continue;
    sids.add(MON.get(pid).sid);
    team.push({ pid, lv: l, m: frMovesAt(R, pid, l), iv: 10 + 2 * run.floor, ab: frAbils(R, pid)[0] || 0 });
  }
  return { cls, team };
}
// the rival knows which starter you took, like in the games
const frStarterKey = (run) => ['grass', 'fire', 'water'][run.starter] || 'grass';
// a boss's real team at its real levels (plus the rank), with the moves the game gives it
// Rivals and villains have been out there as long as you: whoever meets them late finds them stronger, up to just below
// the Gym Leader. Weaker than in their story they never are, except on the first floor: there you may be new to this.
function frLift(run, team, b) {
  if (b.c === 'gym' || b.c === 'e4' || b.c === 'champ') return 0;
  const best = frAlive(run).map((m) => m.lv).sort((a, z) => z - a).slice(0, 3), mine = best.length ? best.reduce((a, x) => a + x, 0) / best.length : 0, top = Math.max(...team.map((p) => p[1]));
  return Math.max(run.floor ? 0 : -5, Math.min(Math.round(mine) - (run.floor ? 0 : 1), frFloor(run).top - 1) - top); // the first one goes easy on you
}
function frBossTeam(run, b) {
  // a rival or villain sends out no more than you may have at your side
  const all = bossTeam(b, frStarterKey(run)), most = ['gym', 'e4', 'champ'].includes(b.c) ? 6 : frCap(run), cut = all.map((p) => p[1]).sort((x, y) => y - x)[most - 1] || 0;
  let left = most;
  const story = all.length > most ? all.filter((p) => p[1] >= cut && left-- > 0) : all, up = frLift(run, story, b), team = story.map((p) => ({ pid: p[0], lv: Math.max(2, Math.min(100, p[1] + up + frLvAdd(run))), raw: p }));
  for (const [i, id] of frAura(run, b, team)) if (team[i]) (team[i].b = team[i].b || []).push(id);
  return team;
}
// Yours are not the only ones with boons: from the fourth floor on the strongest Pokémon of the big trainers carry some
// too, more of them further up. They are set once per floor, so you can see them coming.
function frAura(run, b, team) {
  const A = run.aura || (run.aura = {}), key = `${run.floor}.${b.id}`;
  if (A[key]) return A[key];
  const f = run.floor, big = b.c === 'champ' ? 1 : b.c === 'e4' ? 0.5 : b.c === 'gym' ? (f < 3 ? 0 : f < 6 ? 0.5 : 1) : f < 5 ? 0 : 0.5, n = Math.floor(big + [0.5, 1, 1.5, 2][run.rank] * (f > 0 && big ? 1 : 0));
  const pool = [...Object.keys(FR_POWERS).filter((k) => FR_POWERS[k].mul && FR_POWERS[k].t === 1), 'whole', 'berserk', ...(f > 5 ? ['whole', 'turtle'] : [])];
  const order = team.map((x, i) => i).sort((x, y) => team[y].lv - team[x].lv || y - x), out = [];
  for (let k = 0; k < n; k++) out.push([order[k % order.length], frRand(pool.filter((id) => !out.some((o) => o[1] === id)))]);
  return (A[key] = out);
}
// how well the foes are trained: a little at first, as well as yours near the top
const frFoeEv = (run, kind) => Math.round(Math.min(1, run.floor / (run.rank ? 5 : 8)) * FR_EV * (kind === 'boss' ? 1 : kind === 'elite' ? 0.8 : 0.6));
// how hard they hit: a little less on Normal, so that one bad turn does not cost you somebody
const FR_HIT_K = [0.85, 0.95, 1, 1.05];
const frFoeIv = (run) => Math.min(31, [4, 10, 16, 20][run.rank] + 2 * run.floor);
// a wild Pokémon, with everything that stays its own when you catch it
function frWildFoe(run, x, extra) {
  const m = frMon(run, x.pid, x.lv, 'wild');
  return Object.assign({ wild: 1, at: x.at, team: [{ pid: m.pid, lv: Math.max(2, m.lv), m: m.m, iv: m.iv, nat: m.nat, ab: m.ab, shiny: m.shiny }] }, extra);
}
// what a room holds, made the first time you step in so it stays the same after a reload
function frEnter(run, i) {
  const n = run.map.nodes[i];
  if (n.k === 'alpha' || (n.k === 'wild' && run.sign === 'titans')) n.foe = n.foe || frAlphaFoe(run, frWildMon(run, frRowPool(run, i), frRoomLv(run, i)));
  else if (n.k === 'wild') n.foe = n.foe || frWildFoe(run, frWildMon(run, frRowPool(run, i), frRoomLv(run, i)));
  else if (FR_SPECIAL.includes(n.k)) n.sp = n.sp || frSpecial(run, n.k, i);
  else if (n.k === 'trainer') n.foe = n.foe || frTrainer(run, i);
  else if (n.k === 'elite') n.foe = n.done ? n.foe : { b: n.b, team: frBossTeam(run, frBoss(frRegion(run.r), n.b)) };
  else if (n.k === 'event') n.ev = n.ev || frEvent(run);
  else if (n.k === 'meet') frMeetSet(run, n, i);
  else if (n.k === 'mart') n.shop = n.shop || frShop(run);
  if (i !== run.map.at) run.map.prev = run.map.at;
  run.map.at = i;
  run.node = i;
  // a room where nothing is left to do
  if ((n.done && !(n.k === 'center' && frBoxed(run).length)) || n.k === 'start') { n.v = 1; run.phase = 'map'; return; }
  n.v = 1;
  if (n.k === 'secret') { frCount('cave'); n.done = 1; run.big = 2; run.cards = frSecretCards(run); run.after = null; run.phase = 'reward'; return; }
  run.phase = n.k === 'center' ? 'center' : n.k === 'mart' ? 'mart' : n.k === 'event' ? 'event' : n.k === 'meet' ? 'meet' : n.sp ? 'special' : 'foe';
}
function frEnterBoss(run) {
  const R = frRegion(run.r), id = run.map.boss[run.map.bi], b = frBoss(R, id);
  const at = frBossNode(run);
  if (at !== run.map.at) run.map.prev = run.map.at;
  run.map.at = at;
  run.node = -2;
  run.bossFoe = { b: id, team: frBossTeam(run, b) };
  run.phase = 'foe';
}
// the foe of the room you are in
const frFoeNow = (run) => (run.node === -2 ? run.bossFoe : run.map.nodes[run.node] && run.map.nodes[run.node].foe);
function frKindNow(run) {
  if (run.node === -2) return 'boss';
  const n = run.map.nodes[run.node];
  return !n ? '' : n.foe && n.foe.wild ? 'wild' : n.k;
}
const frFled = (run) => { run.catch = null; run.after = null; frToMap(run); };
// You can turn round at the Gym Leader's door and in front of any trainer: they wait, and you have not been past them.
function frTurnBack(run) {
  const n = run.map.nodes[run.map.at];
  if (n && n.foe && !n.done) n.v = 0;
  run.map.at = run.map.prev; run.node = run.map.prev;
  run.phase = 'map';
}

/* ---------------- events ---------------- */
// mystery rooms: a find, a risk or a deal. Which one it is stays hidden until you step in.
function frEvent(run) {
  const f = run.floor, R = frRegion(run.r), d = FR_GD[R.g], seen = run.evs || (run.evs = []);
  // an event you had lately comes up less often
  const w = (k, x) => [k, x * (seen.slice(-3).includes(k) ? 0.2 : 1)];
  const k = frWeighted([w('item', 4), w('spring', 2), w('gamble', 2), w('tutor', 2), w('trade', 2), w('egg', frRoomFor(run) && f < 7 ? 1.5 : 0), w('shrine', 2), w('legend', f >= 2 ? 0.8 : 0)].filter((x) => x[1] > 0));
  const ev = { k };
  if (k === 'item') {
    ev.it = frWeighted([['ball', f < 4 ? 3 : 0], ['great', f >= 2 ? 3 : 0], ['ultra', f >= 4 ? 3 : 0], ['potion', f < 3 ? 3 : 0], ['super', f >= 2 ? 3 : 0], ['hyper', f >= 5 ? 2 : 0], ['candy', 0.25]].filter((x) => x[1] > 0));
    ev.n = { potion: 2 }[ev.it] || 1;
  }
  if (k === 'gamble') Object.assign(ev, { bet: 200 + 150 * f, n: 3 });
  if (k === 'tutor') { const tm = frTmFor(run); if (!tm) return frEvent(run); ev.mv = tm; }
  if (k === 'trade') {
    // something this stretch does not have: from further along the story, else grown up
    const next = frFloors(R)[Math.min(FR_FLOORS - 1, f + 1)].pool, here = new Set(frFloor(run).pool.map((r) => r[0])), fresh = next.filter((r) => !here.has(r[0]));
    ev.mon = { pid: frWildMon(run, fresh.length ? fresh : next).pid };
  }
  if (k === 'legend') {
    const F = frFloor(run), stat = (d.enc || []).filter((r) => r[3] === 20 && MON.has(r[0]) && SP[MON.get(r[0]).sid].flags & 1 && MON.get(r[0]).sid <= R.max && frLearn(R, r[0]).length);
    // a game without still legendaries in its places (Paldea) lends one from the National Pokédex
    const any = Array.from({ length: R.max }, (_, i) => i + 1).filter((sid) => SP[sid] && SP[sid].flags & 1 && SP[sid].capture > 2 && SP[sid].capture <= 45 && frLearn(R, SP[sid].forms[0]).length);
    if (!stat.length && !any.length) return frEvent(run);
    const pid = stat.length ? frRand(stat)[0] : SP[frRand(any)].forms[0];
    ev.foe = frWildFoe(run, { pid, lv: Math.min(100, F.top + frLvAdd(run)) }, { legend: 1 });
  }
  seen.push(k);
  return ev;
}
// what happens when you say yes; the result is written into the event so the page can tell it
function frEventGo(run, ev, arg) {
  if (ev.done) return;
  if (ev.k === 'item') { frGain(run, ev.it, ev.n); ev.done = 1; }
  if (ev.k === 'spring') { frAlive(run).forEach((m) => { m.hp = Math.min(1, m.hp + 0.5); }); ev.done = 1; }
  if (ev.k === 'gamble') {
    if (run.money < ev.bet || ev.n <= 0) return;
    ev.won = Math.random() < 0.5;
    ev.sum = (ev.sum || 0) + (ev.won ? ev.bet : -ev.bet);
    run.money += ev.won ? ev.bet : -ev.bet;
    ev.up = (ev.up || 0) + (ev.won ? 1 : 0);
    if (!--ev.n) { ev.done = 1; if (ev.up === 3) frCount('luck'); }
  }
  if (ev.k === 'egg') { run.party.push({ u: ++run.n, egg: 3, pid: 0, hp: 0, lv: 0, m: [], i: 0, ko: 0, f: 0 }); ev.done = 1; }
  if (ev.k === 'trade') {
    const at = run.party.findIndex((m) => m.u === arg), old = run.party[at];
    if (!old) return;
    if (old.i) run.held.push(old.i);
    const nw = frMon(run, ev.mon.pid, Math.min(100, old.lv + 1), 'trade');
    nw.iv = nw.iv.map((x) => Math.max(x, 15)); // someone raised it with care
    run.party[at] = nw;
    ev.gave = old.pid;
    ev.got = nw.u;
    ev.done = 1;
  }
  if (ev.k === 'shrine') {
    ev.good = Math.random() < 0.6;
    if (ev.good) { run.big = 1; run.cards = frCards(run, 1); run.after = null; }
    else frAlive(run).forEach((m) => { m.hp = Math.max(0.05, m.hp - 0.3); });
    ev.done = 1;
  }
}
const frCanTm = (run, m, id) => { const d = FR_GD[frRegion(run.r).g], row = d.learn[m.pid] || (m.pid && d.learn[SP[MON.get(m.pid).sid].forms[0]]); return !m.egg && !!(row && row[1] && row[1].includes(id)) && !m.m.includes(id); };
// Can this Pokémon learn a move at all in the region's game: by level, TM, egg or tutor, itself or as what it evolved from?
function frCanLearn(run, m, id) {
  if (m.egg || m.m.includes(id)) return false;
  const d = FR_GD[frRegion(run.r).g];
  for (let pid = m.pid, k = 0; pid && k < 4; k++) {
    const row = d.learn[pid] || d.learn[SP[MON.get(pid).sid].forms[0]];
    if (row && ((row[0] || []).some((x) => x[1] === id) || [1, 2, 3, 4].some((i) => (row[i] || []).includes(id)))) return true;
    const e = EVO_TO.get(pid);
    pid = e ? (Array.isArray(e) ? (Array.isArray(e[0]) ? e[0][0] : e[0]) : e) : 0;
    if (pid && !MON.has(pid)) break;
  }
  return false;
}
// a TM from the region's game that someone in the party can learn; stronger moves come on later floors
function frTmFor(run, not = []) {
  const f = run.floor, R = frRegion(run.r), tms = Object.keys(FR_GD[R.g].tm || {}).map(Number).filter((id) => MOVE.has(id) && !not.includes(id) && !run.tms.includes(id));
  const pow = (id) => (frMove(R, id).power || 0) * (frMove(R, id).hits || 1), inRange = (id) => pow(id) >= 50 + 4 * f && pow(id) <= 80 + 10 * f;
  const opts = tms.filter((id) => run.party.some((m) => frCanTm(run, m, id)));
  const fit = opts.filter(inRange), any = opts.filter((id) => pow(id) >= 40);
  // one that matches a type of who learns it is worth more
  const stab = (id) => run.party.some((m) => frCanTm(run, m, id) && typesHas(run, m, frMove(R, id).type));
  const list = fit.length ? fit : any;
  return list.length ? frWeighted(list.map((id) => [id, stab(id) ? 3 : 1])) : 0;
}
const typesHas = (run, m, ty) => rcTypes(m.pid, frRegion(run.r).gen).includes(ty);

/* ---------------- the bag, shops and rewards ---------------- */
const frGain = (run, k, n = 1) => { run.bag[k] = (run.bag[k] || 0) + n; };
const frHas = (run, k) => (run.bag[k] || 0) > 0;
function frSpend(run, k) { if (!frHas(run, k)) return false; if (!--run.bag[k]) delete run.bag[k]; return true; }
// can this item do something for this Pokémon?
const frUsable = (m, k) => !m.egg && (FR_HEALS[k] ? m.hp > 0 && m.hp < 1 : k === 'candy' ? m.lv < 100 : false);
function frUse(run, m, k) {
  if (!frUsable(m, k) || !frSpend(run, k)) return false;
  if (FR_HEALS[k]) m.hp = Math.min(1, m.hp + (FR_HEALS[k] / frMaxHp(run, m)) * (run.sign === 'drought' ? 0.5 : 1) * (frB(m, 'xstomach') ? 0.5 : 1));
  if (k === 'candy') { const from = m.lv; m.lv++; m.exp = Math.max(m.exp, frExpAt(frGrowth(m.pid), m.lv)); m.no = []; run.learned = []; frLevelUp(run, m, from); }
  return true;
}
// a held item changes hands; what it held before goes into the bag
function frHold(run, m, i) {
  const k = run.held.indexOf(i);
  if (k >= 0) run.held.splice(k, 1);
  if (m.i) run.held.push(m.i);
  m.i = i;
}
// the Center, and the night before a new floor: everyone gets HP back; higher ranks heal less
function frHeal(run, k = FR_HEAL[run.rank]) { run.party.forEach((m) => { if (!m.egg) m.hp = Math.min(1, m.hp + k * (run.sign === 'hush' ? 0.5 : 1) * (frB(m, 'xshun') ? 0.5 : 1)); }); }

// whoever fainted in a battle that is over leaves the team for good; only their item stays
function frBury(run) {
  const gone = run.party.filter((m) => !m.egg && m.hp <= 0);
  if (!gone.length) return gone;
  gone.forEach((m) => { if (m.i) run.held.push(m.i); });
  frCount('fell', gone.length);
  run.party = run.party.filter((m) => !gone.includes(m));
  run.queue = (run.queue || []).filter((q) => !gone.some((m) => m.u === q.u));
  run.lost = [...(run.lost || []), ...gone.map((m) => ({ pid: m.pid, lv: m.lv, shiny: m.shiny, ko: m.ko, i: m.i }))];
  return gone;
}

// what is on the shelves, once per Mart: nothing is filled up again
function frShop(run) {
  const f = run.floor, out = [], tms = [], held = [], S = (k) => FR_STOCK[k][f];
  for (const k of ['potion', 'super', 'hyper', 'max']) if (S(k)) out.push({ k, n: S(k) });
  for (let i = 0; i < S('tm'); i++) { const mv = frTmFor(run, tms); if (!mv) break; tms.push(mv); out.push({ k: 'tm', mv, n: 1, p: 1500 + 300 * f }); }
  for (let i = 0; i < S('held'); i++) { const l = frHeldPool(run).filter((x) => !held.includes(x)); if (!l.length) break; const id = frRand(l); held.push(id); out.push({ k: 'held', i: id, n: 1, p: 2500 + 300 * f }); }
  if (Math.random() < 0.08) out.push({ k: 'candy', n: 1, p: 2500 + 800 * f }); // hardly ever
  const k = (run.sign === 'greed' ? 2 : run.sign === 'sale' ? 0.5 : 1) * (frAny(run, 'merchant') ? 0.75 : 1);
  const l = out.map((x) => ({ ...x, p: Math.round(((x.p || FR_PRICE[x.k]) * k) / 10) * 10 }));
  if (run.charms.includes('ticket') && l.length) frRand(l).free = 1; // one of these is on the house
  return l;
}
const frCost = (x) => (x.free ? 0 : x.p);
function frBuy(run, x) {
  if (!x.n || run.money < frCost(x)) return false;
  run.money -= frCost(x);
  x.free = 0;
  x.n--;
  frCount('buy');
  if (x.k === 'tm') run.tms.push(x.mv); else if (x.k === 'held') run.held.push(x.i); else frGain(run, x.k);
  return true;
}
function frHeldPool(run) {
  const gen = frRegion(run.r).gen, have = new Set([...run.party.map((m) => m.i), ...run.held]);
  const all = FR_HELD.filter(([, g]) => g <= gen).map(([id]) => id), fresh = all.filter((id) => !have.has(id));
  return fresh.length ? fresh : all;
}
// an item for a type the party attacks with
function frTypeItem(run) {
  const have = new Set([...run.party.map((m) => m.i), ...run.held]), ty = new Set();
  frAlive(run).forEach((m) => m.m.forEach((id) => { const o = frMove(frRegion(run.r), id); if (o.power) ty.add(o.type); }));
  const l = [...ty].map((x) => FR_TYPE_IT[x]).filter((id) => id && !have.has(id));
  return l.length ? frRand(l) : 0;
}
// One of three: small things after a rival or villain (1), something that lasts after a Gym Leader (2). Trainers only pay.
function frCards(run, big) {
  const f = run.floor, hurt = frAlive(run).some((m) => m.hp < 0.7);
  const charms = Object.keys(FR_CHARMS).filter((k) => !run.charms.includes(k) && !frLocked('c', k)), ti = frTypeItem(run), tm = frTmFor(run);
  const pool = big > 1 ? [
    ['held', 3], ['tm', tm ? 3 : 0], ['charm', charms.length ? 1.5 : 0], ['boon', 2], ['money', 1.5], ['potions', 1.5], ['candy', 0.12], ['master', f >= 3 ? 0.2 : 0],
  ] : [
    ['type', ti ? 0.7 : 0], ['tm', tm ? 0.8 : 0], ['potions', hurt ? 5 : 3.5], ['balls', 1.5], ['money', 4], ['held', f > 1 ? 0.25 : 0], ['boon', 0.12], ['candy', 0.04],
  ];
  const out = [], used = new Set();
  const n = 3 + (frAny(run, 'lucky') ? 1 : 0) + (['plenty', 'blind', 'blood'].includes(run.sign) ? 1 : 0);
  while (out.length < n && pool.some((x) => x[1] > 0 && !used.has(x[0]))) {
    const k = frWeighted(pool.filter((x) => x[1] > 0 && !used.has(x[0])));
    used.add(k);
    if (k === 'held') out.push({ k, i: frRand(frHeldPool(run)) });
    else if (k === 'boon') out.push({ k, id: frRollBoon(run) });
    else if (k === 'type') out.push({ k: 'held', i: ti });
    else if (k === 'tm') out.push({ k, mv: tm });
    else if (k === 'charm') out.push({ k, c: frRand(charms) });
    else if (k === 'balls') out.push({ k: 'bag', it: f >= 4 ? 'ultra' : f >= 2 ? 'great' : 'ball', n: 1 });
    else if (k === 'potions') out.push({ k: 'bag', it: f >= 5 ? 'hyper' : f >= 1 ? 'super' : 'potion', n: big > 1 ? 2 : 1 });
    else if (k === 'money') out.push({ k, n: Math.round(((big > 1 ? 1200 : 500) + (big > 1 ? 300 : 150) * f) / 50) * 50 });
    else out.push({ k: 'bag', it: k, n: 1 });
  }
  return out;
}
// other rewards for money; each time costs more until the next pick
const frRerollCost = (run) => (200 + 150 * run.floor) * 2 ** (run.rerolls || 0);
function frReroll(run) {
  const c = frRerollCost(run);
  if (run.money < c || !run.cards) return false;
  run.money -= c;
  run.rerolls = (run.rerolls || 0) + 1;
  run.cards = frCards(run, run.big);
  return true;
}
function frTakeCard(run, c) {
  if (c.k === 'bag') frGain(run, c.it, c.n);
  if (c.k === 'money') run.money += c.n;
  if (c.k === 'charm') run.charms.push(c.c);
  if (c.k === 'held') run.held.push(c.i);
  if (c.k === 'tm') run.tms.push(c.mv);
  if (c.k === 'boon') run.orbs.push(c.id);
  run.cards = null;
  run.rerolls = 0;
}

/* ---------------- catching ---------------- */
// what a wild Pokémon or a trainer leaves behind, now and then
function frDrop(run) {
  if (Math.random() > 0.16) return null;
  const f = run.floor, k = frWeighted([['med', 5], ['money', 4], ['ball', 2], ['candy', 0.06]]);
  if (k === 'money') { const n = Math.round((150 + 120 * f) / 10) * 10; run.money += n; return { k: 'money', n }; }
  const it = k === 'med' ? (f >= 5 ? 'hyper' : f >= 1 ? 'super' : 'potion') : k === 'ball' ? (f >= 5 ? 'ultra' : f >= 2 ? 'great' : 'ball') : k;
  frGain(run, it, 1);
  return { k: 'bag', it, n: 1 };
}
// the chance of a ball: weakened after a battle, at full HP when thrown right away
function frCatchP(run, c, ball) {
  if (c.friend) return FR_FRIEND_P;
  const rate = SP[MON.get(c.pid).sid].capture || 45, max = 100;
  if (ball === 'master') return 1;
  return Math.min(1, catchP(rate, max, c.full ? max : FR_WEAK, FR_BALL[ball], 1, frRegion(run.r).gen) * (run.charms.includes('honey') ? 1.25 : 1) * (run.sign === 'stars' ? 1.3 : 1) * (frAny(run, 'magnet') ? 1.35 : 1) + (c.legend ? 0.1 : 0.25)); // a rare one is worth its ball
}
// one throw: how often the ball shakes, whether it holds, and whether a missed Pokémon runs (legendaries stay)
function frThrow(run, c, ball) {
  if (!c.friend && !frSpend(run, ball)) return null;
  c.tries = (c.tries || 0) + 1;
  const q = Math.pow(frCatchP(run, c, ball), 1 / 4);
  let shakes = 0;
  while (shakes < 4 && Math.random() < q) shakes++;
  const ok = shakes === 4, fled = !ok && !c.legend && !c.friend && Math.random() < FR_FLEE;
  if (ok) {
    run.st.caught++;
    if (c.friend) frCount('friend');
    const m = frMon(run, c.pid, c.lv, 'wild', { iv: c.iv, nat: c.nat, ab: c.ab, m: c.m.slice(), shiny: c.shiny, hp: c.hp || (c.full || c.friend ? 1 : 0.5) }), join = (x) => frJoin(run, x);
    if (c.b) m.b = c.b.slice();
    if (c.i) m.i = c.i;
    join(m);
    if (c.twin) join(frMon(run, c.twin.pid, c.twin.lv, 'wild', { iv: c.twin.iv, nat: c.twin.nat, ab: c.twin.ab, m: c.twin.m.slice(), shiny: c.twin.shiny }));
  }
  return { ok, shakes: Math.min(3, shakes), fled };
}
const frCatchable = (foe, full) => { const x = foe.team[0]; return { pid: x.pid, lv: x.lv, iv: x.iv, nat: x.nat, ab: x.ab, m: x.m, shiny: x.shiny, b: x.b, legend: foe.legend ? 1 : 0, full: full ? 1 : 0, tries: 0 }; };

/* ---------------- the battle ---------------- */
// a Pokémon as the engine wants it
function frSetMsg(run, x, hp) {
  const R = frRegion(run.r), gen = R.gen, m = MON.get(x.pid), ab = frAbOf(x), mul = frMul(x, x.u ? run : null), nat = (INF.natures[x.nat] || INF.natures[8])[0];
  const iv = Array.isArray(x.iv) ? x.iv : Array(6).fill(x.iv == null ? 15 : x.iv);
  const ev = x.u ? FR_EV : 0;
  const o = { species: SP[m.sid].name, form: m.pid > 10000 ? m.label : '', level: x.lv, moves: (x.m || frMovesAt(R, x.pid, x.lv)).map((id) => (MOVE.get(id) || {}).name).filter(Boolean), ability: gen >= 3 && ab ? (ABIL.get(ab) || {}).name || '' : '', item: x.i ? INF.items[x.i] || ITEM_EN(x.i) : '', nature: x.nat != null ? nat : 'Hardy', ivs: Object.fromEntries(BSTAT.map((k, i) => [k, iv[i]])), evs: six(ev), pid: x.pid };
  if (hp != null && hp < 1) o.hp = hp;
  if (Object.keys(mul).length) o.mul = mul;
  if (x.u && (x.b || []).some((id) => /^[tx]\d+$/.test(id))) o.types = frTypesOf(run, x).map((id) => (TYPE.get(id) || {}).name).filter(Boolean);
  return o;
}
function frMsg(st) {
  const run = frRun(), foe = run && frFoeNow(run);
  if (!foe) return null;
  const R = frRegion(run.r), kind = frKindNow(run);
  const p1 = frAlive(run).map((m) => frSetMsg(run, m, m.hp));
  const p2 = foe.team.map((x) => {
    const o = x.raw && st.foeB ? { ...bossSet([x.pid, x.lv, ...x.raw.slice(2)], st.foeB, st.foeD), pid: x.pid } : frSetMsg(run, x, x.hp), mul = { ...frMul(x) }, k = (FR_HIT_K[run.rank] - [0, 0.03, 0.08, 0.08, 0.08, 0.1, 0.12][Math.min(6, run.floor)] - (kind === 'boss' && run.floor < 8 ? 0.06 : 0)) * (foe.b && R.gen === 8 ? 0.88 : foe.b && R.gen === 9 ? 0.94 : 1); // Dynamax and Terastallizing hit hard enough
    if (k !== 1) for (const s of ['atk', 'spa']) mul[s] = (mul[s] || 1) * k;
    if (kind !== 'wild') { o.evs = six(frFoeEv(run, kind)); o.ivs = six(frFoeIv(run)); }
    if (Object.keys(mul).length) o.mul = mul;
    return o;
  });
  const name = kind === 'wild' ? spName(MON.get(foe.team[0].pid).sid) : st.foeB ? foeName(st.foeB) : t('frTrainers')[foe.cls];
  // only the big battles use Dynamax and Terastallization
  const calm = foe.b ? '' : R.gen === 8 ? '@@@Dynamax Clause' : R.gen === 9 ? '@@@Terastal Clause' : '';
  return { format: battleFormat(R.g) + calm, arena: kind === 'boss' ? frRuleOf(frBoss(R, foe.b)) : '', ai: frSmart(run, kind) ? 'smart' : 'game', p1: { name: BATTLE_ME, team: p1 }, p2: { name, team: p2 } };
}
// A finished battle, once: HP back into the party, then experience, money and what comes next, or the end of the run.
function frRecord(st) {
  if (st.replay || st.frDone === st.id || !['win', 'loss', 'tie'].includes(st.over)) return;
  st.frDone = st.id;
  const run = frRun();
  if (!run || run.phase !== 'battle') return;
  const foe = frFoeNow(run), kind = frKindNow(run), win = st.over === 'win', end = st.end || [];
  // a battle that never ends (stalling) is called off: the damage stays, and it starts again
  if (st.over === 'tie' && end.some((x) => x > 0)) {
    frAlive(run).forEach((m, i) => { if (typeof end[i] === 'number') m.hp = end[i]; });
    frBury(run);
    run.phase = 'foe';
    frSave(run);
    return;
  }
  const fought = frAlive(run), used = frFought(st, fought);
  fought.forEach((m, i) => { m.hp = typeof end[i] === 'number' ? end[i] : win ? m.hp : 0; m.f++; });
  for (const [who, k] of Object.entries(st.ko || {})) { const pid = bPid(st, 'p1', who), m = fought.find((x) => x.pid === pid); if (m) m.ko += k; run.st.ko += k; }
  run.st.turns += st.turn || 0;
  const R = frRegion(run.r), b = foe.b ? frBoss(R, foe.b) : null;
  if (!win) {
    run.phase = 'over';
    run.end = { b: foe.b || '', cls: foe.cls, wild: kind === 'wild' ? foe.team[0].pid : 0, floor: run.floor, best: frMetaEnd(run, false) };
    frSave(run);
    return;
  }
  run.st.w++;
  run.flawless = end.every((x) => x > 0);
  if (run.charms.includes('bell')) frAlive(run).forEach((m) => { m.hp = Math.min(1, m.hp + 0.1); });
  run.queue = run.queue || [];
  run.learned = [];
  const lv = frGrant(run, foe.alpha ? 'alpha' : kind, used);
  const top = Math.max(...foe.team.map((x) => x.lv));
  const money = kind === 'wild' ? 0 : Math.round(top * (kind === 'boss' ? 70 : kind === 'elite' ? 60 : 30) * (run.charms.includes('coin') ? 2 : 1) * (run.sign === 'greed' || run.sign === 'fog' ? 2 : 1));
  run.money += money;
  frBoonsAfter(run);
  // both sides down at once and still a win: whoever struck last stays on their feet
  if (!frAlive(run).length) { const l = fought.filter((m) => used.has(m.u)), m = l[l.length - 1] || fought[0]; m.hp = 0.05; }
  const fell = frBury(run).map((m) => [m.pid, m.shiny, m.i]);
  frDeedsWon(run, foe, kind, used, fought, fell.length);
  // eggs hatch after three battles
  for (const m of run.party) if (m.egg && --m.egg <= 0) frHatch(run, m);
  run.after = { kind, lv, money, fell, learned: run.learned, badge: kind === 'boss' && !frFloor(run).league ? { b: foe.b, t: b && b.t } : null, hatched: run.hatched || [] };
  run.hatched = [];
  if (run.after.badge) run.badges.push(run.after.badge);
  // wild Pokémon stay wild, except those you would never forgive yourself for leaving; the one that tested you comes along
  if (foe.meet) run.catch = frMeetCatch(run, frRoom(run));
  else if (kind === 'wild') { run.catch = frIsRare(foe) ? frCatchable(foe) : null; if (!run.catch) run.after.drop = frDrop(run); } else if (kind === 'trainer') run.after.drop = frDrop(run);
  else { run.big = kind === 'boss' ? 2 : 1; run.cards = frCards(run, run.big); }
  run.phase = 'after';
  frSave(run);
}
// what follows the battle's results: catching, a reward, the next room, the next floor, or the Hall of Fame
function frAfterNext(run) {
  const kind = run.after ? run.after.kind : '';
  if (frRoom(run).k === 'meet' && run.phase === 'after') frRoom(run).done = 1;
  run.after = null;
  run.catch = null;
  run.cards = null;
  if (kind === 'boss') {
    if (run.map.bi < run.map.boss.length - 1) { run.map.bi++; frHeal(run, FR_HEAL[run.rank] * 0.2); frEnterBoss(run); return; } // a breath between two of the Elite Four
    if (run.floor >= FR_FLOORS - 1) { run.phase = 'won'; run.end = { floor: run.floor, best: frMetaEnd(run, true) }; return; }
    // the way on is open; a door may open too, and the rest of the floor is still there
    const n = run.map.nodes[run.map.at];
    n.v = n.done = 1;
    run.map.beat = 1;
    run.node = run.map.at;
    run.deal = frDoor(run, run.flawless);
    if (run.deal) run.phase = 'deal'; else frToMap(run);
    return;
  }
  frToMap(run);
}
function frHatch(run, m) {
  frCount('hatch');
  const R = frRegion(run.r), pool = [];
  for (let sid = 1; sid <= R.max; sid++) { const p = SP[sid] && SP[sid].forms[0]; if (p && MON.has(p) && !EVO_TO.has(p) && !(SP[sid].flags & 3) && frLearn(R, p).length) pool.push(p); }
  const team = run.party.filter((x) => !x.egg), avg = team.reduce((a, x) => a + x.lv, 0) / Math.max(1, team.length);
  // it hatches a little below the party's level, or it could never catch up
  const pid = frRand(pool.length ? pool : [1]), baby = frMon(run, pid, Math.max(FR_START_LV, Math.round(avg * 0.85)), 'egg');
  baby.shiny = baby.shiny || Math.random() < 1 / 16;
  baby.iv = baby.iv.map((x) => Math.max(x, 20));
  Object.assign(m, baby, { u: m.u, egg: 0 });
  (run.hatched = run.hatched || []).push(m.u);
}
function frStart(rk, rank, starter) {
  const R = frRegion(rk), P = FR_PARTNERS[starter], pid = frFirstPid(R, starter);
  const run = { v: 2, r: rk, rank, floor: 0, phase: 'floor', party: [], box: [], money: 3000, bag: { ball: 1, potion: 2 }, orbs: [], seen: [], held: [], tms: [], charms: [], badges: [], queue: [], starter: P ? frInt(0, 2) : starter, n: 0, st: { w: 0, ko: 0, turns: 0, caught: 0 }, t0: Date.now() };
  const first = frMon(run, pid, FR_START_LV, 'starter');
  first.iv = first.iv.map((x) => Math.max(x, 20));
  if (P) { first.m = P.m.slice(); if (P.i) first.i = P.i; if (P.b) first.b = P.b.slice(); }
  run.party.push(first);
  frMakeMap(run);
  frSave(run);
  frNumbers(() => {});
  const meta = frMeta();
  meta.runs++;
  store.set('fr.meta', meta);
  return run;
}
// records, ranks and the Hall of Fame; true when the run went further than any before in this region
function frMetaEnd(run, won, quit) {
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
  if (!won && !quit) frNumbers((n) => { n.lost = (n.lost || 0) + 1; if (!run.floor) n.first = (n.first || 0) + 1; n.fell = (n.fell || 0) + run.party.filter((m) => !m.egg).length; });
  return best;
}
const frFloorName = (run, f = run.floor) => (f >= FR_FLOORS - 1 ? t('frLeague') : t('frFloorN', f + 1));
// shiny ones on the battle field: yours from the party, theirs from the room
function frShinyIn(side, pid) {
  const run = frRun(), foe = run && frFoeNow(run);
  return (sideOf(side) === 'p1' ? (run ? run.party : []) : foe ? foe.team : []).some((m) => m.pid === pid && m.shiny);
}
// Running from a wild Pokémon always works; the damage taken so far stays. Returns who is gone for good.
function frFlee(st) {
  const run = frRun(), req = st.req || st.lastReq;
  if (!run || run.phase !== 'battle') return [];
  if (req && req.side) {
    const fought = frAlive(run), used = new Set(), ids = (st.names && st.names.p1) || [];
    for (const p of req.side.pokemon) {
      const key = bid(p.details.split(',')[0]), i = fought.findIndex((m, k) => !used.has(k) && (ids[k] === key || (ids[k] || '').startsWith(bid(p.ident.slice(4)))) && m.lv === +((p.details.match(/, L(\d+)/) || [])[1] || 100));
      if (i < 0) continue;
      used.add(i);
      const [hp, mx] = p.condition.split(' ')[0].split('/').map(Number);
      fought[i].hp = p.condition.endsWith(' fnt') ? 0 : Math.max(0.001, Math.round((hp / (mx || hp || 1)) * 1000) / 1000);
    }
  }
  const gone = frBury(run);
  frFled(run);
  frSave(run);
  return gone;
}
