// Sets for the Random Challenge: a random team at level 100 against a legendary trainer, also at level 100.
// The sets come from Pokémon Showdown's random battle generators (pkmn/ps @pkmn/randoms, MIT): each generation's
// generator is run many times and every fully evolved Pokémon keeps up to three of its sets, in the app's ids.
// Writes data/random-gen<N>.json for N = 1..9.
// usage: node tools/battle/random_sets.mjs <node_modules with @pkmn/randoms and @pkmn/sim> [runs per generation]
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

const [modules, runs = '2500'] = process.argv.slice(2);
const req = createRequire(path.join(path.resolve(modules), 'x.js'));
const {TeamGenerators} = req('@pkmn/randoms');
const {Dex} = req('@pkmn/sim');
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const info = JSON.parse(fs.readFileSync(path.join(root, 'data/info.json')));
const items = JSON.parse(fs.readFileSync(path.join(root, 'data/items.json')));
const core = JSON.parse(fs.readFileSync(path.join(root, 'data/core.json')));
const key = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const MV = new Map(info.moves.map((m) => [key(m[1]), m[0]]));
const AB = new Map(info.abil.map((a) => [key(a[1]), a[0]]));
const IT = new Map(items.i.map((x) => [key(x[1]), x[0]]));
const TY = new Map(core.types.map((x) => [key(x[1]), x[0]]));
// the app's Pokémon of a species: the default one has pid === species id, forms have their own label
const BY_SID = new Map();
for (const m of core.mon) (BY_SID.get(m[1]) || BY_SID.set(m[1], []).get(m[1])).push(m);
// Showdown's forme ("Therian", "Alola", "Paldea-Combat") -> the app's form of that species
function pidOf(sp) {
  const all = BY_SID.get(sp.num) || [];
  if (!sp.forme) return all.some((m) => m[0] === sp.num) ? sp.num : 0;
  const want = sp.forme.toLowerCase().split('-').map((w) => w.slice(0, 4));
  const hit = all.filter((m) => m[0] !== sp.num && want.every((w) => (m[3] + ' ' + m[2]).toLowerCase().includes(w)));
  return hit.length === 1 ? hit[0][0] : 0;
}
const MAX = [0, 151, 251, 386, 493, 649, 721, 809, 905, 1025];

for (let gen = 1; gen <= 9; gen++) {
  const fmt = `gen${gen}randombattle`, dex = Dex.forGen(gen), g = TeamGenerators.getTeamGenerator(fmt);
  const out = {};
  for (let r = 0; r < +runs; r++) {
    for (const s of g.getTeam()) {
      const sp = dex.species.get(s.species);
      if (sp.num > MAX[gen] || sp.nfe || sp.battleOnly || /Mega|Gmax|Primal|Totem/.test(sp.forme)) continue;
      const pid = pidOf(sp);
      if (!pid) continue;
      // Hidden Power keeps its type through the IVs, as in the games
      const mv = s.moves.map((m) => MV.get(key(m.startsWith('hiddenpower') ? 'hiddenpower' : dex.moves.get(m).name)));
      if (mv.some((x) => !x)) continue;
      const set = {m: mv};
      if (gen >= 2 && s.item) { const it = IT.get(key(s.item)); if (!it) continue; set.i = it; }
      if (gen >= 3 && s.ability && s.ability !== 'No Ability') set.a = AB.get(key(s.ability)) || 0;
      if (gen >= 9 && s.teraType && TY.get(key(s.teraType))) set.t = TY.get(key(s.teraType));
      if (s.ivs && Object.values(s.ivs).some((x) => x !== 31 && !(gen <= 2 && x === 30))) set.v = Object.values(s.ivs);
      const e = out[pid] || (out[pid] = {l: sp.tags.some((x) => /Legendary|Mythical|Paradox|Sub-Legendary|Restricted/.test(x)) ? 1 : 0, s: []});
      const id = [...mv].sort().join() + '|' + (set.i || 0);
      if (e.s.length < 3 && !e.s.some((x) => [...x.m].sort().join() + '|' + (x.i || 0) === id)) e.s.push(set);
    }
  }
  fs.writeFileSync(path.join(root, `data/random-gen${gen}.json`), JSON.stringify({src: fmt, p: out}));
  console.log(fmt, Object.keys(out).length, 'Pokémon,', Object.values(out).filter((x) => x.l).length, 'legendary');
}
