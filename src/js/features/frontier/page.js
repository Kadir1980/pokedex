/* ---------------- Battle Frontier: the page ----------------
   One view for the whole run. What it shows follows from the saved run: its phase (floor, box, map, foe, after,
   event, mart, center, deal, over, won), and before that anything a Pokémon is waiting to have answered (a move to
   learn, an evolution, a full team). The battle itself is the normal fight view. */
function viewFrontier() {
  return View({ title: '', back: true, large: true, render: renderFrontier, route: ['page', 'frontier'], state: { phase: 'setup', fr: true }, guard: frGuard });
}
// leaving in the middle of a battle: you run from a wild Pokémon, anything else ends the run, so it asks first
// Back in a room leads out of the room, onto the map; only there, and before the first step, it leaves the mode.
function frGuard(v) {
  const st = v.state;
  if (st.phase === 'setup') {
    const out = v.sc.querySelector('.frstage[data-back]'), how = out ? out.dataset.back : v.sc.querySelector('.frmvh') ? 'none' : '';
    if (!how) return false;
    const b = how !== 'none' && v.sc.querySelector(`[data-act="${how}"]`);
    if (b) b.click(); else frNudge(v);
    return true;
  }
  if (st.over) return true; // the battle just ended, what comes next is on its way
  if (st.phase !== 'fight') return false;
  if (st.wild) { frRunSheet(v); return true; }
  openSheet(t('battleQuit'), `<p class="note bnote">${esc(t('frLeaveSub'))}</p><div class="pad"><button class="btn danger" style="width:100%" data-x="1">${esc(t('battleQuitYes'))}</button></div>`, (e) => {
    if (!e.target.closest('[data-x]')) return;
    closeSheet();
    st.over = 'loss';
    frRecord(st);
    frBackToPage(v);
  });
  return true;
}
// there is no way out but to choose: what you can take hops once
function frNudge(v) {
  sfx('miss', { pan: 0 });
  if (motionOK()) v.sc.querySelectorAll('.frthing, .frhand>*, .frprize, .fract .btn:not(:disabled)').forEach((el, i) => el.animate([{ translate: '0 0' }, { translate: '0 -14px', easing: 'ease-in' }, { translate: '0 0' }], { duration: 300, delay: i * 70, easing: 'ease-out' }));
}
function frRunSheet(v) {
  const st = v.state;
  openSheet(t('frRun'), `<div class="pad"><button class="btn" style="width:100%" data-x="1">${esc(t('frRun'))}</button></div>`, (e) => {
    if (!e.target.closest('[data-x]') || st.over) return;
    closeSheet();
    const gone = frFlee(st)[0];
    sfx('recall');
    frBackToPage(v);
    frPickup(v, '', gone ? t('frFell', monName(gone.pid)) : t('frGotAway'));
  });
}
function frBackToPage(v) {
  battleStop(v);
  v.state.phase = 'setup';
  const lift = v.state.lift;
  v.state.lift = 0;
  if (!lift || !motionOK()) return frShow(v);
  v.render();
  v.sc.scrollTop = 0;
  const how = { duration: 700, easing: 'cubic-bezier(.45,0,.2,1)' };
  v.sc.querySelectorAll('.frbg').forEach((el) => el.animate([{ translate: `0 ${lift}px` }, { translate: '0 0' }], how));
  v.sc.querySelectorAll('.frtop, .frlow').forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, delay: 260, fill: 'backwards' }));
}
// draw the next screen of the run from its top
function frShow(v) {
  const st = v.state, door = st.door, inside = v.sc.querySelector('.frstage:not(.r-map)');
  st.door = '';
  v.render();
  v.sc.scrollTop = 0;
  if (!motionOK()) return v.el.querySelectorAll('.frdoor').forEach((x) => x.remove());
  // through a door, or back out to the map, which first has to find its place on the screen
  if (door) frDoor2(v, door, -1, [0.5, 0.45]);
  else if (inside && v.sc.querySelector('.r-map')) queueMicrotask(() => frDoor2(v, 'iris', -1, frDoorAt(v)));
  else v.sc.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
}
const frRedraw = (v) => { if (v.el.isConnected && v.state.phase === 'setup') renderInPlace(v); };

/* ---------------- small parts ---------------- */
const frRegName = (R) => t('frRegions')[R.k] || R.n;
const frRankName = (r) => t('frRanks')[r];
const frNum = (n) => Math.round(n).toLocaleString(locale());
const frCash = (n) => t('frMoney', frNum(n));
const frName = (m) => (m.egg ? t('frEgg') : monName(m.pid));
const frHpBar = (hp) => `<span class="frhp" role="img" aria-label="${esc(t('frHpL', pct(Math.round(hp * 100))))}"><i style="width:${Math.max(0, hp * 100).toFixed(1)}%;background:${hpCol(hp * 100)}"></i></span>`;
const frGem = (x) => `<i class="frgem${x ? ' on' : ''}"${x ? ` style="${tvars(x.t || 0)}"` : ''} aria-hidden="true"></i>`;
const frCharmPic = (c, px) => (FR_CHARMS[c] ? itemIcon(FR_CHARMS[c], px) : `<i class="frpic" style="background-image:url(${frPic(`c-${c}`)});width:${px}px;height:${px}px"></i>`);
const frCharmName = (c) => (FR_CHARMS[c] ? itemName(FR_CHARMS[c]) : t('frCharmN')[c]);
const frSvg = (d, vb = 24) => `<svg viewBox="0 0 ${vb} ${vb}" aria-hidden="true">${d}</svg>`;
const FR_CROWN = frSvg('<path d="M3 15.5h14l1-9-4.5 3.5L10 4 6.5 10 2 6.5z" fill="currentColor"/>', 20);
const FR_LOCK = frSvg('<rect x="4.5" y="9" width="11" height="8" rx="2" fill="currentColor"/><path d="M7 9V6.8a3 3 0 016 0V9" fill="none" stroke="currentColor" stroke-width="1.8"/>', 20);
const FR_BAG = frSvg('<path d="M9 6V5a3 3 0 016 0v1" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 12.5A6.5 6.5 0 0110.5 6h3A6.5 6.5 0 0120 12.5V19a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 19z" fill="currentColor"/><path d="M4 12.2h16" stroke="var(--cell)" stroke-width="1.6"/><rect x="7.5" y="14.5" width="9" height="4.5" rx="1.4" fill="none" stroke="var(--cell)" stroke-width="1.6"/><rect x="10.7" y="10.6" width="2.6" height="3.4" rx=".8" fill="var(--cell)"/>');
const FR_EGG = frSvg('<path d="M12 2.5c3.9 0 7.5 6 7.5 10.8A7.4 7.4 0 0112 21a7.4 7.4 0 01-7.5-7.7C4.5 8.5 8.1 2.5 12 2.5z" fill="#F4EBD3"/><path d="M8 9.2a1.7 2 0 103.3.6A1.7 2 0 008 9.2zM13.5 13.5a2 2.2 0 104 .5 2 2.2 0 00-4-.5zM7 15.5a1.5 1.6 0 103 .3 1.5 1.6 0 00-3-.3z" fill="#6DAA5C"/>');
const FR_CROSS = frSvg('<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z" fill="currentColor"/>');
const frAv = (run, b, size) => trainerAv(b, size, null, frStarterKey(run));
const frFull = (run, b) => trainerFull(b, frStarterKey(run)) || frAv(run, b, 130);
// "Route 2 (South, towards Viridian City)" is Route 2 here
const frPlace = (R, i) => frArea(R, i).replace(/\s*\(.*\)$/, '');
// the first places of a floor, as its name
const frPlaces = (R, F) => [...new Set(F.places.map((i) => frPlace(R, i)))].slice(0, 2).join(', ');
const FR_AGAIN = frSvg('<path d="M19 12a7 7 0 11-2.2-5.1M19 3.5v4.2h-4.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>');

// money and the bag, at the top right of every room
const frHud = (run) => `<button class="frhud" data-act="frbag" aria-label="${esc(`${t('frBag')}, ${frCash(run.money)}`)}"><b>${esc(frCash(run.money))}</b>${FR_BAG}</button>`;
// badges and the crown of the League
const frGems = (run) => `<span class="frgems" role="img" aria-label="${esc(t('frTrackL', run.badges.length))}">${Array.from({ length: 8 }, (_, i) => frGem(run.badges[i])).join('')}<i class="frcrown${run.floor >= FR_FLOORS - 1 ? ' now' : ''}">${FR_CROWN}</i></span>`;
// the party standing in a row; act: what a tap does, lead: mark who goes first, ups: new levels, ok: who can be tapped,
// free: show the empty places, on: who is picked, call: everybody could be the one
function frLine(run, o = {}) {
  const act = o.act || 'frmem', lead = frAlive(run)[0], open = o.free ? Math.max(0, frCap(run) - run.party.length) : 0;
  return `<div class="frline${o.call ? ' call' : ''}">${run.party.map((m) => {
    if (m.egg) return `<button class="frmate egg${m.u === o.on ? ' on' : ''}" data-act="${act === 'frboxt' ? act : 'frmem'}" data-u="${m.u}" aria-label="${esc(t('frEgg'))}">${FR_EGG}</button>`;
    const up = o.ups && o.ups.get(m.u);
    return `<button class="frmate${m.hp <= 0 ? ' down' : ''}${o.lead && m === lead ? ' lead' : ''}${m.u === o.on ? ' on' : ''}" data-act="${act}" data-u="${m.u}"${o.ok && !o.ok(m) ? ' disabled' : ''} aria-label="${esc(`${frName(m)}, Lv. ${m.lv}, ${m.hp <= 0 ? t('frDown') : t('frHpL', pct(Math.round(m.hp * 100)))}`)}">${up ? frRise() : ''}${spr(m.pid, 56, m.shiny)}${frHpBar(m.hp)}<small${up ? ` class="up" data-from="${up[0]}" data-to="${up[1]}"` : ''}>${m.lv}</small></button>`;
  }).join('')}${`<${o.act === 'frboxt' ? 'button tabindex="-1" data-act="frboxgo"' : 'i'} class="frfree" aria-hidden="true"></${o.act === 'frboxt' ? 'button' : 'i'}>`.repeat(open)}</div>`;
}
// a new level: arrows that keep rising past whoever got it, until you go on
const frRise = () => `<i class="frlvup" aria-hidden="true">${`<i style="background-image:url(${frPic('lvup')})"></i>`.repeat(3)}</i>`;
/* A room of the run: a place that fills the page. bg: the backdrop, dark: light text on it, t: title, s: a line under it,
   sh: the same as HTML, in: what stands in the room, line: the party (see frLine), and at the bottom, always in the same
   corners, exit: how to leave (text, or [act, text]), mid: something between, main: [act, text, off], back: where the
   button at the top leads ('' leaves the mode), when it is not the exit. */
function frStage(v, run, o) {
  v.el.classList.add('frstg');
  v.el.classList.toggle('frdk', !!o.dark);
  const exit = o.exit && (Array.isArray(o.exit) ? o.exit : ['frleave', o.exit]), foot = exit || o.mid || o.main;
  // where Back leads: out through the exit, on when everything is done, nowhere while you have to choose
  const on = o.main && ['frleave', 'frnext', 'frafter'].includes(o.main[0]) && o.main[0], back = o.back === undefined ? (exit ? exit[0] : on || (run ? 'none' : '')) : o.back;
  v.el.classList.toggle('frstay', back === 'none');
  const bl = v.el.querySelector('.nav-back span');
  if (bl) bl.textContent = t(run && back && back !== 'none' && !(back === 'frboxout' && run.phase === 'center') ? 'frToMap' : 'back');
  v.sc.innerHTML = `<div class="frstage${(o.cls || '').split(' ').filter(Boolean).map((x) => ` r-${x}`).join('')}"${o.ty == null ? '' : ` style="${tvars(o.ty)}"`}${back ? ` data-back="${back}"` : ''}>${o.bg || ''}${run ? frHud(run) : ''}
    <header class="frtop">${o.t ? `<h2>${esc(o.t)}</h2>` : ''}${o.s || o.sh ? `<p aria-live="polite">${o.sh || esc(o.s)}</p>` : ''}</header>
    <div class="frin">${o.in || ''}</div>
    <footer class="frlow">${o.low || ''}${o.line ? frLine(run, o.line) : ''}${foot ? `<div class="fract">${exit ? `<button class="frexit" data-act="${exit[0]}"><span>${esc(exit[1])}</span></button>` : '<span></span>'}${o.mid || ''}${o.main ? `<button class="btn" data-act="${o.main[0]}"${o.main[2] ? ' disabled' : ''}>${esc(o.main[1])}</button>` : ''}</div>` : ''}</footer></div>`;
  frSceneRun(v);
}
// something lying in a room that you can take or use; at: its place (a class), tag: a small line below the name
const frThing = (attr, at, ic, ti = '', tag = '') => `<button class="frthing ${at}" ${attr} data-haptic><span>${ic}</span>${ti ? `<b>${esc(ti)}</b>` : ''}${tag ? `<small>${esc(tag)}</small>` : ''}</button>`;
// a few of them next to each other, the middle ones nearer to you
const frThings = (list) => `<div class="frthings n${list.length}">${list.join('')}</div>`;
const frBubble = (html, cls = '') => `<div class="frbub ${cls}">${html}</div>`;
// goods on boards, one board for each kind; x: ic picture, n how many, ti name, p price
const frBoards = (groups, on) => groups.filter((g) => g.l.length).map((g) => `<div class="frboard"><div>${g.l.map((x) => `<button class="frgood${x.i === on ? ' on' : ''}${x.n ? '' : ' out'}" data-act="frgood" data-i="${x.i}" data-haptic aria-label="${esc([x.ti, x.p, x.n > 1 ? `×${x.n}` : ''].filter(Boolean).join(', '))}"><span>${x.ic}</span>${x.n > 1 ? `<em>${x.n}</em>` : ''}${x.p ? `<b>${esc(x.p)}</b>` : ''}</button>`).join('')}</div><h3>${esc(g.t)}</h3></div>`).join('');
const frMoveRow = (run, id, attr = '', el = 'div') => { const o = frMove(frRegion(run.r), id); return `<${el} class="lrow frmv" ${attr}>${pill(o.type || 0, 'xs')}<span class="grow">${esc(moveName(id))}<small>${esc([o.power > 1 ? t('frPow', o.power) : '', o.acc ? t('frAcc', o.acc) : ''].filter(Boolean).join(', ') || t('cat')[1])}</small></span>${ICON.cat[o.cat] || ''}</${el}>`; };

function renderFrontier(v) {
  const st = v.state;
  v.el.classList.remove('frstg', 'frdk', 'frfight', 'frwild', 'frstay');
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
  if (!run) { frDeeds(null); return st.trophies ? frTrophyView(v) : frHomeView(v); }
  // a run from before the box: no gift, no Revives, and whoever is one too many has to choose before the next step
  if (!run.box) {
    const old = (k) => k === 'revive' || k === 'maxrev', keep = (l) => l && l.filter((x) => !old(x.it || x.k));
    run.box = [];
    delete run.bag.revive; delete run.bag.maxrev;
    if (run.phase === 'gift') { run.phase = 'floor'; run.cards = null; }
    run.cards = keep(run.cards);
    for (const n of run.map.nodes) { if (n.shop) n.shop = keep(n.shop); if (n.ev && old(n.ev.it)) n.ev.it = 'super'; if (n.sp && n.sp.cards) n.sp.cards = keep(n.sp.cards); }
    if (run.phase === 'map') frSetOff(run);
    frSave(run);
  }
  // a floor from before the painted map gets new places and a land of its own
  const M = run.map;
  // a floor from before the encounters gets one, where nobody has been yet
  if (M && M.mood && !run.met && !frFloor(run).league && !M.beat) { const c = M.nodes.filter((n) => !n.v && !n.foe && !n.ev && ['wild', 'event', 'trainer'].includes(n.k)), q = c.length ? frMeetRoll(run, M.mood.land) : null; if (q) { Object.assign(frRand(c), { k: 'meet', meet: q }); frSave(run); } }
  if (M && (M.lay !== 2 || !M.mood)) { if (M.lay !== 2) frLay(M.nodes); M.lay = 2; M.mood = M.mood || frMood(run, frBoss(R, M.boss[0]).t); frSave(run); }
  const over = run.phase === 'over' || run.phase === 'won';
  if (!over && run.queue.length && frQueueView(v, run)) return;
  if (!over && (run.phase === 'box' || (st.box && ['map', 'center'].includes(run.phase)))) { frBoxView(v, run); return void Object.assign(v.acts, { frbag: () => frBagSheet(v) }); }
  st.box = 0;
  const view = { floor: frFloorView, map: frMapView, foe: frFoeView, battle: frFoeView, after: frAfterView, reward: frAfterView, event: frEventView, meet: frMeetView, mart: frMartView, center: frCenterView, special: frSpecialView, deal: frDealView, over: frEndView, won: frEndView }[run.phase] || frMapView;
  view(v, run);
  frTell(v, run);
  // the party and the bag work the same everywhere in a run
  Object.assign(v.acts, { frmem: (b) => frMemberSheet(v, +b.dataset.u), frbag: () => frBagSheet(v), frquit: () => frQuit(v), frorbs: () => { const r = frRun(); if (r && r.orbs.length) frOrbSheet(v, r.orbs[0], () => frShow(v)); } });
}
// save and go on to whatever the run says is next
function frGo(v, run) { frSave(run); frShow(v); }

/* ---------------- the Frontier: region, rank, starter, Hall of Fame ---------------- */
function frHomeView(v) {
  const meta = frMeta(), rk = store.get('fr.region', 'kanto'), R = frRegion(rk), rank = Math.min(store.get('fr.rank', 0), meta.rank), all = frFirsts(rk), s0 = store.get('fr.starter', 1), s = all.includes(s0) ? s0 : 1, at = all.indexOf(s), fresh = (meta.fresh || []).length;
  if (!ITEMS && !v.state.itemLoad) v.state.itemLoad = ensureItems().catch(() => {}).finally(() => frRedraw(v));
  // the starters stand in the grass, the one you chose in front; with more than three the others wait behind them
  const three = [all[(at + all.length - 1) % all.length], all[(at + 1) % all.length], s];
  frStage(v, null, {
    cls: 'home', bg: frField(null), dark: frLate(null), t: t('frTitle'), s: t('frHeroT'),
    in: `<div class="frstarts" role="radiogroup" aria-label="${esc(t('frStarter'))}">${three.map((i, k) => `<button role="radio" class="frst p${k}" data-act="frst" data-i="${i}" aria-checked="${i === s}" aria-label="${esc(monName(frFirstPid(R, i)))}" data-haptic>${art(frFirstPid(R, i))}</button>`).join('')}<b>${esc(monName(frFirstPid(R, s)))}</b>${all.length > 3 ? `<span class="frdots" aria-hidden="true">${all.map((i) => `<i${i === s ? ' class="on"' : ''}></i>`).join('')}</span>` : ''}</div><button class="frhud frtrob" data-act="frtroph" aria-label="${esc(t('frTroph'))}"><b>${(meta.open || []).length}/${FR_LOCKS.length}</b>${frPicI('cup2', 1)}${fresh ? '<em></em>' : ''}</button>`,
    low: `<div class="frregs" role="radiogroup" aria-label="${esc(t('frRegion'))}">${FR_REGIONS.map((x) => { const clear = (meta.clear[x.k] || []).length; return `<button role="radio" class="frreg${x.k === rk ? ' on' : ''}" data-act="frreg" data-k="${x.k}" aria-checked="${x.k === rk}" data-haptic>${spr(x.ace, 46)}<b>${esc(frRegName(x))}</b>${clear ? `<i class="frwon">${FR_CROWN}</i>` : ''}</button>`; }).join('')}</div>
      <div class="frranks" role="radiogroup" aria-label="${esc(t('frRank'))}">${FR_RANK_LV.map((_, k) => `<button role="radio" class="${k === rank ? 'on' : ''}" data-act="frrank" data-r="${k}" aria-checked="${k === rank}"${k > meta.rank ? ' disabled' : ''}>${k > meta.rank ? FR_LOCK : ''}${esc(frRankName(k))}</button>`).join('')}</div><p class="frrs">${esc(t('frRankSub')[rank])}</p>
      <div class="fract"><button class="btn wide" data-act="frstart">${esc(t('frStart', frRegName(R)))}</button></div>`,
  });
  const on = v.sc.querySelector('.frreg.on');
  if (on) requestAnimationFrame(() => { const box = on.parentElement; box.scrollLeft = on.offsetLeft - box.clientWidth / 2 + on.offsetWidth / 2; });
  Object.assign(v.acts, {
    frreg: (b) => { store.set('fr.region', b.dataset.k); sfx('tap'); renderInPlace(v); },
    frst: (b) => { const i = b.dataset.i; store.set('fr.starter', /^\d+$/.test(i) ? +i : i); sfx('tap'); renderInPlace(v); const el = v.sc.querySelector('.frst.p2'); if (motionOK() && el) el.animate([{ transform: 'translateX(-50%) translateY(0) scale(.86)' }, { transform: 'translateX(-50%) translateY(-22px)', offset: 0.45 }, { transform: 'translateX(-50%)' }], { duration: 340, easing: 'ease-out' }); },
    frrank: (b) => { store.set('fr.rank', +b.dataset.r); renderInPlace(v); },
    frstart: (b) => frBegin(v, b, R, rank, s),
    frtroph: () => { v.state.trophies = 1; sndInit(); sfx('open', { pan: 0 }); frShow(v); },
  });
}
function frBegin(v, b, R, rank, starter) {
  b.disabled = true;
  sndInit();
  frLoad(R).then(() => { if (!v.el.isConnected) return; frStart(R.k, Math.min(rank, frMeta().rank), starter); sfx('setoff'); frShow(v); }).catch(() => { b.disabled = false; toast(t('loadFail')); });
}
function frQuit(v) {
  openSheet(t('frAbandonQ'), `<p class="note bnote">${esc(t('frAbandonSub'))}</p><div class="pad"><button class="btn danger" style="width:100%" data-x="1">${esc(t('frAbandon'))}</button></div>`, (e) => {
    if (!e.target.closest('[data-x]')) return;
    closeSheet();
    const run = frRun();
    if (!run) return;
    run.phase = 'over';
    run.end = { quit: 1, floor: run.floor, best: frMetaEnd(run, false, true) };
    frGo(v, run);
  });
}

/* ---------------- the start of a floor ---------------- */
// Who waits at the end is only a shape, and as many Poké Balls as they carry: that many can come along with you, too.
function frFloorView(v, run) {
  const R = frRegion(run.r), F = frFloor(run), b = frBoss(R, F.boss), o = run.sign && t('frSign')[run.sign];
  frStage(v, run, { bg: frField(run), dark: frLate(run), cls: 'intro', back: '', in: `<span class="frshape">${frFull(run, b)}</span><span class="frteamb own" role="img" aria-label="${frCap(run)} Pokémon">${itemIcon(FR_IT.ball, 30).repeat(frCap(run))}</span>`,
    low: `<h2>${esc(frFloorName(run))}</h2><p>${esc(frPlaces(R, F))}</p>${o ? `<p class="fromen"><b>${esc(o[0])}</b> ${esc(o[1])}</p>` : ''}`, main: ['frgo', t('frFloorGo')] });
  v.acts.frgo = () => { frSetOff(run); sfx('tap'); frGo(v, run); };
  // the land behind is painted while you look at this
  requestAnimationFrame(() => frWorldAhead(run, v.el.clientWidth || innerWidth, () => v.el.isConnected && run.phase === 'floor', 500));
}

/* ---------------- the map ---------------- */
// The picture is painted by frWorld() and frLive() (world.js); over it lie buttons nobody sees, one for each room you know.
// half the width of a room's button, and how far it reaches above and below its middle, in CSS pixels
const FR_HIT = { boss: [82, 132, 20], center: [54, 98, 20], mart: [54, 94, 20], lab: [54, 98, 20], library: [50, 112, 20], arcade: [58, 100, 20], wild: [50, 44, 44], trainer: [42, 58, 30], elite: [44, 74, 22], fog: [42, 62, 26], treasure: [44, 62, 28], sacrifice: [52, 64, 26], curse: [46, 120, 18], event: [50, 88, 18], dice: [44, 78, 20], secret: [44, 66, 24], alpha: [54, 68, 22], meet: [50, 76, 24] };
// how high above its foot the arrow over a room floats, in pixels of the picture
const FR_TALL = { boss: 66, center: 58, mart: 53, lab: 60, library: 64, arcade: 60, wild: 24, elite: 42, fog: 35, treasure: 34, sacrifice: 36, curse: 70, event: 54, dice: 44, secret: 34, alpha: 38, meet: 46 };
function frMapView(v, run) {
  const st = v.state, R = frRegion(run.r), M = run.map, N = M.nodes, b = frBoss(R, M.boss[M.bi]);
  const known = frKnown(run), shown = new Set(known), reach = new Set(frReach(run)), shut = frShut(run) && !M.beat, here = M.at;
  const host = $('#tab-hub'), width = v.el.clientWidth || host.clientWidth || innerWidth, W = frWorld(run, width), rooms = W.rooms;
  // the part of the floor you know, with land around it, and never less than the screen
  const ys = known.map((i) => rooms[i].y), least = Math.ceil((v.el.clientHeight || host.clientHeight || innerHeight) / FR_PX);
  let top = Math.floor(Math.min(...ys)) - 112, h = Math.ceil(Math.max(...ys)) + 122 - top;
  if (h < least) { top -= (least - h) >> 1; h = least; }
  const look = (i) => {
    const n = N[i], fresh = !n.v, hid = run.sign === 'fog' && fresh && n.k !== 'boss', k = hid ? 'fog' : n.k;
    return { k, shown: shown.has(i), been: !!n.v, done: !fresh && (n.done || n.k === 'start') && n.k !== 'boss', open: n.k === 'boss' && !!M.beat, shut: n.k === 'boss' && shut, next: fresh && reach.has(i) && N[here].to.includes(i), tall: FR_TALL[k] || 50, pid: n.meet ? n.meet.pid : 0 };
  };
  const info = N.map((n, i) => look(i));
  const figure = (x) => trainerFull(x, frStarterKey(run), 1) || frAv(run, x, 72);
  const node = (i) => {
    const n = N[i], o = info[i], boss = n.k === 'boss', eb = n.k === 'elite' ? frBoss(R, n.b) : null, lock = boss && shut, [a, up, dn] = FR_HIT[o.k] || [50, 60, 30];
    const name = o.k === 'fog' ? t('frHidden') : boss ? foeName(b) + (lock ? `, ${t('frLocked')}` : '') : eb ? `${t('frKinds').elite}, ${foeName(eb)}` : frKindName(n.k);
    // Gym Leader and rival stand there themselves
    const who = boss && !M.beat ? figure(b) : eb && !o.done && o.k !== 'fog' ? figure(eb) : '';
    return `<button class="frnode k-${o.k}${o.done ? ' done' : ''}${o.next ? ' can' : ''}${i === here ? ' here' : ''}${o.open ? ' way' : ''}${lock ? ' shut' : ''}" data-act="frnode" data-i="${i}" style="left:${Math.round(rooms[i].x * FR_PX - a)}px;top:${Math.round((rooms[i].y - top) * FR_PX - up)}px;width:${a * 2}px;height:${up + dn}px" aria-label="${esc(name)}">${who ? `<span class="frwho">${who}</span>` : ''}${lock ? `<i class="frlock">${FR_LOCK}</i>` : ''}</button>`;
  };
  const lead = frAlive(run)[0] || run.party[0], night = run.sign === 'blood' || frIsDark() || FR_HOURS[M.mood.hour][2] >= 0.6;
  const next = M.beat ? ['frdown', t('frDownGo', run.floor + 1 >= FR_FLOORS - 1 ? t('frLeague') : t('frFloorN', run.floor + 2))] : null, o = run.sign && t('frSign')[run.sign];
  // where on the screen you stand right now, when the map is only drawn again
  const eye = st.live && st.live.el.isConnected ? (st.live.me.y - 8 - st.mapTop) * FR_PX - v.sc.scrollTop : null;
  st.mapTop = top;
  if (st.live) st.live.stop();
  frStage(v, run, { cls: `map${night ? ' night' : ''}`, dark: true, back: '', ty: b.t || 0, sh: `${frGems(run)}${o ? `<button class="fromen" data-act="fromen">${esc(o[0])}</button>` : ''}`,
    in: `<div class="frmap" style="height:${h * FR_PX}px"><canvas width="${W.w}" height="${h}" style="width:${W.w * FR_PX}px;height:${h * FR_PX}px" aria-hidden="true"></canvas>${known.map(node).join('')}</div>`,
    low: `${frOrbRow(run)}${frBoxBtn(run)}`, line: { free: 1, ups: st.ups }, main: next });
  st.walking = false;
  v.title(frFloorName(run));
  const el = v.sc.querySelector('.frmap canvas'), key = `${run.floor}.${run.t0}`, old = st.mapKey === key ? st.mapSeen : null;
  const L = st.live = frLive(v, run, el, W, { top, node: (i) => info[i], at: here, prev: M.prev, pid: lead.pid, low: lead.hp < 0.25, pals: frAlive(run).filter((m) => m !== lead).slice(0, 2).map((m) => ({ pid: m.pid, low: m.hp < 0.25 })), t: b.t || 0, foes: known.filter((i) => N[i].k === 'elite' && !info[i].done).map((i) => [rooms[i].x, rooms[i].y]) });
  st.mapKey = key;
  st.mapSeen = new Set(known);
  // people in rooms you did not know until now step out of the clouds with them
  if (motionOK()) v.sc.querySelectorAll('.frwho,.frlock').forEach((x) => { if (!old || !old.has(+x.parentNode.dataset.i)) x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 500, fill: 'backwards' }); });
  // the last rival is beaten: the lock drops off the door
  const door = v.sc.querySelector('.frnode.k-boss'), was = st.locked === key;
  st.locked = v.sc.querySelector('.frnode.shut') ? key : '';
  if (was && !st.locked && door) {
    sfx('open', { pan: 0 });
    if (motionOK()) {
      door.insertAdjacentHTML('beforeend', `<i class="frlock">${FR_LOCK}</i>`);
      const l = door.lastElementChild;
      l.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-9px) rotate(-14deg)', opacity: 1, offset: 0.3, easing: 'ease-in' }, { transform: 'translateY(64px) rotate(38deg)', opacity: 0 }], { duration: 760, delay: 260, fill: 'both' }).finished.catch(() => {}).then(() => l.remove());
      const w = door.querySelector('.frwho');
      if (w) w.animate([{ filter: 'brightness(0)', opacity: 0.75 }, { filter: 'none', opacity: 1 }], { duration: 500, delay: 420, fill: 'backwards' });
    }
  }
  // the map is longer than the screen: you stand in the middle of what you see. When it grew, it glides there from where
  // you just were. The microtask runs after whoever drew this page has set its scroll position.
  const scrollFor = (y) => Math.max(0, Math.min((y - top) * FR_PX - v.sc.clientHeight * 0.5, v.sc.scrollHeight - v.sc.clientHeight));
  queueMicrotask(() => {
    if (!el.isConnected) return;
    const to = scrollFor(rooms[here].y), was0 = eye == null || !motionOK() ? to : Math.max(0, Math.min((rooms[here].y - top) * FR_PX - eye, v.sc.scrollHeight - v.sc.clientHeight));
    v.sc.scrollTop = was0;
    L.start();
    if (Math.abs(to - was0) < 3) return;
    let t0 = 0, off = false;
    ['pointerdown', 'wheel'].forEach((k) => v.sc.addEventListener(k, () => { off = true; }, { once: true, passive: true }));
    const glide = (T) => { t0 = t0 || T; const k = Math.min(1, (T - t0) / 800), e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; if (off || st.walking || !el.isConnected) return; v.sc.scrollTop = was0 + (to - was0) * e; if (k < 1) requestAnimationFrame(glide); };
    requestAnimationFrame(glide);
  });
  // turned the phone: the land is painted for this width
  const ro = new ResizeObserver(() => { if (!el.isConnected) return ro.disconnect(); if (v.sc.clientWidth && Math.abs(v.sc.clientWidth - width) > 1 && !st.walking) { ro.disconnect(); renderInPlace(v); } });
  ro.observe(v.sc);
  // and the place of the next battle while you look at the map
  frSceneAhead(M.mood, frFieldO(run, { duel: 1 }), () => el.isConnected, 2200);
  if (M.found) { M.found = 0; frSave(run); frPickup(v, t('frSpK').secret, t('frSecretFound')); sfx('secret'); }
  // the lead Pokémon hops along the bends of the road until it is there, and the page follows
  const walk = async (to, then) => {
    if (st.walking) return;
    st.walking = true;
    st.ups = null;
    sndInit();
    sfx('tap');
    const steps = frPath(run, to);
    if (motionOK()) {
      let from = here;
      for (const i of steps) {
        const w = W.ways.find((x) => (x.i === from && x.j === i) || (x.i === i && x.j === from));
        if (w) await L.go(w.i === from ? w.P : w.P.slice().reverse(), steps.length > 4 ? 0.42 : steps.length > 1 ? 0.65 : 1, (y) => { v.sc.scrollTop = scrollFor(y); });
        from = i;
      }
    }
    if (!v.el.isConnected || st.phase !== 'setup' || run.phase !== 'map') { st.walking = false; return; }
    then();
  };
  el.addEventListener('click', (e) => {
    const r = el.getBoundingClientRect(), c = L.poke((e.clientX - r.left) / FR_PX, (e.clientY - r.top) / FR_PX + top);
    if (c) { sndInit(); playCry(c.pid, true); }
  });
  Object.assign(v.acts, {
    frnode: (x) => {
      const i = +x.dataset.i, n = N[i];
      if (i === here && (n.done || n.k === 'start')) return;
      if (x.classList.contains('shut')) {
        sfx('miss', { pan: 0 });
        if (motionOK()) x.animate([0, -7, 6, -4, 2, 0].map((d) => ({ translate: `${d}px 0` })), { duration: 320 });
        if (!v.el.querySelector('.frpickup')) frPickup(v, t('frTurn'), t('frShutS'));
        return;
      }
      if (i !== here && !reach.has(i)) return;
      walk(i, async () => {
        if (n.k === 'boss' && M.beat) return v.acts.frdown();
        if (!n.done && n.k !== 'start') await frClose(v, frDoorKind(n.k), i);
        if (!v.el.isConnected || st.phase !== 'setup' || run.phase !== 'map') { st.walking = false; return; }
        if (n.k === 'boss') frEnterBoss(run); else frEnter(run, i); if (run.phase === 'map') { frSave(run); st.walking = false; if (st.door) frShow(v); else renderInPlace(v); } else frGo(v, run); });
    },
    frdown: () => { frDown(run); sfx('setoff'); frGo(v, run); },
    fromen: () => frPickup(v, ...t('frSign')[run.sign]),
    frbox: () => { if (st.walking) return; st.box = 1; st.pick = 0; sfx('open', { pan: 0 }); frShow(v); },
  });
}

/* ---------------- who stands in front of you ---------------- */
// the place of an encounter, the same before the battle and in it: [backdrop, whether it is dark]
function frFoePlace(run) {
  const foe = frFoeNow(run), b = foe.b ? frBoss(frRegion(run.r), foe.b) : null, gym = b && frKindNow(run) === 'boss';
  return foe.legend ? [frDusk(), true] : gym ? [frArena(frHallOf(b)), frHallDark(frHallOf(b))] : [frField(run, { duel: 1 }), frLate(run)];
}
// the picture of whoever stands there
const frFoePic = (run, foe, b) => (foe.cls != null && !b ? `<i class="frper" style="background-image:url(${vq('img/classes.webp')});background-position:${-128 * foe.cls}px 0"></i>` : frFull(run, b));
function frStartFight(v, run, b, say = {}) {
  const foe = frFoeNow(run), wild = frKindNow(run) === 'wild';
  Object.assign(v.state, { foeB: b, foePic: wild ? '' : frFoePic(run, foe, b), foeD: FR_GD[frRegion(run.r).g], end: null, wild, opening: 1, sayStart: say.start || '', sayWon: say.won || '' });
  startFight(v);
}
// Somebody who could come along: a place with a story. Walk up to it, and it wants to see what you can do.
function frMeetView(v, run) {
  const st = v.state, n = frRoom(run), q = n.meet, name = monName(q.pid), gone = q.tw === 'thief' && n.done;
  frStage(v, run, { bg: frField(run, { duel: 1 }), dark: frLate(run), cls: 'foe meet', s: gone ? frMeetTold(run, q) : t('frMeets')[q.id](name),
    in: gone ? '' : `<span class="fropp">${frArt(q.pid, q.mon.shiny)}</span>`, line: {}, exit: gone ? null : t('frLeaveEv'), main: gone ? ['frleave', t('frNext')] : ['frmeet', t('frMeetGo')] });
  if (!gone && st.cried !== `${run.floor}.${run.node}`) {
    st.cried = `${run.floor}.${run.node}`;
    bCry(v, q.pid);
    if (motionOK()) v.sc.querySelector('.frtop p').animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 150, easing: 'ease-out', fill: 'backwards' });
  }
  Object.assign(v.acts, {
    frleave: () => { if (!st.going) frLeaveRoom(v, run); },
    frmeet: async () => {
      if (st.going) return;
      st.going = true;
      sndInit();
      const how = frMeetGo(run), el = v.sc.querySelector('.fropp'), move = motionOK() && el;
      if (how === 'fight') run.phase = 'battle';
      frSave(run);
      if (how === 'gone') {
        sfx('throw', { pan: 0 });
        if (move) await el.animate([{ translate: '0 0' }, { translate: '-16px 0', offset: 0.25 }, { translate: '240px -20px' }], { duration: 520, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
      } else if (move) {
        // it looks at you and hops
        bCry(v, q.pid);
        await el.animate([{ translate: '0 0' }, { translate: '0 -22px', easing: 'ease-in' }, { translate: '0 0' }], { duration: 300, iterations: 2, easing: 'ease-out' }).finished.catch(() => {});
      }
      st.going = false;
      if (!v.el.isConnected || st.phase !== 'setup') return;
      if (how !== 'fight') { renderInPlace(v); if (how === 'gone' && q.item) frPickup(v, itemName(q.item), t('frDropped', itemName(q.item))); return; }
      frStartFight(v, run, null, { start: q.tw === 'parent' ? t('frMeetPar', name) : q.tw === 'owner' ? t('frMeetOwn', name) : t('frMeetApp', name), won: q.tw === 'owner' || q.tw === 'parent' ? '' : t('frMeetWon', name) });
    },
  });
}
function frFoeView(v, run) {
  const st = v.state, R = frRegion(run.r), foe = frFoeNow(run), kind = frKindNow(run), b = foe.b ? frBoss(R, foe.b) : null, x = foe.team[0];
  const lead = frAlive(run)[0], top = Math.max(...foe.team.map((y) => y.lv)), wild = kind === 'wild', gym = b && kind === 'boss', n = run.map.boss.length;
  const balls = Object.keys(FR_BALL).some((k) => frHas(run, k)), rare = frIsRare(foe), shiny = wild && x.shiny ? `<i class="frshy">${ICON.shiny}</i>` : '';
  const [bg, dark] = frFoePlace(run);
  // like in a battle: the foe on the right in the distance, your Pokémon near you on the left. Trainers only show their
  // Poké Balls; what is in them shows in the battle.
  frStage(v, run, {
    bg, dark, cls: `foe${foe.alpha ? ' alpha' : ''}`,
    t: wild ? (foe.legend ? monName(x.pid) : t(foe.alpha ? 'frAlphaT' : 'frWildT', monName(x.pid))) : b ? foeName(b) : t('frTrainers')[foe.cls],
    sh: `${wild ? '' : `<span class="frteamb" role="img" aria-label="${foe.team.length} Pokémon">${foe.team.map(() => itemIcon(FR_IT.ball, 26)).join('')}</span>`}Lv. ${top}${shiny}${gym && n > 1 ? `<span class="frof">${run.map.bi + 1}/${n}</span>` : ''}${run.phase === 'battle' ? `<br>${esc(t('frInterrupted'))}` : gym && frRuleOf(b) ? `<br>${esc(t('frHall')[frRuleOf(b)].s)}` : ''}`,
    in: `<span class="fropp${wild ? '' : ' tr'}">${wild ? frArt(x.pid, x.shiny) : frFoePic(run, foe, b)}</span>${lead ? `<span class="frhero">${frArt(lead.pid, lead.shiny)}</span>` : ''}`,
    low: frOrbRow(run), line: { act: 'frlead', lead: true },
    exit: wild ? ['frflee', t('frRun')] : !(gym && run.map.bi) && run.phase === 'foe' && !foe.legend ? ['frturn', t('frTurn')] : null,
    mid: rare ? `<button class="frballb" data-act="frthrow" aria-label="${esc(t('frThrowNow'))}"${balls ? '' : ' disabled'}>${itemIcon(FR_IT.ball, 66)}</button>` : '',
    main: ['frfight', t('frBattle')],
  });
  Object.assign(v.acts, {
    frlead: (y) => {
      const m = frMem(run, +y.dataset.u);
      if (!m || m.hp <= 0 || m === frAlive(run)[0]) return frMemberSheet(v, +y.dataset.u);
      run.party = [m, ...run.party.filter((z) => z !== m)];
      frSave(run);
      sfx('tap');
      renderInPlace(v);
      const el = v.sc.querySelector('.frhero');
      if (motionOK() && el) el.animate([{ translate: '-120px 0', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 260, easing: 'ease-out' });
    },
    frfight: () => {
      run.phase = 'battle';
      frSave(run);
      frStartFight(v, run, b);
    },
    frturn: () => { frTurnBack(run); sfx('tap'); frGo(v, run); },
    frflee: () => { frFled(run); sfx('recall'); frGo(v, run); frPickup(v, '', t('frGotAway')); },
    frthrow: () => { run.catch = frCatchable(foe, true); run.after = null; run.phase = 'after'; sfx('tap'); frGo(v, run); },
  });
  if (kind === 'wild' && run.phase === 'foe' && st.cried !== `${run.floor}.${run.node}`) {
    st.cried = `${run.floor}.${run.node}`;
    bCry(v, x.pid);
    const el = v.sc.querySelector('.fropp');
    if (motionOK()) el.animate([{ translate: '90px 0', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' });
  }
}
// the fight view with what is different here: running from wild Pokémon, and what leaving costs
// The place stays where it is and the camera looks down a little, so there is room for your moves: whoever you just met
// is still standing there until the battle begins.
function frFight(v) {
  const st = v.state, run = frRun(), foe = run && frFoeNow(run);
  renderFight(v);
  v.el.classList.add('frstg', 'frfight');
  if (foe) {
    const [bg, dark] = frFoePlace(run), bt = v.sc.querySelector('.bt');
    v.el.classList.toggle('frdk', dark);
    v.el.classList.toggle('frwild', !!st.wild);
    if (st.last.arena) v.sc.querySelector('.bfield').insertAdjacentHTML('beforeend', frFrontTag(st.last.arena));
    v.sc.querySelector('.bfield').classList.toggle('nohp', st.last.arena === 'dark');
    bt.insertAdjacentHTML('afterbegin', `<div class="frcam" aria-hidden="true">${bg}${st.opening && (st.wild || foe.meet) ? `<span class="fropp">${foe.meet ? frArt(frRoom(run).meet.pid, frRoom(run).meet.mon.shiny) : frArt(foe.team[0].pid, foe.team[0].shiny)}</span>` : ''}</div>`);
    frSceneRun(v);
    if (st.opening) frOpening(v);
  }
  v.acts.bquit = () => (st.wild ? frRunSheet(v) : openSheet(t('battleQuit'), `<p class="note bnote">${esc(t('frLeaveSub'))}</p><div class="pad"><button class="btn danger" style="width:100%" data-x="1">${esc(t('battleQuitYes'))}</button></div>`, (e) => {
    if (!e.target.closest('[data-x]') || st.over) return;
    closeSheet();
    st.req = null;
    bControls(v, true);
    battleEngine().send({ t: 'forfeit', id: st.id });
  }));
  v.acts.frafter = () => frBackToPage(v);
}
function frOpening(v) {
  const st = v.state, cam = v.sc.querySelector('.frcam'), bridge = cam.querySelector('.fropp'), pic = v.sc.querySelector('.bpic[data-s=p2]'), tr = st.wild ? null : bTrainerEl(v);
  st.opening = 0;
  if (tr) tr.hidden = false;
  if (motionOK()) {
    const how = { duration: 620, easing: 'cubic-bezier(.45,0,.2,1)' };
    cam.animate([{ translate: '0 0' }, { translate: getComputedStyle(cam).translate }], how);
    if (tr) tr.animate([{ translate: `0 ${-parseFloat((getComputedStyle(cam).translate.split(' ')[1] || '0'))}px` }, { translate: '0 0' }], how);
    v.sc.querySelectorAll('.btext, .bctl').forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 200, fill: 'backwards' }));
  }
  // the moment the Pokémon itself is there, the picture that stood in for it goes
  if (bridge && pic) {
    const mo = new MutationObserver(() => { if (pic.classList.contains('out')) return; mo.disconnect(); if (motionOK()) bridge.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 }).finished.catch(() => {}).then(() => bridge.remove()); else bridge.remove(); });
    mo.observe(pic, { attributes: true, attributeFilter: ['class'] });
  }
}
function frResult(v, el) {
  const st = v.state;
  frRecord(st);
  const run = frRun(), win = st.over === 'win';
  // a win goes on by itself, or at once with a tap: the camera lifts and you see what you got
  if (win) {
    let gone = false;
    const id = st.id, on = () => { if (gone || st.id !== id || !v.el.isConnected || st.phase !== 'fight') return; gone = true; const cam = v.sc.querySelector('.frcam'); st.lift = cam ? parseFloat(getComputedStyle(cam).translate.split(' ')[1]) || 0 : 0; frBackToPage(v); };
    el.innerHTML = `<button class="frwon" data-act="frafter" aria-label="${esc(t('frNext'))}"></button>`;
    v.acts.frafter = on;
    v.sc.querySelector('.bt').addEventListener('click', on);
    setTimeout(on, st.fast ? 700 : 1300);
    return;
  }
  if (st.over === 'error' || st.over === 'tie') {
    // the engine failed or the battle was called off: it can start again
    if (run && run.phase === 'battle') { run.phase = 'foe'; frSave(run); }
    el.innerHTML = `<div class="brow"><button class="btn" data-act="frafter">${esc(run && run.phase === 'over' ? t('frSeeEnd') : t('frBackPrep'))}</button></div>`;
  } else {
    const left = st.snap ? st.snap.p1.team.filter((m) => m && !m.fainted).length : 0;
    el.innerHTML = `<div class="bres loss"><b>${esc(t('frRunOver'))}</b>
      <div class="bresl"><span><b>${st.turn || 0}</b>${esc(t('bTurnsL'))}</span><span><b>${left}/${st.pids.p1.length}</b>${esc(t('bLeftL'))}</span></div></div>
      <div class="brow"><button class="btn" data-act="frafter">${esc(t('frSeeEnd'))}</button></div>
      <button class="bmore" data-act="blog">${esc(t('bShowLog'))}</button>`;
    bAnim(v, el.querySelector('.bres'), [{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320);
  }
  v.acts.frafter = () => frBackToPage(v);
}

/* ---------------- after a battle: what you got, catching, the reward ---------------- */
// what a card looks like: [picture, title, text, colour class]
function frCardParts(run, c) {
  if (c.k === 'bag') return [itemIcon(FR_IT[c.it], 78), c.n > 1 ? t('frTimes', c.n, itemName(FR_IT[c.it])) : itemName(FR_IT[c.it]), t('frC')[c.it]];
  if (c.k === 'money') return [frCoin(), frCash(c.n), ''];
  if (c.k === 'charm') return [frCharmPic(c.c, 78), frCharmName(c.c), t('frCharm')[c.c]];
  if (c.k === 'held') return [itemIcon(c.i, 78), itemName(c.i), frItemText(c.i)];
  if (c.k === 'boon') { const x = frBoonInfo(run, c.id); return [frOrb(x), x.ti, x.sub]; }
  return [frTm(run, c.mv), moveName(c.mv), ''];
}
// a TM is a disc in the colour of its move's type, as in the games: a hole, a clear middle, fine grooves, and light that
// breaks into colours in two wedges across from each other
const FR_DISCS = new Map();
function frDisc(ty, n) {
  const key = `${ty}.${n}`;
  if (FR_DISCS.has(key)) return FR_DISCS.get(key);
  const cv = frCanvas(n, n), g = cv.getContext('2d'), c = frRgb(TCOL[ty] || TCOL[0]), mid = n / 2, to = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), W = [255, 255, 255], K = [22, 18, 40];
  const RAIN = [[255, 120, 150], [255, 210, 110], [170, 255, 170], [120, 220, 255], [190, 150, 255]];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x + 0.5 - mid, dy = y + 0.5 - mid, r = Math.sqrt(dx * dx + dy * dy) / mid, dith = (FR_BAYER[(x & 3) + ((y & 3) << 2)] - 0.5) * 0.12;
    if (r > 1 || r < 0.14) continue;
    let o = to(c, K, 0.1 + (dy > 0 ? 0.08 : 0));
    if (r > 0.36) {
      // the angle to the light, the same on both sides of the disc
      const a = Math.abs((((Math.atan2(dy, dx) + 2.2) % Math.PI) + Math.PI) % Math.PI - Math.PI / 2) / (Math.PI / 2), u = 1 - a + dith;
      if (Math.floor(r * mid) % 3 === 0) o = to(o, K, 0.12);
      if (u > 0.4) o = to(o, W, 0.2);
      if (u > 0.6) o = to(o, RAIN[Math.min(4, Math.floor(((r - 0.36) / 0.6) * 5))], 0.5);
      if (u > 0.82) o = to(o, W, 0.82);
      if (r > 0.9) o = to(c, W, 0.35);
    } else o = r > 0.31 ? to(c, K, 0.45) : to(to(c, W, 0.72), W, dy < 0 ? 0.4 : 0);
    if (r > 1 - 1.7 / mid || r < 0.14 + 1.3 / mid) o = K;
    g.fillStyle = `rgb(${o.map(Math.round).join()})`;
    g.fillRect(x, y, 1, 1);
  }
  FR_DISCS.set(key, cv.toDataURL());
  return FR_DISCS.get(key);
}
const frTm = (run, mv, cls = '') => `<span class="frtm ${cls}" style="background-image:url(${frDisc(frMove(frRegion(run.r), mv).type || 0, cls === 'big' ? 52 : 36)})"></span>`;
// every item has a line of its own; what it does shows in battle
const frItemText = (id) => t('frIt')[id] || '';
const frCardHtml = (run, c, i) => { const [ic, ti] = frCardParts(run, c); return frThing(`data-act="frcard" data-i="${i}"`, '', ic, ti); };
// what you just picked up: its name and its line slide over the page
// Messages come down from the top edge, over the title and the money, so they never cover what you can touch. When
// there are several, each stays for at least a moment and the next one waits; a tap sends it away.
function frPickup(v, ti, tx) {
  const q = v.el.frMsgs || (v.el.frMsgs = []);
  if (q.length > 3) q.splice(1, q.length - 3);
  q.push([ti, tx]);
  if (q.length === 1) frMsgNext(v); else if (v.el.frHurry) v.el.frHurry();
}
async function frMsgNext(v) {
  const q = v.el.frMsgs, [ti, tx] = q[0], el = document.createElement('div'), move = motionOK();
  el.className = 'frpickup';
  el.setAttribute('role', 'status');
  el.innerHTML = `${ti ? `<b>${esc(ti)}</b>` : ''}${tx ? `<span>${esc(tx)}</span>` : ''}`;
  v.el.appendChild(el);
  const t0 = performance.now(), least = 1000;
  await new Promise((done) => {
    let id = setTimeout(done, ti ? 2300 : 2600);
    v.el.frHurry = () => { clearTimeout(id); id = setTimeout(done, Math.max(0, least - (performance.now() - t0))); };
    el.addEventListener('click', done, { once: true });
    if (move) el.animate([{ transform: 'translateY(-100%)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1.15)' });
    if (q.length > 1) v.el.frHurry();
  });
  v.el.frHurry = null;
  if (move && el.isConnected) await el.animate([{ transform: 'none' }, { transform: 'translateY(-100%)' }], { duration: 190, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
  el.remove();
  q.shift();
  if (q.length && v.el.isConnected) frMsgNext(v); else q.length = 0;
}
// cards come in one after the other, and the new levels count up
function frDeal(v) {
  if (!motionOK()) return;
  v.sc.querySelectorAll('.frthings>*, .frhand>*').forEach((el, i) => el.animate([{ translate: '0 -60px', opacity: 0 }, { translate: '0 0', opacity: 1, offset: 0.6 }, { translate: '0 -9px', offset: 0.78 }, { translate: '0 0' }], { duration: 480, delay: 120 + i * 90, easing: 'ease-in', fill: 'backwards' }));
  v.sc.querySelectorAll('.frmate .up').forEach((el) => {
    const a = +el.dataset.from, z = +el.dataset.to, t0 = performance.now() + 250;
    const tick = (now) => { const k = Math.max(0, Math.min(1, (now - t0) / 600)); el.textContent = Math.round(a + (z - a) * k); if (k < 1 && el.isConnected) requestAnimationFrame(tick); };
    el.textContent = a;
    requestAnimationFrame(tick);
  });
  const joy = v.sc.querySelector('.cheer');
  if (joy) joy.animate([{ translate: '0 0' }, { translate: '0 -30px', easing: 'ease-in' }, { translate: '0 0' }], { duration: 340, iterations: 2, easing: 'ease-out' });
  const gem = v.sc.querySelector('.frmedal');
  if (gem) gem.animate([{ transform: 'translateX(-50%) scale(.2) rotate(-50deg)', opacity: 0 }, { transform: 'translateX(-50%) scale(1.2) rotate(8deg)', opacity: 1, offset: 0.7 }, { transform: 'translateX(-50%)' }], { duration: 620, easing: 'ease-out' });
}
// after taking a card: a held item or a TM asks at once who gets it; closing that leaves it in the bag
function frAfterCard(v, run, c) {
  frGo(v, run);
  const again = () => frShow(v);
  if (c.k === 'boon') frFirstOrb(v);
  else if (c.k === 'held') setTimeout(() => frGiveSheet(v, c.i, again), 260);
  else if (c.k === 'tm') setTimeout(() => frTeachSheet(v, c.mv, again), 260);
  else if (c.k !== 'money') { const p = frCardParts(run, c); frPickup(v, p[1], p[2]); }
}
function frAfterView(v, run) {
  const w = run.after, R = frRegion(run.r), c = run.catch, st = v.state;
  const fresh = st.shown !== (st.shown = `${run.floor}.${run.node}.${run.map.bi}.${run.phase}.${w ? 1 : 0}`);
  const mem = (u) => monName(frMem(run, u).pid), b = w && w.badge ? frBoss(R, w.badge.b) : null, foeB = run.node === -2 || (w && w.kind === 'boss') ? frBoss(R, run.map.boss[run.map.bi]) : null;
  // of all that happened only what changes the team is told; the new levels count up on it
  const news = w ? [...(w.fell || []).map(([pid]) => t('frFell', monName(pid))), ...(w.hatched || []).filter((u) => frMem(run, u)).map((u) => t('frHatched', mem(u))), ...(w.learned || []).filter(([u]) => frMem(run, u)).map(([u, id]) => t('frLearnedMv', mem(u), moveName(id)))] : [];
  const base = { bg: foeB ? frArena(frHallOf(foeB)) : c && c.legend ? frDusk() : frRoom(run).k === 'secret' ? frVault() : frField(run, { duel: c ? 1 : 0 }), dark: foeB ? frHallDark(frHallOf(foeB)) : (c && c.legend) || frRoom(run).k === 'secret' || frLate(run), line: w ? { ups: new Map(w.lv.map(([u, x, z]) => [u, [x, z]])) } : c ? {} : null }, told = news.length ? `<span class="frnews"><br>${news.map(esc).join('<br>')}</span>` : '';
  if (c && c.friend) {
    // it wants to come: one Friend Ball, as often as it takes
    const q = frRoom(run).meet, told = ['gift', 'gifted', 'cursed'].includes(q.tw) ? '' : frMeetTold(run, q);
    frStage(v, run, { ...base, cls: 'foe catch meet', sh: `${esc(c.tries ? t('frMeetMiss') : t('frMeetT', monName(c.pid)))}${told && !c.tries ? ` ${esc(told)}` : ''}${c.shiny ? `<i class="frshy">${ICON.shiny}</i>` : ''}${news.length ? `<span class="frnews"><br>${news.map(esc).join('<br>')}</span>` : ''}`,
      in: `<span class="fropp" id="frtarget">${frArt(c.pid, c.shiny)}</span><span class="frsay" aria-live="polite"></span><div class="frballs one"><button data-act="frball" data-k="friend" data-haptic aria-label="${esc(itemName(FR_FRIEND))}">${itemIcon(FR_FRIEND, 84)}</button></div>`, line: base.line || {}, exit: ['frleave', t('frLeaveIt')] });
  } else if (c) {
    const balls = Object.keys(FR_BALL).filter((k) => frHas(run, k));
    frStage(v, run, { ...base, cls: 'foe catch', t: monName(c.pid), sh: `Lv. ${c.lv}${c.shiny ? `<i class="frshy">${ICON.shiny}</i>` : ''}${told}`,
      in: `<span class="fropp" id="frtarget">${frArt(c.pid, c.shiny)}</span><span class="frsay" aria-live="polite"></span><div class="frballs">${balls.map((k) => `<button data-act="frball" data-k="${k}" data-haptic aria-label="${esc(`${itemName(FR_IT[k])}, ${run.bag[k]}`)}">${itemIcon(FR_IT[k], 64)}<b>${run.bag[k]}</b></button>`).join('') || `<p>${esc(t('frNoBalls'))}</p>`}</div>`,
      exit: ['frleave', t(w ? 'frLeaveIt' : 'frRun')], main: w ? null : ['frtofight', t('frBattle')] });
  } else {
    const cost = frRerollCost(run), blind = run.sign === 'blind';
    frStage(v, run, { ...base, cls: `loot${run.cards && blind ? ' blind' : ''}`, t: w ? t('frVictory') : frRoom(run).k === 'secret' ? frKindName('secret') : t('frPickReward'), sh: w ? [b ? esc(t('frBadgeGot', foeName(b))) : '', w.money ? `<b class="frcash">+${esc(frCash(w.money))}</b>` : ''].filter(Boolean).join('<br>') + told : '',
      in: `${b ? `<span class="frmedal">${frPicI(`b${w.badge.t || 1}`, 3)}</span>` : w && frAlive(run)[0] ? `<span class="fropp cheer">${frArt(frAlive(run)[0].pid, frAlive(run)[0].shiny)}</span>` : ''}${w && w.drop ? `<span class="frdrop">${w.drop.k === 'money' ? frCoin() : itemIcon(FR_IT[w.drop.it], 66)}<b>${esc(w.drop.k === 'money' ? `+${frCash(w.drop.n)}` : itemName(FR_IT[w.drop.it]))}</b></span>` : ''}${!run.cards ? '' : blind ? frHand(run.cards.length) : frThings(run.cards.map((x, i) => frCardHtml(run, x, i)))}`,
      mid: run.cards ? `<button class="frexit frreroll" data-act="frreroll" aria-label="${esc(t('frReroll', frCash(cost)))}"${run.money >= cost ? '' : ' disabled'}>${FR_AGAIN}${esc(frCash(cost))}</button>` : '', main: run.cards ? null : ['frnext', t('frNext')] });
  }
  if (fresh) frDeal(v);
  // a badge is a moment of its own; else you hear who has learned something
  if (fresh && b) sfx('badge'); else if (fresh && w && w.lv.length) sfx('level', { delay: 0.25 });
  // nothing to choose and nothing to read: back to the map after a moment, or with a tap
  if (w && !c && !run.cards && !news.length) {
    const at = run.after, on = () => { const r = frRun(); if (!v.el.isConnected || st.phase !== 'setup' || run.after !== at || !r || r.phase !== 'after' || !v.sc.querySelector('[data-act=frnext]')) return; v.acts.frnext(); };
    v.sc.querySelector('.frstage').addEventListener('click', (e) => { if (!e.target.closest('button')) on(); });
    if (fresh && !w.lv.length) setTimeout(on, w.drop || w.money ? 2300 : 1300);
  }
  Object.assign(v.acts, {
    frcard: (b) => { const x = run.cards && run.cards[+b.dataset.i]; if (!x) return; frTakeCard(run, x); sfx('found'); frAfterNext(run); frAfterCard(v, run, x); },
    frreroll: () => { if (!frReroll(run)) return; frSave(run); sfx('open'); renderInPlace(v); frDeal(v); },
    frnext: () => { st.ups = w && w.lv.length ? new Map(w.lv.map(([u, x, z]) => [u, [x, z]])) : null; frAfterNext(run); sfx('tap'); frGo(v, run); },
    frball: (b) => frThrowFx(v, run, b.dataset.k),
    frleave: () => { if (st.throwing) return; frAfterNext(run); sfx('tap'); frGo(v, run); },
    frtofight: () => { if (st.throwing) return; run.catch = null; run.phase = 'foe'; frGo(v, run); },
  });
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
  const sc = v.sc.querySelector('.frstage'), mon = v.sc.querySelector('#frtarget .art') || v.sc.querySelector('#frtarget'), say = v.sc.querySelector('.frsay'), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  v.sc.querySelectorAll('.frballs button, .fract button').forEach((x) => { x.disabled = true; });
  if (motionOK() && sc) {
    const W = sc.offsetWidth, H = sc.offsetHeight, ball = document.createElement('span');
    ball.className = 'frthrown';
    ball.innerHTML = itemIcon(k === 'friend' ? FR_FRIEND : FR_IT[k], 40);
    sc.appendChild(ball);
    const box = sc.getBoundingClientRect(), at = mon.getBoundingClientRect(), x = at.left - box.left + at.width / 2 - 20, top = at.top - box.top + at.height * 0.3, floor = at.bottom - box.top - 36, an = (el, fr, ms, o) => el.animate(fr, { duration: ms, fill: 'forwards', easing: 'ease-in-out', ...o }).finished.catch(() => {});
    sfx('throw', { pan: 0 });
    await an(ball, [{ transform: `translate(${W / 2 - 20}px,${H - 150}px) rotate(0)` }, { transform: `translate(${x * 0.72}px,${top - 70}px) rotate(380deg)`, offset: 0.55 }, { transform: `translate(${x}px,${top}px) rotate(720deg)` }], 520, { easing: 'linear' });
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
      sfx('found');
      ball.classList.add('held');
      an(ball, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.7)' }, { filter: 'brightness(.8)' }], 420);
    } else {
      sfx('open', { pan: 0 });
      ball.remove();
      await an(mon, [{ transform: 'scale(.1)', filter: 'brightness(3) saturate(0)', opacity: 0 }, { transform: 'scale(1.08)', filter: 'brightness(1.3)', opacity: 1, offset: 0.7 }, { transform: 'none', filter: 'brightness(1)', opacity: 1 }], 380);
      if (res.fled) await an(mon, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(150px)', opacity: 0 }], 420, { easing: 'ease-in' });
    }
  }
  if (say) { say.textContent = res.ok ? t(c.friend ? 'frMeetIn' : 'frGotcha', monName(c.pid)) : res.fled ? t('frRanAway', monName(c.pid)) : t('frMiss')[res.shakes]; say.classList.add('on'); }
  await sleep(res.ok ? 1500 : res.fled ? 1200 : 900);
  st.throwing = false;
  if (!v.el.isConnected || st.phase !== 'setup') return;
  if (!res.ok && !res.fled) return renderInPlace(v);
  // what came along with it shows only now
  const q = c.friend && res.ok ? frRoom(run).meet : null, more = q && ['gift', 'gifted', 'cursed'].includes(q.tw) ? frMeetTold(run, q) : '';
  frAfterNext(run);
  frGo(v, run);
  if (more) frPickup(v, '', more);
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
  v.el.classList.add('frstay');
  v.sc.innerHTML = `<div class="lt frmvh"><h2>${esc(monName(m.pid))}</h2>${spr(m.pid, 80, m.shiny)}</div>
    <h3 class="sh">${esc(t('frMoveNew'))}</h3><div class="list frnew">${frMoveRow(run, q.mv)}</div>
    <h3 class="sh">${esc(t('frMoveOld'))}</h3><div class="list">${m.m.map((id, i) => frMoveRow(run, id, `data-act="frforget" data-i="${i}"`, 'button')).join('')}</div>
    <div class="pad frgo"><button class="btn sec" data-act="frnomove">${esc(t('frMoveNo', moveName(q.mv)))}</button></div>`;
  Object.assign(v.acts, {
    frforget: (b) => { const old = m.m[+b.dataset.i]; m.m[+b.dataset.i] = q.mv; run.queue.shift(); sfx('found'); frPickup(v, '', t('frLearned', monName(m.pid), moveName(q.mv), moveName(old))); frGo(v, run); },
    frnomove: () => { run.queue.shift(); sfx('tap'); frGo(v, run); },
    frbag: () => frBagSheet(v),
  });
}
function frEvoView(v, run, q, m) {
  const st = v.state, one = q.to.length === 1, from = m.pid, sure = q.sure;
  let to = one ? q.to[0] : 0;
  frStage(v, null, { bg: frDusk(), dark: true, cls: 'evo', back: 'none', t: monName(from), s: t(q.morph ? 'frMorphT' : 'frEvoT', monName(from)),
    in: `<span class="frevo" id="frevo">${frArt(from, m.shiny)}</span>`,
    low: one ? '' : `<div class="frpicks2">${q.to.map((pid) => `<button data-act="frevopick" data-to="${pid}">${spr(pid, 72, m.shiny)}<b>${esc(monName(pid))}</b></button>`).join('')}</div>`,
    exit: sure ? null : ['frevono', t('frEvoNo')], main: one ? ['frevogo', t(q.morph ? 'frMorphGo' : 'frEvoGo')] : null });
  const go = async () => {
    if (st.evolving || !to) return;
    st.evolving = true;
    sndInit();
    run.queue.shift();
    run.learned = [];
    if (q.morph) frMorph(run, m, to); else frEvolve(run, m, to);
    frSave(run); // done before the show, so nothing is lost when the app closes
    v.sc.querySelectorAll('.fract button, .frpicks2 button').forEach((b) => { b.disabled = true; });
    const box = v.sc.querySelector('#frevo'), say = v.sc.querySelector('.frtop p');
    if (motionOK()) {
      box.insertAdjacentHTML('beforeend', `<span class="frevo2">${frArt(to, m.shiny)}</span>`);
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
      sfx('level');
      await z.animate([{ filter: white }, { filter: 'brightness(2.5)', offset: 0.4 }, { filter: 'brightness(1)' }], { duration: 700 }).finished.catch(() => {});
    } else box.innerHTML = art(to, m.shiny);
    bCry(v, to);
    if (say) say.textContent = t(q.morph ? 'frMorphDone' : 'frEvoDone', monName(from), monName(to));
    const name = v.sc.querySelector('.frtop h2');
    if (name) name.textContent = monName(to);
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
// The team is full: whoever you touch makes room and goes into the box, or the new one does.
function frFullView(v, run, q) {
  const n = q.mon, end = (snd) => { run.queue.shift(); sfx(snd, { pan: 0 }); frGo(v, run); };
  frStage(v, run, { bg: frField(run), dark: frLate(run), cls: 'full', back: 'none', t: n.egg ? t('frEgg') : monName(n.pid), sh: `${n.egg ? '' : `Lv. ${n.lv} ${frPillsOf(run, n)}`}${esc(t('frFullT'))}`, in: `<span class="fropp">${n.egg ? `<span class="frbigegg">${FR_EGG}</span>` : frArt(n.pid, n.shiny)}</span>`, line: { act: 'frout', call: 1 }, exit: ['frnofull', t('frBoxIn')] });
  Object.assign(v.acts, {
    frout: (b) => {
      const at = run.party.findIndex((m) => m.u === +b.dataset.u);
      if (at < 0) return;
      frBoxed(run).push(run.party[at]);
      run.party[at] = n;
      frPickup(v, '', t('frJoined', frName(n)));
      end('open');
    },
    frnofull: () => { frBoxed(run).push(n); frPickup(v, '', t('frBoxed', frName(n))); end('recall'); },
  });
}

/* ---------------- rooms without a battle ---------------- */
const frRoom = (run) => run.map.nodes[run.node] || {};
// A Pokémon in a scene, as large as it really is: a Pichu is small beside a trash bin, an Onix towers over you.
const frSize = (pid) => Math.min(1, Math.max(0.42, 0.62 * ((MON.get(pid) || { h: 10 }).h / 10) ** 0.36));
const frArt = (pid, shiny) => art(pid, shiny).replace('style="', `style="--z:${frSize(pid).toFixed(2)};`);
const frLeaveRoom = (v, run) => { frToMap(run); sfx('tap'); frGo(v, run); };
function frCenterView(v, run) {
  const n = frRoom(run), was = new Map(run.party.map((m) => [m.u, m.hp]));
  const draw = (healed) => frStage(v, run, {
    bg: frHall(), cls: 'hall', t: t('frCenterT'),
    in: `<span class="frnurse">${art(113)}</span>${frBubble(esc(healed ? t('frHealed') : t('frCenterQ')), 'nurse')}<span class="frtray">${run.party.filter((m) => !m.egg).map(() => itemIcon(FR_IT.ball, 28)).join('')}</span><button class="frpc" data-act="frpc" aria-label="${esc(t('frBox'))}" data-haptic>${frPicI('pc', 2)}</button>`,
    line: { free: 1 }, exit: t('frLeaveEv'), main: healed ? null : ['frheal', t('frUseCenter')],
  });
  draw(!!n.done);
  Object.assign(v.acts, {
    frleave: () => frLeaveRoom(v, run),
    frpc: () => { v.state.box = 1; v.state.pick = 0; sfx('open', { pan: 0 }); frShow(v); },
    frheal: () => {
      if (n.done) return;
      frHeal(run);
      frCount('nurse');
      if (run.charms.includes('card') && !n.again) n.again = 1; else n.done = 1;
      frSave(run);
      draw(true);
      sndInit();
      sfx('heal', { pan: 0 });
      if (!motionOK()) return;
      v.sc.querySelectorAll('.frtray .iti').forEach((el, i) => el.animate([{ filter: 'brightness(1)', transform: 'translateY(-26px)', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.3 }, { filter: 'brightness(1.9)', offset: 0.6 }, { filter: 'brightness(1)' }], { duration: 900, delay: i * 110, fill: 'backwards' }));
      v.sc.querySelectorAll('.frmate[data-u]').forEach((el) => { const bar = el.querySelector('.frhp i'), hp = was.get(+el.dataset.u); if (bar) bar.animate([{ width: `${hp * 100}%` }, { width: bar.style.width }], { duration: 900, delay: 350, easing: 'ease-out', fill: 'backwards' }); });
    },
  });
}
function frMartView(v, run) {
  const shop = frRoom(run).shop || [], st = v.state, key = `${run.floor}.${run.node}`;
  if (st.martKey !== key) { st.martKey = key; st.good = -1; }
  const list = shop.map((x, i) => ({
    i, n: x.n, p: !x.n ? '' : x.free ? t('frFree') : frNum(x.p), kind: x.k in FR_BALL ? 0 : x.k === 'tm' ? 2 : x.k === 'held' ? 3 : 1,
    ic: x.k === 'tm' ? frTm(run, x.mv) : itemIcon(x.k === 'held' ? x.i : FR_IT[x.k], 44), ti: x.k === 'tm' ? moveName(x.mv) : itemName(x.k === 'held' ? x.i : FR_IT[x.k]),
    tx: x.k === 'tm' ? '' : x.k === 'held' ? frItemText(x.i) : t('frC')[x.k],
  })), x = list[st.good];
  // the shopkeeper says what the thing in your hand is
  frStage(v, run, {
    bg: frStore(), dark: true, cls: 'mart', t: t('frMartT'),
    in: frBoards([0, 1, 2, 3].map((k) => ({ t: t('frShelfN')[k], l: list.filter((y) => y.kind === k) })), st.good),
    low: `<div class="frkeep">${frBubble(x ? `<b>${esc(x.ti)}</b>${x.tx ? `<span>${esc(x.tx)}</span>` : ''}` : esc(t('frMartHi')), 'keep')}<span>${art(352)}</span></div>`,
    exit: t('frLeaveEv'), main: x ? ['frbuy', x.n ? (shop[st.good].free ? t('frTake') : t('frBuy', frCash(shop[st.good].p))) : t('frSold'), !x.n || run.money < frCost(shop[st.good])] : null,
  });
  Object.assign(v.acts, {
    frgood: (b) => { st.good = +b.dataset.i === st.good ? -1 : +b.dataset.i; sfx('tap'); renderInPlace(v); },
    frbuy: () => {
      const y = shop[st.good];
      if (!y || !frBuy(run, y)) return;
      frSave(run);
      sfx('found');
      renderInPlace(v);
      const back = () => renderInPlace(v);
      if (y.k === 'held') frGiveSheet(v, y.i, back); else if (y.k === 'tm') frTeachSheet(v, y.mv, back);
    },
    frleave: () => frLeaveRoom(v, run),
  });
}
function frEventView(v, run) {
  const ev = frRoom(run).ev, k = ev.k, E = t('frEv')[k], X = t('frEvR'), got = k === 'trade' && ev.done ? frMem(run, ev.got) : null;
  const won = k === 'gamble' && ev.won != null ? (ev.won ? X.win : X.lose)(frCash(ev.bet)) : '';
  const said = !ev.done ? won || E[1] : k === 'trade' ? (got ? X.trade(monName(ev.gave), monName(got.pid)) : '') : k === 'shrine' ? (ev.good ? X.good : X.bad) : k === 'gamble' ? won : k === 'tutor' ? ev.res || '' : X.spring;
  const o = { bg: frField(run), dark: frLate(run), t: E[0], s: said, exit: ev.done ? null : t('frLeaveEv'), main: ev.done ? ['frleave', t('frNext')] : ['frdo', E[2]] };
  // things in the grass are picked up by touching them
  if (k === 'item') Object.assign(o, { main: null, in: frThing('data-act="frdo"', 'low', itemIcon(FR_IT.ball, 64), '', '') });
  if (k === 'egg') Object.assign(o, { main: null, in: frThing('data-act="frdo"', 'low egg', FR_EGG) });
  if (k === 'gamble') Object.assign(o, { main: ev.done ? o.main : null, in: frThing(`data-act="frdo"${ev.done || run.money < ev.bet ? ' disabled' : ''}`, 'coin', '<i class="frcoin">₽</i>', ev.done ? '' : frCash(ev.bet)) });
  if (k === 'spring') Object.assign(o, { bg: frPool(run), cls: 'pool', line: {} });
  if (k === 'trade') Object.assign(o, { cls: 'foe', bg: frField(run, { duel: 1 }), in: `<span class="fropp">${got ? frArt(got.pid, got.shiny) : frArt(ev.mon.pid)}</span>` });
  if (k === 'tutor') Object.assign(o, { in: `<span class="frdisc">${frTm(run, ev.mv, 'big')}</span>`, low: ev.done ? '' : `<p class="frmvn">${esc(moveName(ev.mv))}</p>` });
  if (k === 'shrine') Object.assign(o, { bg: frShrineBg(), dark: true, line: {}, main: ev.done && ev.good && run.cards ? ['frshrine', t('frTakeReward')] : o.main });
  if (k === 'legend') Object.assign(o, { bg: frDusk(), dark: true, cls: 'legend', in: `<span class="frshade">${frArt(ev.foe.team[0].pid)}</span>` });
  frStage(v, run, o);
  const done = (snd) => { frSave(run); sfx(snd); renderInPlace(v); const p = v.sc.querySelector('.frtop p'); if (motionOK() && p) p.animate([{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300 }); };
  Object.assign(v.acts, {
    frleave: () => { if (!v.state.flip) frLeaveRoom(v, run); },
    frshrine: () => { run.phase = 'reward'; frGo(v, run); },
    frdo: async () => {
      sndInit();
      if (ev.k === 'legend') { frRoom(run).foe = ev.foe; run.phase = 'foe'; sfx('start'); return frGo(v, run); }
      if (ev.k === 'tutor') return frTeachSheet(v, ev.mv, (ok, text) => { if (ok) { ev.done = 1; ev.res = text; done('found'); } }, true);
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
        if (v.el.isConnected && v.state.phase === 'setup') done(ev.won ? 'found' : 'curse');
        return;
      }
      frEventGo(run, ev);
      if (ev.k === 'item' || ev.k === 'egg') { sfx('found'); frLeaveRoom(v, run); return ev.k === 'egg' ? frPickup(v, t('frEgg'), X.egg) : frPickup(v, ev.n > 1 ? t('frTimes', ev.n, itemName(FR_IT[ev.it])) : itemName(FR_IT[ev.it]), t('frC')[ev.it]); }
      done(ev.k === 'spring' ? 'heal' : ev.k === 'shrine' && !ev.good ? 'curse' : 'found');
    },
  });
}
/* ---------------- the end of a run ---------------- */
function frEndView(v, run) {
  const R = frRegion(run.r), won = run.phase === 'won', e = run.end || {}, b = e.b ? frBoss(R, e.b) : null, meta = frMeta(), team = run.party.filter((m) => !m.egg);
  const who = e.quit ? t('frGaveUp') : e.sac ? t('frSacAll') : won ? '' : t('frBeatenBy', b ? foeName(b) : e.wild ? monName(e.wild) : t('frTrainers')[e.cls]), lost = run.lost || [];
  if (won) frStage(v, null, { bg: frGold(), dark: true, cls: 'won', t: t('frChampT', frRegName(R)), s: run.rank < FR_RANK_LV.length - 1 ? t('frUnlocked', frRankName(run.rank + 1)) : frRankName(run.rank), in: `${frReveal(run.opened)}<div class="frteamw n${team.length}">${team.map((m) => `<span class="frhofm">${frArt(m.pid, m.shiny)}</span>`).join('')}</div>`, main: ['fragain', t('frAgain')] });
  else {
    // the tower with every floor you beat lit up, and whoever stopped you in front of it
    const tower = Array.from({ length: FR_FLOORS }, (_, i) => FR_FLOORS - 1 - i).map((i) => `<i class="${i < e.floor ? 'on' : i === e.floor ? 'at' : ''}" style="${run.badges[i] ? tvars(run.badges[i].t || 0) : ''};--w:${100 - i * 7}%">${i === FR_FLOORS - 1 ? FR_CROWN : i + 1}</i>`).join('');
    frStage(v, null, { bg: frDusk(), dark: true, cls: 'over', t: who, s: `${frFloorName(run, e.floor)}, ${frRegName(R)}${e.best ? `. ${t('frNewBest')}!` : ''}`,
      in: `${frReveal(run.opened)}<div class="frtower" aria-hidden="true">${tower}</div><span class="frfoeo">${b ? frFull(run, b) : e.wild ? art(e.wild) : ''}</span>`,
      low: `<div class="frline lost">${[...run.party.filter((m) => !m.egg), ...lost].slice(0, 12).map((m) => `<span class="frmate down">${spr(m.pid, 50, m.shiny)}</span>`).join('')}</div>`, main: ['fragain', t('frAgain')] });
  }
  if (won && motionOK()) v.sc.querySelectorAll('.frhofm').forEach((el, i) => el.animate([{ transform: 'translateY(18px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 150 + i * 140, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' }));
  const home = () => { store.set('fr.region', run.r); if (won && run.rank < FR_RANK_LV.length - 1 && meta.rank > run.rank) store.set('fr.rank', run.rank + 1); store.set('fr.run', null); };
  v.acts.fragain = () => { home(); sfx('tap'); frShow(v); };
}

/* ---------------- sheets: a Pokémon, the bag, who gets something ---------------- */
// the party to choose from; ok(m) says who can be chosen, sub(m) an extra line
function frPickMon(run, title, ok, cb, opt = {}) {
  openSheet(title, `${opt.top || ''}<div class="list">${run.party.map((m) => frMonRow(run, m, `data-u="${m.u}"${ok(m) ? '' : ' disabled'}`, opt.sub && !m.egg ? opt.sub(m) : '')).join('')}</div>`, (e) => {
    const b = e.target.closest('[data-u]');
    if (!b || b.disabled) return;
    if (!opt.stay) closeSheet();
    cb(frMem(run, +b.dataset.u));
  });
}
const frMonRow = (run, m, attr, sub = '') => `<button class="lrow frsheetmon" ${attr}>${m.egg ? `<span class="fregg sm">${FR_EGG}</span>` : spr(m.pid, 48, m.shiny)}<span class="grow"><b>${esc(frName(m))}${m.egg ? '' : ` <span class="frl">Lv. ${m.lv}</span>`}</b>${m.egg ? '' : frHpBar(m.hp)}</span>${sub}</button>`;
// give a held item from the bag; back() redraws the page behind
function frGiveSheet(v, i, back) {
  const run = frRun();
  if (!run || !run.held.includes(i)) return;
  frPickMon(run, itemName(i), (m) => !m.egg, (m) => { frHold(run, m, i); frSave(run); sfx('found'); toast(t('frGave', monName(m.pid), itemName(i))); back(); }, { top: `<p class="note bnote">${esc(frItemText(i))}</p>`, sub: (m) => (m.i ? itemIcon(m.i, 30) : '') });
}
// teach a TM from the bag, or a tutor's move (free); back(true, text) when it was learned
function frTeachSheet(v, mv, back, tutor) {
  const run = frRun();
  if (!run || (!tutor && !run.tms.includes(mv))) return;
  const done = (m, text) => { if (!tutor) run.tms.splice(run.tms.indexOf(mv), 1); frSave(run); sfx('found'); toast(text, 2200); back(true, text); };
  frPickMon(run, t('frWho'), (m) => frCanTm(run, m, mv), (m) => {
    if (m.m.length < 4) { m.m.push(mv); return done(m, t('frLearnedMv', monName(m.pid), moveName(mv))); }
    setTimeout(() => openSheet(moveName(mv), `<div class="list frnew">${frMoveRow(run, mv)}</div><h3 class="sh">${esc(t('frMoveOld'))}</h3><div class="list">${m.m.map((id, i) => frMoveRow(run, id, `data-i="${i}"`, 'button')).join('')}</div>`, (e) => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      closeSheet();
      const old = m.m[+b.dataset.i];
      m.m[+b.dataset.i] = mv;
      done(m, t('frLearned', monName(m.pid), moveName(mv), moveName(old)));
    }), 270);
  }, { top: `<div class="list frnew">${frMoveRow(run, mv)}</div><p class="frgap"></p>` });
}
const FR_MED = ['potion', 'super', 'hyper', 'max', 'candy'];
// after an item: the page behind shows it; a new move or an evolution takes over the page
function frUsed(v, run, m, k) {
  frSave(run);
  sfx(k === 'candy' ? 'level' : 'heal', { pan: 0 });
  toast(k === 'candy' ? t('frGrew', monName(m.pid), m.lv) : t('frHealedMon', monName(m.pid)));
  if (run.queue.length) { closeSheet(); frShow(v); return true; }
  renderInPlace(v);
  return false;
}
function frBagSheet(v) {
  const run = frRun();
  if (!run) return;
  const back = () => renderInPlace(v), R = frRegion(run.r), X = t('frC');
  const list = [
    ...[...new Set(run.orbs)].map((id) => { const x = frBoonInfo(run, id); return { g: 0, ic: frOrb(x, 'sm'), n: run.orbs.filter((y) => y === id).length, ti: x.ti, tx: x.sub, act: t('frGiveIt'), go: () => frOrbSheet(v, id, back) }; }),
    ...Object.keys(FR_BALL).filter((k) => frHas(run, k)).map((k) => ({ g: 1, ic: itemIcon(FR_IT[k], 44), n: run.bag[k], ti: itemName(FR_IT[k]), tx: X[k] })),
    ...FR_MED.filter((k) => frHas(run, k)).map((k) => ({ g: 2, ic: itemIcon(FR_IT[k], 44), n: run.bag[k], ti: itemName(FR_IT[k]), tx: X[k], act: t('frUse'), off: !run.party.some((m) => frUsable(m, k)), go: () => frUseSheet(v, k) })),
    ...run.tms.map((id) => ({ g: 3, ic: frTm(run, id), n: 1, ti: moveName(id), act: t('frTeach'), go: () => frTeachSheet(v, id, back) })),
    ...run.held.map((id) => ({ g: 4, ic: itemIcon(id, 44), n: 1, ti: itemName(id), tx: frItemText(id), act: t('frGiveIt'), go: () => frGiveSheet(v, id, back) })),
    ...run.charms.map((c) => ({ g: 5, ic: frCharmPic(c, 44), n: 1, ti: frCharmName(c), tx: t('frCharm')[c] })),
  ].map((x, i) => ({ ...x, i }));
  const names = [t('frOrbsN'), ...t('frShelfN'), t('frCharmsN')], info = (x) => `<div class="frgoodi"><span><b>${esc(x.ti)}</b>${x.tx ? `<small>${esc(x.tx)}</small>` : ''}</span>${x.act ? `<button class="btn" data-go="1"${x.off ? ' disabled' : ''}>${esc(x.act)}</button>` : ''}</div>`;
  let on = -1;
  openSheet(t('frBag'), `<div class="frbagin">${list.length ? frBoards(names.map((n, g) => ({ t: n, l: list.filter((x) => x.g === g) }))) : `<p class="note bnote">${esc(t('frBagEmpty'))}</p>`}</div><div class="frpicked"></div><div class="frbagf"><button class="frsnd" data-snd="1" aria-pressed="${sndOn()}" aria-label="${esc(t('bSoundBtn'))}">${sndOn() ? SPK_ON : SPK_OFF}</button>${run.phase === 'map' ? `<button class="linkbtn frquit" data-quit="1">${esc(t('frAbandon'))}</button>` : ''}</div>`, (e) => {
    const g = e.target.closest('.frgood'), b = e.target.closest('[data-go]'), snd = e.target.closest('[data-snd]');
    if (e.target.closest('[data-quit]')) return frQuit(v);
    if (snd) {
      const yes = !sndOn();
      store.set('bsound', yes);
      snd.setAttribute('aria-pressed', yes);
      snd.innerHTML = yes ? SPK_ON : SPK_OFF;
      if (yes) { sndInit(); SND.ctx && SND.ctx.resume().then(() => { sfx('toggle', { on: true }); frAmbience(v); }).catch(() => {}); } else frHush(0.3);
      return;
    }
    if (g) {
      on = +g.dataset.i;
      $('#sheetBody').querySelectorAll('.frgood').forEach((x) => x.classList.toggle('on', x === g));
      $('#sheetBody .frpicked').innerHTML = info(list[on]);
    } else if (b && !b.disabled) list[on].go();
  });
}
// use one kind of medicine, again and again while there is some left and someone who needs it
function frUseSheet(v, k) {
  const run = frRun();
  frPickMon(run, `${itemName(FR_IT[k])} ×${run.bag[k] || 0}`, (m) => frUsable(m, k), (m) => {
    if (!frUse(run, m, k)) return;
    if (frUsed(v, run, m, k)) return;
    if (frHas(run, k) && run.party.some((x) => frUsable(x, k))) frUseSheet(v, k); else closeSheet();
  }, { stay: true, sub: (m) => `<span class="frl">${Math.ceil(m.hp * frMaxHp(run, m))}/${frMaxHp(run, m)}</span>` });
}
// the stats of a Pokémon at its level, as the battle engine works them out
function frStats(run, m) {
  const s = MON.get(m.pid).stats, nat = INF.natures[m.nat] || [], hp = frMaxHp(run, m);
  const mul = frMul(m, run);
  return [hp, ...[1, 2, 3, 4, 5].map((i) => { const x = Math.floor(((2 * s[i] + (m.iv ? m.iv[i] : 15) + FR_EV / 4) * m.lv) / 100) + 5; return Math.floor(x * (nat[1] === i + 1 && nat[1] !== nat[2] ? 1.1 : nat[2] === i + 1 && nat[1] !== nat[2] ? 0.9 : 1) * (mul[BSTAT[i]] || 1)); })];
}
function frMemberSheet(v, u) {
  const run = frRun(), m = run && frMem(run, u);
  if (!m) return;
  const R = frRegion(run.r), over = run.phase === 'over' || run.phase === 'won', alive = frAlive(run), busy = run.phase === 'battle';
  if (m.egg) return openSheet(t('frEgg'), `<div class="frask"><span class="frbigegg">${FR_EGG}</span></div><p class="frsayp">${esc(t('frEggS'))}</p>`);
  const g = frGrowth(m.pid), lo = frExpAt(g, m.lv), hi = frExpAt(g, m.lv + 1), mx = frMaxHp(run, m), st = frStats(run, m);
  const med = over ? [] : FR_MED.filter((k) => frHas(run, k) && frUsable(m, k));
  const html = `<div class="frms">${spr(m.pid, 96, m.shiny)}<span class="grow"><span class="frl">Lv. ${m.lv}${m.shiny ? ` <i class="frshy">${ICON.shiny}</i>` : ''}</span>${frPillsOf(run, m)}<span class="frhl">${frHpBar(m.hp)}<small>${m.hp <= 0 ? 0 : Math.max(1, Math.ceil(m.hp * mx))}/${mx}</small></span><i class="frxp"><i style="width:${m.lv >= 100 ? 100 : Math.round(((m.exp - lo) / Math.max(1, hi - lo)) * 100)}%"></i></i></span></div>
    ${med.length ? `<div class="frquick">${med.map((k) => `<button data-use="${k}" data-haptic aria-label="${esc(itemName(FR_IT[k]))}">${itemIcon(FR_IT[k], 30)}<b>${run.bag[k]}</b></button>`).join('')}</div>` : ''}
    <div class="frmvs">${m.m.map((id) => `<span style="${tvars(frMove(R, id).type || 0)}">${esc(moveName(id))}</span>`).join('')}</div>
    <div class="frstat6">${st.map((x, i) => `<span><small>${esc(t('statsShort')[i])}</small><b>${x}</b></span>`).join('')}</div>
    <div class="list frtopgap">${(m.b || []).map((id) => { const x = frBoonInfo(run, id); return `<div class="lrow">${frOrb(x, 'sm')}<span class="grow">${esc(x.ti)}<small>${esc(x.sub)}</small></span></div>`; }).join('')}${frAbOf(m) && !(m.b || []).includes(`a${frAbOf(m)}`) ? `<div class="lrow"><span class="grow">${esc(abilName(frAbOf(m)))}</span></div>` : ''}${m.i ? `<div class="lrow">${itemIcon(m.i, 32)}<span class="grow">${esc(itemName(m.i))}</span>${over || busy ? '' : `<button class="fruse" data-off="1">${esc(t('frTakeOff'))}</button>`}</div>` : ''}</div>
    ${over || busy ? '' : `<div class="pad frgo">${m.hp > 0 && alive[0] !== m ? `<button class="btn sec" data-front="1">${esc(t('frFirst'))}</button>` : ''}</div>`}`;
  openSheet(monName(m.pid), html, (e) => {
    const b = e.target.closest('[data-use],[data-front],[data-off]');
    if (!b) return;
    if (b.dataset.use) { const k = b.dataset.use; if (frUse(run, m, k) && !frUsed(v, run, m, k)) { const y = $('#sheetBody').scrollTop; frMemberSheet(v, u); $('#sheetBody').scrollTop = y; } return; }
    if (b.dataset.off) { run.held.push(m.i); m.i = 0; frSave(run); sfx('tap'); renderInPlace(v); frMemberSheet(v, u); return; }
    closeSheet();
    run.party = [m, ...run.party.filter((x) => x !== m)];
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
