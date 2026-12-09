/* ---------------- compare two teams ---------------- */
const modeOf = (g) => (!g ? statMode() : g.id === CHAMP ? 'sp' : g.gen <= 2 ? 'dv' : g.id === 'lgpe' ? 'av' : 'ev');
// a member measured in the current game's stat system (teams can come from any game)
function cmpMember(mb, gameId) {
  const from = modeOf(gameById(gameId)), to = statMode();
  if (from === to) return mb;
  let ev = Array(6).fill(0);
  const src = from === 'sp' ? mb.ev.map(spToEv) : mb.ev, f2 = from === 'sp' ? 'ev' : from; // stat points read as EVs
  if (to === 'ev' && f2 === 'ev') ev = src.slice();
  if (to === 'ev' && f2 === 'dv') ev = src.map((x) => Math.round(Math.min(252, (Math.sqrt(x) * 252) / 256)));
  if (to === 'dv' && f2 === 'ev') ev = src.map((x) => Math.min(65535, Math.round(((x / 252) * 256) ** 2)));
  if (to === 'sp') ev = spFit((f2 === 'dv' ? src.map((x) => Math.round(Math.min(252, (Math.sqrt(x) * 252) / 256))) : f2 === 'ev' ? src : Array(6).fill(0)).map(evToSp));
  return { ...mb, lv: to === 'sp' ? 50 : mb.lv, iv: Array(6).fill(ivCap()), ev };
}
function teamMetrics(tm) {
  const team = tm.mons.filter((mb) => MON.has(mb.pid)).map((mb) => cmpMember(mb, tm.game));
  const rows = defTable(team), moves = team.some((mb) => memberMoves(mb).some(isAttack));
  const cov = moves ? coverage(team) : null;
  const spe = team.map((mb) => [mb, memberStats(mb).spe]).sort((a, c) => c[1] - a[1])[0] || null;
  let ready = null;
  if (GD.boss.length && team.length) {
    const mine = team.map(memberFighter);
    let ok = 0, n = 0;
    for (const b of GD.boss) {
      const foes = bossTeam(b).map(foeFighter);
      if (!foes.length) continue;
      n++;
      if (foes.every((f) => mine.some((me) => duel(me, f).win))) ok++;
    }
    ready = [ok, n];
  }
  return {
    team, rows, n: team.length,
    weak: sharedWeak(rows).length,
    res2: rows.filter((r) => r.res >= 2).length,
    cover: cov ? cov.filter((c) => c.best >= 2).length : null,
    gaps: cov ? cov.filter((c) => c.best < 2).length : null,
    hit: new Set(cov ? cov.filter((c) => c.best >= 2).map((c) => c.dt) : []),
    bst: team.length ? Math.round(team.reduce((a, mb) => a + MON.get(mb.pid).stats.reduce((x, y) => x + y, 0), 0) / team.length) : null,
    spe, ready,
  };
}
function viewCompare() { return View({ title: '', back: true, render: renderCompare, route: ['page', 'compare'] }); }
function renderCompare(v) {
  v.title(t('compare'));
  const all = teams();
  if (all.length < 2) { v.sc.innerHTML = `<div class="empty"><b>${esc(t('compare'))}</b>${esc(t('cmpNeed2'))}</div>`; return; }
  let [ia, ib] = store.get('cmp', []);
  if (!teamById(ia)) ia = (all.find((x) => x.game === G.id) || all[0]).id;
  if (!teamById(ib) || ib === ia) ib = (all.find((x) => x.id !== ia && x.game === G.id) || all.find((x) => x.id !== ia)).id;
  store.set('cmp', [ia, ib]);
  const A = teamById(ia), B = teamById(ib), ma = teamMetrics(A), mb = teamMetrics(B);
  const card = (tm, side) => { const g = gameById(tm.game); return `<button class="cmpteam" data-act="pick" data-s="${side}"><span class="cmplab">${side}</span><b>${esc(tm.name)}</b><small>${esc(g ? gameShort(g) : '')} · ${esc(t('nPkmn', tm.mons.length))}</small><span class="cmpminis">${tm.mons.map((x) => spr(x.pid, 30, x.shiny)).join('')}</span></button>`; };
  const line = (label, va, vb, better, fmt = (x) => x) => {
    let wa = '', wb = '';
    if (va != null && vb != null && va !== vb && better) { const aw = better === 'hi' ? va > vb : va < vb; wa = aw ? ' win' : ''; wb = aw ? '' : ' win'; }
    return `<div class="cmprow"><span class="cmpl">${esc(label)}</span><span class="cmpv${wa}">${va == null ? '–' : fmt(va)}</span><span class="cmpv${wb}">${vb == null ? '–' : fmt(vb)}</span></div>`;
  };
  const sp = (x) => `${x[1]}<small>${esc(monName(x[0].pid))}</small>`;
  const rd = (x) => `${x[0]}/${x[1]}`;
  const mixed = A.game !== G.id || B.game !== G.id;
  let h = `<div class="cmphead">${card(A, 'A')}${card(B, 'B')}</div>
  ${mixed ? noteI(t('cmpRulesShort', gameName(G)), t('cmpRules', gameName(G))) : ''}
  <h3 class="sh">${esc(t('cmpSummary'))}</h3><div class="card">
    <div class="cmprow hd"><span></span><span>A</span><span>B</span></div>
    ${line(t('cmpWeak'), ma.weak, mb.weak, 'lo')}
    ${line(t('cmpRes'), ma.res2, mb.res2, 'hi')}
    ${line(t('cmpCover'), ma.cover, mb.cover, 'hi')}
    ${line(t('cmpGaps'), ma.gaps, mb.gaps, 'lo')}
    ${line(t('cmpBst'), ma.bst, mb.bst, 'hi')}
    ${line(t('cmpSpeed'), ma.spe, mb.spe, null, sp)}
    ${ma.ready || mb.ready ? line(t('cmpReady', gameShort(G)), ma.ready ? ma.ready[0] : null, mb.ready ? mb.ready[0] : null, 'hi', (x) => x + (ma.ready ? `<small>/ ${ma.ready[1]}</small>` : '')) : ''}
  </div>`;
  const cell = (r) => `<span class="cmpcell">${r.weak ? `<span class="w">−${r.weak}</span>` : ''}${r.weak && r.res ? ' ' : ''}${r.res ? `<span class="r">+${r.res}</span>` : ''}${!r.weak && !r.res ? '<span style="color:var(--ink3)">·</span>' : ''}</span>`;
  h += `<h3 class="sh">${esc(t('cmpDefTitle'))}</h3><div class="card"><div class="cmprow hd"><span></span><span>A</span><span>B</span></div>${ma.rows.map((r, k) => `<div class="cmprow sm"><span>${pill(r.at, 'xs')}</span>${cell(r)}${cell(mb.rows[k])}</div>`).join('')}</div><p class="note">${esc(t('cmpDefNote'))}</p>`;
  if (ma.cover != null || mb.cover != null) {
    const ids = typeIds(), grp = (label, list) => (list.length ? `<div class="cmpgrp"><span>${esc(label)}</span>${list.map((x) => pill(x, 'xs')).join('')}</div>` : '');
    h += `<h3 class="sh">${esc(t('cmpCovTitle'))}</h3><div class="card">${grp(t('cmpOnly', 'A'), ids.filter((x) => ma.hit.has(x) && !mb.hit.has(x)))}${grp(t('cmpOnly', 'B'), ids.filter((x) => mb.hit.has(x) && !ma.hit.has(x)))}${grp(t('cmpBoth'), ids.filter((x) => ma.hit.has(x) && mb.hit.has(x)))}${grp(t('cmpNone'), ids.filter((x) => !ma.hit.has(x) && !mb.hit.has(x)))}</div>`;
  }
  v.sc.innerHTML = h;
  v.acts = {
    pick: (btn) => {
      const side = btn.dataset.s, other = side === 'A' ? ib : ia;
      const list = teams().filter((x) => x.id !== other);
      openSheet(t('pickTeam'), `<div class="list" style="margin-top:4px">${list.map((x) => { const g = gameById(x.game); return `<button class="lrow" data-tid="${x.id}"><span class="grow">${esc(x.name)}<small>${esc(g ? gameName(g) : '')}</small><span class="minis team-minis">${x.mons.map((m) => spr(m.pid, 30, m.shiny)).join('')}</span></span>${x.id === (side === 'A' ? ia : ib) ? ICON.check : ''}</button>`; }).join('')}</div>`, (e) => {
        const r = e.target.closest('[data-tid]');
        if (!r) return;
        store.set('cmp', side === 'A' ? [r.dataset.tid, ib] : [ia, r.dataset.tid]);
        closeSheet();
        v.render();
      });
    },
  };
}

