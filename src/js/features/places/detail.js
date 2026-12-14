function viewArea(i) { const v = View({ title: '', back: true, render: renderArea, state: { wx: 0 }, route: ['area', i] }); v.i = i; return v; }
// walking first, then water, then the special spots, gifts and trades last
const METHOD_ORDER = [1, 8, 38, 9, 17, 5, 13, 39, 27, 2, 3, 4, 12, 10, 11, 6, 7, 22, 23, 24, 14, 15, 16, 40, 33, 34, 37, 35, 31, 30, 32, 25, 26, 21, 28, 29, 20, 18, 19, 36];
/* route pages: items lying around, the trainers there and where the place leads (data/routes-<game>.json) */
const ROUTE_GAMES = new Set(['rb', 'y', 'lgpe', 'gs', 'c', 'hgss', 'rs', 'e', 'oras', 'frlg']);
const RT = {}, RT_P = {};
function needRoutes(v) {
  const gid = G.id;
  if (!ROUTE_GAMES.has(gid) || RT[gid] || RT_P[gid] === 0) return true;
  if (!RT_P[gid]) RT_P[gid] = getJSON(vq(`data/routes-${gid}.json`)).then((d) => { RT[gid] = d; }, () => { RT_P[gid] = 0; });
  if (!v.rtWait && RT_P[gid]) { v.rtWait = 1; RT_P[gid].finally(() => { v.rtWait = 0; refresh(v); }); }
  return false;
}
const placeKey = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const placeBase = (s) => placeKey((s || '').replace(/\s*\(.*\)\s*$/, ''));
// the items of this place: the exact spots from pret (the same name, or the place is one part of it:
// "Route 2" and "Route 2 (East)"), then what Serebii lists for it that those don't cover
function areaItems(i) {
  const ig = IG[G.id];
  if (!ig || !((ig.w && ig.loc) || ig.aq)) return '';
  const an = GD.areas[i], ak = placeKey(an), hasPart = /\(/.test(an), rows = [], L = isDE() ? 1 : 0;
  if (ig.w && ig.loc) {
    if (!ig.byLoc) { ig.byLoc = new Map(); for (const k in ig.w) for (const [a, h] of ig.w[k]) { if (!ig.byLoc.has(a)) ig.byLoc.set(a, []); ig.byLoc.get(a).push([k, h]); } }
    ig.loc.forEach(([en, de], a) => {
      const lk = placeKey(en), part = /\(/.test(en);
      if (!(lk === ak || (!hasPart && part && placeBase(en) === ak) || (hasPart && !part && lk === placeBase(an)))) return;
      for (const [k, h] of ig.byLoc.get(a) || []) rows.push({ k, h, sub: lk === ak ? '' : isDE() ? de : en });
    });
  }
  const pretN = rows.length;
  if (ig.aq) {
    if (!ig.byAcq) {
      ig.byAcq = new Map();
      for (const k in ig.aq) for (const [kind, p, n] of ig.aq[k]) { const key = acqKey(ig.ap[p][0]); if (!ig.byAcq.has(key)) ig.byAcq.set(key, []); ig.byAcq.get(key).push([k, kind, n]); }
    }
    const have = new Set(rows.map((r) => r.k)), keys = new Set([acqKey(an), acqKey(an.replace(/\s*\(.*\)\s*$/, ''))]);
    for (const key of keys) for (const [k, kind, n] of ig.byAcq.get(key) || []) {
      if (have.has(k)) continue;
      have.add(k);
      const note = n >= 0 ? ig.an[n] : null, hidden = !!note && note[0] === 'Hidden';
      rows.push({ k, h: hidden ? 1 : 0, sub: [acqLabel(kind), note && !hidden ? note[L] : ''].filter(Boolean).join(' · ') });
    }
  }
  if (!rows.length) return '';
  const nm = (r) => (r.k[0] === 'm' ? machine(GD.tm[+r.k.slice(1)] || 0) + ' ' + moveName(+r.k.slice(1)) : itemName(+r.k));
  rows.sort((a, b) => a.h - b.h || a.sub.localeCompare(b.sub) || nm(a).localeCompare(nm(b), locale(), { numeric: true }));
  const row = (r) => {
    const tag = `${r.sub ? `<small>${esc(r.sub)}</small>` : ''}`, hid = r.h ? `<span class="tag">${esc(t('hiddenSpot'))}</span>` : '';
    if (r.k[0] === 'm') { const id = +r.k.slice(1), o = mv(id); return `<button class="lrow" data-move="${id}">${o ? pill(o.type, 'xs') : ''}<span class="grow">${esc(nm(r))}${tag}</span>${hid}</button>`; }
    return `<button class="lrow" data-item="${r.k}">${itemIcon(+r.k, 28)}<span class="grow">${esc(nm(r))}${tag}</span>${hid}</button>`;
  };
  return `<h3 class="sh">${esc(t('itemsHere'))}<b>${rows.length}</b></h3><div class="card">${rows.map(row).join('')}</div>${pretN ? noteI(t('itemsHereShort'), t('locItemNote')) : ''}${rows.length > pretN ? noteI(t('acqShort'), t('acqNote')) : ''}`;
}
function areaExtras(v) {
  let h = '';
  const tr = tradesFor((x) => x[10] === v.i);
  if (tr.length) h += `<h3 class="sh">${esc(t('inGameTradesHere'))}</h3><div class="card">${tr.map(tradeRow).join('')}</div>`;
  if (hasItemLocs() && needItems(v)) h += areaItems(v.i);
  const r = needRoutes(v) && RT[G.id], e = r && r.a[v.i];
  if (e && e.t) {
    h += `<h3 class="sh">${esc(t('trainersHere'))}<b>${e.t.length}</b></h3><div class="card">${e.t.map((k) => {
      const [ce, cd, ne, nd, dbl, party] = r.t[k], cls = isDE() ? cd : ce, nm = isDE() ? nd : ne;
      return `<div class="rtr"><div class="rth"><b>${esc(cls)}${nm ? ` <span>${esc(nm)}</span>` : ''}</b>${dbl ? `<span class="tag">${esc(t('doubleBattle'))}</span>` : ''}</div><div class="rtp">${party.map(([p, lv]) => `<button class="rtm" data-pid="${p}" aria-label="${esc(monName(p))}, Lv. ${lv}">${spr(p, 40)}<small>Lv. ${lv}</small></button>`).join('')}</div></div>`;
    }).join('')}</div>`;
  }
  if (e && e.c) {
    // one row per place: a gate and a road to the same route count once, the direction wins over "entrance"
    const seen = new Set(), conns = [...e.c].sort((x, y) => (x[3] === 'in') - (y[3] === 'in')).filter((c) => { const k = c[0] >= 0 ? c[0] : c[1]; if (seen.has(k)) return false; seen.add(k); return true; });
    h += `<h3 class="sh">${esc(t('leadsTo'))}</h3><div class="card">${conns.map(([a, en, de, d]) => {
      const nm = a >= 0 ? areaName(a) : isDE() ? de : en, dir = `<span class="dirk">${esc(t('dirs')[d] || d)}</span>`;
      return a >= 0 ? `<button class="lrow" data-area="${a}">${dir}<span class="grow">${esc(nm)}</span>${ICON.chev}</button>` : `<div class="lrow">${dir}<span class="grow">${esc(nm)}</span></div>`;
    }).join('')}</div>`;
  }
  return h;
}
function renderArea(v) {
  const list = GD.byArea.get(v.i);
  if (!list) { v.title(''); v.sc.innerHTML = `<div class="empty"><b>${esc(t('noAreas'))}</b></div>`; return; }
  v.title(areaName(v.i));
  const byM = new Map();
  for (const e of list) { const k = methodName(e[3]); if (!byM.has(k)) byM.set(k, []); byM.get(k).push(e); }
  const rank = (es) => Math.min(...es.map((e) => { const r = METHOD_ORDER.indexOf(e[3]); return r < 0 ? 99 : r; }));
  let h = `<div class="lt"><h2 style="font-size:28px">${esc(areaName(v.i))}</h2></div>`;
  const run = runAvail() ? runOf() : null, lg = run && run.log[v.i];
  if (run && run.nuz) {
    h += `<h3 class="sh">${esc(t('firstEnc'))}</h3><div class="card">${lg ? `<div class="lrow">${spr(lg.p, 44)}<span class="grow"><b class="nzname">${esc(monName(lg.p))}</b></span>${lg.s === 'dupe' ? nzTag(lg) : ''}</div>
      <div style="padding:0 12px 12px"><div class="seg" style="margin-top:0" role="group">${NZ.map((k) => `<button data-act="nzs" data-s="${k}" class="${lg.s === k ? 'on' : ''}">${esc(t('nz_' + k))}</button>`).join('')}</div></div>
      <button class="lrow" data-act="nzclear"><span class="grow" style="color:#d1373a">${esc(t('nzClear'))}</span></button>`
      : `<button class="lrow" data-act="nzpick"><span class="grow" style="color:var(--accent)">${esc(t('logEnc'))}</span>${ICON.chev}</button>`}${run.extra.filter((x) => x.a === v.i).map((x) => `<div class="lrow">${spr(x.p, 40)}<span class="grow">${esc(monName(x.p))}<small>${esc(t('tag_' + x.k))}</small></span>${nzTag(x)}</div>`).join('')}</div>`;
  }
  // Sword/Shield's Wild Area changes its spawns with the weather: pick one to see only what appears in it
  const wxs = [...new Set(list.flatMap((e) => e[7].filter((c) => ENC_WX.has(c))))].sort((a, b) => a - b), wx = wxs.includes(v.state.wx) ? v.state.wx : 0;
  if (wxs.length > 1) h += `<div class="chips wxc" role="group" aria-label="${esc(t('weather'))}">${[0, ...wxs].map((c) => `<button class="chip${c === wx ? ' on' : ''}" data-act="wx" data-c="${c}" aria-pressed="${c === wx}">${esc(c ? condName(c) : t('anyWeather'))}</button>`).join('')}</div>`;
  // Sword/Shield: if every spawn here jumps to the same level after the Hall of Fame, say it once
  const postLv = new Map();
  if (list.some((e) => e[7].includes(256))) for (const e of list) if (e[7].includes(35) && e[4] === e[5]) postLv.set(e[4], (postLv.get(e[4]) || 0) + 1);
  const [hofAll, hofN] = [...postLv].sort((a, b) => b[1] - a[1])[0] || [null, 0], hofSome = hofN < [...postLv.values()].reduce((a, b) => a + b, 0);
  let body = '';
  for (const [k, es] of [...byM].sort((a, b) => rank(a[1]) - rank(b[1]))) {
    const tb = encTable(es, wx, hofAll);
    if (tb.n) body += `<h3 class="sh">${esc(k)}<b>${tb.n}</b></h3><div class="card${tb.cls}">${tb.html}</div>`;
  }
  // a key for the version chips (HG = HeartGold …) whenever a row is limited to one version
  if (hofAll != null) h += `<p class="vleg">${esc(t(hofSome ? 'hofMost' : 'hofAll', hofAll))}</p>`;
  if (body.includes('vbs')) h += `<p class="vleg">${G.vers.map((x) => `<span><span class="vb vbs" style="--vc:${x[2]}">${esc(verCode(x))}</span>${esc(verName(x))}</span>`).join('')}</p>`;
  h += body;
  h += areaExtras(v);
  const ids = areaOrder(), at = ids.indexOf(v.i), prev = ids[at - 1], next = ids[at + 1];
  if (at >= 0 && (prev != null || next != null)) {
    h += `<div class="pager">${prev != null ? `<button data-act="go" data-d="-1"><small>‹ ${esc(t('prevPlace'))}</small><b>${esc(areaName(prev))}</b></button>` : '<span></span>'}${next != null ? `<button class="nx" data-act="go" data-d="1"><small>${esc(t('nextPlace'))} ›</small><b>${esc(areaName(next))}</b></button>` : ''}</div>`;
  }
  v.sc.innerHTML = h;
  const go = (d) => {
    const j = ids[ids.indexOf(v.i) + d];
    if (j == null) return;
    v.i = j;
    v.o.route = ['area', j];
    v.render();
    v.sc.scrollTop = 0;
    v.sc.classList.remove('slidein-l', 'slidein-r');
    void v.sc.offsetWidth;
    v.sc.classList.add(d > 0 ? 'slidein-r' : 'slidein-l');
    saveNav();
  };
  const keep = () => { const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; };
  v.acts = {
    go: (b) => go(+b.dataset.d),
    wx: (b) => { v.state.wx = +b.dataset.c; keep(); },
    nzs: (b) => { const r = runOf(); if (r.log[v.i]) { r.log[v.i].s = b.dataset.s; if (b.dataset.s === 'dead' && !r.log[v.i].td) r.log[v.i].td = Date.now(); saveRun(r); keep(); } },
    nzclear: () => { const r = runOf(); delete r.log[v.i]; saveRun(r); keep(); },
    nzpick: () => {
      // dupes clause: species whose evolution family was already caught elsewhere; shinies and gifts can be extra catches
      const r = runOf(), fams = new Set(r.rules.dupes ? runMons(r).filter((x) => x.a !== v.i || x.k).map((x) => famOf(x.p)) : []);
      const pids = [...new Set(list.map((e) => e[0]))];
      const modes = ['first', ...(r.rules.shiny ? ['shiny'] : []), ...(r.rules.gifts ? ['gift'] : [])];
      let mode = 'first';
      const body = () => `${modes.length > 1 ? `<div class="pad"><div class="seg" style="margin:0 0 10px" role="group">${modes.map((m) => `<button data-m="${m}" class="${m === mode ? 'on' : ''}">${esc(t('pick_' + m))}</button>`).join('')}</div></div>` : ''}<div class="list">${pids.map((pid) => { const dupe = mode === 'first' && fams.has(famOf(pid)); return `<button class="row" data-p="${pid}" data-d="${dupe ? 1 : 0}">${spr(pid, 50)}<span class="nm">${esc(monName(pid))}</span>${dupe ? `<span class="nzt nz-dupe">${esc(t('nz_dupe'))}</span>` : ''}</button>`; }).join('')}</div>`;
      openSheet(t('pickEnc'), body(), (e) => {
        const mb = e.target.closest('[data-m]');
        if (mb) { mode = mb.dataset.m; $('#sheetBody').innerHTML = body(); return; }
        const btn = e.target.closest('[data-p]');
        if (!btn) return;
        const r2 = runOf(), pid = +btn.dataset.p;
        if (mode === 'first') r2.log[v.i] = { p: pid, s: btn.dataset.d === '1' ? 'dupe' : 'caught', t: Date.now() };
        else r2.extra.push({ p: pid, a: v.i, k: mode, s: 'caught', t: Date.now() });
        saveRun(r2);
        closeSheet();
        keep();
        if (mode !== 'first') toast(t('extraAdded', monName(pid)));
      });
    },
  };
  if (!v.swipe) { // swipe left or right anywhere but the back-swipe edge
    v.swipe = true;
    let sx = 0, sy = 0, on = false;
    v.sc.addEventListener('touchstart', (e) => { const p = e.touches[0]; on = p.clientX - v.el.getBoundingClientRect().left > 30; sx = p.clientX; sy = p.clientY; }, { passive: true });
    v.sc.addEventListener('touchend', (e) => {
      if (!on) return;
      on = false;
      const p = e.changedTouches[0], dx = p.clientX - sx, dy = p.clientY - sy;
      if (Math.abs(dx) > 70 && Math.abs(dy) < 45) go(dx < 0 ? 1 : -1);
    }, { passive: true });
  }
}
