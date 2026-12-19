/* ---------------- Pokémon detail ---------------- */
const MTABS = ['about', 'stats', 'evo', 'moves', 'where'];
// a link like …/pokedex/#mon=25 (from the Claude widget, or shared) opens that Pokémon in the Pokédex tab
function openLinkedMon() {
  const m = location.hash.match(/^#mon=(\d+)$/);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  const pid = +m[1];
  if (!MON.has(pid)) return;
  setTab('dex', true);
  push(viewMon(pid), 'dex', false);
}
function viewMon(pid) {
  const v = View({ title: '', back: true, cls: 'monv', render: renderMon, route: ['mon', pid] });
  v.pid = pid;
  // the artwork shrinks into the panel while scrolling; the name moves to the bar once it has gone under it
  let raf = 0;
  const onScroll = () => {
    raf = 0;
    const hero = v.sc.firstElementChild, y = v.sc.scrollTop, h = hero ? hero.offsetHeight : 300;
    v.nav.classList.toggle('show-t', y > h - 64);
    if (hero && !reduced()) hero.style.setProperty('--k', Math.min(1, Math.max(0, y / h)).toFixed(3));
  };
  v.sc.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(onScroll); }, { passive: true });
  return v;
}
function renderMon(v) {
  const m = MON.get(v.pid), sp = SP[m.sid], types = typesOf(m), t0 = types[0];
  v.route = ['mon', v.pid];
  v.title(monName(m.pid));
  noteRecent(m.pid);
  v.el.style.setProperty('--hc', TB[t0]); // the type colour, darkened where white text needs it
  v.el.style.setProperty('--hx', TX[t0]);
  const tab = store.get('montab', 'about');
  const rn = dexNum(sp.sid);
  const fl = sp.forms.filter((f) => f === sp.forms[0] || f === m.pid || GD.learn[f]); // forms that exist in this game
  const short = fl.length <= 4 && fl.reduce((a, f) => a + (formLabel(f) || spName(sp.sid)).length + 3, 0) <= 34;
  const forms = fl.length > 1 ? `<div class="forms${short ? ' track' : ''}" role="group" aria-label="${esc(t('forms'))}">${fl.map((f) => `<button data-act="form" data-f="${f}" class="${f === m.pid ? 'on' : ''}">${esc(formLabel(f) || spName(sp.sid))}</button>`).join('')}</div>` : '';
  v.sc.innerHTML = `<div class="hero">${ICON.ball}
    <div class="hnum"><span>#${pad(sp.sid, 4)}</span>${rn ? `<span>${esc(shortDex(rn[0]))} #${pad(rn[1], 3)}</span>` : ''}</div>
    ${sp.sid > 1 ? `<button class="hstep prev" data-act="step" data-d="-1" aria-label="${esc(t('prev'))}">${ICON.back}</button>` : ''}${sp.sid < SP.length - 1 ? `<button class="hstep next" data-act="step" data-d="1" aria-label="${esc(t('next'))}">${ICON.back}</button>` : ''}
    <button class="hcry" data-act="cry" aria-label="${esc(t('playCry'))}">${ICON.speak}</button>
    <button class="hshiny${shinyArt() ? ' on' : ''}" data-act="shiny" aria-pressed="${shinyArt()}" aria-label="${esc(t('shinyShow'))}">${ICON.shiny}</button>
    <div class="hero-art">${art(m.pid, shinyArt())}</div>
    <h2>${esc(monName(m.pid))}</h2><div class="hgenus">${esc(genus(sp.sid))}</div>${pills(types)}${forms}</div>
  <div class="dtabs" role="tablist">${MTABS.map((k) => `<button role="tab" aria-selected="${k === tab}" data-act="tab" data-k="${k}" class="${k === tab ? 'on' : ''}">${esc(t('t_' + k))}</button>`).join('')}</div>
  <div class="tb"></div>`;
  v.acts = {
    tab: (b) => {
      // a tab bar pinned under the title stays pinned, so the new tab starts right under it
      const top = v.sc.firstElementChild.offsetHeight, pinned = v.sc.scrollTop >= top - 2;
      store.set('montab', b.dataset.k);
      v.sc.querySelectorAll('.dtabs button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      monTab(v);
      if (pinned) v.sc.scrollTop = top;
    },
    form: (b) => { v.pid = +b.dataset.f; renderInPlace(v); saveNav(); },
    cry: () => playCry(v.pid),
    shiny: (b) => {
      const on = !shinyArt();
      store.set('shinyArt', on);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
      const a = v.sc.querySelector('.hero-art');
      if (a) a.innerHTML = art(v.pid, on);
      toast(t(on ? 'shinyOn' : 'shinyOff'), 1200);
    },
    step: (b) => { const s = sp.sid + +b.dataset.d; if (SP[s]) { v.pid = SP[s].forms[0]; v.render(); v.sc.scrollTop = 0; saveNav(); } },
    mt: (b) => { store.set('movetab', b.dataset.k); monTab(v); },
    gamejump: async (b) => { await setGame(b.dataset.g); },
    catch: () => openCatch(MON.get(v.pid)),
    partners: () => openPartners(MON.get(v.pid)),
    breedrules: () => openBreedRules(),
    shinyguide: () => openShinyGuide(MON.get(v.pid)),
    vsmon: () => pickPokemon((pid) => push(viewVsMon(v.pid, pid))),
    mark: (b) => { const cur = marks()[sp.sid] || 0, val = +b.dataset.v; setMark(sp.sid, val === 1 ? (cur ? 0 : 1) : cur === 2 ? 1 : 2); monTab(v); },
    speak: () => speakEntry(MON.get(v.pid)),
  };
  monTab(v);
}
function monTab(v) {
  const k = store.get('montab', 'about'), tb = v.sc.querySelector('.tb');
  tb.innerHTML = { about: tabAbout, stats: tabStats, evo: tabEvo, moves: tabMoves, where: tabWhere }[k](MON.get(v.pid));
  // tall enough that the tab bar can stay pinned even when this tab is short
  const tabs = v.sc.querySelector('.dtabs');
  tb.style.minHeight = v.sc.clientHeight ? Math.max(0, v.sc.clientHeight - tabs.offsetHeight - 32) + 'px' : '';
}
function tabAbout(m) {
  const sp = SP[m.sid];
  const mk = marks()[sp.sid] || 0;
  let h = !liveDex() ? '' : `<div class="markrow"><button data-act="mark" data-v="1" class="${mk ? 'on' : ''}" aria-pressed="${!!mk}">✓ ${esc(t('markCaught'))}</button><button data-act="mark" data-v="2" class="${mk === 2 ? 'on' : ''}" aria-pressed="${mk === 2}">✦ ${esc(t('markShiny'))}</button></div>`;
  const fl = flavorOf(sp.sid);
  const voice = 'speechSynthesis' in window && fl.length ? `<button class="linkbtn spk" data-act="speak">${ICON.speak}${esc(t('readAloud'))}</button>` : '';
  const entry = `<h3 class="sh">${esc(t('entry'))}<b>${voice || esc(gameShort(G))}</b></h3><div class="card">${fl.length ? fl.map(([mask, x]) => `<p class="entry">${verBadge(mask)}${esc(x)}</p>`).join('') : `<p class="entry" style="color:var(--ink2)">${esc(t('noEntry', spName(sp.sid), gameName(G)))}</p>`}</div>`;
  const def = defense(typesOf(m));
  const groups = [4, 2, 0.5, 0.25, 0];
  h += `<h3 class="sh">${esc(t('matchups'))}<b>${esc(t('genChart', G.gen))}</b></h3><div class="card mult">${groups.map((x) => { const ts = Object.keys(def).filter((a) => def[a] === x).map(Number); return ts.length ? `<div><span class="x">${multTxt(x)}</span>${pills(ts, 'xs')}</div>` : ''; }).join('') || `<div>${esc(t('noMatch'))}</div>`}</div>`;
  if (gameHasAbil()) h += `<h3 class="sh">${esc(t('abilities'))}</h3><div class="card">${abilOf(m).map(({ a, h: hid }) => `<button class="ab" data-abil="${a}"><b>${esc(abilName(a))}</b>${hid ? `<span class="tag">${esc(t('hidden'))}</span>` : ''}<p>${esc(abilDesc(a))}</p></button>`).join('')}</div>`;
  h += entry;
  const gr = sp.gender;
  const male = 100 - gr * 12.5, female = gr * 12.5;
  const gender = gr < 0 ? `<b>${esc(t('genderless'))}</b>` : `<b>${gr === 0 ? pct(100) + ' ♂' : gr === 8 ? pct(100) + ' ♀' : `${pct(male)} ♂ · ${pct(female)} ♀`}</b><div class="gbar"><i style="width:${male}%;background:#3E8EF7"></i><i style="width:${female}%;background:#F25C9A"></i></div>`;
  const inTot = Math.round(m.h * 3.937), ftI = Math.floor(inTot / 12), inch = inTot % 12; // 0.3 m is 1′00″, not 0′12″
  const evs = m.evs.map((x, i) => (x ? `${x} ${t('stats')[i]}` : '')).filter(Boolean).join(', ') || '—';
  h += `<h3 class="sh">${esc(t('profile'))}</h3><div class="card kv">
    <div><span>${esc(t('height'))}</span><b>${num1(m.h / 10)} m${LANG === 'en' ? ` <small>${ftI}′${pad(inch, 2)}″</small>` : ''}</b></div>
    <div><span>${esc(t('weight'))}</span><b>${num1(m.w / 10)} kg${LANG === 'en' ? ` <small>${num1(m.w / 4.536)} lbs</small>` : ''}</b></div>
    <div class="w"><span>${esc(t('gender'))}</span>${gender}</div>
    <div><span>${esc(t('catchRate'))}</span><b>${sp.capture ?? '—'}</b></div>
    <div><span>${esc(t('friend'))}</span><b>${sp.happy ?? '—'}</b></div>
    <div><span>${esc(t('eggGroups'))}</span><b>${esc(sp.egg.map(eggName).join(', ') || '—')}</b></div>
    <div><span>${esc(t('eggCycles'))}</span><b>${sp.hatch ?? '—'}</b></div>
    <div><span>${esc(t('growth'))}</span><b>${esc(growthName(sp.growth) || '—')}</b>${GROWTH_MAX[sp.growth] ? `<small class="kvs">${esc(t('expTo100', GROWTH_MAX[sp.growth].toLocaleString(locale())))}</small>` : ''}</div>
    <div><span>${esc(t('baseExp'))}</span><b>${m.exp || '—'}</b></div>
    ${G.gen >= 3 ? `<div class="w"><span>${esc(t('evYield'))}</span><b>${esc(evs)}</b></div>` : ''}</div>`;
  h += breedCard(m) + gimmickCards(m);
  if (sp.capture) h += `<div class="list" style="margin-top:12px"><button class="lrow" data-act="catch"><span class="ic" style="background:#E3350D">${ICON.ballw}</span><span class="grow">${esc(t('catchTitle'))}<small>${esc(t('catchSub', sp.capture))}</small></span>${ICON.chev}</button></div>`;
  const held = GD.held[m.pid] || [];
  if (held.length) h += `<h3 class="sh">${esc(t('held'))}</h3><div class="card">${held.map(([mask, it, r]) => `<button class="lrow" data-item="${it}">${ITEMS ? itemIcon(it, 28) : ''}<span class="grow">${esc(itemName(it))}</span>${verBadge(mask)}<b>${pct(r)}</b>${ICON.chev}</button>`).join('')}</div>`;
  return h;
}
function statColor(x) { return x < 50 ? '#F0574D' : x < 70 ? '#F7962B' : x < 90 ? '#F5C531' : x < 110 ? '#A3D13C' : x < 140 ? '#2DBE67' : '#18B5A8'; }
function tabStats(m) {
  const { s, special } = statsOf(m);
  const N = t('stats');
  const rows = G.gen === 1 ? [[N[0], s[0]], [N[1], s[1]], [N[2], s[2]], [N[5], s[5]], [t('special'), special]] : N.map((n, i) => [n, s[i]]);
  const tot = rows.reduce((a, r) => a + r[1], 0);
  let h = `<h3 class="sh">${esc(t('baseStats'))}<b>${esc(gameShort(G))}</b></h3><div class="card">${rows.map(([n, x]) => `<div class="stat"><span>${esc(n)}</span><b>${x}</b><div class="bar"><i style="width:${Math.min(100, (x / 200) * 100)}%;background:${statColor(x)}"></i></div></div>`).join('')}<div class="stat tot"><span>${esc(t('total'))}</span><b>${tot}</b><div></div></div></div>`;
  h += `<div class="list" style="margin-top:12px"><button class="lrow" data-act="vsmon"><span class="ic" style="background:#2F6BD6">${ICON.swap}</span><span class="grow">${esc(t('vsWith'))}<small>${esc(t('vsWithSub'))}</small></span>${ICON.chev}</button></div>`;
  const shed = m.sid === 292;
  const range = (b, isHp, L) => {
    if (G.gen <= 2) {
      const lo = Math.floor((b * 2 * L) / 100), hi = Math.floor((((b + 15) * 2 + 63) * L) / 100);
      return isHp ? [lo + L + 10, hi + L + 10] : [lo + 5, hi + 5];
    }
    if (isHp) return shed ? [1, 1] : [Math.floor((2 * b * L) / 100) + L + 10, Math.floor(((2 * b + 31 + 63) * L) / 100) + L + 10];
    return [Math.floor((Math.floor((2 * b * L) / 100) + 5) * 0.9), Math.floor((Math.floor(((2 * b + 31 + 63) * L) / 100) + 5) * 1.1)];
  };
  h += `<h3 class="sh">${esc(t('ranges'))}</h3><div class="card"><table class="rng"><thead><tr><th>${esc(t('stat'))}</th><th>Lv. 50</th><th>Lv. 100</th></tr></thead><tbody>${rows.map(([n, x], i) => { const a = range(x, i === 0, 50), b = range(x, i === 0, 100); return `<tr><td>${esc(n)}</td><td>${a[0]}–${a[1]}</td><td>${b[0]}–${b[1]}</td></tr>`; }).join('')}</tbody></table></div>
  <p class="note">${esc(G.gen <= 2 ? t('noteOld') : t('noteNew'))}${G.id === 'lgpe' ? esc(t('noteLg')) : ''}</p>`;
  return h;
}
function tabEvo(m) {
  const sp = SP[m.sid];
  const edges = INF.evo[sp.chain] || [];
  const node = (pid) => {
    const n = MON.get(pid);
    return `<button class="enode${pid === m.pid ? ' cur' : ''}${inGame(n.sid) ? '' : ' dim'}" data-pid="${pid}">${spr(pid, 52)}<span class="nm">${esc(monName(pid))}</span>${pills(typesOf(n), 'xs')}</button>`;
  };
  if (!edges.length) return `<h3 class="sh">${esc(t('evolution'))}</h3><div class="card evo">${node(m.pid)}<p class="note" style="margin:10px 4px 0">${esc(t('noEvo', spName(sp.sid)))}</p></div>`;
  const kids = new Map(), child = new Set();
  for (const [f, to, ms] of edges) { if (!kids.has(f)) kids.set(f, []); kids.get(f).push([to, ms]); child.add(to); }
  const roots = [...new Set(edges.map((e) => e[0]))].filter((f) => !child.has(f));
  const has = (r, target) => { const st = [r]; while (st.length) { const x = st.pop(); if (x === target) return true; for (const [to] of kids.get(x) || []) st.push(to); } return false; };
  const focus = roots.some((r) => has(r, m.pid)) ? m.pid : sp.forms[0];
  roots.sort((a, b) => has(b, focus) - has(a, focus) || a - b);
  const how = (ms) => {
    const okm = ms.filter(evoHere);
    if (okm.length) return `<div class="ehow">${okm.map((x) => `<span class="meth">${esc(evoText(x))}</span>`).join(`<em>${esc(t('or'))}</em>`)}</div>`;
    // not in this game: say so, and keep the other games' ways folded away
    const other = [...new Set(ms.map(evoText))];
    return `<div class="ehow"><span class="no">${esc(t('notPossible', gameName(G)))}</span><details class="eother"><summary>${esc(t('evoElsewhere', other.length))}</summary>${other.map((x) => `<span class="meth">${esc(x)}</span>`).join(`<em>${esc(t('or'))}</em>`)}</details></div>`;
  };
  const branch = (pid, depth) => `${node(pid)}${(kids.get(pid) || []).length && depth < 6 ? `<div class="ekids">${kids.get(pid).map(([to, ms]) => `<div class="estep">${how(ms)}${branch(to, depth + 1)}</div>`).join('')}</div>` : ''}`;
  return `<h3 class="sh">${esc(t('evolution'))}<b>${esc(t('methodsFor', gameShort(G)))}</b></h3>${roots.map((r, i) => `${i ? `<h3 class="sh">${esc(MON.get(r).label ? t('otherForm') : t('otherLine'))}</h3>` : ''}<div class="card evo">${branch(r, 0)}</div>`).join('')}`;
}
function learnFor(m) {
  const own = GD.learn[m.pid];
  if (own) return { L: own, own: true };
  const base = GD.learn[SP[m.sid].forms[0]];
  return base ? { L: base, own: false } : null;
}
