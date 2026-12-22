// The bot of frontier_sim.mjs: picks rooms, moves, rewards and items by simple rules. Runs inside the app's own script.
(() => {

const eng = battleEngine();
const gen = (run) => frRegion(run.r).gen;
const mvVal = (run, ty, id, foeTypes) => { const o = MOVE.get(id); if (!o || !o.power || o.cat === 1) return o && o.id===73 ? 5 : 0; let v = o.power * (o.hits||1) * ((o.acc || 100) / 100) * (ty.includes(o.type) ? 1.5 : 1); if (foeTypes) v *= bEff(o.type, foeTypes, gen(run)); if ([63,120,153].includes(id)) v*=0.45; return v; };
const setVal = (run, m, foes) => m.egg ? 0 : foes.reduce((a, f) => { const mine = frTypes0(run, m.pid), th = frTypes0(run, f.pid); const off = Math.max(1,...m.m.map((id) => mvVal(run, mine, id, th))); const def = Math.max(...th.map((x) => bEff(x, mine, gen(run)))); return a + off / 60 / Math.max(.4, def); }, 0) * (m.lv/50) * m.hp;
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
    st.pids = { p1: msg.p1.team.map((x) => x.pid), p2: msg.p2.team.map((x) => x.pid) };
    let lastSw = -5, tries = 0;
    const to = setTimeout(() => { off(); rej(new Error('stuck ' + JSON.stringify(st.req||{}).slice(0,500))); }, 60000);
    const off = eng.on((m) => {
      if (m.id !== st.id) return;
      if (m.t === 'started') { st.names = { p1: m.p1.map(bid), p2: m.p2.map(bid) }; return; }
      if (m.t === 'error') { clearTimeout(to); off(); rej(new Error('engine ' + m.msg)); return; }
      if (m.end) st.end = m.end;
      for (const it of m.items) { if (it.snap) st.snap = it.snap; if (it.k === 'turn') st.turn = +it.a[0]; if (it.k === 'win') st.over = it.a[0] === BATTLE_ME ? 'win' : 'loss'; if (it.k === 'tie') st.over = 'tie'; if (it.k==='error') tries++; }
      if (st.over && m.end) { clearTimeout(to); off(); st.kind = kind; res(st); return; }
      if (!m.request || m.request.wait) return;
      const req = st.req = m.request, mons = req.side.pokemon;
      const foeA = st.snap && st.snap.p2.active, ft = foeA ? foeA.types.map(typeIdOf).filter(Boolean) : [];
      const val = (p) => { const pid = bPid(st, 'p1', p.details.split(',')[0]), ty = frTypes0(run, pid); const off = Math.max(1, ...p.moves.map((x) => { const o = moveOf(x); return o ? mvVal(run, ty, o.id, ft) : 0; })), def = Math.max(1/4,...ft.map((x) => bEff(x, ty, gen(run)))); const [h, mx] = p.condition.split(' ')[0].split('/').map(Number); const lv = +((p.details.match(/, L(\d+)/)||[])[1]||100); return off / def * (0.3 + h / (mx || 1)) * lv; };
      const bench = mons.map((p, i) => [p, i]).filter(([p]) => !p.active && !p.condition.endsWith(' fnt'));
      let c = 'default';
      if (tries < 3) {
      if (req.forceSwitch) { if (bench.length) c = 'switch ' + (bench.sort((a, b) => val(b[0]) - val(a[0]))[0][1] + 1); }
      else if (req.active) {
        const a = req.active[0], cur = mons.find((p) => p.active), pid = bPid(st, 'p1', cur.details.split(',')[0]), ty = frTypes0(run, pid);
        const opts = a.moves.map((x, i) => [i, x.disabled || x.pp === 0 ? -1 : (moveOf(x.id) ? mvVal(run, ty, moveOf(x.id).id, ft) : 1) + Math.random()]).sort((x, y) => y[1] - x[1]);
        c = 'move ' + (opts[0][0] + 1);
        if (!a.trapped && bench.length && st.turn - lastSw > 2 && skill) { const b = bench.sort((p, q) => val(q[0]) - val(p[0]))[0]; if (val(b[0]) > 2.6 * val(cur)) { c = 'switch ' + (b[1] + 1); lastSw = st.turn; } }
        else if (kind==='boss' && a.canDynamax && bench.length < 2) c += ' dynamax'; else if (kind==='boss' && a.canTerastallize) c += ' terastallize';
      } }
      tries = 0;
      eng.send({ t: 'choose', id: st.id, choice: c });
    });
    eng.send({ t: 'start', id: st.id, ...msg });
  });
}
function doQueue(run) {
  let g = 0;
  while (run.queue.length && g++ < 100) {
    const q = run.queue.shift();
    if (q.k === 'full') { const all = [...run.party.filter((m) => !m.egg), q.mon]; const w = all.sort((a, b) => MON.get(a.pid).stats.reduce((x,y)=>x+y) * a.lv - MON.get(b.pid).stats.reduce((x,y)=>x+y) * b.lv)[0]; if (w !== q.mon) { run.party = run.party.filter((m) => m !== w); run.party.push(q.mon); } continue; }
    const m = frMem(run, q.u); if (!m) continue;
    if (q.k === 'evo') { frEvolve(run, m, frRand(q.to)); continue; }
    learn(run, m, q.mv);
  }
}
function learn(run, m, id) { const ty = frTypes0(run, m.pid); const val = (x) => mvVal(run, ty, x) * (m.m.some((y) => y !== x && MOVE.get(y).type === MOVE.get(x).type && mvVal(run, ty, y) > mvVal(run, ty, x)) ? .5 : 1); if (m.m.includes(id)) return; if (m.m.length < 4) { m.m.push(id); return; } const w = m.m.map((x, i) => [i, val(x)]).sort((a, b) => a[1] - b[1])[0]; if (mvVal(run, ty, id) > w[1]) m.m[w[0]] = id; }
function useStuff(run, big) {
  for (const m of run.party) { if (m.egg) continue; for (const k of ['revive', 'maxrev']) if (m.hp <= 0 && (big || frAlive(run).length < 3)) frUse(run, m, k); for (const k of ['potion', 'super', 'hyper']) while (m.hp > 0 && m.hp < (big ? .7 : .45) && frUse(run, m, k)); }
  const best = frAlive(run).sort((a, b) => a.lv - b.lv); for (const m of best) while (run.bag.candy && frUse(run, m, 'candy')) doQueue(run);
  for (const mv of run.tms.splice(0)) { const c = run.party.filter((m) => frCanTm(run, m, mv)).sort((a, b) => mvVal(run, frTypes0(run, b.pid), mv) - mvVal(run, frTypes0(run, a.pid), mv))[0]; if (c) learn(run, c, mv); }
  for (const i of run.held.slice()) { const m = frAlive(run).filter((x) => !x.i).sort((a, b) => b.lv - a.lv)[0]; if (m && ![264,274,197].includes(i)) frHold(run, m, i); }
}
function cards(run) { const w = { pal: 8, charm: 7, held: 6, tm: 5, money: 2, bag: 7 }; const c = run.cards.slice().sort((a, b) => w[b.k] - w[a.k])[0]; frTakeCard(run, c); }
window.playRun = async (rk, rank, starter, o = {}) => {
  await frLoad(frRegion(rk));
  store.set('fr.meta', { rank: 3 });
  let run = frStart(rk, rank, starter), log = [], guard = 0, battles = 0, wl = {};
  while (guard++ < 400) {
    if (o.hook) o.hook(run);
    doQueue(run);
    if (run.phase === 'gift') { cards(run); run.phase='floor'; }
    if (run.phase === 'floor') { log.push({ f: run.floor, at: 'start', lv: run.party.map((m) => m.lv).join('/') }); run.phase = 'map'; }
    if (run.phase === 'map' || run.phase === 'between') {
      if (run.phase === 'between' || frAtBoss(run)) { frEnterBoss(run); const b = frFoeNow(run); log.push({ f: run.floor, boss: b.b, lvs: b.team.map((x) => x.lv).join('/'), you: run.party.map((m) => m.lv + (m.hp < 1 ? '(' + Math.round(m.hp * 100) + ')' : '')).join(' '), money: run.money, bag: JSON.stringify(run.bag) }); }
      else { const al = frAlive(run), hp = al.reduce((a, m) => a + m.hp, 0) / run.party.length;
        const sc = (i) => { const n = run.map.nodes[i]; return Math.random() * 1.5 + ({ wild: run.party.length < 5 ? 5 : 3, trainer: hp > .6 ? 4 : 1.5, elite: hp > .75 ? 4.5 : 0, event: 3.5, mart: run.money > 1500 ? 4 : 1, center: hp < .75 ? 7 : 2 }[n.k]); };
        const r = frReach(run).sort((a, b) => sc(b) - sc(a))[0]; frEnter(run, r); }
    }
    if (run.phase === 'center') { frHeal(run); run.phase = 'map'; continue; }
    if (run.phase === 'mart') { const sh = run.map.nodes[run.node].shop; for (const k of ['revive', 'hyper', 'super', 'potion', 'candy', 'tm', 'held', 'ultra', 'great', 'ball', 'revive', 'super','hyper']) { const x = sh.find((y) => y.k === k); if (x && run.money > x.p + 200) frBuy(run, x); } for (let g=0; g<12; g++) for (const k of ['revive','hyper','super']) { const x = sh.find((y) => y.k === k); if (x && run.money > x.p + 1500 && (run.bag[k]||0) < 8) frBuy(run, x); } useStuff(run); run.phase = 'map'; continue; }
    if (run.phase === 'event') { const ev = run.map.nodes[run.node].ev; if (ev.k === 'legend' || ev.k === 'gamble' || (ev.k === 'trade')) { run.phase = 'map'; continue; } if (ev.k === 'tutor') { const c = run.party.filter((m) => frCanTm(run, m, ev.mv))[0]; if (c) learn(run, c, ev.mv); } else frEventGo(run, ev); if (run.cards) cards(run); run.phase = 'map'; continue; }
    if (run.phase === 'foe') {
      const kind = frKindNow(run); useStuff(run, kind === 'boss' || kind === 'elite');
      frSave(run);
      const f = frFoeNow(run);
      const st = await battle(run, o.skill !== 0); battles++;
      frRecord(st);
      run = frRun();
      wl[kind] = (wl[kind] || 0) + 1;
      if (run.phase === 'foe') continue;
      if (run.phase === 'over') { log.push({ lost: kind, to: f.b || f.team.map((x) => MON.get(x.pid).name + x.lv).join(), f: run.floor, turn: st.turn, you: run.party.map((m) => (m.egg ? 'egg' : MON.get(m.pid).name) + m.lv).join(' ') }); break; }
      doQueue(run);
      if (run.catch) { const c = run.catch; while (['ball', 'great', 'ultra'].some((k) => run.bag[k]) && (run.party.length < 6 || MON.get(c.pid).stats.reduce((a, b) => a + b) > 430) && !run.party.some((m) => m.pid === c.pid)) { const r = frThrow(run, c, ['ball', 'great', 'ultra'].find((k) => run.bag[k])); if (r.ok || r.fled) break; } doQueue(run); }
      if (run.cards) cards(run);
      frAfterNext(run);
      if (run.phase === 'won') { log.push({ won: 1, you: run.party.map((m) => (m.egg ? 'egg' : MON.get(m.pid).name) + m.lv).join(' ') }); break; }
      frSave(run);
    }
  }
  return { rk, rank, starter, floor: run.floor, bi: run.map.bi, won: run.phase === 'won', battles, wl, caught: run.st.caught, money: run.money, log };
};
})();
