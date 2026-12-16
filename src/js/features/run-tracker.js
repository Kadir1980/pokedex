/* ---------------- run tracker ---------------- */
// progress per game: the story step of the last trainer you beat, plus an optional Nuzlocke log per place
const MAJOR = new Set(['gym', 'trials', 'e4', 'champ']);
// the run can be switched off in the settings; the progress stays saved
const runOn = () => store.get('runon', true) !== false;
const runData = () => !!(GD && GD.prog && GD.boss.length);
const runAvail = () => runOn() && runData();
const RULES0 = { dupes: true, shiny: true, gifts: false, cap: true, all: true };
function runOf() {
  const all = store.get('run', {}), r = Object.assign({ step: -1, x: {}, nuz: false, log: {}, team: '', d: {}, extra: [] }, JSON.parse(JSON.stringify(all[G.id] || {})));
  r.rules = Object.assign({}, RULES0, r.rules || {});
  return r;
}
function saveRun(r) { const all = store.get('run', {}); if (!r.t0) r.t0 = Date.now(); all[G.id] = r; store.set('run', all); }
// Which battles the story makes you fight, and which are optional after the credits. The story ends with the
// Champion, except where the credits roll later; rematches and battles placed after the end are optional.
// Challenge Mode teams (Black 2 & White 2) are another difficulty of the same fight, not a battle of their own.
const RUN_END = { bw: 'gh', sv: 'arv' };
const RUN_POST = { xy: ['c2'], usum: ['f4'] };
function ownStep(bi) {
  const pr = GD.prog, id = GD.boss[bi].id;
  if (!pr) return null;
  for (const x of [id, id.replace(/c$/, 'n'), id.replace(/_?\d+$/, ''), id.replace(/\d+$/, '1')]) {
    const ks = pr.s.map((st) => st.indexOf(x)).filter((k) => k >= 0);
    if (ks.length) return Math.min(...ks);
  }
  return null;
}
const KINDS = new WeakMap();
function fightKind(bi) {
  if (!KINDS.has(GD)) {
    const pr = GD.prog, endId = RUN_END[G.id], post = RUN_POST[G.id] || [];
    const champ = GD.boss.map((b, i) => (b.c === 'champ' ? ownStep(i) : null)).filter((k) => k != null);
    const fromId = endId && pr ? pr.s.map((st) => st.indexOf(endId)).filter((k) => k >= 0) : [];
    const end = fromId.length ? Math.min(...fromId) : champ.length ? Math.min(...champ) : Infinity;
    KINDS.set(GD, GD.boss.map((b, i) => {
      if (b.c === 'challenge') return 'skip';
      if (post.includes(b.id) || b.c === 'rematch' || /rematch/i.test(b.n)) return 'post';
      if (VS_GROUP[b.c] === 'gym') return 'story';
      const k = ownStep(i);
      return k == null || k > end ? 'post' : 'story';
    }));
  }
  return KINDS.get(GD)[bi];
}
function stepOf(bi) { const ks = bossStep(bi); if (!ks) return null; const v = ks.filter((k) => k >= 0); return v.length ? Math.min(...v) : null; }
// story battles count by how far the story got; optional ones are ticked off one by one
function isBeaten(bi, r = runOf()) { const k = fightKind(bi) === 'story' ? stepOf(bi) : null; return k != null ? k <= r.step : !!r.x[vsKey(GD.boss[bi])]; }
function nextBoss(r = runOf()) {
  let best = -1, bk = Infinity;
  GD.boss.forEach((b, i) => { if (!MAJOR.has(b.c) || fightKind(i) !== 'story') return; const k = stepOf(i); if (k != null && k > r.step && k < bk) { bk = k; best = i; } });
  return best;
}
// with "all battles" on: the next battle of the story of any kind (rival, villain, gym…)
function nextFight(r = runOf()) {
  if (!r.rules.all) return nextBoss(r);
  let best = -1, bk = Infinity;
  GD.boss.forEach((b, i) => { if (fightKind(i) !== 'story') return; const k = stepOf(i); if (k != null && k > r.step && k < bk) { bk = k; best = i; } });
  return best;
}
// story battles in order, one per step (versions and starter variants share one)
function storyFights() {
  const seen = new Map();
  GD.boss.forEach((b, i) => { if (fightKind(i) !== 'story') return; const k = stepOf(i); if (k != null && !seen.has(k)) seen.set(k, i); });
  return [...seen.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);
}
// optional battles after the credits, once per trainer and team
function postFights() {
  const seen = new Set();
  return GD.boss.map((b, i) => i).filter((i) => { if (fightKind(i) !== 'post') return false; const k = bossName(GD.boss[i].n) + '|' + capOf(i); if (seen.has(k)) return false; seen.add(k); return true; });
}
function setBeaten(bi, on) {
  const r = runOf(), k = fightKind(bi) === 'story' ? stepOf(bi) : null, key = vsKey(GD.boss[bi]);
  if (k != null) r.step = on ? Math.max(r.step, k) : Math.min(r.step, k - 1);
  else if (on) r.x[key] = 1;
  else delete r.x[key];
  if (on && !r.d[key]) r.d[key] = Date.now();
  for (const kk of Object.keys(r.d)) { const i = GD.boss.findIndex((b) => vsKey(b) === kk); if (i < 0 || !isBeaten(i, r)) delete r.d[kk]; } // battles that no longer count lose their date
  saveRun(r);
}
// Pokémon of the run: first encounters of places plus extra catches (shinies, gifts)
function runMons(r) {
  const out = [];
  for (const [a, x] of Object.entries(r.log)) if (x.s === 'caught' || x.s === 'dead') out.push({ p: x.p, s: x.s, a: +a, t: x.t });
  r.extra.forEach((x, k) => out.push({ p: x.p, s: x.s, a: x.a, k: x.k, ei: k, t: x.t }));
  return out;
}
// the team the run uses: the chosen one, or the only team of this game
function runTeam(r) {
  const tm = r.team && teamById(r.team);
  if (tm && tm.game === G.id) return tm;
  const mine = teams().filter((x) => x.game === G.id);
  return !r.team && mine.length === 1 ? mine[0] : null;
}
// the strongest Pokémon of a battle; rivals bring one of three teams, so only the one for your starter counts
const capOf = (bi) => Math.max(0, ...bossTeam(GD.boss[bi]).map((p) => p[1]));
const famOf = (pid) => SP[MON.get(pid).sid].chain;
// how many of the opponent's Pokémon at least one team member beats one on one
function readiness(tm, bi) {
  const team = bossTeam(GD.boss[bi], teamStarter(tm)), mine = tm.mons.map(memberFighter);
  return [team.filter((p) => { const fo = foeFighter(p); return mine.some((m) => duel(m, fo).win); }).length, team.length];
}
// places with a known story position, in story order
function storyAreas() {
  return [...GD.byArea.keys()].filter((a) => areaStory(a)).sort((a, b) => { const x = areaStory(a), y = areaStory(b); return x[0] - y[0] || x[1] - y[1]; });
}
const dayTxt = (ms) => new Date(ms).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
// places you can reach before the next big battle, and the species you can meet there
function reachable(r = runOf()) {
  const nb = nextBoss(r), lim = nb >= 0 ? stepOf(nb) : Infinity, out = new Set();
  for (const a of GD.byArea.keys()) { const st = areaStory(a); if (st && st[0] <= lim) out.add(a); }
  return out;
}
function catchableSet() {
  const out = new Set();
  for (const a of reachable()) for (const e of GD.byArea.get(a)) out.add(MON.get(e[0]).sid);
  return out;
}
const NZ = ['caught', 'missed', 'dead'];
const nzTag = (lg) => (lg ? `<span class="nzt nz-${lg.s}">${esc(t('nz_' + lg.s))}</span>` : '');

