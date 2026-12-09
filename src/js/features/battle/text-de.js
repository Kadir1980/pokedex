/* ---------------- battle text in German ---------------- */
// Showdown writes its battle text in English. data/battle-text-de.json (tools/battle/text_de.mjs)
// lists each English template with its German version; a line is matched against the templates and
// rebuilt in German with the app's German names. Lines without a German template stay English.
// German placeholders can ask for a case: {POKEMON:dat} -> "dem gegnerischen Pikachu",
// {STAT:art} -> "der Angriff", {STAT:acc} -> "den Angriff", {TEAM:dat} -> "deinem Team".
let BTX = null, BTX_P = null;
function loadBattleTextDe() {
  if (BTX || BTX_P) return BTX_P;
  BTX_P = getJSON(vq('data/battle-text-de.json')).then((rows) => {
    BTX = rows.map(([en, de]) => {
      const keys = [];
      const re = en.split(/(\{[A-Z0-9_]+(?::[^}]*)?\})/).map((part) => {
        const m = /^\{([A-Z0-9_]+)(?::[^}]*)?\}$/.exec(part);
        if (!m) return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (m[1] === 'INFLECT') return '\\w+'; // "time" or "times"
        keys.push(m[1]);
        return '(.+?)';
      }).join('');
      return { re: new RegExp('^' + re + '$', 'i'), keys, de, weight: en.replace(/\{[^}]*\}/g, '').length };
    }).sort((a, b) => b.weight - a.weight); // the most specific template wins
  }).catch(() => { BTX_P = null; });
  return BTX_P;
}
const BT_STATS = {
  attack: ['Angriff', 'der', 'den'], defense: ['Verteidigung', 'die', 'die'], 'sp. atk': ['Spezial-Angriff', 'der', 'den'],
  'sp. def': ['Spezial-Verteidigung', 'die', 'die'], speed: ['Initiative', 'die', 'die'], accuracy: ['Genauigkeit', 'die', 'die'],
  evasiveness: ['Ausweichwert', 'der', 'den'], special: ['Spezialwert', 'der', 'den'], stats: ['Werte', 'die', 'die'],
};
const BT_TEAMS = {
  'your team': ['dein Team', 'deinem Team'], 'the opposing team': ['das gegnerische Team', 'dem gegnerischen Team'],
  'your side': ['deine Seite', 'deiner Seite'], 'the opposing side': ['die gegnerische Seite', 'der gegnerischen Seite'],
  'your ally pokémon': ['deine anderen Pokémon', 'deinen anderen Pokémon'], 'the opposing pokémon': ['die gegnerischen Pokémon', 'den gegnerischen Pokémon'],
};
const BT_EFFECTS = { confusion: 'Verwirrung', 'leech seed': 'Egelsamen', substitute: 'Delegator', taunt: 'Verhöhner', encore: 'Zugabe', torment: 'Folterknecht', disable: 'Aussetzer', attract: 'Anziehung', yawn: 'Gähner', 'perish song': 'Abgesang', curse: 'Fluch', nightmare: 'Nachtmahr', 'focus energy': 'Energiefokus' };
// a Pokémon in a line: "The opposing Pikachu", "Pikachu" -> its German name, and whether it is the opponent's
function btMon(s) {
  const m = /^(the opposing )?(.+?)(?: \((.+)\))?$/i.exec(s.trim());
  const name = m[3] || m[2], pid = pidOfForme(name) || pidOfForme(m[2]);
  return { foe: !!m[1], name: pid && MON.get(pid) ? spName(MON.get(pid).sid) : m[2] };
}
function btName(s) {
  const mv = moveOf(s);
  if (mv) return moveName(mv.id);
  const ab = abilIdOf(s);
  if (ab) return abilName(ab);
  const it = itemShown(s);
  if (it !== s) return it;
  const ty = typeIdOf(s);
  if (ty) return tname(ty);
  return BT_EFFECTS[s.toLowerCase()] || s;
}
function btValue(key, raw, form) {
  switch (key) {
    case 'POKEMON': case 'TARGET': case 'SOURCE': case 'NICKNAME': case 'FULLNAME': case 'NAME': {
      if (key === 'NAME' && !pidOfForme(raw.replace(/^the opposing /i, ''))) return raw;
      const p = btMon(raw);
      if (!p.foe) return p.name;
      return form === 'dat' ? 'dem gegnerischen ' + p.name : 'das gegnerische ' + p.name;
    }
    case 'TEAM': case 'PARTY': {
      const tm = BT_TEAMS[raw.toLowerCase()];
      return tm ? tm[form === 'dat' ? 1 : 0] : raw;
    }
    case 'STAT': {
      return raw.split(/, and |, | and /).map((x) => {
        const st = BT_STATS[x.toLowerCase()];
        return !st ? x : form === 'art' ? st[1] + ' ' + st[0] : form === 'acc' ? st[2] + ' ' + st[0] : st[0];
      }).join(' und ');
    }
    case 'MOVE': { const mv = moveOf(raw); return mv ? moveName(mv.id) : raw; }
    case 'ITEM': return itemShown(raw);
    case 'ABILITY': return abilShown(raw);
    case 'TYPE': { const ty = typeIdOf(raw); return ty ? tname(ty) : raw; }
    case 'SPECIES': { const pid = pidOfForme(raw); return pid && MON.get(pid) ? spName(MON.get(pid).sid) : raw; }
    case 'EFFECT': return btName(raw);
    case 'PERCENTAGE': case 'NUMBER': return raw.replace(/\./g, ',');
    case 'TRAINER': case 'TRAINER1': case 'TRAINER2': return raw === BATTLE_ME ? 'du' : raw;
    default: return raw;
  }
}
// one English battle line -> German, or the line as it was; the app shows some "(small print)"
// lines without their brackets, so those are tried with brackets too
function battleLineDe(line) {
  if (!BTX) return line;
  const de = battleLineMatch(line);
  if (de !== null) return de;
  const br = !/^\(.*\)$/.test(line) ? battleLineMatch('(' + line + ')') : null;
  return br !== null ? br.replace(/^\((.*)\)$/, '$1') : line;
}
function battleLineMatch(line) {
  for (const tp of BTX) {
    const m = tp.re.exec(line);
    if (!m) continue;
    const vals = {};
    tp.keys.forEach((k, i) => { if (!(k in vals)) vals[k] = m[i + 1]; });
    const out = tp.de.replace(/\{([A-Z0-9_]+)(?::([a-z]+))?\}/g, (all, k, form) => (k in vals ? btValue(k, vals[k], form) : all));
    return out.replace(/\bvon dem\b/g, 'vom').replace(/^([[(]?)(\p{Ll})/u, (all, p, c) => p + c.toUpperCase());
  }
  return null;
}
// "[The opposing Tyranitar's Sand Stream]" -> the pop-up next to the Pokémon: "Sandsturm von Despotar"
function abilityPopDe(text) {
  const m = /^(?:the opposing )?(.+)'s (.+)$/i.exec(text);
  return m ? `${abilShown(m[2])} von ${btMon(m[1]).name}` : text;
}
