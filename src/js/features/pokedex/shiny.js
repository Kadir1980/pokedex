/* shiny hunting: odds per method in this game, and the encounters that can never be shiny (PKHeX data) */
let SHLOCK = null, SHLOCK_P = null;
function shinyLocks() {
  if (SHLOCK) return SHLOCK[G.id] || [];
  if (!SHLOCK_P) SHLOCK_P = getJSON(vq('data/shinylock.json')).then((d) => { SHLOCK = d; }, () => { SHLOCK_P = null; });
  return null;
}
function shinyOdds() {
  const id = G.id, gen = G.gen, base = gen <= 5 && !['lgpe'].includes(id) ? 8192 : 4096, S = t('sh'), rows = [[S.base, base]];
  const one = (n) => t('oneIn', Math.round(n).toLocaleString(locale()));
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
  return rows.map(([k, a, c]) => `<div class="mdkv shk"><span>${esc(k)}</span><b><i>${esc(one(a))}</i>${c ? `<small>${esc(t('withCharm', one(c)))}</small>` : ''}</b></div>`).join('');
}
function openShinyGuide(m) {
  const locks = shinyLocks();
  if (!locks) { SHLOCK_P && SHLOCK_P.finally(() => openShinyGuide(m)); return; }
  const mine = locks.filter(([sp]) => sp === m.sid), name = (sp, note) => (note.includes('@') ? note.replace(/^[^@]*@\s*/, '').trim() : ''); // PKHeX notes read "Zorua @ Castelia City"
  const seen = new Set(), list = locks.filter(([sp]) => !seen.has(sp) && seen.add(sp));
  let h = `<div class="card mdcard">${shinyOdds()}</div>`;
  if (mine.length) h += `<p class="note">${esc(t('shLockedMine', monName(m.pid), mine.map(([sp, n]) => name(sp, n)).filter(Boolean).join(', ') || t('shStatic')))}</p>`;
  if (list.length) h += `<h3 class="sh">${esc(t('shLockedTitle'))}<b>${list.length}</b></h3><div class="card">${list.map(([sp, n]) => `<button class="lrow" data-pid="${sp}">${spr(sp, 40)}<span class="grow">${esc(monName(sp))}<small>${esc(name(sp, n) || t('shStatic'))}</small></span></button>`).join('')}</div>`;
  openSheet(t('shTitle', gameName(G)), h, (b) => { if (b.dataset.pid) { closeSheet(); push(viewMon(+b.dataset.pid)); } });
}
