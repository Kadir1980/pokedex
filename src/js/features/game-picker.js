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
// sheets slide away (motion.css) and can be pulled down by the grabber or the header
let sheetT = 0;
function closeSheet() {
  const sh = $('#sheet');
  if (sh.hidden || sh.classList.contains('closing')) return;
  if (reduced()) { sh.hidden = true; return; }
  sh.classList.add('closing');
  sheetT = setTimeout(() => { sh.hidden = true; sh.classList.remove('closing'); sh.querySelector('.card2').style.transform = ''; }, 240);
}
// the on-screen keyboard: the sheet sits on top of it (--kb), a new search starts at the top of the
// results, and dragging the list puts the keyboard away, like iOS
{
  const sh = $('#sheet'), body = $('#sheetBody'), vv = window.visualViewport;
  const kb = () => { const h = vv ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0; sh.style.setProperty('--kb', (h > 80 ? h : 0) + 'px'); };
  if (vv) { vv.addEventListener('resize', kb); vv.addEventListener('scroll', kb); }
  body.addEventListener('input', (e) => { if (e.target.type === 'search') body.scrollTop = 0; });
  let ty = 0;
  body.addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
  body.addEventListener('touchmove', (e) => {
    const a = document.activeElement;
    if (a && a.tagName === 'INPUT' && body.contains(a) && Math.abs(e.touches[0].clientY - ty) > 12) a.blur();
  }, { passive: true });
}
{
  const card = $('#sheet .card2');
  let y0 = 0, dy = 0, on = false, lastY = 0, lastT = 0, vel = 0;
  card.addEventListener('touchstart', (e) => {
    const top = card.getBoundingClientRect().top, ty = e.touches[0].clientY;
    if (ty - top > 64 || e.target.closest('button,input')) return; // only the grabber and the header
    on = true; y0 = lastY = ty; dy = 0; vel = 0; lastT = e.timeStamp;
  }, { passive: true });
  card.addEventListener('touchmove', (e) => {
    if (!on) return;
    const ty = e.touches[0].clientY;
    dy = Math.max(0, ty - y0);
    if (e.timeStamp > lastT) { vel = (ty - lastY) / (e.timeStamp - lastT); lastY = ty; lastT = e.timeStamp; }
    card.classList.add('drag');
    card.style.transform = `translateY(${dy}px)`;
  }, { passive: true });
  card.addEventListener('touchend', () => {
    if (!on) return;
    on = false;
    card.classList.remove('drag');
    if (dy > 110 || (vel > 0.6 && dy > 24)) { card.style.transform = `translateY(${dy}px)`; closeSheet(); return; }
    card.classList.add('snap');
    card.style.transform = '';
    setTimeout(() => card.classList.remove('snap'), 320);
  });
}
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

