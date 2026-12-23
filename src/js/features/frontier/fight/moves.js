/* ---------------- Battle Frontier, the fights: moves ----------------
   What every move does in a real-time fight. Type, power, accuracy and category are those of the region's game (frMove);
   the effects, and how a move travels, come from data/arena-moves.json (tools/battle/arena_moves.mjs, where the letters
   are explained). Moves with a rule of their own are in FA_POW (how strong it is right now), FA_DO (what it does) and
   FA_WANT (how much its user wants it). The design of the fights is in tools/battle/frontier-fights.md. */
let FA_MV = null, FA_MVP = null;
const faNeedMoves = () => FA_MVP || (FA_MVP = getJSON(vq('data/arena-moves.json')).then((d) => { FA_MV = d; }, (e) => { FA_MVP = null; throw e; }));
// how far each shape reaches, in field units (the field is 195 wide)
const FA_REACH = { t: 15, d: 64, b: 98, m: 110, j: 86, l: 100, k: 94, e: 94, r: 112, g: 80, y: 94, f: 94, p: 86, v: 86, w: 54, q: 60, n: 64, c: 90, u: 58, a: 88, o: 999, i: 999 };
// moves whose power the games work out on the spot: what they are worth when nothing is known
const FA_GUESS = { flail: 60, full: 150, light: 60, heavy: 60, slow: 60, fast: 60, boost: 20, luck: 71, back: 1, half: 1, level: 1, equal: 1, gambit: 1, wring: 60, beat: 60 };
const FA_GUESS_ID = { 216: 80, 218: 80, 255: 80, 363: 70, 374: 60, 376: 60, 386: 60, 12: 1, 32: 1, 90: 1, 329: 1, 49: 1, 82: 1, 117: 1 };
const FA_FALLBACK = { id: 165, t: 0, c: 2, p: 40, ac: 0, s: 't', f: 'c', rc: 0.25, reach: 15, wait: 2.2, cd: 0 }; // Struggle

// a move ready for a fight, or null when it has nothing to do there
function faMove(R, id) {
  const o = frMove(R, id), d = FA_MV && FA_MV[id];
  if (!d || !o) return null;
  const m = { ...d, id, t: o.type > 18 ? 1 : o.type || 1, c: o.cat || 1, ac: o.acc || 0, ail: d.a, cd2: d.cd, f: d.f || '' };
  delete m.a;
  m.p = m.c === 1 ? 0 : o.power > 1 ? o.power : FA_GUESS_ID[id] || FA_GUESS[d.x] || 60;
  m.reach = FA_REACH[m.s] || 90;
  // stronger ones need longer before they can be used again
  const worth = m.p * (m.h ? (m.h[0] + m.h[1]) / 2 : 1);
  m.wait = m.c === 1 ? (m.hl ? 14 : m.x === 'shield' ? 7 : 8) : (1.5 + Math.min(worth, 160) / 34) * (m.pr ? 0.72 : 1);
  m.cd = 0; m.n = 0;
  return m;
}
const faIs = (m, f) => m.f.includes(f); // flags: c contact, s sound, p punch, b bite, u pulse, l slicing, w wind, o bullet, d powder, n dance, h healing

/* how strong it is right now; k is the power of the games */
const FA_POW = {
  flail: (F, u) => { const k = u.hp / u.max; return k < 0.05 ? 200 : k < 0.1 ? 150 : k < 0.2 ? 100 : k < 0.35 ? 80 : k < 0.7 ? 40 : 20; },
  full: (F, u) => Math.max(10, (150 * u.hp) / u.max),
  light: (F, u, m, v) => (v.kg >= 200 ? 120 : v.kg >= 100 ? 100 : v.kg >= 50 ? 80 : v.kg >= 25 ? 60 : v.kg >= 10 ? 40 : 20),
  heavy: (F, u, m, v) => { const k = u.kg / Math.max(1, v.kg); return k >= 5 ? 120 : k >= 4 ? 100 : k >= 3 ? 80 : k >= 2 ? 60 : 40; },
  slow: (F, u, m, v) => Math.min(150, 25 * (faStat(F, v, 'spe') / Math.max(1, faStat(F, u, 'spe')))),
  fast: (F, u, m, v) => { const k = faStat(F, u, 'spe') / Math.max(1, faStat(F, v, 'spe')); return k >= 4 ? 150 : k >= 3 ? 120 : k >= 2 ? 80 : k >= 1 ? 60 : 40; },
  boost: (F, u) => 20 + 20 * Object.values(u.b).reduce((a, x) => a + Math.max(0, x), 0),
  facade: (F, u, m) => m.p * (u.st ? 2 : 1), hex: (F, u, m, v) => m.p * (v.st ? 2 : 1), venom: (F, u, m, v) => m.p * (v.st === 'psn' ? 2 : 1), brine: (F, u, m, v) => m.p * (v.hp < v.max / 2 ? 2 : 1),
  acro: (F, u, m) => m.p * (u.it ? 1 : 2), wake: (F, u, m, v) => m.p * (v.st === 'slp' || v.st === 'par' ? 2 : 1), revenge: (F, u, m) => m.p * (F.t - u.hitAt < 1.6 ? 2 : 1),
  pursuit: (F, u, m, v) => m.p * (v.where === 'leaving' ? 2 : 1), knock: (F, u, m, v) => m.p * (v.it && F.gen >= 6 ? 1.5 : 1), wring: (F, u, m, v) => Math.max(20, (110 * v.hp) / v.max),
  roll: (F, u, m) => Math.min(m.p * 4, m.p * (1 + 0.5 * m.n)), fallen: (F, u, m) => Math.min(150, m.p * (1 + (m.p === 50 ? 1 : 0.4) * F.units.filter((q) => q.side === u.side && q.hp <= 0).length)),
  weather: (F, u, m) => m.p * (F.sky ? 2 : 1), snore: (F, u, m) => (u.st === 'slp' ? m.p : 0), dream: (F, u, m, v) => (v.st === 'slp' ? m.p : 0), first: (F, u, m) => (F.t - u.inAt < 3.5 ? m.p : 0), caught: (F, u, m, v) => (v.cast ? m.p : m.p * 0.7),
  rampage: (F, u, m) => m.p * 0.5, luck: () => 71,
};
// damage that asks for no stats at all, in HP
const FA_FLAT = {
  level: (F, u) => u.lv * 1.15, half: (F, u, m, v) => v.hp * 0.62, equal: (F, u, m, v) => Math.max(0, v.hp - u.hp) * 0.7, gambit: (F, u) => u.hp * 2,
  back: (F, u) => (F.t - u.hitAt < 2.4 ? u.took * 1.6 : 0),
};

/* what the others do. u uses m, v is whom it is meant for (or nobody) */
const FA_DO = {
  clear: (F, u, m, v) => { if (m.c === 1) for (const w of [...faOn(F, 0), ...faOn(F, 1)]) w.b = {}; else if (v) v.b = {}; },
  spin: (F, u) => { const s = F.sc[u.side]; for (const k of ['spikes', 'toxicspikes', 'stealthrock', 'stickyweb']) delete s[k]; u.vol.seed = u.vol.root = null; },
  metronome: (F, u) => { const l = F.pool.length ? F.pool : [FA_FALLBACK]; const m = { ...l[Math.floor(Math.random() * l.length)], cd: 0, n: 0 }; faSay(F, 'name', u, m); faGo(F, u, m, faNear(F, u)); },
  copy: (F, u, m, v) => { const l = v && v.m.filter((x) => x.p > 1); if (l && l.length) { const c = { ...l[Math.floor(Math.random() * l.length)], cd: 0 }; faGo(F, u, c, v); } },
  transform: (F, u, m, v) => { if (!v || u.was) return; u.was = { pid: u.pid, t: u.t }; u.pid = v.pid; u.t = v.t; u.shiny = v.shiny; u.wd = v.wd; u.ht = v.ht; u.kg = v.kg; for (const k of ['atk', 'def', 'spa', 'spd', 'spe']) u.s[k] = Math.round((v.s[k] * (u.lv + 8)) / (v.lv + 8)); u.m = v.m.map((x) => ({ ...x, cd: 0.6, n: 0 })); u.ab = v.ab; faSig(F, u); faSay(F, 'morph', u); },
  splash: (F, u) => faSay(F, 'splash', u),
  rest: (F, u) => { if (u.st === 'slp') return; u.st = ''; faHeal(F, u, u.max * 0.8, 1); faAil(F, u, 'slp', u, 1); },
  sub: (F, u) => { const n = u.max * 0.22; if (u.vol.sub || u.hp <= n + 1) return; faHurt(F, u, n, null, { q: 1 }); u.vol.sub = n * 1.1; faSay(F, 'sub', u); },
  root: (F, u, m, v) => { if (v) v.vol.root = Math.max(v.vol.root || 0, 3.2); },
  curse: (F, u, m, v) => { if (!u.t.includes(8)) faBoost(F, u, { atk: 1, def: 1, spe: -1 }, u); else if (v && !v.vol.curse) { faHurt(F, u, u.max * 0.2, null, { q: 1 }); v.vol.curse = 8; faSay(F, 'curse', v); } },
  nightmare: (F, u, m, v) => { if (v && v.st === 'slp') v.vol.curse = 5; },
  shield: (F, u, m) => { u.vol.shield = 1.5; u.spiky = m.id === 596 ? 'hurt' : m.id === 661 ? 'psn' : m.id === 908 ? 'brn' : m.id === 588 ? 'atk' : ''; faSay(F, 'shield', u); },
  drum: (F, u) => { if (u.hp > u.max * 0.55) { faHurt(F, u, u.max * 0.4, null, { q: 1 }); faBoost(F, u, { atk: 6 }, u); } },
  bond: (F, u) => { u.vol.bond = 4; faSay(F, 'curse', u); },
  perish: (F, u) => { for (const w of [...faOn(F, 0), ...faOn(F, 1)]) if (w.ab !== 'soundproof') w.vol.perish = 9; },
  aim: (F, u) => { u.vol.aim = 8; faSay(F, 'boost', u, 1); },
  charm: (F, u, m, v) => { if (v && !['oblivious', 'aromaveil'].includes(v.ab)) { v.vol.charm = 4; faSay(F, 'charm', v); } },
  talk: (F, u) => { if (u.st !== 'slp') return; const l = u.m.filter((x) => x.p > 1); if (l.length) faGo(F, u, l[Math.floor(Math.random() * l.length)], faNear(F, u)); },
  cure: (F, u) => { for (const w of faOn(F, u.side)) if (w.st) { w.st = ''; faSay(F, 'fresh', w); } },
  split: (F, u, m, v) => { if (!v) return; const n = (u.hp + v.hp) / 2, d = v.hp - Math.min(v.hp, n); if (n > u.hp) { faHeal(F, u, Math.min(n, u.max) - u.hp, 1); faHurt(F, v, d * 0.7, u, { q: 1 }); } },
  away: (F, u) => faBackOff(F, u),
  slowdown: (F, u, m, v) => { if (v) { for (const x of v.m) x.cd += 2.6; faSay(F, 'boost', v, -1); } },
  taunt: (F, u, m, v) => { if (v) { v.target = u; v.vol.taunt = 4; v.lure = u; faSay(F, 'taunt', v); } },
  follow: (F, u) => { for (const w of faOn(F, 1 - u.side)) { w.vol.taunt = 4; w.lure = u; w.target = u; } faSay(F, 'taunt', u); },
  charge: (F, u) => { u.vol.volt = 8; }, help: (F, u) => { const w = faFriend(F, u, (q) => faStat(F, q, 'atk') + faStat(F, q, 'spa')); if (w) { w.vol.help = 6; faSay(F, 'boost', w, 1); } },
  swapitem: (F, u, m, v) => { if (v && v.it && !u.it) { u.it = v.it; v.it = ''; } else if (v) v.it = ''; },
  wish: (F, u) => { const w = faFriend(F, u, (q) => -q.hp / q.max, 1) || u; w.vol.wish = 3; faSay(F, 'wish', w); },
  ring: (F, u) => { u.vol.ring = 16; }, yawn: (F, u, m, v) => { if (v && !v.st) v.vol.yawn = 2.6; }, gravity: (F) => { F.grav = 10; },
  wishlast: (F, u) => { const l = F.units.filter((q) => q.side === u.side && q !== u && q.hp > 0).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (l) { faHeal(F, l, l.max * 0.7, 1); l.st = ''; } faHurt(F, u, u.hp, null, {}); },
  acupressure: (F, u) => faBoost(F, u, { [['atk', 'def', 'spa', 'spd', 'spe'][Math.floor(Math.random() * 5)]]: 2 }, u),
  shift: (F, u, m, v) => { if (v && u.st && !v.st) { faAil(F, v, u.st, u, 1); u.st = ''; } }, rise: (F, u) => { u.vol.rise = 12; }, trick: (F) => { F.trick = F.trick ? 0 : 11; faSay(F, 'trick', null, !!F.trick); },
  psychup: (F, u, m, v) => { if (v) u.b = { ...v.b }; }, flip: (F, u, m, v) => { if (v) for (const k in v.b) v.b[k] = -v.b[k]; }, heart: (F, u, m, v) => { if (v) [u.b, v.b] = [v.b, u.b]; },
  heal: (F, u) => { const w = faFriend(F, u, (q) => -q.hp / q.max, 1); if (w) faHeal(F, w, w.max * 0.32); },
  sapheal: (F, u, m, v) => { if (v) { faHeal(F, u, Math.min(u.max * 0.4, faStat(F, v, 'atk'))); faBoost(F, v, { atk: -1 }, u); } },
  soak: (F, u, m, v) => { if (v) v.t = [11]; }, magic: (F, u, m, v) => { if (v) v.t = [14]; }, convert: (F, u) => { const x = u.m.find((q) => q.p > 1); if (x) u.t = [x.t]; },
  leech: (F, u, m, v) => { if (v && !v.t.includes(12) && !v.vol.seed) { v.vol.seed = 9; v.sower = u; faSay(F, 'seed', v); } },
  noretreat: (F, u) => faBoost(F, u, { atk: 1, def: 1, spa: 1, spd: 1, spe: 1 }, u),
  knock: (F, u, m, v) => { if (v.it && v.ab !== 'stickyhold') v.it = ''; }, thief: (F, u, m, v) => { if (v.it && !u.it && v.ab !== 'stickyhold') { u.it = v.it; v.it = ''; } },
};
/* how much somebody wants to use a move that does no damage: 0 never, 0.3 now and then, 1 before anything else */
const FA_WANT = {
  metronome: () => 0.5, copy: (F, u, m, v) => (v.m.some((x) => x.p > 1) ? 0.4 : 0), transform: (F, u) => (u.was ? 0 : 3), splash: (F, u, m) => (u.m.some((x) => x.p > 1) ? 0.12 : 0.3),
  rest: (F, u) => (u.hp < u.max * 0.35 && u.st !== 'slp' ? 1.2 : 0), sub: (F, u) => (!u.vol.sub && u.hp > u.max * 0.6 ? 0.35 : 0), root: (F, u, m, v) => (v.vol.root ? 0 : 0.2),
  curse: (F, u, m, v) => (u.t.includes(8) ? (v.vol.curse || u.hp < u.max * 0.5 ? 0 : 0.4) : m.n < 2 ? 0.35 : 0), nightmare: (F, u, m, v) => (v.st === 'slp' && !v.vol.curse ? 0.8 : 0),
  // holding something up only makes sense when something is coming
  shield: (F, u) => (faOn(F, 1 - u.side).some((w) => w.cast && w.cast.v === u && !w.cast.done && w.cast.m.p > 60 && faMean(F, w, w.cast.m, u) > u.max * 0.16) ? 4 : 0),
  drum: (F, u) => (u.hp > u.max * 0.8 && !(u.b.atk > 2) ? 0.5 : 0), bond: (F, u) => (u.hp < u.max * 0.25 ? 1 : 0), perish: (F, u, m) => (m.n ? 0 : 0.2), aim: (F, u) => (u.vol.aim ? 0 : 0.3), charm: (F, u, m, v) => (v.vol.charm ? 0 : 0.4),
  talk: (F, u) => (u.st === 'slp' ? 3 : 0), cure: (F, u) => (faOn(F, u.side).some((w) => w.st) ? 0.8 : 0), split: (F, u, m, v) => (v.hp > u.hp * 1.6 ? 0.9 : 0), away: (F, u) => (faNear(F, u, 34) && u.hp < u.max * 0.5 ? 0.8 : 0),
  slowdown: () => 0.22, taunt: (F, u, m, v) => (v.vol.taunt || u.hp < u.max * 0.5 ? 0 : 0.3), follow: (F, u) => (u.hp > u.max * 0.6 ? 0.35 : 0), charge: (F, u) => (u.vol.volt ? 0 : 0.35), help: (F, u) => (faOn(F, u.side).length > 1 ? 0.4 : 0),
  swapitem: (F, u, m, v) => (v.it ? 0.3 : 0), wish: (F, u) => (faOn(F, u.side).some((w) => w.hp < w.max * 0.6) ? 0.8 : 0), ring: (F, u) => (u.vol.ring ? 0 : 0.35), yawn: (F, u, m, v) => (v.st || v.vol.yawn ? 0 : 0.45), gravity: (F, u, m) => (F.grav || m.n ? 0 : 0.2),
  wishlast: (F, u) => (u.hp < u.max * 0.2 && F.units.some((q) => q.side === u.side && q !== u && q.hp > 0 && q.hp < q.max * 0.6) ? 1 : 0), acupressure: (F, u, m) => (m.n < 3 ? 0.35 : 0), shift: (F, u, m, v) => (u.st && !v.st ? 0.9 : 0),
  rise: (F, u, m) => (m.n || u.t.includes(3) ? 0 : 0.2), trick: (F, u, m) => (!F.trick && !m.n && faStat(F, u, 'spe') < F.mid ? 0.6 : 0), psychup: (F, u, m, v) => (Object.values(v.b).some((x) => x > 1) ? 0.6 : 0), flip: (F, u, m, v) => (Object.values(v.b).some((x) => x > 1) ? 0.7 : 0),
  heart: (F, u, m, v) => (Object.values(v.b).some((x) => x > 1) ? 0.6 : 0), heal: (F, u) => (faOn(F, u.side).some((w) => w !== u && w.hp < w.max * 0.55) ? 1 : 0), sapheal: (F, u) => (u.hp < u.max * 0.6 ? 1 : 0.2), soak: (F, u, m) => (m.n ? 0 : 0.15), magic: (F, u, m) => (m.n ? 0 : 0.15), convert: () => 0,
  leech: (F, u, m, v) => (v.vol.seed || v.t.includes(12) ? 0 : 0.6), clear: (F, u) => (faOn(F, 1 - u.side).some((w) => Object.values(w.b).some((x) => x > 1)) ? 0.8 : 0), spin: (F, u) => (Object.keys(F.sc[u.side]).some((k) => /spike|rock|web/.test(k)) ? 0.6 : 0), noretreat: (F, u, m) => (m.n ? 0 : 0.8),
};
