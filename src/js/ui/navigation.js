/* ---------------- navigation ---------------- */
const STACKS = { hub: [], dex: [], team: [] };
let TAB = 'hub';
function View(o) {
  const el = document.createElement('section');
  el.className = 'view ' + (o.cls || '');
  el.innerHTML = `<header class="nav"><div>${o.back ? `<button class="nav-back">${ICON.back}<span></span></button>` : ''}</div><h1 class="nav-t"></h1><div class="nav-r">${o.gear ? `<button class="gear">${ICON.gear}</button>` : ''}</div></header><div class="scroller"></div>`;
  const v = { el, o, route: o.route || null, sc: el.querySelector('.scroller'), nav: el.querySelector('.nav'), state: o.state || {} };
  v.title = (s) => { el.querySelector('.nav-t').textContent = s; };
  v.render = () => { const b = el.querySelector('.nav-back span'); if (b) b.textContent = t('back'); const g = el.querySelector('.nav .gear'); if (g) g.setAttribute('aria-label', t('settings')); o.render(v); };
  if (o.large) v.sc.addEventListener('scroll', () => v.nav.classList.toggle('show-t', v.sc.scrollTop > 40), { passive: true });
  else if (!o.cls) v.nav.classList.add('show-t');
  const b = el.querySelector('.nav-back');
  if (b) b.addEventListener('click', () => { if (!(o.guard && o.guard(v))) pop(); });
  if (o.gear) el.querySelector('.nav .gear').addEventListener('click', () => push(viewSettings()));
  v.sc.addEventListener('click', (e) => onTap(e, v));
  // dragging the page puts the keyboard away, so the results under a search aren't hidden behind it
  let ty = 0;
  v.sc.addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
  v.sc.addEventListener('touchmove', (e) => {
    const a = document.activeElement;
    if (a && a.tagName === 'INPUT' && a.type === 'search' && v.sc.contains(a) && Math.abs(e.touches[0].clientY - ty) > 12) a.blur();
  }, { passive: true });
  return v;
}
// Pages deep in a stack (Pokémon -> evolution -> move -> Pokémon …) give up their content and keep only their
// state and scroll position; they are drawn again when the reader comes back to them. A running battle keeps its page.
const WARM = 5;
function coolDeep(st) {
  for (let i = 1; i < st.length - WARM; i++) {
    const v = st[i];
    if (v.cold || (v.state && v.state.phase === 'fight')) continue;
    v.coldY = v.sc.scrollTop;
    v.sc.replaceChildren();
    v.cold = true;
  }
}
function warm(v) {
  if (!v.cold) return;
  v.cold = false;
  v.render();
  v.sc.scrollTop = v.coldY || 0;
}
function push(v, tab = TAB, animate = true) {
  const st = STACKS[tab], prev = st[st.length - 1];
  st.push(v);
  coolDeep(st);
  v.render();
  $('#tab-' + tab).appendChild(v.el);
  if (prev) {
    if (!animate || reduced()) prev.el.classList.add('behind', 'gone');
    else {
      v.el.classList.add('enter');
      void v.el.offsetWidth;
      v.el.classList.remove('enter');
      prev.el.classList.add('behind');
      setTimeout(() => { if (prev.el.classList.contains('behind')) prev.el.classList.add('gone'); }, 360);
    }
  }
  saveNav();
}
function pop(toRoot) {
  const st = STACKS[TAB];
  while (st.length > 1) {
    const v = st.pop(), prev = st[st.length - 1];
    if (toRoot && st.length > 1) { v.el.remove(); continue; }
    prev.el.classList.remove('gone', 'behind', 'drag');
    prev.el.style.transform = '';
    if (prev.cold) warm(prev);
    else if (prev.o.fresh) renderInPlace(prev); // shows edits made deeper in the stack
    if (reduced()) v.el.remove();
    else { v.el.classList.remove('drag'); v.el.style.transform = ''; v.el.classList.add('enter'); setTimeout(() => v.el.remove(), 360); }
    if (!toRoot) break;
  }
  saveNav();
}
function setTab(tb, quiet) {
  if (tb === TAB && !quiet) {
    if (STACKS[tb].length > 1) { const top = STACKS[tb][STACKS[tb].length - 1]; if (!(top.o.guard && top.o.guard(top))) pop(true); }
    else STACKS[tb][0].sc.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
    return;
  }
  TAB = tb;
  for (const k in STACKS) $('#tab-' + k).hidden = k !== tb;
  if (!quiet && !reduced()) { const el = $('#tab-' + tb); el.classList.remove('tabin'); void el.offsetWidth; el.classList.add('tabin'); }
  const top = STACKS[tb][STACKS[tb].length - 1];
  if (top && top.o.onShow) { const y = top.sc.scrollTop; top.render(); top.sc.scrollTop = y; }
  document.querySelectorAll('.tabbar button').forEach((b) => { b.classList.toggle('on', b.dataset.tab === tb); if (b.dataset.tab === tb) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  saveNav();
}
// draw a view again where the reader is (after a tap that changes it)
function renderInPlace(v) {
  const y = v.sc.scrollTop;
  v.render();
  v.sc.scrollTop = y;
}
// draws a view again when data it waited for has arrived: same scroll position, a short fade
function refresh(v) {
  if (!v.el.isConnected) return;
  renderInPlace(v);
  if (reduced()) return;
  v.sc.classList.remove('arrive');
  void v.sc.offsetWidth;
  v.sc.classList.add('arrive');
}
function saveNav() {
  if (!G) return;
  const st = {};
  for (const k in STACKS) st[k] = STACKS[k].slice(1).map((v) => v.route).filter(Boolean);
  store.set('nav', { tab: TAB, st });
}
const ROUTES = {
  mon: (a) => (MON.has(a) ? viewMon(a) : null),
  vs: (a) => { const [x, y] = String(a).split(':').map(Number); return MON.has(x) && MON.has(y) ? viewVsMon(x, y) : null; },
  move: (a) => (MOVE.has(a) ? viewMove(a) : null),
  abil: (a) => (ABIL.has(a) ? viewAbility(a) : null),
  boss: (a) => (GD.boss[a] ? viewBoss(a) : null),
  area: (a) => (GD.byArea.has(a) ? viewArea(a) : null),
  item: (a) => (+a > 0 ? viewItem(+a) : null),
  page: (a) => (PAGES[a] ? PAGES[a]() : null),
  team: (a) => (teamById(a) ? viewTeam(a) : null),
  member: (a) => { const [id, i] = String(a).split(':'); const tm = teamById(id); return tm && tm.mons[+i] ? viewMember(id, +i) : null; },
};
/* After a short break the app is exactly where you left it; after a long one (half an hour) it starts like a new
   visit: Home, every tab on its first page, as iOS apps do. That holds when the app was closed and when it
   comes back from the background. A battle that is still running is never thrown away. */
const AWAY = 30 * 60 * 1000;
const markSeen = () => store.set('seen', Date.now());
const awayLong = () => { const s = store.get('seen', 0); return !!s && Date.now() - s > AWAY; };
const battleOn = () => Object.values(STACKS).some((st) => st.some((v) => v.state && v.state.phase === 'fight' && !v.state.over));
function freshStart() {
  resetStacks();
  for (const k in STACKS) if (STACKS[k][0]) STACKS[k][0].sc.scrollTop = 0;
  setTab('hub', true);
}
function watchAway() {
  markSeen();
  setInterval(() => { if (document.visibilityState === 'visible') markSeen(); }, 60000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') return markSeen();
    if (awayLong() && !battleOn()) freshStart();
    markSeen();
  });
  window.addEventListener('pagehide', markSeen);
}
function restoreNav() {
  const nav = store.get('nav', null);
  if (!nav || !nav.st || awayLong()) return;
  for (const k in STACKS) {
    for (const r of (nav.st[k] || []).slice(0, 12)) {
      const v = Array.isArray(r) && ROUTES[r[0]] ? ROUTES[r[0]](r[1]) : null;
      if (v) push(v, k, false);
    }
  }
  if (STACKS[nav.tab]) setTab(nav.tab, true);
}
function resetStacks() {
  for (const k in STACKS) {
    while (STACKS[k].length > 1) STACKS[k].pop().el.remove();
    const root = STACKS[k][0];
    root.el.classList.remove('behind', 'gone');
    root.render();
  }
}
function rerenderAll() {
  for (const k in STACKS) for (const v of STACKS[k]) if (!v.cold) renderInPlace(v);
}
function chrome() {
  document.documentElement.lang = LANG;
  const lab = { hub: t('tab_hub'), dex: t('tab_dex'), team: t('tab_team') };
  document.querySelectorAll('.tabbar button').forEach((b) => { b.querySelector('span').textContent = lab[b.dataset.tab]; });
  $('#sheetTitle').textContent = t('yourGame');
  $('#sheetDone').textContent = t('done');
}
// swipe from the left edge to go back
{
  let sx = 0, sy = 0, dx = 0, on = false, cur = null, prev = null, lastX = 0, lastT = 0, vel = 0;
  document.addEventListener('touchstart', (e) => {
    const st = STACKS[TAB];
    const tt = e.touches[0];
    const left = tt.clientX - $('#app').getBoundingClientRect().left;
    if (st.length < 2 || left > 24 || !$('#sheet').hidden) return;
    on = true; sx = lastX = tt.clientX; sy = tt.clientY; dx = 0; vel = 0; lastT = e.timeStamp; cur = st[st.length - 1]; prev = st[st.length - 2];
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!on) return;
    const tt = e.touches[0];
    dx = Math.max(0, tt.clientX - sx);
    if (Math.abs(tt.clientY - sy) > 40 && dx < 30) { on = false; return; }
    cur.el.classList.add('drag');
    prev.el.classList.add('drag');
    prev.el.classList.remove('gone');
    const f = dx / cur.el.offsetWidth;
    cur.el.style.transform = `translateX(${dx}px)`;
    prev.el.style.transform = `translateX(${-26 + f * 26}%)`;
    prev.el.style.setProperty('--dim', (0.1 * (1 - f)).toFixed(3)); // the page behind brightens as it comes back
    if (e.timeStamp > lastT) { vel = (tt.clientX - lastX) / (e.timeStamp - lastT); lastX = tt.clientX; lastT = e.timeStamp; }
  }, { passive: true });
  document.addEventListener('touchend', () => {
    if (!on) return;
    on = false;
    cur.el.classList.remove('drag');
    prev.el.classList.remove('drag');
    cur.el.style.transform = '';
    prev.el.style.transform = '';
    prev.el.style.removeProperty('--dim');
    // far enough, or a quick flick to the right
    if ((dx > 90 || (vel > 0.5 && dx > 20)) && !(cur.o.guard && cur.o.guard(cur))) pop();
    else prev.el.classList.add('gone');
  });
}

