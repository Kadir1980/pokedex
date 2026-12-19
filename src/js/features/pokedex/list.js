/* ---------------- Pokédex list ---------------- */
function viewDex() { return View({ title: 'Pokédex', large: true, gear: true, render: renderDex, state: { q: '', types: [] }, fresh: true }); }
// filter button next to a search field, and the chosen types under it
const filterBtn = (n) => `<button class="fbtn${n ? ' on' : ''}" data-act="filter" aria-label="${esc(t('filter'))}${n ? ` (${n})` : ''}">${ICON.filter}${n ? `<b>${n}</b>` : ''}</button>`;
const filterSum = (types) => (types.length ? `${types.map((x) => `<button class="chip t on" style="${tvars(x)}" data-act="untype" data-t="${x}" aria-label="${esc(t('reset'))}: ${esc(tname(x))}">${esc(tname(x))}${ICON.x}</button>`).join('')}<button class="linkbtn" data-act="clearf">${esc(t('reset'))}</button>` : '');
function openTypeFilter(selected, max, onChange, title, hint) {
  const body = () => `<p class="note" style="margin:0 var(--gy) 12px var(--gx)">${esc(hint || (max > 1 ? t('typeHint2') : t('typeHint1')))}</p>
  <div class="tgridf">${typeIds().map((x) => `<button class="tbtn${selected.includes(x) ? ' on' : ''}" style="${tvars(x)}" data-t="${x}" aria-pressed="${selected.includes(x)}">${esc(tname(x))}</button>`).join('')}</div>
  <div class="pad" style="margin-top:16px"><button class="btn ghost" style="width:100%" data-x="reset"${selected.length ? '' : ' disabled'}>${esc(t('reset'))}</button></div>`;
  openSheet(title || t('filterType'), body(), (e) => {
    const b = e.target.closest('[data-t],[data-x]');
    if (!b) return;
    if (b.dataset.x === 'reset') selected.splice(0);
    else {
      const x = +b.dataset.t, i = selected.indexOf(x);
      if (i >= 0) selected.splice(i, 1);
      else { selected.push(x); while (selected.length > max) selected.shift(); }
    }
    $('#sheetBody').innerHTML = body();
    onChange();
  });
}
// sorting by base stats: 'bst' or a stat index ('0'..'5'; Gen 1 shows Special as '3')
const dexSort = () => store.get('dexsort', '');
const sortKeys = () => ['', 'bst', ...(G.gen === 1 ? ['0', '1', '2', '3', '5'] : ['0', '1', '2', '3', '4', '5'])];
const sortName = (k) => (k === '' ? t('sortNum') : k === 'bst' ? t('sortBst') : G.gen === 1 && k === '3' ? t('special') : t('stats')[+k]);
function sortVal(pid, k) {
  const { s, special } = statsOf(MON.get(pid));
  if (k === 'bst') return G.gen === 1 ? s[0] + s[1] + s[2] + s[5] + special : s.reduce((a, b) => a + b, 0);
  return G.gen === 1 && k === '3' ? special : s[+k];
}
const sortBtn = (k) => `<button class="fbtn${k ? ' on' : ''}" data-act="sort" aria-label="${esc(t('sortBy'))}${k ? `: ${esc(sortName(k))}` : ''}">${ICON.sort}</button>`;
function openDexSort(onChange) {
  const body = () => `<div class="list">${sortKeys().map((k) => `<button class="lrow" data-k="${k}" aria-pressed="${dexSort() === k}"><span class="grow">${esc(sortName(k))}</span>${dexSort() === k ? `<span class="tick">${ICON.check}</span>` : ''}</button>`).join('')}</div>`;
  openSheet(t('sortBy'), body(), (e) => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    store.set('dexsort', b.dataset.k);
    closeSheet();
    onChange();
  });
}
function renderDex(v) {
  v.title('Pokédex');
  const mode = store.get('mode', 'regional');
  const regionLabel = shortDex(dexName(G.dex[0])) + (G.dex.length > 1 ? ' +' + (G.dex.length - 1) : '');
  const types = (v.state.types = (v.state.types || []).filter((x) => typeIds().includes(x)));
  v.sc.innerHTML = `<div class="lt"><h2>Pokédex</h2>${gamePill()}</div>
  <div class="pad"><div class="sbar"><label class="search">${ICON.search}<input type="search" placeholder="${esc(t('searchDex'))}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-label="${esc(t('searchDexAria'))}" value="${esc(v.state.q)}"></label>${sortBtn(dexSort())}${filterBtn(types.length)}</div>
  <div class="seg" role="group" aria-label="${esc(t('whichDex'))}"><button data-act="mode" data-m="regional" class="${mode === 'regional' ? 'on' : ''}">${esc(regionLabel)}</button>${runAvail() && G.enc ? `<button data-act="mode" data-m="catch" class="${mode === 'catch' ? 'on' : ''}">${esc(t('catchable'))}</button>` : ''}<button data-act="mode" data-m="national" class="${mode === 'national' ? 'on' : ''}">${esc(t('national'))}</button></div></div>
  <div class="fsum" role="group" aria-label="${esc(t('typeFilter'))}"${types.length ? '' : ' hidden'}>${filterSum(types)}</div>
  <div class="fsum ssum"${dexSort() ? '' : ' hidden'}>${sortSum()}</div>
  <div class="dexOut"></div>`;
  const inp = v.sc.querySelector('input');
  let deb;
  inp.addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(() => { v.state.q = inp.value; dexList(v); }, 90); });
  const refresh = () => {
    const n = v.state.types.length;
    v.sc.querySelector('.fbtn').outerHTML = filterBtn(n);
    const sum = v.sc.querySelector('.fsum');
    sum.innerHTML = filterSum(v.state.types);
    sum.hidden = !n;
    dexList(v);
  };
  v.acts = {
    mode: (b) => { store.set('mode', b.dataset.m); v.render(); },
    missing: () => { v.state.missing = !v.state.missing; dexList(v); },
    filter: () => openTypeFilter(v.state.types, 2, refresh),
    untype: (b) => { v.state.types = v.state.types.filter((x) => x !== +b.dataset.t); refresh(); },
    clearf: () => { v.state.types = []; refresh(); },
    sort: () => openDexSort(resort),
    clearrecent: () => { store.set('recent', []); dexList(v); },
    unsort: () => { store.set('dexsort', ''); resort(); },
  };
  const resort = () => {
    v.sc.querySelector('[data-act=sort]').outerHTML = sortBtn(dexSort());
    const ss = v.sc.querySelector('.ssum');
    ss.innerHTML = sortSum();
    ss.hidden = !dexSort();
    dexList(v);
  };
  dexList(v);
}
const sortSum = () => (dexSort() && sortKeys().includes(dexSort()) ? `<button class="chip on" data-act="unsort" aria-label="${esc(t('reset'))}: ${esc(sortName(dexSort()))}">${ICON.sort}${esc(t('sortedBy', sortName(dexSort())))}${ICON.x}</button>` : '');
function searchOthers(v) {
  const q = norm(v.state.q || ''), lim = 5, out = [];
  const add = (title, rows) => { if (rows.length) out.push(`<h3 class="sh">${esc(title)}<b>${rows.length > lim ? `${lim} / ${rows.length}` : rows.length}</b></h3><div class="list">${rows.slice(0, lim).join('')}</div>`); };
  const hit = (...names) => names.some((n) => n && norm(n).includes(q));
  add(t('moves'), [...GD.moveSet].map(mv).filter((o) => o && hit(o.name, MOVE.get(o.id).name)).sort((a, b) => a.name.localeCompare(b.name, locale())).map((o) => `<button class="lrow" data-move="${o.id}">${cat(o.cat)}<span class="grow">${esc(o.name)}</span>${pill(o.type, 'xs')}${ICON.chev}</button>`));
  if (gameHasAbil()) add(t('abilities'), [...ABIL.values()].filter((a) => a.gen <= G.gen && hit(abilName(a.id), a.name)).map((a) => `<button class="lrow" data-abil="${a.id}"><span class="grow">${esc(abilName(a.id))}<small class="clamp2">${esc(abilDesc(a.id))}</small></span>${ICON.chev}</button>`));
  if (itemsReady()) add(t('items'), [...IG[G.id].set].map(itemObj).filter((o) => o && hit(itemName(o.id), o.en, itemOldNames(o.id))).map((o) => `<button class="lrow" data-item="${o.id}">${itemIcon(o.id, 28)}<span class="grow">${esc(itemName(o.id))}</span>${ICON.chev}</button>`));
  else if (!v.searchItems) { v.searchItems = true; ensureItems().then(() => { if (v.el.isConnected) dexList(v); }).catch(() => {}); }
  add(t('trainers'), GD.boss.map((b, i) => i).filter((i) => hit(bossName(GD.boss[i].n), GD.boss[i].n)).map((i) => `<button class="lrow" data-boss="${i}"><span class="grow">${esc(bossName(GD.boss[i].n))}<small>${esc(bossLoc(GD.boss[i].l))}</small></span>${ICON.chev}</button>`));
  if (GD.byArea) add(t('locations'), [...GD.byArea.keys()].filter((a) => hit(areaName(a), GD.areas[a])).map((a) => `<button class="lrow" data-area="${a}"><span class="grow">${esc(areaName(a))}</span>${ICON.chev}</button>`));
  return out.join('');
}
// the Pokémon opened last, newest first, one per species, across games (each game shows the ones it has)
function noteRecent(pid) {
  const m = MON.get(pid);
  if (!m) return;
  const list = store.get('recent', []).filter((p) => MON.has(p) && MON.get(p).sid !== m.sid);
  list.unshift(pid);
  store.set('recent', list.slice(0, 20));
}
function recentStrip() {
  const list = store.get('recent', []).filter((p) => MON.has(p) && inGame(MON.get(p).sid)).slice(0, 12);
  if (!list.length) return '';
  return `<h3 class="sh">${esc(t('recentTitle'))}<button class="linkbtn" data-act="clearrecent">${esc(t('recentClear'))}</button></h3><div class="recent">${list.map((p) => `<button class="rcm" data-pid="${p}">${spr(p, 56)}<span>${esc(monName(p))}</span></button>`).join('')}</div>`;
}
// caught (1) and shiny (2) marks per game, for a Living Dex checklist
const marksAll = () => store.get('dexmarks', {});
const liveDex = () => !!store.get('livedex', false);
const marks = () => (liveDex() ? marksAll()[G.id] || {} : {});
function setMark(sid, val) { const all = marksAll(), m = all[G.id] || {}; if (val) m[sid] = val; else delete m[sid]; all[G.id] = m; store.set('dexmarks', all); }
function dexList(v) {
  let mode = store.get('mode', 'regional');
  if (mode === 'catch' && !(runAvail() && G.enc)) mode = 'regional';
  const cs = mode === 'catch' ? catchableSet() : null, mks = marks();
  const q = norm(v.state.q || ''), qn = (v.state.q || '').replace(/[^0-9]/g, ''), tys = v.state.types || [];
  const ok = (sid, n) => {
    const sp = SP[sid];
    if (!sp || (cs && !cs.has(sid)) || (v.state.missing && liveDex() && mks[sid])) return false;
    if (q) {
      const byNum = qn && (+qn === n || +qn === sid);
      if (!byNum && !norm(spName(sid)).includes(q) && !norm(sp.name).includes(q)) return false;
    }
    if (tys.length) { const ts = typesOf(MON.get(sp.forms[0])); if (!tys.every((x) => ts.includes(x))) return false; }
    return true;
  };
  const groups = [];
  if (mode === 'regional' || mode === 'catch') {
    const seen = new Set();
    for (const d of G.dex) {
      const rows = (C.dex[d[0]] || []).filter(([n, s]) => { seen.add(s); return ok(s, n); });
      if (rows.length) groups.push([G.dex.length > 1 ? dexName(d) : '', rows]);
    }
    if (q || qn || cs) {
      const extra = [];
      for (let s = 1; s < SP.length; s++) if (!seen.has(s) && ok(s, s)) extra.push([s, s]);
      if (extra.length) groups.push([t('outside'), extra, 4]);
    }
  } else {
    const rows = [];
    for (let s = 1; s < SP.length; s++) if (ok(s, s)) rows.push([s, s]);
    groups.push(['', rows]);
  }
  const w = mode === 'regional' ? 3 : 4, sk = sortKeys().includes(dexSort()) ? dexSort() : '';
  if (sk) { // one list from the strongest down; the number column keeps each Pokémon's own number
    const all = [], once = new Set();
    for (const [, rows, gw] of groups) for (const r of rows) if (!once.has(r[1]) && once.add(r[1])) all.push([r[0], r[1], sortVal(SP[r[1]].forms[0], sk), gw]);
    all.sort((a, b) => b[2] - a[2] || a[0] - b[0]);
    groups.splice(0, groups.length, ['', all]);
  }
  let total = 0;
  let html = groups.map(([name, rows, ww]) => {
    total += rows.length;
    return `${name ? `<h3 class="sh">${esc(name)}<b>${rows.length}</b></h3>` : ''}<div class="list">${rows.map(([n, s, sv, rw]) => {
      const m = MON.get(SP[s].forms[0]);
      const mk = mks[s];
      return `<button class="row${(mode === 'national' || ww || rw) && !inGame(s) ? ' out' : ''}" data-pid="${m.pid}"><span class="num">#${pad(n, rw || ww || w)}</span>${spr(m.pid, 58, mk === 2)}<span class="nm">${esc(spName(s))}${mk ? `<span class="mk${mk === 2 ? ' sh' : ''}" aria-label="${esc(t(mk === 2 ? 'markShiny' : 'markCaught'))}">${mk === 2 ? '✦' : '✓'}</span>` : ''}</span>${pills(typesOf(m), 'sm')}${sk ? `<b class="sval">${sv}</b>` : ''}</button>`;
    }).join('')}</div>`;
  }).join('');
  const nb = cs ? nextBoss() : -1;
  // Living Dex progress over the regional Pokédex
  let prog = '';
  if (liveDex() && mode === 'regional' && !q && !qn && !tys.length) {
    const all = new Set(); for (const d of G.dex) for (const [, sid] of C.dex[d[0]] || []) all.add(sid);
    const got = [...all].filter((sid) => mks[sid]).length;
    prog = `<div class="dexprog"><span>${esc(t('caughtOf', got, all.size))}</span><i><b style="width:${all.size ? (got / all.size) * 100 : 0}%"></b></i><button class="linkbtn" data-act="missing">${esc(t(v.state.missing ? 'showAll' : 'showMissing'))}</button></div>`;
  }
  const others = q.length >= 2 ? searchOthers(v) : '';
  if (!total && others) { v.sc.querySelector('.dexOut').innerHTML = others; return; }
  if (prog) html = prog + html;
  if (!q && !qn && !tys.length && !v.state.missing) html = recentStrip() + html;
  v.sc.querySelector('.dexOut').innerHTML = !total ? (prog || '') + `<div class="empty"><b>${esc(t('noMon'))}</b>${esc(t('noMonTip'))}</div>` : others ? `${html}${others}` : total ? `${mode === 'national' ? `<div class="count">${esc(t('countNat', total, gameName(G)))}</div>` : ''}${cs ? `<div class="count">${esc(nb >= 0 ? t('catchNote', total, bossName(GD.boss[nb].n)) : t('catchAll', total))}</div>` : ''}${html}` : `<div class="empty"><b>${esc(t('noMon'))}</b>${esc(t('noMonTip'))}</div>`;
}

