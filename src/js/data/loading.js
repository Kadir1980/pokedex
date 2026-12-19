/* ---------------- data ---------------- */
let C, INF, G, GD, DE = null, FILES = null, AV = new Uint8Array(200), CHART = null, CHART_GEN = 0;
const EVO_FROM = new Map(), EVO_TO = new Map(), CNT = new Map(), CHAINLV = new Map();
const MON = new Map(), SP = [], MOVE = new Map(), ABIL = new Map(), TYPE = new Map(), PT = new Map(), PS = new Map(), PA = new Map(), CHG = new Map(), MC = new Map(), GAMES = {}, DEG = {};
let SPC, SPP, ARC, ARP, NMON;
let TOP = true;
try { TOP = window.top === window; } catch (e) { TOP = false; }
const IN_CLAUDE = !TOP || !!window.claude;
const SWMODE = 'serviceWorker' in navigator && window.isSecureContext && !IN_CLAUDE;
const vq = (p) => (SWMODE && FILES && FILES.f && FILES.f[p] ? `${p}?v=${FILES.f[p]}` : p);

async function getJSON(url, onBytes) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ' ' + r.status);
  if (!r.body || !r.body.getReader) return r.json();
  const reader = r.body.getReader(), parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    n += value.length;
    if (onBytes) onBytes(n);
  }
  return JSON.parse(await new Blob(parts).text());
}

function indexData() {
  C.types.forEach(([id, name, gen]) => TYPE.set(id, { id, name, gen }));
  TYPE.set(10001, { id: 10001, name: '???', gen: 2 });
  NMON = C.mon.length;
  C.mon.forEach((r, i) => MON.set(r[0], { pid: r[0], sid: r[1], name: r[2], label: r[3], types: r[4], stats: r[5], abil: r[6], h: r[7], w: r[8], exp: r[9], evs: r[10], px: r[11], idx: i }));
  C.species.forEach((r) => { SP[r[0]] = { sid: r[0], name: r[1], genus: r[2], gen: r[3], capture: r[4], happy: r[5], gender: r[6], hatch: r[7], growth: r[8], egg: r[9], chain: r[10], flags: r[11], forms: r[12] }; });
  INF.moves.forEach((r) => MOVE.set(r[0], { id: r[0], name: r[1], type: r[2], cat: r[3], power: r[4], acc: r[5], pp: r[6], prio: r[7], gen: r[8], eff: r[9], hits: r[10] || 1, flag: r[11] || 0 }));
  for (const c in INF.evo) for (const [fp, tp, ms] of INF.evo[c]) {
    if (!EVO_FROM.has(fp)) EVO_FROM.set(fp, []);
    EVO_FROM.get(fp).push([tp, ms]);
    if (!EVO_TO.has(tp)) EVO_TO.set(tp, []);
    EVO_TO.get(tp).push([fp, ms]);
  }
  INF.abil.forEach((r) => ABIL.set(r[0], { id: r[0], name: r[1], eff: r[2], gen: r[3] }));
  const add = (map, k, v) => { let a = map.get(k); if (!a) map.set(k, (a = [])); a.push(v); };
  C.past.types.forEach(([p, g, ts]) => add(PT, p, [g, ts]));
  PT.forEach((a) => a.sort((x, y) => x[0] - y[0]));
  C.past.stats.forEach(([p, g, s, v]) => add(PS, p, [g, s, v]));
  C.past.abil.forEach(([p, g, slot, a, h]) => add(PA, p, [g, slot, a, h]));
  INF.moveChg.forEach((r) => add(CHG, r[0], r.slice(1)));
  [SPC, SPP] = C.atlas.spr;
  [ARC, ARP] = C.atlas.art;
  let css = '';
  for (let s = 0; s * SPP < NMON; s++) css += `.s${s}{background-image:url(${vq(`img/spr-${s}.webp`)});background-size:${SPC * 100}% ${Math.ceil(Math.min(SPP, NMON - s * SPP) / SPC) * 100}%}`;
  for (let s = 0; s * ARP < NMON; s++) css += `.a${s}{background-image:url(${vq(`img/art-${s}.webp`)});background-size:${ARC * 100}% ${Math.ceil(Math.min(ARP, NMON - s * ARP) / ARC) * 100}%}`;
  // shiny pictures sit in the same cells of their own sheets; the browser only fetches a sheet once a shiny shows up
  for (let s = 0; s * SPP < NMON; s++) css += `.spr.shy.s${s}{background-image:url(${vq(`img/sps-${s}.webp`)})}`;
  for (let s = 0; s * ARP < NMON; s++) css += `.art.shy.a${s}{background-image:url(${vq(`img/ars-${s}.webp`)})}`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);
}

function prepGame(d) {
  d.byPid = new Map();
  d.byArea = new Map();
  for (const e of d.enc) {
    if (!d.byPid.has(e[0])) d.byPid.set(e[0], []);
    d.byPid.get(e[0]).push(e);
    if (!d.byArea.has(e[2])) d.byArea.set(e[2], []);
    d.byArea.get(e[2]).push(e);
  }
  d.moveSet = new Set();
  for (const pid in d.learn) {
    const [L, M, E, Tt, O] = d.learn[pid];
    L.forEach((x) => d.moveSet.add(x[1]));
    M.forEach((x) => d.moveSet.add(x));
    E.forEach((x) => d.moveSet.add(x));
    Tt.forEach((x) => d.moveSet.add(x));
    O.forEach((x) => d.moveSet.add(x[1]));
  }
  for (const k in d.tm) d.moveSet.add(+k);
}

const gameById = (id) => C.games.find((g) => g.id === id) || C.games.find((g) => g.id === 'sv');
async function loadGame(id, onBytes) {
  const g = gameById(id);
  if (!GAMES[g.id]) {
    if (g.id === CHAMP) {
      const d = await cgdReady();
      if (!d) throw new Error('Pokémon Champions data unavailable');
      GAMES[g.id] = champPrep(d);
    } else {
      const d = await getJSON(vq(`data/game-${g.id}.json`), onBytes);
      prepGame(d);
      GAMES[g.id] = d;
    }
  }
  G = g;
  GD = GAMES[g.id];
  MC.clear();
  CNT.clear();
  CHAINLV.clear();
  const s = atob(g.avail);
  AV = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) AV[i] = s.charCodeAt(i);
}
async function ensureDE(onBytes) {
  if (LANG !== 'de') return;
  if (!DE) DE = await getJSON(vq('data/de.json'), onBytes);
  if (G && !DEG[G.id]) DEG[G.id] = G.id === CHAMP ? { areas: [], flavor: {} } : await getJSON(vq(`data/de-game-${G.id}.json`), onBytes);
}
const inGame = (sid) => !!(AV[sid >> 3] & (1 << (sid & 7)));
const isDE = () => LANG === 'de' && !!DE;

/* names in the chosen language */
const spName = (sid) => (isDE() && DE.sp[sid] ? DE.sp[sid][0] : SP[sid].name);
const genus = (sid) => (isDE() && DE.sp[sid] ? DE.sp[sid][1] : SP[sid].genus);
function monName(pid) {
  const m = MON.get(pid);
  if (!isDE()) return m.name;
  const f = DE.forms[pid];
  return f ? f[0] : spName(m.sid);
}
const formLabel = (pid) => (isDE() && DE.forms[pid] ? DE.forms[pid][1] : MON.get(pid).label);
const moveName = (id) => (isDE() && DE.moves[id] ? DE.moves[id][0] : (MOVE.get(id) || { name: '?' }).name);
const moveDesc = (id) => (isDE() && DE.moves[id] && DE.moves[id][1] ? DE.moves[id][1] : (MOVE.get(id) || { eff: '' }).eff);
const abilName = (id) => (isDE() && DE.abil[id] ? DE.abil[id][0] : (ABIL.get(id) || { name: '?' }).name);
const abilDesc = (id) => (isDE() && DE.abil[id] && DE.abil[id][1] ? DE.abil[id][1] : (ABIL.get(id) || { eff: '' }).eff);
// German item names that changed over the years, so a search for the name a player knows still finds
// the item: id -> [old name, the game it was renamed in]. Add more when they turn up.
const ITEM_OLD_DE = { 230: ['Seegesang', 'Schwert & Schild'] };
const itemOldNames = (id) => (ITEM_OLD_DE[id] ? ITEM_OLD_DE[id][0] : '');
function itemName(id) {
  const ig = G && IG[G.id], o = itemObj(id);
  if (!isDE() && ig && ig.n && ig.n[id]) return ig.n[id]; // Generation 1-2 spellings
  return (isDE() && (DE.items[id] || (o && o.de))) || INF.items[id] || (o && o.en) || '';
}
const tname = (tid) => (isDE() && DE.types[tid]) || (TYPE.get(tid) || { name: '???' }).name;
const eggName = (id) => (isDE() && DE.egg[id]) || C.egg[id] || '';
// the official experience group names, and how much experience level 100 takes
const GROWTH = { en: { 1: 'Slow', 2: 'Medium Fast', 3: 'Fast', 4: 'Medium Slow', 5: 'Erratic', 6: 'Fluctuating' }, de: { 1: 'Langsam', 2: 'Mittelschnell', 3: 'Schnell', 4: 'Mittellangsam', 5: 'Unregelmäßig', 6: 'Schwankend' } };
const GROWTH_MAX = { 1: 1250000, 2: 1000000, 3: 800000, 4: 1059860, 5: 600000, 6: 1640000 };
const growthName = (id) => GROWTH[isDE() ? 'de' : 'en'][id] || C.growth[id] || '';
const methodName = (id) => (id === 903 ? t('teraPokemon') : (isDE() && DE.methods[id]) || INF.methods[id] || 'Wild');
// 9000 + type id: the Tera type of a wild Tera Pokémon in Scarlet & Violet
const condName = (id) => (id > 9000 && id < 9100 ? t('teraOf', tname(id - 9000)) : (isDE() && DE.conds[id]) || INF.conds[id] || '');
const gameName = (g) => (isDE() && DE.games[g.id] ? DE.games[g.id][0] : g.name);
const gameShort = (g) => (isDE() && DE.games[g.id] ? DE.games[g.id][1] : g.short);
const verName = (v) => (isDE() && DE.vers[v[0]]) || v[1];
const dexName = (d) => (isDE() && DE.dex[d[0]]) || d[1];
const shortDex = (n) => n.replace(/^(Original|Updated|Extended|New|Erweitertes|Aktualisiertes|Neue)\s+/, '');
const areaName = (i) => (isDE() && DEG[G.id] && DEG[G.id].areas[i]) || GD.areas[i];
const flavorOf = (sid) => (isDE() && DEG[G.id] ? DEG[G.id].flavor[sid] : GD.flavor[sid]) || [];
const bossName = (n) => {
  if (!isDE()) return n;
  if (DE.boss[n]) return DE.boss[n];
  const m = n.match(/^(.*) \(rematch\)$/);
  return m ? `${DE.boss[m[1]] || m[1]} (Revanche)` : n;
};
const bossLoc = (l) => (isDE() && DE.bossLoc[l]) || l;
const machine = (s) => (LANG === 'de' ? String(s).replace(/^HM/, 'VM').replace(/^TR/, 'TP') : s);
const evoText = (m) => (LANG === 'de' && m[3] ? m[3] : m[0]);
// can this way of evolving be used in the game picked? (PokéAPI lists Legends: Arceus' item uses, like Metal Coat
// for Scizor or the Linking Cord, from that game on; Scarlet & Violet still trade for them)
const PLA_ONLY = /^Use (Linking Cord|Metal Coat|Protector|Electirizer|Magmarizer|Upgrade|Dubious Disc|Reaper Cloth|Razor Claw|Razor Fang|Oval Stone)\b/;
const evoHere = (m) => m[1] <= G.vgo && (!m[2].length || m[2].some((r) => G.regions.includes(r))) && !(G.gen > 7 && /affection/i.test(m[0])) && !(m[1] === 26 && G.id !== 'pla' && PLA_ONLY.test(m[0]));

function typesOf(m) {
  const p = PT.get(m.pid);
  if (p) for (const [g, ts] of p) if (g >= G.gen) return ts;
  return m.types;
}
function statsOf(m) {
  const s = m.stats.slice();
  let special = null;
  const p = PS.get(m.pid);
  if (p) {
    const best = {};
    for (const [g, st, v] of p) if (g >= G.gen && (!best[st] || g < best[st][0])) best[st] = [g, v];
    for (const st in best) { if (+st === 9) special = best[st][1]; else if (st >= 1 && st <= 6) s[st - 1] = best[st][1]; }
  }
  return { s, special: special ?? s[3] };
}
const gameHasAbil = () => G.gen >= 3 && G.id !== 'lgpe' && G.id !== 'pla'; // Let's Go and Legends: Arceus have none
function abilOf(m) {
  if (!gameHasAbil()) return [];
  const slots = {};
  let i = 1;
  for (const [a, h] of m.abil) { if (h) slots[3] = { a, h: 1 }; else slots[i++] = { a, h: 0 }; }
  const p = PA.get(m.pid);
  if (p) {
    const best = {};
    for (const [g, slot, a, h] of p) if (g >= G.gen && (!best[slot] || g < best[slot][0])) best[slot] = [g, a, h];
    for (const sl in best) { if (best[sl][1] == null) delete slots[sl]; else slots[sl] = { a: best[sl][1], h: best[sl][2] }; }
  }
  return Object.keys(slots).sort().map((k) => slots[k]);
}
const PHYS = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]);
function mv(id) {
  let o = MC.get(id);
  if (o) return o;
  const m = MOVE.get(id);
  if (!m) return null;
  o = { ...m, name: moveName(id), eff: moveDesc(id) };
  const rows = CHG.get(id);
  if (rows) {
    ['type', 'power', 'pp', 'acc', 'prio'].forEach((f, i) => {
      let best = null;
      for (const r of rows) if (r[0] > G.vgo && r[i + 1] != null && (!best || r[0] < best[0])) best = r;
      if (best) o[f] = best[i + 1];
    });
  }
  if (G.id === CHAMP) {
    const r = CHMV.get(id);
    if (r) { o.type = typeIdOf(r[1]) || o.type; o.cat = CH_CAT[r[2]] || o.cat; o.power = r[3] || null; o.acc = r[4] || null; o.pp = r[5] || o.pp; o.prio = r[6] || 0; if (!o.eff && r[7]) o.eff = r[7]; }
  }
  if (G.gen <= 3 && o.cat !== 1) o.cat = o.type === 10001 ? 1 : PHYS.has(o.type) ? 2 : 3;
  MC.set(id, o);
  return o;
}
function typeIds() { return C.types.filter((x) => x[2] <= G.gen && x[0] <= 18).map((x) => x[0]); }
function chart() {
  if (CHART && CHART_GEN === G.gen) return CHART;
  CHART = {};
  for (let a = 1; a <= 18; a++) {
    CHART[a] = {};
    for (let d = 1; d <= 18; d++) {
      let v = C.chart[a - 1][d - 1], best = null;
      for (const r of C.chartPast) if (r[0] === a && r[1] === d && r[3] >= G.gen && (!best || r[3] < best[3])) best = r;
      if (best) v = best[2];
      CHART[a][d] = v / 2;
    }
  }
  CHART_GEN = G.gen;
  return CHART;
}
function defense(types) {
  const ch = chart(), out = {};
  for (const a of typeIds()) {
    let x = 1;
    for (const d of types) if (d <= 18) x *= ch[a][d];
    out[a] = x;
  }
  return out;
}

