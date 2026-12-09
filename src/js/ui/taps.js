/* ---------------- taps ---------------- */
function onTap(e, v) {
  const el = e.target.closest('[data-pid],[data-move],[data-abil],[data-boss],[data-area],[data-item],[data-act],[data-go],[data-info]');
  if (!el) return;
  if (el.dataset.info != null) return openSheet(t('info'), `<div class="card"><p class="txt">${esc(el.dataset.info)}</p></div>`);
  if (el.dataset.pid) return push(viewMon(+el.dataset.pid));
  if (el.dataset.move) return push(viewMove(+el.dataset.move));
  if (el.dataset.abil) return push(viewAbility(+el.dataset.abil));
  if (el.dataset.boss) return push(viewBoss(+el.dataset.boss));
  if (el.dataset.area) return push(viewArea(+el.dataset.area));
  if (el.dataset.item) return push(viewItem(+el.dataset.item));
  if (el.dataset.go) return push(PAGES[el.dataset.go]());
  if (el.dataset.act === 'game') return openGames();
  if (el.dataset.act && v.acts && v.acts[el.dataset.act]) v.acts[el.dataset.act](el);
}

