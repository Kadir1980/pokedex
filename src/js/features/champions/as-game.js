/* ---------------- Pokémon Champions as a game ---------------- */
// Champions can be picked like any game: the Pokédex shows the usable Pokémon, moves carry Champions'
// own numbers, and teams follow its rules (level 50, stat points instead of EVs, one of each Pokémon
// and item, Mega Evolution). data/champions-game.json is rebuilt by the same GitHub Action as the
// Champions page, so balance changes reach the app without an app update.
const CHAMP = 'champions';
const CGD_URL = 'https://raw.githubusercontent.com/Kadir1980/pokedex/main/data/champions-game.json';
const CGD_KEY = 'pdxc.cgame';
const CH_CAT = { Physical: 2, Special: 3, Status: 1 };
const SP_MAX = 32, SP_TOTAL = 66;
let CGD = null, CGD_LOAD = null, CGD_AT = 0;
let CHMV = new Map(); // app move id -> Champions' numbers
let CHPID = new Map(), CHNAME = new Map(); // Showdown species name <-> app Pokémon
const isChamp = () => !!(G && G.id === CHAMP);
Object.assign(T.en, {
  chGameSub: 'Usable Pokémon, Champions moves and team rules', chMovesNote: (n) => `${n} moves it can learn, with Champions’ current power, accuracy and PP.`, chLearnable: 'Learnable', chSp: 'Stat points', chSpLeft: (n) => `${n} stat points left`,
  chSpSpread: 'Attacker spread', chLvFixed: 'Everyone battles at level 50', chBuilds: 'Builds', chBuildUse: 'Use this build', chBuildUsed: 'Build applied',
  chFromSheets: (c, n) => `${c} of ${n} team sheets`, chFromUsage: (p) => `Usage stats · ${p} use this item`, chFromUsage0: 'Usage stats', chFromRare: (u) => `Less common · on ${u} of teams`,
  chBuildsNote: 'Team sheets come from high-rated Showdown replays with open team sheets, which show everything except the stat points; those come from the usage statistics.',
  chBuildsNone: 'No builds for this Pokémon yet.', chBuildsNew: (r) => `New in Regulation ${r}: builds come with the next monthly ladder statistics.`, chBuildsRare: 'Too rarely played on the Showdown ladder for a build.', chRulesOk: 'Follows the Champions rules', chDupSpecies: (n) => `${n} is on the team twice (one of each Pokémon)`,
  chDupItem: (n) => `${n} is held twice (one of each item)`, chMegaN: (n) => `${n} Mega Stones: only one Pokémon can Mega Evolve per battle`,
  chSpeciesTaken: (n) => `${n} is already on this team`, chMega: 'Mega Evolution', chMegaSub: 'Stats once it Mega Evolves', chTeams: 'Teams from team sheets',
  chTeamsSub: (n) => `${n} teams from high-rated Showdown replays`, chTeamCopy: 'Copy to my teams', chTeamCopied: (n) => `Saved as ${n}`, chTeamName: (n) => `Meta team ${n}`,
  chHeldBy: (n) => `Held by ${n}`, chRating: (r) => `Rating ${r}`, chWatch: 'Watch the replay', chAddTo: 'Add to a team', chAddNew: 'New team', chAdded: (n) => `Added to ${n}`, chImportMeta: 'Import a team from team sheets',
  chBuildsShort: 'From Showdown team sheets and usage stats', chGameLoading: 'Loading Pokémon Champions…', chGameFail: 'Pokémon Champions could not be loaded. Check your connection.', chPlayAs: 'Build a team for Champions',
});
Object.assign(T.de, {
  chGameSub: 'Nutzbare Pokémon, Champions-Attacken und Teamregeln', chMovesNote: (n) => `${n} erlernbare Attacken, mit Stärke, Genauigkeit und AP, wie sie in Champions gerade gelten.`, chLearnable: 'Erlernbar', chSp: 'Statuspunkte', chSpLeft: (n) => `Noch ${n} Statuspunkte`,
  chSpSpread: 'Angreifer-Verteilung', chLvFixed: 'Alle kämpfen auf Level 50', chBuilds: 'Builds', chBuildUse: 'Diesen Build nehmen', chBuildUsed: 'Build übernommen',
  chFromSheets: (c, n) => `${c} von ${n} Teamlisten`, chFromUsage: (p) => `Nutzungsstatistik · ${p} tragen dieses Item`, chFromUsage0: 'Nutzungsstatistik', chFromRare: (u) => `Seltener gespielt · auf ${u} der Teams`,
  chBuildsNote: 'Teamlisten stammen aus hoch bewerteten Showdown-Replays mit offenen Teamlisten. Sie zeigen alles außer den Statuspunkten; die kommen aus der Nutzungsstatistik.',
  chBuildsNone: 'Für dieses Pokémon gibt es noch keine Builds.', chBuildsNew: (r) => `Neu in Regelset ${r}: Builds kommen mit der nächsten Monatsstatistik der Rangliste.`, chBuildsRare: 'Auf der Showdown-Rangliste zu selten gespielt für einen Build.', chRulesOk: 'Hält die Champions-Regeln ein', chDupSpecies: (n) => `${n} ist zweimal im Team (jedes Pokémon nur einmal)`,
  chDupItem: (n) => `${n} wird zweimal getragen (jedes Item nur einmal)`, chMegaN: (n) => `${n} Mega-Steine: Pro Kampf kann nur ein Pokémon mega-entwickeln`,
  chSpeciesTaken: (n) => `${n} ist schon in diesem Team`, chMega: 'Mega-Entwicklung', chMegaSub: 'Werte nach der Mega-Entwicklung', chTeams: 'Teams aus Teamlisten',
  chTeamsSub: (n) => `${n} Teams aus hoch bewerteten Showdown-Replays`, chTeamCopy: 'In meine Teams kopieren', chTeamCopied: (n) => `Als ${n} gespeichert`, chTeamName: (n) => `Meta-Team ${n}`,
  chHeldBy: (n) => `Trägt schon ${n}`, chRating: (r) => `Wertung ${r}`, chWatch: 'Replay ansehen', chAddTo: 'Zu einem Team hinzufügen', chAddNew: 'Neues Team', chAdded: (n) => `Zu ${n} hinzugefügt`, chImportMeta: 'Team aus Teamlisten importieren',
  chBuildsShort: 'Aus Showdown-Teamlisten und Nutzungsstatistik', chGameLoading: 'Pokémon Champions wird geladen…', chGameFail: 'Pokémon Champions konnte nicht geladen werden. Prüfe deine Verbindung.', chPlayAs: 'Team für Champions bauen',
});

// Champions joins the game list (generation 9, after Legends: Z-A)
function addChampGame() {
  if (C.games.some((g) => g.id === CHAMP)) return;
  C.games.push({ id: CHAMP, name: 'Pokémon Champions', short: 'Champions', vg: 99, vgo: 31, gen: 9, vers: [[99, 'Champions', '#1B5659']], dex: [[99, 'Champions']], regions: [], enc: '', boss: 0, avail: '', champ: true });
  C.dex[99] = C.dex[99] || [];
}
function cgdCached() {
  if (!CGD) {
    try { const d = JSON.parse(localStorage.getItem(CGD_KEY) || 'null'); if (d && d.v === 1 && d.learn) CGD = d; } catch (e) { /* nothing kept yet */ }
  }
  return CGD;
}
// the newest copy (GitHub, then the one that came with the app); resolves with the data or null
function cgdLoad() {
  if (CGD_LOAD) return CGD_LOAD;
  CGD_LOAD = (async () => {
    for (const url of IN_CLAUDE ? ['data/champions-game.json'] : [CGD_URL, 'data/champions-game.json']) {
      try {
        const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 9000);
        const r = await fetch(url, { cache: 'no-cache', signal: ctl.signal });
        clearTimeout(timer);
        if (!r.ok) continue;
        const d = await r.json();
        if (!d || d.v !== 1 || !d.learn) continue;
        if (!CGD || d.built >= CGD.built) {
          CGD = d;
          try { localStorage.setItem(CGD_KEY, JSON.stringify(d)); } catch (e) { /* storage full: still used this time */ }
        }
        CGD_AT = Date.now();
        return CGD;
      } catch (e) { /* try the next copy */ }
    }
    return CGD;
  })().finally(() => { CGD_LOAD = null; });
  return CGD_LOAD;
}
async function cgdReady() {
  if (cgdCached()) { if (Date.now() - CGD_AT > CH_FRESH) cgdRefresh(); return CGD; }
  return cgdLoad();
}
// a newer file while Champions is open: rebuild the game and redraw
function cgdRefresh() {
  const before = CGD && CGD.built;
  return cgdLoad().then((d) => {
    if (!d || d.built === before) return;
    if (GAMES[CHAMP]) { delete GAMES[CHAMP]; delete IG[CHAMP]; delete USAGE[CHAMP]; }
    if (isChamp()) loadGame(CHAMP).then(() => rerenderAll()).catch(() => { /* keep the old data */ });
  });
}

// the game data the rest of the app expects, built from the file
function champPrep(d) {
  CHMV = new Map();
  const ids = d.moves.map((r, i) => {
    let m = moveOf(r[0]);
    if (!m) { // a move the app has no entry for yet
      const id = 90000 + i;
      MOVE.set(id, { id, name: r[0], type: typeIdOf(r[1]) || 1, cat: CH_CAT[r[2]] || 1, power: r[3] || null, acc: r[4] || null, pp: r[5], prio: r[6], gen: 9, eff: r[7], hits: 1, flag: 0 });
      MVID = null;
      m = MOVE.get(id);
    }
    CHMV.set(m.id, r);
    return m.id;
  });
  CHPID = new Map();
  CHNAME = new Map();
  const learn = {}, sids = new Set();
  for (const k in d.learn) {
    const e = d.pk[k];
    if (!e) continue;
    const pid = chMon(e[0]).pid;
    if (!pid || !MON.has(pid)) continue;
    CHPID.set(e[0], pid);
    if (!CHNAME.has(pid)) CHNAME.set(pid, e[0]);
    const L = d.learn[k].map((i) => ids[i]).filter(Boolean);
    learn[pid] = learn[pid] ? [[], [...new Set([...learn[pid][1], ...L])], [], [], []] : [[], L, [], [], []];
    sids.add(MON.get(pid).sid);
  }
  for (const k in d.pk) if (d.pk[k].length > 3) { const p = chMon(d.pk[k][0]).pid; if (p && !CHNAME.has(p)) CHNAME.set(p, d.pk[k][0]); } // Megas
  const gd = { id: CHAMP, learn, tm: {}, enc: [], areas: [], flavor: {}, held: {}, boss: [] };
  prepGame(gd);
  C.dex[99] = [...sids].sort((a, b) => a - b).map((sid) => [sid, sid]);
  const bytes = new Uint8Array(Math.ceil((SP.length + 8) / 8));
  for (const sid of sids) bytes[sid >> 3] |= 1 << (sid & 7);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  gameById(CHAMP).avail = btoa(s);
  return gd;
}
// a team-sheet species name for one of the app's Pokémon ('Floette-Eternal', 'Indeedee-F')
const champName = (pid) => CHNAME.get(pid) || (MON.get(pid) ? sdName(pid) : '');
// Champions' items in the app's terms; items the app doesn't know get an entry of their own
function champItems() {
  const ids = [], f = {};
  CGD.items.forEach(([name, desc], i) => {
    let id = chItemId(name);
    if (!id) {
      id = 90000 + i;
      ITEMS.byId.set(id, { id, en: name, de: name, g: 'hold', cost: 0, fling: 0, ic: -1, eff: desc });
      if (CH_ITID) CH_ITID.set(bid(name), id);
      SDKEYS = null;
    }
    ids.push(id);
    if (desc) f[id] = desc;
  });
  return { a: ids, set: new Set(ids), f, d: {} };
}
// usage numbers per Pokémon in the shape the team builder already reads
function champUsage() {
  const u = (CGD.usage || {}).vgc;
  if (!u) return { m: '', p: {} };
  const p = {};
  for (const [name, e] of Object.entries(u.p)) {
    const pid = CHPID.get(name) || chMon(name).pid;
    if (!pid || p[pid]) continue;
    const mvIds = e[3].map(([n, x]) => [moveOf(n) ? moveOf(n).id : 0, x]).filter((r) => r[0]);
    const sp = e[4][0];
    p[pid] = ['VGC', e[0], e[1].map(([n, x]) => [chItemId(n), x]).filter((r) => r[0]), e[2].map(([n, x]) => [abilIdOf(n), x]).filter((r) => r[0]), mvIds, sp ? [sp[0], spArr(sp[1])] : null, []];
  }
  return { m: u.month || '', p };
}
function moveIdByName(n) { const m = moveOf(n); return m ? m.id : 0; }
const spArr = (s) => { const a = String(s || '').split('/').map((x) => clampN(x, 0, SP_MAX)); return a.length === 6 ? a : Array(6).fill(0); };
const spText = (arr) => arr.map((x, i) => (x ? `${x} ${t('statsShort')[i]}` : '')).filter(Boolean).join(' · ');
// stat points to EVs (what the battle engine and other games understand) and back
const spToEv = (x) => (x ? Math.min(252, x * 8 - 4) : 0);
const evToSp = (x) => (x ? Math.min(SP_MAX, Math.round((x + 4) / 8)) : 0);
function spFit(arr) { // keep within 66 in total, trimming the smallest first
  const a = arr.map((x) => clampN(x, 0, SP_MAX));
  let over = a.reduce((s, x) => s + x, 0) - SP_TOTAL;
  while (over > 0) { const i = a.reduce((b, x, k) => (x && (a[b] === 0 || x < a[b]) ? k : b), 0); const d = Math.min(a[i], over); a[i] -= d; over -= d; }
  return a;
}

// the builds of one Pokémon for Doubles ('vgc') or Singles ('bss')
function champBuildsOf(pid, fmt) {
  if (!CGD) return [];
  const m = MON.get(pid), names = [champName(pid), m ? SP[m.sid].name : ''].filter(Boolean);
  for (const n of names) { const b = (CGD.builds[n] || {})[fmt]; if (b && b.length) return b; }
  return [];
}
// why a Pokémon has no builds: new in this regulation (no ladder numbers yet) or too rarely played
function champNoBuilds(pid) {
  const ch = CH || champCached(), up = ch && CGD && (ch.updates || []).find((u) => u.reg === CGD.reg);
  if (!up) return t('chBuildsNone');
  const id = String(champName(pid)).toLowerCase().replace(/[^a-z0-9]/g, '');
  return ((up.add || {}).pokemon || []).includes(id) ? t('chBuildsNew', CGD.reg) : t('chBuildsRare');
}
function champBuildCard(b, k, act, head) {
  const iid = b.i ? chItemId(b.i) : 0, aid = b.a ? abilIdOf(b.a) : 0, n = natureOf(b.n), S = t('statsShort');
  const nat = b.n ? `${natureName(b.n)}${n && n[1] !== n[2] ? ` <span class="up">+${esc(S[n[1] - 1])}</span> <span class="dn">−${esc(S[n[2] - 1])}</span>` : ''}` : '';
  const src = !b.src ? '' : b.src === 'ots' ? t('chFromSheets', b.c, b.t) : b.u != null && b.u < 1 ? t('chFromRare', pct(b.u))
    : b.p != null && b.i ? t('chFromUsage', pct(b.p)) : t('chFromUsage0');
  const moves = b.m.map((x) => { const o = moveOf(x), mo = o ? mv(o.id) : null; return `<span style="--tc:${TCOL[mo ? mo.type : 0]}"><i></i>${esc(mo ? mo.name : x)}</span>`; }).join('');
  return `<div class="bcard2">${head || ''}${src ? `<div class="bc-src">${esc(src)}</div>` : ''}
    <div class="bc-it">${b.i ? `${itemIcon(iid, 28)}<b>${esc(iid ? itemName(iid) : b.i)}</b>` : '<b>—</b>'}</div>
    <div class="bc-l">${esc(aid ? abilName(aid) : b.a)}${nat ? ` · ${nat}` : ''}</div>
    ${b.sp ? `<div class="bc-sp">${esc(spText(spArr(b.sp)))}</div>` : ''}
    <div class="bc-mv">${moves}</div>
    ${act ? `<button class="btn sm" data-act="${act}" data-b="${k}">${esc(t('chBuildUse'))}</button>` : ''}</div>`;
}
// a build onto a team member: what is usable stays, the rest is left as it was
function applyChampBuild(mb, b) {
  if (b.i) { const id = chItemId(b.i); if (id && (!IG[CHAMP] || IG[CHAMP].set.has(id))) mb.item = id; }
  const legal = abilOf(MON.get(mb.pid)).map((x) => x.a), aid = abilIdOf(b.a);
  if (aid && legal.includes(aid)) mb.ab = aid;
  const can = learnable(mb.pid), ms = b.m.map((x) => (moveOf(x) || {}).id).filter((id) => id && can.has(id)).slice(0, 4);
  if (ms.length) mb.mv = ms;
  if (natureOf(b.n)) mb.nat = b.n;
  if (b.sp) mb.ev = spFit(spArr(b.sp));
  mb.lv = 50;
  mb.iv = Array(6).fill(31);
}
function champMemberFromSet(s) {
  const pid = CHPID.get(s.s) || chMon(s.s).pid;
  if (!pid || !MON.has(pid)) return null;
  const mb = newMember(pid, 50);
  applyChampBuild(mb, { i: s.i, a: s.a, n: s.n, sp: s.sp, m: s.m });
  return mb;
}
// the rules a Champions team has to keep
function champRules(team) {
  const out = [], seen = new Map(), items = new Map();
  for (const mb of team) {
    const sid = MON.get(mb.pid).sid;
    if (seen.has(sid)) out.push(['bad', t('chDupSpecies', spName(sid))]);
    seen.set(sid, 1);
    if (mb.item) { if (items.has(mb.item)) out.push(['bad', t('chDupItem', itemName(mb.item))]); items.set(mb.item, 1); }
  }
  const megas = team.filter((mb) => champMegaOf(mb)).length;
  if (megas > 1) out.push(['info', t('chMegaN', megas)]);
  return out;
}
// the Mega Evolution a member's held item unlocks: [mega entry, its app Pokémon or 0]
function champMegaOf(mb) {
  if (!CGD || !mb.item) return null;
  const it = itemObj(mb.item), name = it ? it.en : '', base = SP[MON.get(mb.pid).sid].name;
  for (const k in CGD.pk) {
    const e = CGD.pk[k];
    if (e.length > 3 && e[4] === name && (e[3] === base || bid(e[3]) === bid(base))) return [e, chMon(e[0]).pid];
  }
  return null;
}
function champMegaStats(mb, e) {
  const n = natureOf(mb.nat), s = e[5];
  const mod = (i, x) => (n && n[1] !== n[2] ? (n[1] === i + 1 ? Math.floor((x * 110) / 100) : n[2] === i + 1 ? Math.floor((x * 90) / 100) : x) : x);
  return { hp: s[0] + mb.ev[0] + 75, atk: mod(1, s[1] + mb.ev[1] + 20), def: mod(2, s[2] + mb.ev[2] + 20), spa: mod(3, s[3] + mb.ev[3] + 20), spd: mod(4, s[4] + mb.ev[4] + 20), spe: mod(5, s[5] + mb.ev[5] + 20) };
}
function champMegaHtml(mb) {
  const mg = champMegaOf(mb);
  if (!mg) return '';
  const [e, pid] = mg, st = champMegaStats(mb, e), S = t('statsShort'), tys = e[2].map(typeIdOf).filter(Boolean), aid = abilIdOf(e[6]);
  return `<h3 class="sh">${esc(t('chMega'))}<b>${esc(t('chMegaSub'))}</b></h3><div class="card"><div class="cmega">${chSpr(pid || mb.pid, 56)}<div class="grow"><b>${esc(chMon(e[0]).label)}</b>${pills(tys, 'xs')}${aid ? `<small>${esc(abilName(aid))}</small>` : e[6] ? `<small>${esc(e[6])}</small>` : ''}</div></div>
    <div class="sgrid" style="--n:6">${STAT_KEYS.map((k, i) => `<div><span>${esc(S[i])}</span><b>${st[k]}</b></div>`).join('')}</div></div>`;
}
// a meta team or build into the team builder: switches to Champions first
async function champToTeams(make) {
  if (!isChamp()) await setGame(CHAMP);
  if (!isChamp()) return;
  make();
}
function champCopyTeam(tm0) {
  champToTeams(() => {
    const arr = teams(), mons = tm0.sets.map(champMemberFromSet).filter(Boolean);
    const tm = { id: 't' + Date.now().toString(36), name: t('chTeamName', arr.filter((x) => x.game === CHAMP).length + 1), game: CHAMP, mons };
    arr.push(tm);
    saveTeams(arr);
    closeSheet();
    setTab('team');
    push(viewTeam(tm.id));
    toast(t('chTeamCopied', tm.name));
  });
}
function champAddBuild(name, b) {
  champToTeams(() => {
    const mb0 = champMemberFromSet({ s: name, i: b.i, a: b.a, n: b.n, sp: b.sp, m: b.m });
    if (!mb0) return;
    const mine = teams().filter((x) => x.game === CHAMP && x.mons.length < 6);
    const put = (tm) => {
      const arr = teams(), t2 = arr.find((x) => x.id === tm.id);
      if (t2.mons.some((x) => MON.get(x.pid).sid === MON.get(mb0.pid).sid)) { toast(t('chSpeciesTaken', monName(mb0.pid))); return; }
      t2.mons.push(mb0);
      saveTeams(arr);
      closeSheet();
      setTab('team');
      push(viewTeam(t2.id));
      toast(t('chAdded', t2.name));
    };
    const fresh = () => { const arr = teams(); const tm = { id: 't' + Date.now().toString(36), name: t('teamName', arr.filter((x) => x.game === CHAMP).length + 1), game: CHAMP, mons: [] }; arr.push(tm); saveTeams(arr); put(tm); };
    if (!mine.length) { fresh(); return; }
    openSheet(t('chAddTo'), `<div class="list">${mine.map((tm) => `<button class="lrow" data-t="${tm.id}"><span class="grow">${esc(tm.name)}<span class="minis team-minis">${tm.mons.map((x) => spr(x.pid, 40, x.shiny)).join('')}</span></span>${ICON.chev}</button>`).join('')}<button class="lrow" data-t="new"><span class="grow" style="color:var(--accent)">${esc(t('chAddNew'))}</span></button></div>`, (e) => {
      const el = e.target.closest('[data-t]');
      if (!el) return;
      if (el.dataset.t === 'new') fresh(); else put(mine.find((x) => x.id === el.dataset.t));
    });
  });
}
// one meta team: its six builds, a link to the replay, and a copy for the team builder
function champTeamSheet(tm0) {
  const cards = tm0.sets.map((s, k) => { const m = chMon(s.s); return champBuildCard(s, k, '', `<div class="bc-head">${chSpr(m.pid, 44)}<b>${esc(m.label)}</b>${pills(chTypes(CH || { pokemon: {} }, s.s), 'xs')}</div>`); }).join('');
  openSheet(t('chRating', tm0.r), `<div class="csh"><p class="note" style="margin-top:0">${esc(chDayY(chT(tm0.d + 'T00:00Z')))}</p><div class="ctms">${cards}</div>
    <div class="pad cbtn"><button class="btn" data-act="copy">${esc(t('chTeamCopy'))}</button> <a class="btn sec" href="https://replay.pokemonshowdown.com/${esc(tm0.id)}" target="_blank" rel="noopener">${esc(t('chWatch'))}</a></div></div>`, (e) => {
    if (e.target.closest('[data-act=copy]')) champCopyTeam(tm0);
  });
}
const champTeamRow = (tm0, k) => `<button class="lrow cteam" data-act="cteam" data-k="${k}"><span class="grow"><span class="minis team-minis">${tm0.sets.map((s) => chSpr(chMon(s.s).pid, 40)).join('')}</span><small>${esc(t('chRating', tm0.r))} · ${esc(chDay(chT(tm0.d + 'T00:00Z')))}</small></span>${ICON.chev}</button>`;

