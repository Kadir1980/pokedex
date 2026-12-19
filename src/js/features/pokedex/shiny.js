/* shiny hunting: odds per method in this game, and the encounters that can never be shiny (PKHeX data) */
let SHLOCK = null, SHLOCK_P = null;
function shinyLocks() {
  if (SHLOCK) return SHLOCK[G.id] || [];
  if (!SHLOCK_P) SHLOCK_P = getJSON(vq('data/shinylock.json')).then((d) => { SHLOCK = d; }, () => { SHLOCK_P = null; });
  return null;
}
const oneIn = (n) => t('oneIn', Math.round(n).toLocaleString(locale()));
function shinyRows() { // [method, 1 in N, with the Shiny Charm]
  const id = G.id, gen = G.gen, base = gen <= 5 && !['lgpe'].includes(id) ? 8192 : 4096, S = t('sh'), rows = [[S.base, base]];
  if (id === 'b2w2') rows.push([S.charm, 8192 / 3]);
  if (gen >= 6 && !['pla', 'za', 'champions'].includes(id)) rows.push([S.charm, 4096 / 3]); // Legends games count rolls differently
  if (['dp', 'pt', 'hgss'].includes(id)) rows.push([S.masuda, 8192 / 5]);
  if (id === 'bw') rows.push([S.masuda, 8192 / 6]);
  if (id === 'b2w2') rows.push([S.masuda, 8192 / 6, 8192 / 8]);
  if (['xy', 'oras', 'sm', 'usum', 'swsh', 'bdsp', 'sv'].includes(id)) rows.push([S.masuda, 4096 / 6, 4096 / 8]);
  if (id === 'gs' || id === 'c') rows.push([S.shinyParent, 64]);
  if (id === 'dp' || id === 'pt') rows.push([S.radar, 200]);
  if (id === 'xy') rows.push([S.safari, 4096 / 5]);
  if (id === 'sm' || id === 'usum') rows.push([S.sos, 4096 / 13, 4096 / 15]);
  if (id === 'swsh') { rows.push([S.dynamax, 300, 100]); rows.push([S.battled, 4096 / 6, 4096 / 8]); }
  if (id === 'sv') { rows.push([S.sparkling, 1024, 4096 / 6]); rows.push([S.outbreak, 4096 / 3, 4096 / 5]); rows.push([S.allSv, 512]); }
  return rows;
}
function shinyOdds() {
  return shinyRows().map(([k, a, c]) => `<div class="mdkv shk"><span>${esc(k)}</span><b><i>${esc(oneIn(a))}</i>${c ? `<small>${esc(t('withCharm', oneIn(c)))}</small>` : ''}</b></div>`).join('');
}
function openShinyGuide(m) {
  const locks = shinyLocks();
  if (!locks) { SHLOCK_P && SHLOCK_P.finally(() => openShinyGuide(m)); return; }
  const mine = locks.filter(([sp]) => sp === m.sid), name = (sp, note) => (note.includes('@') ? note.replace(/^[^@]*@\s*/, '').trim() : ''); // PKHeX notes read "Zorua @ Castelia City"
  const seen = new Set(), list = locks.filter(([sp]) => !seen.has(sp) && seen.add(sp));
  let ask = false; // "stop" asks once before the count is thrown away
  const body = () => {
    let h = `<div class="huntbox">${huntCard(m, ask)}</div><h3 class="sh">${esc(t('shOdds'))}</h3><div class="card mdcard">${shinyOdds()}</div>`;
    if (mine.length) h += `<p class="note">${esc(t('shLockedMine', monName(m.pid), mine.map(([sp, n]) => name(sp, n)).filter(Boolean).join(', ') || t('shStatic')))}</p>`;
    if (list.length) h += `<h3 class="sh">${esc(t('shLockedTitle'))}<b>${list.length}</b></h3><div class="card">${list.map(([sp, n]) => `<button class="lrow" data-pid="${SP[sp] ? SP[sp].forms[0] : sp}">${spr(SP[sp] ? SP[sp].forms[0] : sp, 40)}<span class="grow">${esc(monName(SP[sp] ? SP[sp].forms[0] : sp))}<small>${esc(name(sp, n) || t('shStatic'))}</small></span></button>`).join('')}</div>`;
    return h;
  };
  const redraw = () => { const box = $('#sheetBody .huntbox'); if (box) box.innerHTML = huntCard(m, ask); };
  openSheet(t('shTitle', gameName(G)), body(), (e) => {
    const b = e.target.closest('[data-pid],[data-h]');
    if (!b) return;
    if (b.dataset.pid) { closeSheet(); push(viewMon(+b.dataset.pid)); return; }
    const sid = m.sid, h = hunts()[sid], k = b.dataset.h;
    if (k !== 'stop') ask = false;
    if (k === 'start') setHunt(sid, { n: 0, m: 0, p: m.pid, d: Date.now() });
    else if (!h) return;
    else if (k === 'up' || k === 'dn') { h.n = Math.max(0, h.n + (k === 'up' ? 1 : -1)); setHunt(sid, h); }
    else if (k === 'method') { openHuntMethod(m); return; }
    else if (k === 'stop') { if (!ask) ask = true; else { ask = false; setHunt(sid, null); } }
    else if (k === 'found') {
      setMark(sid, 2);
      const log = store.get('huntlog', []);
      log.unshift({ g: G.id, s: sid, p: h.p || m.pid, n: h.n, m: huntOdds(h)[0], d: Date.now() });
      store.set('huntlog', log.slice(0, 100));
      setHunt(sid, null);
      toast(t('huntYay', monName(m.pid), h.n), 2600);
    }
    redraw();
  });
}
// shiny hunts: one counter per Pokémon and game, with the odds of the method used
const huntsAll = () => store.get('hunts', {});
const hunts = () => huntsAll()[G.id] || {};
function setHunt(sid, h) {
  const all = huntsAll(), g = all[G.id] || {};
  if (h) g[sid] = h; else delete g[sid];
  if (Object.keys(g).length) all[G.id] = g; else delete all[G.id];
  store.set('hunts', all);
}
function huntMethods() { // [method, 1 in N]
  const out = [];
  for (const [k, a, c] of shinyRows()) { out.push([k, a]); if (c) out.push([t('plusCharm', k), c]); }
  return out;
}
const huntOdds = (h) => huntMethods()[h.m] || huntMethods()[0];
const huntChance = (h) => 1 - Math.pow(1 - 1 / huntOdds(h)[1], h.n);
function huntCard(m, ask) {
  const h = hunts()[m.sid], last = store.get('huntlog', []).find((x) => x.g === G.id && x.s === m.sid);
  const done = last ? `<p class="hdone">${ICON.shiny}${esc(t('huntDone', last.n.toLocaleString(locale())))}</p>` : '';
  if (!h) return `${done}<button class="btn hstart" data-h="start">${ICON.shiny}<span>${esc(t('huntStart'))}</span></button>`;
  const [k, n] = huntOdds(h), ch = huntChance(h);
  return `<div class="card hunt">
    <div class="hrow"><button class="hustep" data-h="dn" aria-label="${esc(t('huntLess'))}"${h.n ? '' : ' disabled'}>−</button>
      <div class="hcnt"><b>${h.n.toLocaleString(locale())}</b><small>${esc(t('huntEnc'))}</small></div>
      <button class="hustep up" data-h="up" aria-label="${esc(t('huntMore'))}">+1</button></div>
    <div class="hbar" role="img" aria-label="${esc(t('huntChance', pct(ch * 100)))}"><i style="width:${(ch * 100).toFixed(1)}%"></i></div>
    <p class="hnote">${esc(t('huntChance', pct(ch * 100)))}${h.n > n ? ` · ${esc(t('huntPast'))}` : ''}</p>
    <button class="lrow" data-h="method"><span class="grow">${esc(t('huntMethod'))}<small>${esc(k)} · ${esc(oneIn(n))}</small></span>${ICON.chev}</button>
    <div class="hacts"><button class="btn" data-h="found">${ICON.shiny}<span>${esc(t('huntFound'))}</span></button><button class="btn ${ask ? 'danger' : 'ghost'}" data-h="stop">${esc(t(ask ? 'huntStopSure' : 'huntStop'))}</button></div>
  </div>`;
}
function openHuntMethod(m) {
  const h = hunts()[m.sid];
  openSheet(t('huntMethod'), `<div class="list">${huntMethods().map(([k, n], i) => `<button class="lrow" data-i="${i}"><span class="grow">${esc(k)}<small>${esc(oneIn(n))}</small></span>${h.m === i ? `<span class="tick">${ICON.check}</span>` : ''}</button>`).join('')}</div>`, (e) => {
    const b = e.target.closest('[data-i]');
    if (!b) return;
    h.m = +b.dataset.i;
    setHunt(m.sid, h);
    openShinyGuide(m);
  });
}
// the hunts of this game on the start page, so counting needs no trip into the Pokédex
function huntStrip() {
  const hs = Object.entries(hunts());
  if (!hs.length || G.gen < 2) return '';
  return `<h3 class="sh">${esc(t('huntsTitle'))}<b>${hs.length}</b></h3><div class="list hunts">${hs.map(([sid, h]) => {
    const pid = h.p || SP[sid].forms[0];
    return `<div class="hhunt"><button class="hopen" data-act="hunt" data-s="${sid}">${spr(pid, 48, true)}<span class="grow">${esc(monName(pid))}<small>${esc(t('huntShort', pct(huntChance(h) * 100)))}</small></span><b class="hn">${h.n.toLocaleString(locale())}</b></button><button class="hustep up" data-act="hplus" data-s="${sid}" aria-label="${esc(t('huntMore'))}: ${esc(monName(pid))}">+1</button></div>`;
  }).join('')}</div>`;
}
