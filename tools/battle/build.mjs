// Bundles build/battle/engine.mjs with Pokémon Showdown's simulator into app/battle-engine.js.
// usage: node build.mjs <node_modules dir> <output file>
// Learnsets and legality data are left out: a battle never validates teams.
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const [modules, out] = process.argv.slice(2);
const {build} = await import(path.join(modules, 'esbuild', 'lib', 'main.js'));
const here = path.dirname(fileURLToPath(import.meta.url));
const stub = {
  name: 'stub-learnsets',
  setup(b) {
    b.onResolve({filter: /(learnsets|legality)\.mjs$/}, (a) => ({path: a.path, namespace: 'stub'}));
    b.onLoad({filter: /.*/, namespace: 'stub'}, (a) => ({
      contents: /legality/.test(a.path) ? 'export const Legality = {};' : 'export const Learnsets = {};',
      loader: 'js',
    }));
  },
};
const banner = `/*! Battle engine of the Pokédex app.
 * Contains Pokémon Showdown's simulator (https://github.com/smogon/pokemon-showdown),
 * The MIT License (MIT), Copyright (c) 2011-2026 Guangcong Luo and other contributors,
 * packaged by pkmn/ps (https://github.com/pkmn/ps), distributed under the MIT License.
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without restriction, including without limitation
 * the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright
 * notice and this permission notice shall be included in all copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.
 */`;
const r = await build({
  entryPoints: [path.join(here, 'engine.mjs')],
  bundle: true,
  minify: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  nodePaths: [modules],
  plugins: [stub],
  banner: {js: banner},
  legalComments: 'none',
  outfile: out,
  metafile: true,
  logLevel: 'warning',
});
const bytes = Object.values(r.metafile.outputs)[0].bytes;
console.log('wrote', out, (bytes / 1e6).toFixed(2), 'MB');
