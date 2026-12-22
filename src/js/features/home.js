/* ---------------- start page ---------------- */
// the next big battle on top, the main tools as tiles, smaller lookups as a list
function viewHub() { return View({ title: '', large: true, gear: true, render: renderHub, fresh: true, onShow: true }); }
const HUB_ITEMS = [4, 17, 50]; // Poké Ball, Potion, Rare Candy
function bossType(b) {
  if (b.t) return b.t;
  const tm = bossTeam(b);
  const ace = tm.length ? tm.reduce((a, p) => (p[1] >= a[1] ? p : a), tm[0]) : null;
  return ace ? typesOf(MON.get(ace[0]))[0] : 0;
}
function hubHero(v) {
  if (!runAvail()) return '';
  const r = runOf(), gyms = gymList(), done = gyms.filter((i) => isBeaten(i, r)).length;
  let bi = nextFight(r);
  const finished = bi < 0;
  if (finished) bi = GD.boss.findIndex((b) => b.c === 'champ');
  if (bi < 0) return '';
  const b = GD.boss[bi], lv = capOf(bi);
  const dead = r.nuz ? runMons(r).filter((x) => x.s === 'dead').length : 0;
  const meta = finished ? t('hubDone') : [t('upNext'), 'Lv. ' + lv, bossLoc(b.l)].filter(Boolean).join(' · ');
  const pic = TPICS ? trainerFull(b) : '';
  return `<button class="hhero${pic ? ' pic' : ''}" data-go="run" style="${tvars(bossType(b))}"><span class="hht"><span class="hk">${esc(t('runTitle'))}${r.nuz ? ` · Nuzlocke${dead ? ' · ' + esc(t('nDead', dead)) : ''}` : ''}</span><b>${esc(bossName(b.n))}</b><span class="hm">${esc(meta)}</span>
    ${gyms.length ? `<span class="hb" aria-label="${esc(`${done}/${gyms.length} ${vsGroupName('gym')}`)}">${gyms.map((i) => `<i class="${isBeaten(i, r) ? 'on' : ''}"></i>`).join('')}<em>${done}/${gyms.length}</em></span>` : ''}</span>${pic || `<span class="hav">${trainerAv(b, 72)}</span>`}</button>`;
}
function dailyRowHome(it) {
  const st = dailyState(), n = dailyStreakNow();
  const sub = st.done === 'ok' ? t('dailySolved', st.g.length) : st.done ? t('dailyMissed') : st.g.length ? t('dailyGoing', st.g.length, DAILY_TRIES) : t('dailySub');
  return it('daily', '#D9452B', '<svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="4.5" width="14" height="12" rx="2.5"/><path d="M3 8.5h14M7 2.5v3.5M13 2.5v3.5"/></svg>', t('dailyTitle'), n ? `${sub} · ${t('dailyStreakN', n)}` : sub);
}
function renderHub(v) {
  v.title(t('tab_hub'));
  needTrainerPics(v);
  const items = needItems(v);
  const r = runAvail() ? runOf() : null, gyms = gymList();
  const lead = [...gyms.filter((i) => !r || !isBeaten(i, r)), ...GD.boss.map((b, i) => i).filter((i) => VS_GROUP[GD.boss[i].c] === 'league'), ...gyms].filter((x, k, a) => a.indexOf(x) === k).slice(0, 6);
  const tile = (go, cls, bg, fg, title, sub, art) => `<button class="tile${cls}" data-go="${go}" style="--c:${bg};--k:${fg}"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}<span class="tart" aria-hidden="true">${art}</span></button>`;
  const bars = [62, 88, 46, 74, 54, 96].map((x) => `<i style="height:${x}%"></i>`).join('');
  const grid = typeIds().map((x) => `<i style="background:${TCOL[x]}"></i>`).join('');
  const route = '<svg viewBox="0 0 120 110" fill="none"><path d="M14 98c26 0 18-34 44-34s16-36 44-40" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11" opacity=".75"/><circle cx="14" cy="98" r="6" fill="currentColor"/><circle cx="58" cy="64" r="6" fill="currentColor"/><path d="M102 30s10-9.5 10-17.5a10 10 0 0 0-20 0c0 8 10 17.5 10 17.5z" fill="currentColor"/><circle cx="102" cy="12.5" r="3.6" fill="var(--c)"/></svg>';
  const it = (go, color, icon, title, sub) => `<button class="lrow" data-go="${go}"><span class="ic" style="background:${color}">${icon}</span><span class="grow">${esc(title)}<small>${esc(sub)}</small></span>${ICON.chev}</button>`;
  // tiles for what this game has data for; an odd last cell becomes a wide tile so the grid stays even
  const ts = [
    GD.boss.length ? ['trainers', 2, '#B8322A', '#fff', t('trainers'), t('nBattles', GD.boss.length), `<span class="tavs">${[lead.slice(0, 3), lead.slice(3)].filter((x) => x.length).map((row) => `<span>${row.map((i) => trainerAv(GD.boss[i], 50)).join('')}</span>`).join('')}</span>`] : null,
    ['moves', 1, '#FAC000', '#16161a', t('moves'), t('nMoves', GD.moveSet.size), [2, 3, 1].map(cat).join('')],
    ['items', 1, '#1F64B5', '#fff', G.id === CHAMP ? t('chItemsL') : t('hubItems'), '', items ? HUB_ITEMS.map((id) => itemIcon(id, 34)).join('') : ''],
    ['chart', 1, '#383D45', '#fff', t('chart'), t('genN', G.gen), `<span class="tymini">${grid}</span>`],
    G.enc ? ['areas', 2, '#2C7A4B', '#fff', t('locations'), t('nPlaces', GD.byArea.size), route] : null,
    G.enc ? ['ev', 1, '#A84A0C', '#fff', t('evTitle'), '', `<span class="tbars">${bars}</span>`] : null,
    ['redch', 1, '#B8280A', '#fff', t('rcTitle'), t('rcSub'), `<span class="qtile">${spr(25, 64)}</span>`],
    ['quiz', 1, '#704170', '#fff', t('quiz'), t('quizSub'), `<span class="qtile">${spr(SP[quizPool()[Math.floor(Math.random() * quizPool().length)] || 25].forms[0], 64)}</span>`],
  ].filter(Boolean);
  const cells = ts.reduce((n, x) => n + x[1], 0);
  const tiles = ts.map((x, k) => tile(x[0], x[1] === 2 ? ' tall' : cells % 2 && k === ts.length - 1 ? ' wide' : '', x[2], x[3], x[4], x[5], x[6])).join('');
  v.sc.innerHTML = `<div class="lt"><h2>${esc(t('tab_hub'))}</h2>${gamePill()}</div>
  ${hubHero(v)}
  ${huntStrip()}
  ${battleBanner()}
  ${frBanner()}
  ${champBanner()}
  <div class="bento">${tiles}</div>
  <div class="list" style="margin-top:22px">
    ${dailyRowHome(it)}
    ${it('abilities', '#7B4FD6', '<svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"><path d="M10 2.5l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 7.8l5-.7z"/></svg>', t('abilities'), t('abilSub'))}
    ${it('natures', '#E8A21B', '<svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><path d="M10 4v12M4 10h12"/></svg>', t('natures'), t('natSub'))}
    ${G.gen >= 3 && !['lgpe', 'pla', 'za', 'champions'].includes(G.id) ? it('ivcalc', '#1F8A70', '<svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><path d="M4 15l4-5 3 3 5-7"/></svg>', t('ivTitle'), t('ivSub')) : ''}
    ${G.vers.length > 1 && GD.enc && GD.enc.length ? it('excl', '#B23A48', '<svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"><path d="M3 5h6v10H3zM11 5h6v10h-6z"/></svg>', t('exclTitle'), t('exclSub')) : ''}
    ${teams().length >= 2 ? it('compare', '#2F6BD6', '<svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v12M13 4v12M3 8l4-4 4 4M9 12l4 4 4-4"/></svg>', t('compare'), t('cmpSub')) : ''}
  </div>`;
  v.acts = { // the hunt counters: +1 in place, or the whole hunt in a sheet
    hplus: (b) => {
      const sid = +b.dataset.s, h = hunts()[sid];
      if (!h) return;
      h.n++; setHunt(sid, h);
      const row = b.closest('.hhunt');
      row.querySelector('.hn').textContent = h.n.toLocaleString(locale());
      row.querySelector('small').textContent = t('huntShort', pct(huntChance(h) * 100));
    },
    hunt: (b) => { const sid = +b.dataset.s, h = hunts()[sid]; openShinyGuide(MON.get((h && h.p) || SP[sid].forms[0])); },
  };
}

