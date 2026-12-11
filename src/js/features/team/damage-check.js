/* damage check: one team member against one opponent, both ways */
function dmgRange(o, aSt, aL, aTypes, dSt, dTypes, dAbil) {
  const phys = o.cat === 2;
  const base = Math.floor(Math.floor(((Math.floor((2 * aL) / 5) + 2) * o.power * (phys ? aSt.atk : aSt.spa)) / (phys ? dSt.def : dSt.spd)) / 50) + 2;
  const stab = aTypes.includes(o.type) ? 1.5 : 1, eff = effVs(o.type, dTypes, dAbil), n = o.hits || 1;
  return [Math.floor(Math.floor(Math.floor(base * 0.85) * stab) * eff) * n, Math.floor(Math.floor(base * stab) * eff) * n, eff];
}
function openCalc(tm, bi, k) {
  const b = GD.boss[bi], team = bossTeam(b, teamStarter(tm)), p = team[k];
  if (!p || !tm.mons.length) return;
  const foe = foeFighter(p), real = p[2].map(mv).some((o) => o && o.power && o.cat !== 1 && o.flag !== 1);
  const match = store.get('vslv', 'own') === 'match';
  let cur = Math.max(0, Math.min(tm.mons.length - 1, +store.get('calcMember', 0) || 0));
  const rowsFor = (moves, aSt, aL, aTypes, dSt, dTypes, dAb) => {
    const ms = moves.filter((o) => o && o.power && o.cat !== 1 && o.flag !== 1);
    if (!ms.length) return `<p class="txt" style="color:var(--ink2)">${esc(t('noDmgMoves'))}</p>`;
    return ms.map((o) => {
      const [lo, hi, eff] = dmgRange(o, aSt, aL, aTypes, dSt, dTypes, dAb), pl = Math.round((lo / dSt.hp) * 100), ph = Math.round((hi / dSt.hp) * 100);
      const ko = hi <= 0 ? t('noKO') : t('hitsKO', Math.ceil(dSt.hp / hi), lo > 0 ? Math.ceil(dSt.hp / lo) : 99);
      return `<div class="calcrow">${cat(o.cat)}<span class="grow"><b>${esc(o.name)}</b><small>${esc(ko)}${eff >= 2 ? ` <span class="effx">${multTxt(eff)}</span>` : eff > 0 && eff < 1 ? ` <span class="resx">${multTxt(eff)}</span>` : ''}${o.acc && o.acc < 100 ? ` · ${esc(t('acc'))} ${o.acc}` : ''}</small></span>${pill(o.type, 'xs')}<b class="calcpct${ph >= 100 ? ' ko' : ''}">${pl === ph ? ph : `${pl}–${ph}`} %</b></div>`;
    }).join('');
  };
  const body = () => {
    const mb = tm.mons[cur], lv = match ? Math.max(clampN(mb.lv, 1, 100), p[1]) : clampN(mb.lv, 1, 100);
    const st = memberStats({ ...mb, lv }), types = memberTypes(mb), ab = memberAbil(mb);
    const spe = mb.item === SCARF && G.gen >= 4 && canHold() ? Math.floor(st.spe * 1.5) : st.spe;
    const speed = spe > foe.st.spe ? t('youFirst', spe, foe.st.spe) : spe < foe.st.spe ? t('foeFirst', spe, foe.st.spe) : t('speedTie');
    return `<div class="calcpick">${tm.mons.map((m, i) => `<button data-m="${i}" class="${i === cur ? 'on' : ''}" aria-pressed="${i === cur}" aria-label="${esc(monName(m.pid))}">${spr(m.pid, 40, m.shiny)}</button>`).join('')}</div>
    <div class="calcvs"><div>${spr(mb.pid, 56, mb.shiny)}<b>${esc(monName(mb.pid))}</b><small>Lv. ${lv} · ${esc(t('statsShort')[0])} ${st.hp}</small></div><span>vs</span><div>${spr(p[0], 56)}<b>${esc(monName(p[0]))}</b><small>Lv. ${p[1]} · ${esc(t('statsShort')[0])} ${foe.st.hp}</small></div></div>
    <p class="note" style="margin-top:4px">${esc(speed)}</p>
    <h3 class="sh">${esc(t('yourMoves'))}</h3><div class="card">${rowsFor(memberMoves(mb), st, lv, types, foe.st, foe.types, foe.ab)}</div>
    <h3 class="sh">${esc(t('foeMoves'))}${real ? '' : `<b>${esc(t('assumed'))}</b>`}</h3><div class="card">${rowsFor(foe.moves, foe.st, p[1], foe.types, st, types, ab)}</div>
    <p class="note">${esc(t('calcNote'))}</p>`;
  };
  openSheet(t('calcTitle'), body(), (e) => {
    const btn = e.target.closest('[data-m]');
    if (!btn) return;
    cur = +btn.dataset.m;
    store.set('calcMember', cur);
    $('#sheetBody').innerHTML = body();
  });
}
function viewMember(id, i) { const v = View({ title: '', back: true, render: renderMember, route: ['member', id + ':' + i], state: { set: 'ev' } }); v.id = id; v.i = i; return v; }
function renderMember(v) {
  const tm = teamById(v.id), mb = tm && tm.mons[v.i];
  if (!mb || tm.game !== G.id) { v.title(''); v.sc.innerHTML = `<div class="empty"><b>${esc(t('teamGone'))}</b></div>`; return; }
  const m = MON.get(mb.pid), sp = SP[m.sid];
  v.title(monName(mb.pid));
  const mode = statMode();
  const save = () => saveTeams();
  const rerender = () => { const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; };
  const S = t('stats'), N = natureOf(mb.nat);
  const statRows = mode === 'dv' ? [0, 1, 2, 3, 5] : [0, 1, 2, 3, 4, 5];
  const label = (i) => (mode === 'dv' && i === 3 ? t('special') : S[i]);
  const set = v.state.set;
  const hp = hiddenPower(mb);
  const abil = abilOf(m);
  const ms = memberMoves(mb);
  const types = memberTypes(mb);
  const cov = typeIds().filter((dt) => ms.filter(isAttack).some((o) => effVs(o.type, [dt], 0) >= 2));
  const st = memberStats(mb);
  const hold = canHold();
  const ready = needItems(v, true); // renders again once items and usage stats are loaded
  const use = ready ? usageOf(mb.pid) : null;
  const tops = use && hold ? use[2].filter(([id]) => itemObj(id) && IG[G.id].set.has(id)) : [];
  const champ = mode === 'sp';
  const bf = v.state.bf === 'bss' ? 'bss' : 'vgc', builds = champ ? champBuildsOf(mb.pid, bf) : [];
  if (champ && !builds.length && !champCached() && !v.state.chWhy) { v.state.chWhy = 1; champLoad().then((d) => d && refresh(v), () => {}); } // says why there is no build
  const setRow = champ ? `<h3 class="sh">${esc(t('chBuilds'))}</h3><div class="pad"><div class="seg" style="margin-top:0" role="group" aria-label="${esc(t('chBuilds'))}">${['vgc', 'bss'].map((k) => `<button data-act="bf" data-f="${k}" class="${k === bf ? 'on' : ''}" aria-pressed="${k === bf}">${esc(t(k === 'vgc' ? 'chDoubles' : 'chSingles'))}</button>`).join('')}</div></div>
    ${builds.length ? `<div class="bstrip">${builds.map((b, k) => champBuildCard(b, k, 'cbuild')).join('')}</div>${noteI(t('chBuildsShort'), t('chBuildsNote'))}` : `<p class="note">${esc(champNoBuilds(mb.pid))}</p>`}`
    : use ? `<div class="list"><button class="lrow" data-act="useset"><span class="ic" style="background:#2F6BD6">${ICON.star}</span><span class="grow">${esc(t('useSet'))}<small>${esc(t('useSetSub', setParts(), use[0], usageMonth()))}</small></span></button></div>` : '';
  const slider = (i) => {
    const isIv = set === 'iv' && mode !== 'sp';
    const max = isIv ? ivCap() : evCap();
    const val = isIv ? mb.iv[i] : mb.ev[i];
    const fixed = isIv && mode === 'dv' && i === 0;
    const cls = N && N[1] !== N[2] && i > 0 ? (N[1] === i + 1 ? 'up' : N[2] === i + 1 ? 'dn' : '') : '';
    return `<div class="srow"><span class="sname ${cls}">${esc(label(i))}</span>${fixed ? `<span class="note" style="margin:0">${esc(t('hpDv'))}</span>` : `<input type="range" min="0" max="${max}" step="${!isIv && mode === 'ev' ? 4 : mode === 'dv' && !isIv ? 257 : 1}" value="${val}" data-s="${i}" aria-label="${esc(label(i))}">`}<b class="sv">${fixed ? st.hpDv : val}</b><span class="sf" data-sf="${i}">${st[STAT_KEYS[i]]}</span></div>`;
  };
  const evSum = mb.ev.reduce((a, x) => a + x, 0);
  // calm layout: the basics in one group, stats as six numbers, training folded away until asked for
  const trainOpen = !!v.state.train;
  const short = (i) => (mode === 'dv' && i === 3 ? t('special') : t('statsShort')[i]);
  const upDn = (i) => (N && N[1] !== N[2] && i > 0 ? (N[1] === i + 1 ? 'up' : N[2] === i + 1 ? 'dn' : '') : '');
  const evName = t(mode === 'dv' ? 'statExp' : mode === 'av' ? 'avs' : mode === 'sp' ? 'chSp' : 'evs'), ivName = t(mode === 'dv' ? 'dvs' : 'ivs');
  const trainSum = (() => {
    const on = statRows.filter((i) => mb.ev[i] > 0);
    if (!on.length) return t('notTrained');
    if (mode === 'dv') return on.length === statRows.length && on.every((i) => mb.ev[i] >= evCap()) ? t('allMax') : on.map(short).join(' · ');
    return on.sort((x, y) => mb.ev[y] - mb.ev[x]).map((i) => `${mb.ev[i]} ${short(i)}`).join(' · ');
  })();
  const natFx = (() => { const n = natureOf(mb.nat), S2 = t('statsShort'); return !n || n[1] === n[2] ? esc(t('neutral')) : `<span class="up">+${esc(S2[n[1] - 1])}</span> <span class="dn">−${esc(S2[n[2] - 1])}</span>`; })();
  const curAb = abil.find((x) => x.a === mb.ab), abTag = abil.length > 1 ? 'button' : 'div';
  const basics = [
    champ ? `<div class="frow"><span class="fl"><span class="fk">${esc(t('level'))}</span><span class="fv">50</span></span><small>${esc(t('chLvFixed'))}</small></div>`
      : `<div class="frow lvf"><span class="fl"><span class="fk">${esc(t('level'))}</span><button class="stepper" data-act="lv" data-d="-1" aria-label="−">−</button><input type="number" inputmode="numeric" min="1" max="100" value="${mb.lv}" aria-label="${esc(t('level'))}"><button class="stepper" data-act="lv" data-d="1" aria-label="+">+</button></span></div>`,
    G.gen >= 3 ? `<button class="frow" data-act="nat"><span class="fl"><span class="fk">${esc(t('nature'))}</span><span class="fv">${esc(natureName(mb.nat))}</span>${ICON.chev}</span><small>${natFx}</small></button>` : '',
    G.gen >= 3 && abil.length ? `<${abTag} class="frow"${abil.length > 1 ? ' data-act="abpick"' : ''}><span class="fl"><span class="fk">${esc(t('ability'))}</span><span class="fv">${curAb ? esc(abilName(curAb.a)) : '—'}${curAb && curAb.h ? `<span class="tag">${esc(t('hidden'))}</span>` : ''}</span>${abil.length > 1 ? ICON.chev : ''}</span>${curAb ? `<small>${esc(abilDesc(curAb.a))}</small>` : ''}</${abTag}>` : '',
    G.id === 'sv' ? `<button class="frow" data-act="tera"><span class="fl"><span class="fk">${esc(t('teraType'))}</span><span class="fv">${mb.tera ? pill(mb.tera, 'xs') : '—'}</span>${ICON.chev}</span></button>` : '',
    hold ? `<button class="frow" data-act="item"><span class="fl"><span class="fk">${esc(t('item'))}</span>${mb.item ? `${ready ? itemIcon(mb.item, 24) : ''}<span class="fv">${esc(itemName(mb.item))}</span>` : `<span class="fv add">${esc(t('addShort'))}</span>`}${ICON.chev}</span>${mb.item ? (ready && itemText(mb.item) ? `<small>${esc(itemText(mb.item))}</small>` : '') : tops.length ? `<small>${esc(t('mostUsed'))}: ${esc(itemName(tops[0][0]))} · ${pct(tops[0][1])}</small>` : ''}</button>` : '',
  ].join('');
  const forms = sp.forms.filter((f) => GD.learn[f] || f === sp.forms[0]);
  const formBtn = (f, cls) => `<button class="${cls}${f === mb.pid ? ' on' : ''}" data-act="form" data-form="${f}">${esc(formLabel(f) || spName(sp.sid))}</button>`;
  const formsFit = forms.length <= 4 && forms.reduce((a, f) => a + (formLabel(f) || spName(sp.sid)).length + 3, 0) <= 34;
  const formsHtml = forms.length < 2 ? '' : formsFit
    ? `<div class="pad"><div class="seg" role="group" aria-label="${esc(t('forms'))}">${forms.map((f) => formBtn(f, '')).join('')}</div></div>`
    : `<div class="pad"><div class="chips" style="padding:10px 0 0">${forms.map((f) => formBtn(f, 'chip')).join('')}</div></div>`;
  v.sc.innerHTML = `<div class="mhead2"><button class="mshiny${mb.shiny ? ' on' : ''}" data-act="mshiny" aria-pressed="${!!mb.shiny}" aria-label="${esc(t('shinyMember'))}">${spr(mb.pid, 72, mb.shiny)}<span>${ICON.shiny}</span></button><div class="grow"><div class="ctop"><b>${esc(monName(mb.pid))}</b></div>${pills(types, 'xs')}<button class="dexlink" data-act="dex">${esc(t('openDex'))}${ICON.chev}</button></div></div>
  ${formsHtml}
  ${setRow}
  <div class="list" style="margin-top:${setRow ? 22 : 12}px">${basics}</div>
  <h3 class="sh">${esc(t('moves'))}<b><button class="linkbtn" data-act="automv">${esc(t('autoMoves'))}</button></b></h3><div class="card">${[0, 1, 2, 3].map((k) => { const id = mb.mv[k]; const o = id ? memberMoves({ ...mb, mv: [id] })[0] : null; return `<button class="mvslot" data-act="mv" data-k="${k}">${o ? `${cat(o.cat)}<span class="grow"><b>${esc(o.name)}</b><small>${esc([o.power ? `${t('pow')} ${o.power}` : '', o.acc ? `${t('acc')} ${o.acc}` : ''].filter(Boolean).join(' · '))}</small></span>${pill(o.type, 'xs')}` : `<span class="grow" style="color:var(--accent)">${esc(t('addMove'))}</span>`}${ICON.chev}</button>`; }).join('')}</div>
  <h3 class="sh">${esc(t('statsAt', mb.lv))}<b>${esc(t('baseTotal', m.stats.reduce((a, x) => a + x, 0)))}</b></h3>
  <div class="card"><div class="sgrid" style="--n:${statRows.length}">${statRows.map((i) => `<div><span class="${upDn(i)}">${esc(short(i))}</span><b data-sf="${i}">${st[STAT_KEYS[i]]}</b></div>`).join('')}</div>
    <button class="frow" data-act="train" aria-expanded="${trainOpen}"><span class="fl"><span class="fk">${esc(mode === 'dv' ? 'Training' : mode === 'sp' ? evName : t('training', evName, ivName))}</span><span class="fv">${esc(trainSum)}</span>${ICON.chev}</span></button></div>
  ${trainOpen ? `${mode === 'sp' ? '' : `<div class="pad" style="margin-top:12px"><div class="seg" style="margin-top:0" role="tablist">${['ev', 'iv'].map((k) => `<button role="tab" data-act="set" data-k="${k}" class="${set === k ? 'on' : ''}">${esc(k === 'iv' ? ivName : evName)}</button>`).join('')}</div></div>`}
  <div class="card" style="margin-top:10px">${statRows.map(slider).join('')}
    <div class="srow sfoot"><span class="note" style="margin:0">${set === 'ev' && mode === 'ev' ? esc(t('evLeft', 510 - evSum)) : mode === 'sp' ? esc(t('chSpLeft', SP_TOTAL - evSum)) : ''}</span><span class="grow"></span><button class="chip" data-act="fill" data-x="max">${esc(mode === 'sp' ? t('chSpSpread') : set === 'ev' && mode === 'ev' ? t('evSpread') : t('allMax'))}</button><button class="chip" data-act="fill" data-x="zero">${esc(t('allZero'))}</button></div></div>` : ''}
  ${champ ? champMegaHtml(mb) : ''}
  ${hp ? `<p class="note">${esc(t('hiddenPower'))}: ${pill(hp.type, 'xs')} ${hp.power}</p>` : ''}
  <h3 class="sh">${esc(t('matchups'))}</h3><div class="card mult">${[4, 2, 0.5, 0.25, 0].map((x) => { const ts = typeIds().filter((a) => effVs(a, types, memberAbil(mb)) === x); return ts.length ? `<div><span class="x">${multTxt(x)}</span>${pills(ts, 'xs')}</div>` : ''; }).join('')}</div>
  <h3 class="sh">${esc(t('covers'))}</h3><div class="card picks">${cov.length ? `<div class="tps">${cov.map((x) => pill(x, 'xs')).join('')}</div>` : esc(t('noMovesYet'))}</div>
  <div class="list" style="margin-top:22px"><button class="lrow" data-act="swap"><span class="grow">${esc(t('changePkmn'))}</span>${ICON.chev}</button><button class="lrow" data-act="remove"><span class="grow" style="color:#d1373a">${esc(t('removePkmn'))}</span></button></div>`;
  // live sliders: update numbers while dragging, save when released
  v.sc.querySelectorAll('input[type=range]').forEach((r) => {
    const i = +r.dataset.s;
    r.addEventListener('input', () => {
      let val = +r.value;
      if (set === 'iv' && mode !== 'sp') mb.iv[i] = val;
      else {
        if (mode === 'ev') { const other = mb.ev.reduce((a, x, k) => a + (k === i ? 0 : x), 0); val = Math.min(val, Math.max(0, 510 - other) - (Math.max(0, 510 - other) % 4)); r.value = val; }
        if (mode === 'sp') { const other = mb.ev.reduce((a, x, k) => a + (k === i ? 0 : x), 0); val = Math.min(val, Math.max(0, SP_TOTAL - other)); r.value = val; }
        mb.ev[i] = val;
      }
      r.parentElement.querySelector('.sv').textContent = val;
      const ns = memberStats(mb);
      v.sc.querySelectorAll('[data-sf]').forEach((el) => { el.textContent = ns[STAT_KEYS[+el.dataset.sf]]; });
      const left = v.sc.querySelector('.sfoot .note');
      if (left && set === 'ev' && mode === 'ev') left.textContent = t('evLeft', 510 - mb.ev.reduce((a, x) => a + x, 0));
      if (left && mode === 'sp') left.textContent = t('chSpLeft', SP_TOTAL - mb.ev.reduce((a, x) => a + x, 0));
    });
    r.addEventListener('change', () => { save(); rerender(); }); // also refreshes the training summary
  });
  const lvIn = v.sc.querySelector('.lvf input'); // Champions has no level field
  if (lvIn) lvIn.addEventListener('change', () => { mb.lv = clampN(lvIn.value, 1, 100); save(); rerender(); });
  v.acts = {
    dex: () => push(viewMon(mb.pid)),
    mshiny: () => { mb.shiny = !mb.shiny; if (!mb.shiny) delete mb.shiny; save(); rerender(); toast(t(mb.shiny ? 'shinyOn' : 'shinyOff'), 1200); },
    swap: () => pickPokemon((pid) => {
      if (champ && tm.mons.some((x, k) => k !== v.i && MON.get(x.pid).sid === MON.get(pid).sid)) { toast(t('chSpeciesTaken', monName(pid))); return; }
      const n = newMember(pid, mb.lv); Object.assign(mb, { pid: n.pid, ab: n.ab, mv: n.mv }); save(); rerender();
    }),
    form: (b) => { mb.pid = +b.dataset.form; if (!abilOf(MON.get(mb.pid)).some((x) => x.a === mb.ab)) mb.ab = (abilOf(MON.get(mb.pid))[0] || { a: 0 }).a; save(); rerender(); },
    lv: (b) => { mb.lv = clampN(mb.lv + +b.dataset.d, 1, 100); save(); rerender(); },
    nat: () => pickNature(mb, () => { save(); rerender(); }),
    abpick: () => pickAbility(mb, () => { save(); rerender(); }),
    tera: () => pickTera(mb, () => { save(); rerender(); }),
    train: () => { v.state.train = !v.state.train; rerender(); },
    mv: (b) => pickMove(mb, +b.dataset.k, () => { save(); rerender(); }),
    automv: () => { mb.mv = lastMoves(mb.pid, mb.lv); save(); rerender(); },
    item: () => { if (ready) pickItem(mb, () => { save(); rerender(); }, champ ? new Map(tm.mons.filter((x, k) => k !== v.i && x.item).map((x) => [x.item, monName(x.pid)])) : null); },
    bf: (b) => { v.state.bf = b.dataset.f; rerender(); },
    cbuild: (b) => { const bl = champBuildsOf(mb.pid, bf)[+b.dataset.b]; if (!bl) return; applyChampBuild(mb, bl); save(); rerender(); toast(t('chBuildUsed')); },
    useset: () => { const u = usageOf(mb.pid); if (!u) return; applySet(mb, u); save(); rerender(); toast(t('setApplied')); },
    retryItems: () => { v.itemErr = false; rerender(); },
    set: (b) => { v.state.set = b.dataset.k; rerender(); },
    fill: (b) => {
      const max = b.dataset.x === 'max';
      if (mode === 'sp') {
        mb.ev = Array(6).fill(0);
        if (max) { const s0 = memberStats(mb); mb.ev[s0.atk >= s0.spa ? 1 : 3] = SP_MAX; mb.ev[5] = SP_MAX; mb.ev[0] = SP_TOTAL - 2 * SP_MAX; } // the usual attacker spread
      } else if (set === 'iv') mb.iv = Array(6).fill(max ? ivCap() : 0);
      else if (mode === 'ev') {
        mb.ev = Array(6).fill(0);
        if (max) { const s0 = memberStats(mb); mb.ev[s0.atk >= s0.spa ? 1 : 3] = 252; mb.ev[5] = 252; mb.ev[0] = 4; } // the usual attacker spread
      } else mb.ev = Array(6).fill(max ? evCap() : 0);
      save(); rerender();
    },
    remove: () => { tm.mons.splice(v.i, 1); saveTeams(); pop(); },
  };
}

