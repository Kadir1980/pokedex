/* ---------------- battle simulator ---------------- */
// Pokémon Showdown's battle engine (MIT) in battle-engine.js, run in a worker; the opponent picks its moves
// like the games' trainers. One page for the whole feature, opened from the banner on the start page.
const CLASSICS = [
  ['hgss', 'red'], ['c', 'red'], ['rb', 'c'], ['c', 'c'], ['rs', 'c'], ['e', 'c1'], ['pt', 'c'], ['bw', 'gh'], ['bw', 'cc'],
  ['b2w2', 'cn'], ['xy', 'c1'], ['oras', 'c'], ['sm', 'c'], ['swsh', 'ca'], ['sv', 'ec'], ['lgpe', 'red'],
];
Object.assign(T.en, {
  bFoeTeams: 'Your teams', bFoeTeam: 'Team', bFoeImport: 'Paste a friend’s team', bFoeImportSub: 'Showdown text; it is saved as a team',
  bSimMine: 'Your Pokémon', bSimRow: (ko, p) => `⌀ ${ko} KOs · faints in ${p}`,
  bCmpAll: (n) => `Test all my teams (${n})`, bCmpTitle: (f) => `Your teams against ${f}`, bCmpRun: 'running…', bCmpWait: 'waiting', bCmpPick: 'Tap a team to use it.',
});
Object.assign(T.de, {
  bFoeTeams: 'Deine Teams', bFoeTeam: 'Team', bFoeImport: 'Team eines Freundes einfügen', bFoeImportSub: 'Showdown-Text; wird als Team gespeichert',
  bSimMine: 'Deine Pokémon', bSimRow: (ko, p) => `⌀ ${ko} K.O. · fällt in ${p}`,
  bCmpAll: (n) => `Alle meine Teams testen (${n})`, bCmpTitle: (f) => `Deine Teams gegen ${f}`, bCmpRun: 'läuft …', bCmpWait: 'wartet', bCmpPick: 'Tippe auf ein Team, um es auszuwählen.',
});
const BSTAT = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const BATTLE_ME = 'You'; // battle text is English
const bid = (x) => String(x).toLowerCase().replace(/[^a-z0-9]/g, '');
const six = (v) => Object.fromEntries(BSTAT.map((k) => [k, v]));
const OTHER_GAMES = new Map(); // game id -> its data, for classic battles from other games
async function gameData(gid) {
  if (GAMES[gid]) { if (gid !== G.id) GAMES[gid].boss.forEach((b) => { b.g = gid; }); return GAMES[gid]; }
  if (!OTHER_GAMES.has(gid)) OTHER_GAMES.set(gid, getJSON(vq(`data/game-${gid}.json`)).then((d) => { d.boss.forEach((b) => { b.g = gid; }); return d; }));
  return OTHER_GAMES.get(gid);
}
const battleFormat = (gid, dbl) => `gen${gameById(gid).gen}${dbl ? 'doubles' : ''}customgame`;
// Doubles from Ruby and Sapphire on; Champions starts in Doubles like VGC, the other games in Singles
// (gid: the game the battle runs in; champ: your team is a Champions team)
const bDblOk = (gid) => (gameById(gid) || {}).gen >= 3;
const bDbl = (gid, champ) => bDblOk(gid) && !!store.get(champ ? 'bdblc' : 'bdbl', !!champ);
// the set of a team member, for the engine
function memberSet(mb, gid) {
  const m = MON.get(mb.pid), gen = gameById(gid).gen, dv = gen <= 2, av = gid === 'lgpe';
  const ivs = {}, evs = {};
  BSTAT.forEach((k, i) => {
    const iv = mb.iv[dv && i === 4 ? 3 : i], ev = mb.ev[dv && i === 4 ? 3 : i] || 0;
    ivs[k] = dv ? Math.min(31, iv * 2 + 1) : iv;
    evs[k] = dv ? Math.min(252, Math.ceil(Math.sqrt(ev))) : av ? 0 : ev;
  });
  return { species: SP[m.sid].name, form: m.pid > 10000 ? m.label : '', level: mb.lv, moves: mb.mv.filter(Boolean).map((id) => (MOVE.get(id) || {}).name).filter(Boolean), ability: (ABIL.get(mb.ab) || {}).name || '', item: mb.item ? INF.items[mb.item] || '' : '', nature: mb.nat || '', ivs, evs, tera: gen >= 9 && gid !== CHAMP && mb.tera && TYPE.get(mb.tera) ? TYPE.get(mb.tera).name : undefined };
}
// a trainer's Pokémon: moves, ability and item from the game; IVs estimated by how strong the trainer is
function bossSet(p, b, gd) {
  const m = MON.get(p[0]), gen = gameById(b.g || G.id).gen;
  let mv = p[2] || [];
  if (!mv.length) {
    const row = gd.learn[p[0]] || gd.learn[SP[m.sid].forms[0]];
    const out = [];
    for (const [l, id] of row ? row[0].slice().sort((a, c) => a[0] - c[0]) : []) { if (l > p[1]) break; const i = out.indexOf(id); if (i >= 0) out.splice(i, 1); out.push(id); }
    mv = out.slice(-4);
  }
  const iv = b.c === 'champ' || b.c === 'e4' || b.id === 'red' ? 31 : b.c === 'gym' ? 20 : 15;
  return { species: SP[m.sid].name, form: m.pid > 10000 ? m.label : '', level: p[1], moves: mv.map((id) => (MOVE.get(id) || {}).name).filter(Boolean), ability: p[3] ? (ABIL.get(p[3]) || {}).name || '' : '', item: p[4] ? INF.items[p[4]] || '' : '', nature: 'Serious', ivs: gen <= 2 ? { hp: 16, atk: 18, def: 16, spa: 16, spd: 16, spe: 16 } : six(iv), evs: six(0), tera: gen >= 9 && p[6] ? (TYPE.get(p[6]) || {}).name : undefined };
}
let BENGINE = null;
// one engine for the app: a worker, or the same script on the page when workers are not allowed
function battleEngine() {
  if (isDE()) loadBattleTextDe();
  if (BENGINE) return BENGINE;
  const subs = new Set(), queue = [];
  let send = null;
  const deliver = (m) => subs.forEach((f) => f(m));
  const onPage = () => {
    const sc = document.createElement('script');
    sc.src = vq('battle-engine.js');
    sc.onload = () => { const eng = self.PdxBattle.create(deliver); send = (m) => setTimeout(() => eng.handle(m)); queue.splice(0).forEach(send); };
    sc.onerror = () => deliver({ t: 'error', msg: t('battleNoEngine') });
    document.head.appendChild(sc);
  };
  try {
    const w = new Worker(vq('battle-engine.js'));
    let ready = false;
    w.onmessage = (e) => {
      if (e.data.t === 'ready') { ready = true; send = (m) => w.postMessage(m); queue.splice(0).forEach(send); } else deliver(e.data);
    };
    w.onerror = () => { if (!ready) { w.terminate(); onPage(); } else deliver({ t: 'error', msg: t('battleNoEngine') }); };
  } catch (e) { onPage(); }
  // the opponent plays like the games' trainers or smart (switches, sets up, uses status), as set on the battle page
  const put = (m) => { if ((m.t === 'start' || m.t === 'auto') && !m.ai) m.ai = store.get('bai', 'smart'); return send ? send(m) : queue.push(m); };
  BENGINE = { send: put, on: (f) => { subs.add(f); return () => subs.delete(f); } };
  return BENGINE;
}
// the opponent the page starts with: the next battle of the run, else Red on Mt. Silver
function defaultFoe() {
  if (runAvail()) { const i = nextFight(runOf()); if (i >= 0) return [G.id, GD.boss[i].id]; }
  return ['hgss', 'red'];
}
function battleTeams() {
  const all = teams().filter((x) => x.mons.length);
  return [...all.filter((x) => x.game === G.id), ...all.filter((x) => x.game !== G.id)];
}
function battleBanner() {
  const tm = battleTeams()[0], lead = tm ? tm.mons[0].pid : 25;
  let foe = 25;
  const [g, id] = defaultFoe(), b = g === G.id ? GD.boss.find((x) => x.id === id) : null;
  if (b) { const p = bossTeam(b); if (p.length) foe = p.reduce((a, x) => (x[1] >= a[1] ? x : a), p[0])[0]; }
  return `<button class="bban" data-go="battle"><span class="bbt"><b>${esc(t('battle'))}</b><small>${esc(t('battleSub'))}</small></span><span class="bbvs" aria-hidden="true"><span class="flip">${spr(lead, 60)}</span><em>VS</em>${spr(foe, 60)}</span></button>`;
}
function viewBattle() {
  return View({ title: '', back: true, large: true, render: renderBattle, route: ['page', 'battle'], state: { phase: 'setup' }, guard: battleGuard });
}
// leaving in the middle of a fight asks first
function battleGuard(v) {
  const st = v.state;
  if (st.phase !== 'fight' || st.over) return false;
  openSheet(t('bLeaveQ'), `<p class="note bnote">${esc(t('bLeaveSub'))}</p><div class="pad"><button class="btn danger" style="width:100%" data-x="1">${esc(t('bLeave'))}</button></div>`, (e) => {
    if (!e.target.closest('[data-x]')) return;
    closeSheet();
    battleStop(v);
    st.phase = 'setup';
    pop();
  });
  return true;
}
function battleStop(v) {
  const st = v.state;
  battleEngine().send({ t: 'stop' });
  if (st.off) { st.off(); st.off = null; }
  st.id = '';
  st.queue = [];
  if (st.skip) st.skip();
}
// "Chili, Cress or Cilan": the one you face depends on your starter, like the team does
function foeName(b) {
  const n = bossName(b.n), parts = n.split(/, | or | oder /);
  if (parts.length !== 3) return n;
  const k = ['grass', 'fire', 'water'].indexOf(store.get('starter.' + (b.g || G.id), 'grass'));
  return parts[k >= 0 ? k : 0];
}
const levelRange = (lv) => { const a = Math.min(...lv), z = Math.max(...lv); return a === z ? `Lv. ${a}` : `Lv. ${a}–${z}`; };
function renderBattle(v) {
  const st = v.state;
  if (!st.foe) st.foe = defaultFoe();
  if (st.phase !== 'setup') return renderFight(v);
  v.el.classList.remove('bfight');
  v.title(t('battle'));
  needTrainerPics(v);
  sndLoad();
  const list = battleTeams(), tm = list.find((x) => x.id === st.team) || list[0];
  if (tm) st.team = tm.id;
  if (st.foe[0] === 'team' && !teamById(st.foe[1])) st.foe = defaultFoe(); // that team was deleted
  const [fg, fid] = st.foe, foeTm = fg === 'team' ? teamById(fid) : null;
  if (foeTm) st.foeB = null;
  else if (!st.foeB || st.foeB.id !== fid || (st.foeB.g || G.id) !== fg) {
    st.foeB = null;
    gameData(fg).then((d) => { st.foeB = d.boss.find((x) => x.id === fid) || null; st.foeD = d; if (v.el.isConnected && st.phase === 'setup') v.render(); }).catch(() => toast(t('loadFail')));
  }
  const b = st.foeB, bt = b ? bossTeam(b) : [], top = foeTm ? Math.max(...foeTm.mons.map((mb) => mb.lv || 50)) : bt.length ? Math.max(...bt.map((p) => p[1])) : 0;
  const ready = !!(tm && (b || foeTm)), mine = list.filter((x) => !foeTm || x.id !== foeTm.id);
  const lvl = store.get('blevels', 'own');
  const teamCard = (x) => `<button class="bcard${x.id === st.team ? ' on' : ''}" data-act="bteam" data-id="${x.id}" aria-pressed="${x.id === st.team}"><span class="bch"><span class="grow"><b>${esc(x.name)}</b><small>${esc([x.game !== G.id ? gameShort(gameById(x.game)) : '', levelRange(x.mons.map((mb) => mb.lv || 50))].filter(Boolean).join(' · '))}</small></span>${x.id === st.team ? ICON.check : ''}</span><span class="bcm">${x.mons.map((mb) => spr(mb.pid, 40, mb.shiny)).join('')}</span></button>`;
  let h = `<div class="lt"><h2>${esc(t('battle'))}</h2></div>`;
  h += `<h3 class="sh">${esc(t('battleYou'))}</h3>`;
  h += list.length ? `<div class="bcards">${list.slice(0, st.allTeams ? 99 : 3).map(teamCard).join('')}${list.length > 3 && !st.allTeams ? `<button class="bmore" data-act="ballteams">${esc(t('showAllN', list.length))}</button>` : ''}</div>`
    : `<div class="list"><button class="lrow" data-act="bnoteam"><span class="grow">${esc(t('battleNoTeam'))}<small>${esc(t('battleNoTeamSub'))}</small></span>${ICON.chev}</button></div>`;
  h += `<h3 class="sh">${esc(t('battleFoe'))}</h3>`;
  h += foeTm ? `<div class="bcards"><button class="bcard foe" data-act="bfoe" aria-label="${esc(t('bPickFoe'))}"><span class="bch"><span class="grow"><b>${esc(foeTm.name)}</b><small>${esc([t('bFoeTeam'), gameShort(gameById(foeTm.game)), levelRange(foeTm.mons.map((mb) => mb.lv || 50))].join(' · '))}</small></span><span class="lvb">Lv. ${top}</span>${ICON.chev}</span><span class="bcm">${foeTm.mons.map((mb) => spr(mb.pid, 40, mb.shiny)).join('')}</span></button></div>`
    : b ? `<div class="bcards"><button class="bcard foe" data-act="bfoe" aria-label="${esc(t('bPickFoe'))}"><span class="bch">${trainerAv(b, 44)}<span class="grow"><b>${esc(foeName(b))}</b><small>${esc([gameName(gameById(fg)), bossLoc(b.l)].filter(Boolean).join(' · '))}</small></span><span class="lvb">Lv. ${top}</span>${ICON.chev}</span><span class="bcm">${bt.map((p) => spr(p[0], 40)).join('')}</span></button></div>`
    : `<div class="bcards"><div class="bcard foe"><span class="bch"><span class="grow"><small>${esc(t('battleLoading'))}</small></span></span></div></div>`;
  const ai = store.get('bai', 'smart'), champ = !!tm && tm.game === CHAMP, bg = foeTm ? (champ ? CHAMP : tm ? tm.game : G.id) : fg;
  if (bDblOk(bg)) {
    const d = bDbl(bg, champ);
    h += `<h3 class="sh">${esc(t('bFmt'))}</h3><div class="pad"><div class="seg" role="group" aria-label="${esc(t('bFmt'))}">${[0, 1].map((k) => `<button data-act="bfmt" data-d="${k}" data-c="${champ ? 1 : 0}" class="${+d === k ? 'on' : ''}" aria-pressed="${+d === k}">${esc(t(k ? 'chDoubles' : 'chSingles'))}</button>`).join('')}</div></div><p class="note">${esc(t(d ? 'bFmtNote2' : 'bFmtNote1'))}</p>`;
  }
  h += `<h3 class="sh">${esc(t('bAi'))}</h3><div class="pad"><div class="seg" role="group" aria-label="${esc(t('bAi'))}">${['smart', 'game'].map((k) => `<button data-act="bai" data-a="${k}" class="${ai === k ? 'on' : ''}" aria-pressed="${ai === k}">${esc(t(k === 'smart' ? 'bAiSmart' : 'bAiGame'))}</button>`).join('')}</div></div><p class="note">${esc(t(ai === 'smart' ? 'bAiSmartNote' : 'bAiGameNote'))}</p>`;
  h += `<h3 class="sh">${esc(t('bLevels'))}</h3><div class="pad"><div class="seg" role="group" aria-label="${esc(t('bLevels'))}"><button data-act="blv" data-l="own" class="${lvl === 'own' ? 'on' : ''}" aria-pressed="${lvl === 'own'}">${esc(t('bLvOwn'))}</button><button data-act="blv" data-l="match" class="${lvl === 'match' ? 'on' : ''}" aria-pressed="${lvl === 'match'}">${esc(top ? t('bLvMatch', top) : t('bLvMatch0'))}</button></div></div>`;
  const busy = (!!st.sim && !st.sim.done) || (!!st.cmp && !st.cmp.done);
  h += `<div class="pad bgo"><button class="btn" data-act="bstart"${ready && !busy ? '' : ' disabled'}>${esc(t('battleStart'))}</button><button class="btn sec" data-act="bsim"${ready && !busy ? '' : ' disabled'}>${esc(busy ? t('battleSimming', 0, st.sim.n) : t('battleSim', 100))}</button></div>`;
  if (st.sim) {
    const r = st.sim;
    h += r.done ? `<div class="card bsim"><div class="bsh"><b>${pct(Math.round((r.wins / r.n) * 100))}</b><span>${esc(t('battleSimRes', r.wins, r.n))}</span></div><div class="bsbar"><i style="width:${(r.wins / r.n) * 100}%"></i></div><p>${esc(t('battleSimTurns', Math.round(r.turns)))}${r.top ? ' ' + esc(t('battleSimTop', r.top[0], r.top[1])) : ''}</p>${r.best ? `<button class="btn sec bbest" data-act="bbest">${ICON.play}<span>${esc(r.best.win ? t('bBestWin') : t('bBestTry'))}<small>${esc(r.best.win ? t('bBestWinSub', r.best.left, r.msg.p1.team.length, r.best.turns) : t('bBestTrySub', r.best.foeLeft, r.best.turns))}</small></span></button>` : ''}</div>`
      : `<div class="card bsim"><div class="bsh"><span>${esc(t('battleSimProg', r.prog || 0, r.n))}</span></div><div class="bsbar run"><i style="width:${((r.prog || 0) / r.n) * 100}%"></i></div></div>`;
  }
  if (st.sim && st.sim.done && st.sim.per) {
    const r = st.sim, rows = (list) => list.map((x) => `<div class="bsrow">${spr(x.pid, 32)}<span class="grow"><b>${esc(monName(x.pid))}</b><small>${esc(t('bSimRow', num1(x.ko / r.n), pct(Math.round((x.down / r.n) * 100))))}</small></span></div>`).join('');
    h += `<h3 class="sh">${esc(t('bSimMine'))}</h3><div class="card bsper">${rows(r.per.p1)}</div><h3 class="sh">${esc(r.msg.p2.name)}</h3><div class="card bsper">${rows(r.per.p2)}</div>`;
  }
  if (mine.length > 1 && ready) {
    const c = st.cmp && st.cmp.foe === st.foe.join('|') && st.cmp.lvl === lvl ? st.cmp : null;
    h += `<div class="pad"><button class="btn sec bcmpall" data-act="bcmp"${busy ? ' disabled' : ''}>${esc(t('bCmpAll', mine.length))}</button></div>`;
    if (c) {
      const rk = c.rows.slice().sort((x, y) => (y.done ? y.wins / y.n : -1) - (x.done ? x.wins / x.n : -1));
      h += `<h3 class="sh">${esc(t('bCmpTitle', c.foeName))}</h3><div class="card bcmp">${rk.map((x) => { const tmx = teamById(x.id); if (!tmx) return ''; return `<button class="bsrow" data-act="bteam" data-id="${x.id}"><span class="bcmon">${tmx.mons.map((mb) => spr(mb.pid, 26, mb.shiny)).join('')}</span><span class="grow"><b>${esc(tmx.name)}</b><small>${esc(x.done ? t('battleSimRes', x.wins, x.n) : x.prog != null ? `${t('bCmpRun')} ${x.prog}/${x.n}` : t('bCmpWait'))}</small></span><b class="bcpct">${x.done ? pct(Math.round((x.wins / x.n) * 100)) : ''}</b></button>`; }).join('')}</div><p class="note">${esc(t('bCmpPick'))}</p>`;
    }
  }
  v.sc.innerHTML = h + noteI(t('battleNoteShort'), t('battleNote'));
  v.acts = {
    bteam: (x) => { st.team = x.dataset.id; st.sim = null; v.render(); },
    ballteams: () => { st.allTeams = true; v.render(); },
    bnoteam: () => setTab('team'),
    bfoe: () => openFoePicker(v),
    bfmt: (x) => { store.set(x.dataset.c === '1' ? 'bdblc' : 'bdbl', x.dataset.d === '1'); st.sim = null; st.cmp = null; const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; },
    bai: (x) => { store.set('bai', x.dataset.a); st.sim = null; const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; },
    blv: (x) => { store.set('blevels', x.dataset.l); st.sim = null; const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; },
    bstart: () => startFight(v),
    bsim: () => startSim(v),
    bcmp: () => startCompare(v, mine),
    bbest: () => { if (st.sim && st.sim.best) startFight(v, st.sim.best.log, st.sim.msg); },
  };
}
function openFoePicker(v) {
  const st = v.state;
  let q = '', classic = null;
  const row = (b, g, sub) => `<button class="lrow" data-g="${g}" data-id="${esc(b.id)}">${trainerAv(b, 40)}<span class="grow">${esc(bossName(b.n))}<small>${esc(sub)}</small></span><span class="lvb">Lv. ${Math.max(0, ...b.p.map((p) => p[1]))}</span></button>`;
  const hit = (b) => !q || norm(bossName(b.n)).includes(q) || norm(b.n).includes(q) || norm(bossLoc(b.l) || '').includes(q);
  const lists = () => {
    const cl = classic ? classic.filter(([, b]) => hit(b)) : [], mine = GD.boss.filter(hit);
    const tms = battleTeams().filter((x) => !q || norm(x.name).includes(q));
    let h = `<h4 class="ssh">${esc(t('bFoeTeams'))}</h4><div class="list">${tms.map((x) => `<button class="lrow" data-team="${x.id}"><span class="grow">${esc(x.name)}<small class="bftm">${x.mons.map((mb) => spr(mb.pid, 28, mb.shiny)).join('')}</small></span><span class="lvb">Lv. ${Math.max(...x.mons.map((mb) => mb.lv || 50))}</span></button>`).join('')}<button class="lrow" data-imp="1"><span class="grow">${esc(t('bFoeImport'))}<small>${esc(t('bFoeImportSub'))}</small></span>${ICON.chev}</button></div>`;
    h += classic ? (cl.length ? `<h4 class="ssh">${esc(t('battleClassics'))}</h4><div class="list">${cl.map(([g, b]) => row(b, g, gameName(gameById(g)))).join('')}</div>` : '') : `<p class="note">${esc(t('battleLoading'))}</p>`;
    if (mine.length) h += `<h4 class="ssh">${esc(t('battleThisGame', gameName(G)))}</h4><div class="list">${mine.map((b) => row(b, G.id, [...new Set([bossKind(b), bossLoc(b.l)].filter(Boolean))].join(' · '))).join('')}</div>`;
    else if (classic && !cl.length) h += `<p class="note">${esc(t('bNoFoe'))}</p>`;
    return h;
  };
  const paint = () => { const el = $('#sheetBody .bfl'); if (el) el.innerHTML = lists(); };
  openSheet(t('battleFoe'), `<div class="pad bfs"><label class="search">${ICON.search}<input type="search" placeholder="${esc(t('bFind'))}" aria-label="${esc(t('bFind'))}" autocomplete="off" autocorrect="off" spellcheck="false"></label></div><div class="bfl">${lists()}</div>`, (e) => {
    if (e.target.closest('[data-imp]')) { closeSheet(); openImport(null, (tm) => { st.foe = ['team', tm.id]; st.sim = null; v.render(); }); return; }
    const tx = e.target.closest('[data-team]');
    if (tx) { st.foe = ['team', tx.dataset.team]; st.sim = null; closeSheet(); v.render(); return; }
    const x = e.target.closest('[data-g]');
    if (!x) return;
    st.foe = [x.dataset.g, x.dataset.id];
    st.sim = null;
    closeSheet();
    v.render();
  }, (body) => {
    const inp = body.querySelector('.bfs input');
    inp.addEventListener('input', () => { q = norm(inp.value); paint(); });
  });
  Promise.all(CLASSICS.filter(([g]) => C.games.some((x) => x.id === g)).map(([g, id]) => gameData(g).then((d) => [g, d.boss.find((b) => b.id === id)]).catch(() => null)))
    .then((rows) => { classic = rows.filter((x) => x && x[1]); paint(); });
}
const engineSets = (tm, gid) => tm.mons.map((mb) => ({ ...memberSet(tm.game === CHAMP ? { ...mb, ev: mb.ev.map(spToEv) } : mb, gid), pid: mb.pid })); // stat points as EVs
const playerName = (n) => String(n || t('bFoeTeam')).replace(/[|\n,]/g, ' ').trim().slice(0, 18) || t('bFoeTeam');
function battleMsg(v, myTeam) {
  if (v.state.rc) return rcMsg(v.state); // the Red challenge
  const st = v.state, tm = teamById(myTeam || st.team), b = st.foeB, gd = st.foeD || GD;
  const foeTm = st.foe && st.foe[0] === 'team' ? teamById(st.foe[1]) : null;
  if (tm && foeTm) {
    const gid = tm.game === CHAMP ? CHAMP : tm.game, p2 = engineSets(foeTm, gid), p1 = engineSets(tm, gid);
    if (store.get('blevels', 'own') === 'match') { const top = Math.max(...p2.map((x) => x.level)); p1.forEach((x) => { x.level = top; }); }
    let name = playerName(foeTm.name);
    if (name === BATTLE_ME) name += ' 2';
    return { format: battleFormat(gid, bDbl(gid, tm.game === CHAMP)), p1: { name: BATTLE_ME, team: p1 }, p2: { name, team: p2 } };
  }
  if (!tm || !b) return null;
  const fg = b.g || G.id;
  const p2 = bossTeam(b).map((p) => ({ ...bossSet(p, b, gd), pid: p[0] }));
  const p1 = engineSets(tm, fg);
  if (store.get('blevels', 'own') === 'match') { const top = Math.max(...p2.map((x) => x.level)); p1.forEach((x) => { x.level = top; }); }
  return { format: battleFormat(fg, bDbl(fg, tm.game === CHAMP)), p1: { name: BATTLE_ME, team: p1 }, p2: { name: foeName(b), team: p2 } };
}
function startSim(v) {
  const st = v.state, msg = battleMsg(v);
  if (!msg) return;
  const id = 's' + Date.now();
  st.sim = { id, n: 100, prog: 0, done: false, msg };
  const eng = battleEngine();
  const off = eng.on((m) => {
    if (m.id !== id) return;
    if (m.t === 'progress') st.sim.prog = m.done;
    else if (m.t === 'autoDone') {
      const top = Object.entries(m.koBy).sort((a, c) => c[1] - a[1])[0];
      const who = top && msg.p1.team.find((x) => bid(top[0]).startsWith(bid(x.species)));
      Object.assign(st.sim, { done: true, wins: m.wins, turns: m.turns, top: top ? [who ? monName(who.pid) : top[0], top[1]] : null, best: m.best && m.best.log ? m.best : null, per: simPer(msg, m) });
      off();
    } else if (m.t === 'error') { off(); st.sim = null; toast(m.msg || t('battleNoEngine')); }
    if (v.el.isConnected && st.phase === 'setup') { const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; }
  });
  eng.send({ t: 'auto', id, n: 100, ...msg });
  const y = v.sc.scrollTop;
  v.render();
  v.sc.scrollTop = y;
}

// each Pokémon's share: knock-outs and faints over all simulated battles (the engine names them by species)
function simPer(msg, m) {
  if (!m.koBy2) return null; // an older engine
  const sum = (o, sp) => Object.entries(o || {}).filter(([k]) => bid(k).startsWith(bid(sp))).reduce((a, [, x]) => a + x, 0);
  const side = (team, ko, down) => team.map((x) => ({ pid: x.pid, ko: sum(ko, x.species), down: sum(down, x.species) }));
  return { p1: side(msg.p1.team, m.koBy, m.down1), p2: side(msg.p2.team, m.koBy2, m.down2) };
}
// every one of your teams against the chosen opponent, one after the other, ranked by wins
function startCompare(v, mine) {
  const st = v.state, eng = battleEngine(), foeName0 = (battleMsg(v) || { p2: { name: '' } }).p2.name;
  st.cmp = { foe: st.foe.join('|'), lvl: store.get('blevels', 'own'), foeName: foeName0, rows: mine.map((x) => ({ id: x.id, n: 100, wins: 0, done: false })), done: false };
  const c = st.cmp;
  const redraw = () => { if (v.el.isConnected && st.phase === 'setup') { const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; } };
  const next = (k) => {
    if (st.cmp !== c) return;
    if (k >= c.rows.length) { c.done = true; redraw(); return; }
    const row = c.rows[k], msg = battleMsg(v, row.id);
    if (!msg) { row.done = true; row.n = 1; next(k + 1); return; }
    const id = 'c' + Date.now() + k;
    row.prog = 0;
    const off = eng.on((m) => {
      if (m.id !== id) return;
      if (m.t === 'progress') row.prog = m.done;
      else if (m.t === 'autoDone') { off(); Object.assign(row, { done: true, wins: m.wins, n: m.n }); next(k + 1); }
      else if (m.t === 'error') { off(); c.done = true; toast(m.msg || t('battleNoEngine')); }
      redraw();
    });
    eng.send({ t: 'auto', id, n: row.n, ...msg });
  };
  next(0);
  redraw();
}
