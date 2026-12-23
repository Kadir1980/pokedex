function viewNatures() {
  return View({ title: '', back: true, route: ['page', 'natures'], render: (v) => {
    v.title(t('natures'));
    v.sc.innerHTML = `<div class="lt"><h2>${esc(t('natures'))}</h2></div><div class="card natcard">${natureGrid('', false)}</div>
    <p class="note">${esc(t('natGridNote'))} ${esc(t('natFlavor'))}</p><p class="note">${esc(t('natNote'))}</p>`;
  } });
}
function viewAbout() {
  return View({ title: '', back: true, route: ['page', 'about'], render: (v) => {
    v.title(t('about'));
    needTrainerPics(v);
    // the Showdown artists whose trainer sprites the app uses (data/trainers.json "cr")
    const artists = TPICS && TPICS.cr ? [...new Set(Object.values(TPICS.cr))].sort((a, b) => a.localeCompare(b)) : [];
    // everybody who drew the walking sprites (written by tools/walk/build_walk.py)
    if (!v.state.walk) { v.state.walk = []; getJSON(vq('data/walk-credits.json')).then((l) => { v.state.walk = l; refresh(v); }).catch(() => { v.state.walk = null; }); }
    const pics = `<p>${t('aboutTrainerPics', artists.map(esc).join(', '))}</p><p>${t('aboutWalkers', (v.state.walk || []).map(esc).join(', '))}</p>`;
    v.sc.innerHTML = `<div class="lt"><h2>${esc(t('about'))}</h2></div><div class="card about">${t('aboutText').map((p) => `<p>${p}</p>`).join('')}${pics}</div>`;
  } });
}
const PAGES = { excl: viewExcl, ivcalc: viewIvCalc, champ: viewChamp, compare: () => viewCompare(), run: viewRun, ev: viewEv, quiz: viewQuiz, daily: viewDaily, frontier: viewFrontier, battle: viewBattle, redch: viewRedChallenge, moves: viewMoves, trainers: viewBosses, settings: viewSettings, areas: viewAreas, items: viewItems, abilities: viewAbilities, chart: viewChart, natures: viewNatures, about: viewAbout };

