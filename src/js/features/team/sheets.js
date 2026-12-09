/* sheets */
function openSheet(title, html, onClick, onOpen) {
  $('#sheetTitle').textContent = title;
  const body = $('#sheetBody');
  body.innerHTML = html;
  body.onclick = onClick || null;
  const sh = $('#sheet');
  clearTimeout(sheetT);
  sh.classList.remove('closing');
  sh.querySelector('.card2').style.transform = '';
  sh.querySelector('.card2').classList.toggle('tall', !!body.querySelector('input[type=search]'));
  sh.hidden = false;
  body.scrollTop = 0; // after showing: a hidden element keeps its old scroll position
  if (onOpen) onOpen(body);
}
function pickPokemon(onPick) {
  const rows = [], seen = new Set();
  for (const d of G.dex) for (const [n, sid] of C.dex[d[0]] || []) if (!seen.has(sid) && SP[sid]) { seen.add(sid); rows.push([n, sid]); }
  for (let s = 1; s < SP.length; s++) if (!seen.has(s) && inGame(s)) { seen.add(s); rows.push([s, s]); }
  const html = `<div class="pad"><label class="search">${ICON.search}<input type="search" placeholder="${esc(t('searchDex'))}" aria-label="${esc(t('searchDexAria'))}" autocomplete="off" autocorrect="off" spellcheck="false"></label></div>
  <div class="list pk-list">${rows.map(([n, sid]) => { const pid = SP[sid].forms[0]; return `<button class="row" data-a="${pid}" data-q="${esc(norm(spName(sid)) + ' ' + norm(SP[sid].name) + ' ' + sid + ' ' + n)}"><span class="num">#${pad(n, 3)}</span>${spr(pid, 50)}<span class="nm">${esc(spName(sid))}</span>${pills(typesOf(MON.get(pid)), 'sm')}</button>`; }).join('')}</div>`;
  openSheet(t('addPkmn'), html, (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    closeSheet();
    onPick(+b.dataset.a);
  }, (body) => {
    const inp = body.querySelector('input');
    const items = [...body.querySelectorAll('.pk-list .row')];
    inp.addEventListener('input', () => {
      const q = norm(inp.value), qn = inp.value.replace(/[^0-9]/g, '');
      for (const r of items) r.hidden = !!q && !r.dataset.q.split(' ').some((w) => (qn && w === qn) || (!/^\d+$/.test(w) && w.includes(q)));
    });
  });
}
function pickMove(mb, slot, done) {
  const lf = learnFor(MON.get(mb.pid));
  const [L, M, E, Tt, O] = lf ? lf.L : [[], [], [], [], []];
  const seen = new Set();
  const group = (title, list) => {
    const items = list.filter(([id]) => MOVE.has(id) && !seen.has(id) && seen.add(id));
    return items.length ? `<h3 class="sh">${esc(title)}<b>${items.length}</b></h3><div class="list"><div class="mhead nolv"><span>${esc(t('move'))}</span><span class="n">${esc(t('pow'))}</span><span class="n">${esc(t('acc'))}</span><span class="n">${esc(t('pp'))}</span></div>${items.map(([id, how]) => { const o = mv(id); return `<button class="mrow nolv" data-m="${id}" data-q="${esc(norm(o.name) + ' ' + norm(MOVE.get(id).name))}"><span><span class="mn">${esc(o.name)}</span><span class="ml">${pill(o.type, 'xs')}${cat(o.cat)}${how ? `<span class="tag">${esc(how)}</span>` : ''}</span></span><span class="n${o.power ? '' : ' d'}">${o.power ?? '—'}</span><span class="n${o.acc ? '' : ' d'}">${o.acc ?? '—'}</span><span class="n">${o.pp ?? '—'}</span></button>`; }).join('')}</div>` : '';
  };
  const html = `<div class="pad"><label class="search">${ICON.search}<input type="search" placeholder="${esc(t('searchMoves'))}" aria-label="${esc(t('searchMoves'))}" autocomplete="off" autocorrect="off" spellcheck="false"></label></div>
  ${mb.mv[slot] ? `<div class="list" style="margin-top:10px"><button class="lrow" data-m="0"><span class="grow" style="color:var(--accent)">${esc(t('noMove'))}</span></button></div>` : ''}
  ${group(t('level'), L.slice().sort((a, c) => a[0] - c[0]).map(([lv, id]) => [id, lv === 0 ? t('evoLv') : `Lv. ${lv}`]))}
  ${group(G.id === 'swsh' ? t('tmtr') : t('tm'), M.map((id) => [id, GD.tm[id] ? machine(GD.tm[id]) : '']))}
  ${group(t('egg'), [...E.map((id) => [id, '']), ...(G.id === CHAMP ? [] : prevoMoves(mb.pid).egg.map(([id, p]) => [id, t('viaMon', monName(p))]))])}${group(t('tutor'), Tt.map((id) => [id, '']))}${group(t('other'), O.map(([, id]) => [id, '']))}${G.id === CHAMP ? '' : group(t('preEvo'), prevoMoves(mb.pid).lvl.map(([lv, id, p]) => [id, `${monName(p)} · ${lv === 0 ? t('evoLv') : 'Lv. ' + lv}`]))}`;
  openSheet(t('pickMove'), html, (e) => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    const id = +b.dataset.m;
    const cur = mb.mv.slice(0, 4);
    while (cur.length < 4) cur.push(0);
    const other = cur.indexOf(id);
    if (id && other >= 0 && other !== slot) cur[other] = cur[slot];
    cur[slot] = id;
    mb.mv = cur.filter(Boolean);
    closeSheet();
    done();
  }, (body) => {
    const inp = body.querySelector('input');
    const items = [...body.querySelectorAll('[data-q]')];
    inp.addEventListener('input', () => {
      const q = norm(inp.value);
      for (const r of items) r.hidden = !!q && !r.dataset.q.includes(q);
      body.querySelectorAll('.sh').forEach((h) => { const l = h.nextElementSibling; if (!l) return; const n = [...l.querySelectorAll('[data-q]')].filter((c) => !c.hidden).length, b = h.querySelector('b'); h.hidden = l.hidden = !n; if (b) b.textContent = n; });
    });
  });
}
const NEUTRAL_AT = { 2: 'Hardy', 3: 'Docile', 4: 'Bashful', 5: 'Quirky', 6: 'Serious' }; // the game's own order puts them on the diagonal
function natureGrid(sel, pick) {
  const S = t('statsShort'), K = [2, 3, 4, 5, 6];
  const lab = (n) => (isDE() ? DE.natures[INF.natures.indexOf(n)][0] : n[0]);
  const at = (u, d) => INF.natures.find((n) => (u === d ? n[0] === NEUTRAL_AT[u] : n[1] === u && n[2] === d));
  const likes = (u) => { const n = INF.natures.find((x) => x[1] === u && x[2] !== u); if (!n) return ''; const i = INF.natures.indexOf(n); return isDE() ? DE.natures[i][1] : n[3]; };
  const cell = (n, u, d) => { const cls = `${u === d ? 'neu' : ''}${sel === n[0] ? ' on' : ''}`; return pick ? `<button class="${cls}" data-n="${esc(n[0])}" aria-pressed="${sel === n[0]}">${esc(lab(n))}</button>` : `<span class="${cls}">${esc(lab(n))}</span>`; };
  return `<table class="natg"><thead><tr><th></th>${K.map((d) => `<th class="dn">−${esc(S[d - 1])}</th>`).join('')}</tr></thead><tbody>${K.map((u) => `<tr><th><span class="up">+${esc(S[u - 1])}</span><small>${esc(likes(u))}</small></th>${K.map((d) => { const n = at(u, d); return `<td>${n ? cell(n, u, d) : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
}
function pickNature(mb, done) {
  const html = `<div class="card natcard">${natureGrid(mb.nat, true)}</div><p class="note">${esc(t('natGridNote'))}</p>`;
  openSheet(t('nature'), html, (e) => {
    const b = e.target.closest('[data-n]');
    if (!b) return;
    mb.nat = b.dataset.n;
    closeSheet();
    done();
  });
}

function pickAbility(mb, done) {
  const abil = abilOf(MON.get(mb.pid));
  const html = `<div class="list">${abil.map(({ a, h }) => `<button class="ab abpick" data-a="${a}"><b>${esc(abilName(a))}</b>${h ? `<span class="tag">${esc(t('hidden'))}</span>` : ''}${mb.ab === a ? ICON.check : ''}<p>${esc(abilDesc(a))}</p></button>`).join('')}</div>`;
  openSheet(t('ability'), html, (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    mb.ab = +b.dataset.a;
    closeSheet();
    done();
  });
}

