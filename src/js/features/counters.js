/* ---------------- counters ---------------- */
// Recommendations come from estimated 1-on-1 fights between the opponent's team and the Pokémon you can
// have when you reach that battle (story order from the route lists, wild levels, evolution levels),
// at the level of the opponent's strongest Pokémon and with the moves they learn by level-up.
const ABIL_IMMUNE = { 26: [5], 18: [10], 10: [13], 11: [11], 87: [11], 78: [13], 157: [12], 297: [5], 273: [10] };
const ABIL_IMMUNE5 = { 31: [13], 114: [11] }; // Lightning Rod and Storm Drain block their type from Generation 5
const ABIL_HALF = { 47: [10, 15], 85: [10], 272: [8], 199: [10] };
const FLAG_X = [1, 0, 0.5, 0.6]; // normal, skipped, charge or two-turn, recharge
function effVs(type, defTypes, abil) {
  if (!type || type > 18) return 1;
  const ch = chart();
  let x = 1;
  for (const d of defTypes) if (d <= 18) x *= ch[type][d];
  if (abil && G.gen >= 3) {
    if ((ABIL_IMMUNE[abil] || []).includes(type) || (G.gen >= 5 && (ABIL_IMMUNE5[abil] || []).includes(type))) return 0;
    if ((ABIL_HALF[abil] || []).includes(type)) x *= 0.5;
    if (abil === 25 && x <= 1) return 0; // Wonder Guard
  }
  return x;
}
function lvStats(m, L) {
  const { s, special } = statsOf(m);
  const iv = G.gen <= 2 ? 16 : 15;
  const st = (b) => Math.floor(((2 * b + iv) * L) / 100) + 5;
  return {
    hp: m.sid === 292 ? 1 : Math.floor(((2 * s[0] + iv) * L) / 100) + L + 10,
    atk: st(s[1]), def: st(s[2]), spa: st(G.gen === 1 ? special : s[3]), spd: st(G.gen === 1 ? special : s[4]), spe: st(s[5]),
  };
}
// the damage formula before random roll, STAB and type: ((2L/5+2) * power * A/D) / 50 + 2, rounded down at each
// step like the games. The damage calculator and the counter scores both start from it.
function baseDmg(o, aSt, aL, dSt) {
  const phys = o.cat === 2;
  return Math.floor(Math.floor(((Math.floor((2 * aL) / 5) + 2) * o.power * (phys ? aSt.atk : aSt.spa)) / (phys ? dSt.def : dSt.spd)) / 50) + 2;
}
// expected damage of one use of a move: the average roll (0.925), accuracy and hits
function hitDmg(o, aSt, aL, aTypes, dSt, dTypes, dAbil) {
  if (!o || !o.power || o.cat === 1 || o.flag === 1) return 0;
  const base = baseDmg(o, aSt, aL, dSt);
  return base * (aTypes.includes(o.type) ? 1.5 : 1) * effVs(o.type, dTypes, dAbil) * 0.925 * ((o.acc || 100) / 100) * (o.hits || 1) * FLAG_X[o.flag || 0];
}
function sureAbil(m) {
  if (G.gen < 3) return 0;
  const ab = abilOf(m).filter((x) => !x.h).map((x) => x.a);
  return ab.length && ab.every((a) => a === ab[0]) ? ab[0] : 0;
}
// where in the story a battle is: one index per version into the route list's battle markers
function bossStep(bi) {
  const pr = GD.prog;
  if (!pr) return null;
  const find = (id) => pr.s.map((st) => st.indexOf(id));
  const ok = (ks) => ks.some((k) => k >= 0);
  const b = GD.boss[bi];
  for (const id of [b.id, b.id.replace(/c$/, 'n'), b.id.replace(/_?\d+$/, ''), b.id.replace(/\d+$/, '1')]) { const ks = find(id); if (ok(ks)) return ks; }
  for (let i = bi - 1; i >= 0; i--) { const ks = find(GD.boss[i].id); if (ok(ks)) return ks; }
  return null;
}
// minimum level of the opponent's ace before a way of finding Pokémon counts as available
const METHOD_FROM = { 2: 15, 3: 25, 4: 30, 5: 30, 12: 30, 13: 30, 27: 30, 29: 30, 31: 30, 34: 30, 37: 30, 39: 30, 58: 30, 59: 30, 6: 20, 7: 18, 22: 18, 23: 18, 24: 18, 60: 60 };
const METHOD_SKIP = new Set([41, 42, 43, 45, 46, 47, 48, 49, 50, 51, 52, 53]); // rare spawns and events
const POSTGAME_COND = new Set([34, 35, 37, 55, 99]);
// level a Pokémon needs before it can have evolved into this form (stones, friendship and trades count as 25)
function chainLv(pid, depth = 0) {
  if (CHAINLV.has(pid)) return CHAINLV.get(pid);
  let best = 0;
  const from = EVO_TO.get(pid) || [];
  if (from.length && depth < 4) {
    best = 99;
    for (const [fp, ms] of from) {
      for (const m of ms) {
        if (!evoHere(m)) continue;
        best = Math.min(best, Math.max(chainLv(fp, depth + 1), m[5] || 25));
      }
    }
    if (best === 99) best = 0;
  }
  CHAINLV.set(pid, best);
  return best;
}
// Pokémon you can have at this battle: pid -> {mask, how, e (where), from, evo, trade}
function storyPool(bi, A, starter) {
  const b = GD.boss[bi], pr = GD.prog;
  const nV = G.vers.length, full = (1 << nV) - 1;
  let ks = pr ? (b.c === 'rematch' ? pr.s.map((x) => x.length) : bossStep(bi)) : null;
  const ci = GD.boss.findIndex((x) => x.c === 'champ');
  const champ = ci >= 0 ? bossStep(ci) : null;
  const post = b.c === 'rematch' || (ks && champ && ks.some((k, i) => k > champ[i]));
  const kmax = ks ? Math.max(...ks) : 0;
  const legend = (pid) => SP[MON.get(pid).sid].flags & 3;
  const water = new Set(GD.wo || []);
  const pool = new Map();
  const add = (pid, mask, e) => {
    const p = pool.get(pid);
    if (!p) pool.set(pid, { mask, how: 'wild', e });
    else { p.mask |= mask; if (e[4] != null && (p.e[4] == null || e[4] < p.e[4])) p.e = e; }
  };
  const reach = (pid, e) => {
    // versions in which this encounter's area is reached before the battle
    if (!ks) return e[1];
    const kk = (pr.a && pr.a[e[2]]) || pr.p[pid];
    if (!kk) return 0;
    let mask = 0;
    for (let i = 0; i < nV; i++) if ((e[1] >> i) & 1 && kk[i] >= 0 && kk[i] <= (ks[i] >= 0 ? ks[i] : kmax)) mask |= 1 << i;
    return mask;
  };
  const trades = [];
  for (const e of GD.enc) {
    const [pid, , , meth, lo, , , conds] = e;
    if (!MON.has(pid) || METHOD_SKIP.has(meth)) continue;
    if (METHOD_FROM[meth] && A < METHOD_FROM[meth]) continue;
    if (meth === 900 && water.has(pid) && A < 30) continue;
    if (!post && conds.some((c) => POSTGAME_COND.has(c))) continue;
    // a known wild level must fit; without one (or with a scaling range) evolved forms must be plausible by now
    // legendaries usually join late or only after the story, so they are left out until then
    if (legend(pid) && !post) continue;
    const sure = lo != null && (e[5] == null || e[5] - lo <= 25);
    if (sure ? lo > A + 3 : chainLv(pid) > A + 5) continue;
    const mask = reach(pid, e);
    if (!mask) continue;
    if (meth === 36) trades.push([pid, mask, e]);
    else add(pid, mask, e);
  }
  // in-game trades need the Pokémon you hand over
  for (const [pid, mask, e] of trades) {
    const need = e[7].map((c) => INF.tradeNeed[c]).find((x) => x !== undefined);
    if (need === 0 || pool.has(need)) add(pid, mask, e);
  }
  const st = STARTERS[G.id];
  if (st && G.id !== 'y') {
    const chosen = starter ? st[['grass', 'fire', 'water'].indexOf(starter)] : 0;
    for (const sid of st) {
      const pid = SP[sid].forms[0];
      if (chosen && sid !== chosen) pool.delete(pid);
      else pool.set(pid, { mask: full, how: 'starter' });
    }
  }
  // evolutions that are possible by now
  for (let pass = 0; pass < 3; pass++) {
    for (const [pid, info] of [...pool]) {
      for (const [tp, ms] of EVO_FROM.get(pid) || []) {
        if (pool.has(tp) || !MON.has(tp) || (legend(tp) && !post)) continue;
        let best = null;
        for (const m of ms) {
          if (!evoHere(m)) continue;
          const c = m[5] ? (m[5] <= A + 2 ? { lv: m[5], trade: false } : null) : m[4] === 2 ? (A >= 15 ? { lv: 99, trade: true } : null) : A >= 25 ? { lv: 50, trade: false } : null;
          if (c && (!best || c.lv < best.lv)) best = { ...c, m };
        }
        if (best) pool.set(tp, { mask: info.mask, how: 'evo', from: pid, evo: best.m, trade: best.trade || !!info.trade });
      }
    }
  }
  return pool;
}
function assumedMove(ty, st, L) {
  return { power: Math.min(90, 40 + L), type: ty, cat: (G.gen <= 3 ? PHYS.has(ty) : st.atk >= st.spa) ? 2 : 3, acc: 100, hits: 1, flag: 0 };
}
function fighter(pid, lv, st, moves, ab) {
  return { pid, lv, types: typesOf(MON.get(pid)), st, ab: ab || 0, moves: moves.filter((o) => o && o.power && o.cat !== 1 && o.flag !== 1) };
}
// a attacks with its best move, b answers with its best; true if a knocks b out first and how much HP a keeps
function duel(a, b) {
  let dOut = 0, bm = null;
  for (const o of a.moves) { const d = hitDmg(o, a.st, a.lv, a.types, b.st, b.types, b.ab); if (d > dOut) { dOut = d; bm = o; } }
  let dIn = 0, im = null;
  for (const o of b.moves) { const d = hitDmg(o, b.st, b.lv, b.types, a.st, a.types, a.ab); if (d > dIn) { dIn = d; im = o; } }
  const nOut = dOut > 0 ? Math.ceil(b.st.hp / dOut) : 99;
  const faster = a.st.spe > b.st.spe;
  const left = nOut >= 99 ? -1 : 1 - (dIn / a.st.hp) * (faster ? nOut - 1 : nOut);
  const eff = bm ? effVs(bm.type, b.types, b.ab) : 0, inEff = im ? effVs(im.type, a.types, a.ab) : 0;
  // type advantage counts: a super effective hit, or taking little from the opponent's best attack
  const tier = left > 0 ? (eff >= 2 ? 2 : inEff <= 0.5 ? 1 : 0) : -1;
  return { win: left > 0, left, nOut, mv: bm ? bm.id : 0, mo: bm, eff, inEff, tier, margin: left > 0 ? left + 0.6 / nOut : Math.max(-1, left) };
}
const byAnswer = (a, c) => c.tier - a.tier || c.margin - a.margin;
function counters(bi, team, starter) {
  const A = Math.max(1, ...team.map((p) => p[1]));
  const key = G.id + ':' + bi + ':' + starter + ':' + team.map((p) => p[0]).join(',');
  if (CNT.has(key)) return CNT.get(key);
  const pool = storyPool(bi, A, starter);
  const foes = team.map(foeFighter);
  const rows = [];
  for (const [pid, info] of pool) {
    const m = MON.get(pid);
    if (m.sid === 292) continue; // Shedinja's 1 HP makes a damage estimate meaningless
    const lf = learnFor(m);
    if (!lf) continue;
    const seen = new Set();
    const me = fighter(pid, A, lvStats(m, A), lf.L[0].filter((x) => x[0] <= A).map((x) => mv(x[1])).filter((o) => o && !seen.has(o.id) && seen.add(o.id)), sureAbil(m));
    if (!me.moves.length) continue;
    let wins = 0, score = 0, adv = 0;
    const per = [], used = new Map();
    for (const f of foes) {
      const r = duel(me, f);
      if (r.win) { wins++; used.set(r.mv, (used.get(r.mv) || 0) + 1); if (r.tier > 0) adv += r.tier; }
      score += r.margin;
      per.push(r);
    }
    if (!wins) continue;
    const bst = m.stats.reduce((a, x) => a + x, 0);
    rows.push({ pid, info, wins, adv, score: score - (info.trade ? 1.5 : 0), per, bst, moves: [...used].sort((a, c) => c[1] - a[1]).map((x) => x[0]).slice(0, 2) });
  }
  const eff = (r) => r.wins - (r.info.trade ? 1 : 0);
  rows.sort((a, c) => eff(c) - eff(a) || c.adv - a.adv || c.score - a.score || c.bst - a.bst);
  // one entry per evolution family
  const fam = new Set(), top = [];
  for (const r of rows) {
    const ch = SP[MON.get(r.pid).sid].chain;
    if (fam.has(ch)) continue;
    fam.add(ch);
    top.push(r);
  }
  const perFoe = foes.map((f, i) => {
    const famF = new Set();
    return rows.filter((r) => r.per[i].win).sort((a, c) => byAnswer(a.per[i], c.per[i]) || a.per[i].nOut - c.per[i].nOut || c.bst - a.bst)
      .filter((r) => { const ch = SP[MON.get(r.pid).sid].chain; if (famF.has(ch)) return false; famF.add(ch); return true; }).slice(0, 3);
  });
  const out = { A, top: top.slice(0, 8), perFoe };
  CNT.set(key, out);
  return out;
}
function whereText(e) {
  if (!e) return '';
  // an in-game trade keeps the level of the Pokémon you hand over (the data says 1–100)
  if (e[3] === 36 || (e[4] <= 1 && e[5] >= 100)) return `${areaName(e[2])} · ${t('inGameTrade')}`;
  const lv = e[4] == null ? '' : e[5] != null && e[5] > e[4] ? ` · Lv. ${e[4]}–${e[5]}` : ` · Lv. ${e[4]}`;
  return areaName(e[2]) + lv;
}
function counterRow(r, n) {
  const m = MON.get(r.pid), i = r.info;
  const tags = [];
  if (i.how === 'starter') tags.push(`<span class="tag">${esc(t('starterTag'))}</span>`);
  if (i.how === 'evo') tags.push(`<span class="tag">${esc(t('evoFrom', monName(i.from), evoText(i.evo)))}</span>`);
  if (i.trade) tags.push(`<span class="tag warn">${esc(t('tradeNeeded'))}</span>`);
  if (i.how === 'wild' && i.e) tags.push(`<span class="where">${esc(whereText(i.e))}</span>`);
  const vb = verBadge(i.mask);
  return `<button class="crow" data-pid="${r.pid}">${spr(r.pid, 52)}<span class="grow"><span class="ctop"><b>${esc(monName(r.pid))}</b>${pills(typesOf(m), 'xs')}</span>
    <small>${esc(r.moves.map(moveName).join(', '))}</small>${tags.length || vb ? `<span class="ctags">${tags.join('')}${vb}</span>` : ''}</span>
    <span class="cwin"><b>${r.wins}/${n}</b><small>${esc(t('beats'))}</small></span></button>`;
}

