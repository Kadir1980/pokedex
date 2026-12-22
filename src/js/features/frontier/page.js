/* ---------------- Battle Frontier: the page ----------------
   One view for the whole run: the Frontier (regions, rank, Hall of Fame), the draft, the doors, choosing who fights,
   the rewards, the Pokémon Center and the end. The battle itself is the normal fight view. */
function viewFrontier() {
  return View({ title: '', back: true, large: true, render: renderFrontier, route: ['page', 'frontier'], state: { phase: 'setup', fr: true }, guard: frGuard });
}
// leaving in the middle of a battle ends the run, so it asks first
function frGuard(v) {
  const st = v.state;
  if (st.phase !== 'fight' || st.over) return false;
  openSheet(t('frLeaveQ'), `<p class="note bnote">${esc(t('frLeaveSub'))}</p><div class="pad"><button class="btn danger" style="width:100%" data-x="1">${esc(t('frLeave'))}</button></div>`, (e) => {
    if (!e.target.closest('[data-x]')) return;
    closeSheet();
    st.over = 'loss';
    frRecord(st);
    battleStop(v);
    st.phase = 'setup';
    v.render();
    v.sc.scrollTop = 0;
  });
  return true;
}
const frRedraw = (v) => { if (v.el.isConnected && v.state.phase === 'setup') renderInPlace(v); };
const frRankName = (r) => t('frRanks')[r];
const frHpBar = (hp) => `<span class="frhp" role="img" aria-label="${esc(t('frHpL', pct(Math.round(hp * 100))))}"><i style="width:${Math.max(0, hp * 100).toFixed(1)}%;background:${hpCol(hp * 100)}"></i></span>`;
const frTypes = (run, pid) => rcTypes(pid, frRegion(run.r).gen);
const frPills = (run, pid) => pills(frTypes(run, pid), 'xs');
// a badge: the leader's type colour in a gem; empty slots stay faint
const frGem = (x, big) => `<i class="frgem${x ? ' on' : ''}${big ? ' big' : ''}"${x ? ` style="${tvars(x.t || 0)}"` : ''} aria-hidden="true"></i>`;
const FR_CROWN = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 15.5h14l1-9-4.5 3.5L10 4 6.5 10 2 6.5z" fill="currentColor"/></svg>';
const FR_LOCK = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="4.5" y="9" width="11" height="8" rx="2" fill="currentColor"/><path d="M7 9V6.8a3 3 0 016 0V9" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
const FR_COIN = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" fill="currentColor"/><path d="M7.5 6.5h3.2a2 2 0 010 4H7.5m0-4v7m0-3h3.6a2 2 0 010 4" fill="none" stroke="var(--frcoinink,#5a3b00)" stroke-width="1.6" stroke-linecap="round"/></svg>';

const FR_HOW_IC = [
  '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 10h4.5M12.5 10H17" stroke="currentColor" stroke-width="1.7"/><circle cx="10" cy="10" r="2.4" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>',
  '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5v15M10 4.5h5.5l2 2-2 2H10M10 10.5H4.5l-2 2 2 2H10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M1.8 10S5 4.5 10 4.5 18.2 10 18.2 10 15 15.5 10 15.5 1.8 10 1.8 10z" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="10" cy="10" r="2.6" fill="currentColor"/></svg>',
  '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16.5S3 12.3 3 7.6A3.6 3.6 0 0110 6a3.6 3.6 0 017 1.6c0 4.7-7 8.9-7 8.9z" fill="currentColor"/></svg>',
  '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="8" width="14" height="9" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M2.5 5.5h15v2.5h-15zM10 5.5V17M10 5.5C8.5 2.5 5.5 3 6.5 5.5M10 5.5c1.5-3 4.5-2.5 3.5 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  FR_CROWN,
];
// the strip at the top of a run: region and rank, Battle Points, the badges, the Elite Four and the Champion
function frBar(run) {
  const R = frRegion(run.r), gems = Array.from({ length: 8 }, (_, i) => frGem(run.badges[i]));
  const e4 = Array.from({ length: 4 }, (_, i) => `<i class="frpip${run.stage > 8 + i ? ' on' : run.stage === 8 + i ? ' now' : ''}" aria-hidden="true"></i>`);
  const crown = `<span class="frcrown${run.stage > FR_CHAMP ? ' on' : run.stage === FR_CHAMP ? ' now' : ''}">${FR_CROWN}</span>`;
  return `<div class="frbar"><div class="frtop"><b>${esc(R.n)}</b><span class="frrank r${run.rank}">${esc(frRankName(run.rank))}</span><span class="grow"></span><span class="frbp" aria-label="${esc(t('frBpL', run.bp))}">${FR_COIN}<b>${run.bp}</b></span></div>
    <div class="frtrack" role="img" aria-label="${esc(t('frTrackL', run.badges.length, Math.max(0, Math.min(4, run.stage - 8))))}"><span class="frgems">${gems.join('')}</span><span class="frsep"></span><span class="frpips">${e4.join('')}</span>${crown}</div></div>`;
}
// the party as a row of small cards: level, HP and who is down
function frParty(run, act = 'frmem') {
  return `<div class="frparty">${run.party.map((m) => `<button class="frmon${m.hp <= 0 ? ' down' : ''}" data-act="${act}" data-u="${m.u}" aria-label="${esc(`${monName(m.pid)}, Lv. ${m.lv}, ${m.hp <= 0 ? t('frDown') : t('frHpL', pct(Math.round(m.hp * 100)))}`)}">${spr(m.pid, 52)}<span class="frlv">${m.lv}</span>${frHpBar(m.hp)}</button>`).join('')}${Array.from({ length: FR_PARTY - run.party.length }, () => '<span class="frmon empty" aria-hidden="true"></span>').join('')}</div>`;
}
// one line about a set: item, ability, then the moves
function frSetLine(run, s) {
  const gen = frRegion(run.r).gen;
  const bits = [s.i && ITEMS ? `${itemIcon(s.i, 16)}${esc(itemName(s.i))}` : '', gen >= 3 && s.a ? esc(abilName(s.a)) : ''].filter(Boolean);
  return `${bits.length ? `<small class="frset">${bits.join(', ')}</small>` : ''}<small class="frmv">${s.m.map((id) => esc(moveName(id))).join(', ')}</small>`;
}

function renderFrontier(v) {
  const st = v.state;
  if (st.phase !== 'setup') return renderFight(v);
  v.el.classList.remove('bfight');
  v.title(t('frTitle'));
  needTrainerPics(v);
  sndLoad();
  if (!ITEMS && !st.itemLoad) st.itemLoad = ensureItems().catch(() => {}).finally(() => frRedraw(v));
  const run = frRun();
  if (run) {
    const R = frRegion(run.r);
    if (!frReady(R)) {
      if (!st.loading) st.loading = frLoad(R).catch(() => toast(t('loadFail'))).finally(() => { st.loading = null; frRedraw(v); });
      v.sc.innerHTML = `<div class="lt"><h2>${esc(t('frTitle'))}</h2></div>${skeleton(4)}`;
      v.acts = {};
      return;
    }
  }
  const ph = run ? run.phase : 'home';
  const view = { home: frHomeView, draft: frDraftView, map: frMapView, prep: frPrepView, battle: frPrepView, reward: frRewardView, center: frCenterView, over: frEndView, won: frEndView }[ph] || frHomeView;
  v.acts = {};
  view(v, run);
  // the party is the same everywhere in a run
  v.acts.frmem = (b) => frMemberSheet(v, +b.dataset.u);
}

/* ---------------- the Frontier: regions, rank, Hall of Fame ---------------- */
function frHomeView(v) {
  const meta = frMeta(), rk = store.get('fr.region', 'kanto'), rank = Math.min(store.get('fr.rank', 0), meta.rank);
  let h = `<div class="lt"><h2>${esc(t('frTitle'))}</h2></div>
    <div class="frhero"><div class="frhgems">${Array.from({ length: 8 }, (_, i) => `<i class="frgem on" style="${tvars([6, 11, 13, 12, 4, 14, 10, 5][i])}"></i>`).join('')}</div><b>${esc(t('frHeroT'))}</b><p>${esc(t('frHeroP'))}</p></div>`;
  h += `<h3 class="sh">${esc(t('frRegion'))}</h3><div class="list frregs">${FR_REGIONS.map((R) => {
    const best = meta.best[R.k] || 0, clear = meta.clear[R.k] || [];
    const sub = clear.length ? t('frCleared', clear.map(frRankName).join(', ')) : best ? t('frBest', frStageName(best)) : gameName(gameById(R.g));
    return `<button class="lrow" data-act="frreg" data-k="${R.k}" aria-pressed="${R.k === rk}"><span class="frace" style="${tvars(typesOf(MON.get(R.ace))[0])}">${spr(R.ace, 46)}</span><span class="grow">${esc(R.n)}${clear.length ? `<span class="frwon">${FR_CROWN}</span>` : ''}<small>${esc(sub)}</small></span>${R.k === rk ? `<span class="tick">${ICON.check}</span>` : ''}</button>`;
  }).join('')}</div>`;
  h += `<h3 class="sh">${esc(t('frRank'))}</h3><div class="pad"><div class="seg frseg" role="radiogroup" aria-label="${esc(t('frRank'))}">${FR_RANK_LV.map((_, r) => `<button role="radio" class="${r === rank ? 'on' : ''}" data-act="frrank" data-r="${r}" aria-checked="${r === rank}"${r > meta.rank ? ' disabled' : ''}>${r > meta.rank ? FR_LOCK : ''}${esc(frRankName(r))}</button>`).join('')}</div></div>
    <p class="note">${esc(t('frRankSub')[rank])}${meta.rank < FR_RANK_LV.length - 1 ? ' ' + esc(t('frRankNext', frRankName(meta.rank + 1))) : ''}</p>`;
  h += `<div class="pad frgo"><button class="btn" data-act="frstart">${esc(t('frStart', frRegion(rk).n))}</button></div>`;
  h += `<h3 class="sh">${esc(t('frHow'))}</h3><div class="card frhow">${t('frHowL').map((x, i) => `<div class="frhw"><span class="frhi">${FR_HOW_IC[i] || ''}</span><span>${esc(x)}</span></div>`).join('')}</div>`;
  if (meta.hof.length) {
    h += `<h3 class="sh">${esc(t('frHof'))}<b>${meta.hof.length}</b></h3><div class="list frhof">${meta.hof.map((e) => `<div class="lrow"><span class="grow"><b>${esc(frRegion(e.r).n)}</b> <span class="frrank r${e.rank}">${esc(frRankName(e.rank))}</span><small>${esc(new Date(e.d).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }))}</small><span class="frhofteam">${e.team.map(([pid, lv]) => `<span>${spr(pid, 40)}<em>${lv}</em></span>`).join('')}</span></span></div>`).join('')}</div>`;
  }
  if (meta.runs) h += `<p class="note">${esc(t('frRecord', meta.runs, meta.wins))}</p>`;
  v.sc.innerHTML = h;
  Object.assign(v.acts, {
    frreg: (b) => { store.set('fr.region', b.dataset.k); renderInPlace(v); },
    frrank: (b) => { store.set('fr.rank', +b.dataset.r); renderInPlace(v); },
    frstart: (b) => {
      const R = frRegion(store.get('fr.region', 'kanto'));
      b.disabled = true;
      frLoad(R).then(() => { frStart(R.k, Math.min(store.get('fr.rank', 0), frMeta().rank)); sfx('start'); v.render(); v.sc.scrollTop = 0; }).catch(() => { b.disabled = false; toast(t('loadFail')); });
    },
  });
}

/* ---------------- the draft: three of six rentals ---------------- */
function frDraftView(v, run) {
  const st = v.state, R = frRegion(run.r);
  st.dpick = (st.dpick || []).filter((i) => i < run.draft.length);
  let h = `<div class="lt"><h2>${esc(t('frDraftT'))}</h2></div><p class="note frlead">${esc(t('frDraftP', R.n, frRankName(run.rank)))}</p>`;
  h += `<div class="list frdraft">${run.draft.map((x, i) => {
    const k = st.dpick.indexOf(i);
    return `<button class="lrow${k >= 0 ? ' on' : ''}" data-act="frdp" data-i="${i}" aria-pressed="${k >= 0}"><span class="frord">${k >= 0 ? k + 1 : ''}</span>${spr(x.pid, 52)}<span class="grow"><b>${esc(monName(x.pid))}</b>${frSetLine(run, x)}</span>${frPills(run, x.pid)}</button>`;
  }).join('')}</div>`;
  h += `<div class="pad frgo"><button class="btn" data-act="frdgo"${st.dpick.length === 3 ? '' : ' disabled'}>${esc(st.dpick.length === 3 ? t('frDraftGo') : t('frDraftLeft', 3 - st.dpick.length))}</button><button class="btn sec" data-act="frredraft"${run.redraft ? '' : ' disabled'}>${esc(run.redraft ? t('frRedraft') : t('frRedraftNo'))}</button></div>`;
  h += `<div class="pad"><button class="linkbtn frquit" data-act="frquit">${esc(t('frAbandon'))}</button></div>`;
  v.sc.innerHTML = h;
  Object.assign(v.acts, {
    frdp: (b) => {
      const i = +b.dataset.i, k = st.dpick.indexOf(i);
      if (k >= 0) st.dpick.splice(k, 1); else if (st.dpick.length < 3) st.dpick.push(i); else return;
      sfx('tap');
      renderInPlace(v);
    },
    frredraft: () => { if (!run.redraft) return; run.redraft = 0; run.draft = frDraft(R); st.dpick = []; frSave(run); sfx('open'); renderInPlace(v); },
    frdgo: () => {
      if (st.dpick.length !== 3) return;
      st.dpick.forEach((i) => frJoin(run, run.draft[i], FR_START_LV, 'rental'));
      run.draft = null;
      run.phase = 'map';
      st.dpick = [];
      frSave(run);
      sfx('start');
      v.render();
      v.sc.scrollTop = 0;
    },
    frquit: () => frQuit(v),
  });
}
function frQuit(v) {
  openSheet(t('frAbandonQ'), `<p class="note bnote">${esc(t('frAbandonSub'))}</p><div class="pad"><button class="btn danger" style="width:100%" data-x="1">${esc(t('frAbandon'))}</button></div>`, (e) => {
    if (!e.target.closest('[data-x]')) return;
    closeSheet();
    const run = frRun();
    if (run && run.party.length) frMetaEnd(run, false);
    store.set('fr.run', null);
    v.render();
    v.sc.scrollTop = 0;
  });
}

/* ---------------- the doors ---------------- */
const frBonusText = (k) => t('frBonus')[k] || '';
const FR_BONUS_IC = {
  bp: FR_COIN,
  heal: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 3h4v5h5v4h-5v5H8v-5H3V8h5z" fill="currentColor"/></svg>',
  candy: () => itemIcon(50, 22),
  more: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="5" width="7" height="10" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="10.5" y="5" width="7" height="10" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M14 8.2v3.6M12.2 10h3.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
};
const frBonusIc = (k) => (typeof FR_BONUS_IC[k] === 'function' ? FR_BONUS_IC[k]() : FR_BONUS_IC[k] || '');
const frClass = (b) => (b.c === 'gym' ? t('frLeaderC') : b.c === 'e4' ? t('frE4C') : t('frChampC'));
function frMapView(v, run) {
  const R = frRegion(run.r);
  if (!run.offers) { frOffers(run); frSave(run); }
  const head = run.stage < 8 ? t('frPickGym', run.stage + 1) : run.stage < FR_CHAMP ? t('frNextE4', run.stage - 7) : t('frNextChamp');
  let h = `<div class="lt"><h2>${esc(frStageName(run.stage))}</h2></div>${frBar(run)}`;
  h += `<h3 class="sh">${esc(head)}</h3><div class="frdoors">${run.offers.map((o) => {
    const b = frBoss(R, o.b), lv = Math.max(...o.team.map((x) => x.lv));
    return `<button class="frdoor" data-act="frdoor" data-b="${esc(o.b)}" style="${tvars(b.t || 0)}">
      <span class="frdh">${trainerAv(b, 60)}<span class="grow"><small>${esc(frClass(b))}</small><b>${esc(foeName(b))}</b><span class="frdm">${b.t ? pill(b.t, 'xs') : `<span class="frany">${esc(t('frAnyType'))}</span>`}<span>${esc(t('frTeamOf', o.team.length))}</span><span>Lv. ${lv}</span></span></span>${ICON.chev}</span>
      ${o.bonus ? `<span class="frbonus"><span class="frbi">${frBonusIc(o.bonus)}</span>${esc(frBonusText(o.bonus))}</span>` : ''}
    </button>`;
  }).join('')}</div>`;
  h += `<h3 class="sh">${esc(t('frYourTeam'))}<b>${run.party.length}/${FR_PARTY}</b></h3>${frParty(run)}`;
  if (!frAlive(run).length) h += `<p class="note">${esc(t('frNoneLeft'))}</p>`;
  h += `<div class="pad"><button class="linkbtn frquit" data-act="frquit">${esc(t('frAbandon'))}</button></div>`;
  v.sc.innerHTML = h;
  Object.assign(v.acts, {
    frdoor: (b) => {
      const o = run.offers.find((x) => x.b === b.dataset.b);
      if (!o) return;
      run.foe = { b: o.b, bonus: o.bonus, team: o.team };
      // the strongest who can still fight, as many as the battle takes; you change it on the next page
      run.pick = frAlive(run).slice().sort((x, y) => y.lv * y.hp - x.lv * x.hp).slice(0, frSize(run.stage)).map((m) => m.u);
      run.phase = 'prep';
      frSave(run);
      sfx('tap');
      v.render();
      v.sc.scrollTop = 0;
    },
    frquit: () => frQuit(v),
  });
}

/* ---------------- who fights ---------------- */
// how a Pokémon fares against the trainer's team: foes it hits super effectively with its own types, foes that hit it so
function frMatch(run, pid, foes) {
  const gen = frRegion(run.r).gen, mine = frTypes(run, pid);
  let good = 0, bad = 0;
  for (const f of foes) {
    const theirs = frTypes(run, f.pid);
    if (mine.some((x) => bEff(x, theirs, gen) > 1)) good++;
    if (theirs.some((x) => bEff(x, mine, gen) > 1)) bad++;
  }
  return [good, bad];
}
function frPrepView(v, run) {
  const st = v.state, R = frRegion(run.r), b = frBoss(R, run.foe.b), n = frSize(run.stage), alive = frAlive(run);
  const need = Math.min(n, alive.length);
  run.pick = run.pick.filter((u) => { const m = frMem(run, u); return m && m.hp > 0; });
  let h = `<div class="lt"><h2>${esc(frStageName(run.stage))}</h2></div>${frBar(run)}`;
  if (run.phase === 'battle') h += `<p class="note frwarn">${esc(t('frInterrupted'))}</p>`;
  h += `<div class="frfoe" style="${tvars(b.t || 0)}"><div class="frfh">${trainerAv(b, 64)}<span class="grow"><small>${esc(frClass(b))}</small><b>${esc(foeName(b))}</b><span class="frdm">${b.t ? pill(b.t, 'xs') : ''}<span>${esc(t('frTeamOf', run.foe.team.length))}</span>${run.foe.bonus ? `<span class="frbonus sm"><span class="frbi">${frBonusIc(run.foe.bonus)}</span>${esc(frBonusText(run.foe.bonus))}</span>` : ''}</span></span></div>
    <div class="frft">${run.foe.team.map((x) => `<span class="frfm">${spr(x.pid, 56)}<em>Lv. ${x.lv}</em>${frPills(run, x.pid)}</span>`).join('')}</div></div>`;
  h += `<h3 class="sh">${esc(t('frChoose', n))}<b>${run.pick.length}/${need}</b></h3><div class="list frpicks">${run.party.map((m) => {
    const k = run.pick.indexOf(m.u), down = m.hp <= 0, [good, bad] = frMatch(run, m.pid, run.foe.team);
    return `<button class="lrow${k >= 0 ? ' on' : ''}${down ? ' down' : ''}" data-act="frpk" data-u="${m.u}" aria-pressed="${k >= 0}"${down ? ' disabled' : ''}><span class="frord">${k >= 0 ? k + 1 : ''}</span>${spr(m.pid, 48)}<span class="grow"><b>${esc(monName(m.pid))} <span class="frl">Lv. ${m.lv}</span></b>${down ? `<small class="frdown">${esc(t('frDown'))}</small>` : `${frHpBar(m.hp)}<small class="frmt">${good ? `<span class="good">${esc(t('frGood', good))}</span>` : ''}${bad ? `<span class="bad">${esc(t('frBad', bad))}</span>` : ''}${!good && !bad ? esc(t('frEven')) : ''}</small>`}</span>${frPills(run, m.pid)}</button>`;
  }).join('')}</div><p class="note">${esc(t('frLeadHint'))}</p>`;
  const multi = run.stage < 8 && run.offers && run.offers.length > 1;
  h += `<div class="pad frgo"><button class="btn" data-act="frfight"${run.pick.length === need && need ? '' : ' disabled'}>${esc(t('frFight', foeName(b)))}</button>${multi ? `<button class="btn sec" data-act="frback">${esc(t('frOther'))}</button>` : ''}</div>`;
  v.sc.innerHTML = h;
  Object.assign(v.acts, {
    frpk: (x) => {
      const u = +x.dataset.u, k = run.pick.indexOf(u);
      if (k >= 0) run.pick.splice(k, 1); else if (run.pick.length < need) run.pick.push(u); else return;
      frSave(run);
      sfx('tap');
      renderInPlace(v);
    },
    frback: () => { run.foe = null; run.pick = []; run.phase = 'map'; frSave(run); v.render(); v.sc.scrollTop = 0; },
    frfight: () => {
      if (run.pick.length !== need) return;
      run.phase = 'battle';
      frSave(run);
      st.foeB = b;
      st.foeD = FR_GD[R.g];
      st.end = null;
      startFight(v);
    },
  });
}
// after the battle: on to the reward or to the end of the run
function frAfter(v) {
  battleStop(v);
  v.state.phase = 'setup';
  v.render();
  v.sc.scrollTop = 0;
}
function frResult(v, el) {
  const st = v.state;
  frRecord(st);
  const run = frRun(), win = st.over === 'win';
  if (st.over === 'error') {
    // the engine failed: nothing happened, so the battle can start again
    if (run && run.phase === 'battle') { run.phase = 'prep'; frSave(run); }
    el.innerHTML = `<div class="brow"><button class="btn" data-act="frafter">${esc(t('frBackPrep'))}</button></div>`;
  } else {
    const left = st.snap ? st.snap.p1.team.filter((m) => m && !m.fainted).length : 0;
    el.innerHTML = `<div class="bres ${win ? 'win' : 'loss'}"><b>${esc(win ? t('battleWon') : t('frRunOver'))}</b>
      <div class="bresl"><span><b>${st.turn || 0}</b>${esc(t('bTurnsL'))}</span><span><b>${left}/${st.pids.p1.length}</b>${esc(t('bLeftL'))}</span></div></div>
      <div class="brow"><button class="btn" data-act="frafter">${esc(win ? (run && run.phase === 'won' ? t('frToHof') : t('frToReward')) : t('frSeeEnd'))}</button></div>
      <button class="bmore" data-act="blog">${esc(t('bShowLog'))}</button>`;
    bAnim(v, el.querySelector('.bres'), [{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320);
  }
  v.acts.frafter = () => frAfter(v);
}

/* ---------------- rewards ---------------- */
function frCardHtml(run, c, i) {
  const R = frRegion(run.r), C = t('frCard');
  let ic = '', ti = '', sub = '';
  if (c.k === 'recruit') {
    ic = `<span class="frcteam">${(run.beaten || []).slice(-4).map((x) => spr(x.pid, 40)).join('')}</span>`;
    ti = C.recruit[0];
    sub = run.party.length >= FR_PARTY ? C.recruitFull : C.recruit[1];
  } else if (c.k === 'item') {
    ic = itemIcon(c.i, 40);
    ti = itemName(c.i);
    sub = C.item;
  } else if (c.k === 'tm') {
    const m = frMem(run, c.u), mv = MOVE.get(c.mv);
    ic = `<span class="frtm" style="${tvars(mv ? mv.type : 0)}">TM</span>`;
    ti = t('frTmT', moveName(c.mv));
    sub = t('frTmS', m ? monName(m.pid) : '', mv ? tname(mv.type) : '');
  } else if (c.k === 'bp') {
    ic = `<span class="frcoin">${FR_COIN}</span>`;
    ti = t('frBpT', c.n);
    sub = C.bp;
  } else {
    const id = { candy: 50, potion: 24, hyper: 25, revive: 28, exp: 193 }[c.k];
    ic = itemIcon(id, 40);
    ti = C[c.k][0];
    sub = C[c.k][1];
  }
  return `<button class="frcard k-${c.k}" data-act="frcard" data-i="${i}"><span class="frci">${ic}</span><span class="grow"><b>${esc(ti)}</b><small>${esc(sub)}</small></span></button>`;
}
function frRewardView(v, run) {
  const w = run.win || { lv: [], bp: 0 }, R = frRegion(run.r);
  let h = `<div class="lt"><h2>${esc(t('frVictory'))}</h2></div>${frBar(run)}`;
  h += `<div class="card frwin">`;
  if (w.badge) { const b = frBoss(R, w.badge.b); h += `<div class="frbadge">${frGem(w.badge, true)}<span class="grow"><b>${esc(t('frBadgeGot', foeName(b)))}</b><small>${esc(t('frBadgeN', run.badges.length))}</small></span></div>`; }
  h += `<div class="frgain"><span class="frcoin">${FR_COIN}</span><span class="grow">${esc(t('frBpGot', w.bp))}${w.flawless ? ` <span class="tag">${esc(t('frFlawless'))}</span>` : ''}</span></div>`;
  if (w.bonus) h += `<div class="frgain"><span class="frbi">${frBonusIc(w.bonus)}</span><span class="grow">${esc(t('frBonusGot')[w.bonus] || '')}${w.candy ? ` (${esc(monName(frMem(run, w.candy[0]).pid))})` : ''}</span></div>`;
  if (w.lv.length) h += `<div class="frlvs">${w.lv.map(([u, a, z]) => { const m = frMem(run, u); return m ? `<span class="frlvup">${spr(m.pid, 40)}<span><b>${esc(monName(m.pid))}</b><small>Lv. ${a} → <em data-to="${z}" data-from="${a}">${z}</em></small></span></span>` : ''; }).join('')}</div>`;
  h += `</div><h3 class="sh">${esc(t('frPickReward'))}</h3><div class="frcards">${(run.cards || []).map((c, i) => frCardHtml(run, c, i)).join('')}</div>`;
  h += `<div class="pad frgo"><button class="btn sec" data-act="frreroll"${run.bp >= FR_REROLL ? '' : ' disabled'}>${FR_COIN}<span>${esc(t('frReroll', FR_REROLL))}</span></button></div>`;
  h += `<h3 class="sh">${esc(t('frYourTeam'))}<b>${run.party.length}/${FR_PARTY}</b></h3>${frParty(run)}`;
  v.sc.innerHTML = h;
  frDeal(v);
  Object.assign(v.acts, {
    frcard: (b) => frTake(v, run, run.cards[+b.dataset.i], () => frNext(v, run)),
    frreroll: () => {
      if (run.bp < FR_REROLL) return;
      run.bp -= FR_REROLL;
      run.rerolls = (run.rerolls || 0) + 1;
      run.cards = frCards(run, run.win && run.win.bonus === 'more' ? 4 : 3);
      frSave(run);
      sfx('open');
      renderInPlace(v);
    },
  });
}
// cards come in one after the other, and the new levels count up
function frDeal(v) {
  if (!motionOK()) return;
  v.sc.querySelectorAll('.frcard').forEach((el, i) => el.animate([{ transform: 'translateY(14px) scale(.97)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: 90 + i * 80, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' }));
  v.sc.querySelectorAll('.frlvup em').forEach((el) => {
    const a = +el.dataset.from, z = +el.dataset.to, t0 = performance.now() + 250;
    const tick = (now) => { const k = Math.max(0, Math.min(1, (now - t0) / 500)); el.textContent = Math.round(a + (z - a) * k); if (k < 1 && el.isConnected) requestAnimationFrame(tick); };
    el.textContent = a;
    requestAnimationFrame(tick);
  });
  const gem = v.sc.querySelector('.frbadge .frgem');
  if (gem) gem.animate([{ transform: 'scale(.2) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1.18) rotate(6deg)', opacity: 1, offset: 0.7 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
}
function frNext(v, run) {
  run.cards = null;
  run.phase = FR_CENTER.includes(run.stage) ? 'center' : 'map';
  frSave(run);
  v.render();
  v.sc.scrollTop = 0;
}
// a sheet with the party to choose from; ok(m) says who can be chosen
function frPickMon(run, title, ok, cb, note) {
  openSheet(title, `${note ? `<p class="note bnote">${esc(note)}</p>` : ''}<div class="list">${run.party.map((m) => `<button class="lrow frsheetmon" data-u="${m.u}"${ok(m) ? '' : ' disabled'}>${spr(m.pid, 44)}<span class="grow"><b>${esc(monName(m.pid))} <span class="frl">Lv. ${m.lv}</span></b>${m.hp <= 0 ? `<small class="frdown">${esc(t('frDown'))}</small>` : frHpBar(m.hp)}</span>${frPills(run, m.pid)}</button>`).join('')}</div>`, (e) => {
    const b = e.target.closest('[data-u]');
    if (!b || b.disabled) return;
    closeSheet();
    cb(frMem(run, +b.dataset.u));
  });
}
// using a card or a bought item; done() runs once it has happened (not when a sheet is closed without a choice)
function frTake(v, run, c, done) {
  if (!c) return;
  const ok = () => { frSave(run); done(); };
  const C = t('frCard');
  if (c.k === 'recruit') return frRecruit(run, ok);
  if (c.k === 'candy') return frPickMon(run, C.candy[0], () => true, (m) => { m.lv = Math.min(100, m.lv + FR_CANDY); sfx('up'); toast(t('frGrew', monName(m.pid), m.lv)); ok(); });
  if (c.k === 'item') return frPickMon(run, itemName(c.i), () => true, (m) => { const old = m.s.i; m.s.i = c.i; sfx('up'); toast(old ? t('frSwapped', monName(m.pid), itemName(c.i), itemName(old)) : t('frGave', monName(m.pid), itemName(c.i))); ok(); });
  if (c.k === 'potion') return frPickMon(run, C.potion[0], (m) => m.hp > 0 && m.hp < 1, (m) => { m.hp = 1; sfx('heal'); ok(); });
  if (c.k === 'revive') return frPickMon(run, C.revive[0], (m) => m.hp <= 0, (m) => { m.hp = 0.5; sfx('heal'); ok(); });
  if (c.k === 'hyper') { frAlive(run).forEach((m) => { m.hp = Math.min(1, m.hp + 0.5); }); sfx('heal'); return ok(); }
  if (c.k === 'exp') { run.party.forEach((m) => { m.lv = Math.min(100, m.lv + 2); }); sfx('up'); return ok(); }
  if (c.k === 'bp') { run.bp += c.n; sfx('up'); return ok(); }
  if (c.k === 'tm') {
    const m = frMem(run, c.u);
    if (!m) return;
    const row = (id, i) => { const o = MOVE.get(id) || {}; return `<button class="lrow" data-i="${i}">${pill(o.type || 0, 'xs')}<span class="grow">${esc(moveName(id))}<small>${esc([o.power ? t('frPow', o.power) : '', o.acc ? `${o.acc}%` : ''].filter(Boolean).join(', '))}</small></span></button>`; };
    openSheet(t('frTmT', moveName(c.mv)), `<p class="note bnote">${esc(t('frTmQ', monName(m.pid), moveName(c.mv)))}</p><div class="list">${m.s.m.map(row).join('')}</div>`, (e) => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      closeSheet();
      const old = m.s.m[+b.dataset.i];
      m.s.m[+b.dataset.i] = c.mv;
      sfx('up');
      toast(t('frLearned', monName(m.pid), moveName(c.mv), moveName(old)));
      ok();
    });
  }
}
// a Pokémon of the trainer you beat joins at its level and full HP; with six already, one has to go
function frRecruit(run, ok) {
  const foes = run.beaten || [];
  openSheet(t('frCard').recruit[0], `<div class="list">${foes.map((x, i) => `<button class="lrow frrec" data-i="${i}"${run.party.some((m) => MON.get(m.pid).sid === MON.get(x.pid).sid) ? ' disabled' : ''}>${spr(x.pid, 52)}<span class="grow"><b>${esc(monName(x.pid))} <span class="frl">Lv. ${x.lv}</span></b>${x.s ? frSetLine(run, x.s) : ''}</span>${frPills(run, x.pid)}</button>`).join('')}</div>`, (e) => {
    const b = e.target.closest('[data-i]');
    if (!b || b.disabled) return;
    const x = foes[+b.dataset.i];
    closeSheet();
    const join = () => { frJoin(run, { pid: x.pid, ...(x.s || { m: [] }) }, x.lv, 'foe'); sfx('open'); toast(t('frJoined', monName(x.pid))); ok(); };
    if (run.party.length < FR_PARTY) return join();
    setTimeout(() => frPickMon(run, t('frWhoLeaves'), () => true, (m) => { run.party = run.party.filter((y) => y !== m); join(); }, t('frWhoLeavesSub', monName(x.pid))), 280);
  });
}

/* ---------------- the Pokémon Center ---------------- */
function frCenterView(v, run) {
  if (run.center !== run.stage) {
    const k = FR_HEAL[run.rank];
    run.party.forEach((m) => { if (m.hp > 0) m.hp = Math.min(1, m.hp + k); });
    run.center = run.stage;
    run.shop = frShop(run);
    frSave(run);
  }
  const k = FR_HEAL[run.rank], C = t('frCard');
  let h = `<div class="lt"><h2>${esc(t('frCenterT'))}</h2></div>${frBar(run)}`;
  h += `<div class="card frcenter"><span class="frcross">${FR_BONUS_IC.heal}</span><span class="grow"><b>${esc(k >= 1 ? t('frHealed') : k > 0 ? t('frHealedHalf') : t('frNoHeal'))}</b><small>${esc(t('frCenterSub'))}</small></span></div>`;
  h += `<h3 class="sh">${esc(t('frShop'))}<b class="frbpinl">${FR_COIN}${run.bp}</b></h3><div class="list frshop">${run.shop.map((x, i) => {
    let ic, ti, sub;
    if (x.k === 'item') { ic = itemIcon(x.i, 36); ti = itemName(x.i); sub = C.item; }
    else if (x.k === 'tm') { const m = frMem(run, x.u), mv = MOVE.get(x.mv); ic = `<span class="frtm sm" style="${tvars(mv ? mv.type : 0)}">TM</span>`; ti = t('frTmT', moveName(x.mv)); sub = t('frTmS', m ? monName(m.pid) : '', mv ? tname(mv.type) : ''); }
    else { ic = itemIcon({ candy: 50, potion: 24, revive: 28 }[x.k], 36); ti = C[x.k][0]; sub = C[x.k][1]; }
    const can = !x.sold && run.bp >= x.p && (x.k !== 'revive' || run.party.some((m) => m.hp <= 0)) && (x.k !== 'potion' || frAlive(run).some((m) => m.hp < 1)) && (x.k !== 'tm' || frMem(run, x.u));
    return `<div class="lrow"><span class="frci sm">${ic}</span><span class="grow">${esc(ti)}<small>${esc(sub)}</small></span><button class="frbuy" data-act="frbuy" data-i="${i}"${can ? '' : ' disabled'}>${x.sold ? esc(t('frSold')) : `${FR_COIN}${x.p}`}</button></div>`;
  }).join('')}</div>`;
  h += `<h3 class="sh">${esc(t('frYourTeam'))}<b>${run.party.length}/${FR_PARTY}</b></h3>${frParty(run)}`;
  h += `<div class="pad frgo"><button class="btn" data-act="frcont">${esc(run.stage >= 8 ? t('frToE4') : t('frContinue'))}</button></div>`;
  v.sc.innerHTML = h;
  Object.assign(v.acts, {
    frbuy: (b) => {
      const x = run.shop[+b.dataset.i];
      if (!x || x.sold || run.bp < x.p) return;
      frTake(v, run, x, () => { run.bp -= x.p; x.sold = true; frSave(run); renderInPlace(v); });
    },
    frcont: () => { run.phase = 'map'; frSave(run); v.render(); v.sc.scrollTop = 0; },
  });
}

/* ---------------- the end of a run ---------------- */
function frEndView(v, run) {
  const R = frRegion(run.r), won = run.phase === 'won', e = run.end || {}, b = e.b ? frBoss(R, e.b) : null, meta = frMeta();
  let h = `<div class="lt"><h2>${esc(won ? t('frHof') : t('frRunOver'))}</h2></div>`;
  if (won) {
    h += `<div class="frhofbig"><div class="frhofsh">${FR_CROWN}<b>${esc(t('frChampT', R.n))}</b><small>${esc(frRankName(run.rank))}</small></div><div class="frhofgrid">${run.party.map((m) => `<span class="frhofm">${art(m.pid)}<b>${esc(monName(m.pid))}</b><small>Lv. ${m.lv}</small></span>`).join('')}</div></div>`;
    if (meta.rank > run.rank && run.rank < FR_RANK_LV.length - 1) h += `<p class="note frunlock">${esc(t('frUnlocked', frRankName(run.rank + 1)))}</p>`;
  } else {
    h += `<div class="card frover">${b ? trainerAv(b, 56) : ''}<span class="grow"><b>${esc(b ? t('frBeatenBy', foeName(b)) : t('frRunOver'))}</b><small>${esc(t('frReached', frStageName(e.stage || 0), R.n, frRankName(run.rank)))}</small>${e.best ? `<span class="tag">${esc(t('frNewBest'))}</span>` : ''}</span></div>`;
  }
  h += `<div class="frstats"><span><b>${run.badges.length}</b>${esc(t('frBadgesL'))}</span><span><b>${run.st.w}</b>${esc(t('frWinsL'))}</span><span><b>${run.st.ko}</b>${esc(t('frKoL'))}</span><span><b>${run.st.turns}</b>${esc(t('bTurnsL'))}</span></div>`;
  if (!won) h += `<h3 class="sh">${esc(t('frYourTeam'))}</h3>${frParty(run)}`;
  const top = run.party.slice().sort((x, y) => y.ko - x.ko)[0];
  if (top && top.ko) h += `<p class="note">${esc(t('frMvp', monName(top.pid), top.ko))}</p>`;
  h += `<div class="pad frgo"><button class="btn" data-act="fragain">${esc(t('frAgain'))}</button><button class="btn sec" data-act="frhome">${esc(t('frToFrontier'))}</button></div>`;
  v.sc.innerHTML = h;
  if (won && motionOK()) v.sc.querySelectorAll('.frhofm').forEach((el, i) => el.animate([{ transform: 'translateY(18px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 150 + i * 140, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' }));
  Object.assign(v.acts, {
    fragain: (x) => { x.disabled = true; frLoad(R).then(() => { frStart(run.r, Math.min(run.rank, frMeta().rank)); v.render(); v.sc.scrollTop = 0; }).catch(() => { x.disabled = false; toast(t('loadFail')); }); },
    frhome: () => { store.set('fr.region', run.r); store.set('fr.run', null); v.render(); v.sc.scrollTop = 0; },
  });
}

/* ---------------- one Pokémon of the party ---------------- */
function frMemberSheet(v, u) {
  const run = frRun(), m = run && frMem(run, u);
  if (!m) return;
  const gen = frRegion(run.r).gen;
  const moves = m.s.m.map((id) => { const o = MOVE.get(id) || {}; return `<div class="lrow">${pill(o.type || 0, 'xs')}<span class="grow">${esc(moveName(id))}<small>${esc([o.power ? t('frPow', o.power) : '', o.acc ? `${o.acc}%` : ''].filter(Boolean).join(', '))}</small></span></div>`; }).join('');
  const busy = ['prep', 'battle'].includes(run.phase);
  const html = `<div class="frms">${spr(m.pid, 96)}<span class="grow"><b>${esc(monName(m.pid))}</b><span class="frl">Lv. ${m.lv}</span>${frPills(run, m.pid)}${m.hp <= 0 ? `<small class="frdown">${esc(t('frDown'))}</small>` : frHpBar(m.hp)}<small>${esc(t('frMemStats', m.ko, m.f))}</small></span></div>
    <div class="list">${m.s.i ? `<div class="lrow">${itemIcon(m.s.i, 28)}<span class="grow">${esc(itemName(m.s.i))}<small>${esc(t('frHeld'))}</small></span></div>` : ''}${gen >= 3 && m.s.a ? `<div class="lrow"><span class="grow">${esc(abilName(m.s.a))}<small>${esc(t('ability'))}</small></span></div>` : ''}</div>
    <h3 class="sh">${esc(t('moves'))}</h3><div class="list">${moves}</div>
    ${run.party.length > 1 && !busy ? `<div class="pad"><button class="btn danger frrel" style="width:100%" data-x="1">${esc(t('frRelease'))}</button></div>` : ''}`;
  let sure = false;
  openSheet(monName(m.pid), html, (e) => {
    const b = e.target.closest('[data-x]');
    if (!b) return;
    if (!sure) { sure = true; b.textContent = t('frReleaseSure', monName(m.pid)); return; }
    closeSheet();
    run.party = run.party.filter((x) => x.u !== u);
    frSave(run);
    renderInPlace(v);
  });
}
