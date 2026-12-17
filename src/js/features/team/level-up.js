/* ---------------- Quick levels ----------------
   − and + on each team slot. A level up asks, like the games do, when the Pokémon learns a move at that level
   (learn it in a free slot, replace one of 4, or skip) and when it can evolve at that level (evolve or not now).
   After an evolution the new form's moves at that level, and from Gen 7 on its moves "on evolution", are asked too. */
function levelStep(v, i, d) {
  const tm = teamById(v.id), mb = tm && tm.mons[i];
  if (!mb) return;
  const lv = clampN((mb.lv || 1) + d, 1, 100);
  if (lv === mb.lv) return;
  mb.lv = lv;
  saveTeams();
  renderInPlace(v);
  if (d > 0) lvPrompts(v, i, lvAsks(mb, lv, false));
}
// what a Pokémon is asked at a new level: the moves it learns then, then an evolution that needs this level
function lvAsks(mb, lv, evolved) {
  const out = [], lf = learnFor(MON.get(mb.pid)), have = new Set(mb.mv.filter(Boolean));
  if (lf) for (const [l, id] of lf.L[0]) if ((l === lv || (evolved && l === 0 && G.gen >= 7)) && MOVE.has(id) && !have.has(id) && !out.some((a) => a.id === id)) out.push({ k: 'move', id });
  if (!evolved) for (const [tp, ms] of EVO_FROM.get(mb.pid) || []) {
    if (!MON.has(tp) || !inGame(MON.get(tp).sid)) continue;
    const m = ms.find(evoHere);
    if (m && m[5] === lv) out.push({ k: 'evo', tp, how: evoText(m), plain: /^Level \d+$/.test(m[0]) });
  }
  return out;
}
// one question at a time, each in the sheet; the answer is saved before the next one comes
function lvPrompts(v, i, asks) {
  const tm = teamById(v.id), mb = tm && tm.mons[i];
  if (!mb || !asks.length) return;
  const [a, ...rest] = asks, name = monName(mb.pid);
  const next = (more = []) => { saveTeams(); renderInPlace(v); closeSheet(); setTimeout(() => lvPrompts(v, i, [...more, ...rest]), 380); };
  if (a.k === 'evo') {
    openSheet(t('lvEvoTitle', name), `<div class="lvask">${spr(mb.pid, 64, mb.shiny)}<span class="lvarrow">${ICON.chev}</span>${spr(a.tp, 64, mb.shiny)}</div>
      <p class="note lvq">${esc(t('lvEvoQ', name, monName(a.tp)))}${a.plain ? '' : `<br>${esc(t('lvEvoHow', a.how))}`}</p>
      <div class="pad lvbtns"><button class="btn" data-act="lvevo">${esc(t('lvEvoYes'))}</button><button class="btn sec" data-act="lvno">${esc(t('lvEvoNo'))}</button></div>`, (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      if (b.dataset.act === 'lvno') return next();
      mb.pid = a.tp;
      next(lvAsks(mb, mb.lv, true)); // the new form may learn something right away
    });
    return;
  }
  const o = mv(a.id), slots = [0, 1, 2, 3].map((k) => mb.mv[k] || 0), free = slots.indexOf(0);
  const info = `<div class="card"><div class="mvslot lvmove">${moveLine(o)}</div></div>`;
  const body = free >= 0
    ? `<p class="note lvq">${esc(t('lvMoveQ', name, o.name))}</p>${info}<div class="pad lvbtns"><button class="btn" data-act="lvlearn" data-k="${free}">${esc(t('lvLearn'))}</button><button class="btn sec" data-act="lvno">${esc(t('lvSkip'))}</button></div>`
    : `<p class="note lvq">${esc(t('lvMoveFull', name, o.name))}</p>${info}<h3 class="sh">${esc(t('lvForget'))}</h3><div class="card">${slots.map((id, k) => `<button class="mvslot" data-act="lvlearn" data-k="${k}">${moveLine(mv(id))}</button>`).join('')}</div><div class="pad lvbtns"><button class="btn sec" data-act="lvno">${esc(t('lvDont', o.name))}</button></div>`;
  openSheet(t('lvMoveTitle', o.name), body, (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'lvno') return next();
    const k = +b.dataset.k, old = mb.mv[k];
    while (mb.mv.length < 4) mb.mv.push(0);
    mb.mv[k] = a.id;
    if (!rest.length) toast(old ? t('lvLearnedFor', name, o.name, mv(old).name) : t('lvLearned', name, o.name)); // a next question is feedback enough
    next();
  });
}
// a move as the moves card shows it: category, name, power and accuracy, type
const moveLine = (o) => (o ? `${cat(o.cat)}<span class="grow"><b>${esc(o.name)}</b><small>${esc([o.power ? `${t('pow')} ${o.power}` : '', o.acc ? `${t('acc')} ${o.acc}` : ''].filter(Boolean).join(', '))}</small></span>${pill(o.type, 'xs')}` : '');
