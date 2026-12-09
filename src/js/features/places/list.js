function viewAreas() { return View({ title: '', back: true, render: renderAreas, state: { q: '' }, route: ['page', 'areas'], fresh: true }); }
// story position of a place: [step, position in the route list], or null when the route lists don't name it
function areaStory(i) {
  const pr = GD.prog, a = pr && pr.a[i];
  if (!a) return null;
  const ks = a.filter((x) => x >= 0);
  return ks.length ? [Math.min(...ks), pr.o ? pr.o[i] : 0] : null;
}
const areaSortMode = () => (GD.prog ? store.get('areasort', 'story') : 'az');
function areaOrder() {
  const ids = [...GD.byArea.keys()], az = (a, b) => areaName(a).localeCompare(areaName(b), locale(), { numeric: true });
  if (areaSortMode() === 'az') return ids.sort(az);
  return ids.sort((a, b) => {
    const x = areaStory(a), y = areaStory(b);
    if (!x || !y) return x ? -1 : y ? 1 : az(a, b);
    return x[0] - y[0] || x[1] - y[1] || az(a, b);
  });
}
// the next gym, Elite Four or Champion battle at or after each story step
function storyStops() {
  const steps = (GD.prog && GD.prog.s[0]) || [], major = new Set(['gym', 'trials', 'e4', 'champ']);
  const next = [];
  let cur = -1;
  for (let k = steps.length - 1; k >= 0; k--) {
    const bi = GD.boss.findIndex((b) => b.id === steps[k]);
    if (bi >= 0 && major.has(GD.boss[bi].c)) cur = bi;
    next[k] = cur;
  }
  return (k) => (k < steps.length ? next[k] : -1);
}
function renderAreas(v) {
  v.title(t('locations'));
  if (!G.enc) { v.sc.innerHTML = `<div class="subbar"><span>${esc(t('locationsIn'))}</span>${gamePill()}</div><div class="empty"><b>${esc(t('noLocTitle'))}</b>${esc(t('noLocTip', gameName(G)))}</div>`; return; }
  const mode = areaSortMode(), ids = areaOrder(), run = runAvail() ? runOf() : null;
  needTrainerPics(v);
  v.sc.innerHTML = `<div class="subbar"><span>${esc(t('areasIn', ids.length))}</span>${gamePill()}</div><div class="pad" style="margin-top:10px"><label class="search">${ICON.search}<input type="search" placeholder="${esc(t('searchAreas'))}" aria-label="${esc(t('searchAreas'))}" autocomplete="off" autocorrect="off" spellcheck="false" value="${esc(v.state.q)}"></label>
  ${GD.prog ? `<div class="seg arseg" role="group" aria-label="${esc(t('areaSort'))}"><button data-act="sort" data-m="story" class="${mode === 'story' ? 'on' : ''}">${esc(t('areasStory'))}</button><button data-act="sort" data-m="az" class="${mode === 'az' ? 'on' : ''}">${esc(t('areasAZ'))}</button></div>` : ''}</div><div class="arOut"></div>`;
  const row = (i) => {
    const best = new Map();
    for (const e of GD.byArea.get(i)) if (!best.has(e[0]) || (e[6] ?? 0) > (best.get(e[0])[6] ?? 0)) best.set(e[0], e);
    const top = [...best.values()].sort((a, b) => (b[6] ?? 0) - (a[6] ?? 0)).map((e) => e[0]), more = top.length - 7;
    return `<button class="lrow arow" data-area="${i}"><span class="grow">${esc(areaName(i))}<span class="minis">${top.slice(0, 7).map((p) => spr(p, 34)).join('')}${more > 0 ? `<small>+${more}</small>` : ''}</span></span>${run && run.nuz ? nzTag(run.log[i]) : ''}${ICON.chev}</button>`;
  };
  const draw = () => {
    const q = norm(v.state.q);
    const rows = ids.filter((i) => !q || norm(areaName(i)).includes(q) || norm(GD.areas[i]).includes(q));
    const out = v.sc.querySelector('.arOut');
    if (!rows.length) { out.innerHTML = `<div class="empty"><b>${esc(t('noAreas'))}</b></div>`; return; }
    if (mode === 'az' || q) { out.innerHTML = `<div class="list" style="margin-top:12px">${rows.map(row).join('')}</div>`; return; }
    const stop = storyStops(), groups = [];
    for (const i of rows) {
      const st = areaStory(i), bi = st ? stop(st[0]) : -2, last = groups[groups.length - 1];
      if (last && last.bi === bi) last.ids.push(i);
      else groups.push({ bi, ids: [i] });
    }
    const passed = run ? groups.filter((g) => g.bi >= 0 && isBeaten(g.bi, run)) : [];
    const fold = passed.length && !v.state.showPassed ? `<div class="list" style="margin-top:12px"><button class="lrow" data-act="passed"><span class="grow">${esc(t('passedPlaces', passed.reduce((a, g) => a + g.ids.length, 0)))}<small>${esc(t('tapToShow'))}</small></span>${ICON.chev}</button></div>` : '';
    out.innerHTML = fold + groups.filter((g) => v.state.showPassed || !passed.includes(g)).map((g) => {
      const b = g.bi >= 0 ? GD.boss[g.bi] : null;
      const head = b ? `<h3 class="sh withpic">${trainerAv(b, 24)}${esc(t('untilBoss', bossName(b.n)))}</h3>` : `<h3 class="sh">${esc(g.bi === -1 ? t('afterStory') : t('otherPlaces'))}</h3>`;
      return `${head}<div class="list">${g.ids.map(row).join('')}</div>`;
    }).join('');
  };
  const inp = v.sc.querySelector('input');
  inp.addEventListener('input', () => { v.state.q = inp.value; draw(); });
  v.acts = { sort: (b) => { store.set('areasort', b.dataset.m); v.render(); }, passed: () => { v.state.showPassed = true; draw(); } };
  draw();
}
