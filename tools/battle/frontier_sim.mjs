// Plays whole Battle Frontier runs with a simple bot, through the app's own rules and its real-time fights, and
// shows how far it gets. Use it after changing a number in src/js/features/frontier/run.js.
//
//   python3 tools/build_app.py && python3 -m http.server 8765 &        (in the repo root)
//   node tools/battle/frontier_sim.mjs [regions] [rank 0-3] [runs per starter]
//   node tools/battle/frontier_sim.mjs kanto,sinnoh 1 12
//   node tools/battle/frontier_sim.mjs kanto,sinnoh 0 12 careful      (clears every floor before the rival, takes everybody along)
//   node tools/battle/frontier_sim.mjs kanto 0 12 careful,open        (with everything of the trophy room opened; open,partners: starts with those)
//
// Needs playwright, like tests/smoke.mjs. The bot reads no Gym Leader's type before it picks a room and knows little
// about held items, so a person who plans ahead does clearly better than it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import playwright from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..', '..');
const [,, regions = 'kanto,johto,hoenn,sinnoh,unova,kalos,galar,paldea', rank = '0', n = '4', how = ''] = process.argv;
const URL = 'http://localhost:8765/frontier-sim.html';
// the app with a door into its one script, so the bot can call the run's own functions
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), end = html.lastIndexOf('}', html.lastIndexOf('</script>'));
const page = `${html.slice(0, end)}\nwindow.__ev = (c) => eval(c);\n${html.slice(end)}`, bot = fs.readFileSync(path.join(here, 'frontier_bot.js'), 'utf8');

const jobs = [], runs = [];
const partners = how.includes('partners') ? ['pika', 'karp', 'eevee', 'togepi', 'gastly', 'larvi', 'ditto', 'shed'] : null;
for (const r of regions.split(',')) for (const s of partners || [0, 1, 2]) for (let k = 0; k < +n; k++) if (!(r === 'paldea' && ['togepi', 'shed'].includes(s))) jobs.push([r, s]);
const browser = await playwright.chromium.launch();
await Promise.all([0, 1].map(async () => {
  const p = await (await browser.newContext({ serviceWorkers: 'block' })).newPage();
  await p.route(URL, (x) => x.fulfill({ contentType: 'text/html', body: page }));
  await p.goto(URL);
  await p.waitForSelector('#splash', { state: 'detached' });
  await p.evaluate((c) => window.__ev(c), bot);
  while (jobs.length) {
    const [r, s] = jobs.shift();
    try { runs.push(Object.assign(await p.evaluate(([a, b, c, h]) => window.playRun(a, b, c, { careful: h.includes('careful'), open: h.includes('open') }), [r, +rank, s, how]), { first: s })); } catch (e) { console.log('failed', r, s, String(e.message).slice(0, 300)); }
  }
}));
await browser.close();
const pc = (a, b) => (b ? `${Math.round((a / b) * 100)}%`.padStart(4) : '   -');
const row = (name, X) => console.log(name.padEnd(8), 'won', pc(X.filter((x) => x.won).length, X.length), ' got past floor 1-8:', Array.from({ length: 8 }, (_, k) => pc(X.filter((x) => x.floor > k || x.won).length, X.filter((x) => x.floor >= k).length)).join(' '), ' battles', Math.round(X.reduce((a, x) => a + x.battles, 0) / Math.max(1, X.length)), ' rooms', Math.round(X.reduce((a, x) => a + x.rooms, 0) / Math.max(1, X.length)));
for (const r of regions.split(',')) row(r, runs.filter((x) => x.rk === r));
row('all', runs);
if (partners) { console.log(''); for (const s of partners) row(s, runs.filter((x) => x.first === s)); }
// how hard the big fights are: levels above the foe, how many you have against how many, HP a fight costs the team
const avg = (l, f) => (l.length ? l.reduce((a, x) => a + f(x), 0) / l.length : 0);
for (const k of ['elite', 'boss']) {
  console.log(`\n${k === 'elite' ? 'Rivals and villains' : 'Gym Leaders'}, floor by floor`);
  for (let f = 0; f < 9; f++) { const l = runs.flatMap((r) => r.fights).filter((x) => x.k === k && x.f === f); if (l.length) console.log(`  ${f + 1}  levels ahead ${avg(l, (x) => x.me - x.foe).toFixed(1).padStart(5)}   ${avg(l, (x) => x.n).toFixed(1)} against ${avg(l, (x) => x.foes).toFixed(1)}   costs ${String(Math.round(avg(l, (x) => x.cost) * 100)).padStart(3)}% HP   won ${pc(l.filter((x) => x.won).length, l.length)}  (${l.length})`); }
}
console.log('\nHow long, and what it costs the team');
for (const k of ['wild', 'trainer', 'elite', 'boss']) { const l = runs.flatMap((r) => r.times).filter((x) => x[0] === k); if (l.length) console.log(`  ${k.padEnd(8)} ${avg(l, (x) => x[1]).toFixed(1).padStart(5)} s  (longest ${Math.max(...l.map((x) => x[1])).toFixed(0)})   ${Math.round(avg(l, (x) => x[2]) * 100)}% HP`); }
// levels are luck: how often a win brings one, and how far the best three are behind whoever waits at the end
const ups = runs.flatMap((r) => r.times).map((x) => x[4]).filter(Boolean), ends = runs.flatMap((r) => r.fights).filter((x) => x.k === 'boss').map((x) => x.me - x.foe), mid = avg(ends, (x) => x);
console.log(`\nA win brings nobody a level in ${pc(ups.filter((l) => !l.length).length, ups.length)}, a big jump in ${pc(ups.filter((l) => l.some((n) => n > 2)).length, ups.length)}; at a Gym Leader the team is ${mid.toFixed(1)} levels ahead, give or take ${Math.sqrt(avg(ends, (x) => (x - mid) ** 2)).toFixed(1)}, and level or above in ${pc(ends.filter((x) => x >= 0).length, ends.length)}`);
console.log('\nThe halls');
for (const h of [...new Set(runs.flatMap((r) => r.fights).map((x) => x.hall).filter(Boolean))].sort()) { const l = runs.flatMap((r) => r.fights).filter((x) => x.hall === h); console.log(`  ${h.padEnd(9)} costs ${String(Math.round(avg(l, (x) => x.cost) * 100)).padStart(3)}% HP   won ${pc(l.filter((x) => x.won).length, l.length)}  (${l.length})`); }
const lost = {}; for (const r of runs) { const l = r.log.find((x) => x.lost); if (l) { const k = `${l.f + 1} ${l.lost}`; lost[k] = (lost[k] || 0) + 1; } }
console.log('\nlost on floor, to:', Object.entries(lost).sort().map(([k, n]) => `${k} ${n}`).join(', '));
if (process.env.SHOW) for (const r of runs) { const l = r.log.find((x) => x.lost); if (l && l.f < +process.env.SHOW) console.log(r.rk, l.f + 1, l.lost, l.to, '|', l.you); }
console.log(`per run: ${avg(runs, (x) => x.caught).toFixed(1)} caught, ${avg(runs, (x) => x.lost).toFixed(1)} lost for good, ${avg(runs, (x) => x.boons).toFixed(1)} boons on the team at the end, ${avg(runs, (x) => x.floor + 1).toFixed(1)} floors`);
