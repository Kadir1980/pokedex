/* ---------------- Battle Frontier, the fights: the rules ----------------
   A real-time fight seen from above, without pictures, so the bot can run it too. Everybody fights on their own; the
   player decides who is out there, uses the bag and may point at a foe. The field is 195 wide and F.h high, a second is about
   a third of a turn. faMake() sets a fight up, faStep() moves it on by a part of a second; whatever happens is told in
   F.ev for the pictures (view.js). At most F.max of each side are on the field.
   Why it is built like this: tools/battle/frontier-fights.md. */
const FA_DM = 0.36, FA_TOP = 0.25, FA_LOW = 0.93; // how hard everybody hits; where the field begins and ends
const faClamp = (v, a, b) => Math.max(a, Math.min(b, v)), faDist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.15);
const faSay = (F, k, u, x) => { F.ev.push({ k, u, x, t: F.t }); };
// who can be hit and seen on a side
const faOn = (F, side) => F.live[side];
const faSee = (F) => { for (const s of [0, 1]) F.live[s] = F.units.filter((u) => u.side === s && u.where === 'field' && u.hp > 0); };
// who takes a place on the field, also those in the air or on their way out
const faTaken = (F, side) => F.units.filter((u) => u.side === side && u.hp > 0 && (u.where === 'field' || u.where === 'ball')).length;
const faBench = (F, side) => F.units.filter((u) => u.side === side && u.hp > 0 && (u.where === 'bench' || u.where === 'leaving'));
const faAir = (F, u) => (u.t.includes(3) || faAb(F, u) === 'levitate' || u.it === 'airballoon' || !!u.vol.rise) && !F.grav;
const faNear = (F, u, max = 1e9) => { let best = null, d = max; for (const w of faOn(F, 1 - u.side)) { const q = faDist(u, w); if (q < d && !w.hid) { d = q; best = w; } } return best; };
const faFriend = (F, u, worth, self) => { let best = null, k = -1e9; for (const w of faOn(F, u.side)) if (w !== u || self) { const q = worth(w); if (q > k) { k = q; best = w; } } return best; };

/* ---- setting it up ---- */
// q: { key, pid, lv, t, ab, abName, it, moves, s: { hp, atk, def, spa, spd, spe }, hp: 0..1, wd, ht, kg, shiny, big }
function faUnit(F, side, q, i) {
  const s = q.s, u = { id: `${side}-${i}`, n: F.units.length, side, i, key: q.key, pid: q.pid, lv: q.lv, t: q.t.slice(), ab: q.ab || '', abName: q.abName || '', it: q.it || '', shiny: q.shiny, big: q.big || 1, stomach: q.stomach || 1, kg: q.kg || 30, wd: q.wd || 24, ht: q.ht || 24, look: q.look || '',
    max: s.hp, hp: q.hp == null ? s.hp : q.hp <= 0 ? 0 : Math.max(1, Math.round(s.hp * q.hp)), s: { atk: s.atk, def: s.def, spa: s.spa, spd: s.spd, spe: s.spe }, spe: s.spe,
    m: q.moves.map((m) => ({ ...m, cd: Math.random() * 1.2 + (m.p > 85 ? 1 : 0), n: 0 })), b: {}, vol: {}, st: '', stT: 0, tick: 0, turn: 3, x: 0, y: 0, vx: 0, vy: 0, dir: side ? 0 : 4, where: 'bench', gcd: 0.4 + Math.random() * 0.6, think: Math.random() * 0.3, target: null, cast: null, stun: 0, flash: 0, walk: Math.random() * 3, hitAt: -9, took: 0, inAt: -9, ko: 0, dealt: 0, out: 0, back: -9 };
  if (!u.m.some((m) => m.p > 1)) u.m.push({ ...FA_FALLBACK, cd: 0, n: 0 });
  u.mega = q.mega || null;
  u.r = (6 + u.wd * 0.17) * Math.sqrt(u.big);
  faSig(F, u);
  return u;
}
// everybody has one signature, the strongest of their moves: it charges, the field watches, and it hits half as hard again
function faSig(F, u) {
  let best = null, k = 0;
  u.sigm = null;
  for (const m of u.m) {
    if (m.p < 2 || m.x === 'dream' || m.x === 'snore' || m.x === 'gambit' || m.sd || m.oh) continue;
    const w = m.p * (m.h ? (m.h[0] + m.h[1]) / 2 : 1) * (u.t.includes(m.t) ? 1.5 : 1) * ((m.c === 2 ? u.s.atk : u.s.spa) / Math.max(u.s.atk, u.s.spa)) * (m.ac ? (m.ac + 100) / 200 : 1) * (m.p >= 40 ? 1 : 0.6);
    if (w > k) { k = w; best = m; }
  }
  if (best && F.sigs[u.side]) u.sigm = { ...best, sig: 1, cd: 2.2 + Math.random() * 1.6, n: 0 };
}
/* o: mine, foes (lists of units), h height, hall, gen, max [mine, foes], dm, foeHit, bag { potion: n }, heals { potion: hp },
   sigs [mine, foes] whether they have a signature, smart: foes call back who is in trouble, wild, pool (for Metronome) */
function faMake(o) {
  const F = { h: o.h || 300, hall: o.hall || '', gen: o.gen || 9, t: 0, units: [], live: [[], []], shots: [], ev: [], over: '', focus: null, bag: { ...(o.bag || {}) }, heals: o.heals || {}, half: o.half || 1, max: o.max || [3, 3], dm: o.dm || FA_DM, foeHit: o.foeHit || 1, sigs: o.sigs || [1, 1], smart: !!o.smart, tired: o.tired || 100, wild: !!o.wild, pool: o.pool || [], sc: [{}, {}], sky: '', skyT: 0, turf: '', turfT: 0, trick: 0, grav: 0, gas: 0, aura: 0, ruin: null, big: null, bigAt: 1.6, bigOf: [0, 0], next: null, fillAt: [0, 0], lone: [0, 0], hurtAt: 0, usedAt: -9, megaed: [0, 0], memo: [], used: new Set(), eaten: [] };
  for (const [side, l] of [[0, o.mine], [1, o.foes]]) l.forEach((q, i) => F.units.push(faUnit(F, side, q, i)));
  const spe = F.units.map((u) => u.spe).sort((a, b) => a - b);
  F.mid = spe[spe.length >> 1] || 50;
  // who starts
  for (const side of [0, 1]) F.units.filter((u) => u.side === side && u.hp > 0).slice(0, F.max[side]).forEach((u) => { u.where = 'field'; });
  for (const u of F.units) if (u.hp <= 0) { u.where = 'gone'; u.gone = -9; }
  faSee(F);
  faPlace(F);
  if (FA_HALL[F.hall] && FA_HALL[F.hall].init) FA_HALL[F.hall].init(F);
  return F;
}
// where everybody stands at the start: in a row, or two when there are many
function faPlace(F) {
  for (const side of [0, 1]) {
    const l = faOn(F, side), per = l.length > 6 ? 4 : l.length > 4 ? 3 : l.length;
    l.forEach((u, k) => { const row = Math.floor(k / per), n = Math.min(per, l.length - row * per); u.x = 97 + ((k % per) - (n - 1) / 2) * (n > 3 ? 42 : n > 2 ? 52 : 62); u.y = side ? F.h * (0.38 - row * 0.08 - (n > 2 && k % per === 1 ? 0.02 : 0)) : F.h * (0.66 + row * 0.09 - (n > 2 && k % per === 1 ? 0.025 : 0)); });
  }
}
// the fight begins: whoever stands there arrives, the quickest first
function faOpen(F) {
  faSee(F);
  F.open = 1;
  for (const u of [...faOn(F, 0), ...faOn(F, 1)].sort((a, b) => b.spe - a.spe)) { u.inAt = 0; u.used = 1; F.used.add(u.id); }
  for (const u of [...faOn(F, 0), ...faOn(F, 1)].sort((a, b) => b.spe - a.spe)) faHello(F, u);
}
// everything that waits for somebody new: traps on the floor, the hall, their own ability
function faHello(F, u) {
  const s = F.sc[u.side], safe = faAb(F, u) === 'magicguard' || u.it === 'heavydutyboots', air = faAir(F, u);
  if (!safe && F.t > 0) {
    if (s.stealthrock) { faHurt(F, u, u.max * 0.08 * Math.min(2, faChart(F, 6, u.t)), null, { m: { t: 6 } }); }
    if (s.spikes && !air) faHurt(F, u, u.max * 0.05 * (1 + s.spikes), null, { m: { t: 5 } });
    if (s.toxicspikes && !air) { if (u.t.includes(4)) delete s.toxicspikes; else faAil(F, u, 'psn', null); }
    if (s.stickyweb && !air) faBoost(F, u, { spe: -1 }, null);
  }
  if (u.hp <= 0) return;
  if (FA_HALL[F.hall] && FA_HALL[F.hall].enter) FA_HALL[F.hall].enter(F, u);
  faArrive(F, u);
}

/* ---- numbers ---- */
const FA_STAGE = (n) => (n >= 0 ? (2 + n) / 2 : 2 / (2 - n)), FA_AIM = (n) => (n >= 0 ? (3 + n) / 3 : 3 / (3 - n));
const faStat = (F, u, k) => u.s[k] * FA_STAGE(u.b[k] || 0) * (k === 'spe' ? faHaste(F, u) : 1);
const FA_CHART = new Map();
function faChart(F, ty, types) { if (!ty) return 1; const k = `${F.gen}.${ty}.${types.join()}`; if (!FA_CHART.has(k)) FA_CHART.set(k, bEff(ty, types, F.gen, '')); return FA_CHART.get(k); }
// how well a type works on somebody: the hall may have an opinion, the ground does not reach who flies
function faEff(F, u, m, v, ty = faTypeOf(F, u, m)) {
  if (F.hall === 'normal') return 1;
  let T = v.t;
  if ((ty === 5 && (F.grav || m.id === 614)) || (ty === 5 && v.vol.down)) T = T.filter((x) => x !== 3);
  if (T.includes(8) && (ty === 1 || ty === 2) && ['scrappy', 'mindseye'].includes(faAb(F, u))) T = T.filter((x) => x !== 8);
  let k = T.length ? faChart(F, ty, T) : 1;
  if (m.x === 'freezedry' && T.includes(11)) k *= 4;
  return k;
}
// what a move does to somebody on average, in HP
function faMean(F, u, m, v) {
  if (!m.p || (m.c === 1)) return 0;
  if (F.hall !== 'normal' && faDrink(F, v, m, u)) return 0;
  if (m.fx) return m.fx * 0.9;
  const ty = faTypeOf(F, u, m), k = faEff(F, u, m, v, ty);
  if (!k) return 0;
  if (FA_FLAT[m.x]) return FA_FLAT[m.x](F, u, m, v) * F.dm * 2.4 * (u.side ? F.foeHit : 1);
  if (m.oh) return v.lv > u.lv || faGuard(F, v, u) === 'sturdy' ? 0 : v.max * 0.45;
  const p = FA_POW[m.x] ? FA_POW[m.x](F, u, m, v) : m.p, phys = m.c === 2;
  if (!p) return 0;
  const ua = faAb(F, u), va = faGuard(F, v, u), aim = va === 'unaware' ? 1 : 0;
  let A = m.x === 'foul' ? v.s.atk * FA_STAGE(v.b.atk || 0) : m.x === 'body' ? u.s.def * FA_STAGE(u.b.def || 0) : (phys ? u.s.atk : u.s.spa) * FA_STAGE(aim ? 0 : (phys ? u.b.atk : u.b.spa) || 0);
  const onDef = phys || m.x === 'psyshock', D = (onDef ? v.s.def : v.s.spd) * FA_STAGE(ua === 'unaware' ? 0 : (onDef ? v.b.def : v.b.spd) || 0) * (F.sky === 'sand' && !phys && F.gen >= 4 && v.t.includes(6) ? 1.5 : 1) * (F.sky === 'hail' && phys && F.gen >= 9 && v.t.includes(15) ? 1.5 : 1);
  if (phys && u.st === 'brn' && ua !== 'guts' && m.x !== 'facade') A *= 0.55;
  let d = ((((2 * u.lv) / 5 + 2) * p * A) / D) / 50 + 2;
  const hits = m.h ? (ua === 'skilllink' || u.it === 'loadeddice' ? m.h[1] : (m.h[0] + m.h[1]) / 2) : 1;
  d *= k * hits * (u.t.includes(ty) || ua === 'protean' || ua === 'libero' ? (ua === 'adaptability' ? 2 : 1.5) : 1);
  d *= faForce(F, u, m, v, ty, k) * faShrug(F, u, m, v, ty, k);
  if (F.sky === 'rain') d *= ty === 11 ? 1.4 : ty === 10 ? 0.6 : 1;
  if (F.sky === 'sun') d *= ty === 10 ? 1.4 : ty === 11 ? 0.6 : 1;
  if (F.turf && !faAir(F, u)) d *= { electric: 13, grassy: 12, psychic: 14 }[F.turf] === ty ? 1.3 : 1;
  if (F.turf === 'misty' && ty === 16 && !faAir(F, v)) d *= 0.5;
  const s = F.sc[v.side];
  if (ua !== 'infiltrator' && (s.auroraveil || (phys ? s.reflect : s.lightscreen))) d *= 0.6;
  if (u.vol.help) d *= 1.4;
  if (u.vol.volt && ty === 13) d *= 1.8;
  if (F.lone[u.side] === u) d *= 1.18;
  if (F.lone[v.side] === v) d *= 0.86;
  const H = FA_HALL[F.hall];
  if (H && H.force) d *= H.force(F, u, m, v, ty);
  if (F.t > F.tired * 0.75) d *= 1 + (F.t - F.tired * 0.75) * 0.03; // nobody stalls forever
  return d * F.dm * (u.side ? F.foeHit : 1) * (m.sig ? 1.5 : 1);
}
// the best somebody can do to somebody, remembered for a moment because everybody asks all the time
function faBest(F, u, v) {
  const k = u.n * 64 + v.n, c = F.memo[k];
  if (c && F.t - c[0] < 0.3) return c[1];
  let d = 0;
  for (const m of u.m) { const x = faMean(F, u, m, v) * ((m.ac || 100) / 100) ; if (x > d) d = x; }
  F.memo[k] = [F.t, d];
  return d;
}

/* ---- how they think ---- */
// whom to go for: who I hurt most, who hurts me least, who is close, who is almost done, who is after a friend in trouble
function faChoose(F, u) {
  const foes = faOn(F, 1 - u.side).filter((v) => !v.hid);
  if (!foes.length) return null;
  if (u.vol.taunt && u.lure && u.lure.hp > 0 && u.lure.where === 'field') return u.lure;
  if (!u.side && F.focus && F.focus.hp > 0 && F.focus.where === 'field' && !F.focus.hid) return F.focus;
  const H = FA_HALL[F.hall];
  let top = null, val = -1e9;
  for (const v of foes) {
    const mine = faBest(F, u, v), his = faBest(F, v, u), k = faClamp(mine / v.max, 0.01, 0.9), d = faClamp(his / u.max, 0.02, 0.9);
    let s = Math.log2(k / 0.15) * 1.25 - Math.log2(d / 0.15) * 0.95 - faDist(u, v) / 110 + (mine >= v.hp ? 0.9 : 0);
    if (v.target && v.target !== u && v.target.side === u.side && v.target.hp > 0 && faBest(F, v, v.target) / v.target.max > 0.6 * F.dm) s += 0.6;
    for (const w of faOn(F, u.side)) if (w !== u && w.target === v) s -= 0.28;
    if (v === u.target) s += 0.55;
    if (v.st === 'slp') s -= 0.2;
    if (v.vol.shield) s -= 1;
    if (H && H.lure) s += H.lure(F, u, v);
    if (s > val) { val = s; top = v; }
  }
  return top;
}
// nobody out there I do well against: fight from afar, keep moving
const faShy = (F, u, v) => { const his = faBest(F, v, u) / u.max; return his > (faBest(F, u, v) / v.max) * 1.35 && his > F.dm * 0.5; };
const faSum = (b, sign) => { let n = 0; for (const k in b) if (b[k] * sign > 0) n += Math.abs(b[k]); return n; };
// how much u wants to use a move without damage right now
function faWish(F, u, m, v) {
  if (u.vol.taunt && m.id !== 1) return 0;
  if (FA_WANT[m.x]) return FA_WANT[m.x](F, u, m, v);
  if (m.hl) return u.hp < u.max * 0.45 && !u.vol.heal ? 9 : 0;
  if (m.ail) return v.st || faHealthy(F, v, m.ail[0] === 'tox' ? 'psn' : m.ail[0] === 'any' ? 'par' : m.ail[0], u) || (m.t !== 1 && m.t !== 12 && m.t !== 4 && !faEff(F, u, m, v)) || faDrink(F, v, m, u) ? 0 : m.ail[0] === 'slp' ? 0.55 : 0.4;
  if (m.cf) return v.vol.conf || faGuard(F, v, u) === 'owntempo' ? 0 : 0.34;
  if (m.w) return F.sky === m.w || m.n > 1 ? 0 : 0.5;
  if (m.te) return F.turf === m.te || m.n > 1 ? 0 : 0.5;
  if (m.sc) { const mineSide = ['reflect', 'lightscreen', 'auroraveil', 'tailwind', 'safeguard', 'mist', 'luckychant'].includes(m.sc), s = F.sc[mineSide ? u.side : 1 - u.side]; if (m.sc === 'auroraveil' && F.sky !== 'hail') return 0; return (m.sc === 'spikes' ? (s.spikes || 0) > 2 : s[m.sc]) ? 0 : mineSide ? (['safeguard', 'mist', 'luckychant'].includes(m.sc) ? 0.12 : 0.55) : F.units.filter((w) => w.side !== u.side && w.hp > 0).length > F.live[1 - u.side].length ? 0.45 : 0; }
  // boosts early and while healthy, twice at most
  if (m.u) return m.n < 2 && u.hp > u.max * 0.55 && !(faSum(u.b, 1) > 5) ? Math.min(0.62, 0.2 + 0.1 * faSum(m.u[0], 1)) * (faDist(u, v) > 34 ? 1.2 : 0.7) : 0;
  if (m.b) return m.n < 2 && faSum(v.b, -1) < 3 ? 0.16 + 0.05 * faSum(m.b[0], -1) : 0;
  if (m.fo) return (faSum(v.b, 1) > 1 || (faNear(F, u, 30) && u.hp < u.max * 0.4)) ? 0.6 : 0.04;
  return 0;
}
function faPick(F, u, v) {
  let top = null, val = 0;
  const shy = faShy(F, u, v), ready = !F.big && F.t >= F.bigAt && F.t >= F.bigOf[u.side], blocked = F.rocks && faBlock(F, u, v);
  for (const m of ready && u.sigm ? [u.sigm, ...u.m] : u.m) {
    if (u.vol.choice && u.vol.choice !== m.id && u.m.some((x) => x.id === u.vol.choice)) continue;
    let s;
    if (m.c === 1) { if (u.it === 'assaultvest') continue; s = faWish(F, u, m, v); }
    else {
      s = Math.min(1.1, faMean(F, u, m, v) / Math.max(1, v.hp)) * ((m.ac || 100) / 100);
      if (m.sd && !(u.hp < u.max * 0.22 && faOn(F, 1 - u.side).filter((w) => faDist(u, w) < m.reach).length)) s = 0;
      if (m.x === 'gambit' && u.hp > u.max * 0.4) s = 0;
      if (m.x === 'focus' && faNear(F, u, 40)) s *= 0.3;
      if ((m.x === 'back') && F.t - u.hitAt > 2) s = 0;
      if (m.sig) s *= 1.6; else if (m.ch) s *= 0.7;
      if (blocked && 'bkmjler'.includes(m.s)) s *= 0.3;
    }
    if (shy && (m.s === 't') && !v.st) s *= 0.3;
    s /= 1 + Math.max(0, m.cd) * 0.75;
    if (s > val) { val = s; top = m; }
  }
  // nothing works on them: they try it all the same, and only when nobody has been hurt for a while it comes to Struggle
  return top || (F.t - Math.max(F.hurtAt, u.inAt) < 8 && u.m.find((m) => m.p > 1)) || (u.last = u.last || { ...FA_FALLBACK, cd: 0, n: 0 });
}

/* ---- what happens to somebody ---- */
function faHeal(F, u, n, how = 0) {
  if (u.hp <= 0 || n <= 0 || u.vol.noheal) return;
  const was = u.hp;
  u.hp = Math.min(u.max, u.hp + n * (how === 2 || how === 3 ? 1 : 1));
  if (u.hp > was) faSay(F, 'heal', u, { d: u.hp - was, how });
}
// info: m the move, e how effective, crit, st an illness, q quiet (no knock, no flash)
function faHurt(F, v, d, by, info = {}) {
  if (v.hp <= 0 || v.where === 'bench') return 0;
  const H = FA_HALL[F.hall];
  if (H && H.soak && !info.st) d = H.soak(F, v, d, info);
  if (by && v.vol.sub > 0 && info.m && !faIs(info.m, 's') && by.ab !== 'infiltrator') { v.vol.sub -= d; faSay(F, 'subhit', v, info); if (v.vol.sub <= 0) { v.vol.sub = 0; faSay(F, 'subgone', v); } return 0; }
  if (d <= 0) return 0;
  if (by && info.m) F.hurtAt = F.t;
  const full = v.hp >= v.max, was = v.hp;
  if (d >= v.hp && by) {
    if (full && faGuard(F, v, by) === 'sturdy') { d = v.hp - 1; faSay(F, 'abil', v); }
    else if (full && faItem(F, v) === 'focussash') { d = v.hp - 1; faEat(F, v); }
  }
  v.hp = Math.max(0, v.hp - d);
  if (!info.q) v.flash = 0.16;
  if (by) { by.dealt += was - v.hp; if (by !== v) { v.hitAt = F.t; v.took = d; v.by = by; } }
  faSay(F, 'hurt', v, { d, by, ...info });
  if (v.hp <= 0) faDown(F, v, by || (F.t - v.hitAt < 5 ? v.by : null)); else { if (v.st === 'slp' && by && Math.random() < 0.4) { v.st = ''; faSay(F, 'wake', v); } faHungry(F, v); }
  return was - v.hp;
}
function faDown(F, v, by) {
  v.where = 'gone'; v.cast = null; v.gone = F.t; v.hid = '';
  if (F.big && F.big.u === v) F.big = null;
  if (by && by.side !== v.side) { by.ko++; if (by.hp > 0) faBeat(F, by, v); }
  faSay(F, 'ko', v, by);
  if (F.focus === v) F.focus = null;
  if (v.vol.bond && by && by.hp > 0 && by.side !== v.side) faHurt(F, by, by.hp, null, {});
  if (v.ab === 'neutralizinggas') F.gas = 0;
  faSee(F);
  const H = FA_HALL[F.hall];
  if (H && H.ko) H.ko(F, v, by);
  F.fillAt[v.side] = Math.max(F.fillAt[v.side], F.t + 0.85);
}
function faAil(F, v, st, by, force) {
  if (st === 'any') st = ['brn', 'par', 'psn', 'slp'][Math.floor(Math.random() * 4)];
  if (st === 'tox') { st = 'psn'; if (v) v.bad = 1; }
  if (!v || v.hp <= 0 || (!force && faHealthy(F, v, st, by)) || (by && by !== v && v.vol.sub)) return false;
  v.st = st;
  v.stT = { slp: 3.6, frz: 2.6, par: 10, brn: 10, psn: 11 }[st] * (st === 'slp' && v.ab === 'earlybird' ? 0.5 : 1);
  v.tick = 0;
  if (st === 'slp' || st === 'frz') { if (F.big && F.big.u === v && !F.big.done) F.big = null; v.cast = null; }
  faSay(F, 'ail', v, st);
  if (v.ab === 'synchronize' && by && by !== v && ['brn', 'par', 'psn'].includes(st)) faAil(F, by, st, v);
  if (faItem(F, v) === 'lumberry') faHungry(F, v);
  return true;
}
function faConfuse(F, v, by) { if (v.hp <= 0 || v.vol.conf > 0 || faGuard(F, v, by) === 'owntempo' || F.turf === 'misty') return; v.vol.conf = 3; faSay(F, 'conf', v); faHungry(F, v); }
// boosts of somebody, by somebody (or by nobody)
function faBoost(F, v, b, by) {
  if (!v || v.hp <= 0) return;
  const ab = faGuard(F, v, by && by !== v ? by : null), foe = by && by.side !== v.side;
  let up = 0, down = 0;
  for (const k in b) {
    let n = b[k];
    if (ab === 'contrary') n = -n;
    if (ab === 'simple') n *= 2;
    if (n < 0 && foe && (['clearbody', 'whitesmoke', 'fullmetalbody', 'mirrorarmor'].includes(ab) || v.it === 'clearamulet' || F.sc[v.side].mist || (ab === 'hypercutter' && k === 'atk') || (ab === 'bigpecks' && k === 'def') || (['keeneye', 'illuminate', 'mindseye'].includes(ab) && k === 'accuracy'))) continue;
    const key = k === 'accuracy' ? 'acc' : k === 'evasion' ? 'eva' : k, was = v.b[key] || 0;
    v.b[key] = faClamp(was + n, -6, 6);
    if (v.b[key] > was) up += v.b[key] - was; else down += was - v.b[key];
  }
  if (up) faSay(F, 'boost', v, up);
  if (down) {
    faSay(F, 'boost', v, -down);
    if (foe && ab === 'defiant') faBoost(F, v, { atk: 2 }, v);
    if (foe && ab === 'competitive') faBoost(F, v, { spa: 2 }, v);
    faHungry(F, v);
  }
}
function faSky(F, k, by, long = 16) { if (F.sky === k && F.skyT > 1) { F.skyT = Math.max(F.skyT, long); return; } F.sky = k; F.skyT = long; faSay(F, 'sky', by, k); }
function faTurf(F, k, by, long = 16) { F.turf = k; F.turfT = long; faSay(F, 'turf', by, k); }

/* ---- moves ---- */
// a rock on the way from a to b (the hall of rock): the first one a shot runs into
function faBlock(F, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1;
  let best = null, at = 1;
  for (const r of F.rocks || []) { if (r.fall > 0) continue; const k = faClamp(((r.x - a.x) * dx + (r.y - a.y) * dy) / L, 0, 1); if (k > 0.04 && k < 0.96 && k < at && Math.hypot(a.x + dx * k - r.x, a.y + dy * k - r.y) < r.r * 0.8) { best = r; at = k; } }
  return best;
}
// does it land? k: a part of the damage (area, one of several hits)
function faLand(F, u, m, v, k = 1, o = {}) {
  if (v.hp <= 0 || v.hid || (v.where !== 'field' && v.where !== 'leaving')) return false;
  const ua = faAb(F, u), va = faGuard(F, v, u), dmg = m.c !== 1, foe = v.side !== u.side;
  if (v.vol.shield > 0 && foe) { faSay(F, 'shielded', v); if (faIs(m, 'c')) faTouch(F, u, m, v, 0); return false; }
  if (!dmg && foe && va === 'magicbounce' && faIs(m, 'r') && !o.back) { faSay(F, 'abil', v); return faLand(F, v, m, u, k, { back: 1 }); }
  const ty = faTypeOf(F, u, m), drink = foe && F.hall !== 'normal' ? faDrink(F, v, { ...m, t: ty }, u) : '';
  if (drink) {
    if (drink === 'hp') faHeal(F, v, v.max * 0.14); else if (drink === 'fire') { v.fire = 1; faSay(F, 'abil', v); } else if (typeof drink === 'object') { faSay(F, 'abil', v); faBoost(F, v, drink, v); } else faSay(F, 'none', v);
    return false;
  }
  const e = dmg || (m.t !== 1 && m.ail && m.t !== 12 && m.t !== 4 && m.t !== 8) ? faEff(F, u, m, v, ty) : 1;
  if (!e || (dmg && va === 'wonderguard' && e <= 1 && ty)) { faSay(F, 'none', v); return false; }
  // aim: signatures hardly ever miss, that would be a pity
  if (m.ac && !u.vol.aim && ua !== 'noguard' && va !== 'noguard' && foe) {
    let a = (m.sig ? Math.max(m.ac, 92) : m.ac) * FA_AIM((u.b.acc || 0) - (v.b.eva || 0)) * ({ compoundeyes: 1.3, victorystar: 1.1 }[ua] || 1) * (ua === 'hustle' && m.c === 2 ? 0.8 : 1) * (u.it === 'widelens' ? 1.1 : 1) * (v.it === 'brightpowder' ? 0.9 : 1) * (F.grav ? 1.5 : 1);
    if ((va === 'sandveil' && F.sky === 'sand') || (va === 'snowcloak' && F.sky === 'hail') || (va === 'tangledfeet' && v.vol.conf)) a *= 0.75;
    if (va === 'wonderskin' && !dmg) a *= 0.5;
    if ((m.id === 87 || m.id === 542) && F.sky === 'rain') a = 100;
    if (m.id === 59 && F.sky === 'hail') a = 100;
    if (Math.random() * 100 > a) { faSay(F, 'miss', v); if (m.cd2) faHurt(F, u, u.max * 0.12, null, {}); return false; }
  }
  if (dmg) {
    const H = FA_HALL[F.hall], sure = m.cr === 9 || u.vol.aim || (ua === 'merciless' && v.st === 'psn'), stage = (m.cr === 9 ? 3 : m.cr || 0) + (ua === 'superluck' ? 1 : 0) + (u.it === 'scopelens' ? 1 : 0), back = H && H.crit && H.crit(F, u, v);
    const crit = !['battlearmor', 'shellarmor'].includes(va) && !F.sc[v.side].luckychant && (sure || back || Math.random() < [0.05, 0.14, 0.4, 1][Math.min(3, stage)]);
    let d = faMean(F, u, m, v) * k * (0.86 + Math.random() * 0.14) * (crit ? (ua === 'sniper' ? 2 : 1.5) : 1);
    if (m.x === 'luck') d *= [0.3, 0.6, 1, 1, 1.4, 2][Math.floor(Math.random() * 6)];
    if (u.vol.aim) u.vol.aim = 0;
    d = Math.max(1, d);
    if (v.vol.disguise === undefined && (va === 'disguise' || (va === 'iceface' && m.c === 2))) { v.vol.disguise = 1; d = v.max * 0.06; faSay(F, 'abil', v); }
    const was = v.hp, got = faHurt(F, v, d, u, { m, ty, e, crit, sig: m.sig, back });
    // the push: heavy ones hardly move
    const a = o.from ? Math.atan2(v.y - o.from.y, v.x - o.from.x) : Math.atan2(v.y - u.y, v.x - u.x), push = faClamp((d / v.max) * 95, 6, 34) * (m.sig ? 2.1 : 1) * faClamp(1.25 - Math.log10(Math.max(1, v.kg)) * 0.2, 0.6, 1.2) * (H && H.push || 1);
    if (!v.vol.root) { v.vx += Math.cos(a) * push; v.vy += Math.sin(a) * push; }
    if (got) {
      if (m.dr) { if (va === 'liquidooze') faHurt(F, u, got * m.dr, null, {}); else faHeal(F, u, got * m.dr * (u.it === 'bigroot' ? 1.3 : 1), 3); }
      if (u.it === 'shellbell') faHeal(F, u, got / 6, 2);
      if (m.rc && ua !== 'rockhead' && ua !== 'magicguard' && !o.k2) faHurt(F, u, Math.max(1, m.sig ? got * m.rc * 0.6 : got * m.rc), null, { q: 1 });
      if (u.it === 'lifeorb' && ua !== 'magicguard' && !(ua === 'sheerforce' && faExtra(m)) && !o.k2) faHurt(F, u, u.max / 26, null, { q: 1 });
      if (FA_DO[m.x] && ['knock', 'thief', 'clear', 'spin'].includes(m.x) && v.hp > 0) FA_DO[m.x](F, u, m, v);
      if (v.hp > 0) faStruck(F, u, m, v, d, e, crit, ty);
    }
    if (faIs(m, 'c')) faTouch(F, u, m, v, got || 0);
    if (was > 0 && v.hp <= 0) return true;
    if (v.st === 'frz' && ty === 10) v.st = '';
  }
  // what else it does; Serene Grace doubles the luck, a cloak or Shield Dust keeps it away
  if (v.hp > 0 && !(dmg && ua === 'sheerforce')) {
    const lucky = ua === 'serenegrace' ? 2 : 1, clean = dmg && foe && (va === 'shielddust' || v.it === 'covertcloak'), luck = (n) => !clean && Math.random() * 100 < n * lucky * Math.min(1, k * 1.4);
    if (m.ail && luck(m.ail[1])) faAil(F, v, m.ail[0], u);
    if (m.cf && luck(m.cf)) faConfuse(F, v, u);
    if (m.fl && luck(m.fl) && va !== 'innerfocus') faDaze(F, v);
    if (dmg && ua === 'stench' && luck(8)) faDaze(F, v);
    if (dmg && ua === 'toxicchain' && luck(25)) faAil(F, v, 'tox', u);
    if (m.b && luck(m.b[1])) faBoost(F, v, m.b[0], u);
    if (m.tr) v.vol.root = Math.max(v.vol.root || 0, 2.2), v.vol.grip = 2.2;
    if (m.fo) faDrive(F, u, v);
    if (!dmg && FA_DO[m.x]) FA_DO[m.x](F, u, m, v);
  }
  return true;
}
const faDaze = (F, v) => { if (F.big && F.big.u === v) return; v.gcd = Math.max(v.gcd, 0.9); v.cast = null; v.hid = ''; v.stun = Math.max(v.stun, 0.45); faSay(F, 'daze', v); };
// blown away: a wild one lands far off, a trainer's Pokémon is called back when somebody else is waiting
function faDrive(F, u, v) {
  if (['suctioncups', 'guarddog'].includes(v.ab)) return;
  v.vy += (v.side ? -1 : 1) * 190; v.b = {};
  if (faBench(F, v.side).some((w) => w.where === 'bench') && faOn(F, v.side).length > 0 && F.t - (v.driven || -9) > 6) { v.driven = F.t; faSend(F, v); }
}
const faBackOff = (F, u) => { const v = faNear(F, u) || { x: 97, y: F.h / 2 }, d = faDist(u, v) || 1; u.vx += ((u.x - v.x) / d) * 150; u.vy += ((u.y - v.y) / d) * 150; faSay(F, 'hop', u); };

// the move leaves the user. v may have gone in the meantime
function faGo(F, u, m, v) {
  const foes = faOn(F, 1 - u.side), at = v && v.hp > 0 && v.where !== 'bench' && !v.hid ? v : faNear(F, u), S = (o) => F.shots.push({ u, m, t: 0, ...o });
  m.n = (m.n || 0) + 1;
  if (m.c === 1 && (m.s === 'o' || m.s === 'i' || !at)) {
    // on itself, on friends, on everybody
    if (m.u) { const l = m.s === 'i' && m.id !== 336 ? [faFriend(F, u, (q) => faStat(F, q, 'atk')) || u] : m.id === 336 ? faOn(F, u.side) : [u]; for (const w of l) faBoost(F, w, m.u[0], u); }
    if (m.hl) { if (m.id === 816) for (const w of faOn(F, u.side)) faHeal(F, w, w.max * 0.18); else faHeal(F, u, u.max * m.hl * 0.6 * (['235', '234', '236'].includes(String(m.id)) ? (F.sky === 'sun' ? 1.3 : F.sky ? 0.6 : 1) : 1)); }
    if (m.w) faSky(F, m.w, u);
    if (m.te) faTurf(F, m.te, u);
    if (m.sc) faSide(F, u, m);
    if (FA_DO[m.x]) FA_DO[m.x](F, u, m, at);
    if (m.sd) faHurt(F, u, u.hp, null, {});
    faSay(F, 'self', u, m);
    return;
  }
  if (m.sc && m.c === 1) { faSide(F, u, m); return; }
  if (!at) return;
  if (m.sd) { S({ s: 'w', x: u.x, y: u.y, life: 0.6, R: 74, hit: new Set(), boom: 1 }); const h = u.hp; F.later.push([0.12, () => faHurt(F, u, h, null, {})]); return; }
  if ('wqn'.includes(m.s) || (m.s === 'a' && m.al)) { S({ s: m.s === 'a' ? 'n' : m.s, x: u.x, y: u.y, life: 0.62, R: m.reach + 14, hit: new Set(), one: m.c === 1 && !m.al ? at : m.s === 'n' && !m.al ? at : null }); return; }
  if (m.s === 'c') { S({ s: 'c', x: u.x, y: u.y, a: Math.atan2(at.y - u.y, at.x - u.x), life: 0.62, R: m.reach + 20, hit: new Set() }); return; }
  if (m.s === 't' || m.s === 'd') {
    const n = m.h ? (faAb(F, u) === 'skilllink' || u.it === 'loadeddice' ? m.h[1] : m.h[0] + Math.floor(Math.random() * (m.h[1] - m.h[0] + 1))) : m.x === 'rampage' ? 3 : 1, mid = m.h ? (faAb(F, u) === 'skilllink' || u.it === 'loadeddice' ? m.h[1] : (m.h[0] + m.h[1]) / 2) : 1;
    if (m.s === 'd' || m.va) { S({ s: 'd', v: at, x: u.x, y: u.y, life: 0.3, k: 1 / mid, n }); return; }
    for (let i = 0; i < n; i++) S({ s: 't', v: at, x: at.x, y: at.y, t: -i * (m.x === 'rampage' ? 0.3 : 0.13), life: 0.01, k: 1 / mid, k2: i, wide: m.x === 'rampage' });
    if (m.x === 'rampage') F.later.push([1.1, () => { if (u.hp > 0 && u.where === 'field') faConfuse(F, u, null); }]);
    return;
  }
  const rock = 'bkmjler'.includes(m.s) && F.rocks && faBlock(F, u, at), to = rock || at;
  if (m.s === 'l' || m.s === 'm' || m.s === 'j') { S({ s: m.s, v: rock ? null : at, rock, x: u.x, y: u.y, x1: to.x, y1: to.y, at: m.s === 'l' ? 0.07 : 0.22, life: m.s === 'l' ? 0.36 : 0.56 }); return; }
  if (m.s === 'g') { S({ s: 'g', v: at, x: u.x, y: u.y, at: 0.3, life: 0.85 }); return; }
  if (m.s === 'y' || m.s === 'a') { S({ s: m.s, v: at, x: at.x, y: at.y, at: 0.26, life: 0.7 }); return; }
  if ('fpvu'.includes(m.s)) { S({ s: m.s, v: at, x: at.x, y: at.y, at: { f: 0.5, p: 0.36, v: 0.36, u: 0.3 }[m.s], life: { f: 0.8, p: 0.8, v: 0.95, u: 0.9 }[m.s], R: { f: 24, p: 21, v: 24, u: 20 }[m.s], one: m.s === 'u' ? at : null }); return; }
  // balls and other things in the air; several small ones share the damage
  const real = m.h ? (faAb(F, u) === 'skilllink' || u.it === 'loadeddice' ? m.h[1] : m.h[0] + Math.floor(Math.random() * (m.h[1] - m.h[0] + 1))) : 0, n = real || { r: 3, k: 3, e: 2 }[m.s] || 1, k = m.h ? 1 / ((m.h[0] + m.h[1]) / 2) : 1 / n;
  for (let i = 0; i < n; i++) S({ s: m.s, v: at, x: u.x, y: u.y - 8, t: -i * 0.09, life: 2, V: { e: 190, k: 175, r: 150 }[m.s] || (m.sig ? 155 : 140), k, k2: i, off: n > 1 ? (i - (n - 1) / 2) * 0.22 : 0 });
}
function faSide(F, u, m) {
  const mine = ['reflect', 'lightscreen', 'auroraveil', 'tailwind', 'safeguard', 'mist', 'luckychant'].includes(m.sc), side = mine ? u.side : 1 - u.side, s = F.sc[side];
  if (m.sc === 'spikes') s.spikes = Math.min(3, (s.spikes || 0) + 1); else s[m.sc] = mine ? (m.sc === 'tailwind' ? 11 : u.it === 'lightclay' ? 22 : 14) : 1;
  faSay(F, 'side', u, { k: m.sc, side });
}
function faShots(F, dt) {
  for (const s of F.shots) {
    const was = s.t; s.t += dt;
    if (s.t < 0) continue;
    const foes = faOn(F, 1 - s.u.side);
    if (s.s === 't') {
      if (s.u.hp > 0) { if (s.wide) { let hit = 0; for (const v of foes) if (faDist(s.u, v) < 30 + v.r) { faLand(F, s.u, s.m, v, s.k * (hit++ ? 0.6 : 1), { k2: s.k2 }); } } else if (faDist(s.u, s.v) < s.m.reach + s.u.r + s.v.r + 12) faLand(F, s.u, s.m, s.v, s.k, { k2: s.k2 }); }
      s.end = 1; continue;
    }
    if (s.s === 'd') {
      // the user itself is the shot
      const { u, v } = s, d = faDist(u, v), gap = u.r + v.r + 3;
      if (u.hp <= 0 || v.hp <= 0 || v.where === 'bench') { s.end = 1; u.dash = 0; continue; }
      if (d > gap && s.t < s.life) { const q = Math.min(1, (260 * dt) / d); u.x += (v.x - u.x) * q; u.y += (v.y - u.y) * q; u.dash = 1; u.vx = u.vy = 0; faFace(u, v.x - u.x, v.y - u.y); continue; }
      u.dash = 0; s.end = 1;
      if (d < gap + 14) for (let i = 0; i < s.n; i++) { if (i) F.shots.push({ s: 't', u, m: s.m, v, x: v.x, y: v.y, t: -i * 0.13, life: 0.01, k: s.k, k2: i }); else faLand(F, u, s.m, v, s.k); }
      if (s.m.ou && u.hp > 0) faBackOff(F, u);
      continue;
    }
    if (s.hit) {
      const R = (s.t / s.life) * s.R;
      for (const v of foes) {
        if (s.hit.has(v) || (s.one && s.one !== v)) continue;
        let in_;
        if (s.s === 'c') { const dx = v.x - s.x, dy = v.y - s.y, f = dx * Math.cos(s.a) + dy * Math.sin(s.a), q = Math.abs(-dx * Math.sin(s.a) + dy * Math.cos(s.a)); in_ = f > -6 && f < R && q < 38 + v.r; } else in_ = Math.hypot(v.x - s.x, (v.y - s.y) * 1.3) < R + v.r;
        if (in_) { s.hit.add(v); faLand(F, s.u, s.m, v, s.one ? 1 : 0.8, { from: s, k2: s.hit.size - 1 }); }
      }
      if (F.rocks && s.s === 'q') for (const r of F.rocks) if (!(r.fall > 0) && Math.hypot(r.x - s.x, r.y - s.y) < R && !s.hit.has(r)) { s.hit.add(r); faCrack(F, r, 2); }
    } else if (s.at != null) {
      if (s.v && s.v.hp > 0 && !s.R && s.s !== 'y' && s.s !== 'a') { s.x1 = s.v.x; s.y1 = s.v.y; }
      if (was < s.at && s.t >= s.at) {
        if (s.rock) faCrack(F, s.rock, 1);
        else if (s.R) { let n = 0; for (const v of foes) if ((!s.one || s.one === v) && Math.hypot(v.x - s.x, (v.y - s.y) * 1.3) < s.R + v.r * 0.6) { faLand(F, s.u, s.m, v, n++ ? 0.75 : 1, { k2: n - 1 }); } if (!n && s.v && s.v.hp > 0) faSay(F, 'miss', s.v); }
        else faLand(F, s.u, s.m, s.v);
      }
    } else {
      const v = s.v;
      if (v.hp <= 0 || v.where === 'bench' || v.hid) { s.end = 1; continue; }
      const w = (v.where === 'leaving' ? [...foes, v] : foes).find((q) => !q.hid && Math.hypot(q.x - s.x, q.y - 8 - s.y) < q.r + (q === v ? 4 : 0));
      if (w) { faLand(F, s.u, s.m, w, s.k, { from: { x: s.x, y: s.y + 8 }, k2: s.k2 }); s.end = 1; if (s.m.ou && !s.k2) faBackOff(F, s.u); continue; }
      const r = F.rocks && F.rocks.find((q) => !(q.fall > 0) && Math.hypot(q.x - s.x, q.y - 6 - s.y) < q.r * 0.8);
      if (r && s.t > 0.05) { faCrack(F, r, s.k > 0.6 ? 1 : 0.4); s.end = 1; continue; }
      s.a = Math.atan2(v.y - 8 - s.y, v.x - s.x) + (s.off || 0) * Math.max(0, 1 - s.t * 2.4);
      const slow = F.wind ? 1 + 0.35 * (s.u.side ? -F.wind : F.wind) : 1;
      s.x += Math.cos(s.a) * s.V * slow * dt; s.y += Math.sin(s.a) * s.V * slow * dt;
    }
    if (s.t > s.life) s.end = 1;
  }
  F.shots = F.shots.filter((s) => !s.end);
}

/* ---- coming and going ---- */
// in through a ball: it flies in from the edge, opens, and somebody is there
function faSend2(F, u, x, y) {
  u.where = 'ball'; u.ballT = 0.5; u.x = faClamp(x == null ? 97 + (Math.random() - 0.5) * 90 : x, 28, 167); u.y = y == null ? F.h * (u.side ? 0.33 : 0.72) : y;
  u.vx = u.vy = 0; u.target = null; u.cast = null; u.gcd = 0.35; u.b = {}; u.vol = {}; u.hid = ''; u.dir = u.side ? 0 : 4; u.dash = 0;
  for (const m of u.m) { m.n = 0; m.cd = Math.min(m.cd, 1); }
  if (u.sigm) u.sigm.cd = Math.min(u.sigm.cd, 3);
  faSay(F, 'ball', u);
}
// off the field, on their own feet
function faSend(F, u) { u.where = 'leaving'; u.target = null; if (F.big && F.big.u === u) F.big = null; u.cast = null; u.hid = ''; u.vol.root = 0; faSee(F); faSay(F, 'recall', u); }
// who comes next: whom the player named, else the healthiest; foes in the order of their trainer, the best one last
function faNext(F, side) {
  const l = faBench(F, side).filter((u) => u.where === 'bench' && F.t - u.back > 1.2);
  if (side) return l[0] || null;
  if (F.next) { const u = F.next; if (u.hp <= 0 || u.where === 'field' || u.where === 'ball') F.next = null; else return u.where === 'bench' ? u : null; }
  return l.filter((u) => !u.rest).sort((a, b) => b.hp / b.max - a.hp / a.max)[0] || (faOn(F, 0).length ? null : l[0] || null);
}
function faFill(F) {
  for (const side of [0, 1]) {
    // whoever is on the way out can turn round when nobody else is left
    const n = faTaken(F, side);
    if (!n && !faBench(F, side).length) continue;
    if (!n) { const w = F.units.find((u) => u.side === side && u.hp > 0 && u.where === 'leaving'); if (w && !faNext(F, side)) { w.where = 'field'; faSee(F); continue; } }
    if (n >= F.max[side] || F.t < F.fillAt[side]) continue;
    const u = faNext(F, side);
    if (!u) continue;
    u.rest = 0;
    if (!side && F.next === u) F.next = null;
    const gap = u.back > 0 && F.t - u.back < 3 ? u.x : null;
    faSend2(F, u, gap);
    F.fillAt[side] = F.t + 0.35;
  }
}
// Mega Evolution: whoever holds the stone changes when it matters, once per side
function faMega(F, u) {
  const q = u.mega;
  if (!q || F.megaed[u.side]) return;
  F.megaed[u.side] = 1; u.mega = null;
  Object.assign(u, { pid: q.pid, t: q.t.slice(), ab: q.ab, abName: q.abName, wd: q.wd, ht: q.ht, kg: q.kg, st: '', stT: 0 });
  for (const k in u.s) u.s[k] = q.s[k];
  u.spe = q.s.spe; u.r = (6 + u.wd * 0.17) * Math.sqrt(u.big); F.memo = [];
  faSig(F, u);
  faSay(F, 'mega', u);
}
// the only one left does not give up
function faLast(F) {
  for (const side of [0, 1]) {
    // the one before has to be down for a moment, and nobody may be in the middle of something big
    if (F.lone[side] || F.big || F.t < F.fillAt[side] - 0.15) continue;
    const all = F.units.filter((u) => u.side === side), l = all.filter((u) => u.hp > 0);
    if (all.length > 1 && l.length === 1 && l[0].where === 'field' && F.max[side] > 1 && F.max[side] < 5) { F.lone[side] = l[0]; faMega(F, l[0]); faSay(F, 'lone', l[0]); if (F.sigs[side]) { F.bigOf[side] = Math.min(F.bigOf[side], F.t + 1); if (l[0].sigm) l[0].sigm.cd = Math.min(l[0].sigm.cd, 1); } }
  }
}
// a trainer who thinks calls back who is in trouble, now and then
function faCoach(F) {
  if (!F.smart || F.t < (F.coachAt || 5)) return;
  F.coachAt = F.t + 1.5;
  if (!F.units.some((u) => u.side && u.hp > 0 && u.where === 'bench')) return;
  const u = faOn(F, 1).filter((w) => w.hp < w.max * 0.45 && w.hp > w.max * 0.08 && !w.cast && F.t - w.inAt > 5 && w.target && faShy(F, w, w.target)).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
  if (u && Math.random() < 0.6) { F.coachAt = F.t + 9; faSend(F, u); F.fillAt[1] = F.t + 0.4; }
}

/* ---- one step ---- */
const FA_DUR = ['conf', 'root', 'grip', 'taunt', 'shield', 'charm', 'aim', 'rise', 'ring', 'help', 'volt', 'bond', 'yawn', 'perish', 'curse', 'seed', 'wish', 'heal', 'down'];
function faStep(F, dt) {
  if (F.over) { F.t += dt; faShots(F, dt); return; }
  F.t += dt;
  F.later = (F.later || []).filter((x) => { x[0] -= dt; if (x[0] <= 0) x[1](); return x[0] > 0; });
  if (F.sky && (F.skyT -= dt) <= 0) { F.sky = ''; faSay(F, 'sky', null, ''); }
  if (F.turf && (F.turfT -= dt) <= 0) { F.turf = ''; faSay(F, 'turf', null, ''); }
  if (F.trick > 0) F.trick = Math.max(0, F.trick - dt);
  if (F.grav > 0) F.grav = Math.max(0, F.grav - dt);
  for (const s of F.sc) for (const k of ['reflect', 'lightscreen', 'auroraveil', 'tailwind', 'safeguard', 'mist', 'luckychant']) if (s[k] && (s[k] -= dt) <= 0) delete s[k];
  if (F.big && F.t > F.big.end) F.big = null;
  const H = FA_HALL[F.hall];
  if (H && H.step) H.step(F, dt);
  faCoach(F); faFill(F); faSee(F); faLast(F);
  for (const u of F.live[1]) if (u.mega && !F.big && u.hp < u.max * 0.6 && F.t - u.inAt > 1.5) faMega(F, u);
  for (const u of F.units) { if (u.hp > 0 && u.where !== 'bench') faLive(F, u, dt, H); else if (u.where === 'gone') u.flash = 0; }
  faShots(F, dt);
  const left = [0, 1].map((s) => F.units.some((u) => u.side === s && u.hp > 0));
  if (!left[1] || !left[0]) { F.over = left[0] ? 'won' : left[1] ? 'lost' : 'won'; F.big = null; faSay(F, 'over', null, F.over); }
}
function faQuick(F, u, H) {
  if (u.qAt > F.t - 0.25) return u.q;
  u.qAt = F.t;
  let k = faStat(F, u, 'spe') / F.mid;
  if (F.trick || F.turned) k = Math.pow(1 / Math.max(0.05, k), 1.5); else if (H && H.wild) k = Math.pow(k, 1.4);
  u.q = faClamp(Math.sqrt(k), 0.62, 1.55);
  if (H && H.quick) u.q *= H.quick(F, u);
  if (F.lone[u.side] === u) u.q *= 1.06;
  return u.q;
}
function faLive(F, u, dt, H) {
  const q = faQuick(F, u, H);
  u.flash = Math.max(0, u.flash - dt); u.stun = Math.max(0, u.stun - dt); u.gcd -= dt; u.think -= dt;
  for (const m of u.m) if (m.cd > 0) m.cd -= dt;
  if (u.sigm && u.sigm.cd > 0) u.sigm.cd -= dt;
  if (u.last && u.last.cd > 0) u.last.cd -= dt;
  if (u.where === 'ball') { u.ballT -= dt; if (u.ballT > 0) return; u.where = 'field'; u.inAt = F.t; u.used = 1; F.used.add(u.id); faSee(F); faSay(F, 'in', u); faHello(F, u); if (u.hp <= 0) return; }
  // after a while everybody is at the end of their strength
  if (F.t > F.tired && (u.tired = (u.tired || 0) + dt) > 1) { u.tired = 0; faHurt(F, u, u.max * 0.015 * (1 + (F.t - F.tired) / 12), null, { q: 1 }); if (u.hp <= 0) return; }
  for (const k of FA_DUR) if (u.vol[k] > 0) {
    u.vol[k] -= dt;
    if (u.vol[k] > 0) continue;
    u.vol[k] = 0;
    if (k === 'yawn') faAil(F, u, 'slp', null);
    if (k === 'perish') faHurt(F, u, u.max * 0.3, null, {});
    if (k === 'wish') faHeal(F, u, u.max * 0.3);
    if (k === 'shield') u.spiky = '';
  }
  // illness, and everything else that comes with time
  if (u.st) {
    u.stT -= dt; u.tick += dt;
    if ((u.st === 'brn' || u.st === 'psn') && u.tick > 1.4) { u.tick = 0; if (u.st === 'psn' && u.ab === 'poisonheal') faHeal(F, u, u.max / 20, 2); else if (u.ab !== 'magicguard') faHurt(F, u, Math.max(1, u.max / (u.bad ? 19 : 25)), null, { st: u.st, q: 1 }); }
    if (u.stT <= 0) { u.st = ''; u.bad = 0; }
    if (u.hp <= 0) return;
  }
  if (u.vol.seed || u.vol.curse || u.vol.grip || u.vol.ring) { u.pin = (u.pin || 0) + dt; if (u.pin > 1.4) { u.pin = 0; if (u.vol.seed && u.ab !== 'magicguard') { const d = faHurt(F, u, u.max / 26, null, { m: { t: 12 }, q: 1 }); if (u.sower && u.sower.hp > 0) faHeal(F, u.sower, d, 3); } if (u.vol.curse) faHurt(F, u, u.max / 16, null, { m: { t: 8 }, q: 1 }); if (u.vol.grip) faHurt(F, u, u.max / 26, null, { q: 1 }); if (u.vol.ring) faHeal(F, u, u.max / 26, 2); if (u.hp <= 0) return; } }
  if (u.where === 'field' && (u.turn -= dt) <= 0) { u.turn = 3; faTurn(F, u); if (u.hp <= 0) return; }

  let ax = 0, ay = 0, V = 34 * q * (u.st === 'par' ? 0.7 : 1);
  const asleep = u.st === 'slp' || u.st === 'frz';
  if (u.where === 'leaving') {
    const gy = u.side ? F.h * 0.12 : F.h + 16, d = Math.abs(gy - u.y);
    ay = Math.sign(gy - u.y); V = Math.max(34, V) * (u.ab === 'runaway' ? 2.6 : 1.9) * (asleep ? 0.45 : 1);
    if (d < 9) { u.where = 'bench'; u.back = F.t; u.cast = null; if (u.st !== 'slp') u.st = u.st; faDepart(F, u); u.b = {}; u.vol = {}; faSay(F, 'out', u); return; }
  } else if (u.cast) faCast(F, u, dt);
  else if (!asleep && !u.stun) {
    if (u.think <= 0 || !u.target || u.target.hp <= 0 || u.target.where !== 'field') { u.think = 0.35; u.target = faChoose(F, u); }
    const v = u.target;
    if (u.vol.conf > 0) { const a = Math.sin(F.t * 2.1 + u.n * 3) * 3.14; ax += Math.cos(a) * 1.2; ay += Math.sin(a) * 1.2; }
    if (v) {
      const m = faPick(F, u, v), shy = faShy(F, u, v), d = faDist(u, v), melee = m && (m.s === 't' || (m.s === 'd')), reach = m ? m.reach + (melee ? u.r + v.r : 0) : 60;
      if (m && m.cd <= 0 && u.gcd <= 0 && (d < reach || m.s === 'o' || m.s === 'i')) faStart(F, u, m, v, q);
      else {
        const far = m && m.s !== 't' && m.c !== 1, want = far ? reach * (shy ? 0.94 : m.s === 'd' ? 0.8 : 0.72) : reach * 0.8, dx = (v.x - u.x) / (d || 1), dy = (v.y - u.y) / (d || 1);
        if (d > want) { ax += dx; ay += dy; } else if (far && m.s !== 'd' && d < want * (shy ? 0.9 : 0.55)) { ax -= dx * 0.7; ay -= dy * 0.7; } else { const w = u.i % 2 ? 1 : -1; ax += -dy * 0.35 * w; ay += dx * 0.35 * w; }
        if (F.rocks && far && faBlock(F, u, v)) { const w = u.i % 2 ? 1 : -1; ax += -dy * 0.9 * w; ay += dx * 0.9 * w; }
      }
      // behind a friend who does better against it
      if (shy) { let w = null, wd = 1e9; for (const x of faOn(F, u.side)) if (x !== u && !faShy(F, x, v)) { const D = faDist(u, x); if (D < wd) { wd = D; w = x; } } if (w) { const L = faDist(w, v) || 1, gx = w.x + ((w.x - v.x) / L) * 25, gy = w.y + ((w.y - v.y) / L) * 25, G = Math.hypot(gx - u.x, gy - u.y); if (G > 6) { ax += ((gx - u.x) / G) * 1.25; ay += ((gy - u.y) / G) * 1.25; } } }
      // away from those who are bad for me
      for (const w of faOn(F, 1 - u.side)) { const D = faDist(u, w), far = w === v ? 96 : 74; if (D > far) continue; const bad = (faBest(F, w, u) / u.max) * (0.5 / F.dm); if (bad < 0.34 || (w === v && (faBest(F, u, w) / w.max) * (0.5 / F.dm) > bad * 0.8)) continue; const k = (1 - D / far) * 1.5 * Math.min(1.3, bad * 2); ax -= ((w.x - u.x) / (D || 1)) * k; ay -= ((w.y - u.y) / (D || 1)) * k; }
    }
    if (H && H.steer) { const s = H.steer(F, u); if (s) { ax += s[0]; ay += s[1]; } }
  }
  if (u.where === 'field') { const m = 26, top = F.h * FA_TOP; ax += Math.max(0, (14 + m - u.x) / m) - Math.max(0, (u.x - 181 + m) / m); ay += ((F.h * 0.54 - u.y) / F.h) * 0.7 + Math.max(0, (top + m - u.y) / m) - Math.max(0, (u.y - F.h * FA_LOW + m) / m); }
  // room for everybody
  for (const w of F.units) if (w !== u && w.hp > 0 && (w.where === 'field' || w.where === 'leaving') && !u.dash) { const D = Math.hypot(u.x - w.x, (u.y - w.y) * 1.3), R = u.r + w.r + 7; if (D < R) { const k = ((R - D) / R) * 2.2; ax += ((u.x - w.x) / (D || 1)) * k; ay += ((u.y - w.y) / (D || 1)) * k; } }
  if (F.rocks) for (const r of F.rocks) if (!(r.fall > 0)) { const D = Math.hypot(u.x - r.x, u.y - r.y), R = u.r * 0.6 + r.r; if (D < R) { const k = R - D + 0.1; u.x += ((u.x - r.x) / (D || 1)) * k; u.y += ((u.y - r.y) / (D || 1)) * k; } }
  const L = Math.hypot(ax, ay), going = L > 0.2 && !u.cast && !(asleep && u.where === 'field') && !(u.vol.root > 0 && u.where === 'field') && !u.stun;
  if (u.vol.root > 0) V *= 0.1;
  const tx = going ? (ax / Math.max(1, L)) * V : 0, ty = going ? (ay / Math.max(1, L)) * V : 0, grip = Math.min(1, dt * (H && H.grip ? H.grip(F, u) : 7));
  u.vx += (tx - u.vx) * grip; u.vy += (ty - u.vy) * grip; u.x += u.vx * dt; u.y += u.vy * dt;
  u.moving = going && Math.hypot(u.vx, u.vy) > 7; u.walk += dt * (u.moving ? Math.hypot(u.vx, u.vy) / 32 : 1);
  if (u.moving && !u.cast) faFace(u, tx, ty, dt);
  if (u.where === 'field') {
    const x = faClamp(u.x, 14, 181), y = faClamp(u.y, F.h * FA_TOP, F.h * FA_LOW);
    if ((x !== u.x || y !== u.y) && H && H.wall) H.wall(F, u);
    if (x !== u.x) u.vx *= -0.35;
    if (y !== u.y) u.vy *= -0.35;
    u.x = x; u.y = y;
  }
}
// a move begins: small ones are quick, the signature takes its time while everybody watches
function faStart(F, u, m, v, q) {
  const long = m.ch && !(m.id === 76 && F.sky === 'sun') && u.it !== 'powerherb' ? 1 : 0, wind = m.sig ? 0.62 : long ? 0.95 : 0, lazy = u.ab === 'truant' ? 2.1 : 1;
  u.cast = { m, v, t: 0, hit: 0.27 + wind, len: 0.52 + wind + (m.re ? 1.1 : 0), sig: m.sig, wind };
  m.cd = (m.wait * (m.sig ? 1.5 : 1) * (m.c === 1 && u.ab === 'prankster' ? 0.6 : 1) * (u.vol.choice === m.id ? 0.55 : 1) + (m.sig ? 3 : 0)) / q * (faOn(F, 1 - u.side).some((w) => w.ab === 'pressure') ? 1.12 : 1);
  u.gcd = ((1.15 + Math.random() * 0.35) / q) * (u.st === 'par' ? 1.4 : 1) * lazy + (m.sig ? 0.5 : 0);
  if (/^choice/.test(faItem(F, u)) && m.c !== 1) u.vol.choice = m.id;
  if (u.it === 'quickclaw' && Math.random() < 0.2) u.gcd *= 0.3;
  faFace(u, v.x - u.x, v.y - u.y);
  if (m.sig) { F.big = { u, m, v, at: F.t, hit: F.t + u.cast.hit, end: F.t + u.cast.hit + 0.75 }; F.bigAt = F.t + 3.4; F.bigOf[u.side] = F.t + 5.4; F.bigOf[1 - u.side] = Math.min(F.bigOf[1 - u.side], F.t + 3.4); faSay(F, 'big', u, m); }
  if (m.va) { u.hid = ''; }
  if (['protean', 'libero'].includes(u.ab) && m.c !== 1 && m.t) u.t = [m.t];
  if (u.it === 'throatspray' && faIs(m, 's') && m.c !== 1) { faEat(F, u); faBoost(F, u, { spa: 1 }, u); }
  if (!m.sig) faSay(F, 'move', u, m);
}
function faCast(F, u, dt) {
  const c = u.cast;
  c.t += dt;
  // out of sight until it strikes
  if (c.m.va && !c.done) { if (c.t > 0.18) u.hid = c.m.va; if (c.t > c.hit - 0.12 && c.v.hp > 0 && c.v.where === 'field') { u.hid = ''; const a = Math.atan2(u.y - c.v.y, u.x - c.v.x), r = u.r + c.v.r + 6; u.x = faClamp(c.v.x + Math.cos(a) * r, 14, 181); u.y = faClamp(c.v.y + Math.sin(a) * r, F.h * FA_TOP, F.h * FA_LOW); } }
  if (c.m.x === 'focus' && !c.done && F.t - u.hitAt < 0.05 && c.t > 0.1) { u.cast = null; if (F.big && F.big.u === u) F.big = null; faSay(F, 'miss', u); return; }
  if (!c.done && c.t >= c.hit) {
    c.done = 1; u.hid = '';
    if (!c.v || c.v.hp <= 0 || c.v.where === 'bench' || c.v.hid) c.v = faNear(F, u) || c.v;
    // confused or in love, things go wrong
    if (u.vol.conf > 0 && Math.random() < 0.3) { faHurt(F, u, u.max * 0.07, null, {}); faSay(F, 'oops', u); } else if (u.vol.charm > 0 && Math.random() < 0.45) faSay(F, 'charm', u);
    else {
      if (c.v) faFace(u, c.v.x - u.x, c.v.y - u.y);
      faGo(F, u, c.m, c.v);
      if (c.m.u && c.m.c !== 1 && Math.random() * 100 < c.m.u[1] * (u.ab === 'serenegrace' ? 2 : 1) && u.ab !== 'sheerforce') faBoost(F, u, c.m.u[0], u);
      if (c.m.x === 'roll') { /* its own count grows in faGo */ } else if (c.m.p > 1) for (const m of u.m) if (m.x === 'roll') m.n = 0;
    }
    if (c.sig) faSay(F, 'bigrel', u, c.m);
  }
  if (u.cast && c.t >= c.len) u.cast = null;
}
// eight directions, as in the pictures: 0 down, then against the clock
function faFace(u, x, y, dt) { if (!x && !y) return; const d = (Math.round((Math.atan2(x, y) / Math.PI) * 4) + 8) % 8; if (dt == null) { u.dir = d; u.trn = 0; } else if (d !== u.dir) { u.trn = (u.trn || 0) + dt; if (u.trn > 0.09) { u.dir = d; u.trn = 0; } } else u.trn = 0; }

/* ---- what the player does ---- */
// somebody of yours on the field runs off, and whoever is healthiest comes instead; alone they rest until you call them
function faRecall(F, u) {
  if (u.side || u.where !== 'field' || F.over) return false;
  const wait = faBench(F, 0).some((w) => w.where === 'bench');
  if (!wait && faOn(F, 0).length < 2) return false;
  u.rest = 1;
  faSend(F, u);
  F.fillAt[0] = Math.max(F.fillAt[0], F.t + 0.45);
  return true;
}
// somebody waiting comes in, for whoever is worst off when there is no room
function faCall(F, u) {
  if (u.side || u.hp <= 0 || F.over || (u.where !== 'bench' && u.where !== 'leaving')) return false;
  if (u.where === 'leaving') { if (faTaken(F, 0) < F.max[0]) { u.where = 'field'; u.rest = 0; faSee(F); return true; } return false; }
  if (F.t - u.back < 1.2) return false;
  F.next = u; u.rest = 0;
  if (faTaken(F, 0) >= F.max[0]) { const w = faOn(F, 0).filter((x) => !(F.big && F.big.u === x)).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (!w) { F.next = null; return false; } w.rest = 0; faSend(F, w); }
  F.fillAt[0] = Math.min(F.fillAt[0], F.t + 0.05);
  return true;
}
const faHurtable = (F, k, u) => F.bag[k] > 0 && !u.side && u.hp > 0 && u.hp < u.max && u.where !== 'gone';
// one thing from the bag at a time: how much of the rest after it is still to come, 1 to 0
const FA_REST = 3, faRests = (F) => Math.max(0, 1 - (F.t - F.usedAt) / FA_REST);
function faUse(F, k, u) {
  if (!faHurtable(F, k, u) || F.over || faRests(F) > 0) return false;
  F.bag[k]--;
  F.usedAt = F.t;
  F.eaten.push(k);
  const n = F.heals[k] * (F.half || 1) * (u.stomach || 1), was = u.hp;
  u.hp = Math.min(u.max, u.hp + n);
  if (k === 'max' || k === 'full') u.st = '';
  faSay(F, 'item', u, { k, d: u.hp - was });
  return true;
}
