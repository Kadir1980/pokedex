/* ---------------- team builder ---------------- */
// Teams belong to one game; each member keeps its level, nature, ability, moves, IVs and EVs
// (DVs and Stat Exp in Generations 1-2, Awakening Values in Let's Go).
const NO_TYPE_DMG = new Set([49, 68, 69, 82, 101, 117, 149, 162, 243, 283, 368, 515, 717, 877, 894]); // fixed damage, counters
const HP_TYPES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
const teams = () => store.get('teams', []);
const saveTeams = (arr) => store.set('teams', arr || teams());
const teamById = (id) => teams().find((x) => x.id === id);
// how a game counts training: DVs and Stat Exp (Gen 1-2), Awakening Values (Let's Go), Stat Points (Champions), EVs
const statModeOf = (g) => (g.id === CHAMP ? 'sp' : g.gen <= 2 ? 'dv' : g.id === 'lgpe' ? 'av' : 'ev');
const statMode = () => statModeOf(G);
const ivCapOf = (g) => (statModeOf(g) === 'dv' ? 15 : 31);
const evCapOf = (g) => { const m = statModeOf(g); return m === 'dv' ? 65535 : m === 'av' ? 200 : m === 'sp' ? SP_MAX : g.gen >= 6 ? 252 : 255; };
const evTotalOf = (g) => { const m = statModeOf(g); return m === 'ev' ? 510 : m === 'sp' ? SP_TOTAL : Infinity; };
const ivCap = () => ivCapOf(G);
const evCap = () => evCapOf(G);
// IVs and EVs from outside (a shared link, an import) kept inside what the game allows
function fitStats(iv, ev, g) {
  const ivs = [0, 1, 2, 3, 4, 5].map((k) => clampN((iv || [])[k] ?? ivCapOf(g), 0, ivCapOf(g)));
  const evs = [0, 1, 2, 3, 4, 5].map((k) => clampN((ev || [])[k], 0, evCapOf(g)));
  let over = evs.reduce((a, x) => a + x, 0) - evTotalOf(g);
  for (let k = 5; over > 0 && k >= 0; k--) { const cut = Math.min(over, evs[k]); evs[k] -= cut; over -= cut; }
  return { iv: ivs, ev: evs };
}
const clampN = (x, a, b) => Math.max(a, Math.min(b, Math.round(+x || 0)));
const natureOf = (name) => INF.natures.find((n) => n[0] === name) || null;
function natureName(name) {
  const i = INF.natures.findIndex((n) => n[0] === name);
  return i < 0 ? '—' : isDE() ? DE.natures[i][0] : name;
}
function natureEffect(name) {
  const n = natureOf(name);
  const S = t('statsShort');
  return !n || n[1] === n[2] ? t('neutral') : `+${S[n[1] - 1]} −${S[n[2] - 1]}`;
}
function lastMoves(pid, lv) {
  const lf = learnFor(MON.get(pid));
  if (!lf) return [];
  const out = [];
  for (const [l, id] of lf.L[0].slice().sort((a, c) => a[0] - c[0])) {
    if (l > lv) break;
    const i = out.indexOf(id);
    if (i >= 0) out.splice(i, 1);
    out.push(id);
  }
  return out.slice(-4);
}
function newMember(pid, lv = 50) {
  const ab = abilOf(MON.get(pid))[0];
  const mb = { pid, lv, nat: G.gen >= 3 ? 'Hardy' : '', ab: ab ? ab.a : 0, item: 0, mv: lastMoves(pid, lv), iv: Array(6).fill(ivCap()), ev: Array(6).fill(0) };
  if (isChamp()) {
    mb.lv = 50;
    const u = CGD && ((CGD.usage || {}).vgc || {}).p, e = u && u[champName(pid)], can = learnable(pid);
    if (e) mb.mv = e[3].map(([n]) => (moveOf(n) || {}).id).filter((id) => id && can.has(id)).slice(0, 4);
  }
  return mb;
}
function memberStats(mb) {
  const m = MON.get(mb.pid);
  const { s, special } = statsOf(m);
  const L = clampN(mb.lv, 1, 100), iv = mb.iv, ev = mb.ev;
  if (statMode() === 'dv') {
    const hpDv = ((iv[1] & 1) << 3) | ((iv[2] & 1) << 2) | ((iv[5] & 1) << 1) | (iv[3] & 1);
    const f = (b, d, e) => Math.floor((((b + d) * 2 + Math.floor(Math.ceil(Math.sqrt(e)) / 4)) * L) / 100);
    const spa = f(G.gen === 1 ? special : s[3], iv[3], ev[3]) + 5;
    return { hp: f(s[0], hpDv, ev[0]) + L + 10, atk: f(s[1], iv[1], ev[1]) + 5, def: f(s[2], iv[2], ev[2]) + 5, spa, spd: G.gen === 1 ? spa : f(s[4], iv[3], ev[3]) + 5, spe: f(s[5], iv[5], ev[5]) + 5, hpDv };
  }
  const n = natureOf(mb.nat);
  if (statMode() === 'sp') { // Champions at level 50: HP = base + points + 75, the rest base + points + 20, then the nature
    const nm = (i, x) => (n && n[1] !== n[2] ? (n[1] === i + 1 ? Math.floor((x * 110) / 100) : n[2] === i + 1 ? Math.floor((x * 90) / 100) : x) : x);
    const sp = (i) => s[i] + clampN(ev[i], 0, SP_MAX) + 20;
    return { hp: m.sid === 292 ? 1 : s[0] + clampN(ev[0], 0, SP_MAX) + 75, atk: nm(1, sp(1)), def: nm(2, sp(2)), spa: nm(3, sp(3)), spd: nm(4, sp(4)), spe: nm(5, sp(5)) };
  }
  const mod = (i) => (n && n[1] !== n[2] ? (n[1] === i + 1 ? 1.1 : n[2] === i + 1 ? 0.9 : 1) : 1);
  const av = statMode() === 'av';
  const core = (i) => Math.floor(((2 * s[i] + iv[i] + (av ? 0 : Math.floor(ev[i] / 4))) * L) / 100);
  const st = (i) => Math.floor((core(i) + 5) * mod(i)) + (av ? ev[i] : 0);
  return { hp: m.sid === 292 ? 1 : core(0) + L + 10 + (av ? ev[0] : 0), atk: st(1), def: st(2), spa: st(3), spd: st(4), spe: st(5) };
}
const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
function hiddenPower(mb) {
  if (G.gen < 2 || G.gen > 7 || G.id === 'lgpe') return null;
  const iv = mb.iv;
  if (G.gen === 2) {
    const msb = (d) => (d >> 3) & 1;
    return { type: HP_TYPES[4 * (iv[1] % 4) + (iv[2] % 4)], power: Math.floor((5 * (msb(iv[3]) + 2 * msb(iv[5]) + 4 * msb(iv[2]) + 8 * msb(iv[1])) + Math.min(3, iv[3] % 4)) / 2) + 31 };
  }
  let a = 0, b = 0;
  [0, 1, 2, 5, 3, 4].forEach((k, i) => { a += (iv[k] & 1) << i; b += ((iv[k] >> 1) & 1) << i; });
  return { type: HP_TYPES[Math.floor((a * 15) / 63)], power: G.gen >= 6 ? 60 : Math.floor((b * 40) / 63) + 30 };
}
function memberMoves(mb) {
  const hp = hiddenPower(mb);
  return mb.mv.filter(Boolean).map((id) => {
    const o = mv(id);
    if (!o) return null;
    return id === 237 && hp ? { ...o, type: hp.type, power: hp.power, flag: 0 } : o;
  }).filter(Boolean);
}
const isAttack = (o) => o.cat !== 1 && !NO_TYPE_DMG.has(o.id);
const memberAbil = (mb) => (abilOf(MON.get(mb.pid)).length ? mb.ab || 0 : 0);
const memberTypes = (mb) => typesOf(MON.get(mb.pid));
function bossTeam(b, starter) {
  const order = ['grass', 'fire', 'water'];
  const conds = [...new Set(b.p.map((p) => p[5]).filter(Boolean))].sort((a, c) => order.indexOf(a) - order.indexOf(c));
  let pick = starter || store.get('starter.' + (b.g || G.id), 'grass');
  if (conds.length && !conds.includes(pick)) pick = conds[0];
  return b.p.filter((p) => !p[5] || p[5] === pick);
}
function foeFighter(p) {
  const m = MON.get(p[0]), st = lvStats(m, p[1]);
  const ms = p[2].map(mv).filter((o) => o && o.power && o.cat !== 1 && o.flag !== 1);
  return fighter(p[0], p[1], st, ms.length ? ms : typesOf(m).filter((x) => x <= 18).map((x) => assumedMove(x, st, p[1])), p[3] || 0);
}
const memberFighter = (mb) => fighter(mb.pid, clampN(mb.lv, 1, 100), memberStats(mb), memberMoves(mb), memberAbil(mb));

function defTable(team) {
  return typeIds().map((at) => {
    const mult = team.map((mb) => effVs(at, memberTypes(mb), memberAbil(mb)));
    return { at, mult, weak: mult.filter((x) => x > 1).length, res: mult.filter((x) => x < 1).length };
  });
}
function coverage(team) {
  return typeIds().map((dt) => {
    const by = team.map((mb) => Math.max(0, ...memberMoves(mb).filter(isAttack).map((o) => effVs(o.type, [dt], 0))));
    return { dt, by, best: Math.max(0, ...by), n: by.filter((x) => x >= 2).length };
  });
}
const sharedWeak = (rows) => rows.filter((r) => r.weak >= 3 || (r.weak >= 2 && r.res === 0));
function teamSuggestions(team, n = 6) {
  const rows = defTable(team);
  const weak = sharedWeak(rows).map((r) => r.at);
  const cov = team.some((mb) => memberMoves(mb).some(isAttack)) ? coverage(team).filter((c) => c.best < 2).map((c) => c.dt) : [];
  // the roles the team still misses: with fewer than six, there is always someone to suggest
  const have = new Set(team.map(ckRole)), noBulk = team.length >= 3 && !have.has('wall') && !have.has('support');
  const missing = new Set(team.length >= 2 ? ['sweep', 'breaker', 'wall', 'support'].filter((k) => !have.has(k)) : []);
  const fams = new Set(team.map((mb) => SP[MON.get(mb.pid).sid].chain));
  const pool = CK_RUN && CK_RUN.nb >= 0 ? storyPool(CK_RUN.nb, CK_RUN.A, CK_RUN.starter) : null;
  const cands = pool ? new Set(pool.keys()) : new Set(Object.keys(GD.learn).map(Number));
  if (!pool) for (let s = 1; s < SP.length; s++) if (inGame(s)) cands.add(SP[s].forms[0]);
  const out = [];
  for (const pid of cands) {
    const m = MON.get(pid);
    if (!m || !inGame(m.sid) || m.label.startsWith('Mega') || SP[m.sid].flags & 3 || fams.has(SP[m.sid].chain)) continue;
    // fully evolved only; during a run, the furthest stage you can have by now
    if ((EVO_FROM.get(pid) || []).some(([tp]) => MON.has(tp) && inGame(MON.get(tp).sid) && (!pool || pool.has(tp)))) continue;
    const ts = typesOf(m), ab = sureAbil(m);
    const res = weak.filter((at) => effVs(at, ts, ab) < 1);
    const hit = cov.filter((d) => ts.some((x) => x <= 18 && effVs(x, [d], 0) >= 2));
    const role = ckRoleAuto({ pid, mv: [] }), bulky = noBulk && (role === 'wall' || role === 'support');
    const worse = weak.filter((at) => effVs(at, ts, ab) > 1).length;
    const bulkyNeed = (bulky ? 2.5 : 0) + (missing.has(role) ? 1.5 : 0); // something of everything
    out.push({ pid, res, hit, role: missing.has(role) || bulky ? role : '', score: res.length * 2 + hit.length * 1.5 - worse * 1.5 + m.stats.reduce((a, x) => a + x, 0) / 600 + bulkyNeed });
  }
  out.sort((a, c) => c.score - a.score);
  const seen = new Set();
  return out.filter((r) => { const ch = SP[MON.get(r.pid).sid].chain; if (seen.has(ch)) return false; seen.add(ch); return true; }).slice(0, n);
}

