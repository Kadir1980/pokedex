/* ---------------- boot ---------------- */
document.querySelectorAll('.tabbar button').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
async function boot() {
  const remoteP = IN_CLAUDE ? fetchRemote() : null;
  let early;
  chrome();
  const msg = $('#splashMsg'), bar = $('#splash .meter i');
  msg.textContent = t('loading');
  const tot = { a: 0, b: 0, c: 0, d: 0 };
  const upd = () => { const n = tot.a + tot.b + tot.c + tot.d; bar.style.width = Math.min(96, (n / 1100000) * 100) + '%'; msg.textContent = `${t('loading')} ${kb(n)}`; };
  try {
    if (SWMODE) {
      navigator.serviceWorker.register('sw.js').catch(() => { /* offline mode unavailable */ });
      try { FILES = await getJSON('files.json'); } catch (e) { FILES = null; }
    }
    [C, INF] = await Promise.all([getJSON(vq('data/core.json'), (n) => { tot.a = n; upd(); }), getJSON(vq('data/info.json'), (n) => { tot.b = n; upd(); })]);
    indexData();
    addChampGame();
    if (eraOn()) eraLoad();
    if (remoteP) {
      // settings saved on the Claude page: use them for the first screen if they come quickly
      early = await Promise.race([remoteP, new Promise((res) => setTimeout(() => res(undefined), 1500))]);
      if (early) {
        remote.ref = early.ref;
        remote.last = early.body;
        if (early.saved && typeof early.saved === 'object') store.merge(early.saved);
        LANG = store.get('lang', 'en') === 'de' ? 'de' : 'en';
        chrome();
      }
    }
    await loadGame(store.get('game', 'sv'), (n) => { tot.c = n; upd(); }).catch((e) => { if (store.get('game', 'sv') !== CHAMP) throw e; return loadGame('sv'); });
    await ensureDE((n) => { tot.d = n; upd(); });
  } catch (err) {
    msg.textContent = t('loadFail');
    const b = document.createElement('button');
    b.textContent = t('retry');
    b.onclick = () => location.reload();
    $('#splash').appendChild(b);
    return;
  }
  STACKS.hub.push(viewHub()); STACKS.dex.push(viewDex()); STACKS.team.push(viewTeams());
  for (const k in STACKS) { const v = STACKS[k][0]; v.render(); $('#tab-' + k).appendChild(v.el); }
  restoreNav();
  watchAway();
  checkSharedTeam();
  openLinkedMon();
  addEventListener('hashchange', openLinkedMon);
  bar.style.width = '100%';
  $('#splash').classList.add('done');
  // some iPhones keep the red of this screen behind the clock: say again which colours the app has
  setTimeout(() => { $('#splash').remove(); document.querySelectorAll('meta[name=theme-color]').forEach((m) => m.replaceWith(m.cloneNode())); }, 400);
  if (SWMODE) {
    pruneCache();
    updateNotice();
    setInterval(checkUpdate, 15 * 60 * 1000);
    setTimeout(checkUpdate, 20000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(); });
    window.addEventListener('focus', checkUpdate);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { /* not granted */ });
  }
  setTimeout(() => { ensureItems().catch(() => { /* loaded again when needed */ }); ensureTrainerPics().catch(() => { /* loaded again when needed */ }); }, 3000);
  if (remoteP && early === undefined) remoteP.then(applyLateRemote);
  else if (early && !early.saved) remote.save();
}
boot();
