/* ---------------- items ---------------- */
// Items: effects (PokéAPI), where they lie on the map in Generations 1-3, Platinum and HGSS (pret disassemblies and decompilations), who holds them,
// and competitive usage from Pokémon Showdown's public stats (most used items and sets per Pokémon).
let ITEMS = null;
const IG = {}, USAGE = {};
const ITEM_GROUPS = ['hold', 'med', 'ball', 'berry', 'evo', 'battle', 'other'];
const HOLDABLE = ['hold', 'berry', 'evo'];
const NO_HELD = new Set(['lgpe', 'pla']); // no held items in these games
const SCARF = 264;
const canHold = () => G.gen >= 2 && !NO_HELD.has(G.id);
const grpOf = (o) => (G.gen === 1 && o.g === 'hold' ? 'other' : o.g); // nothing is held in Generation 1
const usageKey = () => (G.id === CHAMP ? CHAMP : G.id === 'lgpe' ? 'lgpe' : G.id === 'bdsp' ? 'bdsp' : G.id === 'pla' || G.id === 'za' ? '' : 'g' + G.gen);
async function ensureItems() {
  if (!ITEMS) {
    const d = await getJSON(vq('data/items.json'));
    const [, cols, per, sheets] = d.atlas;
    let css = '';
    sheets.forEach(([, rows], s) => { css += `.it${s}{background-image:url(${vq(`img/items-${s}.png`)});background-size:${cols * 100}% ${rows * 100}%}`; });
    const st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
    ITEMS = { byId: new Map(d.i.map((r) => [r[0], { id: r[0], en: r[1], de: r[2], g: r[3], cost: r[4], fling: r[5], ic: r[6], eff: r[7] }])), cols, per, sheets };
    SDKEYS = null;
  }
  const gid = G.id;
  if (!IG[gid] && gid === CHAMP && CGD) IG[gid] = champItems();
  if (!IG[gid]) {
    const d = await getJSON(vq(`data/items-${gid}.json`));
    d.set = new Set(d.a);
    IG[gid] = d;
  }
}
async function ensureUsage() {
  const k = usageKey();
  if (k === CHAMP) { if (!USAGE[k] && CGD) { await ensureItems(); USAGE[k] = champUsage(); } return; }
  if (k && !USAGE[k]) USAGE[k] = await getJSON(vq(`data/usage-${k}.json`));
}
const itemsReady = (usage) => !!(ITEMS && IG[G.id] && (!usage || !usageKey() || USAGE[usageKey()]));
// true when the item data is loaded; otherwise starts loading it and renders the view again when it arrives
function needItems(v, usage) {
  if (itemsReady(usage)) return true;
  if (!v.itemLoad && !v.itemErr) {
    v.itemLoad = Promise.all([ensureItems(), usage ? ensureUsage() : null])
      .catch(() => { v.itemErr = true; })
      .finally(() => { v.itemLoad = null; refresh(v); });
  }
  return false;
}
const itemsWait = (v) => (v.itemErr
  ? `<div class="empty"><b>${esc(t('itemsFail'))}</b><div style="margin-top:12px"><button class="btn sm" data-act="retryItems">${esc(t('retry'))}</button></div></div>`
  : skeleton(8, t('itemsLoading')));
const itemObj = (id) => (ITEMS ? ITEMS.byId.get(+id) : null);
function itemIcon(id, size = 32) {
  const o = itemObj(id);
  if (!o || o.ic < 0) return `<i class="iti" style="width:${size}px;height:${size}px" aria-hidden="true"></i>`;
  const s = Math.floor(o.ic / ITEMS.per), n = o.ic % ITEMS.per, rows = ITEMS.sheets[s][1];
  const x = ((n % ITEMS.cols) * 100) / (ITEMS.cols - 1), y = rows > 1 ? (Math.floor(n / ITEMS.cols) * 100) / (rows - 1) : 0;
  return `<i class="iti it${s}" style="width:${size}px;height:${size}px;background-position:${x.toFixed(3)}% ${y.toFixed(3)}%" aria-hidden="true"></i>`;
}
// short description: the mechanics in English, the game's own text in German
function itemText(id) {
  const ig = IG[G.id], o = itemObj(id);
  if (isDE()) return (ig && (ig.d[id] || ig.f[id])) || (o && o.eff) || '';
  return (o && o.eff) || (ig && ig.f[id]) || '';
}
function monthLabel(m) {
  const [y, mo] = String(m || '').split('-').map(Number);
  return y && mo ? new Date(y, mo - 1, 1).toLocaleDateString(locale(), { month: 'short', year: 'numeric' }) : '';
}
const usageMonth = () => { const u = USAGE[usageKey()]; return u ? monthLabel(u.m) : ''; };
function usageOf(pid) {
  const u = USAGE[usageKey()];
  if (!u) return null;
  if (u.p[pid]) return u.p[pid];
  const m = MON.get(pid), base = SP[m.sid].forms[0], b = MON.get(base);
  // cosmetic forms share the base form's numbers
  return base !== pid && b && u.p[base] && String(typesOf(b)) === String(typesOf(m)) && String(b.stats) === String(m.stats) ? u.p[base] : null;
}
const tmKey = (id) => { const m = (GD.tm[id] || '').match(/^([A-Z]+)0*(\d+)$/); return m ? ({ TM: 0, TR: 1, HM: 2 }[m[1]] ?? 3) * 1000 + +m[2] : 9999; };
const tmLabel = () => (G.id === 'swsh' ? t('ig_tmtr') : G.gen >= 8 || G.id === 'lgpe' ? 'TMs' : t('ig_tm'));
// Item locations come from two sources. Every main game has Serebii's list of where each item and TM
// turns up (ap/an/aq in data/items-<game>.json, built by tools/items/build_acquisition.py). For
// Generations 1–3, Platinum and HeartGold & SoulSilver the pret disassemblies add the exact spots
// (how many item balls, which are hidden) and the shops with their prices (loc/w and pl/src).
const hasItemLocs = () => G.id !== CHAMP;
const spotsOf = (key) => { const ig = IG[G.id]; return (ig && ig.w && ig.w[key]) || []; };
const acqOf = (key) => { const ig = IG[G.id]; return (ig && ig.aq && ig.aq[key]) || []; };
const NUM_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
// one key for a place however it is written: "South Province Area One", "South Province (A1)"
const acqKey = (s) => norm(String(s || '').toLowerCase().replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/g, (w) => NUM_WORDS[w]).replace(/\b(area|zone)\b/g, '').replace(/\ba(?=\s*\d)/g, ''));
// the places the exact pret rows already show, so the Serebii list doesn't name them twice
function pretPlaces(key) {
  const ig = IG[G.id], out = new Set();
  if (!ig) return out;
  const add = (en) => { out.add(acqKey(en)); out.add(acqKey(en.replace(/\s*\(.*\)\s*$/, ''))); }; // "Shoal Cave (Low Tide)" covers "Shoal Cave"
  for (const [a] of spotsOf(key)) if (ig.loc && ig.loc[a]) add(ig.loc[a][0]);
  for (const [, pl] of (ig.src && ig.src[key]) || []) if (ig.pl && ig.pl[pl]) add(ig.pl[pl][0]);
  return out;
}
const acqLabel = (k) => (k === 1 ? t('srcShop') : k === 2 ? t('acqRaid') : '');
function acqRows(key) {
  const ig = IG[G.id], skip = pretPlaces(key), L = isDE() ? 1 : 0;
  return acqOf(key).filter(([, p]) => !skip.has(acqKey(ig.ap[p][0]))).sort((a, b) => a[0] - b[0]).map(([k, p, n, c]) => {
    const sub = [acqLabel(k), n >= 0 ? ig.an[n][L] : ''].filter(Boolean).join(' · ');
    return `<div class="lrow"><span class="grow">${esc(ig.ap[p][L])}${sub ? `<small>${esc(sub)}</small>` : ''}</span>${c > 1 ? `<span class="tag">${c}×</span>` : ''}</div>`;
  }).join('');
}
// how many places the pin on a list row counts: exact spots where they are known, else Serebii's places
const spotCount = (key) => spotsOf(key).length || acqOf(key).filter(([k]) => k === 0).length;
// the "Where to find it" block of an item or TM page
function whereHtml(key, label) {
  const ig = IG[G.id], spots = ig.loc ? spotRows(key) : '', acq = acqRows(key), rows = srcRows(key) + spots + acq;
  const n = spotsOf(key).length;
  let h = `<h3 class="sh">${esc(t('whereFind'))}${label ? `<b>${esc(label)}</b>` : n ? `<b>${esc(t('nSpots', n))}</b>` : ''}</h3>`;
  if (!rows) return h + `<div class="card"><p class="txt" style="color:var(--ink2)">${esc(t(ig.aq ? 'noItemLocAny' : 'noItemLoc'))}</p></div>`;
  h += `<div class="card">${rows}</div>`;
  if (spots) h += noteI(G.id === 'hgss' ? t('locBallShort') : t('locItemShort'), t('locItemNote') + (G.id === 'hgss' ? ' ' + t('locBallNote') : ''));
  if (acq) h += noteI(t('acqShort'), t('acqNote'));
  return h;
}
function spotRows(key) {
  const ig = IG[G.id], by = new Map();
  for (const [a, h] of spotsOf(key)) { const r = by.get(a) || { a, n: 0, h: 0 }; if (h) r.h++; else r.n++; by.set(a, r); }
  const nm = (a) => ig.loc[a][isDE() ? 1 : 0];
  return [...by.values()].sort((x, y) => nm(x.a).localeCompare(nm(y.a), locale(), { numeric: true }))
    .map((r) => `<div class="lrow"><span class="grow">${esc(nm(r.a))}</span>${r.n > 1 ? `<span class="tag">${r.n}×</span>` : ''}${r.h ? `<span class="tag">${esc(t('hiddenSpot'))}${r.h > 1 ? ` ${r.h}×` : ''}</span>` : ''}</div>`).join('');
}
// shops (with price), gifts and Game Corner prizes, from the decompilations (Generations 1-3)
function srcRows(key) {
  const ig = IG[G.id], src = ig && ig.src && ig.src[key];
  if (!src || !ig.pl) return '';
  const kinds = { 1: t('srcShop'), 2: t('srcGift'), 3: t('srcPrize') };
  return src.slice().sort((a, b) => a[0] - b[0]).map(([k, pl, cost]) => {
    const nm = ig.pl[pl] ? ig.pl[pl][isDE() ? 1 : 0] : '', price = k === 1 && cost ? '₽' + cost.toLocaleString(locale()) : k === 3 && cost ? t('coins', cost.toLocaleString(locale())) : '';
    return `<div class="lrow"><span class="grow">${esc(nm)}<small>${esc(kinds[k])}</small></span>${price ? `<span class="tag">${esc(price)}</span>` : ''}</div>`;
  }).join('');
}
const spotTag = (n) => (n ? `<span class="spot" title="${esc(t('nSpots', n))}">${ICON.pin}${n}</span>` : '');
function heldBy(id) {
  if (!GD.heldBy) {
    GD.heldBy = new Map();
    for (const pid in GD.held) for (const [mask, it, r] of GD.held[pid]) { if (!GD.heldBy.has(it)) GD.heldBy.set(it, []); GD.heldBy.get(it).push([+pid, mask, r]); }
  }
  return GD.heldBy.get(id) || [];
}
function trainersWith(id) {
  const out = [];
  GD.boss.forEach((b, bi) => b.p.forEach((p) => { if (p[4] === id) out.push([bi, p]); }));
  return out;
}
function evosWith(o) {
  const out = [];
  for (const c in INF.evo) for (const [fp, tp, ms] of INF.evo[c]) {
    if (!MON.has(fp) || !MON.has(tp) || !inGame(MON.get(tp).sid)) continue;
    const hit = ms.find(([x, vgo, regs]) => vgo <= G.vgo && (!regs.length || regs.some((r) => G.regions.includes(r))) && x.includes(o.en));
    if (hit) out.push([fp, tp, hit]);
  }
  return out;
}
function popularWith(id) {
  const u = USAGE[usageKey()];
  if (!u) return [];
  const out = [];
  for (const pid in u.p) {
    const r = u.p[pid], hit = r[2].find((x) => x[0] === id), m = MON.get(+pid);
    if (hit && m && inGame(m.sid)) out.push({ pid: +pid, pct: hit[1], n: r[1] * hit[1], tier: r[0] });
  }
  return out.sort((a, b) => b.n - a.n).slice(0, 10);
}

function viewItems() { return View({ title: '', back: true, render: renderItems, state: { q: '', g: '' }, route: ['page', 'items'] }); }
function renderItems(v) {
  v.title(t('items'));
  v.acts = { retryItems: () => { v.itemErr = false; v.render(); } };
  const head = `<div class="lt"><h2>${esc(t('items'))}</h2>${gamePill()}</div>`;
  if (!needItems(v)) { v.sc.innerHTML = head + itemsWait(v); return; }
  const ig = IG[G.id];
  const groups = ITEM_GROUPS.filter((g) => !(g === 'hold' && (NO_HELD.has(G.id) || G.gen === 1)));
  const tms = Object.keys(GD.tm).map(Number).filter((id) => MOVE.has(id)).sort((a, b) => tmKey(a) - tmKey(b));
  const all = [...ig.set].map(itemObj).filter((o) => o && groups.includes(grpOf(o)));
  // groups with something in them, for the filter sheet
  const opts = [['', t('all'), all.length + tms.length], ...groups.map((g) => [g, t('ig_' + g), all.filter((o) => grpOf(o) === g).length]), ['tm', tmLabel(), tms.length]].filter((o) => o[2] > 0);
  if (v.state.g && !opts.some((o) => o[0] === v.state.g)) v.state.g = '';
  const cur = opts.find((o) => o[0] === v.state.g);
  v.sc.innerHTML = `${head}
  <div class="pad"><div class="sbar"><label class="search">${ICON.search}<input type="search" placeholder="${esc(t('searchItems'))}" aria-label="${esc(t('searchItems'))}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" value="${esc(v.state.q)}"></label>${filterBtn(v.state.g ? 1 : 0)}</div></div>
  ${v.state.g ? `<div class="fsum"><button class="chip tok" data-act="clearg" aria-label="${esc(t('reset'))}: ${esc(cur[1])}">${esc(cur[1])}${ICON.x}</button></div>` : ''}
  ${NO_HELD.has(G.id) ? `<p class="note">${esc(t('itemsApprox', gameName(G)))}</p>` : ''}
  <div class="itOut"></div>`;
  const draw = () => {
    const q = norm(v.state.q || ''), g = v.state.g, sec = [];
    for (const gg of groups) {
      if (g && g !== gg) continue;
      const list = all.filter((o) => grpOf(o) === gg && (!q || norm(itemName(o.id)).includes(q) || norm(o.en).includes(q) || (itemOldNames(o.id) && norm(itemOldNames(o.id)).includes(q)))).sort((a, b) => itemName(a.id).localeCompare(itemName(b.id), locale()));
      if (list.length) sec.push([t('ig_' + gg), list.map((o) => itemRow(o.id)).join(''), list.length]);
    }
    if (!g || g === 'tm') {
      const list = tms.filter((id) => !q || norm(mv(id).name).includes(q) || norm(MOVE.get(id).name).includes(q) || norm(machine(GD.tm[id])).includes(q));
      if (list.length) sec.push([tmLabel(), list.map(tmRow).join(''), list.length]);
    }
    v.sc.querySelector('.itOut').innerHTML = sec.length
      ? sec.map(([title, rows, n]) => `<h3 class="sh">${esc(title)}<b>${n}</b></h3><div class="list">${rows}</div>`).join('') + (ig.loc || ig.aq ? noteI(t('spotNoteShort'), t('spotNote')) : '')
      : `<div class="empty"><b>${esc(t('noItems'))}</b>${esc(t('noMovesTip'))}</div>`;
  };
  const inp = v.sc.querySelector('input');
  let deb;
  inp.addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(() => { v.state.q = inp.value; draw(); }, 90); });
  const setGroup = (g) => { v.state.g = g; v.render(); v.sc.scrollTop = 0; };
  v.acts.clearg = () => setGroup('');
  v.acts.filter = () => openSheet(t('itemGroup'), `<div class="list">${opts.map(([g, label, n]) => `<button class="lrow" data-g="${g}"><span class="grow">${esc(label)}</span><span class="lcount">${n}</span>${g === v.state.g ? ICON.check : '<span class="checkpad"></span>'}</button>`).join('')}</div>`, (e) => {
    const b = e.target.closest('[data-g]');
    if (!b) return;
    closeSheet();
    setGroup(b.dataset.g);
  });
  draw();
}
const itemRow = (id) => `<button class="irow" data-item="${id}">${itemIcon(id, 32)}<span class="grow"><b>${esc(itemName(id))}</b><small>${esc(itemText(id))}</small></span>${spotTag(spotCount(String(id)))}</button>`;
function tmRow(id) {
  const o = mv(id);
  return `<button class="irow" data-move="${id}"><span class="tmno">${esc(machine(GD.tm[id]))}</span><span class="grow"><b>${esc(o.name)}</b><small>${o.power ? `${esc(t('pow'))} ${o.power} · ` : ''}${esc(t('cat')[o.cat])}</small></span>${spotTag(spotCount('m' + id))}${pill(o.type, 'xs')}</button>`;
}
function viewItem(id) { const v = View({ title: '', back: true, render: renderItem, route: ['item', +id] }); v.id = +id; return v; }
function renderItem(v) {
  v.acts = { retryItems: () => { v.itemErr = false; v.render(); } };
  if (!needItems(v, true)) { v.title(itemName(v.id)); v.sc.innerHTML = itemsWait(v); return; }
  const o = itemObj(v.id);
  if (!o) { v.title(''); v.sc.innerHTML = `<div class="empty"><b>${esc(t('unknownItem'))}</b></div>`; return; }
  const ig = IG[G.id], name = itemName(o.id), key = String(o.id);
  v.title(name);
  const tags = [t('ig_' + grpOf(o)), o.cost ? `${t('price')} ₽${o.cost.toLocaleString(locale())}` : t('notSold'), G.gen >= 4 && canHold() && o.fling ? `${t('fling')} ${o.fling}` : ''].filter(Boolean);
  const own = isDE() ? ig.d[key] : ig.f[key];
  let h = `<div class="ihero">${itemIcon(o.id, 64)}<div class="grow"><h2>${esc(name)}</h2><div class="tags">${tags.map((x) => `<span>${esc(x)}</span>`).join('')}</div></div></div>`;
  if (!ig.set.has(o.id)) h += `<p class="note">${esc(t('itemNotIn', gameName(G)))}</p>`;
  if (isDE() && ITEM_OLD_DE[o.id]) h += `<p class="note">${esc(t('itemOldName', ...ITEM_OLD_DE[o.id]))}</p>`;
  if (!isDE() && o.eff) h += `<h3 class="sh">${esc(t('effect'))}</h3><div class="card"><p class="txt">${esc(o.eff)}</p></div>`;
  if (own) h += `<h3 class="sh">${esc(isDE() ? t('effect') : t('gameText'))}<b>${esc(gameShort(G))}</b></h3><div class="card"><p class="txt">${esc(own)}</p></div>`;
  if (ig.set.has(o.id) || acqOf(key).length) h += whereHtml(key);
  const hw = heldBy(o.id).sort((a, b) => b[2] - a[2]);
  if (hw.length) h += `<h3 class="sh">${esc(t('heldWild'))}<b>${hw.length}</b></h3><div class="card">${hw.map(([pid, mask, r]) => `<button class="crow" data-pid="${pid}">${spr(pid, 42)}<span class="grow"><span class="ctop"><b>${esc(monName(pid))}</b>${verBadge(mask)}</span></span><span class="pctb">${pct(r)}</span></button>`).join('')}</div>`;
  const tw = trainersWith(o.id);
  if (tw.length) h += `<h3 class="sh">${esc(t('heldTrainers'))}<b>${tw.length}</b></h3><div class="card">${tw.slice(0, 40).map(([bi, p]) => `<button class="crow" data-boss="${bi}">${spr(p[0], 42)}<span class="grow"><span class="ctop"><b>${esc(monName(p[0]))}</b><span class="lv">Lv. ${p[1]}</span></span><small>${esc(bossName(GD.boss[bi].n))} · ${esc(bossLoc(GD.boss[bi].l))}</small></span>${ICON.chev}</button>`).join('')}</div>`;
  const ev = evosWith(o);
  if (ev.length) h += `<h3 class="sh">${esc(t('usedEvo'))}</h3><div class="card">${ev.map(([fp, tp, m]) => `<button class="crow" data-pid="${tp}">${spr(fp, 38)}<span class="evarr" aria-hidden="true">→</span>${spr(tp, 38)}<span class="grow"><span class="ctop"><b>${esc(monName(tp))}</b></span><small>${esc(evoText(m))}</small></span>${ICON.chev}</button>`).join('')}</div>`;
  const pop = canHold() ? popularWith(o.id) : [];
  if (pop.length) h += `<h3 class="sh">${esc(t('popular'))}<b>Showdown</b></h3><div class="card">${pop.map((r) => `<button class="crow" data-pid="${r.pid}">${spr(r.pid, 42)}<span class="grow"><span class="ctop"><b>${esc(monName(r.pid))}</b>${pills(typesOf(MON.get(r.pid)), 'xs')}</span><small>${esc(r.tier)}</small></span><span class="pctb">${pct(r.pct)}</span></button>`).join('')}</div>${noteI(t('popNoteShort', usageMonth()), t('popNote', usageMonth()))}`;
  v.sc.innerHTML = h;
}

/* item slot in the team builder */
function pickItem(mb, done, taken) {
  const ig = IG[G.id], u = usageOf(mb.pid);
  taken = taken || new Map(); // item -> the teammate holding it (Champions: one of each item)
  const top = u ? u[2].filter(([id]) => itemObj(id) && ig.set.has(id)) : [];
  const row = (id, extra) => `<button class="irow${taken.has(id) ? ' taken' : ''}" data-i="${id}" data-q="${esc(norm(itemName(id)) + ' ' + norm(itemObj(id).en) + ' ' + norm(itemOldNames(id)))}">${itemIcon(id, 32)}<span class="grow"><b>${esc(itemName(id))}</b><small>${esc(taken.has(id) ? t('chHeldBy', taken.get(id)) : itemText(id))}</small></span>${extra || ''}${mb.item === id ? ICON.check : ''}</button>`;
  const all = [...ig.set].map(itemObj).filter((o) => o && HOLDABLE.includes(o.g)).sort((a, b) => itemName(a.id).localeCompare(itemName(b.id), locale()));
  const html = `<div class="pad"><label class="search">${ICON.search}<input type="search" placeholder="${esc(t('searchItems'))}" aria-label="${esc(t('searchItems'))}" autocomplete="off" autocorrect="off" spellcheck="false"></label></div>
  ${mb.item ? `<div class="list" style="margin-top:10px"><button class="lrow" data-i="0"><span class="grow" style="color:var(--accent)">${esc(t('noItem'))}</span></button></div>` : ''}
  ${top.length ? `<h3 class="sh">${esc(t('mostUsed'))}<b>Showdown ${esc(u[0])}</b></h3><div class="list">${top.map(([id, p]) => row(id, `<span class="pctb">${pct(p)}</span>`)).join('')}</div>` : ''}
  ${HOLDABLE.map((g) => { const list = all.filter((o) => o.g === g); return list.length ? `<h3 class="sh">${esc(t('ig_' + g))}<b>${list.length}</b></h3><div class="list">${list.map((o) => row(o.id)).join('')}</div>` : ''; }).join('')}
  ${top.length ? `<p class="note">${esc(t('usageNote', u[0], usageMonth()))}</p>` : ''}`;
  openSheet(t('pickItem'), html, (e) => {
    const b = e.target.closest('[data-i]');
    if (!b) return;
    if (taken.has(+b.dataset.i)) { toast(t('chDupItem', itemName(+b.dataset.i))); return; }
    mb.item = +b.dataset.i || 0;
    closeSheet();
    done();
  }, (body) => {
    const inp = body.querySelector('input');
    const rows = [...body.querySelectorAll('[data-q]')];
    inp.addEventListener('input', () => {
      const q = norm(inp.value);
      for (const r of rows) r.hidden = !!q && !r.dataset.q.includes(q);
      body.querySelectorAll('.sh').forEach((h) => { const l = h.nextElementSibling; if (!l || !l.classList.contains('list')) return; const n = [...l.children].filter((c) => !c.hidden && c.dataset.q).length, b = h.querySelector('b'); h.hidden = !n; if (b && !b.textContent.startsWith('Showdown')) b.textContent = n; });
    });
  });
}
// the stages before a Pokémon (closest first); what they learn stays when they evolve
function prevosOf(pid) {
  const m = MON.get(pid), edges = INF.evo[SP[m.sid].chain] || [], out = [];
  let cur = edges.some((e) => e[1] === pid) ? pid : SP[m.sid].forms[0];
  for (let i = 0; i < 5; i++) {
    const e = edges.find((x) => x[1] === cur);
    if (!e || out.includes(e[0])) break;
    out.push(e[0]);
    cur = e[0];
  }
  return out.filter((p) => MON.has(p) && inGame(MON.get(p).sid));
}
// moves only an earlier stage gets in this game: egg moves (via the baby) and level-up moves this stage doesn't learn
function prevoMoves(pid) {
  const own = learnableOwn(pid), egg = [], lvl = [];
  for (const p of prevosOf(pid)) {
    const lf = learnFor(MON.get(p));
    if (!lf) continue;
    const [L, , E] = lf.L;
    for (const id of E) if (!own.has(id) && !egg.some((x) => x[0] === id)) egg.push([id, p]);
    // Volt Tackle: breed a Pikachu or Raichu holding a Light Ball (method 6 in the 'other' list)
    for (const [how, id] of lf.L[4] || []) if (how === 6 && !own.has(id) && !egg.some((x) => x[0] === id)) egg.push([id, p, 1]);
    for (const [lv, id] of L) if (!own.has(id) && !lvl.some((x) => x[1] === id) && !E.includes(id)) lvl.push([lv, id, p]);
  }
  return { egg, lvl };
}
function learnableOwn(pid) {
  const lf = learnFor(MON.get(pid)), out = new Set();
  if (!lf) return out;
  const [L, M, E, Tt, O] = lf.L;
  L.forEach((x) => out.add(x[1])); M.forEach((x) => out.add(x)); E.forEach((x) => out.add(x)); Tt.forEach((x) => out.add(x)); O.forEach((x) => out.add(x[1]));
  return out;
}
function learnable(pid) { // including what earlier stages learn
  const out = learnableOwn(pid);
  if (!MON.has(pid) || G.id === CHAMP) return out;
  const pm = prevoMoves(pid);
  pm.egg.forEach((x) => out.add(x[0]));
  pm.lvl.forEach((x) => out.add(x[1]));
  return out;
}
// the most common item, ability, moves, nature and spread on Showdown, where this game allows them
function applySet(mb, u) {
  if (isChamp()) { const b = champBuildsOf(mb.pid, 'vgc')[0]; if (b) { applyChampBuild(mb, b); return; } }
  const [, , its, abs, mvs, spread] = u;
  if (canHold()) { const it = its.find(([id]) => itemObj(id) && IG[G.id].set.has(id)); if (it) mb.item = it[0]; }
  const legal = abilOf(MON.get(mb.pid)).map((x) => x.a);
  const ab = abs.find(([id]) => legal.includes(id));
  if (ab) mb.ab = ab[0];
  const can = learnable(mb.pid);
  const moves = mvs.map(([id]) => id).filter((id) => can.has(id) && MOVE.has(id)).slice(0, 4);
  if (moves.length) mb.mv = moves;
  if (spread && G.gen >= 3) {
    if (natureOf(spread[0])) mb.nat = spread[0];
    if (statMode() === 'ev' && spread[1].some(Boolean)) mb.ev = spread[1].map((x) => clampN(x, 0, evCap()));
  }
  if (statMode() === 'dv') { mb.ev = Array(6).fill(evCap()); mb.iv = Array(6).fill(15); }
}
function setParts() {
  const p = t('setParts'), out = [];
  if (canHold()) out.push(p.item);
  if (gameHasAbil()) out.push(p.ability);
  out.push(p.moves);
  if (G.gen >= 3) out.push(p.nature);
  if (statMode() === 'ev') out.push(p.evs);
  if (statMode() === 'sp') out.push(t('chSp').toLowerCase());
  const s = out.join(', ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

