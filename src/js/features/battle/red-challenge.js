/* ---------------- Red challenge ----------------
   Like Daily Red: six random Gen 1-3 Pokémon at level 100 against Red on Mt. Silver, also at level 100, with the
   rules of HeartGold & SoulSilver. Not daily: a new team at every tap, and as many tries with it as you like.
   The sets come from Showdown's Gen 4 random battles (data/red-challenge.json, built by tools/battle/red_sets.mjs). */
Object.assign(T.en, {
  rcTitle: 'Red Challenge', rcSub: 'A random team against Red',
  rcIntro: 'Six random Pokémon from Generations 1–3 at level 100 against Red on Mt. Silver, also at level 100. Rules of HeartGold & SoulSilver.',
  rcTeam: 'Your random team', rcLeadHint: 'Tap a Pokémon to send it out first.', rcLead: 'Leads',
  rcNew: 'New random team', rcStart: 'Fight Red', rcLegend: 'Legendary Pokémon too',
  rcFoe: 'Red · Mt. Silver', rcStats: (w, l, s) => `${w} won · ${l} lost${s > 1 ? ` · ${s} in a row` : ''}`, rcNone: 'No battles yet',
  rcTries: (n) => `${n} ${n === 1 ? 'try' : 'tries'} with this team`, rcBeat: 'Beaten with this team',
  rcLoading: 'Loading the sets…', rcNote: 'The sets come from Pokémon Showdown’s Gen 4 random battles (MIT): each Pokémon gets one of its usual random-battle sets with its item, ability and moves. Red has his HeartGold & SoulSilver team and moves, raised to level 100.',
});
Object.assign(T.de, {
  rcTitle: 'Rot-Challenge', rcSub: 'Ein Zufallsteam gegen Rot',
  rcIntro: 'Sechs zufällige Pokémon aus Generation 1–3 auf Level 100 gegen Rot auf dem Silberberg, ebenfalls Level 100. Regeln von HeartGold & SoulSilver.',
  rcTeam: 'Dein Zufallsteam', rcLeadHint: 'Tippe auf ein Pokémon, um es als Erstes zu schicken.', rcLead: 'Startet',
  rcNew: 'Neues Zufallsteam', rcStart: 'Gegen Rot kämpfen', rcLegend: 'Auch legendäre Pokémon',
  rcFoe: 'Rot · Silberberg', rcStats: (w, l, s) => `${w} gewonnen · ${l} verloren${s > 1 ? ` · ${s} in Folge` : ''}`, rcNone: 'Noch keine Kämpfe',
  rcTries: (n) => `${n} ${n === 1 ? 'Versuch' : 'Versuche'} mit diesem Team`, rcBeat: 'Mit diesem Team geschafft',
  rcLoading: 'Sets werden geladen …', rcNote: 'Die Sets stammen aus den Gen-4-Zufallskämpfen von Pokémon Showdown (MIT): Jedes Pokémon bekommt eines seiner üblichen Zufallskampf-Sets mit Item, Fähigkeit und Attacken. Rot hat sein Team und seine Attacken aus HeartGold & SoulSilver, auf Level 100 gebracht.',
});
let RC_SETS = null;
const rcLoad = () => RC_SETS || (RC_SETS = getJSON(vq('data/red-challenge.json')).catch((e) => { RC_SETS = null; throw e; }));
// six different Pokémon, each with one of its sets
function rcRoll(data) {
  const leg = store.get('redch.leg', false);
  const pool = Object.keys(data.p).map(Number).filter((pid) => MON.has(pid) && (leg || !data.p[pid].l));
  const team = [];
  while (team.length < 6 && pool.length) {
    const pid = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], sets = data.p[pid].s;
    team.push({ pid, ...sets[Math.floor(Math.random() * sets.length)] });
  }
  return { team, tries: 0, won: false };
}
const rcCur = () => store.get('redch.cur', null);
const rcStats = () => Object.assign({ w: 0, l: 0, s: 0 }, store.get('redch.stats', {}));
// the battle: your team and Red's at level 100, HGSS rules
function rcMsg(st) {
  const cur = rcCur(), b = st.foeB;
  if (!cur || !b) return null;
  const p1 = cur.team.map((x) => {
    const ivs = six(31);
    if (x.v) BSTAT.forEach((k, i) => { ivs[k] = x.v[i]; });
    return { species: SP[MON.get(x.pid).sid].name, form: '', level: 100, moves: x.m.map((id) => (MOVE.get(id) || {}).name).filter(Boolean), ability: (ABIL.get(x.a) || {}).name || '', item: x.i ? INF.items[x.i] || '' : '', nature: 'Hardy', ivs, evs: six(84), pid: x.pid };
  });
  const p2 = bossTeam(b).map((p) => ({ ...bossSet([p[0], 100, ...p.slice(2)], b, st.foeD), pid: p[0] }));
  return { format: battleFormat('hgss'), p1: { name: BATTLE_ME, team: p1 }, p2: { name: foeName(b), team: p2 } };
}
// a finished battle counts once (replays and errors don't)
function rcRecord(st) {
  if (st.replay || st.rcDone === st.id || (st.over !== 'win' && st.over !== 'loss')) return;
  st.rcDone = st.id;
  const s = rcStats(), cur = rcCur(), win = st.over === 'win';
  if (win) { s.w++; s.s++; } else { s.l++; s.s = 0; }
  store.set('redch.stats', s);
  if (cur) { cur.tries++; if (win) cur.won = true; store.set('redch.cur', cur); }
}
function viewRedChallenge() {
  return View({ title: '', back: true, large: true, render: renderRedChallenge, route: ['page', 'redch'], state: { phase: 'setup', rc: true }, guard: battleGuard });
}
function renderRedChallenge(v) {
  const st = v.state;
  if (st.phase !== 'setup') return renderFight(v);
  v.el.classList.remove('bfight');
  v.title(t('rcTitle'));
  needTrainerPics(v);
  sndLoad();
  if (!ITEMS && !st.itemLoad) st.itemLoad = ensureItems().catch(() => {}).finally(() => { if (v.el.isConnected && st.phase === 'setup') v.render(); });
  if (!st.foeB && !st.foeLoad) st.foeLoad = gameData('hgss').then((d) => { st.foeB = d.boss.find((x) => x.id === 'red') || null; st.foeD = d; if (v.el.isConnected && st.phase === 'setup') v.render(); }).catch(() => toast(t('loadFail')));
  let cur = rcCur();
  if (!cur && !st.setLoad) st.setLoad = rcLoad().then((d) => { if (!rcCur()) store.set('redch.cur', rcRoll(d)); if (v.el.isConnected && st.phase === 'setup') v.render(); }).catch(() => toast(t('loadFail')));
  cur = rcCur();
  const s = rcStats(), b = st.foeB, busy = !!st.sim && !st.sim.done;
  let h = `<div class="lt"><h2>${esc(t('rcTitle'))}</h2></div><p class="note rcintro">${esc(t('rcIntro'))}</p>`;
  h += `<div class="pad rcstats"><b>${esc(s.w + s.l ? t('rcStats', s.w, s.l, s.s) : t('rcNone'))}</b>${cur && cur.tries ? `<small>${esc(cur.won ? `${t('rcBeat')} · ${t('rcTries', cur.tries)}` : t('rcTries', cur.tries))}</small>` : ''}</div>`;
  h += `<h3 class="sh">${esc(t('rcTeam'))}</h3>`;
  h += cur ? `<div class="list rcteam">${cur.team.map((x, i) => `<button class="lrow" data-act="rclead" data-i="${i}">${spr(x.pid, 44)}<span class="grow"><b>${esc(monName(x.pid))}${i === 0 ? ` <span class="tag">${esc(t('rcLead'))}</span>` : ''}</b><small class="rcset">${x.i && ITEMS ? `${itemIcon(x.i, 18)}${esc(itemName(x.i))} · ` : ''}${esc(abilName(x.a))}</small><small class="rcmv">${x.m.map((id) => esc(moveName(id))).join(' · ')}</small></span>${pills(typesOf(MON.get(x.pid)), 'xs')}</button>`).join('')}</div><p class="note">${esc(t('rcLeadHint'))}</p>`
    : `<p class="note">${esc(t('rcLoading'))}</p>`;
  h += `<div class="pad bgo"><button class="btn" data-act="rcgo"${cur && b && !busy ? '' : ' disabled'}>${esc(t('rcStart'))}</button><button class="btn sec" data-act="rcnew"${busy ? ' disabled' : ''}>${esc(t('rcNew'))}</button></div>`;
  const leg = store.get('redch.leg', false);
  h += `<div class="list"><button class="lrow" data-act="rcleg" role="switch" aria-checked="${leg}"><span class="grow">${esc(t('rcLegend'))}</span><span class="sw${leg ? ' on' : ''}" aria-hidden="true"></span></button></div>`;
  h += `<h3 class="sh">${esc(t('battleFoe'))}</h3>`;
  h += b ? `<div class="bcards"><div class="bcard foe"><span class="bch">${trainerAv(b, 44)}<span class="grow"><b>${esc(foeName(b))}</b><small>${esc(t('rcFoe'))}</small></span><span class="lvb">Lv. 100</span></span><span class="bcm">${bossTeam(b).map((p) => spr(p[0], 40)).join('')}</span></div></div>`
    : `<div class="bcards"><div class="bcard foe"><span class="bch"><span class="grow"><small>${esc(t('battleLoading'))}</small></span></span></div></div>`;
  h += `<div class="pad"><button class="btn sec" data-act="bsim"${cur && b && !busy ? '' : ' disabled'}>${esc(busy ? t('battleSimming', st.sim.prog || 0, st.sim.n) : t('battleSim', 100))}</button></div>`;
  if (st.sim) {
    const r = st.sim;
    h += r.done ? `<div class="card bsim"><div class="bsh"><b>${pct(Math.round((r.wins / r.n) * 100))}</b><span>${esc(t('battleSimRes', r.wins, r.n))}</span></div><div class="bsbar"><i style="width:${(r.wins / r.n) * 100}%"></i></div>${r.best ? `<button class="btn sec bbest" data-act="bbest">${ICON.play}<span>${esc(r.best.win ? t('bBestWin') : t('bBestTry'))}</span></button>` : ''}</div>`
      : `<div class="card bsim"><div class="bsh"><span>${esc(t('battleSimProg', r.prog || 0, r.n))}</span></div><div class="bsbar run"><i style="width:${((r.prog || 0) / r.n) * 100}%"></i></div></div>`;
  }
  v.sc.innerHTML = h + noteI(t('rcTitle'), t('rcNote'));
  const keep = () => { const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; };
  v.acts = {
    rclead: (x) => { const c = rcCur(), i = +x.dataset.i; if (!c || !i) return; c.team.unshift(c.team.splice(i, 1)[0]); store.set('redch.cur', c); st.sim = null; keep(); },
    rcnew: () => rcLoad().then((d) => { store.set('redch.cur', rcRoll(d)); st.sim = null; keep(); }).catch(() => toast(t('loadFail'))),
    rcleg: () => { store.set('redch.leg', !store.get('redch.leg', false)); keep(); },
    rcgo: () => startFight(v),
    bsim: () => startSim(v),
    bbest: () => { if (st.sim && st.sim.best) startFight(v, st.sim.best.log, st.sim.msg); },
  };
}
