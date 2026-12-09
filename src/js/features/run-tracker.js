/* ---------------- run tracker ---------------- */
// progress per game: the story step of the last trainer you beat, plus an optional Nuzlocke log per place
const MAJOR = new Set(['gym', 'trials', 'e4', 'champ']);
// the run can be switched off in the settings; the progress stays saved
const runOn = () => store.get('runon', true) !== false;
const runData = () => !!(GD && GD.prog && GD.boss.length);
const runAvail = () => runOn() && runData();
const RULES0 = { dupes: true, shiny: true, gifts: false, cap: true };
function runOf() {
  const all = store.get('run', {}), r = Object.assign({ step: -1, x: {}, nuz: false, log: {}, team: '', d: {}, extra: [] }, JSON.parse(JSON.stringify(all[G.id] || {})));
  r.rules = Object.assign({}, RULES0, r.rules || {});
  return r;
}
function saveRun(r) { const all = store.get('run', {}); if (!r.t0) r.t0 = Date.now(); all[G.id] = r; store.set('run', all); }
function stepOf(bi) { const ks = bossStep(bi); if (!ks) return null; const v = ks.filter((k) => k >= 0); return v.length ? Math.min(...v) : null; }
function isBeaten(bi, r = runOf()) { const k = stepOf(bi); return k != null ? k <= r.step : !!r.x[vsKey(GD.boss[bi])]; }
function nextBoss(r = runOf()) {
  let best = -1, bk = Infinity;
  GD.boss.forEach((b, i) => { if (!MAJOR.has(b.c)) return; const k = stepOf(i); if (k != null && k > r.step && k < bk) { bk = k; best = i; } });
  return best;
}
function setBeaten(bi, on) {
  const r = runOf(), k = stepOf(bi), key = vsKey(GD.boss[bi]);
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
const capOf = (bi) => Math.max(0, ...GD.boss[bi].p.map((p) => p[1]));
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

