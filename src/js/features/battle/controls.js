// where the fight takes place, from the trainer and the place: gyms in the leader's type colour, the
// League in purple and gold, and outside a route, forest, cave, beach, snowfield, desert, volcano or city
function bScene(b) {
  if (!b) return ['route', 0];
  const l = String(b.l || '').toLowerCase(), ty = +b.t || 0;
  if (b.c === 'e4' || b.c === 'champ' || /league|plateau|elite/.test(l)) return ['league', ty];
  if (b.c === 'gym' || /\bgym\b|stadium|arena|dojo|battle (tower|tree|maison|frontier|subway)/.test(l)) return ['gym', ty];
  if (/volcan|lava|chimney|magma|stark mountain|blaze/.test(l)) return ['volcano', ty];
  if (/snow|\bice\b|icy|frost|glacier|freez|winter|tundra|lanakila|snowpoint|glaseado|circhester|spikemuth/.test(l)) return ['snow', ty];
  if (/cave|tunnel|cavern|grotto|\bmt\.? |mount |mountain|chasm|ruins|catacomb|underground|\bmine\b|victory road|seafloor|depths|crater|hollow/.test(l)) return ['cave', ty];
  if (/desert|sand|dune|asado|wasteland|badlands/.test(l)) return ['desert', ty];
  if (/sea\b|ocean|beach|coast|island|lake|\bbay\b|harbou?r|port|shore|river|marsh|swamp|wetland|isle|cove|pier|canal/.test(l)) return ['beach', ty];
  if (/forest|wood|jungle|grove|garden|park|meadow|orchard/.test(l)) return ['forest', ty];
  if (/city|town|tower|building|hq|hideout|base|lab\b|hall|academy|school|plaza|mansion|corp|company|ship|warehouse|station|street|district|village/.test(l)) return ['city', ty];
  return ['route', ty];
}
// after the last line: the trainer comes back, then the result
async function bFinish(v) {
  const st = v.state, id = st.id;
  if (st.outro) { if (st.outro === 'done') bResult(v); return; }
  st.outro = 'playing';
  if (st.out.p2 && !bPic(v, 'p2').classList.contains('out')) {
    await bRecallFx(v, 'p2');
    if (st.id !== id) return;
    st.out.p2 = '';
  }
  bSync(v);
  const name = st.last.p2.name;
  const say = bSay(v, [st.over === 'win' ? t('bWonVs', name) : st.over === 'loss' ? t('bLostVs', name) : t('bDraw')]);
  if (st.over === 'win' || st.over === 'loss') bSfx(v, st.over === 'win' ? 'win' : 'lose');
  await bTrainerIn(v);
  await say;
  if (st.id !== id) return;
  st.outro = 'done';
  bResult(v);
}
function bResult(v) {
  const st = v.state, el = v.sc.querySelector('.bctl');
  if (!el) return;
  if (st.over === 'error') { el.innerHTML = `<div class="brow"><button class="btn" data-act="bsetup">${esc(t('battleOther'))}</button></div>`; return; }
  const left = st.snap ? st.snap.p1.team.filter((m) => m && !m.fainted).length : 0;
  const mvp = Object.entries(st.ko).sort((x, y) => y[1] - x[1])[0];
  el.innerHTML = `<div class="bres ${st.over}"><b>${esc(st.over === 'win' ? t('battleWon') : st.over === 'loss' ? t('battleLost') : t('battleTie'))}</b>
    <div class="bresl"><span><b>${st.turn || 0}</b>${esc(t('bTurnsL'))}</span><span><b>${left}/${st.pids.p1.length}</b>${esc(t('bLeftL'))}</span>${mvp ? `<span><b>${esc(spName(MON.get(bPid(st, 'p1', mvp[0])).sid))}</b>${esc(t('bMvp', mvp[1]))}</span>` : ''}</div></div>
    <div class="brow"><button class="btn" data-act="bagain">${esc(t('battleAgain'))}</button><button class="btn sec" data-act="bsetup">${esc(t('battleOther'))}</button></div>
    <button class="bmore" data-act="blog">${esc(t('bShowLog'))}</button>`;
  bAnim(v, el.querySelector('.bres'), [{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320);
}
// the moves with type, power, PP and how well they hit the Pokémon in front of you; Mega, Z, Dynamax and Tera as a switch above them
// the one thing you can do when the battle leaves no choice (the second turn of Dig or Solar Beam, recharging after
// Hyper Beam, being locked into Outrage, sending out your last Pokémon): '' otherwise
function autoChoice(req) {
  const mons = req.side.pokemon, healthy = mons.map((p, i) => [p, i]).filter(([p]) => !p.active && !p.condition.endsWith(' fnt'));
  if (req.forceSwitch) return healthy.length === 1 ? `switch ${healthy[0][1] + 1}` : '';
  const a = req.active && req.active[0];
  if (!a || a.canMegaEvo || a.canZMove || a.canDynamax || a.canTerastallize || a.canUltraBurst) return '';
  const usable = a.moves.map((m, i) => [m, i]).filter(([m]) => !m.disabled && m.pp !== 0);
  return usable.length === 1 && a.trapped ? `move ${usable[0][1] + 1}` : '';
}
function bControls(v, wait) {
  const st = v.state, el = v.sc.querySelector('.bctl');
  if (!el) return;
  const req = st.req;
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
  const mons = req.side.pokemon;
  if (req.forceSwitch) {
    bSayNow(v, t('battlePickNext'));
    el.innerHTML = `<div class="list">${mons.map((p, i) => bMonRow(st, p, i)).join('')}</div>`;
    return;
  }
  const a = req.active[0], cur = mons.find((p) => p.active), foe = st.snap && st.snap.p2.active;
  bSayNow(v, t('battleWhat', cur ? spName(MON.get(bPid(st, 'p1', cur.details.split(',')[0])).sid) : ''));
  const foeTypes = foe && foe.types ? foe.types.map(typeIdOf).filter(Boolean) : [];
  const dmaxed = !!a.maxMoves && !a.canDynamax;
  const tera = a.canTerastallize ? typeIdOf(a.canTerastallize) : 0;
  const gim = a.canMegaEvo ? ['mega', t('bMega'), GIMMICK.mega] : a.canUltraBurst ? ['ultra', t('bUltra'), GIMMICK.ultra] : a.canZMove ? ['zmove', t('bZ'), GIMMICK.zmove]
    : a.canDynamax ? ['dynamax', t('bDmax'), GIMMICK.dynamax] : a.canTerastallize ? ['terastallize', t('bTera', tera ? tname(tera) : a.canTerastallize), TCOL[tera] || '#3B8FD9'] : null;
  if (!gim) st.gim = '';
  const btn = (m, i) => {
    const base = moveOf(m.id) || moveOf(m.move);
    let shown = base, off = !!m.disabled || m.pp === 0, alt = '';
    if (st.gim === 'zmove') { const z = a.canZMove && a.canZMove[i]; off = off || !z; if (z) { alt = z.move; shown = moveOf(z.move) || base; } }
    else if ((st.gim === 'dynamax' || dmaxed) && a.maxMoves && a.maxMoves.maxMoves[i]) { alt = a.maxMoves.maxMoves[i].move; shown = moveOf(alt) || base; }
    const hp = /^Hidden Power (\w+)/.exec(m.move);
    const ty = hp ? typeIdOf(hp[1]) : (shown && shown.type) || (base && base.type) || 1;
    const cat = base ? base.cat : 1, name = shown ? moveName(shown.id) : alt || m.move;
    const eff = cat > 1 && foeTypes.length ? bEff(ty, foeTypes, st.gen, foe.ability) : 1;
    const tag = eff === 1 ? '' : eff === 0 ? ['none', '0×', t('bEff0')] : eff > 1 ? ['good', `${eff}×`, t('bEff2')] : ['low', eff === 0.25 ? '¼×' : '½×', t('bEffH')];
    const pow = !alt && base && base.power > 1 ? base.power : '';
    return `<button data-act="bmove" data-i="${i + 1}"${off ? ' disabled' : ''} style="${tvars(ty)}"><span class="bmt"><b>${esc(name)}</b>${tag ? `<em class="${tag[0]}" aria-hidden="true">${tag[1]}</em><span class="vh">${esc(tag[2])}</span>` : ''}</span><small>${ICON.cat[cat] || ''}<span>${esc(tname(ty))}${pow ? ` · ${pow}` : ''}</span><span class="pp">${m.maxpp ? `${m.pp}/${m.maxpp}` : ''}</span></small></button>`;
  };
  const canSwitch = !a.trapped && mons.some((p) => !p.active && !p.condition.endsWith(' fnt'));
  el.innerHTML = `${gim ? `<button class="bgim${st.gim ? ' on' : ''}" data-act="bgim" data-g="${gim[0]}" aria-pressed="${!!st.gim}" style="--gc:${gim[2]}"><i aria-hidden="true"></i>${esc(gim[1])}</button>` : ''}<div class="bmoves">${a.moves.map(btn).join('')}</div>
    <div class="brow"><button class="btn sec" data-act="bswitch"${canSwitch ? '' : ' disabled'}>${esc(t('battleSwitch'))}</button><button class="btn sec" data-act="blog">${esc(t('battleLog'))}</button><button class="btn sec bq" data-act="bquit">${esc(t('battleQuit'))}</button></div>`;
}
function bMonRow(st, p, i) {
  const fnt = p.condition.endsWith(' fnt'), [hp, mx] = p.condition.split(' ')[0].split('/').map(Number), stt = BST[p.condition.split(' ')[1]];
  const pid = bPid(st, 'p1', p.details.split(',')[0]), lv = (p.details.match(/, L(\d+)/) || [])[1] || 100, pct = fnt ? 0 : Math.round(((hp || 0) / (mx || hp || 1)) * 100);
  return `<button class="lrow bmon" data-act="bsw" data-i="${i + 1}"${fnt || p.active ? ' disabled' : ''}>${spr(pid, 44)}<span class="grow"><span class="bmn">${esc(spName(MON.get(pid).sid))}<small>Lv. ${lv}</small>${stt ? `<em style="background:${stt[1]}">${stt[0]}</em>` : ''}</span><span class="bhp sm"><i style="width:${pct}%;background:${hpCol(pct)}"></i></span><small>${fnt ? esc(t('battleFainted')) : p.active ? esc(t('battleActive')) : `${hp}/${mx} ${esc(t('bHp'))}`}</small></span>${pills(typesOf(MON.get(pid)), 'xs')}</button>`;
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
  const st = v.state, mon = st.snap && st.snap[side].active;
  if (!mon || !st.out[side]) return;
  const pid = bPid(st, side, mon.species), m = MON.get(pid), rows = [], req = st.req || st.lastReq;
  const own = side === 'p1' && req && req.side.pokemon.find((p) => p.active);
  rows.push([t('bHp'), side === 'p1' ? `${mon.hp}/${mon.maxhp}` : pct(Math.round((mon.hp / (mon.maxhp || 1)) * 100))]);
  if (own) rows.push([t('bStats'), BSTAT.slice(1).map((k) => `${BOOST_LABEL[k]} ${own.stats[k]}`).join(' · ')]);
  const ab = own ? own.ability || own.baseAbility : mon.ability, it = own ? own.item : mon.item;
  if (ab) rows.push([t('ability'), abilShown(ab)]);
  if (it) rows.push([t('item'), itemShown(it)]);
  const boosts = Object.entries(mon.boosts || {}).filter(([, x]) => x);
  if (boosts.length) rows.push([t('bBoosts'), boosts.map(([k, x]) => `${BOOST_LABEL[k] || k} ${x > 0 ? '+' : '−'}${Math.abs(x)}`).join(' · ')]);
  if ((mon.vol || []).length) rows.push([t('bEffects'), mon.vol.map((x) => t('bVol_' + x)).join(' · ')]);
  const mv = [...new Set(own ? own.moves : mon.moves)];
  rows.push([side === 'p1' ? t('bMoves') : t('bSeen'), mv.length ? mv.map((id) => { const x = moveOf(id); return x ? moveName(x.id) : id; }).join(', ') : '—']);
  const ty = mon.tera ? typeIdOf(mon.tera) : 0;
  openSheet(monName(pid), `<div class="pad bip">${pills(ty ? [ty] : (mon.types || []).map(typeIdOf).filter(Boolean), 'sm')}${ty ? `<span class="btera">${esc(t('bTeraOn'))}</span>` : ''}</div><div class="list">${rows.map(([k, x]) => `<div class="lrow"><span class="grow">${esc(k)}<small>${esc(x)}</small></span></div>`).join('')}</div>
    <div class="pad"><button class="btn sec bdex" data-pid="${pid}">${esc(t('quizOpen'))}</button></div>`, (e) => { const b = e.target.closest('[data-pid]'); if (b) { closeSheet(); push(viewMon(+b.dataset.pid)); } });
}
function renderFight(v) {
  const st = v.state;
  v.el.classList.add('bfight');
  v.title(st.last ? st.last.p2.name : t('battle'));
  const [scene, acc] = bScene(st.foeB);
  v.sc.innerHTML = `<div class="bt"><div class="bfield" data-w="" data-scene="${scene}" style="--acc:${TCOL[acc] || '#8A8F98'}"><div class="bwx" aria-hidden="true"></div>
      <div class="bfoe"><button class="binfo off" data-act="binfo" data-s="p2" aria-hidden="true" tabindex="-1" aria-label="${esc(t('bInfo'))}">${bBoxHtml()}</button><div class="bspot"><div class="bpic out"></div></div></div>
      <div class="bme"><div class="bspot"><div class="bpic out"></div></div><button class="binfo off" data-act="binfo" data-s="p1" aria-hidden="true" tabindex="-1" aria-label="${esc(t('bInfo'))}">${bBoxHtml()}</button></div></div>
    <div class="btext" aria-live="polite"><p>${esc(t('battleLoading'))}</p><div class="bside"><span class="bturn"></span><span class="bbtns"><button class="bsnd" data-act="bsnd" aria-pressed="${sndOn()}" aria-label="${esc(t('bSoundBtn'))}">${sndOn() ? SPK_ON : SPK_OFF}</button><button class="bspeed${st.fast ? ' on' : ''}" data-act="bspeed" aria-pressed="${!!st.fast}" aria-label="${esc(t('bSpeed'))}"><svg viewBox="0 0 24 16" aria-hidden="true"><path d="M2 2.5v11l8.5-5.5zM12.5 2.5v11L21 8z" fill="currentColor"/></svg></button></span></div></div>
    <div class="bctl"></div></div>`;
  // coming back to a running battle: show what is on the field now
  for (const side of ['p1', 'p2']) {
    const mon = st.snap && st.snap[side].active;
    if (st.out[side] && mon && !st.down[side]) { const pic = bPic(v, side), pid = bPid(st, side, mon.species); bSprite(v, side, pid); pic.classList.remove('out'); pic.classList.toggle('tera', !!mon.tera); }
  }
  st.hpShown = {};
  bSync(v);
  if (st.snap) bWeather(v, st.snap.weather, true);
  if (st.over && st.outro === 'done') { const el = bTrainerEl(v); if (el) el.hidden = false; }
  if (!st.playing) { if (st.over) bFinish(v); else bControls(v, !st.req); }
  v.acts = {
    bmove: (x) => bChoose(v, `move ${x.dataset.i}${st.gim ? ' ' + st.gim : ''}`),
    bsw: (x) => { closeSheet(); bChoose(v, `switch ${x.dataset.i}`); },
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
      openSheet(t('battleSwitch'), `<div class="list">${req.side.pokemon.map((p, i) => bMonRow(st, p, i)).join('')}</div>`, (e) => {
        const b = e.target.closest('[data-i]');
        if (!b || b.disabled) return;
        closeSheet();
        bChoose(v, `switch ${b.dataset.i}`);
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
    bagain: () => startFight(v),
    bsetup: () => { battleStop(v); st.phase = 'setup'; v.render(); v.sc.scrollTop = 0; },
  };
  // a tap on the field or the text shows the next message right away
  const skip = (e) => { if (!e.target.closest('.binfo,.bspeed,.bsnd') && st.skip) st.skip(); };
  v.sc.querySelector('.bfield').addEventListener('click', skip);
  v.sc.querySelector('.btext').addEventListener('click', skip);
}

