/* ---------------- team check ----------------
   Where a team overlaps or is thin, and what to change: moves two members share (and who gets more out of
   them), members that attack the same way, moves that use the weaker attacking stat, no move of the own type,
   only physical or only special attacks, types nobody hits, shared weaknesses and stacked types.
   Suggestions are moves the member can use now; tapping one swaps it in. Works in every game. */
Object.assign(T.en, {
  tt_check: 'Check',
  ckAllGood: 'No overlaps found: every member has its own job.',
  ckNoMoves: 'Give your Pokémon moves and the check also looks at how they attack.',
  ckAnd: 'and',
  ckShared: (m, a, n) => (n > 2 ? `${a} all use ${m}` : `${a} both use ${m}`),
  ckFits: (n, why) => `Suits ${n} better: ${why}.`,
  ckFitsSame: 'They get about the same out of it; one of them could cover something else.',
  ckSharedWeak: 'It is weak for all of them: each can use something much stronger.',
  ckStab: 'same type (STAB)',
  ckStat: (s, a, b) => `${s} ${a} vs ${b}`,
  ckInstead: (n, m) => `${n} instead of ${m}`,
  ckOverlap: (a, b) => `${a} and ${b} attack almost the same way`,
  ckOverlapSub: (ts) => `Both attack with ${ts}. One of them could cover something else.`,
  ckWeakStat: (n) => `${n} uses its weaker attacking stat`,
  ckWeakStatSub: (ms, k, s1, a, s2, b) => `${ms} ${k === 1 ? 'uses' : 'use'} ${s1} (${a}), but its ${s2} is ${b}.`,
  ckNoStab: (n) => `${n} has no move of its own type`,
  ckNoStabSub: 'Moves of a Pokémon’s own type hit 1.5 times as hard (STAB).',
  ckPhys: 'Only physical attacks',
  ckPhysSub: (g3) => (g3 ? 'Intimidate, burns and Reflect slow the whole team down.' : 'Burns and Reflect slow the whole team down.'),
  ckSpec: 'Only special attacks',
  ckSpecSub: 'Light Screen and Pokémon with high Sp. Def slow the whole team down.',
  ckGaps: (n) => (n === 1 ? 'One type nobody hits super effectively' : `${n} types nobody hits super effectively`),
  ckGapsSub: 'Who could learn something for it:',
  ckWeak: 'Shared weaknesses',
  ckWeakSub: 'Details and fitting partners under Defense.',
  ckStack: (ty, n) => `${n} ${ty}-type Pokémon`,
  ckSame: (a, b) => `${a} and ${b} have the same types`,
  ckStackSub: 'They share their weaknesses and resistances.',
  ckAtkStack: (ty, n) => `${n} Pokémon attack with ${ty}`,
  ckAtkStackSub: 'More of the same type rarely helps; other types reach more opponents.',
  ckDup: (n, m) => `${n} has ${m} more than once`,
  ckSameType: (n, ty, k) => `${n} has ${k} ${ty} moves`,
  ckSameTypeSub: 'A second move of the same type adds little; another type reaches more opponents.',
  ckDupSub: 'The same move twice adds nothing.',
  ckWeakMoves: (n, ms, k) => (k === 1 ? `${ms} is weak for ${n}` : `${ms} are weak for ${n}`),
  ckWeakMovesSub: 'Moves it can use now hit much harder.',
  ckSwapped: (a, b) => `${a} replaced by ${b}`,
  ckNoteShort: 'Tap a suggestion to swap it in.',
  ckNote: (champ) => (champ
    ? 'Suggestions are moves the Pokémon can learn in Champions, ranked by power, same-type bonus, the attacking stat it uses and the types your team cannot hit yet.'
    : 'Suggestions are moves the Pokémon can use now in this game: level-up moves up to its level, TMs and tutors (no egg moves). They are ranked by power, same-type bonus, the attacking stat it uses and the types your team cannot hit yet.'),
});
Object.assign(T.de, {
  tt_check: 'Check',
  ckAllGood: 'Keine Überschneidungen: Jedes Pokémon hat seine eigene Aufgabe.',
  ckNoMoves: 'Gib deinen Pokémon Attacken, dann prüft der Check auch, wie sie angreifen.',
  ckAnd: 'und',
  ckShared: (m, a, n) => (n > 2 ? `${a} haben alle ${m}` : `${a} haben beide ${m}`),
  ckFits: (n, why) => `Passt besser zu ${n}: ${why}.`,
  ckFitsSame: 'Sie holen etwa gleich viel heraus; einer könnte etwas anderes abdecken.',
  ckSharedWeak: 'Sie ist für alle schwach: Jeder kann etwas deutlich Stärkeres nutzen.',
  ckStab: 'gleicher Typ (STAB)',
  ckStat: (s, a, b) => `${s} ${a} statt ${b}`,
  ckInstead: (n, m) => `${n} statt ${m}`,
  ckOverlap: (a, b) => `${a} und ${b} greifen fast gleich an`,
  ckOverlapSub: (ts) => `Beide greifen mit ${ts} an. Einer von beiden könnte etwas anderes abdecken.`,
  ckWeakStat: (n) => `${n} nutzt den schwächeren Angriffswert`,
  ckWeakStatSub: (ms, k, s1, a, s2, b) => `${ms} ${k === 1 ? 'nutzt' : 'nutzen'} ${s1} (${a}), dabei liegt ${s2} bei ${b}.`,
  ckNoStab: (n) => `${n} hat keine Attacke seines Typs`,
  ckNoStabSub: 'Attacken vom eigenen Typ treffen 1,5-mal so stark (STAB).',
  ckPhys: 'Nur physische Attacken',
  ckPhysSub: (g3) => (g3 ? 'Einschüchterung, Verbrennungen und Reflektor bremsen das ganze Team.' : 'Verbrennungen und Reflektor bremsen das ganze Team.'),
  ckSpec: 'Nur Spezial-Attacken',
  ckSpecSub: 'Lichtschild und Pokémon mit hoher Sp.-Vert. bremsen das ganze Team.',
  ckGaps: (n) => (n === 1 ? 'Ein Typ, den niemand sehr effektiv trifft' : `${n} Typen, die niemand sehr effektiv trifft`),
  ckGapsSub: 'Wer etwas dafür lernen kann:',
  ckWeak: 'Gemeinsame Schwächen',
  ckWeakSub: 'Details und passende Partner unter Abwehr.',
  ckStack: (ty, n) => `${n} Pokémon vom Typ ${ty}`,
  ckSame: (a, b) => `${a} und ${b} haben dieselben Typen`,
  ckStackSub: 'Sie teilen ihre Schwächen und Resistenzen.',
  ckAtkStack: (ty, n) => `${n} Pokémon greifen mit ${ty} an`,
  ckAtkStackSub: 'Mehr vom selben Typ hilft selten; andere Typen erreichen mehr Gegner.',
  ckDup: (n, m) => `${n} hat ${m} mehrfach`,
  ckSameType: (n, ty, k) => `${n} hat ${k} ${ty}-Attacken`,
  ckSameTypeSub: 'Eine zweite Attacke vom selben Typ bringt wenig; ein anderer Typ erreicht mehr Gegner.',
  ckDupSub: 'Dieselbe Attacke doppelt bringt nichts.',
  ckWeakMoves: (n, ms, k) => (k === 1 ? `${ms} ist schwach für ${n}` : `${ms} sind schwach für ${n}`),
  ckWeakMovesSub: 'Attacken, die es jetzt nutzen kann, treffen deutlich stärker.',
  ckSwapped: (a, b) => `${a} durch ${b} ersetzt`,
  ckNoteShort: 'Tippe auf einen Vorschlag, um ihn einzutauschen.',
  ckNote: (champ) => (champ
    ? 'Vorschläge sind Attacken, die das Pokémon in Champions lernen kann, sortiert nach Stärke, Typ-Bonus, dem genutzten Angriffswert und den Typen, die dein Team noch nicht trifft.'
    : 'Vorschläge sind Attacken, die das Pokémon in diesem Spiel jetzt nutzen kann: Level-Attacken bis zu seinem Level, TMs und Lehrer (keine Ei-Attacken). Sortiert nach Stärke, Typ-Bonus, dem genutzten Angriffswert und den Typen, die dein Team noch nicht trifft.'),
});

const CK_ODD = new Set([492, 776]); // Foul Play uses the target's Attack, Body Press the user's Defense
// never suggested: they only work in some situations (Upper Hand, Focus Punch, Dream Eater, Belch, Synchronoise,
// Last Resort, Snore, Fake Out, First Impression, Natural Gift, Fling, Spit Up, Stomping Tantrum's cousins…)
const CK_SKIP = new Set([918, 264, 138, 562, 485, 387, 173, 252, 660, 363, 374, 255, 282, 120, 153]);
// worth less than their power says: they lower the user's attack or cost a lot of HP
const CK_COST = { 315: 0.75, 437: 0.75, 434: 0.75, 354: 0.75, 705: 0.75, 802: 0.8, 796: 0.6 };
const ckAnd = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${t('ckAnd')} ${xs[xs.length - 1]}`);
const ckStatOf = (o) => (o.cat === 2 ? 1 : 3); // index into the stat names: Attack or Sp. Atk
const ckDmg = (o) => !!(o && o.power && o.cat !== 1 && isAttack(o) && !CK_ODD.has(o.id) && o.id !== 237);
// what a member gets out of a move: power, same-type bonus, the attacking stat it uses, accuracy, hits, turns
function ckValue(mb, o, st) {
  if (!o || !o.power || o.cat === 1 || !isAttack(o)) return 0;
  const stat = CK_ODD.has(o.id) ? Math.max(st.atk, st.spa) : o.cat === 2 ? st.atk : st.spa;
  return o.power * (memberTypes(mb).includes(o.type) ? 1.5 : 1) * stat * ((o.acc || 100) / 100) * (o.hits || 1) * FLAG_X[o.flag || 0]
    * (o.prio > 0 ? 1.4 : 1); // striking first is worth more than its power says
}
// moves the member can use now: everything in Champions; elsewhere level-up moves up to its level
// (its own and its earlier stages'), TMs and tutors, but no egg moves
function ckUsable(mb) {
  const out = new Set();
  if (isChamp()) return learnable(mb.pid);
  const m = MON.get(mb.pid), lf = m && learnFor(m);
  if (!lf) return out;
  const [L, M, , Tt] = lf.L;
  for (const [lv, id] of L) if (lv <= mb.lv) out.add(id);
  M.forEach((id) => out.add(id));
  (Tt || []).forEach((id) => out.add(id));
  for (const [lv, id] of prevoMoves(mb.pid).lvl) if (lv <= mb.lv) out.add(id);
  return out;
}
// the best moves to swap in for `from`: strong for this member, not on the team yet, weighted by what the team
// needs. Two rules keep one card from undoing another: never a type the member keeps attacking with, and never
// the other kind of attack when the member is clearly physical or special (if nothing is left, no suggestion)
function ckSuggest(mb, team, weight, n = 2, from = null, loose = false) {
  const st = memberStats(mb), used = new Set(team.flatMap((x) => x.mv)), rows = [];
  const mine = new Set(memberMoves(mb).filter((o) => ckDmg(o) && (!from || o.id !== from.id)).map((o) => o.type)); // every copy of `from` goes
  for (const id of ckUsable(mb)) {
    if (used.has(id)) continue;
    const o = mv(id);
    if (!ckDmg(o) || o.flag || o.power < 40) continue;
    if (CK_SKIP.has(id)) continue;
    // a clearly physical or special member gets moves of its own kind, as the weaker-stat card asks
    const side = st.atk >= st.spa * 1.2 ? 2 : st.spa >= st.atk * 1.2 ? 3 : 0;
    if ((mine.has(o.type) && !loose) || (side && o.cat !== side)) continue;
    const s = ckValue(mb, o, st) * weight(o) * (CK_COST[id] || 1) * (mine.has(o.type) ? 0.3 : 1);
    if (s > 0) rows.push({ o, s });
  }
  rows.sort((a, b) => b.s - a.s);
  const out = [], types = new Set();
  for (const r of rows) { // different types first, so the two ideas are really two
    if (types.has(r.o.type)) continue;
    types.add(r.o.type); out.push(r.o);
    if (out.length >= n) break;
  }
  return out;
}

function teamCheck(team) {
  const F = [], S = t('stats'), names = team.map((mb) => monName(mb.pid));
  const st = team.map(memberStats);
  const atk = team.map((mb) => memberMoves(mb).filter(ckDmg));
  const anyAtk = atk.some((a) => a.length);
  const gaps = anyAtk ? coverage(team).filter((c) => c.best < 2).map((c) => c.dt) : [];
  const hitsGap = (o) => gaps.some((d) => effVs(o.type, [d], 0) >= 2);
  const fixed = new Set(), kept = new Set(), offered = new Map(); // member|move with advice; member|move to keep; move -> member offered to
  const isFixed = (i, o) => fixed.has(i + '|' + o.id), isKept = (i, o) => kept.has(i + '|' + o.id);
  const lastOwn = (i, o) => memberTypes(team[i]).includes(o.type) && !atk[i].some((x) => x !== o && x.type === o.type && !isFixed(i, x));
  const weakest = (i, list) => list.filter((o) => !isFixed(i, o) && !isKept(i, o) && !lastOwn(i, o)).sort((a, b) => ckValue(team[i], a, st[i]) - ckValue(team[i], b, st[i]))[0];
  const fix = (i, from, weight, n = 2, again = false, loose = false) => {
    if (!from || isFixed(i, from) || isKept(i, from)) return null;
    const w = (o) => weight(o) * (!offered.has(o.id) ? 1 : offered.get(o.id) !== i ? 0.6 : again ? 1 : 0);
    // a duplicate or weak move may give way to a second move of a type the member has, when nothing else is left
    let sug = ckSuggest(team[i], team, w, n, from);
    if (!sug.length && loose) sug = ckSuggest(team[i], team, w, n, from, true);
    if (!sug.length) return null;
    fixed.add(i + '|' + from.id);
    sug.forEach((o) => offered.has(o.id) || offered.set(o.id, i));
    return { i, from, sug };
  };
  const newType = (i) => { const mine = new Set(atk[i].map((o) => o.type)); return (o) => (mine.has(o.type) ? 0.2 : 1) * (hitsGap(o) ? 1.6 : 1); }; // (ckSuggest drops kept types itself)

  // 1. the same move on two or more members, and who gets more out of it
  const byMove = new Map();
  atk.forEach((ms, i) => ms.forEach((o) => { if (!byMove.has(o.id)) byMove.set(o.id, []); if (!byMove.get(o.id).includes(i)) byMove.get(o.id).push(i); }));
  for (const [id, who] of byMove) {
    if (who.length < 2) continue;
    const o = mv(id), val = who.map((i) => ({ i, v: ckValue(team[i], o, st[i]) })).sort((a, b) => b.v - a.v);
    const best = val[0], next = val[1], why = [];
    const stab = (i) => memberTypes(team[i]).includes(o.type);
    if (stab(best.i) && !stab(next.i)) why.push(t('ckStab'));
    const k = ckStatOf(o), sk = STAT_KEYS[k], a = st[best.i][sk], b = st[next.i][sk];
    if (a >= b * 1.1) why.push(t('ckStat', S[k], a, b));
    // weak for all of them (Tackle on everyone): nobody keeps it
    const alt = ckSuggest(team[best.i], team, () => 1, 1, o)[0], weakAll = alt && best.v < ckValue(team[best.i], alt, st[best.i]) * 0.45;
    const clear = !weakAll && best.v >= next.v * 1.15 && why.length;
    if (clear) kept.add(best.i + '|' + id);
    const fixes = (weakAll ? val : clear ? val.slice(1) : val.slice(-1)).map(({ i }) => fix(i, o, (x) => (x.type === o.type ? 0.4 : 1) * newType(i)(x))).filter(Boolean);
    F.push({ sev: 'warn', who: who.map((i) => team[i].pid), title: t('ckShared', o.name, ckAnd(who.map((i) => names[i])), who.length),
      body: weakAll ? t('ckSharedWeak') : clear ? t('ckFits', names[best.i], ckAnd(why)) : t('ckFitsSame'), fixes });
  }

  // 2. two members that attack with nearly the same types
  const types = atk.map((ms) => new Set(ms.map((o) => o.type)));
  for (let i = 0; i < team.length; i++) for (let j = i + 1; j < team.length; j++) {
    // types both attack with through different moves (the same move on both is the card above)
    const own = (p, q) => new Set(atk[p].filter((o) => !atk[q].some((x) => x.id === o.id)).map((o) => o.type));
    const oi = own(i, j), oj = own(j, i), small = Math.min(types[i].size, types[j].size);
    const both = [...types[i]].filter((x) => types[j].has(x) && (oi.has(x) || oj.has(x)));
    if (both.length < 2 || both.length < Math.ceil((small * 2) / 3)) continue;
    // the one that gets less out of the shared types changes its weakest move of those types
    const part = (p) => atk[p].filter((o) => both.includes(o.type)), sum = (p) => part(p).reduce((s, o) => s + ckValue(team[p], o, st[p]), 0);
    const told = (q) => part(q).some((o) => isFixed(q, o)), keeps = (q) => atk[q].some((o) => isKept(q, o) && both.includes(o.type));
    const p = told(i) !== told(j) ? (told(i) ? i : j) : keeps(i) !== keeps(j) ? (keeps(i) ? j : i) : sum(i) <= sum(j) ? i : j;
    // a replacement of a shared type would only move the overlap around, and one the partner uses starts a new one
    const q = p === i ? j : i;
    const f = fix(p, weakest(p, part(p)), (x) => (both.includes(x.type) ? 0 : types[q].has(x.type) ? 0.3 : 1) * newType(p)(x));
    F.push({ sev: 'tip', who: [team[i].pid, team[j].pid], title: t('ckOverlap', names[i], names[j]),
      body: t('ckOverlapSub', ckAnd(both.map(tname))), fixes: f ? [f] : [] });
  }

  // 3. moves that use the weaker attacking stat
  team.forEach((mb, i) => {
    const { atk: A, spa: P } = st[i];
    const strong = A >= P * 1.2 ? 2 : P >= A * 1.2 ? 3 : 0;
    if (!strong) return;
    const off = atk[i].filter((o) => o.cat !== strong);
    if (!off.length || off.every((o) => isFixed(i, o))) return;
    const ks = strong === 2 ? [3, 1] : [1, 3];
    const f = fix(i, weakest(i, off), (x) => (x.cat === strong ? 1 : 0.2) * newType(i)(x));
    F.push({ sev: 'warn', who: [mb.pid], title: t('ckWeakStat', names[i]),
      body: t('ckWeakStatSub', ckAnd(off.map((o) => o.name)), off.length, S[ks[0]], st[i][STAT_KEYS[ks[0]]], S[ks[1]], st[i][STAT_KEYS[ks[1]]]), fixes: f ? [f] : [] });
  });

  // 4. no move of its own type
  team.forEach((mb, i) => {
    const own = memberTypes(mb).filter((x) => x <= 18);
    if (!atk[i].length || atk[i].some((o) => own.includes(o.type))) return;
    const f = fix(i, weakest(i, atk[i]), (x) => (own.includes(x.type) ? 1 : 0.05));
    F.push({ sev: 'warn', who: [mb.pid], title: t('ckNoStab', names[i]), body: t('ckNoStabSub'), fixes: f ? [f] : [] });
  });

  // 5. only physical or only special attacks
  const attackers = atk.map((ms, i) => ({ i, ms })).filter((x) => x.ms.length);
  if (attackers.length >= 3) {
    const cats = new Set(attackers.flatMap((x) => x.ms.map((o) => o.cat)));
    if (cats.size === 1) {
      const phys = cats.has(2), want = phys ? 3 : 2, sk = phys ? 'spa' : 'atk', other = phys ? 'atk' : 'spa';
      // the member whose other attacking stat is relatively best switches its weakest move
      const pick = attackers.slice().sort((a, b) => st[b.i][sk] / st[b.i][other] - st[a.i][sk] / st[a.i][other])[0];
      const f = fix(pick.i, weakest(pick.i, pick.ms), (x) => (x.cat === want ? 1 : 0) * newType(pick.i)(x));
      F.push({ sev: 'tip', who: [], title: t(phys ? 'ckPhys' : 'ckSpec'), body: phys ? t('ckPhysSub', G.gen >= 3) : t('ckSpecSub'), fixes: f ? [f] : [] });
    }
  }

  // 6. types nobody hits super effectively, and who could learn something for them
  if (gaps.length) {
    const fixes = [];
    for (const d of gaps.slice(0, 3)) {
      if (gaps.slice(0, gaps.indexOf(d)).some((e) => fixes.some((f) => f.sug.some((o) => effVs(o.type, [d], 0) >= 2)))) continue; // covered by an earlier idea
      const hits = (x) => (effVs(x.type, [d], 0) >= 2 ? 1 : 0);
      let best = null;
      team.forEach((mb, i) => {
        if (!atk[i].length || fixes.some((f) => f.i === i)) return;
        // it would give up its weakest move (never the last of its own type)
        const from = weakest(i, atk[i]);
        const sug = from && ckSuggest(mb, team, hits, 1, from)[0];
        if (sug && (!best || ckValue(mb, sug, st[i]) > best.v)) best = { i, from, v: ckValue(mb, sug, st[i]) };
      });
      const f = best && fix(best.i, best.from, hits, 1, true); // naming a move again here says what it is good for
      if (f) fixes.push({ ...f, dt: d });
    }
    F.push({ sev: 'warn', who: [], types: gaps, title: t('ckGaps', gaps.length), body: fixes.length ? t('ckGapsSub') : '', fixes });
  }

  // 7. weaknesses three or more share
  const weak = sharedWeak(defTable(team));
  if (weak.length) F.push({ sev: 'warn', who: [], types: weak.map((r) => r.at), title: t('ckWeak'), body: t('ckWeakSub'), fixes: [] });

  // 8. the same type three times, or two members with the same types
  const tcount = new Map();
  team.forEach((mb) => memberTypes(mb).filter((x) => x <= 18).forEach((x) => tcount.set(x, (tcount.get(x) || 0) + 1)));
  for (const [ty, n] of tcount) if (n >= 3) F.push({ sev: 'tip', who: team.filter((mb) => memberTypes(mb).includes(ty)).map((mb) => mb.pid), title: t('ckStack', tname(ty), n), body: t('ckStackSub'), fixes: [] });
  const key = (mb) => memberTypes(mb).slice().sort().join('/');
  for (let i = 0; i < team.length; i++) for (let j = i + 1; j < team.length; j++) {
    if (key(team[i]) !== key(team[j]) || memberTypes(team[i]).some((ty) => tcount.get(ty) >= 3)) continue;
    F.push({ sev: 'tip', who: [team[i].pid, team[j].pid], title: t('ckSame', names[i], names[j]), body: t('ckStackSub'), fixes: [] });
  }
  // 9. one attacking type on three or more members (not counting a move they share: that has its own card)
  const solo = atk.map((ms) => new Set(ms.filter((o) => byMove.get(o.id).length < 2).map((o) => o.type)));
  const acount = new Map();
  types.forEach((s) => s.forEach((x) => acount.set(x, (acount.get(x) || 0) + 1)));
  for (const [ty, n] of acount) {
    if (n < 3 || solo.filter((s) => s.has(ty)).length < 2) continue;
    F.push({ sev: 'tip', who: team.filter((_, i) => types[i].has(ty)).map((mb) => mb.pid), title: t('ckAtkStack', tname(ty), n), body: t('ckAtkStackSub'), fixes: [] });
  }
  // 10. several moves of one type on one member: the strongest stays, another type reaches more
  team.forEach((mb, i) => {
    const by = new Map();
    atk[i].forEach((o) => { if (!by.has(o.type)) by.set(o.type, []); if (!by.get(o.type).includes(o)) by.get(o.type).push(o); });
    for (const [ty, ms] of by) {
      if (ms.length < 2) continue;
      const rest = ms.slice().sort((a, b) => ckValue(mb, b, st[i]) - ckValue(mb, a, st[i])).slice(1);
      const f = fix(i, weakest(i, rest), (x) => (x.type === ty ? 0 : 1) * newType(i)(x));
      F.push({ sev: 'tip', who: [mb.pid], title: t('ckSameType', names[i], tname(ty), ms.length), body: t('ckSameTypeSub'), fixes: f ? [f] : [] });
    }
  });
  // 11. the same move more than once on one member, and moves far weaker than what it can use now
  team.forEach((mb, i) => {
    const ids = mb.mv.filter(Boolean), dup = [...new Set(ids.filter((id, k) => ids.indexOf(id) !== k))].map(mv).filter(Boolean);
    dup.forEach((o) => {
      const f = isFixed(i, o) ? null : fix(i, o, newType(i), 2, false, true);
      F.push({ sev: 'warn', who: [mb.pid], title: t('ckDup', names[i], o.name), body: t('ckDupSub'), fixes: f ? [f] : [] });
      if (!f) fixed.add(i + '|' + o.id);
    });
    const best = ckSuggest(mb, team, () => 1, 1, null, true)[0], top = best ? ckValue(mb, best, st[i]) * (CK_COST[best.id] || 1) : 0;
    const weakMs = atk[i].filter((o) => !isFixed(i, o) && !isKept(i, o) && !dup.includes(o) && ckValue(mb, o, st[i]) < top * 0.6);
    if (!weakMs.length) return;
    const f = fix(i, weakest(i, weakMs), newType(i), 2, false, true);
    F.push({ sev: 'tip', who: [mb.pid], title: t('ckWeakMoves', names[i], ckAnd(weakMs.map((o) => o.name)), weakMs.length), body: t('ckWeakMovesSub'), fixes: f ? [f] : [] });
  });
  return { F, anyAtk };
}

function teamCheckHtml(team) {
  const { F, anyAtk } = teamCheck(team);
  const fixRow = (f) => `<div class="ckfix">${spr(team[f.i].pid, 30, team[f.i].shiny)}<div class="grow"><span class="ckfor">${f.dt ? `${pill(f.dt, 'xs')} ` : ''}${esc(t('ckInstead', monName(team[f.i].pid), f.from.name))}</span>
    <div class="ckmv">${f.sug.map((o) => `<button data-act="ckswap" data-i="${f.i}" data-from="${f.from.id}" data-to="${o.id}">${pill(o.type, 'xs')}<span>${esc(o.name)}</span>${ICON.swap}</button>`).join('')}</div></div></div>`;
  const card = (x) => `<div class="card ck ${x.sev}"><div class="ckh"><span class="ckic" aria-hidden="true">${x.sev === 'warn' ? '!' : 'i'}</span><div class="grow"><b>${esc(x.title)}</b>${x.types ? `<div class="tps">${x.types.map((d) => pill(d, 'xs')).join('')}</div>` : ''}${x.body ? `<p>${esc(x.body)}</p>` : ''}</div>${x.who.length ? `<span class="ckwho">${x.who.slice(0, 3).map((p) => spr(p, 36)).join('')}</span>` : ''}</div>${x.fixes.map(fixRow).join('')}</div>`;
  return `${anyAtk ? '' : `<p class="note">${esc(t('ckNoMoves'))}</p>`}
  ${F.length ? F.map(card).join('') : `<p class="note ckok">${esc(t('ckAllGood'))}</p>`}
  ${F.some((x) => x.fixes.length) ? noteI(t('ckNoteShort'), t('ckNote', isChamp())) : ''}`;
}
// a suggestion tapped: the move takes the old one's place
function ckSwap(tm, b) {
  const mb = tm.mons[+b.dataset.i], from = +b.dataset.from, to = +b.dataset.to;
  const k = mb ? mb.mv.indexOf(from) : -1;
  if (k < 0) return false;
  mb.mv[k] = to;
  saveTeams();
  toast(t('ckSwapped', moveName(from), moveName(to)));
  return true;
}
