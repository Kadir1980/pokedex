/* ---------------- Battle Frontier, the fights: who fights whom ----------------
   Turns the run (your team, whoever is in the room) into the two sides of a fight, and the end of a fight back into the
   run (faDone, faRan). */
let FA_WALK = null, FA_WALKP = null; // data/walk.json: the walking sprites, see tools/walk/build_walk.py
const faNeedWalk = () => FA_WALKP || (FA_WALKP = getJSON(vq('data/walk.json')).then((d) => { FA_WALK = d; }, (e) => { FA_WALKP = null; throw e; }));
const faNeed = () => Promise.all([faNeedMoves(), faNeedWalk()]);
// which sheet shows a Pokémon: its own, or for a form without one that of its first form; 0: only the small icon of the map
const faSheet = (pid) => (FA_WALK.mon[pid] ? pid : pid > 10000 && MON.has(pid) && FA_WALK.mon[SP[MON.get(pid).sid].forms[0]] ? SP[MON.get(pid).sid].forms[0] : 0);
const FA_ANIMS = ['idle', 'walk', 'hit', 'cast', 'hurt', 'sleep', 'faint'], FA_LOOKS = new Map();
// a sheet's description, unpacked: { sh, ht, wd, idle: { y, w, h, n, rows, hit, d, at }, ... }
function faLook(pid) {
  const id = faSheet(pid);
  if (FA_LOOKS.has(id)) return FA_LOOKS.get(id);
  if (!id) return { id: 0, sh: 1, ht: 26, wd: 26 };
  const [sh, ht, ...l] = FA_WALK.mon[id].split('|'), o = { id, sh: +sh, ht: +ht };
  l.forEach((x, i) => {
    if (!x) return;
    if (/^\d+$/.test(x)) { o[FA_ANIMS[i]] = o[FA_ANIMS[+x]]; return; }
    const [y, w, h, n, rows, hit, d, at] = x.split(','), D = d.split('.').map(Number), A = at.split('.').map(Number);
    o[FA_ANIMS[i]] = { y: +y, w: +w, h: +h, n: +n, rows: +rows, hit: +hit, d: D, sum: D.reduce((a, b) => a + b, 0), at: Array.from({ length: +rows }, (_, r) => [A[r * 2], A[r * 2 + 1]]) };
  });
  o.idle = o.idle || o.walk; o.wd = o.idle.w;
  FA_LOOKS.set(id, o);
  return o;
}

const FA_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
// Mega Stones some of the final trainers bring along: item -> the form (its sprites are in img/walk, see MEGAS in build_walk.py)
const FA_MEGA = { gardevoirite: 10051, lucarionite: 10059, galladite: 10068 };
// x: a Pokémon of the run or of a foe's team. set: iv, ev (numbers or lists), mul: more factors, hpx: more HP
function faSpec(run, x, o = {}) {
  const R = frRegion(run.r), m = MON.get(x.pid), raw = o.raw, nat = INF.natures[x.nat] || INF.natures[1], mul = { ...frMul(x, x.u ? run : null) }, ab = raw ? raw[3] : frAbOf(x), it = raw ? raw[4] : x.i;
  const ids = (raw && raw[2] && raw[2].length ? raw[2] : x.m || frMovesAt(R, x.pid, x.lv)), iv = (i) => { const v = o.iv != null ? o.iv : x.iv; return Array.isArray(v) ? v[i] : v == null ? 15 : v; }, ev = o.ev != null ? o.ev : x.u ? FR_EV : 0;
  for (const k in o.mul || {}) mul[k] = (mul[k] || 1) * o.mul[k];
  const s = {};
  FA_KEYS.forEach((k, i) => {
    const b = m.stats[i], n = Math.floor(((2 * b + iv(i) + ev / 4) * x.lv) / 100);
    s[k] = Math.max(1, Math.floor((i ? (n + 5) * (nat[1] === i + 1 && nat[1] !== nat[2] ? 1.1 : nat[2] === i + 1 && nat[1] !== nat[2] ? 0.9 : 1) : x.pid === 292 ? 1 / (mul.hp || 1) : n + x.lv + 10) * (mul[k] || 1)));
  });
  const L = faLook(x.pid), b = x.b || [], a = ab ? ABIL.get(ab) : null;
  // what a boon does to the body
  const big = (b.includes('colossus') ? 1.4 : b.includes('giant') ? 1.28 : b.includes('turtle') ? 1.12 : 1) * (o.big || 1);
  const item = it ? bid((INF.items[it] || ITEM_EN(it)) || '') : '', M = !o.mega && FA_MEGA[item];
  const mega = M && MON.has(M) && FA_WALK.mon[M] ? faSpec(run, { ...x, pid: M, raw: null, m: ids, i: 0, b }, { ...o, raw: [0, 0, ids, (MON.get(M).ab || [[0]])[0][0], 0], mega: 1 }) : null;
  return { mega, key: x.u || 0, pid: x.pid, lv: x.lv, t: x.u ? frTypesOf(run, x) : rcTypes(x.pid, R.gen), ab: R.gen >= 3 && a ? bid(a.name) : '', abName: ab || 0, it: item, moves: ids.map((id) => faMove(R, id)).filter(Boolean), s, hp: x.u ? x.hp : o.hp == null ? 1 : o.hp, kg: m.w / 10, wd: L.wd, ht: L.ht, shiny: !!x.shiny, big, look: b.includes('glass') ? 'glass' : b.includes('berserk') ? 'rage' : '', stomach: frB(x, 'xstomach') ? 0.5 : 1 };
}
// one alone against several needs more to be worth it
const FA_ALONE = { alpha: [2.1, 1.3, 1.45], legend: [2.6, 1.3, 1.35], rare: [1.7, 1.15, 1.1] };
// how fast everybody goes down (1: as in rules.js), how hard the others hit, and after how many seconds strength runs out
const FA_PACE = { wild: [1, 1.1, 40], alone: [0.8, 1, 60], meet: [0.8, 0.85, 50], trainer: [0.72, 1.05, 60], elite: [0.62, 1.05, 80], boss: [0.52, 1.05, 100] };
// the first floors go easy on you, and the last one has five fights in a row
const FA_FLOOR_K = [0.9, 0.94, 0.95, 0.97, 0.97, 0.97, 0.93, 0.95, 0.9];
// everything faMake wants to know. h: height of the field; live: where an interrupted fight stopped
function faSetUp(run, h) {
  const foe = frFoeNow(run), kind = frKindNow(run), R = frRegion(run.r), b = foe.b ? frBoss(R, foe.b) : null, boss = kind === 'boss', live = run.live && run.live.at === `${run.floor}.${run.node}.${run.map.bi}` ? run.live : null;
  const wild = !!foe.wild, alone = foe.alpha ? 'alpha' : foe.legend ? 'legend' : wild && !foe.meet && foe.team.length === 1 && run.floor > 0 && frAlive(run).length > 1 ? 'rare' : '', A = FA_ALONE[alone] || [1, 1, 1];
  const mine = frAlive(run).map((m) => faSpec(run, m)), few = mine.length < 2 ? 0.85 : 1;
  const foes = foe.team.map((x, i) => {
    const o = { raw: x.raw, big: alone === 'rare' ? 1.1 : A[2], mul: { hp: A[0], atk: A[1], spa: A[1] } };
    if (!wild) { o.ev = frFoeEv(run, kind); o.iv = frFoeIv(run); }
    if (live && live.f[i] != null) o.hp = live.f[i];
    return faSpec(run, x, o);
  });
  // how hard they hit: by rank and floor; a pack of many bites less each
  const pack = wild && foe.team.length > 3 ? 0.62 + 0.9 / foe.team.length : 1;
  const pace = FA_PACE[boss ? 'boss' : kind === 'elite' ? 'elite' : foe.meet ? 'meet' : wild ? (alone ? 'alone' : 'wild') : 'trainer'];
  const hit = FR_HIT_K[run.rank] * pace[1] * few * pack * (FA_FLOOR_K[run.floor] || 1);
  const lv = Math.max(...foes.map((f) => f.lv));
  const half = run.sign === 'drought' ? 0.5 : 1, bag = {};
  for (const k in FR_HEALS) if (run.bag[k]) bag[k] = run.bag[k];
  const last = wild ? foe.meet : 1;
  return { mine, foes, h, hall: boss && b ? frRuleOf(b) : '', gen: R.gen, max: foe.meet ? [1, 1] : [3, wild ? 6 : 3], dm: FA_DM * pace[0] * (lv < 12 ? 1.22 : lv < 25 ? 1.1 : 1), foeHit: hit, tired: pace[2], bag, heals: FR_HEALS, half, smart: frSmart(run, kind), wild, sigs: [1, wild && !alone && !foe.meet ? 0 : 1], pool: FA_METRO(R) , last, stomachs: mine.map((m) => m.stomach) };
}
// what Metronome may come up with: everything with some power
const FA_METROS = {};
const FA_METRO = (R) => FA_METROS[R.k] || (FA_METROS[R.k] = [...MOVE.values()].filter((o) => o.gen <= R.gen && o.power >= 40 && o.type <= 18 && FA_MV[o.id] && !FA_MV[o.id].sd && !FA_MV[o.id].x && o.id < 10000).map((o) => faMove(R, o.id)).filter(Boolean));

/* the end of it */
// where an ongoing fight stands, so that closing the app does not undo it
const faKeep = (run, F) => { run.live = { at: `${run.floor}.${run.node}.${run.map.bi}`, f: F.units.filter((u) => u.side).map((u) => Math.round((u.hp / u.max) * 1000) / 1000) }; for (const u of F.units) if (!u.side) { const m = frMem(run, u.key); if (m) m.hp = u.hp <= 0 ? 0 : Math.max(0.001, Math.round((u.hp / u.max) * 1000) / 1000); } };
const faTold = (F) => { const l = F.units.filter((u) => !u.side); return { over: F.over === 'won' ? 'win' : 'loss', end: Object.fromEntries(l.map((u) => [u.key, u.hp <= 0 ? 0 : Math.max(0.001, Math.round((u.hp / u.max) * 1000) / 1000)])), ko: Object.fromEntries(l.map((u) => [u.key, u.ko])), used: new Set(l.filter((u) => u.used).map((u) => u.key)), sec: F.t }; };
