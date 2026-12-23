/* ---------------- Battle Frontier: the map of a floor ----------------
   Like in The Binding of Isaac: rooms with doors between neighbours, a Gym Leader at the end of the longest way,
   treasure and other special rooms in dead ends. They are dug on a grid, but drawn as a trail through open country:
   every room is moved off its place, and paths wind between them. You start in the middle and only see the rooms next to those you
   have been in. You can walk back through every room you know, explore everything, or go on as soon as the Gym Leader
   is beaten, who only lets you in after the floor's rival or villain. Floors get bigger on the way up.
   A node: x, y (grid), px, py (place on the page), k (kind), to (neighbours), v (you have been in it), done (nothing left
   to do there). */
// three lanes of big rooms, far apart: the map is longer than the screen and scrolls
const FR_COLS = 3, FR_LINES = 13, FR_W = 390, FR_EDGE = 56, FR_PITCH = 172, FR_NEAR = [118, 142]; // how close two rooms may stand
// how many rooms with a battle a floor has, besides everything else
const frFights = (run) => (frFloor(run).league ? 3 : 4 + Math.round(run.floor * 0.75));

// The shape of a floor, a different one every time: a long trail, a tree of side ways, or ways that meet again.
// go: how eager a room is to dig on, meet: how often two ways may join
const FR_SHAPES = [{ go: 0.62, meet: 0 }, { go: 0.4, meet: 0.05 }, { go: 0.52, meet: 0.12 }, { go: 0.55, meet: 0.4 }];
// digs n rooms: from the middle outwards, seldom next to two others at once, so there are ways and dead ends
function frDig(n, { go, meet } = frRand(FR_SHAPES)) {
  const near = (c) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [c[0] + dx, c[1] + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < FR_COLS && y < FR_LINES);
  const key = (c) => c[0] + ',' + c[1];
  let best = null;
  for (let t = 0; t < 400; t++) {
    const start = [frInt(0, FR_COLS - 1), frInt(3, 9)], cells = [start], has = new Map([[key(start), 0]]);
    for (let q = [start], guard = 0; cells.length < n && guard < 400; guard++) {
      const c = q.length ? q.shift() : frRand(cells);
      for (const d of frShuffle(near(c))) {
        if (cells.length >= n || has.has(key(d))) continue;
        const touch = near(d).filter((x) => has.has(key(x))).length;
        if (touch > 1 && Math.random() > meet + t / 500) continue;
        if (Math.random() < go) continue;
        has.set(key(d), cells.length);
        cells.push(d);
        q.push(d);
      }
    }
    if (cells.length < n) continue;
    const to = cells.map((c) => near(c).map((x) => has.get(key(x))).filter((x) => x != null)), dist = frWays(to, 0);
    const ends = to.map((x, i) => i).filter((i) => i && to[i].length === 1).sort((a, z) => dist[z] - dist[a]);
    const score = ends.length * 2 + (ends.length ? dist[ends[0]] : 0) + Math.min(3, to[0].length) * 2;
    if (!best || score > best.score) best = { cells, to, dist, ends, score };
    if (ends.length >= 4 && dist[ends[0]] >= 4 && to[0].length >= 2) break;
  }
  return best;
}
// steps from a room to every other one; ok(i): rooms you may walk through
function frWays(to, from, ok = () => true) {
  const d = Array(to.length).fill(-1);
  d[from] = 0;
  for (const q = [from]; q.length;) { const i = q.shift(); if (i !== from && !ok(i)) continue; for (const j of to[i]) if (d[j] < 0) { d[j] = d[i] + 1; q.push(j); } }
  return d;
}

// Where the rooms stand on the page (x in percent of its width, y in pixels): the middle lane half a step lower, so
// every way is a long one; everything nudged a little, then pushed apart until nobody covers anybody. only: place just
// this one, the others stay.
function frLay(nodes, only) {
  const xs = nodes.map((n) => n.x), x0 = Math.min(...xs), span = Math.max(...xs) - x0, step = Math.min(139, (FR_W - 2 * FR_EDGE) / Math.max(1, span)), left = (FR_W - step * span) / 2;
  const P = nodes.map((n, i) => (only != null && i !== only ? [(n.px / 100) * FR_W, n.py] : [left + (n.x - x0) * step + (Math.random() - 0.5) * 44, (n.y + (n.x % 2 ? 0.5 : 0)) * FR_PITCH + (Math.random() - 0.5) * 50]));
  for (let t = 0; t < 160; t++) {
    let calm = true;
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const big = nodes[i].k === 'boss' || nodes[j].k === 'boss' ? 1.22 : 1, dx = (P[j][0] - P[i][0]) / (FR_NEAR[0] * big), dy = (P[j][1] - P[i][1]) / (FR_NEAR[1] * big), d = Math.cbrt(Math.abs(dx) ** 3 + Math.abs(dy) ** 3) || 0.01;
      if (d >= 1) continue;
      calm = false;
      const k = ((1 - d) / d) * 0.5, mi = only != null && i !== only ? 0 : 1, mj = only != null && j !== only ? 0 : 1;
      P[i][0] -= dx * k * FR_NEAR[0] * mi; P[i][1] -= (dy || 0.01) * k * FR_NEAR[1] * mi;
      P[j][0] += dx * k * FR_NEAR[0] * mj; P[j][1] += (dy || 0.01) * k * FR_NEAR[1] * mj;
    }
    P.forEach((p, i) => { const e = nodes[i].k === 'boss' ? 86 : FR_EDGE; p[0] = Math.max(e, Math.min(FR_W - e, p[0])); }); // the Gym Leader's room is bigger
    if (calm) break;
  }
  nodes.forEach((n, i) => { n.px = Math.round((P[i][0] / FR_W) * 1000) / 10; n.py = Math.round(P[i][1]); if (n.w == null) n.w = frInt(-14, 14); });
}

function frMakeMap(run) {
  const F = frFloor(run), f = run.floor;
  run.lastSign = run.sign;
  run.sign = frRollSign(run);
  // what this floor has, the rooms for the dead ends first; most floors have no special room or one
  const sp = [];
  if (Math.random() < (f ? 0.55 : 0.4)) sp.push(frRollSpecial(run));
  if (f > 3 && !F.league && sp.length && Math.random() < 0.25) sp.push(frRollSpecial(run, sp[0]));
  const ends = [...sp, 'mart', 'center'], inner = [];
  const foes = frShuffle(F.elites.slice()).slice(0, f > 4 && !F.league ? 2 : 1);
  if (Math.random() < 0.75) inner.push({ k: 'event' });
  // where the story has no rival or villain, somebody else stands in the way
  const fights = frFights(run) + (f > 4 && !F.league ? 2 : 1) - foes.length, kinds = Array.from({ length: fights }, (_, i) => (i % 2 ? 'trainer' : 'wild'));
  const mood = frMood(run, frBoss(frRegion(run.r), F.boss).t, run.map && run.map.mood && run.map.mood.land), meets = [];
  // somebody who could come along waits on every floor, from the fifth on two of them
  for (let k = 0; k < (f > 3 ? 2 : 1) + (run.charms.includes('flute') ? 1 : 0); k++) { const q = frMeetRoll(run, mood.land, meets.map((x) => x.pid)); if (!q) break; meets.push(q); inner.push({ k: 'meet' }); const j = kinds.lastIndexOf('wild'); if (kinds.length > 2) kinds.splice(j >= 0 ? j : 0, 1); }
  const n = 2 + ends.length + inner.length + foes.length + kinds.length, G2 = frDig(n);
  const nodes = G2.cells.map(([x, y], i) => ({ x, y, to: G2.to[i], k: '', d: G2.dist[i] }));
  Object.assign(nodes[0], { k: 'start', v: 1, done: 1 });
  const boss = G2.ends.length ? G2.ends[0] : G2.dist.indexOf(Math.max(...G2.dist));
  nodes[boss].k = 'boss';
  const free = (list) => list.filter((i) => !nodes[i].k), all = nodes.map((x, i) => i);
  for (const k of ends) { const e = free(G2.ends), c = e.length ? e : free(all).filter((i) => nodes[i].d > 1); nodes[frRand(c.length ? c : free(all))].k = k; }
  // a rival or villain stands further in, on the way to somewhere; the Gym Leader waits until they are beaten
  for (const b of foes) { const c = free(all).filter((i) => nodes[i].d > 1); Object.assign(nodes[frRand(c.length ? c : free(all))], { k: 'elite', b }); }
  // the first doors of a run lead into the tall grass, and one of them to somebody: a lone starter needs a friend
  if (!f && meets.length) { const c = free(nodes[0].to); nodes[c.length ? frRand(c) : frRand(free(all))].k = 'meet'; inner.splice(inner.findIndex((x) => x.k === 'meet'), 1); }
  if (!f) for (const i of free(nodes[0].to)) { nodes[i].k = 'wild'; const j = kinds.indexOf('wild'); if (j >= 0) kinds.splice(j, 1); else kinds.pop(); }
  const rest = frShuffle(free(all)), put = frShuffle([...inner.map((x) => x.k), ...kinds]);
  rest.forEach((i) => { nodes[i].k = put.pop() || 'wild'; });
  frLay(nodes);
  for (const q of meets) { const at = nodes.find((x) => x.k === 'meet' && !x.meet) || nodes[frRand(all.filter((i) => ['wild', 'trainer', 'event'].includes(nodes[i].k)))]; at.k = 'meet'; at.meet = q; }
  run.map = { lay: 2, mood, nodes, at: 0, prev: 0, boss: F.league ? [...F.e4, F.boss] : [F.boss], bi: 0, beat: 0 };
  run.node = 0;
}
const frBossNode = (run) => run.map.nodes.findIndex((n) => n.k === 'boss');
// the rooms you know: those you have been in and those behind their doors (all of them under clear skies)
const frKnown = (run) => { const N = run.map.nodes; return N.map((n, i) => i).filter((i) => N[i].v || (run.sign === 'sight' && N[i].k !== 'secret') || (run.charms.includes('atlas') && ['center', 'mart', 'boss'].includes(N[i].k)) || N[i].to.some((j) => N[j].v)); };
// the Gym Leader's door stays shut until every rival and villain of the floor is beaten
const frShut = (run) => run.map.nodes.some((n) => n.k === 'elite' && !n.done);
// the rooms you can walk to: known ones that are next to a room you have been in
const frReach = (run) => { const N = run.map.nodes; return N.map((n, i) => i).filter((i) => i !== run.map.at && (N[i].v || N[i].to.some((j) => N[j].v)) && !(N[i].k === 'boss' && frShut(run))); };
// the way there through rooms you have been in
function frPath(run, to) {
  const N = run.map.nodes, d = frWays(N.map((n) => n.to), to, (i) => N[i].v), out = [];
  for (let i = run.map.at; i !== to && d[i] > 0;) { i = N[i].to.filter((j) => d[j] >= 0 && (N[j].v || j === to)).reduce((a, z) => (d[z] < d[a] ? z : a)); out.push(i); if (out.length > 60) break; }
  return out;
}
// Back on the map: a room that is finished stays finished. Whoever has seen the whole floor finds a secret door.
function frToMap(run) {
  const N = run.map.nodes, n = N[run.map.at];
  if (n) {
    if (n.foe && n.k !== 'meet') n.done = 1; // whoever tested you still waits when you ran
    if (n.ev && n.ev.done) n.done = 1;
    if (n.sp && n.sp.done) n.done = 1;
  }
  run.phase = 'map';
  const left = N.filter((x) => !x.v && x.k !== 'boss').length;
  if (!left && !run.map.secret && run.floor < FR_FLOORS - 1) {
    run.map.secret = 1;
    const free = [];
    N.forEach((x, i) => { if (x.k !== 'boss') for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x.x + dx, Y = x.y + dy; if (X >= 0 && Y >= 0 && X < FR_COLS && Y < FR_LINES && !N.some((y) => y.x === X && y.y === Y)) free.push([X, Y, i]); } });
    if (free.length) { const [x, y, i] = free.sort((a, z) => Math.abs(a[0] - n.x) + Math.abs(a[1] - n.y) - Math.abs(z[0] - n.x) - Math.abs(z[1] - n.y))[0]; N.push({ x, y, to: [i], k: 'secret', d: N[i].d + 1 }); N[i].to.push(N.length - 1); frLay(N, N.length - 1); run.map.found = 1; }
  }
}
// on to the next floor, once its Gym Leader is beaten
function frDown(run) {
  run.floor++;
  run.sign = '';
  frHeal(run, FR_HEAL[run.rank] * 0.5); // a rest in the Gym's town
  frBoxed(run).forEach((m) => { if (!m.egg) m.hp = Math.min(1, m.hp + 0.5); }); // in the box they had nothing to do but sleep
  frMakeMap(run);
  run.phase = 'floor';
}
// The level a room is made for: it climbs from the last Gym Leader's level to this one's, with the way from the start
// and with every room you have been in.
function frRoomLv(run, i) {
  const F = frFloor(run), N = run.map.nodes, n = N[i], far = Math.max(1, ...N.map((x) => x.d));
  const from = run.floor ? frFloors(frRegion(run.r))[run.floor - 1].top - 1 : FR_START_LV - 1;
  const k = 0.45 * ((n ? n.d - 1 : 0) / far) + 0.55 * (N.filter((x) => x.v).length - 1) / Math.max(1, N.length - 2);
  const story = from + (F.top - from) * Math.min(0.9, k), mine = Math.max(...run.party.map((m) => m.lv || 0));
  return Math.min(story, mine + 1); // never far above your best Pokémon: the Gym Leader is the wall, not the way there
}
