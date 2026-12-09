// Builds data/battle-text-de.json: the battle text templates of battle-engine.js (Pokémon Showdown's
// English battle text, from @pkmn/view) next to their German version from tools/battle/text-de.json.
// The app matches each English battle line against these templates and rebuilds it in German
// (src/js/features/battle/text-de.js). Run after rebuilding the engine or changing a translation:
//
//   node tools/battle/text_de.mjs
//
// It lists the templates that have no German version yet; those lines stay English in the app.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const src = fs.readFileSync(path.join(ROOT, 'battle-engine.js'), 'utf8');

// the object literal that starts at src[at] === '{'
function literal(at) {
  let j = at, depth = 0, quote = null, esc = false;
  for (; j < src.length; j++) {
    const c = src[j];
    if (quote) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return src.slice(at, j + 1);
  }
  throw new Error('unterminated object');
}
const evalLiteral = (s) => Function(`"use strict";return (${s});`)();

// @pkmn/view keeps the default texts in one object and the texts of each move, ability, item and
// condition in small objects, listed in a map of lazy getters ("whirlpool:()=>jl")
const tables = {};
const def = src.search(/\{default:\{startBattle:/);
if (def < 0) throw new Error('battle text not found in battle-engine.js');
Object.assign(tables, evalLiteral(literal(def)));
let mapAt = src.lastIndexOf('{', src.indexOf(':()=>', src.indexOf('whirlpool:()=>')));
while (!/^\{[\w$]+:\(\)=>/.test(src.slice(mapAt, mapAt + 60))) mapAt = src.lastIndexOf('{', mapAt - 1);
for (const [, name, v] of literal(mapAt).matchAll(/([\w$]+):\(\)=>([\w$]+)/g)) {
  const m = new RegExp(`[,;\\s]${v.replace(/\$/g, '\\$')}=\\{`).exec(src);
  if (!m) continue;
  try { tables[name] = evalLiteral(literal(m.index + m[0].length - 1)); } catch { /* not a text table */ }
}

const english = new Set();
for (const [section, texts] of Object.entries(tables)) {
  if (section === 'ui') continue; // the app has its own interface texts
  for (const v of Object.values(texts)) {
    if (typeof v !== 'string' || v.startsWith('#')) continue; // "#psn": same text as another entry
    for (const line of v.split('\n')) { const s = line.replace(/\*\*/g, '').trim(); if (s) english.add(s); }
  }
}
const de = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'battle', 'text-de.json'), 'utf8'));
const out = [], missing = [];
for (const en of english) {
  // only whole lines: noun phrases like "the opposing {NICKNAME}" would swallow any line
  if (de[en] && /[!?.…)\]]$/.test(en)) out.push([en, de[en]]);
  else if (/[!?.…)\]]$/.test(en)) missing.push(en); // forms and labels ("Sand") stay as they are
}
// lines that only exist for the player ("You won the battle!") need their own German grammar
for (const [en, d] of Object.entries(de)) if (!english.has(en)) out.push([en, d]);
fs.writeFileSync(path.join(ROOT, 'data', 'battle-text-de.json'), JSON.stringify(out));
console.log(`${english.size} templates, ${out.length} German lines written to data/battle-text-de.json`);
if (missing.length) console.log(`still English (${missing.length}):\n  ` + missing.join('\n  '));
