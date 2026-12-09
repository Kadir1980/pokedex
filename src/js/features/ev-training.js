function viewEv() { return View({ title: '', back: true, render: renderEv, route: ['page', 'ev'], state: { st: 5, reach: true } }); }
const EV_METHODS = new Set([1, 8, 38, 9, 17, 5, 13, 39, 27, 2, 3, 4, 12, 10, 11, 6, 7, 22, 23, 24, 14, 15, 16]);
const WATER = new Set([5, 13, 39, 27, 2, 3, 4, 12]); // need Surf, Dive or a rod, which come later
function renderEv(v) {
  v.title(t('evTitle'));
  const S = t('statsShort'), st = v.state.st, run = runAvail(), reach = run && v.state.reach ? reachable() : null;
  let h = `<div class="lt"><h2>${esc(t('evTitle'))}</h2>${gamePill()}</div>`;
  const rated = G.enc && G.gen >= 3 && GD.enc.some((e) => e[6] != null);
  if (!rated) { v.sc.innerHTML = h + `<div class="empty">${esc(t(G.gen < 3 ? 'evOld' : 'evNoRates', gameName(G)))}</div>`; v.acts = {}; return; }
  // the expected EVs of one battle at each place and way of meeting Pokémon
  const out = [];
  for (const [a, es] of GD.byArea) {
    if (reach && !reach.has(a)) continue;
    const byM = new Map();
    for (const e of es) { if (e[6] == null || !EV_METHODS.has(e[3]) || (reach && WATER.has(e[3]))) continue; if (!byM.has(e[3])) byM.set(e[3], []); byM.get(e[3]).push(e); }
    for (const [mth, list] of byM) {
      const tot = list.reduce((x, e) => x + e[6], 0);
      if (!tot) continue;
      const ev = list.reduce((x, e) => x + e[6] * (MON.get(e[0]).evs[st] || 0), 0) / tot;
      if (ev > 0) out.push({ a, mth, ev, mons: [...new Set(list.filter((e) => MON.get(e[0]).evs[st]).sort((x, y) => y[6] - x[6]).map((e) => e[0]))] });
    }
  }
  out.sort((x, y) => y.ev - x.ev);
  const seenA = new Set(), best = out.filter((x) => !seenA.has(x.a) && seenA.add(x.a)); // the best way per place
  h += `<div class="pad"><div class="seg" style="margin-top:0" role="group">${[0, 1, 2, 3, 4, 5].map((i) => `<button data-act="st" data-i="${i}" class="${st === i ? 'on' : ''}">${esc(S[i])}</button>`).join('')}</div></div>`;
  if (run) h += `<div class="list" style="margin-top:12px"><button class="lrow" data-act="reach" role="switch" aria-checked="${!!v.state.reach}"><span class="grow">${esc(t('evReach'))}<small>${esc(nextBoss() >= 0 ? t('evReachSub', bossName(GD.boss[nextBoss()].n)) : t('storyDone'))}</small></span><span class="sw${v.state.reach ? ' on' : ''}" aria-hidden="true"></span></button></div>`;
  h += best.length ? `<h3 class="sh">${esc(t('evBest', t('stats')[st]))}</h3><div class="list">${best.slice(0, 12).map((x) => `<button class="lrow arow" data-area="${x.a}"><span class="grow">${esc(areaName(x.a))}<small>${esc(methodName(x.mth))} · ${esc(t('evPer', num1(x.ev)))}</small><span class="minis">${x.mons.slice(0, 6).map((pid) => spr(pid, 34)).join('')}</span></span>${ICON.chev}</button>`).join('')}</div><p class="note">${esc(t('evNote'))}</p>`
    : `<div class="empty">${esc(t('evNone'))}</div>`;
  v.sc.innerHTML = h;
  v.acts = {
    st: (b) => { v.state.st = +b.dataset.i; const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; },
    reach: () => { v.state.reach = !v.state.reach; v.render(); },
  };
}
