/* ---------------- game picker, language ---------------- */
function openGames() {
  const body = $('#sheetBody');
  const gens = [...new Set(C.games.map((g) => g.gen))];
  $('#sheetTitle').textContent = t('yourGame');
  body.innerHTML = gens.map((gen) => `<h3 class="sh">${t('gen', gen)}</h3><div class="list">${C.games.filter((g) => g.gen === gen).map((g) => `<button class="lrow" data-g="${g.id}">${dots(g)}<span class="grow">${esc(gameName(g))}<small>${g.champ ? esc(t('chGameSub')) : `${esc(g.dex.map((d) => shortDex(dexName(d))).join(', '))}${g.enc ? '' : ' · ' + t('noLoc')}${g.boss ? '' : ' · ' + t('noGyms')}`}</small></span>${g.id === G.id ? ICON.check : ''}</button>`).join('')}</div>`).join('');
  $('#sheet').hidden = false;
  const cur = body.querySelector(`[data-g="${G.id}"]`);
  if (cur) cur.scrollIntoView({ block: 'center' });
  body.onclick = async (e) => {
    const b = e.target.closest('[data-g]');
    if (!b) return;
    closeSheet();
    await setGame(b.dataset.g);
  };
}
function closeSheet() { $('#sheet').hidden = true; }
$('#sheetDone').addEventListener('click', closeSheet);
$('#sheet .bg').addEventListener('click', closeSheet);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
async function setGame(id) {
  if (G && id === G.id) return;
  const g = gameById(id);
  try {
    toast(t('loadingGame', gameName(g)), 0);
    await loadGame(id, (n) => toast(`${t('loadingGame', gameName(g))} ${kb(n)}`, 0));
    await ensureDE();
    store.set('game', id);
    rerenderAll();
    saveNav();
    toast(t('showing', gameName(g)));
  } catch (err) {
    toast(t('loadGameFail', gameName(g)), 3500);
  }
}
async function setLang(l) {
  if (l === LANG) return;
  const old = LANG;
  LANG = l;
  try {
    await ensureDE((n) => toast(`${t('loading')} ${kb(n)}`, 0));
  } catch (err) {
    LANG = old;
    toast(t('loadGameFail', 'Deutsch'), 3500);
    return;
  }
  store.set('lang', l);
  MC.clear();
  chrome();
  rerenderAll();
  toast(l === 'de' ? 'Deutsch' : 'English', 1200);
}

