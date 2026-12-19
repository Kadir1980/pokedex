/* ---------------- two Pokémon side by side: stats, top speed, how their types hit each other ---------------- */
function viewVsMon(a, b) {
  const v = View({ title: '', back: true, render: renderVsMon, route: ['vs', `${a}:${b}`] });
  v.a = a; v.b = b;
  return v;
}
function vsStatRows(m) {
  const { s, special } = statsOf(m), N = t('stats');
  return G.gen === 1 ? [[N[0], s[0]], [N[1], s[1]], [N[2], s[2]], [t('special'), special], [N[5], s[5]]] : N.map((n, i) => [n, s[i]]);
}
// the highest Speed at Lv. 50: best IVs or DVs, full EVs and a helpful nature where there are natures
function topSpeed(m) {
  const b = statsOf(m).s[5];
  if (G.gen <= 2) return Math.floor((((b + 15) * 2 + 63) * 50) / 100) + 5;
  const plain = Math.floor(((2 * b + 31 + (G.id === 'lgpe' ? 0 : 63)) * 50) / 100) + 5;
  return G.id === 'lgpe' ? plain + 200 : Math.floor(plain * 1.1);
}
// the best a Pokémon's own types do against the other one (Same-type attack bonus moves)
function stabHit(atk, def) {
  const d = defense(typesOf(def));
  return typesOf(atk).filter(Boolean).map((x) => [x, d[x] ?? 1]).sort((p, q) => q[1] - p[1])[0];
}
function renderVsMon(v) {
  const A = MON.get(v.a), B = MON.get(v.b);
  v.route = ['vs', `${v.a}:${v.b}`];
  v.title(t('vsTitle'));
  const ra = vsStatRows(A), rb = vsStatRows(B), max = Math.max(150, ...ra.map((r) => r[1]), ...rb.map((r) => r[1]));
  const tot = (rs) => rs.reduce((s, r) => s + r[1], 0), ta = tot(ra), tb = tot(rb);
  const cls = (x, y) => (x > y ? ' win' : '');
  const side = (m, k) => `<button class="vsm" data-act="pick" data-k="${k}" aria-label="${esc(t('vsChange', monName(m.pid)))}"><span class="vsart">${art(m.pid)}</span><b>${esc(monName(m.pid))}</b>${pills(typesOf(m), 'xs')}<small>${esc(t('vsTapChange'))}</small></button>`;
  const stat = (n, x, y) => `<div class="vsrow"><b class="vsv${cls(x, y)}">${x}</b><i class="vsb l"><s style="width:${(x / max) * 100}%;background:${statColor(x)}"></s></i><span>${esc(n)}</span><i class="vsb"><s style="width:${(y / max) * 100}%;background:${statColor(y)}"></s></i><b class="vsv${cls(y, x)}">${y}</b></div>`;
  const sa = topSpeed(A), sb = topSpeed(B);
  const speed = sa === sb ? t('vsTie', sa) : t('vsFaster', monName((sa > sb ? A : B).pid), Math.max(sa, sb), Math.min(sa, sb));
  const hit = (x, y) => {
    const [ty, mu] = stabHit(x, y);
    return `<div class="vshit">${spr(x.pid, 40)}<span class="grow">${esc(t('vsHits', monName(x.pid), tname(ty), monName(y.pid)))}</span><b class="x${mu > 1 ? ' good' : mu < 1 ? ' bad' : ''}">${multTxt(mu)}</b></div>`;
  };
  const weak = (m) => { const d = defense(typesOf(m)); return typeIds().filter((x) => d[x] > 1).sort((p, q) => d[q] - d[p]); };
  const wrow = (m) => { const w = weak(m), d = defense(typesOf(m)); return `<div class="vsweak">${spr(m.pid, 40)}<span class="grow">${w.length ? w.map((x) => `<span class="wk">${pill(x, 'xs')}${d[x] > 2 ? '<em>4×</em>' : ''}</span>`).join('') : esc(t('noMatch'))}</span></div>`; };
  v.sc.innerHTML = `<div class="vshead">${side(A, 'a')}<span class="vsvs">VS</span>${side(B, 'b')}</div>
  <h3 class="sh">${esc(t('baseStats'))}<b>${esc(gameShort(G))}</b></h3>
  <div class="card vsstats">${ra.map((r, i) => stat(r[0], r[1], rb[i][1])).join('')}<div class="vsrow tot"><b class="vsv${cls(ta, tb)}">${ta}</b><i></i><span>${esc(t('total'))}</span><i></i><b class="vsv${cls(tb, ta)}">${tb}</b></div></div>
  <h3 class="sh">${esc(t('vsSpeed'))}</h3><div class="card"><p class="txt vsp">${esc(speed)}</p></div>
  <h3 class="sh">${esc(t('vsTypes'))}<b>${esc(t('genChart', G.gen))}</b></h3><div class="card">${hit(A, B)}${hit(B, A)}</div>
  <h3 class="sh">${esc(t('vsWeak'))}</h3><div class="card">${wrow(A)}${wrow(B)}</div>
  <div class="pad" style="margin-top:18px"><button class="btn ghost vswap" style="width:100%" data-act="swap">${ICON.swap}<span>${esc(t('vsSwap'))}</span></button></div>`;
  v.acts = {
    pick: (b) => pickPokemon((pid) => { if (b.dataset.k === 'a') v.a = pid; else v.b = pid; v.render(); saveNav(); }),
    swap: () => { [v.a, v.b] = [v.b, v.a]; v.render(); saveNav(); },
  };
}
