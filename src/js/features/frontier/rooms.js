/* ---------------- Battle Frontier: boons on the page, special rooms and deals ---------------- */
const FR_BIC = {
  heart: '<path d="M12 20.5S3.5 15.5 3.5 9.2A4.7 4.7 0 0112 6.7a4.7 4.7 0 018.5 2.5c0 6.3-8.5 11.3-8.5 11.3z" fill="currentColor"/>',
  sword: '<path d="M20 3.5l-1 4.7-8.3 8.3-3.2-3.2L15.8 5z" fill="currentColor"/><path d="M5.2 12.5l6.3 6.3M8 16l-4.3 4.3" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  shield: '<path d="M12 2.8l7.5 2.7v6c0 4.8-3.2 8-7.5 9.7-4.3-1.7-7.5-4.9-7.5-9.7v-6z" fill="currentColor"/>',
  wing: '<path d="M3 16.5C4 9 10 4.5 21 4c-.5 3-2 4.5-4 5 1.5.2 2.3 0 2.7-.2-.7 2.6-2.7 4-5 4.4 1 .4 1.9.4 2.3.3C15.5 17 10 19.5 3 16.5z" fill="currentColor"/>',
  flame: '<path d="M12 2.5c1 3.5 5.5 5.5 5.5 11A5.5 5.5 0 0112 21a5.5 5.5 0 01-5.5-7.5c.3-1.5 1.2-2.7 2-3.5.2 1.5.8 2.3 1.5 2.7C9.7 9 10.5 5 12 2.5z" fill="currentColor"/>',
  star: '<path d="M12 2.5l2.8 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.8 3.2 1.3-6.5L2.6 9.3l6.6-.8z" fill="currentColor"/>',
  coin: '<circle cx="12" cy="12" r="9" fill="currentColor"/><path d="M9.5 7h3.7a2.5 2.5 0 010 5H9.5m0-5v10.5M7.8 14.5h5.5" fill="none" stroke="var(--bk,#000)" stroke-width="1.8" stroke-linecap="round"/>',
  bag: '<path d="M8 8V7a4 4 0 018 0v1" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M4.5 8h15l-1 12.5h-13z" fill="currentColor"/>',
  up: '<path d="M12 3l7.5 8H15v4H9v-4H4.5zM9 17h6v3H9z" fill="currentColor"/>',
  ball: '<path d="M3 11a9 9 0 0118 0h-5.6a3.5 3.5 0 00-6.8 0zM3 13h5.6a3.5 3.5 0 006.8 0H21a9 9 0 01-18 0z" fill="currentColor"/><circle cx="12" cy="12" r="1.9" fill="currentColor"/>',
  swirl: '<path d="M12 12.5a1.5 1.5 0 011.5-1.5 3 3 0 013 3c0 2.8-2.2 4.5-4.7 4.5A6.3 6.3 0 015.5 12c0-4 3.2-7 7-7a8.3 8.3 0 018 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  eye: '<path d="M1.8 12S5.5 5.5 12 5.5 22.2 12 22.2 12 18.5 18.5 12 18.5 1.8 12 1.8 12z" fill="currentColor"/><circle cx="12" cy="12" r="3.3" fill="var(--bk,#000)"/>',
  book: '<path d="M12 6.5C10 5 7 4.5 3 4.8v13.4c4-.3 7 .2 9 1.7 2-1.5 5-2 9-1.7V4.8c-4-.3-7 .2-9 1.7z" fill="currentColor"/><path d="M12 7v12" stroke="var(--bk,#000)" stroke-width="1.5"/>',
  drop: '<path d="M12 2.5c4 5 6.5 8.3 6.5 11.7a6.5 6.5 0 01-13 0c0-3.4 2.5-6.7 6.5-11.7z" fill="currentColor"/>',
  skull: '<path d="M12 3a8.2 8.2 0 00-8.2 8.2c0 2.8 1.3 4.7 3.2 5.8v3.5h10V17c1.9-1.1 3.2-3 3.2-5.8A8.2 8.2 0 0012 3z" fill="currentColor"/><circle cx="8.8" cy="11.5" r="2" fill="var(--bk,#000)"/><circle cx="15.2" cy="11.5" r="2" fill="var(--bk,#000)"/>',
};
Object.assign(FR_KIND_COL, { secret: '#4A4F5C', treasure: '#B07A08', curse: '#5B2A86', sacrifice: '#A3232E', dice: '#C2560C', arcade: '#C42F7C', library: '#7A5230', lab: '#1E8A7A', alpha: '#A81F1F' });
Object.assign(FR_KIND_IC, {
  secret: frSvg('<path d="M5 21V10a7 7 0 0114 0v11z" fill="currentColor"/><circle cx="12" cy="12" r="2.2" fill="var(--cell)"/><path d="M12 12.5V17" stroke="var(--cell)" stroke-width="2" stroke-linecap="round"/>'),
  stairs: frSvg('<path d="M4 20h4v-4h4v-4h4V8h4V4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'),
  start: frSvg('<path d="M6 21V4.5A1.5 1.5 0 017.5 3h9A1.5 1.5 0 0118 4.5V21" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="14.5" cy="12.5" r="1.3" fill="currentColor"/>'),
  treasure: frSvg('<path d="M3.5 10.5C3.5 7 5.5 5 8.5 5h7c3 0 5 2 5 5.5z" fill="currentColor"/><path d="M3.5 12h6.3v2.5h4.4V12h6.3v7.5h-17z" fill="currentColor"/><rect x="10.7" y="10" width="2.6" height="3.5" rx=".8" fill="currentColor"/>'),
  curse: frSvg(FR_BIC.skull.replace(/var\(--bk,#000\)/g, 'var(--cell)')),
  sacrifice: frSvg('<path d="M2.5 20L6 6l3.2 12L12 3l2.8 15L18 6l3.5 14z" fill="currentColor"/>'),
  dice: frSvg('<rect x="4" y="4" width="16" height="16" rx="4" fill="currentColor"/><circle cx="8.5" cy="8.5" r="1.7" fill="var(--cell)"/><circle cx="15.5" cy="15.5" r="1.7" fill="var(--cell)"/><circle cx="12" cy="12" r="1.7" fill="var(--cell)"/>'),
  arcade: frSvg('<rect x="3" y="5" width="15" height="15" rx="3" fill="currentColor"/><path d="M20.5 8v7M19 7.5a1.6 1.6 0 103 0 1.6 1.6 0 00-3 0z" stroke="currentColor" stroke-width="1.6" fill="currentColor"/><path d="M6 9.5h2.5v5H6zM9.3 9.5h2.5v5H9.3zM12.6 9.5h2.5v5h-2.5z" fill="var(--cell)"/>'),
  library: frSvg(FR_BIC.book.replace(/var\(--bk,#000\)/g, 'var(--cell)')),
  lab: frSvg('<path d="M9 3h6M10 3v6L4.8 17.8A2.2 2.2 0 006.7 21h10.6a2.2 2.2 0 001.9-3.2L14 9V3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.7 15h8.6l2 3.5a1 1 0 01-.9 1.5H6.6a1 1 0 01-.9-1.5z" fill="currentColor"/>'),
  alpha: frSvg('<path d="M4 3c1 6 1.5 11 1 18 2-5 3-11 2.5-17zM11 2.5c.8 7 1 12.5.3 19 2.2-6 2.8-13 2-18.5zM18 3.5c.6 6 .5 11-.8 17 3-5 3.8-11 3.3-16.5z" fill="currentColor"/>'),
});
const frKindName = (k) => t('frSpK')[k] || t('frKinds')[k];

// a boon or a curse as the page shows it
function frBoonInfo(run, id) {
  const R = frRegion(run.r), k = frBoonKind(id), n = +String(id).slice(1), tier = k === 'curse' || k === 'hex' ? 0 : frBoonTier(R, id);
  if (k === 'ab') return { ti: abilName(n), sub: t('frAbT'), tier, ic: 'eye' };
  if (k === 'mv') { const o = frMove(R, n); return { ti: moveName(n), sub: t('frMvT', tname(o.type)), tier, ic: 'book', ty: o.type }; }
  if (k === 'type') return { ti: t('frInf')[n], sub: t('frInfT', tname(n)), tier, ic: 'drop', ty: n };
  if (k === 'hex') return { ti: t('frCur').xhex[0], sub: t('frHexed', tname(n)), tier, ic: 'swirl' };
  const x = (k === 'curse' ? t('frCur') : t('frPwr'))[id] || ['?', ''];
  return { ti: x[0], sub: x[1], tier, ic: frBoonDef(id).ic || 'star' };
}
const frOrb = (x, size = '') => `<span class="frorb t${x.tier} ${size}" role="img" aria-label="${esc(t('frTier')[x.tier])}"${x.ty ? ` style="${tvars(x.ty)}"` : ''}><span class="${x.ty ? 'ty' : ''}">${frSvg(FR_BIC[x.ic])}</span></span>`;
// cards lying face down, held like a hand
const frHand = (n) => `<div class="frhand n${n}">${Array.from({ length: n }, (_, i) => `<button class="frback" style="--i:${i - (n - 1) / 2}" data-act="frcard" data-i="${i}" data-haptic aria-label="${esc(t('frHidden'))}">${frSvg(FR_BIC.swirl)}</button>`).join('')}</div>`;
const frPillsOf = (run, m) => pills(frTypesOf(run, m), 'xs');
// boons that wait in the bag: a bright row on the map and before battles
const frOrbRow = (run) => (run.orbs.length ? `<button class="frorbs" data-act="frorbs">${frOrb(frBoonInfo(run, run.orbs[0]), 'sm')}<span class="grow">${esc(t('frOrbs'))}</span><b>${run.orbs.length}</b>${ICON.chev}</button>` : '');

// light over the page when a boon arrives; brighter for the rare ones, dark for a curse
function frGlow(v, tier) {
  if (!motionOK() || !v.el.isConnected) return;
  const g = document.createElement('div');
  g.className = `frglow t${tier}`;
  v.el.appendChild(g);
  g.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: tier === 3 ? 1500 : 800, easing: 'ease-out' }).finished.then(() => g.remove(), () => g.remove());
}
// who gets a boon from the bag; closing the sheet leaves it there
function frOrbSheet(v, id, back) {
  const run = frRun();
  if (!run || !run.orbs.includes(id)) return;
  const x = frBoonInfo(run, id);
  frPickMon(run, x.ti, (m) => !m.egg, (m) => {
    run.orbs.splice(run.orbs.indexOf(id), 1);
    frGiveBoon(run, m, id);
    frSave(run);
    sfx(x.tier > 1 ? 'change' : 'up', { pan: 0 });
    toast(t('frGotBoon', monName(m.pid), x.ti), 2200);
    if (run.queue.length) frShow(v); else back();
    frGlow(v, x.tier);
  }, { top: `<div class="frask">${frOrb(x, 'xl')}</div><p class="frsayp">${esc(x.sub)}</p>` });
}
const frFirstOrb = (v) => { const run = frRun(); if (run && run.orbs.length && !run.queue.length) setTimeout(() => { if (v.el.isConnected && v.state.phase === 'setup' && $('#sheet').hidden) frOrbSheet(v, run.orbs[run.orbs.length - 1], () => frShow(v)); }, 280); };
// what a room gave, in one line
function frGotText(run, x) {
  if (!x || x.k === 'none') return t('frSacNone');
  if (x.k === 'boon' || x.k === 'curse') return frBoonInfo(run, x.id).ti;
  return frCardParts(run, x)[1];
}

/* ---------------- the rooms ---------------- */
const FR_REEL = { ball: () => itemIcon(FR_IT.ball, 44), med: () => itemIcon(FR_IT.super, 44), coin: () => '<b class="fryen">₽</b>', candy: () => itemIcon(FR_IT.candy, 44), star: () => `<i class="frsy">${frSvg(FR_BIC.star)}</i>`, seven: () => '<i class="frsy s7">7</i>' };
const FR_PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const frDieHtml = (d) => `<span class="frdie">${Array.from({ length: 9 }, (_, i) => `<i class="${FR_PIPS[d].includes(i) ? 'on' : ''}"></i>`).join('')}</span>`;
function frSpecialView(v, run) {
  const st = v.state, sp = frRoom(run).sp, k = sp.k, go = t(sp.done ? 'frNext' : 'frLeaveEv'), orb = (id) => `<span class="frfloat">${frOrb(frBoonInfo(run, id), 'xl')}</span>`;
  const o = { dark: true, cls: k, t: t('frSpK')[k], exit: sp.done ? null : go, main: sp.done ? ['frleave', go] : null };
  if (k === 'treasure') {
    const x = frBoonInfo(run, sp.id);
    Object.assign(o, { bg: frVault(), exit: null, in: `<button class="frprize" data-act="frtake" aria-label="${esc(x.ti)}" data-haptic>${frOrb(x, 'xl')}</button>` });
  } else if (k === 'library') Object.assign(o, { bg: frShelves(), in: frThings(sp.ids.map((id, i) => { const x = frBoonInfo(run, id); return frThing(`data-act="frtake" data-i="${i}"`, '', frOrb(x), x.ti); })) });
  else if (k === 'curse') {
    o.bg = frThorns(sp.in);
    if (!sp.in) Object.assign(o, { s: t('frCurseIn'), main: ['frenter', t('frCurseGo')] });
    else if (!sp.done) Object.assign(o, { exit: null, in: frHand(sp.cards.length) });
    else {
      // only the card you took turns round
      const c = sp.cards[sp.pick], bad = c.k === 'x';
      Object.assign(o, { s: bad ? `${sp.text}: ${frBoonInfo(run, c.id).ti}` : sp.text, in: bad || c.k === 'boon' ? orb(c.id) : `<span class="frfloat">${frCardParts(run, c)[0]}</span>` });
    }
  } else if (k === 'sacrifice') Object.assign(o, { bg: frPit(), s: sp.last ? frGotText(run, sp.last) : sp.done ? t('frSacEnd') : t('frSacT'), in: `<div class="frledge">${frLine(run, { act: 'frgive', ok: (m) => !sp.done && m.hp > 0 })}</div>` });
  else if (k === 'dice') Object.assign(o, { bg: frFelt(), s: !sp.done ? '' : sp.d === 6 ? frBoonInfo(run, sp.id).ti : t('frDie')[sp.d], in: `<button class="frcast" data-act="frroll" aria-label="${esc(t('frDieGo'))}"${sp.done ? ' disabled' : ''}>${frDieHtml(sp.d || 6)}</button>` });
  else if (k === 'arcade') Object.assign(o, { bg: frNeon(), s: sp.done && !sp.won ? t('frSpinEnd') : !sp.n ? '' : sp.won ? frGotText(run, sp.won) : t('frSpinNo'),
    in: `<div class="frmach"><span class="frslot">${(sp.reels || ['seven', 'star', 'ball']).map((x) => `<span>${FR_REEL[x]()}</span>`).join('')}</span><button data-act="frspin" aria-label="${esc(t('frSpinGo', frCash(sp.price)))}"${sp.done || run.money < sp.price ? ' disabled' : ''}>${esc(frCash(sp.price))}</button></div>` });
  else if (k === 'lab') {
    const m = sp.done ? frMem(run, sp.u) : null, n = m ? monName(m.pid) : '';
    Object.assign(o, { bg: frLabBg(), s: !sp.done ? t('frLabT') : sp.r === 'none' ? t('frLabNone') : sp.r === 'morph' ? t('frLabMorph', n) : `${n}: ${frBoonInfo(run, sp.id).ti}`,
      in: sp.id ? orb(sp.id) : `<span class="frflask">${m ? art(m.pid, m.shiny) : FR_KIND_IC.lab}</span>`, line: { act: sp.done ? 'frmem' : 'frinject' } });
  }
  frStage(v, run, o);
  const again = (snd) => { frSave(run); if (snd) sfx(snd, { pan: 0 }); renderInPlace(v); const p = v.sc.querySelector('.frtop p'); if (motionOK() && p) p.animate([{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300 }); };
  const quiet = (f) => async (b) => { if (st.flip) return; sndInit(); await f(b); };
  Object.assign(v.acts, {
    frleave: () => { if (st.flip) return; frToMap(run); sfx('tap'); frGo(v, run); if (['sacrifice', 'dice', 'arcade', 'curse'].includes(k)) { const c = k === 'curse' && sp.done ? sp.cards[sp.pick] : null; if (c && (c.k === 'held' || c.k === 'tm')) frAfterCard(v, run, c); else frFirstOrb(v); } },
    frtake: quiet((b) => { const id = k === 'treasure' ? sp.id : sp.ids[+b.dataset.i]; sp.done = 1; run.orbs.push(id); frToMap(run); sfx('up'); frGo(v, run); frFirstOrb(v); }),
    frenter: quiet(() => { sp.in = 1; frAlive(run).forEach((m) => { m.hp = Math.max(0.05, m.hp - 0.2); }); again('hit'); frDeal(v); }),
    frcard: quiet((b) => {
      if (sp.done) return;
      const c = sp.cards[+b.dataset.i];
      sp.pick = +b.dataset.i;
      sp.done = 1;
      if (c.k === 'x') { const m = frRand(frAlive(run)); c.id = frRollCurse(run, m); frGiveBoon(run, m, c.id); sp.text = monName(m.pid); } else { sp.text = frGotText(run, c); frTakeCard(run, c); }
      again(c.k === 'x' ? 'down' : 'up');
      frDeal(v);
      frGlow(v, c.k === 'x' ? 0 : c.k === 'boon' ? frBoonInfo(run, c.id).tier : 1);
    }),
    // touching a Pokémon is enough: it jumps
    frgive: quiet(async (b) => {
      const m = frMem(run, +b.dataset.u);
      if (!m || sp.done || m.hp <= 0) return;
      st.flip = true;
      const x = frSacrifice(run, sp, m), over = run.phase === 'over', dead = m.hp <= 0;
      frSave(run);
      if (motionOK()) {
        await b.animate([{ translate: '0 0' }, { translate: '0 -34px', offset: 0.3, easing: 'ease-in' }, { translate: '0 150px' }], { duration: 520, fill: dead ? 'forwards' : 'none' }).finished.catch(() => {});
        sfx('hit', { pan: 0 });
        if (dead) await new Promise((r) => setTimeout(r, 500));
      }
      st.flip = false;
      if (!v.el.isConnected || st.phase !== 'setup') return;
      if (over) { sfx('down', { pan: 0 }); return frShow(v); }
      again(x.k === 'none' ? '' : x.k === 'curse' ? 'down' : 'up');
      if (x.k === 'boon' || x.k === 'curse') frGlow(v, frBoonInfo(run, x.id).tier);
    }),
    frroll: quiet(async () => {
      st.flip = true;
      const d = frRollDie(run, sp), box = v.sc.querySelector('.frcast');
      frSave(run);
      if (motionOK() && box) {
        for (let i = 0; i < 9; i++) { box.innerHTML = frDieHtml(i === 8 ? d : frInt(1, 6)); sfx('tap'); await box.animate([{ transform: `translateY(${-34 + i * 4}px) rotate(${i % 2 ? -26 : 26}deg)` }, { transform: 'none' }], { duration: 90 + i * 14 }).finished.catch(() => {}); }
        await new Promise((r) => setTimeout(r, 300));
      }
      st.flip = false;
      if (!v.el.isConnected || st.phase !== 'setup') return;
      again(d === 1 ? 'down' : 'up');
      if (d === 6) frGlow(v, 3);
    }),
    frspin: quiet(async () => {
      if (run.money < sp.price) return;
      st.flip = true;
      const won = frSpin(run, sp), cells = [...v.sc.querySelectorAll('.frslot>span')], ks = Object.keys(FR_REEL);
      frSave(run);
      if (motionOK()) {
        for (let i = 0; i < 17; i++) { cells.forEach((c, j) => { if (i <= 6 + j * 5) c.innerHTML = FR_REEL[i === 6 + j * 5 ? sp.reels[j] : ks[(i + j * 2) % ks.length]](); }); if (i % 5 === 1 && i > 5) sfx('tap'); await new Promise((r) => setTimeout(r, 62)); }
        await new Promise((r) => setTimeout(r, 220));
      }
      st.flip = false;
      if (!v.el.isConnected || st.phase !== 'setup') return;
      again(won ? 'up' : 'miss');
      if (won && won.k === 'boon') frGlow(v, frBoonInfo(run, won.id).tier);
    }),
    frinject: quiet((b) => { const m = frMem(run, +b.dataset.u); if (!m || m.egg || sp.done) return; frInject(run, sp, m); again(sp.r === 'curse' ? 'down' : sp.r === 'none' ? 'miss' : 'change'); if (sp.id) frGlow(v, frBoonInfo(run, sp.id).tier); }),
  });
}

/* ---------------- after a Gym Leader ---------------- */
function frDealView(v, run) {
  const d = run.deal, R = frRegion(run.r), dark = d.k === 'dark', who = dark ? (R.gen >= 4 ? 491 : 94) : R.gen >= 4 ? 488 : 385;
  const need = run.party.some((m) => !m.egg && (m.hp < 0.7 || frCursed(m).length));
  const list = d.done ? [] : (dark ? d.offers : d.ids.map((id) => ({ id }))).map((o, i) => { const x = frBoonInfo(run, o.id); return frThing(`data-act="frdeal" data-i="${i}"`, '', frOrb(x), x.ti, o.pay ? t('frPay')[o.pay] : ''); });
  if (!d.done && !dark && need) list.push(frThing('data-act="fralt"', '', `<span class="fralt">${FR_KIND_IC.center}</span>`, t('frAlt')));
  frStage(v, run, { bg: dark ? frVoid() : frHeaven(), dark, cls: `deal ${dark ? 'dark' : 'light'}`, t: t(dark ? 'frDarkT' : 'frLightT'), s: d.done ? d.lines.join(' ') : '',
    in: `<span class="${dark ? 'frdemon' : 'frangel'}">${art(who)}</span>${list.length ? frThings(list) : ''}`, exit: d.done ? null : t('frNoDeal'), main: d.done ? ['frleave', t('frNext')] : null });
  if (!d.done) frDeal(v);
  const finish = (lines, tier, snd) => { d.done = 1; d.lines = lines; frSave(run); sfx(snd, { pan: 0 }); frShow(v); frGlow(v, tier); };
  Object.assign(v.acts, {
    frleave: () => { if (!d.done && dark) run.spurned = (run.spurned || 0) + 1; run.deal = null; frToMap(run); sfx('tap'); frGo(v, run); },
    fralt: () => { frCleanse(run); run.party.forEach((m) => { if (!m.egg) m.hp = 1; }); finish([t('frHealed')], 1, 'heal'); },
    frdeal: (b) => {
      const o = dark ? d.offers[+b.dataset.i] : { id: d.ids[+b.dataset.i] }, x = frBoonInfo(run, o.id);
      sndInit();
      frPickMon(run, x.ti, (m) => !m.egg, (m) => {
        const n = monName(m.pid), lines = [`${t('frGotBoon', n, x.ti)}.`];
        m.b = m.b || [];
        if (dark) frPay(run, o, m);
        frGiveBoon(run, m, o.id);
        if (o.curse) lines.push(`${frBoonInfo(run, o.curse).ti}.`);
        if (o.gone) lines.push(t('frPaidMate', monName(o.gone)));
        finish(lines, x.tier, dark ? 'change' : 'up');
      }, { top: `<div class="frask">${frOrb(x, 'xl')}</div><p class="frsayp">${esc([x.sub, o.pay ? t('frPay')[o.pay] : ''].filter(Boolean).join(', '))}</p>` });
    },
  });
}
// the types of your Pokémon on the field, for the battle's info sheet
function frBattleTypes(pid, lv) { const run = frRun(), m = run && frAlive(run).find((x) => x.pid === pid && x.lv === lv); return m ? frTypesOf(run, m) : null; }
