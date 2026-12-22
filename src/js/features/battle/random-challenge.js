/* ---------------- Random challenge ----------------
   Like Daily Red: six random Pokémon at level 100 against a legendary trainer, also at level 100, with the rules
   of that trainer's game. Red on Mt. Silver is the default (Generations 1-3, like Daily Red); the others use every
   Pokémon up to their game. Not daily: a new team at every tap, and as many tries with it as you like.
   The sets come from Showdown's random battles of each generation (data/random-gen<N>.json, built by
   tools/battle/random_sets.mjs). Saved keys keep their old "redch" names so teams and wins carry over. */
// the fights: trainer name and id in that game's data, generation of the sets, highest species number
const RC_FIGHTS = [
  { k: 'red', n: 'Red', g: 'hgss', b: 'red', gen: 4, max: 386 },
  { k: 'blue', n: 'Blue', g: 'rb', b: 'c', gen: 1, max: 151 },
  { k: 'steven', n: 'Steven', g: 'e', b: 'c2', gen: 3, max: 386 },
  { k: 'cynthia', n: 'Cynthia', g: 'pt', b: 'c', gen: 4, max: 493 },
  { k: 'alder', n: 'Alder', g: 'bw', b: 'c', gen: 5, max: 649 },
  { k: 'iris', n: 'Iris (Challenge Mode)', g: 'b2w2', b: 'cc', gen: 5, max: 649 },
  { k: 'diantha', n: 'Diantha', g: 'xy', b: 'c1', gen: 6, max: 721 },
  { k: 'giovanni', n: 'Giovanni', g: 'usum', b: 'rr-ga', gen: 7, max: 809 },
  { k: 'leon', n: 'Champion Leon', g: 'swsh', b: 'ca', gen: 8, max: 905 },
  { k: 'mustard', n: 'Master Mustard', g: 'swsh', b: 'mustard2', gen: 8, max: 905 },
  { k: 'nemona', n: 'Nemona', g: 'sv', b: 'ec2', gen: 9, max: 1025 },
];
Object.assign(T.en, {
  rcTitle: 'Random Challenge', rcSub: 'A random team against a legend',
  rcIntro: 'Six random Pokémon at level 100 against a legendary trainer, also at level 100, with the rules of their game. Red on Mt. Silver works like Daily Red.',
  rcTeam: 'Your random team', rcLeadHint: 'Tap a Pokémon to send it out first.', rcLead: 'Leads',
  rcNew: 'New random team', rcStart: (n) => `Fight ${n}`, rcLegend: 'Legendary Pokémon too',
  rcStats: (w, l, s) => `${w} won, ${l} lost${s > 1 ? `, ${s} in a row` : ''}`, rcNone: 'No battles yet',
  rcTries: (n) => `${n} ${n === 1 ? 'try' : 'tries'} with this team`, rcBeat: 'Beaten with this team',
  rcLoading: 'Loading the sets…', rcPool: (a, b) => (a === b ? `Your Pokémon: Generation ${a}` : `Your Pokémon: Generations ${a}–${b}`),
  rcPoolGame: (g) => `Your Pokémon: those in ${g}`, rcPick: 'Choose your opponent', rcChange: 'Change',
  rcNote: 'The sets come from Pokémon Showdown’s random battles of the trainer’s generation (MIT): each Pokémon gets one of its usual random-battle sets with its item, ability and moves. The trainer has their team and moves from their game, raised to level 100.',
});
Object.assign(T.de, {
  rcTitle: 'Zufalls-Challenge', rcSub: 'Ein Zufallsteam gegen eine Legende',
  rcIntro: 'Sechs zufällige Pokémon auf Level 100 gegen einen legendären Trainer, ebenfalls Level 100, mit den Regeln seines Spiels. Rot auf dem Silberberg läuft wie Daily Red.',
  rcTeam: 'Dein Zufallsteam', rcLeadHint: 'Tippe auf ein Pokémon, um es als Erstes zu schicken.', rcLead: 'Startet',
  rcNew: 'Neues Zufallsteam', rcStart: (n) => `Gegen ${n} kämpfen`, rcLegend: 'Auch legendäre Pokémon',
  rcStats: (w, l, s) => `${w} gewonnen, ${l} verloren${s > 1 ? `, ${s} in Folge` : ''}`, rcNone: 'Noch keine Kämpfe',
  rcTries: (n) => `${n} ${n === 1 ? 'Versuch' : 'Versuche'} mit diesem Team`, rcBeat: 'Mit diesem Team geschafft',
  rcLoading: 'Sets werden geladen …', rcPool: (a, b) => (a === b ? `Deine Pokémon: Generation ${a}` : `Deine Pokémon: Generation ${a}–${b}`),
  rcPoolGame: (g) => `Deine Pokémon: alle aus ${g}`, rcPick: 'Wähle deinen Gegner', rcChange: 'Ändern',
  rcNote: 'Die Sets stammen aus den Zufallskämpfen von Pokémon Showdown in der Generation des Trainers (MIT): Jedes Pokémon bekommt eines seiner üblichen Zufallskampf-Sets mit Item, Fähigkeit und Attacken. Der Trainer hat sein Team und seine Attacken aus seinem Spiel, auf Level 100 gebracht.',
});
const RC_SETS = {};
const rcLoad = (gen) => RC_SETS[gen] || (RC_SETS[gen] = getJSON(vq(`data/random-gen${gen}.json`)).catch((e) => { delete RC_SETS[gen]; throw e; }));
const rcFight = () => RC_FIGHTS.find((f) => f.k === store.get('redch.fight', 'red')) || RC_FIGHTS[0];
// Red keeps the keys from before there was a choice
const rcKey = (f, what) => (f.k === 'red' ? `redch.${what}` : `redch.${what}.${f.k}`);
const RC_GEN_MAX = [0, 151, 251, 386, 493, 649, 721, 809, 905, 1025];
const rcLastGen = (f) => RC_GEN_MAX.findIndex((x) => x >= f.max);
// a Pokémon's types in the fight's generation (Clefairy is Normal before Gen 6, Magnemite only Electric in Gen 1)
function rcTypes(pid, gen) {
  const m = MON.get(pid), p = PT.get(pid);
  if (p) for (const [g, ts] of p) if (g >= gen) return ts.filter(Boolean);
  return m.types.filter(Boolean);
}
// The attacking types of a generation: no Dark or Steel in Gen 1, no Fairy before Gen 6
const rcAttackTypes = (gen) => Array.from({ length: 18 }, (_, k) => k + 1).filter((t) => !(gen < 2 && (t === 9 || t === 17)) && !(gen < 6 && t === 18));
// Six different Pokémon, each with one of its sets, picked at random but balanced the way Showdown's random battles
// are: at most 2 of a type, no type pairing twice (no two plain Normal types), at most 3 weak to the same attacking
// type and only one 4x weak to it. If the pool runs out first (a small pool with legends off), the rest fill freely.
function rcRoll(data, f, leg = store.get('redch.leg', false), n = 6) {
  const gen = gameById(f.g).gen, atk = rcAttackTypes(gen);
  const pool = Object.keys(data.p).map(Number).filter((pid) => MON.has(pid) && MON.get(pid).sid <= f.max && (leg || !data.p[pid].l));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const team = [], sids = new Set(), perType = {}, combos = new Set(), weak = {}, weak4 = {};
  const fits = (pid, set) => {
    const ts = rcTypes(pid, gen), combo = [...ts].sort().join('/'), ab = set.a && gen >= 3 ? (ABIL.get(set.a) || {}).name : '';
    if (ts.some((t) => (perType[t] || 0) >= 2) || combos.has(combo)) return null;
    const mult = atk.map((t) => bEff(t, ts, gen, ab));
    if (atk.some((t, k) => mult[k] > 1 && (weak[t] || 0) >= 3) || atk.some((t, k) => mult[k] >= 4 && weak4[t])) return null;
    return { ts, combo, mult };
  };
  const add = (pid, set, info) => {
    team.push({ pid, ...set });
    sids.add(MON.get(pid).sid);
    if (!info) return;
    info.ts.forEach((t) => { perType[t] = (perType[t] || 0) + 1; });
    combos.add(info.combo);
    atk.forEach((t, k) => { if (info.mult[k] > 1) weak[t] = (weak[t] || 0) + 1; if (info.mult[k] >= 4) weak4[t] = 1; });
  };
  for (const pid of pool) {
    if (team.length >= n) break;
    if (sids.has(MON.get(pid).sid)) continue; // one Rotom, one Landorus
    const sets = data.p[pid].s, set = sets[Math.floor(Math.random() * sets.length)], info = fits(pid, set);
    if (info) add(pid, set, info);
  }
  for (const pid of pool) {
    if (team.length >= n) break;
    if (!sids.has(MON.get(pid).sid)) add(pid, data.p[pid].s[0], null);
  }
  return { f: f.k, team, tries: 0, won: false };
}
const rcCur = (f = rcFight()) => store.get(rcKey(f, 'cur'), null);
const rcStats = (f = rcFight()) => Object.assign({ w: 0, l: 0, s: 0 }, store.get(rcKey(f, 'stats'), {}));
// a random-battle set ({m, i, a, v, t}) as the engine wants it; hp: share of max HP to start with (Battle Frontier)
function rcSetMsg(pid, x, level, gen, hp) {
  const ivs = six(31), m = MON.get(pid);
  if (x.v) BSTAT.forEach((k, i) => { ivs[k] = x.v[i]; });
  const o = { species: SP[m.sid].name, form: m.pid > 10000 ? m.label : '', level, moves: x.m.map((id) => (MOVE.get(id) || {}).name).filter(Boolean), ability: gen >= 3 ? (ABIL.get(x.a) || {}).name || '' : '', item: x.i ? INF.items[x.i] || ITEM_EN(x.i) : '', nature: 'Hardy', ivs, evs: six(84), tera: gen >= 9 && x.t ? (TYPE.get(x.t) || {}).name : undefined, pid };
  if (hp != null && hp < 1) o.hp = hp;
  return o;
}
// the battle: your team and the trainer's at level 100, with the rules of the trainer's game
function rcMsg(st) {
  const f = rcFight(), cur = rcCur(f), b = st.foeB;
  if (!cur || !b || st.foeK !== f.k) return null;
  const gen = gameById(f.g).gen;
  const p1 = cur.team.map((x) => rcSetMsg(x.pid, x, 100, gen));
  // the trainer at full strength too: perfect IVs and the same spread as yours
  const p2 = bossTeam(b).map((p) => ({ ...bossSet([p[0], 100, ...p.slice(2)], b, st.foeD), ivs: six(31), evs: six(84), pid: p[0] }));
  return { format: battleFormat(f.g), p1: { name: BATTLE_ME, team: p1 }, p2: { name: foeName(b), team: p2 } };
}
// an item's English name when the short list in info.json does not have it (the items list does, once loaded)
const ITEM_EN = (id) => (ITEMS && ITEMS.byId.get(id) ? ITEMS.byId.get(id).en : '');
// a finished battle counts once (replays and errors don't)
function rcRecord(st) {
  if (st.replay || st.rcDone === st.id || (st.over !== 'win' && st.over !== 'loss')) return;
  st.rcDone = st.id;
  const f = rcFight(), s = rcStats(f), cur = rcCur(f), win = st.over === 'win';
  if (win) { s.w++; s.s++; } else { s.l++; s.s = 0; }
  store.set(rcKey(f, 'stats'), s);
  if (cur) { cur.tries++; if (win) cur.won = true; store.set(rcKey(f, 'cur'), cur); }
}
function viewRedChallenge() {
  return View({ title: '', back: true, large: true, render: renderRedChallenge, route: ['page', 'redch'], state: { phase: 'setup', rc: true }, guard: battleGuard });
}
// the trainer of a fight as far as it is known without loading its game (for the picker)
const rcStub = (f) => RC_STUB[f.k] || { g: f.g, n: f.n, t: 0, p: [] };
const RC_STUB = {};
function renderRedChallenge(v) {
  const st = v.state;
  if (st.phase !== 'setup') return renderFight(v);
  v.el.classList.remove('bfight');
  v.title(t('rcTitle'));
  needTrainerPics(v);
  sndLoad();
  const f = rcFight(), redraw = () => { if (v.el.isConnected && st.phase === 'setup') v.render(); };
  if (!ITEMS && !st.itemLoad) st.itemLoad = ensureItems().catch(() => {}).finally(redraw);
  if (st.foeK !== f.k) { st.foeK = f.k; st.foeB = null; st.foeD = null; st.foeLoad = null; st.sim = null; st.setLoad = null; }
  if (!st.foeB && !st.foeLoad) st.foeLoad = gameData(f.g).then((d) => { if (st.foeK !== f.k) return; st.foeB = Object.assign(d.boss.find((x) => x.id === f.b) || {}, { g: f.g }); st.foeD = d; RC_STUB[f.k] = st.foeB; redraw(); }).catch(() => toast(t('loadFail')));
  let cur = rcCur(f);
  if (!cur && !st.setLoad) st.setLoad = rcLoad(f.gen).then((d) => { if (!rcCur(f)) store.set(rcKey(f, 'cur'), rcRoll(d, f)); redraw(); }).catch(() => toast(t('loadFail')));
  cur = rcCur(f);
  const s = rcStats(f), b = st.foeB && st.foeB.p ? st.foeB : null, busy = !!st.sim && !st.sim.done;
  let h = `<div class="lt"><h2>${esc(t('rcTitle'))}</h2></div><p class="note rcintro">${esc(t('rcIntro'))}</p>`;
  // the opponent first: it decides the rules and which Pokémon you get
  h += `<h3 class="sh">${esc(t('battleFoe'))}</h3>`;
  h += `<div class="bcards"><button class="bcard foe" data-act="rcfoe" aria-label="${esc(t('rcPick'))}"><span class="bch">${b ? trainerAv(b, 44) : ''}<span class="grow"><b>${esc(b ? foeName(b) : t('battleLoading'))}</b><small>${esc(gameName(gameById(f.g)))}</small></span><span class="lvb">Lv. 100</span>${ICON.chev}</span>${b ? `<span class="bcm">${bossTeam(b).map((p) => spr(p[0], 40)).join('')}</span>` : ''}</button></div>`;
  h += `<p class="note">${esc(f.gen >= 8 ? t('rcPoolGame', gameName(gameById(f.g))) : t('rcPool', 1, rcLastGen(f)))}</p>`;
  h += `<div class="pad rcstats"><b>${esc(s.w + s.l ? t('rcStats', s.w, s.l, s.s) : t('rcNone'))}</b>${cur && cur.tries ? `<small>${esc(cur.won ? `${t('rcBeat')}, ${t('rcTries', cur.tries)}` : t('rcTries', cur.tries))}</small>` : ''}</div>`;
  h += `<h3 class="sh">${esc(t('rcTeam'))}</h3>`;
  const gen = gameById(f.g).gen;
  h += cur ? `<div class="list rcteam">${cur.team.map((x, i) => {
    const bits = [x.i && ITEMS ? `${itemIcon(x.i, 18)}${esc(itemName(x.i))}` : '', gen >= 3 && x.a ? esc(abilName(x.a)) : '', x.t && TYPE.get(x.t) ? esc(`${t('tera')} ${tname(x.t)}`) : ''].filter(Boolean);
    return `<button class="lrow" data-act="rclead" data-i="${i}">${spr(x.pid, 44)}<span class="grow"><b>${esc(monName(x.pid))}${i === 0 ? ` <span class="tag">${esc(t('rcLead'))}</span>` : ''}</b>${bits.length ? `<small class="rcset">${bits.join(', ')}</small>` : ''}<small class="rcmv">${x.m.map((id) => esc(moveName(id))).join(', ')}</small></span>${pills(typesOf(MON.get(x.pid)), 'xs')}</button>`;
  }).join('')}</div><p class="note">${esc(t('rcLeadHint'))}</p>`
    : `<p class="note">${esc(t('rcLoading'))}</p>`;
  h += `<div class="pad bgo"><button class="btn" data-act="rcgo"${cur && b && ITEMS && !busy ? '' : ' disabled'}>${esc(t('rcStart', b ? foeName(b) : ''))}</button><button class="btn sec" data-act="rcnew"${busy ? ' disabled' : ''}>${esc(t('rcNew'))}</button></div>`;
  const leg = store.get('redch.leg', false);
  h += `<div class="list"><button class="lrow" data-act="rcleg" role="switch" aria-checked="${leg}"><span class="grow">${esc(t('rcLegend'))}</span><span class="sw${leg ? ' on' : ''}" aria-hidden="true"></span></button></div>`;
  h += `<div class="pad"><button class="btn sec" data-act="bsim"${cur && b && ITEMS && !busy ? '' : ' disabled'}>${esc(busy ? t('battleSimming', st.sim.prog || 0, st.sim.n) : t('battleSim', 100))}</button></div>`;
  if (st.sim) {
    const r = st.sim;
    h += r.done ? `<div class="card bsim"><div class="bsh"><b>${pct(Math.round((r.wins / r.n) * 100))}</b><span>${esc(t('battleSimRes', r.wins, r.n))}</span></div><div class="bsbar"><i style="width:${(r.wins / r.n) * 100}%"></i></div>${r.best ? `<button class="btn sec bbest" data-act="bbest">${ICON.play}<span>${esc(r.best.win ? t('bBestWin') : t('bBestTry'))}</span></button>` : ''}</div>`
      : `<div class="card bsim"><div class="bsh"><span>${esc(t('battleSimProg', r.prog || 0, r.n))}</span></div><div class="bsbar run"><i style="width:${((r.prog || 0) / r.n) * 100}%"></i></div></div>`;
  }
  v.sc.innerHTML = h + noteI(t('rcTitle'), t('rcNote'));
  const keep = () => { renderInPlace(v); };
  v.acts = {
    rcfoe: () => rcPicker(v),
    rclead: (x) => { const c = rcCur(f), i = +x.dataset.i; if (!c || !i) return; c.team.unshift(c.team.splice(i, 1)[0]); store.set(rcKey(f, 'cur'), c); st.sim = null; keep(); },
    rcnew: () => rcLoad(f.gen).then((d) => { store.set(rcKey(f, 'cur'), rcRoll(d, f)); st.sim = null; keep(); }).catch(() => toast(t('loadFail'))),
    rcleg: () => { store.set('redch.leg', !store.get('redch.leg', false)); keep(); },
    rcgo: () => startFight(v),
    bsim: () => startSim(v),
    bbest: () => { if (st.sim && st.sim.best) startFight(v, st.sim.best.log, st.sim.msg); },
  };
}
// the legendary fights, Red first; each keeps its own team and record
function rcPicker(v) {
  const now = rcFight().k;
  const html = `<div class="list rcpick">${RC_FIGHTS.map((f) => {
    const b = rcStub(f), s = rcStats(f);
    return `<button class="lrow" data-k="${f.k}" aria-current="${f.k === now}">${trainerAv(b, 40)}<span class="grow">${esc(b.p.length ? foeName(b) : bossName(f.n))}<small>${esc(gameName(gameById(f.g)))}${s.w ? `, ${esc(t('rcStats', s.w, s.l, 0))}` : ''}</small></span>${f.k === now ? ICON.check : ''}</button>`;
  }).join('')}</div>`;
  openSheet(t('rcPick'), html, (e) => {
    const r = e.target.closest('[data-k]');
    if (!r) return;
    closeSheet();
    store.set('redch.fight', r.dataset.k);
    const y = v.sc.scrollTop;
    v.render();
    v.sc.scrollTop = y;
  });
}
