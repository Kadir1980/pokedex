/* ---------------- Battle Frontier: the page ----------------
   One view for the whole run. What it shows follows from the saved run: its phase (gift, floor, map, foe, after,
   event, mart, center, between, over, won), and before that anything a Pokémon is waiting to have answered (a move to
   learn, an evolution, a full team). The battle itself is the normal fight view. */
function viewFrontier() {
  return View({ title: '', back: true, large: true, render: renderFrontier, route: ['page', 'frontier'], state: { phase: 'setup', fr: true }, guard: frGuard });
}
// leaving in the middle of a battle: you run from a wild Pokémon, anything else ends the run, so it asks first
function frGuard(v) {
  const st = v.state;
  if (st.phase !== 'fight' || st.over) return false;
  if (st.wild) { frRunSheet(v); return true; }
  openSheet(t('frLeaveQ'), `<p class="note bnote">${esc(t('frLeaveSub'))}</p><div class="pad"><button class="btn danger" style="width:100%" data-x="1">${esc(t('frLeave'))}</button></div>`, (e) => {
    if (!e.target.closest('[data-x]')) return;
    closeSheet();
    st.over = 'loss';
    frRecord(st);
    frBackToPage(v);
  });
  return true;
}
function frRunSheet(v) {
  const st = v.state;
  openSheet(t('frRun'), `<p class="note bnote">${esc(t('frRunSure'))}</p><div class="pad"><button class="btn" style="width:100%" data-x="1">${esc(t('frRun'))}</button></div>`, (e) => {
    if (!e.target.closest('[data-x]') || st.over) return;
    closeSheet();
    frFlee(st);
    sfx('recall');
    toast(t('frGotAway'));
    frBackToPage(v);
  });
}
function frBackToPage(v) {
  battleStop(v);
  v.state.phase = 'setup';
  frShow(v);
}
// draw the next screen of the run from its top
function frShow(v) { v.render(); v.sc.scrollTop = 0; if (motionOK()) v.sc.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' }); }
const frRedraw = (v) => { if (v.el.isConnected && v.state.phase === 'setup') renderInPlace(v); };

/* ---------------- small parts ---------------- */
const frRegName = (R) => t('frRegions')[R.k] || R.n;
const frRankName = (r) => t('frRanks')[r];
const frNum = (n) => Math.round(n).toLocaleString(locale());
const frCash = (n) => t('frMoney', frNum(n));
const frName = (m) => (m.egg ? t('frEgg') : monName(m.pid));
const frTypes = (run, pid) => rcTypes(pid, frRegion(run.r).gen);
const frPills = (run, pid) => pills(frTypes(run, pid), 'xs');
const frHpBar = (hp) => `<span class="frhp" role="img" aria-label="${esc(t('frHpL', pct(Math.round(hp * 100))))}"><i style="width:${Math.max(0, hp * 100).toFixed(1)}%;background:${hpCol(hp * 100)}"></i></span>`;
const frGem = (x, big) => `<i class="frgem${x ? ' on' : ''}${big ? ' big' : ''}"${x ? ` style="${tvars(x.t || 0)}"` : ''} aria-hidden="true"></i>`;
const frSvg = (d, vb = 24) => `<svg viewBox="0 0 ${vb} ${vb}" aria-hidden="true">${d}</svg>`;
const FR_CROWN = frSvg('<path d="M3 15.5h14l1-9-4.5 3.5L10 4 6.5 10 2 6.5z" fill="currentColor"/>', 20);
const FR_LOCK = frSvg('<rect x="4.5" y="9" width="11" height="8" rx="2" fill="currentColor"/><path d="M7 9V6.8a3 3 0 016 0V9" fill="none" stroke="currentColor" stroke-width="1.8"/>', 20);
const FR_BAG = frSvg('<path d="M9 6V5a3 3 0 016 0v1" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 12.5A6.5 6.5 0 0110.5 6h3A6.5 6.5 0 0120 12.5V19a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 19z" fill="currentColor"/><path d="M4 12.2h16" stroke="var(--cell)" stroke-width="1.6"/><rect x="7.5" y="14.5" width="9" height="4.5" rx="1.4" fill="none" stroke="var(--cell)" stroke-width="1.6"/><rect x="10.7" y="10.6" width="2.6" height="3.4" rx=".8" fill="var(--cell)"/>');
const FR_EGG = frSvg('<path d="M12 2.5c3.9 0 7.5 6 7.5 10.8A7.4 7.4 0 0112 21a7.4 7.4 0 01-7.5-7.7C4.5 8.5 8.1 2.5 12 2.5z" fill="#F4EBD3"/><path d="M8 9.2a1.7 2 0 103.3.6A1.7 2 0 008 9.2zM13.5 13.5a2 2.2 0 104 .5 2 2.2 0 00-4-.5zM7 15.5a1.5 1.6 0 103 .3 1.5 1.6 0 00-3-.3z" fill="#6DAA5C"/>');
const FR_PERSON = frSvg('<path d="M6.5 8.2C6.5 5 9 3 12 3s5.5 2 5.5 5.2z" fill="currentColor"/><path d="M5 9.6h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M8 11.5a4 4 0 008 0z" fill="currentColor"/><path d="M4.5 21c.3-4 3.3-5.5 7.5-5.5s7.2 1.5 7.5 5.5z" fill="currentColor"/>');
// what stands on the map for each kind of room
const FR_KIND_IC = {
  wild: frSvg('<path d="M3 20c.3-5 1-9 2.2-12 1 3 1.6 5.5 1.8 8C8 11.5 9.7 6.5 12 3c2.3 3.5 4 8.5 5 13 .2-2.5.8-5 1.8-8C20 11 20.7 15 21 20z" fill="currentColor"/>'),
  trainer: FR_PERSON,
  elite: frSvg('<path d="M12 2.5c1 3.5 5.5 5.5 5.5 11A5.5 5.5 0 0112 21a5.5 5.5 0 01-5.5-7.5c.3-1.5 1.2-2.7 2-3.5.2 1.5.8 2.3 1.5 2.7C9.7 9 10.5 5 12 2.5z" fill="currentColor"/>'),
  event: frSvg('<path d="M8 8.6a4 4 0 118 0c0 3-4 3.2-4 6" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><circle cx="12" cy="19" r="1.9" fill="currentColor"/>'),
  mart: FR_BAG,
  center: frSvg('<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z" fill="currentColor"/>'),
};
const FR_KIND_COL = { wild: '#2F8F3E', trainer: '#2A63C4', elite: '#C23A22', event: '#7A4FC0', mart: '#1B7FA8', center: '#D8436B' };
const frClass = (R, b, run) => (b.c === 'gym' ? t('frLeaderC') : b.c === 'e4' ? t(R.k === 'galar' ? 'frE4Galar' : 'frE4C') : b.c === 'champ' ? t('frChampC') : b.c === 'evil' ? t('frEvilC') : t('frRivalC'));
const frAv = (run, b, size) => trainerAv(b, size, null, frStarterKey(run));
const frItem = (id, size) => (id === 'egg' ? FR_EGG : itemIcon(id, size));
// "Route 2 (South, towards Viridian City)" is Route 2 here
const frPlace = (R, i) => frArea(R, i).replace(/\s*\(.*\)$/, '');
const frPlaces = (R, F, n = 3) => { const l = [...new Set(F.places.map((i) => frPlace(R, i)))]; return l.length > n + 1 ? `${l.slice(0, n).join(', ')} ${t('frAnd', l.length - n)}` : l.join(', '); };

// the title row of a run's screens: money and the bag on the right
function frHead(run, title) {
  const n = Object.values(run.bag).reduce((a, x) => a + x, 0) + run.held.length + run.tms.length;
  return `<div class="lt frlt"><h2>${esc(title)}</h2><button class="frbagb" data-act="frbag" aria-label="${esc(`${t('frBag')}, ${frCash(run.money)}`)}"><b>${esc(frCash(run.money))}</b><span class="frbagi">${FR_BAG}${n ? `<em>${n}</em>` : ''}</span></button></div>`;
}
// badges, the crown of the League, region and rank in one line
function frBar(run) {
  const R = frRegion(run.r);
  return `<div class="frbar"><span class="frgems" role="img" aria-label="${esc(t('frTrackL', run.badges.length))}">${Array.from({ length: 8 }, (_, i) => frGem(run.badges[i])).join('')}<i class="frcrown${run.floor >= FR_FLOORS - 1 ? ' now' : ''}">${FR_CROWN}</i></span><span class="grow"></span>${run.charms.map((c) => `<span class="frch" title="${esc(itemName(FR_CHARMS[c]))}">${itemIcon(FR_CHARMS[c], 22)}</span>`).join('')}${run.charms.length > 2 ? '' : `<span class="frwhere">${esc(frRegName(R))}</span>`}<span class="frrank r${run.rank}">${esc(frRankName(run.rank))}</span></div>`;
}
// the party as six small cards; opt.act: what a tap does, opt.foes: show who does well against them
function frParty(run, opt = {}) {
  const act = opt.act || 'frmem', lead = frAlive(run)[0];
  return `<div class="frparty">${run.party.map((m) => {
    if (m.egg) return `<button class="frmon egg" data-act="frmem" data-u="${m.u}" aria-label="${esc(`${t('frEgg')}, ${t('frEggLeft', m.egg)}`)}"><span class="fregg">${FR_EGG}</span><span class="frlv">${m.egg}</span></button>`;
    const e = opt.foes && m.hp > 0 ? frEdge(run, m, opt.foes) : 0;
    return `<button class="frmon${m.hp <= 0 ? ' down' : ''}${opt.lead && m === lead ? ' lead' : ''}" data-act="${act}" data-u="${m.u}" aria-label="${esc(`${frName(m)}, Lv. ${m.lv}, ${m.hp <= 0 ? t('frDown') : t('frHpL', pct(Math.round(m.hp * 100)))}${e ? `, ${e > 0 ? t('frGood') : t('frBad')}` : ''}`)}">${spr(m.pid, 52, m.shiny)}<span class="frlv">${m.lv}</span>${m.i ? `<span class="frhi">${itemIcon(m.i, 18)}</span>` : ''}${frHpBar(m.hp)}${opt.foes ? `<small class="fred ${e > 0 ? 'good' : e < 0 ? 'bad' : ''}">${e ? esc(e > 0 ? t('frGood') : t('frBad')) : '&nbsp;'}</small>` : ''}</button>`;
  }).join('')}${Array.from({ length: Math.max(0, FR_PARTY - run.party.length) }, () => '<span class="frmon none" aria-hidden="true"></span>').join('')}</div>`;
}
const frTeamH = (run, note) => `<h3 class="sh">${esc(t('frYourTeam'))}<b>${run.party.length}/${FR_PARTY}</b></h3>${note || ''}`;
// does a Pokémon do well against these foes? its best attack on them against the types they hit back with
function frEdge(run, m, foes) {
  const R = frRegion(run.r), gen = R.gen, mine = frTypes(run, m.pid);
  let s = 0;
  for (const f of foes) {
    const th = frTypes(run, f.pid), off = Math.max(0, ...m.m.map((id) => frMove(R, id)).filter((o) => o.power > 1).map((o) => bEff(o.type, th, gen))), def = Math.max(...th.map((x) => bEff(x, mine, gen)));
    s += (off > 1 ? 1 : off < 1 ? -1 : 0) + (def > 1 ? -1 : def < 1 ? 0.5 : 0);
  }
  s /= foes.length;
  return s >= 0.5 ? 1 : s <= -0.5 ? -1 : 0;
}
// a wide picture: grass and sky (or a dark hall) with a Pokémon or a picture on it
const frScene = (inner, cls = '') => `<div class="frscene ${cls}" style="--bg:url(${vq('img/battle-bg.webp')})">${inner}</div>`;
const frTeamRow = (run, team, hide) => `<div class="frft${team.length > 4 ? ' many' : ''}">${team.map((x) => `<span class="frfm">${spr(x.pid, team.length > 4 ? 52 : 60, x.shiny)}<em>Lv. ${x.lv}</em>${hide ? '' : frPills(run, x.pid)}</span>`).join('')}</div>`;
// a trainer from the story, in the colour of their type
function frBossCard(run, b, team, sub) {
  const R = frRegion(run.r);
  return `<div class="frfoe" style="${tvars(b.t || 0)}"><div class="frfh">${frAv(run, b, 68)}<span class="grow"><small>${esc(sub || frClass(R, b))}</small><b>${esc(foeName(b))}</b><span class="frdm">${b.t ? pill(b.t, 'xs') : ''}<span>${esc(t('frTeamOf', team.length))}</span><span>Lv. ${Math.max(...team.map((x) => x.lv))}</span></span></span></div>${frTeamRow(run, team)}</div>`;
}
const frMoveRow = (run, id, attr = '', el = 'div') => { const o = frMove(frRegion(run.r), id); return `<${el} class="lrow frmv" ${attr}>${pill(o.type || 0, 'xs')}<span class="grow">${esc(moveName(id))}<small>${esc([o.power > 1 ? t('frPow', o.power) : '', o.acc ? t('frAcc', o.acc) : ''].filter(Boolean).join(', ') || t('cat')[1])}</small></span>${ICON.cat[o.cat] || ''}</${el}>`; };

function renderFrontier(v) {
  const st = v.state;
  if (st.phase !== 'setup') return frFight(v);
  v.el.classList.remove('bfight');
  v.title(t('frTitle'));
  needTrainerPics(v);
  sndLoad();
  const run = frRun(), R = frRegion(run ? run.r : store.get('fr.region', 'kanto'));
  v.acts = {};
  if (run && !frReady(R)) {
    v.sc.innerHTML = `<div class="lt"><h2>${esc(t('frTitle'))}</h2></div>${st.loadErr ? `<div class="empty"><b>${esc(t('loadFail'))}</b><div style="margin-top:12px"><button class="btn sm" data-act="frretry">${esc(t('retry'))}</button></div></div>` : skeleton(4)}`;
    v.acts.frretry = () => { st.loadErr = false; renderInPlace(v); };
    if (!st.loading && !st.loadErr) st.loading = frLoad(R).catch(() => { st.loadErr = true; }).finally(() => { st.loading = null; frRedraw(v); });
    return;
  }
  if (!run) return frHomeView(v);
  const over = run.phase === 'over' || run.phase === 'won';
  if (!over && run.queue.length && frQueueView(v, run)) return;
  const view = { gift: frGiftView, floor: frFloorView, map: frMapView, foe: frFoeView, battle: frFoeView, after: frAfterView, reward: frAfterView, event: frEventView, mart: frMartView, center: frCenterView, between: frBetweenView, over: frEndView, won: frEndView }[run.phase] || frMapView;
  view(v, run);
  // the party and the bag work the same everywhere in a run
  Object.assign(v.acts, { frmem: (b) => frMemberSheet(v, +b.dataset.u), frbag: () => frBagSheet(v), frquit: () => frQuit(v) });
}
// save and go on to whatever the run says is next
function frGo(v, run) { frSave(run); frShow(v); }

/* ---------------- the Frontier: region, rank, starter, Hall of Fame ---------------- */
function frHomeView(v) {
  const meta = frMeta(), rk = store.get('fr.region', 'kanto'), R = frRegion(rk), rank = Math.min(store.get('fr.rank', 0), meta.rank), s = store.get('fr.starter', 1), st = STARTERS[R.g];
  if (!ITEMS && !v.state.itemLoad) v.state.itemLoad = ensureItems().catch(() => {}).finally(() => frRedraw(v));
  let h = `<div class="lt"><h2>${esc(t('frTitle'))}</h2></div>
    <div class="frhero"><span class="frhtx"><b>${esc(t('frHeroT'))}</b><p>${esc(t('frHeroP'))}</p></span><span class="frtower" aria-hidden="true">${[8, 7, 6, 5, 4, 3, 2, 1, 0].map((i) => `<i style="--tc:${TCOL[[12, 11, 13, 10, 4, 14, 15, 16, 6][i]]};--w:${100 - i * 8}%"></i>`).join('')}</span></div>`;
  h += `<h3 class="sh">${esc(t('frRegion'))}</h3><div class="frregs" role="radiogroup" aria-label="${esc(t('frRegion'))}">${FR_REGIONS.map((x) => {
    const best = meta.best[x.k] || 0, clear = meta.clear[x.k] || [];
    return `<button role="radio" class="frreg${x.k === rk ? ' on' : ''}" data-act="frreg" data-k="${x.k}" aria-checked="${x.k === rk}" data-haptic style="${tvars(MON.get(x.ace).types[0])}">${spr(x.ace, 54)}<b>${esc(frRegName(x))}</b><small>${clear.length ? `<span class="frwon">${FR_CROWN}</span>${esc(frRankName(Math.max(...clear)))}` : best ? esc(frBestName(best)) : esc(gameShort(gameById(x.g)))}</small></button>`;
  }).join('')}</div>`;
  h += `<h3 class="sh">${esc(t('frStarter'))}</h3><div class="frstarts" role="radiogroup" aria-label="${esc(t('frStarter'))}">${st.map((pid, i) => `<button role="radio" class="frst${i === s ? ' on' : ''}" data-act="frst" data-i="${i}" aria-checked="${i === s}" data-haptic style="${tvars(rcTypes(pid, R.gen)[0])}"><span class="frsta">${art(pid)}</span><b>${esc(monName(pid))}</b>${pills(rcTypes(pid, R.gen), 'xs')}</button>`).join('')}</div>`;
  h += `<h3 class="sh">${esc(t('frRank'))}</h3><div class="pad"><div class="seg frseg" role="radiogroup" aria-label="${esc(t('frRank'))}">${FR_RANK_LV.map((_, r) => `<button role="radio" class="${r === rank ? 'on' : ''}" data-act="frrank" data-r="${r}" aria-checked="${r === rank}"${r > meta.rank ? ' disabled' : ''}>${r > meta.rank ? FR_LOCK : ''}${esc(frRankName(r))}</button>`).join('')}</div></div>
    <p class="note">${esc(t('frRankSub')[rank])}${meta.rank < FR_RANK_LV.length - 1 ? ' ' + esc(t('frRankNext', frRankName(meta.rank + 1))) : ''}</p>`;
  h += `<div class="pad frgo frstick"><button class="btn" data-act="frstart">${esc(t('frStart', frRegName(R)))}</button></div>`;
  if (meta.hof.length) {
    h += `<h3 class="sh">${esc(t('frHof'))}<b>${meta.hof.length}</b></h3><div class="list frhof">${meta.hof.map((e) => `<div class="lrow"><span class="grow"><b>${esc(frRegName(frRegion(e.r)))}</b> <span class="frrank r${e.rank}">${esc(frRankName(e.rank))}</span><small>${esc(new Date(e.d).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }))}</small><span class="frhofteam">${e.team.map(([pid, lv, sh]) => `<span>${spr(pid, 46, !!sh)}<em>${lv}</em></span>`).join('')}</span></span></div>`).join('')}</div>`;
  }
  h += `<h3 class="sh">${esc(t('frHow'))}</h3><div class="card frhow">${t('frHowL').map((x, i) => { const k = ['', 'event', 'center', 'wild', 'trainer', ''][i]; return `<div class="frhw"><span class="frhic" style="--kc:${k ? FR_KIND_COL[k] : '#B07A08'}">${k === 'event' ? frSvg('<path d="M6 20c5 0 3-7 8-7s4-7 4-9M6 20l0 0M12 20c4 0 3-4 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="6" cy="20" r="2.2" fill="currentColor"/><circle cx="18" cy="4.5" r="2.2" fill="currentColor"/>') : k ? FR_KIND_IC[k] : i ? FR_CROWN : frSvg('<path d="M4 20h16M6 20v-5h12v5M8 15v-5h8v5M10 10V5h4v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>')}</span><span>${esc(x)}</span></div>`; }).join('')}</div>`;
  if (meta.runs) h += `<p class="note">${esc(t('frRecord', meta.runs, meta.wins))}</p>`;
  v.sc.innerHTML = h;
  Object.assign(v.acts, {
    frreg: (b) => { store.set('fr.region', b.dataset.k); sfx('tap'); renderInPlace(v); },
    frst: (b) => { store.set('fr.starter', +b.dataset.i); sfx('tap'); renderInPlace(v); },
    frrank: (b) => { store.set('fr.rank', +b.dataset.r); renderInPlace(v); },
    frstart: (b) => frBegin(v, b, R, rank, s),
  });
}
function frBegin(v, b, R, rank, starter) {
  b.disabled = true;
  sndInit();
  frLoad(R).then(() => { if (!v.el.isConnected) return; frStart(R.k, Math.min(rank, frMeta().rank), starter); sfx('start'); frShow(v); }).catch(() => { b.disabled = false; toast(t('loadFail')); });
}
function frQuit(v) {
  openSheet(t('frAbandonQ'), `<p class="note bnote">${esc(t('frAbandonSub'))}</p><div class="pad"><button class="btn danger" style="width:100%" data-x="1">${esc(t('frAbandon'))}</button></div>`, (e) => {
    if (!e.target.closest('[data-x]')) return;
    closeSheet();
    const run = frRun();
    if (!run) return;
    run.phase = 'over';
    run.end = { quit: 1, floor: run.floor, best: frMetaEnd(run, false) };
    frGo(v, run);
  });
}

/* ---------------- the gift, and the start of a floor ---------------- */
function frGiftView(v, run) {
  const m = run.party[0];
  v.sc.innerHTML = `${frHead(run, t('frGiftT'))}${frScene(`<span class="frmid">${art(m.pid, m.shiny)}</span>`)}<p class="note frlead">${esc(t('frGiftP', monName(m.pid)))}</p><div class="frcards">${run.cards.map((c, i) => frCardHtml(run, c, i)).join('')}</div>`;
  frDeal(v);
  v.acts.frcard = (b) => { const c = run.cards[+b.dataset.i]; if (!c) return; frTakeCard(run, c); sfx('up'); run.phase = 'floor'; frAfterCard(v, run, c); };
}
function frFloorView(v, run) {
  const R = frRegion(run.r), F = frFloor(run), b = frBoss(R, F.boss), seen = [...new Set(F.pool.map((r) => r[0]))].filter((p) => p < 10000 || MON.has(p));
  let h = `${frHead(run, frFloorName(run))}${frBar(run)}`;
  h += frScene(`<span class="frplace"><small>${esc(run.floor < 8 ? t('frWaits', foeName(b)) : t('frWaitsLeague'))}</small><b>${esc(frPlaces(R, F))}</b></span>`, 'low');
  if (F.league) h += `<div class="frleague">${[...F.e4, F.boss].map((id) => { const x = frBoss(R, id), tm = frBossTeam(run, x); return `<span style="${tvars(x.t || 0)}">${frAv(run, x, 56)}<b>${esc(foeName(x))}</b><small>Lv. ${Math.max(...tm.map((p) => p.lv))}</small></span>`; }).join('')}</div>`;
  else h += frBossCard(run, b, frBossTeam(run, b));
  h += `<h3 class="sh">${esc(t('frWildHere'))}<b>${seen.length}</b></h3><div class="frwilds">${seen.slice(0, 24).map((p) => spr(p, 44)).join('')}</div>`;
  h += `<div class="pad frgo"><button class="btn" data-act="frgo">${esc(t('frFloorGo'))}</button></div>${frTeamH(run)}${frParty(run)}`;
  v.sc.innerHTML = h;
  v.acts.frgo = () => { run.phase = 'map'; sfx('tap'); frGo(v, run); };
}

/* ---------------- the map ---------------- */
const FR_X = [17, 50, 83], FR_ROW_H = 80;
function frMapGeo(run) {
  const M = run.map, rows = Math.max(...M.nodes.map((n) => n.r)) + 1, H = 126 + rows * FR_ROW_H + 24;
  // rooms sit a little off the grid, always the same way for the same map
  const pos = M.nodes.map((n, i) => ({ x: FR_X[n.c] + ((((i + 1) * 37 + run.floor * 13) % 9) - 4), y: H - 54 - n.r * FR_ROW_H - (((i * 53 + run.floor * 7) % 11) - 5) }));
  return { H, pos, boss: { x: 50, y: 60 }, start: { x: 50, y: H + 10 } };
}
function frMapView(v, run) {
  const st = v.state, R = frRegion(run.r), F = frFloor(run), M = run.map, g = frMapGeo(run), atBoss = frAtBoss(run), open = new Set(atBoss ? [] : frReach(run)), b = frBoss(R, M.boss[M.bi]);
  const line = (a, z, cls) => `<path class="${cls}" d="M${a.x} ${a.y}C${a.x} ${(a.y + z.y) / 2} ${z.x} ${(a.y + z.y) / 2} ${z.x} ${z.y}" vector-effect="non-scaling-stroke"/>`;
  const walked = (i, j) => { const k = M.path.indexOf(i); return k >= 0 && M.path[k + 1] === j; };
  // rooms that can still be reached from here
  const live = new Set(), dig = (i) => { if (live.has(i)) return; live.add(i); M.nodes[i].next.forEach(dig); };
  (M.at === -1 ? M.nodes.map((n, i) => (n.r === 0 ? i : -1)).filter((i) => i >= 0) : M.at >= 0 ? M.nodes[M.at].next : []).forEach(dig);
  let lines = '';
  M.nodes.forEach((n, i) => {
    n.next.forEach((j) => { lines += line(g.pos[i], g.pos[j], walked(i, j) ? 'was' : M.at === i ? 'now' : live.has(i) ? '' : 'off'); });
    if (!n.next.length) lines += line(g.pos[i], g.boss, M.at === i ? 'now' : live.has(i) ? '' : 'off');
  });
  const node = (n, i) => {
    const done = M.path.includes(i), can = open.has(i), k = n.k, eb = k === 'elite' ? frBoss(R, n.b) : null;
    const label = eb ? (eb.c === 'evil' ? t('frVillain') : t('frKindShort').elite) : t('frKindShort')[k];
    return `<button class="frnode k-${k}${done ? ' done' : ''}${can ? ' can' : ''}${!done && !can && !live.has(i) ? ' off' : ''}" data-act="frnode" data-i="${i}" style="left:${g.pos[i].x}%;top:${g.pos[i].y}px;--kc:${FR_KIND_COL[k]}" aria-label="${esc(eb ? `${t('frKinds').elite}, ${foeName(eb)}` : t('frKinds')[k])}"${can ? '' : ' aria-disabled="true"'}><span class="frnic">${done ? (i === M.at ? '' : ICON.check) : eb ? frAv(run, eb, 50) : FR_KIND_IC[k]}</span><small>${esc(label)}</small></button>`;
  };
  const lead = frAlive(run)[0] || run.party[0], here = M.at >= 0 ? g.pos[M.at] : g.start;
  let h = `${frHead(run, frFloorName(run))}${frBar(run)}`;
  h += `<h3 class="sh frmaph">${esc(atBoss ? t('frBossNow', foeName(b)) : t('frPickRoom'))}</h3>`;
  h += `<div class="frmap" style="height:${g.H}px;${tvars(b.t || 0)}"><svg viewBox="0 0 100 ${g.H}" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>
    <button class="frboss${atBoss ? ' can' : ''}" data-act="frboss" style="left:50%;top:${g.boss.y}px" aria-label="${esc(foeName(b))}">${frAv(run, b, 72)}<b>${esc(F.league ? t('frLeague') : foeName(b))}</b></button>
    ${M.nodes.map(node).join('')}
    ${M.at >= 0 ? `<span class="frwalk" style="left:${here.x}%;top:${here.y}px" aria-hidden="true">${spr(lead.pid, 48, lead.shiny)}</span>` : ''}</div>`;
  h += `${frTeamH(run)}${frParty(run)}<div class="pad"><button class="linkbtn frquit" data-act="frquit">${esc(t('frAbandon'))}</button></div>`;
  v.sc.innerHTML = h;
  st.walking = false;
  // the lead Pokémon hops to the next room, then the room opens
  const walk = (to, then) => {
    if (st.walking) return;
    st.walking = true;
    sndInit();
    sfx('tap');
    let el = v.sc.querySelector('.frwalk');
    const map = v.sc.querySelector('.frmap'), W = map.offsetWidth, from = M.at >= 0 ? here : { x: to.x, y: to.y + 70 };
    if (!el) { map.insertAdjacentHTML('beforeend', `<span class="frwalk" style="left:${from.x}%;top:${from.y}px" aria-hidden="true">${spr(lead.pid, 48, lead.shiny)}</span>`); el = map.lastElementChild; }
    if (!motionOK()) return then();
    const dx = ((to.x - from.x) / 100) * W, dy = to.y - from.y, at = (k, up) => `translate(${dx * k}px,${dy * k - up}px)`;
    el.animate([{ transform: at(0, 0) }, { transform: at(0.17, 11) }, { transform: at(0.33, 0) }, { transform: at(0.5, 11) }, { transform: at(0.67, 0) }, { transform: at(0.83, 11) }, { transform: at(1, 0) }], { duration: 520, easing: 'linear', fill: 'forwards' }).finished.then(then, then);
  };
  Object.assign(v.acts, {
    frnode: (x) => {
      const i = +x.dataset.i, n = M.nodes[i];
      if (!open.has(i)) { if (!M.path.includes(i)) toast(`${t('frKinds')[n.k]}: ${t('frKindSub')[n.k]}`, 2600); return; }
      walk(g.pos[i], () => { frEnter(run, i); frGo(v, run); });
    },
    frboss: () => {
      if (atBoss) return walk(g.boss, () => { frEnterBoss(run); frGo(v, run); });
      openSheet(foeName(b), frBossCard(run, b, frBossTeam(run, b)));
    },
  });
  // small screens: bring the rooms you can choose into view
  const first = v.sc.querySelector('.frnode.can, .frboss.can');
  if (first) requestAnimationFrame(() => { if (!first.isConnected) return; const r = first.getBoundingClientRect(), box = v.sc.getBoundingClientRect(); if (r.bottom > box.bottom - 90) v.sc.scrollTop += r.bottom - box.bottom + 110; });
}

/* ---------------- who stands in front of you ---------------- */
function frFoeView(v, run) {
  const st = v.state, R = frRegion(run.r), foe = frFoeNow(run), kind = frKindNow(run), b = foe.b ? frBoss(R, foe.b) : null, x = foe.team[0];
  let h = '';
  if (kind === 'wild') {
    h += frHead(run, foe.legend ? t('frLegendT', monName(x.pid)) : t('frWildT', monName(x.pid)));
    h += frScene(`<span class="frmid big">${art(x.pid, x.shiny)}</span><span class="frtag">${esc(foe.legend ? t('frLegendC') : frPlace(R, foe.at))}</span><span class="frtag r">Lv. ${x.lv}${x.shiny ? `<i class="frshy">${ICON.shiny}</i>` : ''}</span><span class="frpl">${frPills(run, x.pid)}</span>`, foe.legend ? 'dusk' : '');
  } else if (b) {
    h += frHead(run, run.map.boss.length > 1 && kind === 'boss' ? t('frE4N', run.map.bi + 1) : foeName(b));
    h += frBossCard(run, b, foe.team);
  } else {
    h += frHead(run, t('frTrainers')[foe.cls]);
    const c = FR_CLASSES[foe.cls][0][0] || 1;
    h += `<div class="frfoe" style="${tvars(c)}"><div class="frfh"><span class="frper">${FR_PERSON}</span><span class="grow"><small>${esc(t('frTrainerC'))}</small><b>${esc(t('frChal', t('frTrainers')[foe.cls]))}</b><span class="frdm"><span>${esc(t('frTeamOf', foe.team.length))}</span><span>Lv. ${Math.max(...foe.team.map((y) => y.lv))}</span></span></span></div>${frTeamRow(run, foe.team)}</div>`;
  }
  if (run.phase === 'battle') h += `<p class="note frwarn">${esc(t('frInterrupted'))}</p>`;
  const balls = Object.keys(FR_BALL).some((k) => frHas(run, k));
  h += `<div class="pad frgo"><button class="btn" data-act="frfight">${esc(b && kind === 'boss' ? t('frToNext', foeName(b)) : t('frBattle'))}</button>${kind === 'wild' ? `<span class="frtwo"><button class="btn sec" data-act="frthrow"${balls ? '' : ' disabled'}>${esc(t('frThrowNow'))}</button><button class="btn sec" data-act="frflee">${esc(t('frRun'))}</button></span>` : ''}</div>`;
  h += `${frTeamH(run)}${frParty(run, { act: 'frlead', foes: foe.team, lead: true })}<p class="note">${esc(t('frLead'))}</p>`;
  v.sc.innerHTML = h;
  Object.assign(v.acts, {
    frlead: (y) => {
      const m = frMem(run, +y.dataset.u);
      if (!m || m.hp <= 0 || m === frAlive(run)[0]) return frMemberSheet(v, +y.dataset.u);
      run.party = [m, ...run.party.filter((z) => z !== m)];
      frSave(run);
      sfx('tap');
      toast(t('frLeadNow', monName(m.pid)));
      renderInPlace(v);
    },
    frfight: () => {
      run.phase = 'battle';
      frSave(run);
      Object.assign(st, { foeB: b, foeD: FR_GD[R.g], end: null, wild: kind === 'wild' });
      startFight(v);
    },
    frflee: () => { frFled(run); sfx('recall'); toast(t('frGotAway')); frGo(v, run); },
    frthrow: () => { run.catch = frCatchable(foe, true); run.after = null; run.phase = 'after'; sfx('tap'); frGo(v, run); },
  });
  if (kind === 'wild' && run.phase === 'foe' && st.cried !== `${run.floor}.${run.node}`) {
    st.cried = `${run.floor}.${run.node}`;
    bCry(v, x.pid);
    const el = v.sc.querySelector('.frmid');
    if (motionOK()) el.animate([{ transform: 'translateX(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' });
  }
}
// the fight view with what is different here: running from wild Pokémon, and what leaving costs
function frFight(v) {
  renderFight(v);
  const st = v.state;
  v.acts.bquit = () => (st.wild ? frRunSheet(v) : openSheet(t('battleQuit'), `<p class="note bnote">${esc(t('frLeaveSub'))}</p><div class="pad"><button class="btn danger" style="width:100%" data-x="1">${esc(t('battleQuitYes'))}</button></div>`, (e) => {
    if (!e.target.closest('[data-x]') || st.over) return;
    closeSheet();
    st.req = null;
    bControls(v, true);
    battleEngine().send({ t: 'forfeit', id: st.id });
  }));
  v.acts.frafter = () => frBackToPage(v);
}
function frResult(v, el) {
  const st = v.state;
  frRecord(st);
  const run = frRun(), win = st.over === 'win';
  if (st.over === 'error' || st.over === 'tie') {
    // the engine failed or the battle was called off: it can start again
    if (run && run.phase === 'battle') { run.phase = 'foe'; frSave(run); }
    el.innerHTML = `<div class="brow"><button class="btn" data-act="frafter">${esc(run && run.phase === 'over' ? t('frSeeEnd') : t('frBackPrep'))}</button></div>`;
  } else {
    const left = st.snap ? st.snap.p1.team.filter((m) => m && !m.fainted).length : 0;
    el.innerHTML = `<div class="bres ${win ? 'win' : 'loss'}"><b>${esc(win ? t('battleWon') : t('frRunOver'))}</b>
      <div class="bresl"><span><b>${st.turn || 0}</b>${esc(t('bTurnsL'))}</span><span><b>${left}/${st.pids.p1.length}</b>${esc(t('bLeftL'))}</span></div></div>
      <div class="brow"><button class="btn" data-act="frafter">${esc(win ? t('frNext') : t('frSeeEnd'))}</button></div>
      <button class="bmore" data-act="blog">${esc(t('bShowLog'))}</button>`;
    bAnim(v, el.querySelector('.bres'), [{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320);
  }
  v.acts.frafter = () => frBackToPage(v);
}

/* ---------------- after a battle: what you got, catching, the reward ---------------- */
// what a card looks like: [picture, title, text, colour class]
function frCardParts(run, c) {
  const X = t('frC');
  if (c.k === 'bag') return [itemIcon(FR_IT[c.it], 42), c.n > 1 ? t('frTimes', c.n, itemName(FR_IT[c.it])) : itemName(FR_IT[c.it]), X[c.it], c.it in FR_BALL ? 'ball' : c.it === 'candy' ? 'candy' : 'med'];
  if (c.k === 'money') return [`<b class="fryen">₽</b>`, frCash(c.n), X.money, 'money'];
  if (c.k === 'charm') return [itemIcon(FR_CHARMS[c.c], 42), itemName(FR_CHARMS[c.c]), t('frCharm')[c.c], 'charm'];
  if (c.k === 'held') return [itemIcon(c.i, 42), itemName(c.i), frItemText(c.i), 'held'];
  if (c.k === 'pal') return [spr(c.pid, 60), monName(c.pid), X.pal(frTypes(run, c.pid).map(tname).join(', ')), 'pal'];
  const o = frMove(frRegion(run.r), c.mv);
  return [`<span class="frtm" style="${tvars(o.type || 0)}">TM</span>`, moveName(c.mv), X.tm(tname(o.type), o.power > 1 ? o.power : 0), 'tm'];
}
// what an item does: the mechanics in English, the region's own text in German
function frItemText(id) {
  const run = frRun(), ig = run && IG[frRegion(run.r).g], o = itemObj(id), tx = isDE() ? ig && (ig.d[id] || ig.f[id]) : (o && o.eff) || (ig && ig.f[id]);
  return frItemClean(tx || t('frC').held);
}
const frItemClean = (s) => s.replace(/^(Held: |Ein Item zum Tragen\. |Item zum Tragen\. )/, '').replace(/\s*\(.*?\)/g, '');
function frCardHtml(run, c, i) {
  const [ic, ti, sub, k] = frCardParts(run, c);
  return `<button class="frcard k-${k}" data-act="frcard" data-i="${i}" data-haptic><span class="frci">${ic}</span><span class="grow"><b>${esc(ti)}${k === 'charm' ? `<em class="tag">${esc(t('frCharmTag'))}</em>` : ''}</b><small>${esc(sub)}</small></span></button>`;
}
// cards come in one after the other, and the new levels count up
function frDeal(v) {
  if (!motionOK()) return;
  v.sc.querySelectorAll('.frcard').forEach((el, i) => el.animate([{ transform: 'translateY(16px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, delay: 120 + i * 90, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' }));
  v.sc.querySelectorAll('.frlvup em').forEach((el) => {
    const a = +el.dataset.from, z = +el.dataset.to, t0 = performance.now() + 250;
    const tick = (now) => { const k = Math.max(0, Math.min(1, (now - t0) / 600)); el.textContent = Math.round(a + (z - a) * k); if (k < 1 && el.isConnected) requestAnimationFrame(tick); };
    el.textContent = a;
    requestAnimationFrame(tick);
  });
  const gem = v.sc.querySelector('.frbadge .frgem');
  if (gem) gem.animate([{ transform: 'scale(.2) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1.18) rotate(6deg)', opacity: 1, offset: 0.7 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
}
// after taking a card: a held item or a TM asks at once who gets it; closing that leaves it in the bag
function frAfterCard(v, run, c) {
  frGo(v, run);
  const again = () => frShow(v);
  if (c.k === 'held') setTimeout(() => frGiveSheet(v, c.i, again), 260);
  else if (c.k === 'tm') setTimeout(() => frTeachSheet(v, c.mv, again), 260);
  else if (c.k === 'pal') toast(t('frJoined', monName(c.pid)));
}
function frAfterView(v, run) {
  const w = run.after, R = frRegion(run.r), c = run.catch, st = v.state;
  const fresh = st.shown !== (st.shown = `${run.floor}.${run.node}.${run.map.bi}.${run.phase}.${w ? 1 : 0}`);
  let h = frHead(run, w ? t('frVictory') : c ? t('frCatchT', monName(c.pid)) : t('frPickReward'));
  if (w) {
    h += '<div class="card frwin">';
    if (w.badge) { const b = frBoss(R, w.badge.b); h += `<div class="frbadge">${frGem(w.badge, true)}<span class="grow"><b>${esc(t('frBadgeGot', foeName(b)))}</b><small>${esc(t('frBadgeN', run.badges.length))}</small></span></div>`; }
    if (w.money) h += `<div class="frgain"><b class="fryen">₽</b><span class="grow">${esc(t('frPrize', frCash(w.money)))}</span></div>`;
    for (const u of w.hatched || []) { const m = frMem(run, u); if (m) h += `<div class="frgain">${spr(m.pid, 40, m.shiny)}<span class="grow">${esc(t('frHatched', monName(m.pid)))}</span></div>`; }
    const ups = new Map(w.lv.map(([u, a, z]) => [u, [a, z]]));
    h += `<div class="frlvs">${run.party.filter((m) => !m.egg && m.hp > 0 && !(w.hatched || []).includes(m.u)).map((m) => { const up = ups.get(m.u), g = frGrowth(m.pid), lo = frExpAt(g, m.lv), hi = frExpAt(g, m.lv + 1); return `<span class="frlvup">${spr(m.pid, 42, m.shiny)}<span><b>${esc(monName(m.pid))}</b><small>${up ? `Lv. ${up[0]} → <em data-from="${up[0]}" data-to="${up[1]}">${up[1]}</em>` : `Lv. ${m.lv}`}</small><i class="frxp"><i style="width:${m.lv >= 100 ? 100 : Math.round(((m.exp - lo) / Math.max(1, hi - lo)) * 100)}%"></i></i></span></span>`; }).join('')}</div>`;
    const learned = (w.learned || []).filter(([u]) => frMem(run, u));
    if (learned.length) h += `<p class="frlearn">${learned.map(([u, id]) => esc(t('frLearnedMv', monName(frMem(run, u).pid), moveName(id)))).join('<br>')}</p>`;
    h += '</div>';
  }
  if (c) h += frCatchHtml(run, c, !!w);
  else if (run.cards) {
    const cost = frRerollCost(run);
    h += `${w ? `<h3 class="sh">${esc(t('frPickReward'))}</h3>` : ''}<div class="frcards">${run.cards.map((x, i) => frCardHtml(run, x, i)).join('')}</div><div class="pad frgo"><button class="btn sec" data-act="frreroll"${run.money >= cost ? '' : ' disabled'}>${esc(t('frReroll', frCash(cost)))}</button></div>`;
  } else h += `<div class="pad frgo"><button class="btn" data-act="frnext">${esc(t('frNext'))}</button></div>`;
  h += `${frTeamH(run)}${frParty(run)}`;
  v.sc.innerHTML = h;
  if (fresh) frDeal(v);
  Object.assign(v.acts, {
    frcard: (b) => { const x = run.cards && run.cards[+b.dataset.i]; if (!x) return; frTakeCard(run, x); sfx('up'); frAfterNext(run); frAfterCard(v, run, x); },
    frreroll: () => { if (!frReroll(run)) return; frSave(run); sfx('open'); renderInPlace(v); frDeal(v); },
    frnext: () => { frAfterNext(run); sfx('tap'); frGo(v, run); },
    frball: (b) => frThrowFx(v, run, b.dataset.k),
    frleave: () => { if (st.throwing) return; frAfterNext(run); sfx('tap'); frGo(v, run); },
    frtofight: () => { if (st.throwing) return; run.catch = null; run.phase = 'foe'; frGo(v, run); },
  });
}
function frCatchHtml(run, c, after) {
  const balls = Object.keys(FR_BALL).filter((k) => frHas(run, k)), have = run.party.some((m) => m.pid === c.pid);
  return `${after ? `<h3 class="sh">${esc(t('frCatchT', monName(c.pid)))}${have ? `<b>${esc(t('frHaveIt'))}</b>` : ''}</h3>` : ''}${frScene(`<span class="frmid${after ? '' : ' big'}" id="frtarget">${art(c.pid, c.shiny)}</span><span class="frtag r">Lv. ${c.lv}${c.shiny ? `<i class="frshy">${ICON.shiny}</i>` : ''}</span><span class="frpl">${frPills(run, c.pid)}</span><span class="frsay" aria-live="polite"></span>`, `${c.legend ? 'dusk' : ''}${after ? ' low' : ''}`)}
    <div class="frballs">${balls.map((k) => `<button data-act="frball" data-k="${k}" data-haptic aria-label="${esc(`${itemName(FR_IT[k])}, ${pct(Math.round(frCatchP(run, c, k) * 100))}`)}">${itemIcon(FR_IT[k], 40)}<b>${pct(Math.max(1, Math.round(frCatchP(run, c, k) * 100)))}</b><small>×${run.bag[k]}</small></button>`).join('')}${balls.length ? '' : `<p>${esc(t('frNoBalls'))}</p>`}</div>
    <p class="note">${esc(c.legend ? t('frCatchStay') : c.full ? t('frCatchFull') : t('frCatchHint'))}</p>
    <div class="pad frgo">${after ? `<button class="btn sec" data-act="frleave">${esc(t('frLeaveIt'))}</button>` : `<span class="frtwo"><button class="btn sec" data-act="frtofight">${esc(t('frBattle'))}</button><button class="btn sec" data-act="frleave">${esc(t('frRun'))}</button></span>`}</div>`;
}
// A throw: the ball flies, the Pokémon goes in, the ball drops and shakes, and then it holds or bursts open.
async function frThrowFx(v, run, k) {
  const st = v.state, c = run.catch;
  if (st.throwing || !c) return;
  const res = frThrow(run, c, k);
  if (!res) return;
  // saved before the show, so closing the app does not give the ball back
  if (res.ok || res.fled) run.catch = null;
  frSave(run);
  st.throwing = true;
  sndInit();
  const sc = v.sc.querySelector('.frscene'), mon = v.sc.querySelector('#frtarget'), say = v.sc.querySelector('.frsay'), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  v.sc.querySelectorAll('.frballs button, .frgo button').forEach((x) => { x.disabled = true; });
  if (motionOK() && sc) {
    const W = sc.offsetWidth, H = sc.offsetHeight, ball = document.createElement('span');
    ball.className = 'frthrown';
    ball.innerHTML = itemIcon(FR_IT[k], 40);
    sc.appendChild(ball);
    const x = W / 2 - 20, top = H * 0.34, floor = H - 58, an = (el, fr, ms, o) => el.animate(fr, { duration: ms, fill: 'forwards', easing: 'ease-in-out', ...o }).finished.catch(() => {});
    sfx('throw', { pan: 0 });
    await an(ball, [{ transform: `translate(${-46}px,${H}px) rotate(0)` }, { transform: `translate(${x * 0.55}px,${top - 50}px) rotate(380deg)`, offset: 0.55 }, { transform: `translate(${x}px,${top}px) rotate(720deg)` }], 520, { easing: 'linear' });
    sfx('open', { pan: 0 });
    await an(mon, [{ transform: 'none', filter: 'brightness(1)', opacity: 1 }, { transform: 'scale(.1)', filter: 'brightness(3) saturate(0)', opacity: 0 }], 340);
    await an(ball, [{ transform: `translate(${x}px,${top}px)` }, { transform: `translate(${x}px,${floor}px)`, offset: 0.55, easing: 'ease-out' }, { transform: `translate(${x}px,${floor - 16}px)`, offset: 0.78, easing: 'ease-in' }, { transform: `translate(${x}px,${floor}px)` }], 460, { easing: 'ease-in' });
    for (let i = 0; i < res.shakes; i++) {
      await sleep(260);
      sfx('tap');
      await an(ball, [0, -18, 14, -8, 0].map((d) => ({ transform: `translate(${x + d * 0.35}px,${floor}px) rotate(${d}deg)` })), 380);
    }
    await sleep(260);
    if (res.ok) {
      sfx('up', { pan: 0 });
      ball.classList.add('held');
      an(ball, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.7)' }, { filter: 'brightness(.8)' }], 420);
    } else {
      sfx('open', { pan: 0 });
      ball.remove();
      await an(mon, [{ transform: 'scale(.1)', filter: 'brightness(3) saturate(0)', opacity: 0 }, { transform: 'scale(1.08)', filter: 'brightness(1.3)', opacity: 1, offset: 0.7 }, { transform: 'none', filter: 'brightness(1)', opacity: 1 }], 380);
      if (res.fled) await an(mon, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(150px)', opacity: 0 }], 420, { easing: 'ease-in' });
    }
  }
  if (say) { say.textContent = res.ok ? t('frGotcha', monName(c.pid)) : res.fled ? t('frRanAway', monName(c.pid)) : t('frMiss')[res.shakes]; say.classList.add('on'); }
  await sleep(res.ok ? 1500 : res.fled ? 1200 : 900);
  st.throwing = false;
  if (!v.el.isConnected || st.phase !== 'setup') return;
  if (res.ok || res.fled) { frAfterNext(run); frGo(v, run); } else renderInPlace(v);
}

/* ---------------- questions: a move to learn, an evolution, a full team ---------------- */
// true while there is something to ask; answered ones leave the list
function frQueueView(v, run) {
  while (run.queue.length) {
    const q = run.queue[0], m = q.u ? frMem(run, q.u) : null;
    if ((q.k !== 'full' && !m) || (q.k === 'move' && (m.m.includes(q.mv) || !MOVE.has(q.mv)))) { run.queue.shift(); continue; }
    if (q.k === 'move' && m.m.length < 4) { m.m.push(q.mv); run.queue.shift(); continue; }
    if (q.k === 'move') frMoveView(v, run, q, m); else if (q.k === 'evo') frEvoView(v, run, q, m); else frFullView(v, run, q);
    return true;
  }
  frSave(run);
  return false;
}
function frMoveView(v, run, q, m) {
  v.sc.innerHTML = `${frHead(run, t('frMoveNew'))}<div class="card frask">${spr(m.pid, 72, m.shiny)}<span class="grow"><b>${esc(t('frMoveT', monName(m.pid), moveName(q.mv)))}</b><small>${esc(t('frMoveP'))}</small></span></div>
    <div class="list frnew">${frMoveRow(run, q.mv)}<p class="frmdesc">${esc(moveDesc(q.mv))}</p></div>
    <h3 class="sh">${esc(t('frMoveOld'))}</h3><div class="list">${m.m.map((id, i) => frMoveRow(run, id, `data-act="frforget" data-i="${i}"`, 'button')).join('')}</div>
    <div class="pad frgo"><button class="btn sec" data-act="frnomove">${esc(t('frMoveNo', moveName(q.mv)))}</button></div>`;
  Object.assign(v.acts, {
    frforget: (b) => { const old = m.m[+b.dataset.i]; m.m[+b.dataset.i] = q.mv; run.queue.shift(); sfx('up'); toast(t('frLearned', monName(m.pid), moveName(q.mv), moveName(old)), 2400); frGo(v, run); },
    frnomove: () => { run.queue.shift(); sfx('tap'); frGo(v, run); },
    frbag: () => frBagSheet(v),
  });
}
function frEvoView(v, run, q, m) {
  const st = v.state, one = q.to.length === 1, from = m.pid;
  let to = one ? q.to[0] : 0;
  v.sc.innerHTML = `<div class="lt"><h2>${esc(t('frEvoGo'))}</h2></div>${frScene(`<span class="frmid big" id="frevo">${art(from, m.shiny)}</span>`, 'dusk')}
    <p class="frevot" aria-live="polite"><b>${esc(t('frEvoT', monName(from)))}</b><small>${esc(one ? t('frEvoP', monName(from)) : t('frEvoPick', monName(from)))}</small></p>
    ${one ? '' : `<div class="frpicks2">${q.to.map((pid) => `<button data-act="frevopick" data-to="${pid}">${spr(pid, 64, m.shiny)}<b>${esc(monName(pid))}</b>${frPills(run, pid)}</button>`).join('')}</div>`}
    <div class="pad frgo">${one ? `<button class="btn" data-act="frevogo">${esc(t('frEvoGo'))}</button>` : ''}<button class="btn sec" data-act="frevono">${esc(t('frEvoNo'))}</button></div>`;
  const go = async () => {
    if (st.evolving || !to) return;
    st.evolving = true;
    sndInit();
    run.queue.shift();
    run.learned = [];
    frEvolve(run, m, to);
    frSave(run); // done before the show, so nothing is lost when the app closes
    v.sc.querySelectorAll('.frgo button, .frpicks2 button').forEach((b) => { b.disabled = true; });
    const box = v.sc.querySelector('#frevo'), say = v.sc.querySelector('.frevot');
    say.innerHTML = `<b>${esc(t('frEvoT', monName(from)))}</b>`;
    if (motionOK()) {
      box.insertAdjacentHTML('beforeend', `<span class="frevo2">${art(to, m.shiny)}</span>`);
      const a = box.firstElementChild, z = box.lastElementChild, white = 'brightness(0) invert(1)';
      sfx('change', { pan: 0 });
      await a.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2.5) saturate(0)' }], { duration: 600, fill: 'forwards' }).finished.catch(() => {});
      a.style.filter = z.style.filter = white;
      a.getAnimations().forEach((x) => x.cancel());
      // the two shapes take turns, faster and faster
      for (let i = 0, ms = 260; i < 11; i++, ms = Math.max(60, ms * 0.8)) {
        const on = i % 2 === 0 ? z : a, off = i % 2 === 0 ? a : z;
        on.style.opacity = 1; off.style.opacity = 0;
        await on.animate([{ transform: 'scale(.82)' }, { transform: 'scale(1)' }], { duration: ms }).finished.catch(() => {});
      }
      a.style.opacity = 0; z.style.opacity = 1; z.style.filter = '';
      sfx('up', { pan: 0 });
      await z.animate([{ filter: white }, { filter: 'brightness(2.5)', offset: 0.4 }, { filter: 'brightness(1)' }], { duration: 700 }).finished.catch(() => {});
    } else box.innerHTML = art(to, m.shiny);
    bCry(v, to);
    if (say) say.innerHTML = `<b>${esc(t('frEvoDone', monName(from), monName(to)))}</b>`;
    await new Promise((r) => setTimeout(r, 1500));
    st.evolving = false;
    if (v.el.isConnected && st.phase === 'setup') frGo(v, frRun() || run);
  };
  Object.assign(v.acts, {
    frevogo: go,
    frevopick: (b) => { to = +b.dataset.to; go(); },
    frevono: () => { if (st.evolving) return; run.queue.shift(); m.no = [...new Set([...(m.no || []), ...q.to])]; sfx('tap'); frGo(v, run); },
  });
}
function frFullView(v, run, q) {
  const n = q.mon;
  const row = (m, attr) => `<button class="lrow frsheetmon" ${attr}>${m.egg ? `<span class="fregg sm">${FR_EGG}</span>` : spr(m.pid, 48, m.shiny)}<span class="grow"><b>${esc(frName(m))}${m.egg ? '' : ` <span class="frl">Lv. ${m.lv}</span>`}</b>${m.egg ? `<small>${esc(t('frEggLeft', m.egg))}</small>` : m.hp <= 0 ? `<small class="frdown">${esc(t('frDown'))}</small>` : frHpBar(m.hp)}</span>${m.egg ? '' : frPills(run, m.pid)}</button>`;
  v.sc.innerHTML = `${frHead(run, t('frFullT'))}<div class="card frask">${spr(n.pid, 72, n.shiny)}<span class="grow"><b>${esc(monName(n.pid))} <span class="frl">Lv. ${n.lv}</span></b>${frPills(run, n.pid)}<small>${esc(t('frFullP', monName(n.pid)))}</small></span></div>
    <div class="list">${run.party.map((m) => row(m, `data-act="frout" data-u="${m.u}"`)).join('')}</div>
    <div class="pad frgo"><button class="btn sec" data-act="frnofull">${esc(t('frLetGo', monName(n.pid)))}</button></div>`;
  Object.assign(v.acts, {
    frout: (b) => {
      const at = run.party.findIndex((m) => m.u === +b.dataset.u);
      if (at < 0) return;
      if (run.party[at].i) run.held.push(run.party[at].i);
      run.party[at] = n;
      run.queue.shift();
      sfx('open');
      toast(t('frJoined', monName(n.pid)));
      frGo(v, run);
    },
    frnofull: () => { run.queue.shift(); sfx('tap'); frGo(v, run); },
  });
}

/* ---------------- rooms without a battle ---------------- */
const frRoom = (run) => run.map.nodes[run.node] || {};
const frLeaveRoom = (v, run) => { run.phase = 'map'; sfx('tap'); frGo(v, run); };
function frCenterView(v, run) {
  const n = frRoom(run), k = FR_HEAL[run.rank], was = new Map(run.party.map((m) => [m.u, m.hp]));
  const now = !n.done;
  if (now) { frHeal(run); n.done = 1; frSave(run); }
  v.sc.innerHTML = `${frHead(run, t('frCenterT'))}${frScene(`<span class="frdesk"><span class="frcross">${FR_KIND_IC.center}</span><span class="frtray">${run.party.filter((m) => !m.egg).map(() => itemIcon(FR_IT.ball, 30)).join('')}</span></span>`, 'hall')}
    <p class="frevot"><b>${esc(k >= 1 ? t('frHealed') : t('frHealedPart', pct(k * 100)))}</b><small>${esc(t('frCenterSub'))}</small></p>
    ${frParty(run)}<div class="pad frgo"><button class="btn" data-act="frleave">${esc(t('frNext'))}</button></div>`;
  if (now) {
    sndInit();
    sfx('heal', { pan: 0 });
    if (motionOK()) {
      v.sc.querySelectorAll('.frtray .iti').forEach((el, i) => el.animate([{ filter: 'brightness(1)', transform: 'translateY(-14px)', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.3 }, { filter: 'brightness(1.9)', offset: 0.6 }, { filter: 'brightness(1)' }], { duration: 900, delay: i * 110, fill: 'backwards' }));
      v.sc.querySelectorAll('.frmon[data-u]').forEach((el) => { const bar = el.querySelector('.frhp i'), hp = was.get(+el.dataset.u); if (bar) bar.animate([{ width: `${hp * 100}%` }, { width: bar.style.width }], { duration: 900, delay: 350, easing: 'ease-out', fill: 'backwards' }); });
    }
  }
  v.acts.frleave = () => frLeaveRoom(v, run);
}
function frMartView(v, run) {
  const shop = frRoom(run).shop || [], X = t('frC');
  v.sc.innerHTML = `${frHead(run, t('frMartT'))}<p class="note frlead">${esc(t('frMartP'))}</p><div class="list frshop">${shop.map((x, i) => {
    const [ic, ti, sub] = x.k === 'tm' ? frCardParts(run, x) : x.k === 'held' ? [itemIcon(x.i, 36), itemName(x.i), frItemText(x.i)] : [itemIcon(FR_IT[x.k], 36), itemName(FR_IT[x.k]), X[x.k]];
    const has = x.one ? 0 : run.bag[x.k] || 0;
    return `<div class="lrow"><span class="frci sm">${ic}</span><span class="grow">${esc(ti)}<small>${esc(sub)}${has ? ` <b>${esc(t('frInBag', has))}</b>` : ''}</small></span><button class="frbuy" data-act="frbuy" data-i="${i}" data-haptic${!x.sold && run.money >= x.p ? '' : ' disabled'}>${esc(x.sold ? t('frSold') : frCash(x.p))}</button></div>`;
  }).join('')}</div><div class="pad frgo"><button class="btn" data-act="frleave">${esc(t('frNext'))}</button></div>${frTeamH(run)}${frParty(run)}`;
  Object.assign(v.acts, {
    frbuy: (b) => {
      const x = shop[+b.dataset.i];
      if (!x || !frBuy(run, x)) return;
      frSave(run);
      sfx('up');
      renderInPlace(v);
      const back = () => renderInPlace(v);
      if (x.k === 'held') frGiveSheet(v, x.i, back); else if (x.k === 'tm') frTeachSheet(v, x.mv, back);
    },
    frleave: () => frLeaveRoom(v, run),
  });
}
const FR_EV_IC = {
  item: (ev) => itemIcon(FR_IT[ev.it], 64),
  spring: () => frSvg('<ellipse cx="32" cy="48" rx="27" ry="10" fill="#7CC7E8"/><ellipse cx="32" cy="46" rx="21" ry="6.5" fill="#B9E6F7"/><path d="M20 36c-4-5 4-8 0-14M32 34c-4-6 4-9 0-17M44 36c-4-5 4-8 0-14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M4 50c2-6 7-7 10-5M60 50c-2-6-7-7-10-5" fill="none" stroke="#6B7280" stroke-width="7" stroke-linecap="round"/>', 64),
  gamble: () => '<span class="frcoin"><i>₽</i></span>',
  tutor: (ev) => `<span class="frtm big" style="${tvars(frMove(frRegion(frRun().r), ev.mv).type || 0)}">${esc(tname(frMove(frRegion(frRun().r), ev.mv).type))}</span>`,
  trade: (ev) => art(ev.mon.pid),
  egg: () => `<span class="frbigegg">${FR_EGG}</span>`,
  shrine: () => frSvg('<path d="M8 58h48v-6H8zM14 52h36v-5H14z" fill="#7B8190"/><path d="M19 47V26h6v21zM39 47V26h6v21z" fill="#B23A2A"/><path d="M27 47V32h10v15z" fill="#2B2F3A"/><path d="M6 24c8 0 20-5 26-14 6 9 18 14 26 14l-2 5H8z" fill="#3B4153"/><circle cx="32" cy="38" r="3" fill="#FFD66B"/>', 64),
  legend: (ev) => `<span class="frshade">${art(ev.foe.team[0].pid)}</span>`,
};
function frEventView(v, run) {
  const ev = frRoom(run).ev, E = t('frEv')[ev.k], X = t('frEvR');
  let res = '', btns = '';
  const leave = (k = 'sec') => `<button class="btn${k ? ' ' + k : ''}" data-act="frleave">${esc(ev.done ? t('frNext') : t('frLeaveEv'))}</button>`;
  if (ev.k === 'gamble' && ev.won != null) res = ev.won ? X.win(frCash(ev.bet)) : X.lose(frCash(ev.bet));
  if (ev.done) {
    const got = ev.k === 'trade' ? frMem(run, ev.got) : null;
    res = { item: () => X.item(ev.n > 1 ? t('frTimes', ev.n, itemName(FR_IT[ev.it])) : itemName(FR_IT[ev.it])), spring: () => X.spring, egg: () => X.egg, trade: () => (got ? X.trade(monName(ev.gave), monName(got.pid)) : ''), shrine: () => (ev.good ? X.good : X.bad), gamble: () => res, tutor: () => ev.res || '' }[ev.k]();
    btns = ev.k === 'shrine' && ev.good && run.cards ? `<button class="btn" data-act="frshrine">${esc(t('frTakeReward'))}</button>` : leave('');
  } else if (ev.k === 'gamble') btns = `<button class="btn" data-act="frdo"${run.money >= ev.bet ? '' : ' disabled'}>${esc(t('frBet', frCash(ev.bet)))}</button>${leave()}`;
  else btns = `<button class="btn" data-act="frdo">${esc(E[2])}</button>${leave()}`;
  let more = '';
  if (ev.k === 'tutor' && !ev.done) more = `<div class="list">${frMoveRow(run, ev.mv)}<p class="frmdesc">${esc(moveDesc(ev.mv))}</p></div>`;
  if (ev.k === 'trade' && !ev.done) more = `<div class="frtype">${esc(monName(ev.mon.pid))} ${frPills(run, ev.mon.pid)}</div>`;
  if (ev.k === 'gamble' && !ev.done) more = `<p class="note frc">${esc(t('frBetLeft', ev.n))}</p>`;
  const shown = ev.k === 'trade' && ev.done && frMem(run, ev.got) ? art(frMem(run, ev.got).pid, frMem(run, ev.got).shiny) : FR_EV_IC[ev.k](ev);
  v.sc.innerHTML = `${frHead(run, E[0])}${frScene(`<span class="frmid ev k-${ev.k}">${shown}</span>`, ev.k === 'legend' || ev.k === 'shrine' ? 'dusk' : '')}<p class="frevot">${res ? `<b>${esc(res)}</b>` : `<span>${esc(E[1])}</span>`}</p>${more}<div class="pad frgo">${btns}</div>${frTeamH(run)}${frParty(run)}`;
  const done = (snd) => { frSave(run); sfx(snd); renderInPlace(v); const p = v.sc.querySelector('.frevot'); if (motionOK() && p) p.animate([{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300 }); };
  Object.assign(v.acts, {
    frleave: () => { if (!v.state.flip) frLeaveRoom(v, run); },
    frshrine: () => { run.phase = 'reward'; frGo(v, run); },
    frdo: async () => {
      sndInit();
      if (ev.k === 'legend') { frRoom(run).foe = ev.foe; run.phase = 'foe'; sfx('start'); return frGo(v, run); }
      if (ev.k === 'tutor') return frTeachSheet(v, ev.mv, (ok, text) => { if (ok) { ev.done = 1; ev.res = text; done('up'); } }, true);
      if (ev.k === 'trade') return frPickMon(run, t('frGive'), (m) => !m.egg, (m) => { frEventGo(run, ev, m.u); done('open'); });
      if (ev.k === 'gamble') {
        if (v.state.flip || run.money < ev.bet) return;
        v.state.flip = true;
        const coin = v.sc.querySelector('.frcoin');
        frEventGo(run, ev);
        frSave(run);
        sfx('throw', { pan: 0 });
        if (motionOK() && coin) await coin.animate([{ transform: 'translateY(0) rotateX(0)' }, { transform: 'translateY(-52px) rotateX(900deg)', offset: 0.5, easing: 'ease-in' }, { transform: 'translateY(0) rotateX(1800deg)' }], { duration: 900, easing: 'ease-out' }).finished.catch(() => {});
        v.state.flip = false;
        if (v.el.isConnected && v.state.phase === 'setup') done(ev.won ? 'up' : 'down');
        return;
      }
      frEventGo(run, ev);
      done(ev.k === 'spring' ? 'heal' : ev.k === 'shrine' && !ev.good ? 'down' : 'up');
    },
  });
}
// between the battles of the League
function frBetweenView(v, run) {
  const R = frRegion(run.r), b = frBoss(R, run.map.boss[run.map.bi]), team = frBossTeam(run, b);
  v.sc.innerHTML = `${frHead(run, t('frE4N', run.map.bi + 1))}${frBar(run)}${frBossCard(run, b, team)}<p class="note">${esc(t('frBetween'))}</p><div class="pad frgo"><button class="btn" data-act="frgo">${esc(t('frToNext', foeName(b)))}</button></div>${frTeamH(run)}${frParty(run, { foes: team })}`;
  v.acts.frgo = () => { frEnterBoss(run); sfx('tap'); frGo(v, run); };
}

/* ---------------- the end of a run ---------------- */
function frEndView(v, run) {
  const R = frRegion(run.r), won = run.phase === 'won', e = run.end || {}, b = e.b ? frBoss(R, e.b) : null, meta = frMeta(), team = run.party.filter((m) => !m.egg);
  let h = `<div class="lt"><h2>${esc(won ? t('frHof') : t('frRunOver'))}</h2></div>`;
  if (won) {
    h += `<div class="frhofbig"><div class="frhofsh">${FR_CROWN}<b>${esc(t('frChampT', frRegName(R)))}</b><small>${esc(frRankName(run.rank))}</small></div><div class="frhofgrid n${team.length}">${team.map((m) => `<span class="frhofm">${art(m.pid, m.shiny)}<b>${esc(monName(m.pid))}</b><small>Lv. ${m.lv}</small></span>`).join('')}</div></div>`;
    if (run.rank < FR_RANK_LV.length - 1) h += `<p class="note frunlock">${esc(t('frUnlocked', frRankName(run.rank + 1)))}</p>`;
  } else {
    const who = e.quit ? t('frGaveUp') : t('frBeatenBy', b ? foeName(b) : e.wild ? monName(e.wild) : t('frTrainers')[e.cls]);
    h += `<div class="card frover">${b ? frAv(run, b, 60) : e.wild ? spr(e.wild, 60) : ''}<span class="grow"><b>${esc(who)}</b><small>${esc(t('frReached', frFloorName(run, e.floor), frRegName(R), frRankName(run.rank)))}</small>${e.best ? `<span class="tag">${esc(t('frNewBest'))}</span>` : ''}</span></div>`;
    h += `<div class="frclimb" aria-hidden="true">${Array.from({ length: FR_FLOORS }, (_, i) => `<i class="${i < e.floor ? 'on' : i === e.floor ? 'at' : ''}" style="${run.badges[i] ? tvars(run.badges[i].t || 0) : ''}">${i === FR_FLOORS - 1 ? FR_CROWN : i + 1}</i>`).join('')}</div>`;
  }
  h += `<div class="frstats"><span><b>${run.st.w}</b>${esc(t('frWinsL'))}</span><span><b>${run.st.ko}</b>${esc(t('frKoL'))}</span><span><b>${run.st.caught}</b>${esc(t('frCaughtL'))}</span><span><b>${run.st.turns}</b>${esc(t('bTurnsL'))}</span></div>`;
  if (!won) h += `<h3 class="sh">${esc(t('frYourTeam'))}</h3>${frParty(run)}`;
  const top = team.slice().sort((x, y) => y.ko - x.ko)[0];
  if (top && top.ko) h += `<p class="note">${esc(t('frMvp', monName(top.pid), top.ko))}</p>`;
  h += `<div class="pad frgo"><button class="btn" data-act="fragain">${esc(t('frAgain'))}</button><button class="btn sec" data-act="frhome">${esc(t('frToFrontier'))}</button></div>`;
  v.sc.innerHTML = h;
  if (won && motionOK()) v.sc.querySelectorAll('.frhofm').forEach((el, i) => el.animate([{ transform: 'translateY(18px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 150 + i * 140, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' }));
  const home = () => { store.set('fr.region', run.r); if (won && run.rank < FR_RANK_LV.length - 1 && meta.rank > run.rank) store.set('fr.rank', run.rank + 1); store.set('fr.run', null); };
  Object.assign(v.acts, { fragain: () => { home(); sfx('tap'); frShow(v); }, frhome: () => { home(); pop(); } });
}

/* ---------------- sheets: a Pokémon, the bag, who gets something ---------------- */
// the party to choose from; ok(m) says who can be chosen, sub(m) an extra line
function frPickMon(run, title, ok, cb, opt = {}) {
  openSheet(title, `${opt.note ? `<p class="note bnote">${esc(opt.note)}</p>` : ''}<div class="list">${run.party.map((m) => `<button class="lrow frsheetmon" data-u="${m.u}"${ok(m) ? '' : ' disabled'}>${m.egg ? `<span class="fregg sm">${FR_EGG}</span>` : spr(m.pid, 48, m.shiny)}<span class="grow"><b>${esc(frName(m))}${m.egg ? '' : ` <span class="frl">Lv. ${m.lv}</span>`}</b>${m.egg ? '' : m.hp <= 0 ? `<small class="frdown">${esc(t('frDown'))}</small>` : frHpBar(m.hp)}${opt.sub && !m.egg ? `<small>${opt.sub(m)}</small>` : ''}</span>${m.egg ? '' : frPills(run, m.pid)}</button>`).join('')}</div>`, (e) => {
    const b = e.target.closest('[data-u]');
    if (!b || b.disabled) return;
    if (!opt.stay) closeSheet();
    cb(frMem(run, +b.dataset.u));
  });
}
// give a held item from the bag; back() redraws the page behind
function frGiveSheet(v, i, back) {
  const run = frRun();
  if (!run || !run.held.includes(i)) return;
  frPickMon(run, itemName(i), (m) => !m.egg, (m) => { frHold(run, m, i); frSave(run); sfx('up'); toast(t('frGave', monName(m.pid), itemName(i))); back(); }, { note: frItemText(i), sub: (m) => (m.i ? `${itemIcon(m.i, 16)}${esc(itemName(m.i))}` : '') });
}
// teach a TM from the bag, or a tutor's move (free); back(true, text) when it was learned
function frTeachSheet(v, mv, back, tutor) {
  const run = frRun();
  if (!run || (!tutor && !run.tms.includes(mv))) return;
  const done = (m, text) => { if (!tutor) run.tms.splice(run.tms.indexOf(mv), 1); frSave(run); sfx('up'); toast(text, 2200); back(true, text); };
  const o = frMove(frRegion(run.r), mv);
  frPickMon(run, `${tutor ? '' : 'TM: '}${moveName(mv)}`, (m) => frCanTm(run, m, mv), (m) => {
    if (m.m.length < 4) { m.m.push(mv); return done(m, t('frLearnedMv', monName(m.pid), moveName(mv))); }
    setTimeout(() => openSheet(moveName(mv), `<p class="note bnote">${esc(t('frMoveP'))}</p><div class="list frnew">${frMoveRow(run, mv)}</div><div class="list">${m.m.map((id, i) => frMoveRow(run, id, `data-i="${i}"`, 'button')).join('')}</div>`, (e) => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      closeSheet();
      const old = m.m[+b.dataset.i];
      m.m[+b.dataset.i] = mv;
      done(m, t('frLearned', monName(m.pid), moveName(mv), moveName(old)));
    }), 270);
  }, { note: [tname(o.type), o.power > 1 ? t('frPow', o.power) : '', t('frWho')].filter(Boolean).join('. '), sub: (m) => (frCanTm(run, m, mv) ? '' : esc(t('frKnows'))) });
}
const FR_MED = ['potion', 'super', 'hyper', 'max', 'revive', 'maxrev', 'candy'];
// after an item: the page behind shows it; a new move or an evolution takes over the page
function frUsed(v, run, m, k) {
  frSave(run);
  sfx(k === 'candy' ? 'up' : 'heal', { pan: 0 });
  toast(k === 'candy' ? t('frGrew', monName(m.pid), m.lv) : t('frHealedMon', monName(m.pid)));
  if (run.queue.length) { closeSheet(); frShow(v); return true; }
  renderInPlace(v);
  return false;
}
function frBagSheet(v) {
  const run = frRun();
  if (!run) return;
  const row = (attr, ic, ti, sub, n, act, off) => `<${act ? 'button' : 'div'} class="lrow" ${act ? attr : ''}${off ? ' disabled' : ''}><span class="frci sm">${ic}</span><span class="grow">${esc(ti)}${n > 1 ? ` <span class="frl">×${n}</span>` : ''}<small class="clamp2">${esc(sub)}</small></span>${act ? `<span class="fruse">${esc(act)}</span>` : ''}</${act ? 'button' : 'div'}>`;
  const sec = (ti, rows) => (rows.length ? `<h3 class="sh">${esc(ti)}</h3><div class="list">${rows.join('')}</div>` : '');
  const X = t('frC');
  const med = FR_MED.filter((k) => frHas(run, k)).map((k) => row(`data-use="${k}"`, itemIcon(FR_IT[k], 34), itemName(FR_IT[k]), X[k], run.bag[k], t('frUse'), !run.party.some((m) => frUsable(m, k))));
  const balls = Object.keys(FR_BALL).filter((k) => frHas(run, k)).map((k) => row('', itemIcon(FR_IT[k], 34), itemName(FR_IT[k]), X[k], run.bag[k]));
  const tms = run.tms.map((id) => row(`data-tm="${id}"`, `<span class="frtm sm" style="${tvars(frMove(frRegion(run.r), id).type || 0)}">TM</span>`, moveName(id), X.tm(tname(frMove(frRegion(run.r), id).type), frMove(frRegion(run.r), id).power), 1, t('frTeach')));
  const held = run.held.map((id) => row(`data-held="${id}"`, itemIcon(id, 34), itemName(id), frItemText(id), 1, t('frGiveIt')));
  const charms = run.charms.map((c) => row('', itemIcon(FR_CHARMS[c], 34), itemName(FR_CHARMS[c]), t('frCharm')[c], 1));
  const html = sec(t('frBagMed'), med) + sec(t('frBagHeld'), held) + sec(t('frBagTm'), tms) + sec(t('frBagCharm'), charms) + sec(t('frBagBall'), balls);
  const back = () => renderInPlace(v);
  openSheet(t('frBag'), html || `<p class="note bnote">${esc(t('frBagEmpty'))}</p>`, (e) => {
    const b = e.target.closest('[data-use],[data-tm],[data-held]');
    if (!b || b.disabled) return;
    if (b.dataset.held) return frGiveSheet(v, +b.dataset.held, back);
    if (b.dataset.tm) return frTeachSheet(v, +b.dataset.tm, back);
    frUseSheet(v, b.dataset.use);
  });
}
// use one kind of medicine, again and again while there is some left and someone who needs it
function frUseSheet(v, k) {
  const run = frRun();
  frPickMon(run, `${itemName(FR_IT[k])} ×${run.bag[k] || 0}`, (m) => frUsable(m, k), (m) => {
    if (!frUse(run, m, k)) return;
    if (frUsed(v, run, m, k)) return;
    if (frHas(run, k) && run.party.some((x) => frUsable(x, k))) frUseSheet(v, k); else closeSheet();
  }, { stay: true, note: t('frC')[k], sub: (m) => `${Math.ceil(m.hp * frMaxHp(run, m))}/${frMaxHp(run, m)} ${esc(t('bHp'))}` });
}
// the stats of a Pokémon at its level, as the battle engine works them out
function frStats(run, m) {
  const s = MON.get(m.pid).stats, nat = INF.natures[m.nat] || [], hp = frMaxHp(run, m);
  return [hp, ...[1, 2, 3, 4, 5].map((i) => { const x = Math.floor(((2 * s[i] + (m.iv ? m.iv[i] : 15) + FR_EV / 4) * m.lv) / 100) + 5; return Math.floor(x * (nat[1] === i + 1 && nat[1] !== nat[2] ? 1.1 : nat[2] === i + 1 && nat[1] !== nat[2] ? 0.9 : 1)); })];
}
function frMemberSheet(v, u) {
  const run = frRun(), m = run && frMem(run, u);
  if (!m) return;
  const R = frRegion(run.r), over = run.phase === 'over' || run.phase === 'won', alive = frAlive(run), busy = run.phase === 'battle';
  if (m.egg) return openSheet(t('frEgg'), `<div class="frms"><span class="frbigegg">${FR_EGG}</span><span class="grow"><b>${esc(t('frEgg'))}</b><small>${esc(t('frEggLeft', m.egg))}</small></span></div>`);
  const g = frGrowth(m.pid), lo = frExpAt(g, m.lv), hi = frExpAt(g, m.lv + 1), mx = frMaxHp(run, m), st = frStats(run, m), nat = INF.natures[m.nat] || [];
  const med = over ? [] : FR_MED.filter((k) => frHas(run, k) && frUsable(m, k));
  const html = `<div class="frms">${spr(m.pid, 96, m.shiny)}<span class="grow"><span class="frl">Lv. ${m.lv}${m.shiny ? ` <i class="frshy">${ICON.shiny}</i>` : ''}</span>${frPills(run, m.pid)}${m.hp <= 0 ? `<small class="frdown">${esc(t('frDown'))}</small>` : `<span class="frhl">${frHpBar(m.hp)}<small>${Math.max(1, Math.ceil(m.hp * mx))}/${mx}</small></span>`}<i class="frxp"><i style="width:${m.lv >= 100 ? 100 : Math.round(((m.exp - lo) / Math.max(1, hi - lo)) * 100)}%"></i></i><small>${m.lv < 100 ? esc(t('frExpBar', frNum(Math.max(1, hi - m.exp)))) : ''}</small></span></div>
    ${med.length ? `<h3 class="sh">${esc(t('frHealWith'))}</h3><div class="frquick">${med.map((k) => `<button data-use="${k}" data-haptic>${itemIcon(FR_IT[k], 28)}<span>${esc(itemName(FR_IT[k]))}</span><b>×${run.bag[k]}</b></button>`).join('')}</div>` : ''}
    <h3 class="sh">${esc(t('moves'))}</h3><div class="list">${m.m.map((id) => frMoveRow(run, id)).join('')}</div>
    <h3 class="sh">${esc(t('frStatsT'))}${nat[0] ? `<b>${esc(natureName(nat[0]))}</b>` : ''}</h3><div class="frstat6">${st.map((x, i) => `<span class="${i && nat[1] !== nat[2] ? (nat[1] === i + 1 ? 'up' : nat[2] === i + 1 ? 'dn' : '') : ''}"><small>${esc(t('statsShort')[i])}</small><b>${x}</b></span>`).join('')}</div>
    <div class="list">${m.ab ? `<div class="lrow"><span class="grow">${esc(abilName(m.ab))}<small>${esc(abilDesc(m.ab))}</small></span></div>` : ''}${m.i ? `<div class="lrow">${itemIcon(m.i, 32)}<span class="grow">${esc(itemName(m.i))}<small>${esc(frItemText(m.i))}</small></span>${over || busy ? '' : `<button class="fruse" data-off="1">${esc(t('frTakeOff'))}</button>`}</div>` : ''}</div>
    <p class="note">${esc(t('frMemStats', m.ko, m.f))}</p>
    ${over || busy ? '' : `<div class="pad frgo">${m.hp > 0 && alive[0] !== m ? `<button class="btn sec" data-front="1">${esc(t('frFirst'))}</button>` : ''}${m.hp <= 0 || alive.length > 1 ? (run.party.length > 1 ? `<button class="btn sec frrel" data-rel="1">${esc(t('frRelease'))}</button>` : '') : ''}</div>`}`;
  let sure = false;
  openSheet(monName(m.pid), html, (e) => {
    const b = e.target.closest('[data-use],[data-front],[data-rel],[data-off]');
    if (!b) return;
    if (b.dataset.use) { const k = b.dataset.use; if (frUse(run, m, k) && !frUsed(v, run, m, k)) { const y = $('#sheetBody').scrollTop; frMemberSheet(v, u); $('#sheetBody').scrollTop = y; } return; }
    if (b.dataset.off) { run.held.push(m.i); m.i = 0; frSave(run); sfx('tap'); renderInPlace(v); frMemberSheet(v, u); return; }
    if (b.dataset.rel && !sure) { sure = true; b.classList.add('danger'); b.textContent = t('frReleaseSure', monName(m.pid)); return; }
    closeSheet();
    if (b.dataset.rel) { if (m.i) run.held.push(m.i); run.party = run.party.filter((x) => x.u !== u); }
    else run.party = [m, ...run.party.filter((x) => x !== m)];
    frSave(run);
    sfx('tap');
    renderInPlace(v);
  });
}

/* ---------------- the banner on the start page ---------------- */
// a run in progress shows its floor and its party; otherwise three starters set out
function frBanner() {
  const run = frRun(), on = run && run.phase !== 'over' && run.phase !== 'won';
  const team = on ? run.party.filter((m) => !m.egg).slice(0, 4).map((m) => [m.pid, m.shiny]) : STARTERS[frRegion(store.get('fr.region', 'kanto')).g].map((p) => [p, false]);
  return `<button class="frban" data-go="frontier"><span class="grow"><b>${esc(t('frTitle'))}</b><small>${esc(on ? t('frResume', frFloorName(run), frRegName(frRegion(run.r))) : t('frSub'))}</small>${on ? `<span class="frgems">${Array.from({ length: 8 }, (_, i) => frGem(run.badges[i])).join('')}</span>` : ''}</span><span class="frbant" aria-hidden="true">${team.map(([p, s]) => spr(p, 50, s)).join('')}</span></button>`;
}
