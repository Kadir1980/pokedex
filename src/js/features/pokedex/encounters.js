/* encounter tables: the raw data has one row per slot and condition (Morning, Night, Hoenn Sound…).
   Fans read them like Bulbapedia: one row per Pokémon, a rate column per time of day / season / raid star,
   version chips only where the versions differ, and special conditions (radio, swarms, trees) as their own block. */
const ENC_DIMS = [[3, 4, 5], [17, 18, 19, 20], [338, 339, 340, 341, 342]];
const ENC_WX = new Set([247, 248, 249, 250, 251, 252, 253, 254, 255]);
const VER_CODE = { 1: 'R', 2: 'B', 3: 'Y', 4: 'G', 5: 'S', 6: 'C', 7: 'R', 8: 'S', 9: 'E', 10: 'FR', 11: 'LG', 12: 'D', 13: 'P', 14: 'Pt', 15: 'HG', 16: 'SS', 17: 'B', 18: 'W', 21: 'B2', 22: 'W2', 23: 'X', 24: 'Y', 25: 'OR', 26: 'AS', 27: 'S', 28: 'M', 29: 'US', 30: 'UM', 31: 'LGP', 32: 'LGE', 33: 'Sw', 34: 'Sh', 37: 'BD', 38: 'SP', 39: 'LA', 40: 'S', 41: 'V', 47: 'ZA' };
const VER_CODE_DE = { 3: 'G', 6: 'K', 9: 'S', 11: 'BG', 17: 'S', 21: 'S2', 37: 'SD', 38: 'LP', 40: 'K', 41: 'P' };
const verCode = (v) => (isDE() && VER_CODE_DE[v[0]]) || VER_CODE[v[0]] || verName(v).slice(0, 2);
function verChips(mask) {
  const vs = G.vers;
  if (vs.length < 2 || !mask || mask === (1 << vs.length) - 1) return '';
  return vs.filter((v, i) => mask & (1 << i)).map((v) => `<span class="vb vbs" style="--vc:${v[2]}" title="${esc(verName(v))}">${esc(verCode(v))}</span>`).join('');
}
const ENC_COL_DE = { 4: 'Tags', 17: 'Frühl.' }; // column heads must fit 46px
const encColName = (c) => (isDE() && ENC_COL_DE[c]) || condName(c);
// PokéAPI writes "1-100" when the level is not fixed (gifts and trades take the level of what you give)
const lvTxt = (lo, hi) => (lo == null || (lo <= 1 && hi >= 100) ? '' : lo === hi ? `Lv. ${lo}` : `Lv. ${lo}–${hi}`);
/* in-game trades from the decompilations (data/trades.json): what you give, nickname, OT, item, place */
const TRADE_GAMES = new Set(['rb', 'y', 'gs', 'c', 'rs', 'e', 'frlg']);
let TRADES = null, TRADES_P = null;
function tradesReady() {
  if (!TRADE_GAMES.has(G.id)) return false;
  if (TRADES) return true;
  if (!TRADES_P) TRADES_P = getJSON(vq('data/trades.json')).then((d) => { TRADES = d; rerenderAll(); }, () => { TRADES_P = null; });
  return false;
}
function tradeRow(x) {
  const [give, get, ne, nd, oe, od, it, mask, pe, pd, a, ivs] = x, nick = isDE() ? nd : ne, ot = isDE() ? od : oe, pl = a >= 0 ? areaName(a) : isDE() ? pd : pe;
  const bits = [nick && t('nicknamed', nick), ot && t('otIs', ot), it && t('holds', itemName(it)), ivs && `${t('ivs')} ${ivs.join('/')}`].filter(Boolean);
  const vs = mask ? verBadge(mask) : '';
  return `<div class="trd"><div class="trdp"><button data-pid="${give}" aria-label="${esc(monName(give))}">${spr(give, 44)}</button><span aria-hidden="true">→</span><button data-pid="${get}" aria-label="${esc(monName(get))}">${spr(get, 44)}</button></div>
    <div class="grow"><b>${esc(t('tradeFor', monName(give), monName(get)))}</b>${vs ? `<div class="meta">${vs}</div>` : ''}<small>${esc(bits.join(' · '))}</small><small>${esc(t('tradeLv'))}</small>${pl ? (a >= 0 ? `<button class="linkbtn" data-area="${a}">${esc(pl)}</button>` : `<small>${esc(pl)}</small>`) : ''}</div></div>`;
}
function tradesFor(test) {
  return tradesReady() ? (TRADES[G.id] || []).filter(test) : [];
}
function encMerge(es, wx) {
  const nv = Math.max(1, G.vers.length), all = (1 << nv) - 1;
  if (wx) es = es.filter((e) => !e[7].some((c) => ENC_WX.has(c)) || e[7].includes(wx));
  const dim = ENC_DIMS.find((d) => es.some((e) => e[7].some((c) => d.includes(c)))) || null, ncol = dim ? dim.length : 1;
  const wxAll = new Set(es.flatMap((e) => e[7].filter((c) => ENC_WX.has(c))));
  // Sword/Shield lists every spawn twice: before the Hall of Fame and again at Lv. 60 after it
  const fold = new Map(), flat = [];
  for (const e of es) {
    const cs = e[7].filter((c) => c !== 256 && c !== 35).sort((a, b) => a - b), k = [e[0], e[1], e[3], e[6], cs.join('.')].join('|');
    if (!fold.has(k)) fold.set(k, { pre: [], post: [], other: [], cs });
    const f = fold.get(k);
    (e[7].includes(256) ? f.pre : e[7].includes(35) ? f.post : f.other).push(e);
  }
  for (const f of fold.values()) {
    if (f.pre.length && f.post.length) {
      const post = [Math.min(...f.post.map((x) => x[4])), Math.max(...f.post.map((x) => x[5]))];
      f.pre.forEach((e) => flat.push({ e, cs: f.cs, post }));
      f.other.forEach((e) => flat.push({ e, cs: e[7] }));
    } else [...f.pre, ...f.post, ...f.other].forEach((e) => flat.push({ e, cs: e[7] }));
  }
  const groups = new Map();
  for (const r of flat) {
    const wxC = r.cs.filter((c) => ENC_WX.has(c)), vk = r.cs.filter((c) => !(dim && dim.includes(c)) && !ENC_WX.has(c)).sort((a, b) => a - b);
    const gk = vk.join('.');
    if (!groups.has(gk)) groups.set(gk, { vk, by: new Map() });
    const g = groups.get(gk), wxs = wx || wxC.length === wxAll.size ? [] : wxC, pk = r.e[0] + '|' + wxs.join('.');
    if (!g.by.has(pk)) g.by.set(pk, { pid: r.e[0], meth: r.e[3], wxs, list: [] });
    g.by.get(pk).list.push({ ...r, dimC: dim ? r.cs.filter((c) => dim.includes(c)) : [] });
  }
  const out = [];
  for (const g of groups.values()) {
    const rows = [];
    for (const p of g.by.values()) {
      const seen = new Map();
      for (let v = 0; v < nv; v++) {
        const mine = p.list.filter((r) => r.e[1] & (1 << v));
        if (!mine.length) continue;
        const cells = new Array(ncol).fill(0);
        let rated = false;
        for (const r of mine) {
          if (r.e[6] == null) continue;
          rated = true;
          (r.dimC.length ? r.dimC.map((c) => dim.indexOf(c)) : [...cells.keys()]).forEach((ci) => (cells[ci] += r.e[6]));
        }
        const los = mine.map((r) => r.e[4]).filter((x) => x != null), his = mine.map((r) => r.e[5]).filter((x) => x != null);
        const x = { cells: rated ? cells.map((c) => Math.round(c * 10) / 10) : null, lo: los.length ? Math.min(...los) : null, hi: his.length ? Math.max(...his) : null, post: (mine.find((r) => r.post) || {}).post || null };
        const k = JSON.stringify(x);
        if (!seen.has(k)) seen.set(k, { ...x, mask: 0 });
        seen.get(k).mask |= 1 << v;
      }
      for (const x of seen.values()) rows.push({ pid: p.pid, meth: p.meth, wxs: p.wxs, ...x, mask: x.mask || all });
    }
    const top = (r) => (r.cells ? Math.max(...r.cells) : -1), first = (r) => (r.cells ? r.cells.findIndex((x) => x) : 9);
    // raid dens read from 1★ upwards; everything else by how common it is
    rows.sort((a, b) => (dim === ENC_DIMS[2] ? first(a) - first(b) : 0) || top(b) - top(a) || MON.get(a.pid).sid - MON.get(b.pid).sid || a.mask - b.mask);
    out.push({ vk: g.vk, rows });
  }
  out.sort((a, b) => a.vk.length - b.vk.length || (a.vk[0] ?? 0) - (b.vk[0] ?? 0) || (a.vk[1] ?? 0) - (b.vk[1] ?? 0));
  return { dim, groups: out };
}
const hofLv = (r) => (r.post ? t('lvAfterHof', r.post[0] === r.post[1] ? r.post[0] : `${r.post[0]}–${r.post[1]}`) : '');
// the rate text for one merged row outside a table: "55%" or "Morning 30% · Day 30%"
function encRateTxt(r, dim) {
  if (!r.cells) return '';
  if (!dim) return pct(r.cells[0]);
  const nz = r.cells.map((x, i) => [x, dim[i]]).filter((x) => x[0]);
  if (nz.length === dim.length && nz.every((x) => x[0] === nz[0][0])) return pct(nz[0][0]);
  return nz.map(([x, c]) => `${condName(c)} ${pct(x)}`).join(' · ');
}
// one Pokémon on the Where tab: a line per method / condition, rates per time of day in words
function encLines(es) {
  const byM = new Map();
  for (const e of es) { if (!byM.has(e[3])) byM.set(e[3], []); byM.get(e[3]).push(e); }
  let h = '';
  for (const [meth, list] of [...byM].sort((a, b) => METHOD_ORDER.indexOf(a[0]) - METHOD_ORDER.indexOf(b[0]))) {
    const { dim, groups } = encMerge(list);
    for (const g of groups) for (const r of g.rows) {
      const rt = encRateTxt(r, dim), lv = lvTxt(r.lo, r.hi), hof = hofLv(r);
      h += `<div class="meta"><span>${esc(methodName(meth))}</span>${lv ? `<span>${lv}</span>` : ''}${hof ? `<span>${esc(hof)}</span>` : ''}${g.vk.map((c) => `<span class="tag">${esc(condName(c))}</span>`).join('')}${r.wxs.length ? `<span class="ewx">${esc(r.wxs.map(condName).join(', '))}</span>` : ''}${verBadge(r.mask)}${rt ? `<span class="${rt.includes('·') ? 'ept' : 'pct'}">${esc(rt)}</span>` : ''}</div>`;
    }
  }
  return h;
}
function encRow(r, dim, hofAll) {
  const lv = lvTxt(r.lo, r.hi), hof = r.post && r.post[0] === hofAll && r.post[1] === hofAll ? '' : hofLv(r);
  const meta = [lv && `<span>${lv}</span>`, hof && `<span>${esc(hof)}</span>`, r.wxs.length ? `<span class="ewx">${esc(r.wxs.map(condName).join(', '))}</span>` : '', verChips(r.mask)].filter(Boolean).join('');
  const cells = dim ? (r.cells || dim.map(() => 0)).map((x) => `<span class="ec${x ? '' : ' z'}">${x ? pct(x) : '–'}</span>`).join('') : r.cells ? `<div class="rate">${pct(r.cells[0])}</div>` : '';
  return `<button data-pid="${r.pid}" class="erow etr">${spr(r.pid, dim ? 40 : 46)}<div class="grow"><b>${esc(monName(r.pid))}</b>${meta ? `<div class="meta">${meta}</div>` : ''}</div>${cells}</button>`;
}
// a whole method block on a location page; returns the html and how many different Pokémon it lists
function encTable(es, wx, hofAll) {
  const { dim, groups } = encMerge(es, wx), pids = new Set();
  const head = dim ? `<div class="ehead" aria-hidden="true"><span class="grow"></span>${dim.map((c) => `<span class="ec">${esc(encColName(c))}</span>`).join('')}</div>` : '';
  const html = groups.map((g) => {
    g.rows.forEach((r) => pids.add(r.pid));
    return (g.vk.length ? `<div class="evar">${esc(g.vk.map(condName).join(' · '))}</div>` : '') + head + g.rows.map((r) => encRow(r, dim, hofAll)).join('');
  }).join('');
  return { html, n: pids.size, cls: dim ? ' ecols n' + dim.length : '' };
}
// babies that hatch only when a parent holds an incense, from Ruby & Sapphire to Brilliant Diamond & Shining Pearl
const INCENSE = { 298: ['Sea Incense', 'Seerauch'], 360: ['Lax Incense', 'Laxrauch'], 406: ['Rose Incense', 'Rosenrauch'], 433: ['Pure Incense', 'Scheuchrauch'], 438: ['Rock Incense', 'Steinrauch'], 439: ['Odd Incense', 'Schrägrauch'], 440: ['Luck Incense', 'Glücksrauch'], 446: ['Full Incense', 'Lahmrauch'], 458: ['Wave Incense', 'Wellenrauch'] };
const NO_BREEDING = new Set(['rb', 'y', 'lgpe', 'pla', 'za']);
// the first Pokémon of a family hatches from the Egg of a later one that is caught in this game
function eggFrom(m) {
  if (NO_BREEDING.has(G.id) || (INF.evo[SP[m.sid].chain] || []).some((e) => e[1] === m.pid)) return null;
  const found = [], seen = new Set(), next = [m.pid];
  while (next.length) {
    const p = next.shift();
    for (const [tp] of EVO_FROM.get(p) || []) {
      if (seen.has(tp) || !MON.has(tp)) continue;
      seen.add(tp);
      next.push(tp);
      if ((GD.byPid.get(tp) || []).length) found.push(tp);
    }
  }
  if (!found.length) return null;
  const names = [...new Set(found.map((p) => monName(p)))].slice(0, 2).join(t('orJoin'));
  const inc = G.gen >= 3 && G.gen <= 8 && INCENSE[m.sid];
  return { names, inc: inc ? inc[isDE() ? 1 : 0] : '' };
}
function tabWhere(m) {
  const sp = SP[m.sid];
  const trades = tradesFor((x) => x[1] === m.pid);
  // the decompilation's trade card replaces PokéAPI's bare "in-game trade" lines
  const list = (GD.byPid.get(m.pid) || []).filter((e) => !(trades.length && e[3] === 36));
  const head = `<div class="subbar"><span>${esc(t('whereIn'))}</span>${gamePill()}</div>` + (trades.length ? `<h3 class="sh">${esc(t('inGameTrade'))}</h3><div class="card">${trades.map(tradeRow).join('')}</div>` : '');
  if (!G.enc) return head + `<div class="empty"><b>${esc(t('noLocTitle'))}</b>${esc(t('noLocTip', gameName(G)))}</div>`;
  const others = (C.encIn[m.pid] || []).map((i) => C.games[i]).filter((g) => g.id !== G.id).reverse();
  if (!list.length) {
    const pre = (INF.evo[sp.chain] || []).find((e) => e[1] === m.pid && MON.has(e[0]) && inGame(MON.get(e[0]).sid)); // only a pre-evolution this game has
    // another form of it is caught here (Paldean Tauros, Paldean Wooper): show that one
    const form = sp.forms.find((f) => f !== m.pid && MON.has(f) && (GD.byPid.get(f) || []).length);
    const egg = !pre && !form ? eggFrom(m) : null;
    const why = form ? t('notWildForm', monName(m.pid), gameName(G), monName(form)) : pre ? t('notWildEvo', monName(m.pid), gameName(G), monName(pre[0]))
      : egg ? (egg.inc ? t('notWildEggInc', monName(m.pid), gameName(G), egg.names, egg.inc) : t('notWildEgg', monName(m.pid), gameName(G), egg.names)) : t('notWildOther', monName(m.pid), gameName(G));
    return head + `<div class="empty"><b>${esc(t('notWild'))}</b>${esc(why)}${form ? `<button class="btn sec" style="margin-top:12px" data-act="form" data-f="${form}">${esc(t('showForm', monName(form)))}</button>` : ''}</div>${others.length ? `<h3 class="sh">${esc(t('otherGames'))}</h3><div class="card">${gameJump(others)}</div>` : ''}`;
  }
  const byArea = new Map();
  for (const e of list) { if (!byArea.has(e[2])) byArea.set(e[2], []); byArea.get(e[2]).push(e); }
  const stop = GD.prog ? storyStops() : null;
  const when = (a) => { const st = areaStory(a), bi = st && stop ? stop(st[0]) : -2; return bi >= 0 ? t('untilBoss', bossName(GD.boss[bi].n)) : bi === -1 ? t('afterStory') : ''; };
  const order = [...byArea.keys()].sort((a, b) => { const x = areaStory(a), y = areaStory(b); return !x || !y ? (x ? -1 : y ? 1 : 0) : x[0] - y[0] || x[1] - y[1]; });
  let h = head + `<h3 class="sh">${esc(t('areas', byArea.size))}</h3><div class="card">`;
  for (const a of order) { const w = when(a); h += `<button class="erow erb" data-area="${a}"><div class="grow"><span class="ctop"><b>${esc(areaName(a))}</b>${w ? `<span class="tag">${esc(w)}</span>` : ''}</span>${encLines(byArea.get(a))}</div>${ICON.chev}</button>`; }
  h += '</div>';
  if (G.id === 'sv') h += `<p class="note">${esc(t('svNote'))}</p>`;
  else if (G.enc === 'routes') h += `<p class="note">${esc(t('routeNote', gameName(G)))}</p>`;
  if (others.length) h += `<h3 class="sh">${esc(t('alsoIn'))}</h3><div class="card">${gameJump(others)}</div>`;
  return h;
}

