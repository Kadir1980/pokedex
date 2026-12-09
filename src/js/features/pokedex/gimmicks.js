/* battle gimmicks and side games (data/gimmick.json): exclusive Z-Moves, G-Max moves, contests, Pokéathlon */
let GIM = null, GIM_P = null;
function gim() {
  if (GIM) return GIM;
  if (!GIM_P) GIM_P = getJSON(vq('data/gimmick.json')).then((d) => { GIM = d; rerenderAll(); }, () => { GIM_P = null; });
  return null;
}
const ATH_DE = ['Tempo', 'Kraft', 'Technik', 'Ausdauer', 'Sprungkraft'], CT_DE = { 1: 'Coolness', 2: 'Schönheit', 3: 'Anmut', 4: 'Klugheit', 5: 'Stärke' };
function gimmickCards(m) {
  const want = ['sm', 'usum'].includes(G.id) || G.id === 'swsh' || G.id === 'hgss';
  if (!want) return '';
  const d = gim();
  if (!d) return '';
  let h = '';
  if (G.id === 'sm' || G.id === 'usum') {
    const z = (d.z[m.sid] || []).filter((e) => !e[3] || e[3] === m.pid);
    if (z.length) h += `<h3 class="sh">${esc(t('zExclusive'))}</h3><div class="card">${z.map(([zid, base, it]) => `<button class="lrow" data-move="${zid}">${mv(zid) ? pill(mv(zid).type, 'xs') : ''}<span class="grow">${esc(moveName(zid))}<small>${esc(t('zFrom', moveName(base), it ? itemName(it) : ''))}</small></span>${ICON.chev}</button>`).join('')}</div>`;
  }
  if (G.id === 'swsh') {
    const g = d.gmax[m.pid] || d.gmax[SP[m.sid].forms[0]];
    if (g) h += `<h3 class="sh">${esc(t('gmaxTitle'))}</h3><div class="card"><div class="lrow">${pill(g[1], 'xs')}<span class="grow">${esc(g[0])}<small>${esc(g[2])}</small></span></div></div><p class="note">${esc(t('gmaxNote'))}</p>`;
  }
  if (G.id === 'hgss') {
    const a = d.ath[m.pid] || d.ath[SP[m.sid].forms[0]];
    if (a) h += `<h3 class="sh">${esc(t('athTitle'))}</h3><div class="card kv">${a.map(([base, max], i) => `<div><span>${esc(isDE() ? ATH_DE[i] : d.athn[i][0])}</span><b class="stars" aria-label="${base} / ${max}">${'★'.repeat(base)}<i>${'★'.repeat(Math.max(0, max - base))}</i></b></div>`).join('')}</div><p class="note">${esc(t('athNote'))}</p>`;
  }
  return h;
}
function contestCard(id) {
  const sup = G.id === 'dp' || G.id === 'pt', old = ['rs', 'e', 'oras'].includes(G.id);
  if (!sup && !old) return '';
  const d = gim(), c = d && d.ct[id];
  if (!c) return '';
  const [type, appeal, jam, eff, sapp, seff] = c, nm = isDE() ? CT_DE[type] : d.ctt[type][0], hearts = (n) => '♥'.repeat(n) || '—';
  const kv = (k, v2) => `<div class="mdkv"><span>${esc(k)}</span><b>${esc(v2)}</b></div>`;
  let rows = kv(t('ctType'), nm);
  if (old) rows += kv(t('ctAppeal'), hearts(appeal)) + kv(t('ctJam'), hearts(jam)) + (d.cte[eff] ? `<p class="mdnote">${esc(d.cte[eff])}</p>` : '');
  else rows += kv(t('ctAppeal'), hearts(sapp)) + (d.sce[seff] ? `<p class="mdnote">${esc(d.sce[seff])}</p>` : '');
  return `<h3 class="sh">${esc(t('ctTitle'))}</h3><div class="card mdcard">${rows}</div>`;
}
function moveRow(id, lv, sub, tag) {
  const o = mv(id);
  if (!o) return '';
  const tm = GD.tm[id];
  return `<button class="mrow${lv == null ? ' nolv' : ''}" data-move="${id}">${lv == null ? '' : `<span class="lv">${lv}${sub ? `<small>${esc(sub)}</small>` : ''}</span>`}<span><span class="mn">${esc(o.name)}</span><span class="ml">${pill(o.type, 'xs')}${cat(o.cat)}${tm && lv == null ? `<span class="tag">${esc(machine(tm))}</span>` : ''}${tag ? `<span class="tag">${esc(tag)}</span>` : ''}</span></span><span class="n${o.power ? '' : ' d'}">${o.power ?? '—'}</span><span class="n${o.acc ? '' : ' d'}">${o.acc ?? '—'}</span><span class="n">${o.pp ?? '—'}</span></button>`;
}
const MHEAD = (lv) => `<div class="mhead${lv ? '' : ' nolv'}">${lv ? `<span>${esc(lv)}</span>` : ''}<span>${esc(t('move'))}</span><span class="n">${esc(t('pow'))}</span><span class="n">${esc(t('acc'))}</span><span class="n">${esc(t('pp'))}</span></div>`;
const gameJump = (list) => (list.length ? `<div class="alsoin">${list.map((g) => `<button data-act="gamejump" data-g="${g.id}">${esc(gameName(g))}</button>`).join('')}</div>` : '');
function tabMoves(m) {
  const sp = SP[m.sid];
  const lf = learnFor(m);
  if (!lf) {
    const other = C.games.filter((g) => { const s = atob(g.avail); return s.charCodeAt(sp.sid >> 3) & (1 << (sp.sid & 7)); }).reverse();
    return `<div class="empty"><b>${esc(t('notIn', gameName(G)))}</b>${esc(t('notInTip', spName(sp.sid)))}</div>${other.length ? `<div class="card" style="margin-top:12px">${gameJump(other)}</div>` : ''}`;
  }
  const [L, M, E, Tt, O] = lf.L;
  const k = store.get('movetab', 'lv');
  const pm = G.id === CHAMP ? { egg: [], lvl: [] } : prevoMoves(m.pid);
  const seg = [['lv', t('level'), L.length], ['tm', G.id === CHAMP ? t('chLearnable') : G.id === 'swsh' ? t('tmtr') : t('tm'), M.length], ['egg', t('egg'), E.length + pm.egg.length], ['tutor', t('tutor'), Tt.length]];
  if (O.length) seg.push(['other', t('other'), O.length]);
  if (pm.lvl.length) seg.push(['pre', t('preEvo'), pm.lvl.length]);
  const cur = seg.find((s) => s[0] === k && s[2]) ? k : (seg.find((s) => s[2]) || seg[0])[0];
  let body = '';
  if (cur === 'lv') {
    const hasEnh = L.some((x) => x.length > 2);
    body = MHEAD(t('lv')) + L.map((x) => moveRow(x[1], x[0] === 0 ? t('evoLv') : x[0], x.length > 2 && x[2] != null ? (G.id === 'pla' ? `M${x[2]}` : `+${x[2]}`) : '')).join('');
    if (hasEnh) body += `<p class="note" style="margin:0;padding:10px 14px">${esc(G.id === 'pla' ? t('mastery') : t('plus'))}</p>`;
  } else if (cur === 'tm' && G.id === CHAMP) {
    body = MHEAD('') + M.slice().sort((a, b) => (mv(a) ? mv(a).name : '').localeCompare(mv(b) ? mv(b).name : '', locale())).map((id) => moveRow(id)).join('');
  } else if (cur === 'tm') {
    const tmn = (id) => GD.tm[id] || 'zz';
    const sorted = M.slice().sort((a, b) => tmn(a).localeCompare(tmn(b), 'en', { numeric: true }));
    body = MHEAD(t('tm')) + sorted.map((id) => { const mm = (GD.tm[id] || '').match(/^([A-Z]+)0*(\d+)$/); return moveRow(id, mm ? mm[2] : '—', mm ? machine(mm[1]) : ''); }).join('');
  } else if (cur === 'egg') body = MHEAD('') + E.map((id) => moveRow(id, null, '', eggFromTxt(m.sid, id))).join('') + pm.egg.map(([id, p, lb]) => moveRow(id, null, '', lb ? t('viaLightBall', monName(p)) : `${t('viaMon', monName(p))} · ${eggFromTxt(m.sid, id)}`)).join('');
  else if (cur === 'pre') body = MHEAD(t('lv')) + pm.lvl.map(([lv, id, p]) => moveRow(id, lv === 0 ? t('evoLv') : lv, monName(p))).join('') + `<p class="note" style="margin:0;padding:10px 14px">${esc(t('preEvoNote'))}</p>`;
  else if (cur === 'tutor') body = MHEAD('') + Tt.map((id) => moveRow(id)).join('');
  else body = MHEAD('') + O.map(([, id]) => moveRow(id)).join('');
  return `<div class="subbar"><span>${lf.own ? '' : esc(t('baseMoves'))}${esc(t('movesIn'))}</span>${gamePill()}</div>
  ${G.id === CHAMP ? `<p class="note">${esc(t('chMovesNote', M.length))}</p>` : `<div class="pad"><div class="seg" role="group" aria-label="${esc(t('howLearned'))}">${seg.map(([kk, l, n]) => `<button data-act="mt" data-k="${kk}" class="${kk === cur ? 'on' : ''}" ${n ? '' : 'disabled style="opacity:.4"'}>${esc(l)}<small>${n}</small></button>`).join('')}</div></div>`}
  <div class="card" style="margin-top:10px">${body || `<p class="txt" style="color:var(--ink2)">${esc(t('none'))}</p>`}</div>`;
}
