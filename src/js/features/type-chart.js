function viewChart() { return View({ title: '', back: true, render: renderChart, route: ['page', 'chart'] }); }
function renderChart(v) {
  v.title(t('chart'));
  const ids = typeIds(), ch = chart(), st = v.state;
  st.mode = st.mode === 'atk' ? 'atk' : 'def';
  // keep the same array: the type sheet edits it in place while it is open
  if (!Array.isArray(st.types)) st.types = [];
  for (let i = st.types.length - 1; i >= 0; i--) if (!ids.includes(st.types[i])) st.types.splice(i, 1);
  while (st.types.length > (st.mode === 'def' ? 2 : 1)) st.types.shift();
  // quick check: what hits the chosen types, or what the chosen type hits
  const rows = (pairs, order) => order.map((x) => { const ts = pairs.filter((p) => p[1] === x).map((p) => p[0]); return ts.length ? `<div><span class="x">${multTxt(x)}</span>${pills(ts, 'xs')}</div>` : ''; }).join('');
  let res = '';
  if (!st.types.length) res = `<p class="txt" style="color:var(--ink2);font-size:15px">${esc(t(st.mode === 'def' ? 'tcPick2' : 'tcPick1'))}</p>`;
  else if (st.mode === 'def') res = `<div class="mult">${rows(ids.map((a) => [a, st.types.reduce((x, d) => x * ch[a][d], 1)]), [4, 2, 0.5, 0.25, 0])}</div>`;
  else res = `<div class="mult">${rows(ids.map((d) => [d, ch[st.types[0]][d]]), [2, 0.5, 0])}</div>`;
  v.sc.innerHTML = `<div class="subbar"><span>${esc(t('chartFor', G.gen))}</span>${gamePill()}</div>
  <h3 class="sh">${esc(t('tcTitle'))}</h3>
  <div class="pad"><div class="seg" style="margin-top:0" role="group">${['def', 'atk'].map((k) => `<button data-act="tcmode" data-m="${k}" class="${st.mode === k ? 'on' : ''}">${esc(t(k === 'def' ? 'tcDef' : 'tcAtk'))}</button>`).join('')}</div></div>
  <div class="card" style="margin-top:10px"><button class="lrow tcpick" data-act="tcpick"><span class="grow">${st.types.length ? pills(st.types, 'sm') : `<span style="color:var(--accent)">${esc(t(st.mode === 'def' ? 'tcChoose2' : 'tcChoose1'))}</span>`}</span>${ICON.chev}</button>${res}</div>
  <h3 class="sh">${esc(t('chartAll'))}</h3>
  <div class="tchart"><table><thead><tr><th class="r"><span class="vh">${esc(t('chartCorner'))}</span></th>${ids.map((x) => `<th><span class="tp" style="${tvars(x)}">${esc(tname(x).slice(0, 3))}</span></th>`).join('')}</tr></thead><tbody>${ids.map((a) => `<tr><th class="r"><span class="tp" style="${tvars(a)}">${esc(tname(a).slice(0, 3))}</span></th>${ids.map((d) => { const x = ch[a][d]; return `<td class="${x === 0 ? 'e0' : x < 1 ? 'e5' : x > 1 ? 'e2' : ''}" title="${esc(tname(a))} → ${esc(tname(d))}: ${multTxt(x)}">${x === 1 ? '' : x === 0 ? '0' : x < 1 ? '½' : '2'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="note">${esc(t('chartNote'))}</p>`;
  v.acts = {
    tcmode: (b) => { st.mode = b.dataset.m; st.types = st.types.slice(0, st.mode === 'def' ? 2 : 1); const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; },
    tcpick: () => openTypeFilter(st.types, st.mode === 'def' ? 2 : 1, () => { const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; }, t(st.mode === 'def' ? 'tcChoose2' : 'tcChoose1'), st.mode === 'def' ? t('tcHint2') : t('typeHint1')),
  };
}
