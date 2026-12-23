// The bot of frontier_sim.mjs: picks rooms, moves, rewards and items by simple rules. Runs inside the app's own script.
// o.careful: it clears the whole floor before it meets the rival, catches whatever it can and heals up first, the way a
// person plays who wants to be safe.
(() => {

const eng = battleEngine();
const gen = (run) => frRegion(run.r).gen;
const mvVal = (run, ty, id, foeTypes) => { const o = MOVE.get(id); if (!o || !o.power || o.cat === 1) return o && o.id===73 ? 5 : 0; let v = o.power * (o.hits||1) * ((o.acc || 100) / 100) * (ty.includes(o.type) ? 1.5 : 1); if (foeTypes) v *= bEff(o.type, foeTypes, gen(run)); if (id === 63) v *= 0.45; if (id === 120 || id === 153) v = 1; return v; };
const setVal = (run, m, foes) => m.egg ? 0 : foes.reduce((a, f) => { const mine = frTypesOf(run, m), th = frTypes0(run, f.pid); const off = Math.max(1,...m.m.map((id) => mvVal(run, mine, id, th))); const def = Math.max(...th.map((x) => bEff(x, mine, gen(run)))); return a + off / 60 / Math.max(.4, def); }, 0) * (m.lv/50) * m.hp;
const frTypes0 = (run, pid) => rcTypes(pid, gen(run));
function battle(run, skill) {
  return new Promise((res, rej) => {
    const kind = frKindNow(run), foe = frFoeNow(run), R = frRegion(run.r);
    const st = { fr: true, id: 'x' + Math.random(), ko: {}, turn: 0, end: null, over: '' };
    if (foe.b) { st.foeB = frBoss(R, foe.b); st.foeD = FR_GD[R.g]; }
    // order the party
    run.party.sort((a, b) => !!a.egg - !!b.egg || (b.hp > 0) - (a.hp > 0) || setVal(run, b, foe.team.slice(0, 2)) - setVal(run, a, foe.team.slice(0, 2)));
    run.phase = 'battle'; frSave(run);
    const msg = frMsg(st), alive = frAlive(run);
    if (!alive.length) return rej(new Error('nobody can fight: ' + JSON.stringify({ floor: run.floor, node: frRoom(run).k, party: run.party.map((m) => (m.egg ? 'egg' : m.pid) + ':' + m.hp), box: frBoxed(run).length, was: run.trace })));
    st.pids = { p1: msg.p1.team.map((x) => x.pid), p2: msg.p2.team.map((x) => x.pid) };
    let lastSw = -5, tries = 0;
    const to = setTimeout(() => { off(); rej(new Error('stuck ' + JSON.stringify(st.req||{}).slice(0,500))); }, 60000);
    const off = eng.on((m) => {
      if (m.id !== st.id) return;
      if (m.t === 'started') { st.names = { p1: m.p1.map(bid), p2: m.p2.map(bid) }; return; }
      if (m.t === 'error') { clearTimeout(to); off(); rej(new Error('engine ' + m.msg)); return; }
      if (m.end) st.end = m.end;
      frSaw(st, m.items);
      for (const it of m.items) { if (it.snap) st.snap = it.snap; if (it.k === 'turn') st.turn = +it.a[0]; if (it.k === 'win') st.over = it.a[0] === BATTLE_ME ? 'win' : 'loss'; if (it.k === 'tie') st.over = 'tie'; if (it.k==='error') tries++; }
      if (st.over && m.end) { clearTimeout(to); off(); st.kind = kind; res(st); return; }
      if (!m.request || m.request.wait) return;
      const req = st.req = m.request, mons = req.side.pokemon;
      const foeA = st.snap && st.snap.p2.active, ft = foeA ? foeA.types.map(typeIdOf).filter(Boolean) : [];
      const val = (p) => { const pid = bPid(st, 'p1', p.details.split(',')[0]), ty = frTypes0(run, pid); const off = Math.max(1, ...p.moves.map((x) => { const o = moveOf(x); return o ? mvVal(run, ty, o.id, ft) : 0; })), def = Math.max(1/4,...ft.map((x) => bEff(x, ty, gen(run)))); const [h, mx] = p.condition.split(' ')[0].split('/').map(Number); const lv = +((p.details.match(/, L(\d+)/)||[])[1]||100); return off / def * (0.3 + h / (mx || 1)) * lv; };
      const hpOf = (p) => { const [h, mx] = p.condition.split(' ')[0].split('/').map(Number); return h / (mx || 1); };
      const bench = mons.map((p, i) => [p, i]).filter(([p]) => !p.active && !p.condition.endsWith(' fnt'));
      let c = 'default';
      if (tries < 3) {
      if (req.forceSwitch) { if (bench.length) c = 'switch ' + (bench.sort((a, b) => val(b[0]) - val(a[0]))[0][1] + 1); }
      else if (req.active) {
        const a = req.active[0], cur = mons.find((p) => p.active), pid = bPid(st, 'p1', cur.details.split(',')[0]), ty = frTypes0(run, pid);
        const opts = a.moves.map((x, i) => [i, x.disabled || x.pp === 0 ? -1 : (moveOf(x.id) ? mvVal(run, ty, moveOf(x.id).id, ft) : 1) + Math.random()]).sort((x, y) => y[1] - x[1]);
        c = 'move ' + (opts[0][0] + 1);
        const top = !a.trapped && bench.length && st.turn - lastSw > 2 && skill ? bench.sort((p, q) => val(q[0]) - val(p[0]))[0] : null;
        if (top && val(top[0]) > 2.6 * val(cur)) { c = 'switch ' + (top[1] + 1); lastSw = st.turn; }
        // where fainting is for good, a badly hurt one goes back to the bench
        else if (!a.trapped && hpOf(cur) < 0.4 && st.turn - lastSw > 1 && bench.some(([q]) => hpOf(q) > 0.6)) { c = 'switch ' + (bench.filter(([q]) => hpOf(q) > 0.6).sort((p, q) => val(q[0]) - val(p[0]))[0][1] + 1); lastSw = st.turn; }
        else if (kind==='boss' && a.canDynamax && bench.length < 2) c += ' dynamax'; else if (kind==='boss' && a.canTerastallize) c += ' terastallize';
      } }
      tries = 0;
      eng.send({ t: 'choose', id: st.id, choice: c });
    });
    eng.send({ t: 'start', id: st.id, ...msg });
  });
}
// the best ones into the team, the others into the box; any: also swap, not only fill empty places. Everybody can see
// whose shape waits at the end of the floor, so whoever is good against that one goes first.
const fit = (m, run) => (m.egg ? 1 : worth(m) * (0.35 + 0.65 * m.hp) * (1 + 0.1 * (m.b || []).filter((x) => x[0] !== 'x').length) * Math.sqrt(Math.max(1, setVal(run, m, bossTeam(frBoss(frRegion(run.r), frFloor(run).boss), frStarterKey(run)).map((p) => ({ pid: p[0] }))))));
function pickTeam(run, any) {
  const box = frBoxed(run), cap = frCap(run);
  if (any) { const all = [...run.party, ...box].sort((a, b) => fit(b, run) - fit(a, run)); run.party = all.slice(0, cap); run.box = all.slice(cap); return; }
  while (box.length && run.party.length < cap) frFromBox(run, box.slice().sort((a, b) => fit(b, run) - fit(a, run))[0].u);
}
function doQueue(run) {
  let g = 0;
  while (run.queue.length && g++ < 100) {
    const q = run.queue.shift();
    if (q.k === 'full') { frBoxed(run).push(q.mon); pickTeam(run, 1); continue; }
    const m = frMem(run, q.u); if (!m) continue;
    if (q.k === 'evo') { if (q.morph) frMorph(run, m, q.to[0]); else frEvolve(run, m, frRand(q.to)); continue; }
    learn(run, m, q.mv);
  }
}
function learn(run, m, id) { const ty = frTypes0(run, m.pid); const val = (x) => mvVal(run, ty, x) * (m.m.some((y) => y !== x && MOVE.get(y).type === MOVE.get(x).type && mvVal(run, ty, y) > mvVal(run, ty, x)) ? .5 : 1); if (m.m.includes(id)) return; if (m.m.length < 4) { m.m.push(id); return; } const w = m.m.map((x, i) => [i, val(x)]).sort((a, b) => a[1] - b[1])[0]; if (mvVal(run, ty, id) > w[1]) m.m[w[0]] = id; }
function useStuff(run, big) {
  for (const m of run.party) { if (m.egg) continue; for (const k of ['potion', 'super', 'hyper', 'max']) while (m.hp > 0 && m.hp < (big ? .7 : .55) && frUse(run, m, k)); }
  const best = frAlive(run).sort((a, b) => a.lv - b.lv); for (const m of best) while (run.bag.candy && frUse(run, m, 'candy')) doQueue(run);
  for (const mv of run.tms.splice(0)) { const c = run.party.filter((m) => frCanTm(run, m, mv)).sort((a, b) => mvVal(run, frTypes0(run, b.pid), mv) - mvVal(run, frTypes0(run, a.pid), mv))[0]; if (c) learn(run, c, mv); }
  for (const i of run.held.slice()) { const m = frAlive(run).filter((x) => !x.i).sort((a, b) => b.lv - a.lv)[0]; if (m && ![264,274,197].includes(i)) frHold(run, m, i); }
}
const worth = (m) => MON.get(m.pid).stats.reduce((a, b) => a + b) * m.lv;
// boons: a new shape for the weakest, everything else for the best one that has the fewest
function orbs(run) {
  for (const id of run.orbs.splice(0)) {
    const l = run.party.filter((m) => !m.egg).sort((a, b) => worth(b) * (1 - 0.12 * (b.b || []).length) - worth(a) * (1 - 0.12 * (a.b || []).length));
    const can = l.filter((m) => frTakes(run, m, id));
    if (!can.length) continue;
    frGiveBoon(run, ['morph', 'miracle', 'bloom'].includes(id) ? can[can.length - 1] : can[0], id);
    doQueue(run);
  }
}
function special(run, sp, hp) {
  if (sp.k === 'treasure') run.orbs.push(sp.id);
  if (sp.k === 'library') run.orbs.push(sp.ids.sort((a, b) => frBoonTier(frRegion(run.r), b) - frBoonTier(frRegion(run.r), a))[0]);
  if (sp.k === 'curse' && hp > 0.6) { frAlive(run).forEach((m) => { m.hp = Math.max(0.05, m.hp - 0.2); }); const c = sp.cards[0]; if (c.k === 'x') { const m = frRand(frAlive(run)); frGiveBoon(run, m, frRollCurse(run, m)); } else frTakeCard(run, c); }
  if (sp.k === 'sacrifice') while (!sp.done && sp.n < 5) { const m = frAlive(run).filter((x) => x.hp > FR_SAC[sp.n] + 0.25).sort((a, b) => b.hp - a.hp)[0]; if (!m) break; frSacrifice(run, sp, m); }
  if (sp.k === 'dice') frRollDie(run, sp);
  if (sp.k === 'arcade') while (!sp.done && run.money > sp.price * 6) frSpin(run, sp);
  if (sp.k === 'lab') frInject(run, sp, run.party.filter((m) => !m.egg).sort((a, b) => worth(a) - worth(b))[0]);
  doQueue(run);
  orbs(run);
}
function deal(run) {
  const d = run.deal, T3 = (id) => frBoonTier(frRegion(run.r), id);
  if (d.k === 'light') run.orbs.push(d.ids.sort((a, b) => T3(b) - T3(a))[0]);
  else {
    const o = d.offers.filter((x) => ['heart', 'curse', 'blood', 'purse', 'bag'].includes(x.pay)).sort((a, b) => T3(b.id) - T3(a.id))[0], m = o && run.party.filter((x) => frTakes(run, x, o.id)).sort((a, b) => worth(b) - worth(a))[0];
    if (o && m && Math.random() < 0.6) { m.b = m.b || []; frPay(run, o, m); frGiveBoon(run, m, o.id); } else run.spurned = 1;
  }
  run.deal = null;
  doQueue(run);
  orbs(run);
}
// whoever wants to come along gets the Friend Ball until it holds
function friend(run) { while (!frThrow(run, run.catch, 'friend').ok); run.catch = null; doQueue(run); }
function cards(run) { const w = { boon: 8.5, charm: 7, held: 6, tm: 5, money: 2, bag: 5.5 }; const c = run.cards.slice().sort((a, b) => w[b.k] - w[a.k])[0]; frTakeCard(run, c); orbs(run); }
window.playRun = async (rk, rank, starter, o = {}) => {
  await frLoad(frRegion(rk));
  store.set('fr.meta', { rank: 3, n: {}, open: o.open ? FR_LOCKS.map((x) => x.id) : [] });
  let run = frStart(rk, rank, starter), log = [], fights = [], guard = 0, battles = 0, left = new Set(), rooms = 0, wl = {};
  while (guard++ < 1500) {
    if (o.hook) o.hook(run);
    doQueue(run);
    if (run.phase === 'deal') { deal(run); frToMap(run); continue; }
    if (run.phase === 'floor') { log.push({ f: run.floor, at: 'start', lv: run.party.map((m) => m.lv).join('/') }); frSetOff(run); if (run.phase === 'box') { pickTeam(run, 1); run.phase = 'map'; } else pickTeam(run, 1); }
    if (run.phase === 'map') { pickTeam(run, 1);
      const M = run.map, N = M.nodes, hp = frAlive(run).reduce((a, m) => a + m.hp, 0) / run.party.length;
      if (M.beat) { frDown(run); left = new Set(); continue; }
      const open = frReach(run).filter((i) => !N[i].done && N[i].k !== 'boss' && !left.has(i)), center = open.find((i) => N[i].k === 'center'), boss = frReach(run).includes(frBossNode(run));
      // explores the whole floor while it is healthy, keeps the Center for when it hurts, then takes the boss
      const sc = (i) => { const k = N[i].k; return Math.random() + ({ meet: hp > 0.5 ? 7 : 1, wild: 3, trainer: 4, elite: hp > 0.75 ? 4.5 : 0.5, event: 4, treasure: 8, secret: 9, library: 5, alpha: hp > 0.6 ? 4.5 : 1, curse: hp > 0.75 ? 4 : 1, sacrifice: hp > 0.75 ? 4 : 1, dice: 3.5, arcade: 3.5, lab: 4, mart: run.money > 1500 ? 4 : 2, center: hp < 0.6 ? 9 : -5 }[k] || 0); };
      const fightK = ['meet', 'wild', 'trainer', 'elite', 'alpha'], last = (i) => (o.careful && N[i].k === 'elite' ? -50 : 0), go = open.filter((i) => i !== center && !(fightK.includes(N[i].k) && hp < 0.45 && boss)).sort((a, b) => sc(b) + last(b) - sc(a) - last(a))[0];
      if (center != null && (hp < 0.55 || (go == null && hp < 0.9) || (o.careful && go != null && N[go].k === 'elite' && hp < 0.85))) { rooms++; frEnter(run, center); }
      else if (go != null) { if (N[go].v) left.add(go); rooms++; frEnter(run, go); if (N[go].k === 'mart' || N[go].k === 'event' || N[go].sp) left.add(go); }
      else { frEnterBoss(run); const b = frFoeNow(run); log.push({ f: run.floor, boss: b.b, lvs: b.team.map((x) => x.lv).join('/'), you: run.party.map((m) => m.lv + (m.hp < 1 ? '(' + Math.round(m.hp * 100) + ')' : '')).join(' '), money: run.money, bag: JSON.stringify(run.bag), rooms }); }
    }
    if (run.phase === 'reward') { cards(run); frToMap(run); continue; }
    if (run.phase === 'center') { frHeal(run); { const c = run.map.nodes[run.node]; if (run.charms.includes('card') && !c.again) c.again = 1; else c.done = 1; } pickTeam(run, 1); frToMap(run); continue; }
    if (run.phase === 'mart') { const sh = run.map.nodes[run.node].shop; for (const k of ['hyper', 'super', 'potion', 'candy', 'tm', 'held', 'super', 'hyper']) { const x = sh.find((y) => y.k === k && y.n); if (x && run.money > x.p + 200) frBuy(run, x); } for (let g=0; g<12; g++) for (const k of ['hyper','max','super']) { const x = sh.find((y) => y.k === k && y.n); if (x && run.money > x.p + (run.floor > 7 ? 0 : 1500)) frBuy(run, x); } useStuff(run); frToMap(run); continue; }
    if (run.phase === 'special') { special(run, run.map.nodes[run.node].sp, frAlive(run).reduce((a, m) => a + m.hp, 0) / run.party.length); frToMap(run); continue; }
    if (run.phase === 'event') { const ev = run.map.nodes[run.node].ev; if (ev.k === 'legend' || ev.k === 'gamble' || (ev.k === 'trade')) { frToMap(run); continue; } if (ev.k === 'tutor') { const c = run.party.filter((m) => frCanTm(run, m, ev.mv))[0]; if (c) learn(run, c, ev.mv); } else frEventGo(run, ev); if (run.cards) cards(run); frToMap(run); continue; }
    if (run.phase === 'meet') { const n = frRoom(run), how = n.done ? 'gone' : frMeetGo(run); if (how === 'gone') { frToMap(run); continue; } if (how === 'come') { friend(run); frAfterNext(run); continue; } run.phase = 'foe'; }
    if (run.phase === 'foe') {
      const kind = frKindNow(run); useStuff(run, kind === 'boss' || kind === 'elite');
      frSave(run);
      const f = frFoeNow(run), team = () => run.party.filter((m) => !m.egg), sum = () => team().reduce((a, m) => a + m.hp, 0), was = { hp: sum(), n: team().filter((m) => m.hp > 0).length, lv: team().map((m) => m.lv).sort((a, b) => b - a).slice(0, 3) };
      const st = await battle(run, o.skill !== 0); battles++;
      frRecord(st);
      run = frRun();
      if (kind === 'boss' || kind === 'elite') fights.push({ k: kind, f: run.floor, hall: f.b && kind === 'boss' ? frRuleOf(frBoss(frRegion(rk), f.b)) || 'champion' : '', n: was.n, foes: f.team.length, me: was.lv.reduce((a, x) => a + x, 0) / was.lv.length, foe: Math.max(...f.team.map((x) => x.lv)), cost: was.n ? Math.max(0, was.hp - sum()) / was.n : 1, won: st.over === 'win' ? 1 : 0 });
      wl[kind] = (wl[kind] || 0) + 1;
      if (run.phase === 'foe') continue;
      if (run.phase === 'over') { log.push({ lost: frRoom(run).k === 'meet' ? 'meet' : kind, to: f.b || f.team.map((x) => MON.get(x.pid).name + x.lv).join(), f: run.floor, turn: st.turn, you: run.party.map((m) => (m.egg ? 'egg' : MON.get(m.pid).name) + m.lv).join(' ') }); break; }
      doQueue(run);
      if (run.catch && run.catch.friend) friend(run);
      if (run.catch) { const c = run.catch; while (['ball', 'great', 'ultra'].some((k) => run.bag[k]) && !run.party.some((m) => m.pid === c.pid)) { const r = frThrow(run, c, ['ball', 'great', 'ultra'].find((k) => run.bag[k])); if (r.ok || r.fled) break; } doQueue(run); }
      if (run.cards) cards(run);
      frAfterNext(run);
      if (run.phase === 'won') { log.push({ won: 1, you: run.party.map((m) => (m.egg ? 'egg' : MON.get(m.pid).name) + m.lv).join(' ') }); break; }
      frSave(run);
    }
  }
  return { rooms, fights, rk, rank, starter, floor: run.floor, bi: run.map.bi, won: run.phase === 'won', lost: (run.lost || []).length, boons: [...run.party, ...frBoxed(run)].reduce((a, m) => a + (m.b || []).filter((x) => x[0] !== 'x').length, 0), battles, wl, caught: run.st.caught, money: run.money, log };
};
})();
