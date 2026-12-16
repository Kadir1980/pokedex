function viewRun() { return View({ title: '', back: true, large: true, render: renderRun, route: ['page', 'run'], fresh: true, state: {} }); }
function renderRun(v) {
  v.title(t('runTitle'));
  let h = `<div class="lt"><div><h2>${esc(t('runTitle'))}</h2><p>${esc(gameName(G))}</p></div></div>`;
  if (!runData()) { v.sc.innerHTML = h + `<div class="empty">${esc(t('noStory', gameName(G)))}</div>`; v.acts = {}; return; }
  if (!runOn()) {
    v.sc.innerHTML = h + `<div class="empty"><b>${esc(t('runOff'))}</b>${esc(t('runOffTip'))}<div style="margin-top:14px"><button class="btn" data-act="runon">${esc(t('turnOn'))}</button></div></div>`;
    v.acts = { runon: () => { store.set('runon', true); rerenderAll(); } };
    return;
  }
  needTrainerPics(v);
  const r = runOf(), gyms = gymList(), nb = nextBoss(r), nf = nextFight(r), tm = runTeam(r), mons = runMons(r), st = v.state;
  const done = gyms.filter((i) => isBeaten(i, r)).length, won = GD.boss.map((b, i) => i).filter((i) => isBeaten(i, r));
  const alive = mons.filter((m) => m.s === 'caught'), dead = mons.filter((m) => m.s === 'dead');
  const missed = Object.values(r.log).filter((x) => x.s === 'missed').length;
  // at a glance
  const stat = (n, l) => `<div><b>${n}</b><small>${esc(l)}</small></div>`;
  h += `<div class="rstats">${stat(`${done}/${gyms.length}`, vsGroupName('gym'))}${r.nuz ? stat(alive.length, t('nz_caught')) + stat(dead.length, t('nz_dead')) + stat(missed, t('nz_missed')) : stat(won.length, t('battlesWon')) + stat(tm ? tm.mons.length : 0, t('inTeam'))}</div>`;
  // what's next: the battle, the level cap (set by the next big battle), how the team does against it
  if (nf >= 0) {
    const cap = nb >= 0 ? capOf(nb) : 0, over = tm && r.rules.cap && cap ? tm.mons.filter((mb) => mb.lv > cap) : [];
    const rd = tm && tm.mons.length ? readiness(tm, nf) : null;
    h += `<h3 class="sh">${esc(t('upNext'))}</h3><div class="list">${bossRow(nf, r)}
      ${r.rules.cap && cap ? (nb === nf ? `<div class="lrow"><span class="grow">${esc(t('levelCap'))}<small>${esc(t('levelCapSub'))}</small></span><b class="capv">Lv. ${cap}</b></div>`
        : `<button class="lrow" data-boss="${nb}"><span class="grow">${esc(t('levelCap'))}<small>${esc(t('levelCapBy', bossName(GD.boss[nb].n)))}</small></span><b class="capv">Lv. ${cap}</b>${ICON.chev}</button>`) : ''}
      ${over.length ? `<div class="lrow capwarn"><span class="grow">${esc(t('overCap', over.map((mb) => `${monName(mb.pid)} (Lv. ${mb.lv})`).join(', ')))}</span></div>` : ''}
      ${rd ? `<button class="lrow" data-act="vs" data-b="${nf}"><span class="grow">${esc(t('readyTitle'))}<small>${esc(t('readySub', rd[0], rd[1]))}</small></span><span class="rdots" aria-hidden="true">${Array.from({ length: rd[1] }, (_, k) => `<i class="${k < rd[0] ? 'on' : ''}"></i>`).join('')}</span>${ICON.chev}</button>` : ''}
      <button class="lrow" data-act="beat" data-b="${nf}"><span class="grow" style="color:var(--accent)">${esc(t('markBeaten'))}</span></button></div>`;
  } else h += `<div class="card" style="margin-top:12px"><p class="txt">${esc(t('storyDone'))}</p></div>`;
  // the party, the box and the graveyard
  h += `<h3 class="sh">${esc(t('runParty'))}${tm ? `<b><button class="linkbtn" data-act="link">${esc(t('change'))}</button></b>` : ''}</h3>`;
  if (tm) {
    const cap = nb >= 0 && r.rules.cap ? capOf(nb) : 0;
    h += `<div class="list">${tm.mons.map((mb, i) => `<button class="lrow prow" data-act="mem" data-i="${i}">${spr(mb.pid, 44, mb.shiny)}<span class="grow">${esc(monName(mb.pid))}${pills(typesOf(MON.get(mb.pid)), 'xs')}</span>${cap && mb.lv > cap ? `<span class="nzt nz-dead">${esc(t('aboveCap'))}</span>` : ''}<span class="lvb">Lv. ${mb.lv}</span>${ICON.chev}</button>`).join('')}
      ${tm.mons.length < 6 ? `<button class="lrow" data-act="team"><span class="grow" style="color:var(--accent)">${esc(tm.mons.length ? t('editTeam') : t('noMembers'))}</span>${ICON.chev}</button>` : ''}</div>`;
  } else h += `<div class="list"><button class="lrow" data-act="link"><span class="grow">${esc(t('linkTeam'))}<small>${esc(t('linkTeamSub'))}</small></span>${ICON.chev}</button></div>`;
  if (r.nuz) {
    // each team member stands for one caught Pokémon of its family; the rest is in the box
    const box = alive.slice();
    if (tm) for (const mb of tm.mons) { const k = box.findIndex((m) => famOf(m.p) === famOf(mb.pid)); if (k >= 0) box.splice(k, 1); }
    const cell = (m) => `<button class="mcell" ${m.ei != null ? `data-act="extra" data-e="${m.ei}"` : `data-area="${m.a}"`}>${spr(m.p, 44)}<b>${esc(monName(m.p))}</b><small>${esc(m.k ? t('tag_' + m.k) : areaName(m.a))}</small></button>`;
    h += `<h3 class="sh">${esc(t('runBox'))}<b>${box.length}</b></h3>${box.length ? `<div class="card mgrid">${box.map(cell).join('')}</div>` : `<p class="note">${esc(t('boxEmpty'))}</p>`}`;
    if (dead.length) h += `<h3 class="sh">${esc(t('graveyard'))}<b>${dead.length}</b></h3><div class="card mgrid grave">${dead.map(cell).join('')}</div>`;
  }
  // places: open ones in a Nuzlocke, otherwise the new ones before the next battle
  const reach = reachable(r), story = storyAreas().filter((a) => reach.has(a));
  const caughtFams = new Set(mons.map((m) => famOf(m.p)));
  const list = r.nuz ? story.filter((a) => !r.log[a] || r.log[a].s === 'dupe') : story.filter((a) => areaStory(a)[0] > r.step);
  if (story.length) {
    const shown = st.allPlaces ? list : list.slice(0, 6);
    const prow = (a) => {
      const sp = [...new Set(GD.byArea.get(a).map((e) => e[0]))];
      const top = sp.slice(0, 7);
      return `<button class="lrow arow" data-area="${a}"><span class="grow">${esc(areaName(a))}<span class="minis">${top.map((pid) => (r.nuz && r.rules.dupes && caughtFams.has(famOf(pid)) ? `<span class="dupe">${spr(pid, 34)}</span>` : spr(pid, 34))).join('')}${sp.length > top.length ? `<small>+${sp.length - top.length}</small>` : ''}</span></span>${r.nuz && r.log[a] ? nzTag(r.log[a]) : ''}${ICON.chev}</button>`;
    };
    h += `<h3 class="sh">${esc(r.nuz ? t('openPlaces') : t('newPlaces'))}<b>${r.nuz ? esc(t('openOf', list.length, story.length)) : list.length}</b></h3>`;
    h += list.length ? `<div class="list">${shown.map(prow).join('')}${list.length > shown.length ? `<button class="lrow" data-act="allp"><span class="grow" style="color:var(--accent)">${esc(t('showAllN', list.length))}</span></button>` : ''}</div>` : `<p class="note">${esc(r.nuz ? t('noOpenPlaces') : t('noNewPlaces'))}</p>`;
    if (r.nuz && r.rules.dupes && list.length) h += `<p class="note">${esc(t('dupeNote'))}</p>`;
  }
  // progress so far: badge case and the battles won, with the day when known
  const big = won.filter((i) => MAJOR.has(GD.boss[i].c)).sort((x, y) => (stepOf(x) ?? 0) - (stepOf(y) ?? 0));
  h += `<h3 class="sh">${esc(t('progress'))}<b>${done}/${gyms.length}</b></h3><div class="badges">${gyms.map((i) => `<button data-boss="${i}" class="${isBeaten(i, r) ? 'on' : ''}" aria-label="${esc(bossName(GD.boss[i].n))}${isBeaten(i, r) ? ' ✓' : ''}">${trainerAv(GD.boss[i], 38)}</button>`).join('')}</div>`;
  if (r.rules.all) h += allFightsHtml(r, nf, st);
  else if (big.length) h += `<div class="list" style="margin-top:12px">${big.map((i) => { const b = GD.boss[i], d = r.d[vsKey(b)]; return `<button class="lrow" data-boss="${i}">${trainerAv(b, 36)}<span class="grow">${esc(bossName(b.n))}<small>${esc(bossLoc(b.l) || vsGroupName(vsGroup(b)))}</small></span>${d ? `<span class="rdate">${esc(dayTxt(d))}</span>` : ''}${ICON.chev}</button>`; }).join('')}</div>`;
  // rules
  const sw = (k, title, sub, on) => `<button class="lrow" data-act="rule" data-k="${k}" role="switch" aria-checked="${on}"><span class="grow">${esc(title)}<small>${esc(sub)}</small></span><span class="sw${on ? ' on' : ''}" aria-hidden="true"></span></button>`;
  h += `<h3 class="sh">${esc(t('rules'))}</h3><div class="list">${sw('nuz', t('nuzlocke'), t('nuzSub'), r.nuz)}${r.nuz ? sw('dupes', t('ruleDupes'), t('ruleDupesSub'), r.rules.dupes) + sw('shiny', t('ruleShiny'), t('ruleShinySub'), r.rules.shiny) + sw('gifts', t('ruleGifts'), t('ruleGiftsSub'), r.rules.gifts) : ''}${sw('cap', t('levelCap'), t('ruleCapSub'), r.rules.cap)}${sw('all', t('ruleAll'), t('ruleAllSub'), r.rules.all)}</div>`;
  if (r.nuz) {
    const es = storyAreas().concat([...GD.byArea.keys()].filter((a) => !areaStory(a))).filter((a) => r.log[a]).map((a) => [a, r.log[a]]);
    if (es.length) {
      h += `<div class="list" style="margin-top:12px"><button class="lrow" data-act="alllog" aria-expanded="${!!st.allLog}"><span class="grow">${esc(t('allEnc', es.length))}</span>${ICON.chev}</button>${st.allLog ? es.map(([a, x]) => `<button class="lrow" data-area="${a}">${spr(x.p, 40)}<span class="grow">${esc(monName(x.p))}<small>${esc(areaName(a))}</small></span>${nzTag(x)}${ICON.chev}</button>`).join('') : ''}</div>`;
    }
  }
  h += `<div class="list" style="margin-top:22px"><button class="lrow" data-act="reset"><span class="grow" style="color:#d1373a">${esc(t('resetRun'))}</span></button></div>`;
  v.sc.innerHTML = h;
  const keep = () => { renderInPlace(v); };
  v.acts = {
    beat: (b) => { setBeaten(+b.dataset.b, true); keep(); },
    rule: (b) => { const x = runOf(), k = b.dataset.k; if (k === 'nuz') x.nuz = !x.nuz; else x.rules[k] = !x.rules[k]; saveRun(x); keep(); },
    allp: () => { st.allPlaces = true; keep(); },
    allstory: () => { st.allStory = !st.allStory; keep(); },
    alllog: () => { st.allLog = !st.allLog; keep(); },
    mem: (b) => { const x = runTeam(runOf()); if (x) push(viewMember(x.id, +b.dataset.i)); },
    team: () => { const x = runTeam(runOf()); if (x) push(viewTeam(x.id)); },
    vs: (b) => { const x = runTeam(runOf()); if (!x) return; x.vsKey = vsKey(GD.boss[+b.dataset.b]); delete x.vs; saveTeams(); store.set('teamtab', 'vs'); push(viewTeam(x.id)); },
    link: () => {
      const mine = teams().filter((x) => x.game === G.id), cur = (runTeam(runOf()) || {}).id;
      openSheet(t('linkTeam'), `<div class="list">${mine.map((x) => `<button class="lrow" data-id="${x.id}"><span class="grow">${esc(x.name)}<span class="minis team-minis">${x.mons.map((mb) => spr(mb.pid, 30, mb.shiny)).join('')}</span></span>${x.id === cur ? ICON.check : ''}</button>`).join('')}<button class="lrow" data-id="new"><span class="grow" style="color:var(--accent)">${esc(t('newTeam'))}</span></button></div>`, (e) => {
        const btn = e.target.closest('[data-id]');
        if (!btn) return;
        let id = btn.dataset.id;
        if (id === 'new') {
          const arr = teams();
          const nt = { id: 't' + Date.now().toString(36), name: t('teamName', arr.filter((x) => x.game === G.id).length + 1), game: G.id, mons: [] };
          arr.push(nt);
          saveTeams(arr);
          id = nt.id;
        }
        const x = runOf();
        x.team = id;
        saveRun(x);
        closeSheet();
        keep();
        if (btn.dataset.id === 'new') push(viewTeam(id));
      });
    },
    extra: (b) => {
      const k = +b.dataset.e, x = runOf().extra[k];
      if (!x) return;
      openSheet(monName(x.p), `<p class="note" style="margin:0 var(--gy) 12px var(--gx)">${esc(t('tag_' + x.k))} · ${esc(areaName(x.a))}</p><div class="pad"><div class="seg" style="margin:0 0 14px" role="group">${['caught', 'dead'].map((s2) => `<button data-s="${s2}" class="${x.s === s2 ? 'on' : ''}">${esc(t('nz_' + s2))}</button>`).join('')}</div><button class="btn danger" style="width:100%" data-x="del">${esc(t('nzClear'))}</button></div>`, (e) => {
        const btn = e.target.closest('[data-s],[data-x]');
        if (!btn) return;
        const r2 = runOf();
        if (btn.dataset.x) r2.extra.splice(k, 1);
        else r2.extra[k].s = btn.dataset.s;
        saveRun(r2);
        closeSheet();
        keep();
      });
    },
    reset: () => openSheet(t('resetRun'), `<p class="note" style="margin:0 var(--gy) 14px var(--gx);font-size:15px">${esc(t('resetRunQ', gameName(G)))}</p><div class="pad"><button class="btn danger" style="width:100%" data-x="yes">${esc(t('resetRunYes'))}</button></div>`, (e) => {
      if (!e.target.closest('[data-x]')) return;
      const all = store.get('run', {});
      delete all[G.id];
      store.set('run', all);
      closeSheet();
      keep();
    }),
  };
}

// "All battles": every battle the story makes you fight, in order, then the optional ones after the credits
function allFightsHtml(r, nf, st) {
  const story = storyFights(), post = postFights();
  let h = '';
  if (story.length) {
    const won = story.filter((i) => isBeaten(i, r)).length, at = nf >= 0 ? story.findIndex((i) => stepOf(i) === stepOf(nf)) : story.length;
    const from = st.allStory ? 0 : Math.max(0, Math.min(at, story.length) - 2), to = st.allStory ? story.length : Math.min(story.length, Math.max(from + 6, at + 4));
    const row = (i) => {
      const b = GD.boss[i], ok = isBeaten(i, r), d = r.d[vsKey(b)], cur = nf >= 0 && stepOf(i) === stepOf(nf);
      return `<button class="lrow strow${ok ? ' ok' : ''}${cur ? ' cur' : ''}" data-boss="${i}"><span class="sdot" aria-hidden="true"></span>${trainerAv(b, 36)}<span class="grow">${esc(bossName(b.n))}<small>${esc([bossKind(b), bossLoc(b.l)].filter(Boolean).join(' · '))}</small></span>${ok ? (d ? `<span class="rdate">${esc(dayTxt(d))}</span>` : `<span class="okmark" aria-label="${esc(t('beaten'))}">✓</span>`) : `<span class="slv">Lv. ${capOf(i)}</span>`}${ICON.chev}</button>`;
    };
    h += `<h3 class="sh">${esc(t('storyFights'))}<b>${won}/${story.length}</b></h3><div class="list stline">${story.slice(from, to).map(row).join('')}${to - from < story.length || st.allStory ? `<button class="lrow" data-act="allstory"><span class="grow" style="color:var(--accent)">${esc(st.allStory ? t('showLess') : t('showAllN', story.length))}</span></button>` : ''}</div>`;
  }
  if (post.length) {
    // the League again and gym rematches apart from the special challengers (Red, Cynthia…)
    const again = post.filter((i) => { const b = GD.boss[i]; return b.c === 'rematch' || b.c === 'e4' || b.c === 'champ' || VS_GROUP[b.c] === 'gym' || /rematch/i.test(b.n); });
    const rest = post.filter((i) => !again.includes(i)), won = post.filter((i) => isBeaten(i, r)).length;
    const card = (i) => {
      const b = GD.boss[i], ok = isBeaten(i, r);
      return `<button class="pcard${ok ? ' ok' : ''}" data-boss="${i}">${ok ? `<i class="pok" aria-label="${esc(t('beaten'))}">✓</i>` : ''}${trainerAv(b, 60)}<b>${esc(bossName(b.n).replace(/\s*\((rematch|revanche)\)/i, ''))}</b><small>Lv. ${capOf(i)}${bossLoc(b.l) ? ' · ' + esc(bossLoc(b.l)) : ''}</small></button>`;
    };
    const lane = (title, ids) => (ids.length ? `<div class="plane"><h4>${esc(title)}<span>${ids.filter((i) => isBeaten(i, r)).length}/${ids.length}</span></h4><div class="pscroll">${ids.map(card).join('')}</div></div>` : '');
    h += `<h3 class="sh">${esc(t('postFights'))}<b>${won}/${post.length}</b></h3><div class="postg"><p>${esc(t('postSub'))}</p>${lane(t('postChallengers'), rest)}${lane(t('postAgain'), again)}</div>`;
  }
  return h;
}
