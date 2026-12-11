// Sets for the Red challenge: random Gen 1-3 teams at level 100 against Red on Mt. Silver (HGSS rules).
// The sets come from Pokémon Showdown's Gen 4 random battle generator (pkmn/ps @pkmn/randoms, MIT): it is run
// many times and every fully evolved Gen 1-3 Pokémon keeps up to four of its sets, in the app's ids.
// usage: node tools/battle/red_sets.mjs <node_modules with @pkmn/randoms and @pkmn/sim> [runs]
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

const [modules, runs = '4000'] = process.argv.slice(2);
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
const MON = new Map(core.mon.filter((m) => !m[3]).map((m) => [key(m[2]), m[0]]));

const dex = Dex.forGen(4), gen = TeamGenerators.getTeamGenerator('gen4randombattle');
const out = {};
for (let r = 0; r < +runs; r++) {
  for (const s of gen.getTeam()) {
    const sp = dex.species.get(s.species);
    if (sp.num > 386 || sp.nfe || sp.forme) continue;
    const pid = MON.get(key(sp.baseSpecies));
    if (!pid) continue;
    // Hidden Power keeps its type through the IVs, as in the games
    const mv = s.moves.map((m) => MV.get(key(m.startsWith('hiddenpower') ? 'hiddenpower' : dex.moves.get(m).name)));
    if (mv.some((x) => !x)) continue;
    const set = {m: mv, i: s.item ? IT.get(key(s.item)) || 0 : 0, a: AB.get(key(s.ability)) || 0};
    if (Object.values(s.ivs).some((x) => x !== 31)) set.v = Object.values(s.ivs);
    const e = out[pid] || (out[pid] = {l: sp.tags.some((x) => /Legendary|Mythical/.test(x)) ? 1 : 0, s: []});
    const id = [...mv].sort().join() + '|' + set.i;
    if (e.s.length < 4 && !e.s.some((x) => [...x.m].sort().join() + '|' + x.i === id)) e.s.push(set);
  }
}
fs.writeFileSync(path.join(root, 'data/red-challenge.json'), JSON.stringify({src: 'gen4randombattle', p: out}));
console.log(Object.keys(out).length, 'Pokémon,', Object.values(out).filter((x) => x.l).length, 'legendary');
