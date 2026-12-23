// the boxes with name, level, HP and changes; the HP number counts while the bar drains
const bBoxHtml = () => '<div class="bbox"><div class="bnm"><b></b><span class="lv"></span><em class="st" hidden></em><em class="tera" hidden></em></div><div class="bhp"><i></i></div><div class="bmeta"><span class="bballs"></span><span class="hpt"></span></div><div class="bboost"></div></div>';
const hpCol = (p) => (p > 50 ? 'var(--good)' : p > 20 ? '#E8A21B' : 'var(--bad)');
function bSync(v) {
  const st = v.state, sn = st.snap;
  if (!sn) return;
  for (const side of bSpots(st)) {
    const btn = v.sc.querySelector(`.binfo[data-s="${side}"]`), mon = spotMon(sn, side), own = sideOf(side) === 'p1';
    if (!btn) continue;
    const show = !!(st.out[side] && mon && !st.down[side]), box = btn.firstElementChild;
    if (!show) { btn.classList.add('off'); btn.setAttribute('aria-hidden', 'true'); btn.tabIndex = -1; continue; }
    if (btn.classList.contains('off')) {
      btn.classList.remove('off');
      btn.removeAttribute('aria-hidden');
      btn.tabIndex = 0;
      bAnim(v, box, [{ transform: `translateX(${own ? 24 : -24}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 280, { easing: 'ease-out' });
    }
    const pid = bPid(st, side, mon.species), pct = Math.max(0, Math.min(100, (mon.hp / (mon.maxhp || 1)) * 100));
    box.querySelector('b').textContent = spName(MON.get(pid).sid);
    box.querySelector('.lv').textContent = `Lv. ${mon.level}`;
    const s = BST[mon.status], em = box.querySelector('.st');
    if (s) {
      if (em.hidden || em.textContent !== s[0]) { em.textContent = s[0]; em.style.background = s[1]; em.hidden = false; bAnim(v, em, [{ transform: 'scale(1.7)' }, { transform: 'none' }], 320); }
    } else em.hidden = true;
    const te = box.querySelector('.tera'), ty = mon.tera ? typeIdOf(mon.tera) : 0;
    if (ty) { te.textContent = tname(ty); te.style.background = TCOL[ty]; te.hidden = false; } else te.hidden = true;
    const bar = box.querySelector('.bhp i');
    bar.style.width = pct + '%';
    bar.style.background = hpCol(pct);
    const team = sn[sideOf(side)].team, total = Math.max(sn[sideOf(side)].total || 0, team.length);
    box.querySelector('.bballs').innerHTML = Array.from({ length: total }, (_, i) => `<i class="${team[i] && team[i].fainted ? 'out' : team[i] && team[i].status ? 'st' : 'on'}"></i>`).join('');
    bCount(v, box.querySelector('.hpt'), side, own ? mon.hp : Math.round(pct), own ? mon.maxhp : 0);
    box.querySelector('.bboost').innerHTML = Object.entries(mon.boosts || {}).filter(([, x]) => x).map(([k, x]) => `<span class="${x > 0 ? 'up' : 'down'}">${esc(boostLabel(k))} ${x > 0 ? '+' : '−'}${Math.abs(x)}</span>`).join('') + (mon.vol || []).filter((x) => x !== 'dynamax').map((x) => `<span class="vol">${esc(t('bVol_' + x))}</span>`).join('');
    bPic(v, side).classList.toggle('dmax', (mon.vol || []).includes('dynamax'));
    // the doll also stays after Baton Pass and comes back when a running fight is drawn again
    if (!st.down[side]) fieldSub(v, side, (mon.vol || []).includes('substitute'));
  }
  const chip = v.sc.querySelector('.bturn');
  if (chip) { chip.textContent = [st.replay ? t('bReplay') : '', st.turn ? t('battleTurn', st.turn) : ''].filter(Boolean).join(' · '); }
}
function bCount(v, el, side, to, max) {
  const st = v.state, from = st.hpShown[side] == null ? to : st.hpShown[side];
  st.hpShown[side] = to;
  const fmt = (x) => (max ? `${x}/${max}` : pct(x));
  if (from === to || !motionOK()) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), dur = 600 * (st.fast ? 0.6 : 1);
  const tick = (now) => {
    const k = Math.min(1, (now - t0) / dur);
    el.textContent = fmt(Math.round(from + (to - from) * k));
    if (k < 1 && el.isConnected && st.hpShown[side] === to) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
// replay: the input log of a simulated battle, played back on the field with nothing to choose
function startFight(v, replay, simMsg) {
  const st = v.state, msg = replay ? simMsg : battleMsg(v);
  if (!msg) return;
  sndInit();
  battleStop(v);
  const id = 'b' + Date.now();
  Object.assign(st, { phase: 'fight', id, queue: [], log: [], req: null, lastReq: null, snap: null, over: '', outro: '', playing: false, gim: '', turn: 0, ko: {}, saw: null, tw: null, mover: '', hitter: '', hit: {}, after: [], wx: '', out: {}, down: {}, hpShown: {}, field: null, names: null, lead: false, last: msg, replay: replay || null, dbl: /doubles/.test(msg.format), pick: null, gen: +((msg.format.match(/^gen(\d+)/) || [0, 9])[1]), fast: !!store.get('bfast', false) });
  st.pids = { p1: msg.p1.team.map((x) => x.pid), p2: msg.p2.team.map((x) => x.pid) };
  st.off = battleEngine().on((m) => {
    if (m.id !== st.id) return;
    if (m.t === 'started') { st.names = { p1: m.p1.map(bid), p2: m.p2.map(bid) }; bPreload(v, [...m.p1.map((n) => ['p1', pidOfForme(n)]), ...m.p2.map((n) => ['p2', pidOfForme(n)])].filter((x) => x[1])); return; }
    if (m.t === 'error') {
      st.over = 'error';
      st.outro = 'done';
      st.queue.length = 0;
      bSayNow(v, t('bFailed'));
      if (!st.playing) bResult(v);
      return;
    }
    if (m.t !== 'log') return;
    if (m.end) st.end = m.end; // HP left at the end, for the Battle Frontier
    const items = m.items;
    if (st.fr) frSaw(st, items);
    // like the games, the opponent sends out first
    if (!st.lead) {
      const sw = (p) => items.map((x, i) => (x.k === 'switch' && String(x.a[0]).startsWith(p) ? i : -1)).filter((i) => i >= 0);
      const i1 = sw('p1'), i2 = sw('p2');
      if (i1.length && i2.length) {
        st.lead = true;
        if (i2[0] > i1[0]) {
          // the opponent's Pokémon first (both in Doubles); each shows the field as it is once all are out
          const all = [...i1, ...i2], last = items[Math.max(...all)].snap, theirs = i2.map((i) => items[i]);
          for (const i of [...i2].reverse()) items.splice(i, 1);
          items.splice(i1[0], 0, ...theirs);
          for (let i = i1[0]; i < i1[0] + all.length; i++) if (items[i].snap) items[i].snap = last;
        }
      }
    }
    st.queue.push(...items);
    if (m.request && !st.replay) st.req = st.lastReq = m.request;
    bRun(v);
  });
  battleEngine().send(replay ? { t: 'start', id, ...msg, replay } : { t: 'start', id, ...msg });
  v.render();
  v.sc.scrollTop = 0;
}
async function bRun(v) {
  const st = v.state, id = st.id;
  if (st.playing) return;
  st.playing = true;
  bControls(v, true);
  while (st.queue.length && st.id === id && v.el.isConnected && st.phase === 'fight') {
    while (v.el.isConnected && !shownNow(v.el) && st.id === id) await new Promise((r) => setTimeout(r, 300));
    if (st.id !== id || !v.el.isConnected) break;
    try {
      await bStep(v, st.queue.shift());
    } catch (e) { /* a broken animation must not stop the battle */ }
  }
  if (st.id !== id) return;
  st.playing = false;
  if (!v.el.isConnected || st.phase !== 'fight') return;
  if (st.over) bFinish(v);
  else bControls(v);
}
async function bStep(v, it) {
  const st = v.state, k = it.k, a = it.a || [], kw = it.kw || {}, lines = it.text || [], id = st.id;
  const side = spotOf(st, a[0]);
  const gone = () => st.id !== id || !v.el.isConnected;
  if (it.snap) st.snap = it.snap;
  // "It's super effective!" and "A critical hit!" come after the hit, like in the games
  if (st.after.length && !['-damage', '-crit', '-supereffective', '-resisted'].includes(k)) { const x = st.after; st.after = []; await bSay(v, x); }
  switch (k) {
    case 'turn':
      st.turn = +a[0];
      st.log.push({ turn: st.turn });
      bSync(v);
      return;
    case 'start': {
      bSfx(v, 'start');
      const say = bSay(v, [st.sayStart || t(st.wild ? 'frWildApp' : 'bChallenge', st.last.p2.name)]);
      await bTrainerIn(v);
      return say;
    }
    case 'win': case 'tie':
      st.over = k === 'tie' ? 'tie' : a[0] === BATTLE_ME ? 'win' : 'loss';
      return;
    case 'error':
      st.req = st.lastReq;
      st.pick = null;
      return;
    case 'switch': case 'drag': case 'replace': {
      const pid = bPid(st, side, String(a[1]).split(',')[0]);
      let rest = st.wild && sideOf(side) === 'p2' ? [] : lines;
      if (st.out[side] && !bPic(v, side).classList.contains('out')) {
        if (lines.length > 1) { await bSay(v, [lines[0]]); rest = lines.slice(1); }
        if (gone()) return;
        await bRecallFx(v, side);
      }
      if (sideOf(side) === 'p2') await bTrainerOut(v);
      if (gone()) return;
      const say = bSay(v, rest);
      st.hpShown[side] = null;
      st.out[side] = '';
      st.down[side] = false;
      bSync(v);
      await bSendFx(v, side, pid);
      if (gone()) return;
      st.out[side] = a[1];
      bSync(v);
      return say;
    }
    case 'move': {
      st.mover = side;
      if (sideOf(side) === 'p1' && spotMon(st.snap, side)) st.hitter = spotMon(st.snap, side).species;
      const say = bSay(v, lines);
      await bMoveFx(v, side, a[1], a[2], kw);
      return say;
    }
    case '-crit': case '-supereffective': case '-resisted':
      st.hit[k.slice(1)] = true;
      st.after.push(...lines);
      return;
    case '-damage': {
      const h = st.hit, after = st.after;
      st.hit = {};
      st.after = [];
      const from = bid(kw.from || '');
      if (from === 'arena') bSfx(v, 'hit', { kind: '', pan: sidePan(side) });
      else if (!kw.from) await bHitFx(v, side, h.crit ? 'crit' : h.supereffective ? 'se' : h.resisted ? 'weak' : '');
      else if (BST[from]) await bStatusFx(v, side, from);
      else bSfx(v, 'hit', { kind: 'weak', pan: sidePan(side) });
      if (gone()) return;
      bSync(v);
      await bWait(v, kw.from ? 300 : 550);
      return bSay(v, [...after, ...lines]);
    }
    case '-heal':
      bSync(v);
      if (kw.silent) return;
      await Promise.all([bHealFx(v, side), bSay(v, lines)]);
      return;
    case 'faint':
      if (sideOf(side) === 'p2' && sideOf(st.mover) === 'p1' && st.hitter) st.ko[st.hitter] = (st.ko[st.hitter] || 0) + 1;
      await Promise.all([bFaintFx(v, side), bSay(v, lines)]);
      if (gone()) return;
      st.down[side] = true;
      bSync(v);
      return;
    case '-boost': case '-unboost':
      bSync(v);
      await Promise.all([bBoostFx(v, side, k === '-boost'), bSay(v, lines)]);
      return;
    case '-status':
      bSync(v);
      await Promise.all([bStatusFx(v, side, a[1]), bSay(v, lines)]);
      return;
    case 'cant':
      if (BST[a[1]]) { await Promise.all([bStatusFx(v, side, a[1]), bSay(v, lines)]); return; }
      break;
    case 'arena':
      return frTwist(v, a);
    case '-weather':
      bWeather(v, a[0]);
      break;
    case 'detailschange': case '-formechange': {
      const sp = String(a[1] || '').split(',')[0], pid = sp ? bPid(st, side, sp) : 0, nx = st.queue[0];
      let pre = [], post = lines;
      if (nx && ['-mega', '-primal', '-burst'].includes(nx.k) && spotOf(st, nx.a[0]) === side) {
        st.queue.shift();
        if (nx.snap) st.snap = nx.snap;
        pre = nx.text.slice(0, -1);
        post = [...lines, ...nx.text.slice(-1)];
      }
      await bSay(v, pre);
      if (gone()) return;
      await bChangeFx(v, side, pid);
      if (gone()) return;
      bSync(v);
      return bSay(v, post);
    }
    case '-mega': case '-primal': case '-burst':
      await bSay(v, lines.slice(0, -1));
      if (gone()) return;
      await bChangeFx(v, side, 0);
      if (gone()) return;
      bSync(v);
      return bSay(v, lines.slice(-1));
    case '-terastallize':
      await bChangeFx(v, side, 0, 'tera');
      if (gone()) return;
      bSync(v);
      return bSay(v, lines.map(unparen));
    case '-sidestart': case '-sideend': case '-fieldstart': case '-fieldend': case '-swapsideconditions':
      fieldEvent(v, k, a);
      break;
    case '-start':
      if (/substitute/i.test(a[1] || '')) { await Promise.all([fieldSub(v, side, true), bSay(v, lines)]); bSync(v); return; }
      if (a[1] === 'Dynamax') {
        await bChangeFx(v, side, 0, '', true);
        if (gone()) return;
        bSync(v);
        return bSay(v, lines.map(unparen));
      }
      break;
  }
  if (k === '-end' && /substitute/i.test(a[1] || '')) await fieldSub(v, side, false);
  bSync(v);
  await bSay(v, lines);
}
