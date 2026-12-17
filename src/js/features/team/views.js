/* views */
function viewTeams() { return View({ title: '', large: true, gear: true, render: renderTeams, fresh: true }); }
function renderTeams(v) {
  v.title(t('tab_team'));
  const all = teams(), mine = all.filter((x) => x.game === G.id), other = all.filter((x) => x.game !== G.id);
  const plus = '<span class="ic" style="background:var(--accent)"><svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><path d="M10 4v12M4 10h12"/></svg></span>';
  const row = (tm, act) => `<button class="lrow" data-act="${act}" data-id="${tm.id}"><span class="grow">${esc(tm.name)}${act === 'switch' ? `<small>${esc(gameName(gameById(tm.game)))}</small>` : ''}<span class="minis team-minis">${tm.mons.map((mb) => spr(mb.pid, 44, mb.shiny)).join('') || `<small>${esc(t('noMembers'))}</small>`}</span></span>${ICON.chev}</button>`;
  v.sc.innerHTML = `<div class="lt"><div><h2>${esc(t('tab_team'))}</h2><p>${esc(t('teamSub'))}</p></div>${gamePill()}</div>
  ${mine.length ? `<div class="list">${mine.map((tm) => row(tm, 'open')).join('')}<button class="lrow" data-act="new">${plus}<span class="grow">${esc(t('newTeam'))}</span></button></div>`
    : `<div class="empty"><b>${esc(t('emptyTeams'))}</b>${esc(t('emptyTeamsTip', gameName(G)))}<div style="margin-top:14px"><button class="btn" data-act="new">${esc(t('newTeam'))}</button></div></div>`}
  <div class="list" style="margin-top:22px"><button class="lrow" data-act="import"><span class="ic" style="background:#636366"><svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3v10M6 9l4 4 4-4M4 16h12"/></svg></span><span class="grow">${esc(t('importTeam'))}<small>${esc(t('importSub'))}</small></span></button></div>
  ${all.length >= 2 ? `<div class="list" style="margin-top:12px"><button class="lrow" data-act="compare"><span class="ic" style="background:#2F6BD6"><svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v12M13 4v12M3.5 8 7 4l3.5 4M9.5 12l3.5 4 3.5-4"/></svg></span><span class="grow">${esc(t('compare'))}<small>${esc(t('compareSub'))}</small></span>${ICON.chev}</button></div>` : ''}
  ${other.length ? `<h3 class="sh">${esc(t('teamsOther'))}</h3><div class="list">${other.map((tm) => row(tm, 'switch')).join('')}</div>` : ''}`;
  v.acts = {
    new: () => {
      const arr = teams();
      const tm = { id: 't' + Date.now().toString(36), name: t('teamName', arr.filter((x) => x.game === G.id).length + 1), game: G.id, mons: [] };
      arr.push(tm);
      saveTeams(arr);
      push(viewTeam(tm.id));
    },
    open: (b) => push(viewTeam(b.dataset.id)),
    switch: async (b) => { const tm = teamById(b.dataset.id); if (tm) { await setGame(tm.game); push(viewTeam(tm.id)); } },
    import: () => openImport(),
    compare: () => push(viewCompare()),
  };
}
const TEAM_TABS = ['check', 'def', 'cov', 'stats', 'vs'];
function viewTeam(id) { const v = View({ title: '', back: true, render: renderTeam, route: ['team', id], fresh: true }); v.id = id; return v; }
function renderTeam(v) {
  const tm = teamById(v.id);
  if (!tm) { v.title(''); v.sc.innerHTML = `<div class="empty"><b>${esc(t('teamGone'))}</b></div>`; return; }
  v.title(tm.name);
  if (tm.game !== G.id) {
    const g = gameById(tm.game);
    v.sc.innerHTML = `<div class="empty"><b>${esc(tm.name)}</b>${esc(t('otherGame', gameName(g)))}<div style="margin-top:14px"><button class="btn" data-act="switch">${esc(t('switchGame', gameName(g)))}</button></div></div>`;
    v.acts = { switch: () => setGame(tm.game) };
    return;
  }
  const team = tm.mons;
  CK_RUN = ckRunFor(tm); // during a run, suggestions keep to what you can have by now
  CK_PLAY = !!ckProgress(tm); // a playthrough team (not a competitive one): HMs stay, natures are what you caught
  const tabs = isChamp() ? TEAM_TABS.filter((k) => k !== 'vs') : TEAM_TABS; // Champions has no trainers to face
  const tab = tabs.includes(store.get('teamtab')) ? store.get('teamtab') : 'check';
  if (isChamp() && !CGD) cgdReady().then((d) => { if (d && v.el.isConnected) v.render(); });
  const rules = isChamp() && team.length ? champRules(team) : [];
  if ((team.some((mb) => mb.item) || tab === 'check') && team.length && canHold()) needItems(v, tab === 'check'); // the check also reads which items each Pokémon holds on Showdown
  else if (tab === 'check' && team.length && !isChamp() && !USAGE[usageKey()] && !v.useLoad) { // no items (Gen 1): usage still says who is strong
    v.useLoad = ensureUsage().catch(() => {}).finally(() => refresh(v));
  }
  // quick levels for a playthrough team (Champions keeps everyone at 50); the run's cap marks who is over it
  const quickLv = !isChamp(), run = runOn() ? runOf() : null, nf = run && run.rules.cap && (runTeam(run) || {}).id === tm.id ? nextFight(run) : -1, cap = nf >= 0 ? capOf(nf) : 0;
  // a party of six: filled slots first, then placeholders; the next free one carries the label
  const slots = Array.from({ length: 6 }, (_, i) => {
    const mb = team[i];
    if (!mb) return `<button class="slot open${i === team.length ? ' next' : ''}" data-act="add" aria-label="${esc(t('addPkmn'))}">${ICON.plus}${i === team.length ? `<span>${esc(t('addShort'))}</span>` : ''}</button>`;
    const edit = `<button class="sedit" data-act="edit" data-i="${i}">${spr(mb.pid, 56, mb.shiny)}${mb.item && ITEMS && canHold() ? `<span class="sit">${itemIcon(mb.item, 22)}</span>` : ''}<span class="sn">${esc(monName(mb.pid))}</span>${quickLv ? '' : `<span class="sl">Lv. ${mb.lv}</span>`}${pills(memberTypes(mb), 'xs')}</button>`;
    if (!quickLv) return `<div class="slot fill">${edit}</div>`;
    // − and + for the level; a level up asks about new moves and evolutions
    const over = cap && mb.lv > cap;
    return `<div class="slot fill">${edit}<div class="lvstep"><button data-act="lvdn" data-i="${i}" aria-label="${esc(t('lvDown', monName(mb.pid)))}"${mb.lv <= 1 ? ' disabled' : ''}>−</button><b class="${over ? 'over' : ''}" aria-live="polite">Lv. ${mb.lv}</b><button data-act="lvup" data-i="${i}" aria-label="${esc(t('lvUp', monName(mb.pid)))}"${mb.lv >= 100 ? ' disabled' : ''}>+</button></div></div>`;
  }).join('');
  let body = '';
  if (!team.length) body = `<p class="note">${esc(t('teamEmptyTip'))}</p>`;
  else if (tab === 'vs') { needTrainerPics(v); body = teamVsHtml(tm); }
  else if (tab === 'check') body = teamCheckHtml(team, tm);
  else if (tab === 'def') body = teamDefense(team);
  else if (tab === 'cov') body = teamCoverage(team);
  else if (tab === 'stats') body = teamStatsHtml(team);
  const sug = team.length && team.length < 6 ? teamSuggestions(team) : [];
  v.sc.innerHTML = `<div class="subbar"><span>${esc(t('nPkmn', team.length))} · ${esc(gameShort(G))}</span><span></span></div>
  <div class="tgrid">${slots}</div>
  ${isChamp() && team.length ? `<div class="crule">${rules.length ? rules.map(([k, x]) => `<p class="${k}">${esc(x)}</p>`).join('') : `<p class="ok">${esc(t('chRulesOk'))}</p>`}</div>` : ''}
  ${team.length ? `<div class="pad"><div class="seg" role="tablist" aria-label="${esc(t('analysis'))}">${tabs.map((k) => `<button role="tab" aria-selected="${k === tab}" data-act="tt" data-k="${k}" class="${k === tab ? 'on' : ''}">${esc(t('tt_' + k))}</button>`).join('')}</div></div>` : ''}
  <div class="ttb">${body}</div>
  ${team.length ? timelineHtml(team) : ''}
  ${sug.length ? `<h3 class="sh">${esc(t('suggestions'))}<b>${esc(t('inGame', gameShort(G)))}</b></h3><div class="card">${sug.map((r) => `<div class="crow sugrow"><button class="sugmain" data-pid="${r.pid}">${spr(r.pid, 48)}<span class="grow"><span class="ctop"><b>${esc(monName(r.pid))}</b>${pills(typesOf(MON.get(r.pid)), 'xs')}</span>${r.res.length ? `<small>${esc(t('sugResists'))} ${r.res.map((x) => esc(tname(x))).join(', ')}</small>` : ''}${r.hit.length ? `<small>${esc(t('sugHits'))} ${r.hit.map((x) => esc(tname(x))).join(', ')}</small>` : ''}${r.role ? `<small>${esc(t('ckSugRole', t('ckRoleName', r.role)))}</small>` : ''}</span></button><button class="addbtn" data-act="addsug" data-p="${r.pid}" aria-label="${esc(t('addPkmn'))}"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M10 4v12M4 10h12"/></svg></button></div>`).join('')}</div>${noteI(t('sugNoteShort'), t('sugNote'))}` : ''}
  <h3 class="sh">${esc(t('teamActions'))}</h3><div class="list">
    <button class="lrow" data-act="rename"><span class="grow">${esc(t('rename'))}</span>${ICON.chev}</button>
    ${team.length ? `<button class="lrow" data-act="share"><span class="grow">${esc(t('shareTeam'))}</span>${ICON.chev}</button>` : ''}
    ${team.length ? `<button class="lrow" data-act="export"><span class="grow">${esc(t('exportTeam'))}</span>${ICON.chev}</button>` : ''}
    ${team.length < 6 ? `<button class="lrow" data-act="importin"><span class="grow">${esc(t('importTeam'))}</span>${ICON.chev}</button>` : ''}
    ${isChamp() && CGD && CGD.teams.length ? `<button class="lrow" data-act="metateams"><span class="grow">${esc(t('chImportMeta'))}</span>${ICON.chev}</button>` : ''}
    <button class="lrow" data-act="del"><span class="grow" style="color:#d1373a">${esc(t('deleteTeam'))}</span></button>
  </div>`;
  const add = (pid) => {
    if (tm.mons.length >= 6) { toast(t('teamFull')); return; }
    if (isChamp() && tm.mons.some((x) => MON.get(x.pid).sid === MON.get(pid).sid)) { toast(t('chSpeciesTaken', monName(pid))); return; } // one of each Pokémon
    tm.mons.push(newMember(pid)); saveTeams(); renderInPlace(v);
  };
  const keep = () => { renderInPlace(v); };
  const ck = (fn) => { const s0 = JSON.stringify(tm.mons); if (fn()) { ckPush(tm, s0); keep(); } };
  v.acts = {
    tt: (b) => { store.set('teamtab', b.dataset.k); renderInPlace(v); },
    add: () => pickPokemon(add),
    addsug: (b) => add(+b.dataset.p),
    // every change from the Check tab can be undone
    ckrole: (b) => { const s0 = JSON.stringify(tm.mons); ckRolePick(tm, +b.dataset.i, () => { ckPush(tm, s0); keep(); }); },
    ckitem: (b) => ck(() => ckItemSwap(tm, b)),
    ckfmt: (b) => { store.set('ckfmt', b.dataset.f); keep(); },
    ckmeta: (b) => ck(() => ckMetaAdd(tm, b)),
    ckspread: (b) => ck(() => ckSpreadSet(tm, b)),
    ckrun: () => { store.set('ckrun', !CK_RUN); keep(); },
    ckab: (b) => ck(() => ckSetField(tm, b, 'ab')),
    cktera: (b) => ck(() => ckSetField(tm, b, 'tera')),
    ckmt: () => ckMetaTest(tm, v),
    ckgrp: (b) => { ckToggle(tm, b.dataset.g); keep(); },
    ckswap: (b) => ck(() => ckSwap(tm, b)),
    ckswapmon: (b) => ck(() => ckSwapMon(tm, b)),
    ckplay: () => { ckSetPlay(tm, true); keep(); },
    ckcomp: () => { ckSetPlay(tm, false); keep(); },
    ckopt: () => { if (ckOptimise(tm)) keep(); },
    ckundo: () => { if (ckUndo(tm)) keep(); },
    edit: (b) => push(viewMember(tm.id, +b.dataset.i)),
    lvup: (b) => levelStep(v, +b.dataset.i, 1),
    lvdn: (b) => levelStep(v, +b.dataset.i, -1),
    vsOpen: (b) => {
      const k = vsKey(GD.boss[+b.dataset.b]);
      tm.vsKey = tm.vsKey === k ? '' : k;
      delete tm.vs;
      saveTeams();
      const y = v.sc.scrollTop;
      v.render();
      v.sc.scrollTop = y;
    },
    calc: (b) => openCalc(tm, +b.dataset.b, +b.dataset.k),
    vsf: (b) => { store.set('vsf', b.dataset.g); renderInPlace(v); },
    vslv: (b) => { store.set('vslv', b.dataset.m); renderInPlace(v); },
    rename: () => openRename(tm, () => v.render()),
    export: () => openExport(tm),
    share: () => shareTeam(tm),
    importin: () => openImport(tm.id),
    metateams: () => openSheet(t('chTeams'), `<p class="note" style="margin-top:0">${esc(t('chTeamsSub', CGD.teams.length))}</p><div class="list">${CGD.teams.map(champTeamRow).join('')}</div>`, (e) => {
      const el = e.target.closest('[data-act=cteam]');
      if (el) champTeamSheet(CGD.teams[+el.dataset.k]);
    }),
    del: () => openDelete(tm, () => pop()),
  };
}
// what each member gets next: evolutions that are possible in this game, and the next level-up moves
function timelineHtml(team) {
  const rows = team.map((mb) => {
    const ok = evoHere;
    const evo = (EVO_FROM.get(mb.pid) || []).filter(([tp]) => MON.has(tp) && inGame(MON.get(tp).sid)).map(([tp, ms]) => { const m = ms.find(ok); return m ? (m[5] ? (m[5] > mb.lv ? t('evoAt', monName(tp), m[5]) : t('evoNow', monName(tp))) : `${monName(tp)}: ${evoText(m)}`) : ''; }).filter(Boolean);
    const lf = learnFor(MON.get(mb.pid)), next = lf ? lf.L[0].filter(([l, id]) => l > mb.lv && MOVE.has(id)).sort((a, b) => a[0] - b[0]).slice(0, 3) : [];
    if (!evo.length && !next.length) return '';
    return `<div class="erow">${spr(mb.pid, 40, mb.shiny)}<div class="grow"><b>${esc(monName(mb.pid))}</b>${evo.length ? `<div class="meta">${esc(evo.join(' · '))}</div>` : ''}${next.length ? `<div class="meta">${next.map(([l, id]) => `<span class="tag">Lv. ${l}</span><span>${esc(mv(id).name)}</span>`).join('')}</div>` : ''}</div></div>`;
  }).join('');
  return rows ? `<h3 class="sh">${esc(t('comingUp'))}</h3><div class="card">${rows}</div>` : '';
}
const multSym = (x) => (x === 1 ? '' : x === 0 ? '0' : multTxt(x));
const multCls = (x) => (x === 0 ? 'di' : x >= 4 ? 'dw4' : x > 1 ? 'dw' : x <= 0.25 ? 'dr4' : x < 1 ? 'dr' : '');
function teamDefense(team) {
  const rows = defTable(team), bad = sharedWeak(rows);
  return `${bad.length ? `<div class="card picks" style="margin-top:12px">${bad.map((r) => `<div class="pk">${pill(r.at, 'sm')}<span>${esc(t('weakCount', r.weak, r.res))}</span></div>`).join('')}</div>` : `<p class="note">${esc(t('noBigWeak'))}</p>`}
  <div class="card deft" style="margin-top:12px"><table><thead><tr><th></th>${team.map((mb) => `<th>${spr(mb.pid, 36, mb.shiny)}</th>`).join('')}<th class="cnt" title="${esc(t('weakShort'))}">−</th><th class="cnt" title="${esc(t('resShort'))}">+</th></tr></thead>
  <tbody>${rows.map((r) => `<tr class="${bad.includes(r) ? 'hot' : ''}"><th>${pill(r.at, 'xs')}</th>${r.mult.map((x) => `<td class="${multCls(x)}">${multSym(x)}</td>`).join('')}<td class="cnt w">${r.weak ? `<b>${r.weak}</b>` : ''}</td><td class="cnt r">${r.res || ''}</td></tr>`).join('')}</tbody></table></div>
  ${noteI(t('defNoteShort'), t('defNote'))}`;
}
function teamCoverage(team) {
  if (!team.some((mb) => memberMoves(mb).some(isAttack))) return `<p class="note">${esc(t('noMovesYet'))}</p>`;
  const cov = coverage(team), gaps = cov.filter((c) => c.best < 2);
  return `${gaps.length ? `<h3 class="sh">${esc(t('gaps'))}</h3><div class="card picks"><div class="tps">${gaps.map((c) => pill(c.dt, 'sm')).join('')}</div><p style="margin:8px 0 0">${esc(t('gapsTip'))}</p></div>` : `<p class="note">${esc(t('allCovered'))}</p>`}
  <h3 class="sh">${esc(t('covTitle'))}</h3><div class="card covgrid">${cov.map((c) => `<div class="covcell${c.best < 2 ? ' gap' : ''}">${pill(c.dt, 'xs')}<b>${c.n || '–'}</b></div>`).join('')}</div>
  <h3 class="sh">${esc(t('movesOf'))}</h3><div class="card">${team.map((mb) => { const ms = memberMoves(mb); return `<div class="erow">${spr(mb.pid, 40, mb.shiny)}<div class="grow"><b>${esc(monName(mb.pid))}</b>${ms.length ? `<div class="mv2">${ms.map((o) => `<button data-move="${o.id}">${pill(o.type, 'xs')}<span>${esc(o.name)}</span></button>`).join('')}</div>` : `<div class="meta">${esc(t('none'))}</div>`}</div></div>`; }).join('')}</div>
  <p class="note">${esc(t('covNote'))}</p>`;
}
function teamStatsHtml(team) {
  const S = t('statsShort');
  const rows = team.map((mb) => ({ mb, st: memberStats(mb) }));
  const scarf = (mb) => mb.item === SCARF && G.gen >= 4 && canHold();
  rows.forEach((r) => { r.spe = scarf(r.mb) ? Math.floor(r.st.spe * 1.5) : r.st.spe; });
  const order = rows.slice().sort((a, c) => c.spe - a.spe);
  return `<div class="card" style="margin-top:12px;overflow-x:auto"><table class="rng tstats"><thead><tr><th></th>${S.map((s) => `<th>${esc(s)}</th>`).join('')}</tr></thead><tbody>${rows.map(({ mb, st }) => `<tr><td>${spr(mb.pid, 34, mb.shiny)}<span class="lvs">${mb.lv}</span></td>${STAT_KEYS.map((k) => `<td>${st[k]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <h3 class="sh">${esc(t('speedOrder'))}</h3><div class="card">${order.map(({ mb, spe }, i) => `<div class="lrow"><span class="num" style="width:22px;color:var(--ink3);font:700 14px var(--round)">${i + 1}</span>${spr(mb.pid, 34, mb.shiny)}<span class="grow">${esc(monName(mb.pid))}${scarf(mb) ? ` <span class="tag">${esc(t('scarf'))} ×1.5</span>` : ''}</span><b>${spe}</b></div>`).join('')}</div>
  <p class="note">${esc(t('statsNote'))}</p>`;
}
// every battle of the game, grouped by place in story order, with how many opponents your team answers
const VS_GROUP = { gym: 'gym', trials: 'gym', e4: 'league', champ: 'league', rival: 'rival', evil: 'evil' };
const vsGroup = (b) => VS_GROUP[b.c] || 'other';
const vsKey = (b) => [b.id, b.v || 0, b.l, b.n].join('|');
function vsGroupName(g) {
  if (g === 'all' || g === 'league') return t('vsg_' + g);
  if (g === 'gym') return GD.boss.some((b) => b.c === 'trials') || G.id === 'sm' || G.id === 'usum' ? t('bcat').trials : t('bcat').gym;
  return t('bcat')[g] || t('bcat').other;
}
// the team's own starter decides which team the rival brings
function teamStarter(tm) {
  const st = STARTERS[G.id];
  if (!st || G.id === 'y') return '';
  const chains = st.map((sid) => SP[sid] && SP[sid].chain);
  for (const mb of tm.mons) { const i = chains.indexOf(SP[MON.get(mb.pid).sid].chain); if (i >= 0) return ['grass', 'fire', 'water'][i]; }
  return '';
}
function teamVsHtml(tm) {
  if (!GD.boss.length) return `<div class="empty"><b>${esc(t('noGymTitle'))}</b>${esc(t('noGymTip', gameName(G)))}</div>`;
  if (tm.vs != null && !tm.vsKey) { // older teams kept a list position; one duplicate battle in Black & White was removed since
    const i = tm.game === 'bw' && tm.vs >= 5 ? tm.vs - 1 : tm.vs;
    if (GD.boss[i]) tm.vsKey = vsKey(GD.boss[i]);
    delete tm.vs;
    saveTeams();
  }
  const order = ['gym', 'league', 'rival', 'evil', 'other'];
  const groups = [...new Set(GD.boss.map(vsGroup))].sort((a, c) => order.indexOf(a) - order.indexOf(c));
  let f = store.get('vsf', 'all');
  if (f !== 'all' && !groups.includes(f)) f = 'all';
  const match = store.get('vslv', 'own') === 'match', starter = teamStarter(tm);
  const mine = tm.mons.map(memberFighter), atLv = new Map();
  // with "opponent's level" every member fights at least at the opponent's level
  const me = (i, lv) => {
    const mb = tm.mons[i];
    if (!match || clampN(mb.lv, 1, 100) >= lv) return mine[i];
    const k = i + ':' + lv;
    if (!atLv.has(k)) atLv.set(k, fighter(mb.pid, lv, memberStats({ ...mb, lv }), memberMoves(mb), memberAbil(mb)));
    return atLv.get(k);
  };
  const fights = (fo) => tm.mons.map((_, i) => ({ i, r: duel(me(i, fo.lv), fo) }));
  const all = GD.boss.map((b, i) => {
    const team = bossTeam(b, starter), foes = team.map(foeFighter);
    const ok = foes.filter((fo) => fights(fo).some((x) => x.r.win)).length;
    return { b, i, team, foes, ok, g: vsGroup(b) };
  }).filter((it) => it.team.length);
  const count = (g) => { const xs = all.filter((it) => g === 'all' || it.g === g); return [xs.filter((it) => it.ok === it.team.length).length, xs.length]; };
  const list = all.filter((it) => f === 'all' || it.g === f);
  const blocks = [];
  for (const it of list) {
    const loc = bossLoc(it.b.l) || '—', last = blocks[blocks.length - 1];
    if (last && last.loc === loc) last.items.push(it);
    else blocks.push({ loc, items: [it] });
  }
  const avgLv = tm.mons.length ? tm.mons.reduce((a, mb) => a + clampN(mb.lv, 1, 100), 0) / tm.mons.length : 0;
  const row = (it) => {
    const { b, i, team, ok } = it, n = team.length, open = vsKey(b) === tm.vsKey;
    const lvs = team.map((p) => p[1]), lo = Math.min(...lvs), hi = Math.max(...lvs);
    const sub = [f === 'all' ? vsGroupName(vsGroup(b)) : '', lo === hi ? `Lv. ${hi}` : `Lv. ${lo}–${hi}`, b.d ? t('double') : ''].filter(Boolean).join(' · ');
    const under = !match && avgLv && lvs.reduce((a, x) => a + x, 0) / n - avgLv >= 8 ? Math.round(lvs.reduce((a, x) => a + x, 0) / n - avgLv) : 0;
    return `<button class="vstr${open ? ' open' : ''}" data-act="vsOpen" data-b="${i}" aria-expanded="${open}">${trainerAv(b, 42, team, starter)}<span class="grow"><span class="ctop"><b>${esc(bossName(b.n))}</b>${verBadge(b.v)}</span><small>${esc(sub)}</small></span><span class="score ${ok === n ? 'full' : ok * 2 >= n ? 'part' : 'low'}" aria-label="${esc(t('vsResult', ok, n))}">${ok}/${n}</span>${ICON.chev}</button>${open ? vsDetail(tm, it, fights, under) : ''}`;
  };
  const tile = (g) => { const [a, n] = count(g); return `<button class="vstile${g === f ? ' on' : ''}" data-act="vsf" data-g="${g}" aria-pressed="${g === f}"><b>${esc(vsGroupName(g))}</b><small>${esc(t('vsReadyShort', a, n))}</small></button>`; };
  return `<div class="vstiles" role="group">${['all', ...groups].map(tile).join('')}</div>
  <div class="pad"><div class="seg" role="group" aria-label="${esc(t('vsLvLabel'))}"><button data-act="vslv" data-m="own" class="${match ? '' : 'on'}">${esc(t('vsLvOwn'))}</button><button data-act="vslv" data-m="match" class="${match ? 'on' : ''}">${esc(t('vsLvMatch'))}</button></div></div>
  ${match ? noteI(t('vsLvNoteShort'), t('vsLvNote')) : ''}
  ${blocks.map((bl) => `<h3 class="sh">${esc(bl.loc)}</h3><div class="card">${bl.items.map(row).join('')}</div>`).join('')}
  ${noteI(t('vsNoteShort'), t('vsNote'))}`;
}
function vsDetail(tm, it, fights, under) {
  return `<div class="vsdet">${under ? `<p class="vsunder">${esc(t('vsUnder', under))}</p>` : ''}${it.team.map((p, k) => {
    const foe = it.foes[k], res = fights(foe);
    const best = res.filter((x) => x.r.win).sort((a, c) => byAnswer(a.r, c.r)).slice(0, 2);
    let hint = '';
    if (!best.some((x) => x.r.eff >= 2) && (!best.length || best[0].r.left < 0.4)) {
      // only when the fight is hard: members that lose although one of their usable moves is super effective
      const match = store.get('vslv', 'own') === 'match';
      const lvOf = (i) => (match ? Math.max(clampN(tm.mons[i].lv, 1, 100), foe.lv) : clampN(tm.mons[i].lv, 1, 100));
      const se = res.filter((x) => !x.r.win).map(({ i }) => ({ i, o: memberMoves(tm.mons[i]).find((o) => o.power && o.cat !== 1 && o.flag !== 1 && isAttack(o) && effVs(o.type, foe.types, foe.ab) >= 2) })).filter((x) => x.o);
      const weak = typeIds().filter((x) => effVs(x, foe.types, foe.ab) >= 2);
      const line = (key, xs) => (xs.length ? `<div class="vshint">${esc(t(key))}: ${xs.slice(0, 3).map((x) => `${esc(monName(tm.mons[x.i].pid))} (${esc(x.o.name)})`).join(', ')}</div>` : '');
      if (se.length) hint = line('seButWeak', se.filter((x) => lvOf(x.i) < foe.lv)) + line('seButLoses', se.filter((x) => lvOf(x.i) >= foe.lv));
      else if (weak.length) hint = `<div class="vshint">${esc(t('seWould'))} ${pills(weak, 'xs')}</div>`;
    }
    return `<div class="crow vsrow"><button class="vsfoe" data-pid="${p[0]}">${spr(p[0], 46)}<span class="grow"><span class="ctop"><b>${esc(monName(p[0]))}</b><span class="lv">Lv. ${p[1]}</span></span>${pills(typesOf(MON.get(p[0])), 'xs')}</span></button><button class="calcbtn" data-act="calc" data-b="${it.i}" data-k="${k}" aria-label="${esc(t('calcTitle'))}: ${esc(monName(p[0]))}">${ICON.calc}</button>
      <span class="vsans">${best.map(({ i, r }) => `<span class="ans">${spr(tm.mons[i].pid, 30, tm.mons[i].shiny)}<span><b>${esc(monName(tm.mons[i].pid))}</b><small>${esc(r.mo ? r.mo.name : moveName(r.mv))}${r.eff >= 2 ? ` <span class="effx">${multTxt(r.eff)}</span>` : r.inEff <= 0.5 ? ` <span class="resx">${esc(t('resists'))}</span>` : ''} · ${esc(t('hpLeft', pct(Math.max(1, Math.round(r.left * 100)))))}</small></span></span>`).join('')}${best.length ? '' : `<span class="noans">${esc(t('noAnswer'))}</span>`}</span>${hint}</div>`;
  }).join('')}</div>`;
}
