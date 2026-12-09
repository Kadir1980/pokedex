/* IV calculator: which IVs fit the stats you see (Generation 3 onwards) */
const JUDGE = (iv) => t('judge')[iv === 31 ? 0 : iv === 30 ? 1 : iv >= 26 ? 2 : iv >= 16 ? 3 : iv >= 1 ? 4 : 5];
function viewIvCalc() { return View({ title: '', back: true, render: renderIvCalc, route: ['page', 'ivcalc'], state: { pid: 0, lv: 50, nat: 'Hardy', ev: [0, 0, 0, 0, 0, 0], st: ['', '', '', '', '', ''] } }); }
function ivFit(m, i, lv, nat, ev, st) {
  const B = statsOf(m).s[i], n = natureOf(nat), mult = !n || !n[1] || n[1] === n[2] ? 1 : n[1] - 1 === i ? 1.1 : n[2] - 1 === i ? 0.9 : 1;
  const fits = [];
  for (let iv = 0; iv <= 31; iv++) {
    const core = Math.floor(((2 * B + iv + Math.floor(ev / 4)) * lv) / 100);
    const v = i === 0 ? (m.sid === 292 ? 1 : core + lv + 10) : Math.floor((core + 5) * mult);
    if (v === st) fits.push(iv);
  }
  return fits;
}
function renderIvCalc(v) {
  v.title(t('ivTitle'));
  const S = v.state, m = S.pid && MON.get(S.pid), ok = G.gen >= 3 && !['lgpe', 'pla', 'za', 'champions'].includes(G.id);
  let h = `<div class="lt"><h2>${esc(t('ivTitle'))}</h2>${gamePill()}</div>`;
  if (!ok) { v.sc.innerHTML = h + `<div class="empty">${esc(t('ivNo', gameName(G)))}</div>`; v.acts = {}; return; }
  const N = t('stats'), natOpts = INF.natures.map((n, k) => `<option value="${n[0]}"${n[0] === S.nat ? ' selected' : ''}>${esc(isDE() ? DE.natures[k][0] : n[0])}</option>`).join('');
  h += `<div class="card"><button class="frow" data-act="pick"><span class="fl">${m ? spr(m.pid, 36) : ''}<span class="fk">${esc(m ? monName(m.pid) : t('ivPick'))}</span>${ICON.chev}</span></button>
    <label class="frow"><span class="fl"><span class="fk">${esc(t('level'))}</span><input class="ivn" type="number" inputmode="numeric" min="1" max="100" data-f="lv" value="${S.lv}"></span></label>
    <label class="frow"><span class="fl"><span class="fk">${esc(t('nature'))}</span><select class="ivsel" data-f="nat">${natOpts}</select></span></label></div>`;
  if (m) {
    h += `<div class="card ivt"><div class="ivh"><span></span><span>${esc(t('ivEv'))}</span><span>${esc(t('ivStat'))}</span><span>${esc(t('ivs'))}</span></div>${N.map((nm, i) => `<div class="ivr"><b>${esc(nm)}</b><input class="ivn" type="number" inputmode="numeric" min="0" max="252" data-f="ev" data-i="${i}" value="${S.ev[i]}" aria-label="${esc(nm)} ${esc(t('ivEv'))}"><input class="ivn" type="number" inputmode="numeric" min="1" data-f="st" data-i="${i}" value="${S.st[i]}" placeholder="—" aria-label="${esc(nm)} ${esc(t('ivStat'))}"><span class="ivo" data-o="${i}"></span></div>`).join('')}</div><p class="note">${esc(t('ivNote'))}</p>`;
  }
  v.sc.innerHTML = h;
  const calc = () => {
    if (!m) return;
    for (let i = 0; i < 6; i++) {
      const o = v.sc.querySelector(`[data-o="${i}"]`), st = parseInt(S.st[i], 10);
      if (!o) continue;
      if (!st) { o.innerHTML = '<i>—</i>'; continue; }
      const f = ivFit(m, i, S.lv, S.nat, S.ev[i], st);
      o.innerHTML = f.length ? `<b>${f[0] === f[f.length - 1] ? f[0] : `${f[0]}–${f[f.length - 1]}`}</b><small>${esc(f[0] === f[f.length - 1] ? JUDGE(f[0]) : JUDGE(f[0]) === JUDGE(f[f.length - 1]) ? JUDGE(f[0]) : '')}</small>` : `<i class="bad">${esc(t('ivNone'))}</i>`;
    }
  };
  v.sc.oninput = v.sc.onchange = (e) => {
    const el = e.target, f = el.dataset && el.dataset.f;
    if (!f) return;
    if (f === 'lv') S.lv = Math.max(1, Math.min(100, parseInt(el.value, 10) || 1));
    else if (f === 'nat') S.nat = el.value;
    else if (f === 'ev') S.ev[+el.dataset.i] = Math.max(0, Math.min(255, parseInt(el.value, 10) || 0));
    else if (f === 'st') S.st[+el.dataset.i] = el.value;
    calc();
  };
  calc();
  v.acts = { pick: () => pickPokemon((pid) => { S.pid = pid; v.render(); }) };
}
