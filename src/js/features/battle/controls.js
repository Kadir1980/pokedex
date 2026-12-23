// after the last line: the trainer comes back, then the result
async function bFinish(v) {
  const st = v.state, id = st.id;
  if (st.outro) { if (st.outro === 'done') bResult(v); return; }
  st.outro = 'playing';
  for (const s of bSpots(st).filter((x) => sideOf(x) === 'p2')) {
    if (!st.out[s] || st.wild || bPic(v, s).classList.contains('out')) continue;
    await bRecallFx(v, s);
    if (st.id !== id) return;
    st.out[s] = '';
  }
  bSync(v);
  const name = st.last.p2.name;
  const say = bSay(v, [st.over === 'win' ? st.sayWon || t(st.wild ? 'frWildBeat' : 'bWonVs', name) : st.over === 'loss' ? t(st.wild ? 'frWildLost' : 'bLostVs', name) : t('bDraw')]);
  if (st.over === 'win' || st.over === 'loss') bSfx(v, st.over === 'win' ? 'win' : 'lose', { wild: st.wild });
  await bTrainerIn(v);
  await say;
  if (st.id !== id) return;
  st.outro = 'done';
  bResult(v);
}
function bResult(v) {
  const st = v.state, el = v.sc.querySelector('.bctl');
  if (st.rc) rcRecord(st);
  if (st.fr) { frRecord(st); if (el) frResult(v, el); return; }
  if (!el) return;
  if (st.over === 'error') { el.innerHTML = `<div class="brow"><button class="btn" data-act="bsetup">${esc(t('battleOther'))}</button></div>`; return; }
  const left = st.snap ? st.snap.p1.team.filter((m) => m && !m.fainted).length : 0;
  const mvp = Object.entries(st.ko).sort((x, y) => y[1] - x[1])[0];
  el.innerHTML = `<div class="bres ${st.over}"><b>${esc(st.over === 'win' ? t('battleWon') : st.over === 'loss' ? t('battleLost') : t('battleTie'))}</b>
    <div class="bresl"><span><b>${st.turn || 0}</b>${esc(t('bTurnsL'))}</span><span><b>${left}/${st.pids.p1.length}</b>${esc(t('bLeftL'))}</span>${mvp ? `<span><b>${esc(spName(MON.get(bPid(st, 'p1', mvp[0])).sid))}</b>${esc(t('bMvp', mvp[1]))}</span>` : ''}</div></div>
    <div class="brow"><button class="btn" data-act="bagain">${esc(st.replay ? t('bReplayAgain') : t('battleAgain'))}</button><button class="btn sec" data-act="bsetup">${esc(t('battleOther'))}</button></div>
    <button class="bmore" data-act="blog">${esc(t('bShowLog'))}</button>`;
  bAnim(v, el.querySelector('.bres'), [{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320);
}
// the moves with type, power, PP and how well they hit the Pokémon in front of you; Mega, Z, Dynamax and Tera as a switch above them
// the one thing you can do when the battle leaves no choice (the second turn of Dig or Solar Beam, recharging after
// Hyper Beam, being locked into Outrage, sending out your last Pokémon): '' otherwise
function autoChoice(req) {
  const mons = req.side.pokemon, healthy = mons.map((p, i) => [p, i]).filter(([p]) => !p.active && !p.condition.endsWith(' fnt'));
  if (req.forceSwitch) {
    // as many Pokémon left as spots to fill (in Doubles the other spot passes)
    if (healthy.length > req.forceSwitch.filter(Boolean).length) return '';
    let j = 0;
    return req.forceSwitch.map((f) => (f && healthy[j] ? `switch ${healthy[j++][1] + 1}` : 'pass')).join(', ');
  }
  if (req.active && req.active.length > 1) return '';
  const a = req.active && req.active[0];
  if (!a || a.canMegaEvo || a.canZMove || a.canDynamax || a.canTerastallize || a.canUltraBurst) return '';
  const usable = a.moves.map((m, i) => [m, i]).filter(([m]) => !m.disabled && m.pp !== 0);
  return usable.length === 1 && a.trapped ? `move ${usable[0][1] + 1}` : '';
}
function bControls(v, wait) {
  const st = v.state, el = v.sc.querySelector('.bctl');
  if (!el) return;
  const req = st.req;
  if (st.replay && !st.over) { el.innerHTML = `<div class="brow"><button class="btn sec" data-act="bsetup">${esc(t('bReplayEnd'))}</button></div>`; return; }
  if (wait || !req || req.wait || st.over) { el.innerHTML = '<div class="bwait"></div>'; return; }
  const auto = autoChoice(req);
  if (auto) {
    el.innerHTML = '<div class="bwait"></div>';
    if (st.autoReq !== req) {
      st.autoReq = req;
      setTimeout(() => { if (st.req === req && st.phase === 'fight' && !st.over && v.el.isConnected) bChoose(v, auto, true); }, 500);
    }
    return;
  }
  if (st.dbl) return bControlsDbl(v, el, req);
  const mons = req.side.pokemon;
  if (req.forceSwitch) {
    bSayNow(v, t('battlePickNext'));
    el.innerHTML = `<div class="list">${mons.map((p, i) => bMonRow(st, p, i)).join('')}</div>`;
    return;
  }
  const a = req.active[0], cur = mons.find((p) => p.active), foe = st.snap && st.snap.p2.active;
  bSayNow(v, t('battleWhat', cur ? spName(MON.get(bPid(st, 'p1', cur.details.split(',')[0])).sid) : ''));
  const canSwitch = !a.trapped && mons.some((p) => !p.active && !p.condition.endsWith(' fnt'));
  el.innerHTML = `${bMoveBtns(st, a, foe, true)}
    <div class="brow"><button class="btn sec" data-act="bswitch"${canSwitch ? '' : ' disabled'}>${esc(t('battleSwitch'))}</button><button class="btn sec" data-act="blog">${esc(t('battleLog'))}</button><button class="btn sec bq" data-act="bquit">${esc(t(st.wild ? 'frRun' : 'battleQuit'))}</button></div>`;
}
// the move buttons of one Pokémon, with Mega, Z, Dynamax or Tera above them when it can (and its side still may)
function bMoveBtns(st, a, foe, gimOk) {
  const foeTypes = foe && foe.types ? foe.types.map(typeIdOf).filter(Boolean) : [];
  const dmaxed = !!a.maxMoves && !a.canDynamax;
  const tera = a.canTerastallize ? typeIdOf(a.canTerastallize) : 0;
  const gim = a.canMegaEvo ? ['mega', t('bMega'), GIMMICK.mega] : a.canUltraBurst ? ['ultra', t('bUltra'), GIMMICK.ultra] : a.canZMove ? ['zmove', t('bZ'), GIMMICK.zmove]
    : a.canDynamax ? ['dynamax', t('bDmax'), GIMMICK.dynamax] : a.canTerastallize ? ['terastallize', t('bTera', tera ? tname(tera) : a.canTerastallize), TCOL[tera] || '#3B8FD9'] : null;
  if (!gim || !gimOk) st.gim = '';
  const btn = (m, i) => {
    const base = moveOf(m.id) || moveOf(m.move);
    let shown = base, off = !!m.disabled || m.pp === 0, alt = '';
    if (st.gim === 'zmove') { const z = a.canZMove && a.canZMove[i]; off = off || !z; if (z) { alt = z.move; shown = moveOf(z.move) || base; } }
    else if ((st.gim === 'dynamax' || dmaxed) && a.maxMoves && a.maxMoves.maxMoves[i]) { alt = a.maxMoves.maxMoves[i].move; shown = moveOf(alt) || base; }
    const hp = /^Hidden Power (\w+)/.exec(m.move);
    const ty = hp ? typeIdOf(hp[1]) : (shown && shown.type) || (base && base.type) || 1;
    const cat = base ? base.cat : 1, name = shown ? moveName(shown.id) : alt || m.move;
    const eff = cat > 1 && foeTypes.length ? bEffHere(st, ty, foeTypes, foe.ability) : 1;
    const tag = eff === 1 ? '' : eff === 0 ? ['none', '0×', t('bEff0')] : eff > 1 ? ['good', `${eff}×`, t('bEff2')] : ['low', eff === 0.25 ? '¼×' : '½×', t('bEffH')];
    const pow = !alt && base && base.power > 1 ? base.power : '';
    return `<button data-act="bmove" data-i="${i + 1}"${off ? ' disabled' : ''} style="${tvars(ty)}"><span class="bmt"><b>${esc(name)}</b>${tag ? `<em class="${tag[0]}" aria-hidden="true">${tag[1]}</em><span class="vh">${esc(tag[2])}</span>` : ''}</span><small>${ICON.cat[cat] || ''}<span>${esc(tname(ty))}${pow ? ` · ${pow}` : ''}</span><span class="pp">${m.maxpp ? `${m.pp}/${m.maxpp}` : ''}</span></small></button>`;
  };
  return `${gim && gimOk ? `<button class="bgim${st.gim ? ' on' : ''}" data-act="bgim" data-g="${gim[0]}" aria-pressed="${!!st.gim}" style="--gc:${gim[2]}"><i aria-hidden="true"></i>${esc(gim[1])}</button>` : ''}<div class="bmoves">${a.moves.map(btn).join('')}</div>`;
}
/* Doubles: one Pokémon after the other, each with its move and target; st.pick holds what is chosen so far */
const B_FOE_TGT = new Set(['normal', 'any', 'adjacentFoe']);
function bSlotFree(req, k) {
  const p = req.side.pokemon[k];
  if (req.forceSwitch) return !!req.forceSwitch[k];
  return !!(req.active[k] && p && !p.condition.endsWith(' fnt') && !p.commanding);
}
// the Pokémon a move of slot k can aim at: [target number for Showdown, spot]
function bTargets(st, k, tg) {
  const sn = st.snap, alive = (s) => { const m = spotMon(sn, s); return m && !m.fainted && m.hp > 0 && st.out[s] && !st.down[s]; };
  if (B_FOE_TGT.has(tg)) return [['p2b', 2], ['p2', 1]].filter(([s]) => alive(s)).map(([s, n]) => [n, s]);
  if (tg === 'adjacentAlly' || tg === 'adjacentAllyOrSelf') { const s = k ? 'p1' : 'p1b'; return alive(s) ? [[-(k ? 1 : 2), s]] : tg === 'adjacentAllyOrSelf' ? [[-(k + 1), k ? 'p1b' : 'p1']] : []; }
  return null; // no target to choose
}
function bControlsDbl(v, el, req) {
  const st = v.state, mons = req.side.pokemon, n = (req.forceSwitch || req.active).length;
  if (!st.pick || st.pick.req !== req) st.pick = { req, k: 0, parts: [], gim: '', used: [], tgt: 0 };
  const pk = st.pick;
  while (pk.k < n && !bSlotFree(req, pk.k)) { pk.parts.push('pass'); pk.k++; }
  if (pk.k >= n) { const c = pk.parts.join(', '); st.pick = null; bChoose(v, c); return; }
  const k = pk.k, me = mons[k], name = spName(MON.get(bPid(st, 'p1', me.details.split(',')[0])).sid);
  const back = pk.parts.some((x) => x !== 'pass') ? `<button class="btn sec" data-act="bback">${esc(t('back'))}</button>` : '';
  if (req.forceSwitch) {
    bSayNow(v, t('bPickFor', name));
    el.innerHTML = `<div class="list">${mons.map((p, i) => bMonRow(st, p, i, pk.used)).join('')}</div>${back ? `<div class="brow">${back}</div>` : ''}`;
    return;
  }
  const a = req.active[k];
  if (pk.tgt) {
    const mv = a.moves[pk.tgt - 1], base = moveOf(mv.id) || moveOf(mv.move), ty = base ? base.type : 1;
    bSayNow(v, t('bTargetQ', base ? moveName(base.id) : mv.move));
    el.innerHTML = `<div class="btgts">${bTargets(st, k, mv.target).map(([num, s]) => {
      const m = spotMon(st.snap, s), pid = bPid(st, s, m.species), foe = sideOf(s) === 'p2';
      const eff = foe && base && base.cat > 1 ? bEff(ty, (m.types || []).map(typeIdOf).filter(Boolean), st.gen, m.ability) : 1;
      const tag = eff === 1 ? '' : eff === 0 ? ['none', '0×'] : eff > 1 ? ['good', `${eff}×`] : ['low', eff === 0.25 ? '¼×' : '½×'];
      return `<button class="btgt${foe ? '' : ' ally'}" data-act="btgt" data-t="${num}">${spr(pid, 44)}<span><b>${esc(spName(MON.get(pid).sid))}</b><small>${esc(foe ? t('bFoeL') : t('bAllyL'))}</small></span>${tag ? `<em class="${tag[0]}">${tag[1]}</em>` : ''}</button>`;
    }).join('')}</div><div class="brow"><button class="btn sec" data-act="btgtx">${esc(t('back'))}</button></div>`;
    return;
  }
  bSayNow(v, t('battleWhat', name));
  const foes = ['p2', 'p2b'].map((s) => spotMon(st.snap, s)).filter((m) => m && !m.fainted && m.hp > 0);
  const canSwitch = !a.trapped && mons.some((p, i) => !p.active && !p.condition.endsWith(' fnt') && !pk.used.includes(i + 1));
  el.innerHTML = `${bMoveBtns(st, a, foes.length === 1 ? foes[0] : null, !pk.gim)}
    <div class="brow">${back}<button class="btn sec" data-act="bswitch"${canSwitch ? '' : ' disabled'}>${esc(t('battleSwitch'))}</button><button class="btn sec" data-act="blog">${esc(t('battleLog'))}</button><button class="btn sec bq" data-act="bquit">${esc(t('battleQuit'))}</button></div>`;
}
// one part of the Doubles choice is made: on to the next Pokémon
function bPickPart(v, part) {
  const st = v.state, pk = st.pick;
  if (!pk) return;
  if (st.gim && /^move /.test(part)) { part += ' ' + st.gim; pk.gim = st.gim; }
  st.gim = '';
  pk.parts.push(part);
  pk.tgt = 0;
  pk.k++;
  sndInit();
  sfx('tap');
  bControls(v);
}
function bPickMove(v, i) {
  const st = v.state, pk = st.pick, a = pk && pk.req.active[pk.k];
  if (!a) return;
  const mv = a.moves[i - 1], z = st.gim === 'zmove' && a.canZMove && a.canZMove[i - 1], mx = (st.gim === 'dynamax' || (a.maxMoves && !a.canDynamax)) && a.maxMoves && a.maxMoves.maxMoves[i - 1];
  const tg = (z && z.target) || (mx && mx.target) || mv.target, ts = bTargets(st, pk.k, tg);
  if (ts && ts.length > 1 && B_FOE_TGT.has(tg)) { pk.tgt = i; sndInit(); sfx('tap'); bControls(v); return; }
  bPickPart(v, `move ${i}${ts && ts.length ? ' ' + ts[0][0] : ''}`);
}
function bMonRow(st, p, i, used) {
  const fnt = p.condition.endsWith(' fnt'), [hp, mx] = p.condition.split(' ')[0].split('/').map(Number), stt = BST[p.condition.split(' ')[1]];
  const pid = bPid(st, 'p1', p.details.split(',')[0]), lv = (p.details.match(/, L(\d+)/) || [])[1] || 100, pct = fnt ? 0 : Math.round(((hp || 0) / (mx || hp || 1)) * 100);
  return `<button class="lrow bmon" data-act="bsw" data-i="${i + 1}"${fnt || p.active || (used && used.includes(i + 1)) ? ' disabled' : ''}>${spr(pid, 44)}<span class="grow"><span class="bmn">${esc(spName(MON.get(pid).sid))}<small>Lv. ${lv}</small>${stt ? `<em style="background:${stt[1]}">${stt[0]}</em>` : ''}</span><span class="bhp sm"><i style="width:${pct}%;background:${hpCol(pct)}"></i></span><small>${fnt ? esc(t('battleFainted')) : p.active ? esc(t('battleActive')) : `${hp}/${mx} ${esc(t('bHp'))}`}</small></span>${pills(typesOf(MON.get(pid)), 'xs')}</button>`;
}
function bChoose(v, choice, auto) {
  const st = v.state;
  if (!auto) { sndInit(); sfx('tap'); }
  st.req = null;
  st.gim = '';
  bControls(v, true);
  battleEngine().send({ t: 'choose', id: st.id, choice });
}
function bLogSheet(v) {
  const st = v.state, foe = st.last.p2.name + ' ';
  openSheet(t('battleLog'), `<div class="blog">${st.log.map((x) => (typeof x === 'string' ? `<p class="${/^\(.*\)$|^\[.*\]$/.test(x) ? 'sm' : ''}${x.startsWith('The opposing ') || x.startsWith(foe) || x.startsWith('[The opposing ') ? ' them' : ''}">${esc(x)}</p>` : `<h5>${esc(t('battleTurn', x.turn))}</h5>`)).join('')}</div>`, null, (body) => { body.scrollTop = body.scrollHeight; });
}
// what is known about a Pokémon on the field: types, changes, revealed ability and item, moves seen
function bInfoSheet(v, side) {
  const st = v.state, mon = spotMon(st.snap, side);
  if (!mon || !st.out[side]) return;
  const pid = bPid(st, side, mon.species), m = MON.get(pid), rows = [], req = st.req || st.lastReq, mine = sideOf(side) === 'p1';
  const own = mine && req && (st.dbl ? req.side.pokemon[spotIx(side)] : req.side.pokemon.find((p) => p.active));
  rows.push([t('bHp'), mine ? `${mon.hp}/${mon.maxhp}` : pct(Math.round((mon.hp / (mon.maxhp || 1)) * 100))]);
  if (own) rows.push([t('bStats'), BSTAT.slice(1).map((k) => `${boostLabel(k)} ${own.stats[k]}`).join(' · ')]);
  const ab = own ? own.ability || own.baseAbility : mon.ability, it = own ? own.item : mon.item;
  if (ab) rows.push([t('ability'), abilShown(ab)]);
  if (it) rows.push([t('item'), itemShown(it)]);
  const boosts = Object.entries(mon.boosts || {}).filter(([, x]) => x);
  if (boosts.length) rows.push([t('bBoosts'), boosts.map(([k, x]) => `${boostLabel(k)} ${x > 0 ? '+' : '−'}${Math.abs(x)}`).join(' · ')]);
  if ((mon.vol || []).length) rows.push([t('bEffects'), mon.vol.map((x) => t('bVol_' + x)).join(' · ')]);
  const mv = [...new Set(own ? own.moves : mon.moves)];
  rows.push([mine ? t('bMoves') : t('bSeen'), mv.length ? mv.map((id) => { const x = moveOf(id); return x ? moveName(x.id) : id; }).join(', ') : '—']);
  const ty = mon.tera ? typeIdOf(mon.tera) : 0;
  openSheet(monName(pid), `<div class="pad bip">${pills(ty ? [ty] : (st.fr && mine && frBattleTypes(pid, mon.level)) || (mon.types || []).map(typeIdOf).filter(Boolean), 'sm')}${ty ? `<span class="btera">${esc(t('bTeraOn'))}</span>` : ''}</div><div class="list">${rows.map(([k, x]) => `<div class="lrow"><span class="grow">${esc(k)}<small>${esc(x)}</small></span></div>`).join('')}</div>
    <div class="pad"><button class="btn sec bdex" data-pid="${pid}">${esc(t('quizOpen'))}</button></div>`, (e) => { const b = e.target.closest('[data-pid]'); if (b) { closeSheet(); push(viewMon(+b.dataset.pid)); } });
}
// in the hall of the Normal type everything hits the same
const bEffHere = (st, ty, types, abil) => { const e = bEff(ty, types, st.gen, abil); return st.last && st.last.arena === 'normal' && e ? 1 : e; };
function renderFight(v) {
  const st = v.state;
  v.el.classList.add('bfight');
  v.title(st.last ? st.last.p2.name : t('battle'));
  const info = (s) => `<button class="binfo off${s.length > 2 ? ' b2' : ''}" data-act="binfo" data-s="${s}" aria-hidden="true" tabindex="-1" aria-label="${esc(t('bInfo'))}">${bBoxHtml()}</button>`;
  const spot = (s) => `<div class="bspot"><div class="bpic out" data-s="${s}"></div></div>`;
  // Doubles: the opponent's two face yours, so their first spot is on the right
  const foeRow = st.dbl ? `<div class="binfos">${info('p2')}${info('p2b')}</div><div class="bspots">${spot('p2b')}${spot('p2')}</div>` : `${info('p2')}${spot('p2')}`;
  const meRow = st.dbl ? `<div class="bspots">${spot('p1')}${spot('p1b')}</div><div class="binfos">${info('p1')}${info('p1b')}</div>` : `${spot('p1')}${info('p1')}`;
  v.sc.innerHTML = `<div class="bt"><div class="bfield bw${st.dbl ? ' dbl' : ''}" data-w=""" style="--bg:url(${vq('img/battle-bg.webp')});--plat:url(${vq('img/battle-platform.webp')})"><div class="bwx" aria-hidden="true"></div><div class="bground p2" aria-hidden="true"></div><div class="bground p1" aria-hidden="true"></div>
      <div class="bfoe">${foeRow}</div>
      <div class="bme">${meRow}</div></div>
    <div class="btext" aria-live="polite"><p>${esc(t('battleLoading'))}</p><div class="bside"><span class="bturn"></span><span class="bbtns"><button class="bsnd" data-act="bsnd" aria-pressed="${sndOn()}" aria-label="${esc(t('bSoundBtn'))}">${sndOn() ? SPK_ON : SPK_OFF}</button><button class="bspeed${st.fast ? ' on' : ''}" data-act="bspeed" aria-pressed="${!!st.fast}" aria-label="${esc(t('bSpeed'))}"><svg viewBox="0 0 24 16" aria-hidden="true"><path d="M2 2.5v11l8.5-5.5zM12.5 2.5v11L21 8z" fill="currentColor"/></svg></button></span></div></div>
    <div class="bctl"></div></div>`;
  // coming back to a running battle: show what is on the field now
  for (const side of bSpots(st)) {
    const mon = spotMon(st.snap, side);
    if (st.out[side] && mon && !st.down[side]) { const pic = bPic(v, side), pid = bPid(st, side, mon.species); bSprite(v, side, pid); pic.classList.remove('out'); pic.classList.toggle('tera', !!mon.tera); }
  }
  st.hpShown = {};
  bSync(v);
  fieldDraw(v);
  if (st.snap) bWeather(v, st.snap.weather, true);
  if (st.over && st.outro === 'done') { const el = bTrainerEl(v); if (el) el.hidden = false; }
  if (!st.playing) { if (st.over) bFinish(v); else bControls(v, !st.req); }
  v.acts = {
    bmove: (x) => (st.dbl ? bPickMove(v, +x.dataset.i) : bChoose(v, `move ${x.dataset.i}${st.gim ? ' ' + st.gim : ''}`)),
    bsw: (x) => { closeSheet(); if (st.dbl) { st.pick.used.push(+x.dataset.i); bPickPart(v, `switch ${x.dataset.i}`); } else bChoose(v, `switch ${x.dataset.i}`); },
    btgt: (x) => bPickPart(v, `move ${st.pick.tgt} ${x.dataset.t}`),
    btgtx: () => { st.pick.tgt = 0; bControls(v); },
    bback: () => { st.pick = null; st.gim = ''; bControls(v); },
    bgim: () => { st.gim = st.gim ? '' : v.sc.querySelector('.bgim').dataset.g; sndInit(); sfx('toggle', { on: !!st.gim }); bControls(v); },
    bsnd: (x) => {
      const on = !sndOn();
      store.set('bsound', on);
      if (on) { sndInit(); sfx('toggle', { on: true }); }
      x.setAttribute('aria-pressed', on);
      x.innerHTML = on ? SPK_ON : SPK_OFF;
    },
    binfo: (x) => bInfoSheet(v, x.dataset.s),
    bspeed: (x) => { st.fast = !st.fast; store.set('bfast', st.fast); x.classList.toggle('on', st.fast); x.setAttribute('aria-pressed', st.fast); },
    bswitch: () => {
      const req = st.req;
      if (!req) return;
      openSheet(t('battleSwitch'), `<div class="list">${req.side.pokemon.map((p, i) => bMonRow(st, p, i, st.dbl && st.pick ? st.pick.used : null)).join('')}</div>`, (e) => {
        const b = e.target.closest('[data-i]');
        if (!b || b.disabled) return;
        closeSheet();
        if (st.dbl && st.pick) { st.pick.used.push(+b.dataset.i); bPickPart(v, `switch ${b.dataset.i}`); } else bChoose(v, `switch ${b.dataset.i}`);
      });
    },
    blog: () => bLogSheet(v),
    bquit: () => openSheet(t('battleQuit'), `<p class="note bnote">${esc(t('bQuitSub'))}</p><div class="pad"><button class="btn danger" style="width:100%" data-x="1">${esc(t('battleQuitYes'))}</button></div>`, (e) => {
      if (!e.target.closest('[data-x]')) return;
      closeSheet();
      st.req = null;
      bControls(v, true);
      battleEngine().send({ t: 'forfeit', id: st.id });
    }),
    bagain: () => (st.replay ? startFight(v, st.replay, st.last) : startFight(v)),
    bsetup: () => { battleStop(v); st.phase = 'setup'; v.render(); v.sc.scrollTop = 0; },
  };
  // a tap on the field or the text shows the next message right away
  const skip = (e) => { if (!e.target.closest('.binfo,.bspeed,.bsnd') && st.skip) st.skip(); };
  v.sc.querySelector('.bfield').addEventListener('click', skip);
  v.sc.querySelector('.btext').addEventListener('click', skip);
}

