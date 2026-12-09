function viewAbilities() { return View({ title: '', back: true, render: renderAbilities, state: { q: '' }, route: ['page', 'abilities'] }); }
function renderAbilities(v) {
  v.title(t('abilities'));
  const list = [...ABIL.values()].filter((a) => a.gen <= Math.max(G.gen, 3)).sort((a, b) => abilName(a.id).localeCompare(abilName(b.id), locale()));
  v.sc.innerHTML = `<div class="lt"><h2>${esc(t('abilities'))}</h2></div>${G.gen < 3 ? noteI(t('abilNoGenShort', gameName(G)), t('abilNoGen', gameName(G))) : ''}<div class="pad" style="margin-top:8px"><label class="search">${ICON.search}<input type="search" placeholder="${esc(t('searchAbil'))}" aria-label="${esc(t('searchAbil'))}" autocomplete="off" value="${esc(v.state.q)}"></label></div><div class="abOut"></div>`;
  const draw = () => {
    const q = norm(v.state.q);
    const rows = list.filter((a) => !q || norm(abilName(a.id)).includes(q) || norm(a.name).includes(q));
    v.sc.querySelector('.abOut').innerHTML = rows.length ? `<div class="list">${rows.map((a) => `<button class="ab ab1" data-abil="${a.id}"><b>${esc(abilName(a.id))}</b><p>${esc(abilDesc(a.id))}</p></button>`).join('')}</div>` : `<div class="empty"><b>${esc(t('noAbil'))}</b></div>`;
  };
  const inp = v.sc.querySelector('input');
  inp.addEventListener('input', () => { v.state.q = inp.value; draw(); });
  draw();
}
function viewAbility(id) { const v = View({ title: '', back: true, render: renderAbility, route: ['abil', id] }); v.id = id; return v; }
function renderAbility(v) {
  const a = ABIL.get(v.id);
  v.title(abilName(v.id));
  const has = [], hid = [];
  for (const m of MON.values()) {
    if (!inGame(m.sid)) continue;
    for (const x of abilOf(m)) if (x.a === v.id) (x.h ? hid : has).push(m.pid);
  }
  const cell = (p) => `<button class="gcell" data-pid="${p}">${spr(p, 56)}<span>${esc(monName(p))}</span></button>`;
  v.sc.innerHTML = `<div class="lt"><div><h2 style="font-size:30px">${esc(abilName(v.id))}</h2><p>${esc(t('introduced', a.gen))}</p></div></div>
  <div class="card"><p class="txt">${esc(abilDesc(v.id))}</p></div>
  ${has.length ? `<h3 class="sh">${esc(t('pkmnIn', gameShort(G)))}<b>${has.length}</b></h3><div class="card grid">${has.map(cell).join('')}</div>` : ''}
  ${hid.length ? `<h3 class="sh">${esc(t('asHidden'))}<b>${hid.length}</b></h3><div class="card grid">${hid.map(cell).join('')}</div>` : ''}
  ${!has.length && !hid.length ? `<div class="empty"><b>${esc(t('noAbilMon', gameName(G)))}</b>${esc(t('noAbilMonTip', abilName(v.id)))}</div>` : ''}`;
}
