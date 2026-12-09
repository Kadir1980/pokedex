/* version exclusives: species met in only one version of this game (wild data), with their evolutions */
function exclusives() {
  const nv = G.vers.length, mask = new Map();
  if (nv < 2 || !GD.enc) return null;
  for (const e of GD.enc) {
    if (e[3] === 36) continue; // in-game trades
    const sid = MON.get(e[0]) ? MON.get(e[0]).sid : e[0];
    mask.set(sid, (mask.get(sid) || 0) | e[1]);
  }
  // an evolution you never meet in the wild belongs to the version of its pre-evolution
  for (const [sid, mk] of [...mask]) for (const e of INF.evo[SP[sid].chain] || []) {
    const to = MON.get(e[1]);
    if (to && e[0] === SP[sid].forms[0] && !mask.has(to.sid) && inGame(to.sid)) mask.set(to.sid, mk);
  }
  const all = (1 << nv) - 1, out = G.vers.map(() => []);
  for (const [sid, mk] of mask) G.vers.forEach((x, i) => { if (mk === 1 << i && mk !== all) out[i].push(sid); });
  out.forEach((l) => l.sort((a, b) => a - b));
  return out;
}
function viewExcl() { return View({ title: '', back: true, render: renderExcl, route: ['page', 'excl'], state: { v: 0 } }); }
function renderExcl(v) {
  v.title(t('exclTitle'));
  const ex = exclusives();
  let h = `<div class="lt"><h2>${esc(t('exclTitle'))}</h2>${gamePill()}</div>`;
  if (!ex || ex.every((l) => !l.length)) { v.sc.innerHTML = h + `<div class="empty">${esc(t('exclNone', gameName(G)))}</div>`; v.acts = {}; return; }
  const i = Math.min(v.state.v, ex.length - 1);
  h += `<div class="seg" role="tablist">${G.vers.map((x, k) => `<button role="tab" aria-selected="${k === i}" class="${k === i ? 'on' : ''}" data-act="ver" data-k="${k}">${esc(verName(x))} <b>${ex[k].length}</b></button>`).join('')}</div>`;
  h += `<div class="card" style="margin-top:12px">${ex[i].map((sid) => `<button class="lrow" data-pid="${SP[sid].forms[0]}">${spr(SP[sid].forms[0], 44)}<span class="grow">${esc(monName(SP[sid].forms[0]))}</span>${ICON.chev}</button>`).join('')}</div><p class="note">${esc(t('exclNote'))}</p>`;
  v.sc.innerHTML = h;
  v.acts = { ver: (b) => { v.state.v = +b.dataset.k; v.render(); } };
}
