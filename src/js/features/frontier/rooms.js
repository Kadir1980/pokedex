/* ---------------- Battle Frontier: boons on the page, special rooms and deals ---------------- */
const FR_BIC = {
  swirl: '<path d="M12 12.5a1.5 1.5 0 011.5-1.5 3 3 0 013 3c0 2.8-2.2 4.5-4.7 4.5A6.3 6.3 0 015.5 12c0-4 3.2-7 7-7a8.3 8.3 0 018 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
};
const frKindName = (k) => t('frSpK')[k] || t('frKinds')[k];

// a boon or a curse as the page shows it
function frBoonInfo(run, id) {
  const R = frRegion(run.r), k = frBoonKind(id), n = +String(id).slice(1), tier = k === 'curse' || k === 'hex' ? 0 : frBoonTier(R, id);
  if (k === 'ab') return { id, ti: abilName(n), sub: t('frAbT'), tier };
  if (k === 'mv') { const o = frMove(R, n); return { id, ti: moveName(n), sub: t('frMvT', tname(o.type)), tier, ty: o.type }; }
  if (k === 'type') return { id, ti: t('frInf')[n], sub: t('frInfT', tname(n)), tier, ty: n };
  if (k === 'hex') return { id, ti: t('frCur').xhex[0], sub: t('frHexed', tname(n)), tier };
  const x = (k === 'curse' ? t('frCur') : t('frPwr'))[id] || ['?', ''];
  return { id, ti: x[0], sub: x[1], tier };
}
// its picture (pics.js); size: sm 40, else 80, xl 120 pixels. A Pokémon stands on top as its small icon.
const frOrb = (x, size = '') => {
  const who = MON.get(frPicWho(x.id)), n = size === 'sm' ? 1 : size === 'xl' ? 3 : 2;
  return `<span class="frorb t${x.tier} ${size}" role="img" aria-label="${esc(t('frTier')[x.tier])}"><i style="background-image:url(${frPic(x.id)})"></i>${who ? `<i class="who${x.id[0] === 'm' ? ' up' : ''}" style="background:url(${vq('img/mons.webp')}) ${-(who.idx % 32) * 40 * n}px ${-Math.floor(who.idx / 32) * 30 * n}px/${1280 * n}px auto"></i>` : ''}</span>`;
};
// cards lying face down, held like a hand
const frHand = (n) => `<div class="frhand n${n}">${Array.from({ length: n }, (_, i) => `<button class="frback" style="--i:${i - (n - 1) / 2}" data-act="frcard" data-i="${i}" data-haptic aria-label="${esc(t('frHidden'))}">${frSvg(FR_BIC.swirl)}</button>`).join('')}</div>`;
const frPillsOf = (run, m) => pills(frTypesOf(run, m), 'xs');
// boons that wait in the bag: a bright row on the map and before battles
const frPicI = (id, n = 2) => `<i class="frpic" style="width:${40 * n}px;height:${40 * n}px;background-image:url(${frPic(id)})"></i>`, frCoin = (n = 2) => frPicI('coin', n);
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
  frPickMon(run, x.ti, (m) => frTakes(run, m, id), (m) => {
    run.orbs.splice(run.orbs.indexOf(id), 1);
    frGiveBoon(run, m, id);
    frSave(run);
    sfx(x.tier > 1 ? 'change' : 'found', { pan: 0 });
    frPickup(v, '', t('frGotBoon', monName(m.pid), x.ti));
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
const FR_REEL = { ball: () => itemIcon(FR_IT.ball, 44), med: () => itemIcon(FR_IT.super, 44), coin: () => frCoin(1), candy: () => itemIcon(FR_IT.candy, 44), star: () => frPicI('lucky', 1), seven: () => '<i class="frsy s7">7</i>' };
const FR_PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const frDieHtml = (d) => `<span class="frdie">${Array.from({ length: 9 }, (_, i) => `<i class="${FR_PIPS[d].includes(i) ? 'on' : ''}"></i>`).join('')}</span>`;
function frSpecialView(v, run) {
  const st = v.state, sp = frRoom(run).sp, k = sp.k, go = t(sp.done ? 'frNext' : 'frLeaveEv'), orb = (id) => `<span class="frfloat">${frOrb(frBoonInfo(run, id), 'xl')}</span>`;
  const o = { dark: true, cls: k, t: t('frSpK')[k], exit: sp.done ? null : go, main: sp.done ? ['frleave', go] : null };
  if (k === 'treasure') {
    const x = frBoonInfo(run, sp.id);
    Object.assign(o, { bg: frVault(), in: `<button class="frprize" data-act="frtake" aria-label="${esc(x.ti)}" data-haptic>${frOrb(x, 'xl')}</button>` });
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
      in: sp.id ? orb(sp.id) : `<span class="frflask">${m ? art(m.pid, m.shiny) : frPicI('flask', 4)}</span>`, line: { act: sp.done ? 'frmem' : 'frinject' } });
  }
  frStage(v, run, o);
  const again = (snd) => { frSave(run); if (snd) sfx(snd, { pan: 0 }); renderInPlace(v); const p = v.sc.querySelector('.frtop p'); if (motionOK() && p) p.animate([{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300 }); };
  const quiet = (f) => async (b) => { if (st.flip) return; sndInit(); await f(b); };
  Object.assign(v.acts, {
    frleave: () => { if (st.flip) return; frToMap(run); sfx('tap'); frGo(v, run); if (['sacrifice', 'dice', 'arcade', 'curse'].includes(k)) { const c = k === 'curse' && sp.done ? sp.cards[sp.pick] : null; if (c && (c.k === 'held' || c.k === 'tm')) frAfterCard(v, run, c); else frFirstOrb(v); } },
    frtake: quiet((b) => { const id = k === 'treasure' ? sp.id : sp.ids[+b.dataset.i]; sp.done = 1; run.orbs.push(id); frToMap(run); sfx('found'); frGo(v, run); frFirstOrb(v); }),
    frenter: quiet(() => { sp.in = 1; frAlive(run).forEach((m) => { m.hp = Math.max(0.05, m.hp - 0.2); }); again('hit'); frDeal(v); }),
    frcard: quiet((b) => {
      if (sp.done) return;
      const c = sp.cards[+b.dataset.i];
      sp.pick = +b.dataset.i;
      sp.done = 1;
      if (c.k === 'x') { const m = frRand(frAlive(run)); c.id = frRollCurse(run, m); frGiveBoon(run, m, c.id); sp.text = monName(m.pid); } else { sp.text = frGotText(run, c); frTakeCard(run, c); }
      again(c.k === 'x' ? 'curse' : 'found');
      frDeal(v);
      frGlow(v, c.k === 'x' ? 0 : c.k === 'boon' ? frBoonInfo(run, c.id).tier : 1);
    }),
    // touching a Pokémon is enough: it jumps
    frgive: quiet(async (b) => {
      const m = frMem(run, +b.dataset.u);
      if (!m || sp.done || m.hp <= 0) return;
      st.flip = true;
      const x = frSacrifice(run, sp, m), over = run.phase === 'over', dead = m.hp <= 0;
      if (dead) frCount('given');
      frSave(run);
      if (motionOK()) {
        await b.animate([{ translate: '0 0' }, { translate: '0 -34px', offset: 0.3, easing: 'ease-in' }, { translate: '0 150px' }], { duration: 520, fill: dead ? 'forwards' : 'none' }).finished.catch(() => {});
        sfx('hit', { pan: 0 });
        if (dead) await new Promise((r) => setTimeout(r, 500));
      }
      st.flip = false;
      if (!v.el.isConnected || st.phase !== 'setup') return;
      if (over) { sfx('lose'); return frShow(v); }
      again(x.k === 'none' ? '' : x.k === 'curse' ? 'curse' : 'found');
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
      again(d === 1 ? 'curse' : 'found');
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
      again(won ? 'found' : 'miss');
      if (won && won.k === 'boon') frGlow(v, frBoonInfo(run, won.id).tier);
    }),
    frinject: quiet((b) => { const m = frMem(run, +b.dataset.u); if (!m || m.egg || sp.done) return; frInject(run, sp, m); again(sp.r === 'curse' ? 'curse' : sp.r === 'none' ? 'miss' : 'change'); if (sp.id) frGlow(v, frBoonInfo(run, sp.id).tier); }),
  });
}

/* ---------------- after a Gym Leader ---------------- */
function frDealView(v, run) {
  const d = run.deal, R = frRegion(run.r), dark = d.k === 'dark', who = dark ? (R.gen >= 4 ? 491 : 94) : R.gen >= 4 ? 488 : 385;
  const need = run.party.some((m) => !m.egg && (m.hp < 0.7 || frCursed(m).length));
  const list = d.done ? [] : (dark ? d.offers : d.ids.map((id) => ({ id }))).map((o, i) => { const x = frBoonInfo(run, o.id); return frThing(`data-act="frdeal" data-i="${i}"`, '', frOrb(x), x.ti, o.pay ? t('frPay')[o.pay] : ''); });
  if (!d.done && !dark && need) list.push(frThing('data-act="fralt"', '', frPicI('heal'), t('frAlt')));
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
      frPickMon(run, x.ti, (m) => frTakes(run, m, o.id), (m) => {
        const n = monName(m.pid), lines = [`${t('frGotBoon', n, x.ti)}.`];
        m.b = m.b || [];
        if (dark) frPay(run, o, m);
        frGiveBoon(run, m, o.id);
        if (o.curse) lines.push(`${frBoonInfo(run, o.curse).ti}.`);
        if (o.gone) lines.push(t('frPaidMate', monName(o.gone)));
        finish(lines, x.tier, dark ? 'change' : 'found');
      }, { top: `<div class="frask">${frOrb(x, 'xl')}</div><p class="frsayp">${esc([x.sub, o.pay ? t('frPay')[o.pay] : ''].filter(Boolean).join(', '))}</p>` });
    },
  });
}
// the types of your Pokémon on the field, for the battle's info sheet
function frBattleTypes(pid, lv) { const run = frRun(), m = run && frAlive(run).find((x) => x.pid === pid && x.lv === lv); return m ? frTypesOf(run, m) : null; }
