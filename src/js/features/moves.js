/* ---------------- moves ---------------- */
function viewMoves() { return View({ title: '', back: true, large: true, render: renderMoves, state: { q: '', types: [], cat: 0 }, route: ['page', 'moves'] }); }
function renderMoves(v) {
  v.title(t('moves'));
  v.sc.innerHTML = `<div class="lt"><h2>${esc(t('moves'))}</h2>${gamePill()}</div>
  <div class="pad"><div class="sbar"><label class="search">${ICON.search}<input type="search" placeholder="${esc(t('searchMoves'))}" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="${esc(t('searchMoves'))}" value="${esc(v.state.q)}"></label>${filterBtn((v.state.types || []).length)}</div>
  <div class="seg" role="group" aria-label="${esc(t('category'))}">${[[0, t('all')], [2, t('cat')[2]], [3, t('cat')[3]], [1, t('cat')[1]]].map(([c, l]) => `<button data-act="cat" data-c="${c}" class="${v.state.cat === c ? 'on' : ''}">${esc(l)}</button>`).join('')}</div></div>
  <div class="fsum" role="group" aria-label="${esc(t('typeFilter'))}"${(v.state.types || []).length ? '' : ' hidden'}>${filterSum(v.state.types || [])}</div>
  <div class="mvOut"></div>`;
  const inp = v.sc.querySelector('input');
  let deb;
  inp.addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(() => { v.state.q = inp.value; movesList(v); }, 90); });
  v.acts = {
    cat: (b) => { v.state.cat = +b.dataset.c; v.sc.querySelectorAll('.seg button').forEach((x) => x.classList.toggle('on', x === b)); movesList(v); },
    filter: () => openTypeFilter(v.state.types, 1, refresh),
    untype: () => { v.state.types = []; refresh(); },
    clearf: () => { v.state.types = []; refresh(); },
  };
  function refresh() {
    const n = v.state.types.length;
    v.sc.querySelector('.fbtn').outerHTML = filterBtn(n);
    const sum = v.sc.querySelector('.fsum');
    sum.innerHTML = filterSum(v.state.types);
    sum.hidden = !n;
    movesList(v);
  }
  movesList(v);
}
function movesList(v) {
  const q = norm(v.state.q || '');
  const ids = [...GD.moveSet].map(mv).filter((o) => o && (!q || norm(o.name).includes(q) || norm(MOVE.get(o.id).name).includes(q)) && (!(v.state.types || []).length || v.state.types.includes(o.type)) && (!v.state.cat || o.cat === v.state.cat)).sort((a, b) => a.name.localeCompare(b.name, locale()));
  v.sc.querySelector('.mvOut').innerHTML = ids.length ? `<div class="count">${esc(t('movesCount', ids.length, gameName(G)))}</div><div class="card" style="margin-top:8px">${MHEAD('')}${ids.map((o) => moveRow(o.id)).join('')}</div>` : `<div class="empty"><b>${esc(t('noMoves'))}</b>${esc(t('noMovesTip'))}</div>`;
}
function viewMove(id) { const v = View({ title: '', back: true, render: renderMove, route: ['move', id] }); v.id = id; return v; }
/* move details: flags, targets and Z-Move / Max Move power, from Showdown's move data (data/movemeta.json) */
let MMETA = null, MMETA_P = null;
function needMeta(v) {
  if (MMETA) return true;
  if (!MMETA_P) MMETA_P = getJSON(vq('data/movemeta.json')).then((d) => { MMETA = d; }, () => { MMETA_P = null; });
  if (!v.metaWait && MMETA_P) { v.metaWait = 1; MMETA_P.finally(() => { v.metaWait = 0; if (MMETA && v.el.isConnected) { const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; } }); }
  return false;
}
const mflag = (r, f) => !!(r[0] & (1 << MMETA.f.indexOf(f)));
// which flags matter in which games: [flag, first generation, last generation]
const MF_SHOW = [['sound', 3], ['punch', 4], ['bite', 6], ['pulse', 6], ['slicing', 9], ['wind', 9], ['bullet', 6], ['powder', 6], ['dance', 7], ['reflectable', 3], ['snatch', 3, 7], ['bypasssub', 6], ['defrost', 2], ['gravity', 4], ['heal', 4]];
const HITS_FOE = ['normal', 'adjacentFoe', 'allAdjacentFoes', 'allAdjacent', 'any', 'randomNormal', 'adjacentAlly'];
function zPower(o, r) {
  if (typeof r[2] === 'number' && r[2]) return r[2];
  const bp = (o.power || 0) * (r[4] ? 3 : 1);
  return !bp ? 100 : bp >= 140 ? 200 : bp >= 130 ? 195 : bp >= 120 ? 190 : bp >= 110 ? 185 : bp >= 100 ? 180 : bp >= 90 ? 175 : bp >= 80 ? 160 : bp >= 70 ? 140 : bp >= 60 ? 120 : 100;
}
function maxPower(o, r) {
  if (r[3]) return r[3];
  const bp = o.power || 0, fp = o.type === 2 || o.type === 4; // Fighting and Poison Max Moves are weaker
  if (!bp) return 100;
  const steps = fp ? [100, 95, 90, 85, 80, 75, 70] : [150, 140, 130, 120, 110, 100, 90];
  return steps[bp >= 150 ? 0 : bp >= 110 ? 1 : bp >= 75 ? 2 : bp >= 65 ? 3 : bp >= 55 ? 4 : bp >= 45 ? 5 : 6];
}
function zEffect(code) {
  if (!code || typeof code !== 'string') return '';
  if (/^[a-z]+\d(\+[a-z]+\d)*$/.test(code)) {
    const parts = code.split('+').map((x) => [x.replace(/\d$/, ''), +x.slice(-1)]);
    if (parts.length >= 5) return t('zAll', parts[0][1]);
    return parts.map(([s, n]) => t('zBoost', t('statFull')[s] || s, n)).join(', ');
  }
  return t('zfx_' + code) === 'zfx_' + code ? '' : t('zfx_' + code);
}
function moveDetails(id, o) {
  const r = MMETA && MMETA.m[id];
  if (!r) return '';
  const gen = G.gen, tg = MMETA.t[r[1]], dmg = o.cat !== 1, rows = [];
  const kv = (k, val) => `<div class="mdkv"><span>${esc(k)}</span><b>${esc(val)}</b></div>`;
  // single battles only before Generation 3, so "next to the user" means nothing there
  let h = gen >= 3 ? kv(t('mdTarget'), t('tg')[tg] || '—') : '';
  if ((tg === 'allAdjacentFoes' || tg === 'allAdjacent') && gen >= 4 && dmg) h += `<p class="mdnote">${esc(t('mdSpread'))}</p>`;
  if (dmg && gen >= 3) h += kv(t('mdContact'), t(mflag(r, 'contact') ? 'yes' : 'no')) + (mflag(r, 'contact') ? `<p class="mdnote">${esc(t('mf').contact[1])}</p>` : '');
  if (HITS_FOE.includes(tg) && gen >= 2) h += kv(t('mdProtect'), t(mflag(r, 'protect') ? 'yes' : 'no'));
  for (const [f, from, until] of MF_SHOW) {
    if (!mflag(r, f) || gen < from || (until && gen > until)) continue;
    if (f === 'bypasssub' && mflag(r, 'sound')) continue; // the sound line already says it
    rows.push(`<div class="mdf"><b>${esc(t('mf')[f][0])}</b><span>${esc(t('mf')[f][1] + (f === 'sound' && gen >= 6 ? t('mfSoundSub') : ''))}</span></div>`);
  }
  let out = h || rows.length ? `<h3 class="sh">${esc(t('mdHow'))}</h3><div class="card mdcard">${h}${rows.join('')}</div>` : '';
  // Z-Moves in Sun & Moon / Ultra Sun & Ultra Moon, Max Moves in Sword & Shield
  if (gen === 7 && G.id !== 'lgpe' && MMETA.z[o.type]) {
    if (dmg) {
      const zid = MMETA.z[o.type][o.cat === 3 ? 1 : 0], zo = zid && mv(zid);
      if (zo) out += `<h3 class="sh">${esc(t('zMove'))}</h3><div class="card"><button class="lrow" data-move="${zid}"><span class="grow">${esc(zo.name)}<small>${esc(t('zPow', zPower(o, r)))}</small></span>${ICON.chev}</button></div>`;
    } else if (zEffect(r[2])) out += `<h3 class="sh">${esc(t('zMove'))}</h3><div class="card"><p class="txt">${esc(t('zStatus', zEffect(r[2])))}</p></div>`;
  }
  if (G.id === 'swsh') {
    const xid = dmg ? MMETA.x[o.type] : MMETA.x[0], xo = xid && mv(xid);
    if (xo) out += `<h3 class="sh">${esc(t('maxMove'))}</h3><div class="card"><button class="lrow" data-move="${xid}"><span class="grow">${esc(xo.name)}<small>${esc(dmg ? t('zPow', maxPower(o, r)) + ' · ' + (xo.eff || '') : xo.eff || '')}</small></span>${ICON.chev}</button></div>`;
  }
  return out;
}
function renderMove(v) {
  const o = mv(v.id);
  if (!o) { v.sc.innerHTML = `<div class="empty"><b>${esc(t('unknownMove'))}</b></div>`; return; }
  v.title(o.name);
  const tm = GD.tm[v.id];
  const L = [], TMs = [], Eg = [], Tu = [];
  for (const pid in GD.learn) {
    const [l, M, E, Tt] = GD.learn[pid], p = +pid;
    const hit = l.find((x) => x[1] === v.id);
    if (hit) L.push([p, hit[0]]);
    if (M.includes(v.id)) TMs.push(p);
    if (E.includes(v.id)) Eg.push(p);
    if (Tt.includes(v.id)) Tu.push(p);
  }
  const cell = (p, sub) => `<button class="gcell" data-pid="${p}">${spr(p, 56)}<span>${esc(monName(p))}</span>${sub != null ? `<small>${esc(sub)}</small>` : ''}</button>`;
  const sec = (title, arr, fn) => (arr.length ? `<h3 class="sh">${esc(title)}<b>${arr.length}</b></h3><div class="card grid">${arr.map(fn).join('')}</div>` : '');
  const mk = tm ? machine(tm).replace(/\d+$/, '') : 'TM';
  let tmWhere = '';
  if (tm && ITEM_LOC_GAMES.has(G.id) && needItems(v)) {
    const spots = spotRows('m' + v.id), rows = srcRows('m' + v.id) + spots;
    tmWhere = `<h3 class="sh">${esc(t('whereFind'))}<b>${esc(machine(tm))}</b></h3>${rows ? `<div class="card">${rows}</div>${!spots ? '' : noteI(G.id === 'hgss' ? t('locBallShort') : t('locItemShort'), t('locItemNote') + (G.id === 'hgss' ? ' ' + t('locBallNote') : ''))}` : `<div class="card"><p class="txt" style="color:var(--ink2)">${esc(t('noItemLoc'))}</p></div>`}`;
  }
  v.sc.innerHTML = `<div class="mhero" style="${tvars(o.type)}"><h2>${esc(o.name)}</h2><div class="row2">${pill(o.type)}${cat(o.cat)}<span>${esc(t('cat')[o.cat])}</span>${tm ? `<span class="tag" style="background:rgba(255,255,255,.25);color:inherit">${esc(machine(tm))}</span>` : ''}</div></div>
  <h3 class="sh">${esc(t('inGame', gameName(G)))}</h3><div class="card stats3"><div><span>${esc(t('power'))}</span><b>${o.power ?? '—'}</b></div><div><span>${esc(t('accuracy'))}</span><b>${o.acc != null ? pct(o.acc) : '—'}</b></div><div><span>${esc(t('ppLong'))}</span><b>${o.pp ?? '—'}</b></div><div><span>${esc(t('priority'))}</span><b>${o.prio > 0 ? '+' + o.prio : o.prio}</b></div></div>
  <h3 class="sh">${esc(t('effect'))}</h3><div class="card"><p class="txt">${esc(o.eff || t('noDesc'))}</p></div>${GD.moveSet.has(v.id) ? '' : `<p class="note">${esc(t('noLearn', o.name, gameName(G)))}</p>`}${needMeta(v) ? moveDetails(v.id, o) : ''}${contestCard(v.id)}${tmWhere}
  ${sec(t('byLevel'), L.sort((a, b) => a[1] - b[1] || a[0] - b[0]), ([p, lv]) => cell(p, lv === 0 ? t('evoLv') : 'Lv. ' + lv))}
  ${sec(t('byMachine', mk), TMs, (p) => cell(p))}${sec(t('eggFor'), Eg, (p) => cell(p))}${sec(t('byTutor'), Tu, (p) => cell(p))}`;
}

