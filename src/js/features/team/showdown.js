/* Showdown text */
const SD_REGION = { Alolan: 'Alola', Galarian: 'Galar', Hisuian: 'Hisui', Paldean: 'Paldea' };
const SD_STATS = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'];
function sdName(pid) {
  const m = MON.get(pid), base = SP[m.sid].name;
  if (!m.label) return base;
  return base + '-' + m.label.replace(/^(Alolan|Galarian|Hisuian|Paldean)\b/, (x) => SD_REGION[x]).replace(/\s+(Form|Forme|Style|Mode|Cloak|Breed)\b/g, '').replace(/[()]/g, '').trim().replace(/\s+/g, '-');
}
function teamText(tm) {
  return tm.mons.map((mb) => {
    const it = mb.item && canHold() ? itemObj(mb.item) : null;
    const out = [sdName(mb.pid) + (it ? ' @ ' + it.en.replace(/’/g, "'") : '')];
    if (memberAbil(mb) && ABIL.has(mb.ab)) out.push('Ability: ' + ABIL.get(mb.ab).name);
    if (G.id === 'sv' && mb.tera && TYPE.get(mb.tera)) out.push('Tera Type: ' + TYPE.get(mb.tera).name);
    if (mb.lv !== 100) out.push('Level: ' + mb.lv);
    if (mb.shiny) out.push('Shiny: Yes');
    if (statMode() === 'ev' || statMode() === 'sp') {
      const ev = SD_STATS.map((n, i) => (mb.ev[i] ? `${mb.ev[i]} ${n}` : '')).filter(Boolean);
      if (ev.length) out.push('EVs: ' + ev.join(' / '));
    }
    if (G.gen >= 3 && mb.nat) out.push(mb.nat + ' Nature');
    if (statMode() === 'ev') {
      const iv = SD_STATS.map((n, i) => (mb.iv[i] !== 31 ? `${mb.iv[i]} ${n}` : '')).filter(Boolean);
      if (iv.length) out.push('IVs: ' + iv.join(' / '));
    }
    mb.mv.forEach((id) => { if (MOVE.has(id)) out.push('- ' + MOVE.get(id).name); });
    return out.join('\n');
  }).join('\n\n');
}
let SDKEYS = null;
function sdLookup() {
  if (SDKEYS) return SDKEYS;
  const sp = new Map(), mvk = new Map(), ab = new Map();
  for (const m of MON.values()) {
    const base = SP[m.sid].name;
    const keys = [norm(m.name), norm(base + m.label), norm(sdName(m.pid)), norm(base + m.label.replace(/^(Alolan|Galarian|Hisuian|Paldean)\b/, (x) => SD_REGION[x]))];
    if (!m.label) keys.push(norm(base));
    for (const k of keys) if (k && !sp.has(k)) sp.set(k, m.pid);
  }
  for (const o of MOVE.values()) mvk.set(norm(o.name), o.id);
  for (const a of ABIL.values()) ab.set(norm(a.name), a.id);
  const it = new Map();
  if (ITEMS) for (const o of ITEMS.byId.values()) it.set(norm(o.en), o.id);
  SDKEYS = { sp, mv: mvk, ab, it };
  return SDKEYS;
}
function parseTeamText(text) {
  const K = sdLookup(), out = [];
  let skipped = 0;
  for (const block of text.replace(/\r/g, '').split(/\n\s*\n/)) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const held = lines[0].match(/@\s*(.+?)\s*$/);
    const head = lines[0].replace(/\s*@.*$/, '').replace(/\s*\((M|F)\)\s*$/, '').trim();
    const nick = head.match(/\(([^()]+)\)\s*$/);
    const pid = K.sp.get(norm(nick ? nick[1] : head)) || K.sp.get(norm(head));
    if (!pid) continue;
    const pm = MON.get(pid);
    if (!inGame(pm.sid) || (pid !== SP[pm.sid].forms[0] && !GD.learn[pid])) { skipped++; continue; } // not in this game
    const mb = newMember(pid, 100);
    if (held && canHold()) { const id = K.it.get(norm(held[1])); if (id && (!IG[G.id] || IG[G.id].set.has(id))) mb.item = id; }
    const moves = [];
    let lvSet = false;
    const spread = (txt, arr, max) => txt.split('/').forEach((part) => {
      const m = part.trim().match(/^(\d+)\s+(\w+)/);
      const i = m ? SD_STATS.findIndex((s) => s.toLowerCase() === m[2].toLowerCase()) : -1;
      if (i >= 0) arr[i] = clampN(m[1], 0, max);
    });
    for (const l of lines.slice(1)) {
      let m;
      if ((m = l.match(/^Ability:\s*(.+)$/i))) mb.ab = K.ab.get(norm(m[1])) || mb.ab;
      else if ((m = l.match(/^Tera Type:\s*(.+)$/i))) { const ty = typeIdOf(m[1].trim()); if (ty && ty <= 18) mb.tera = ty; }
      else if ((m = l.match(/^Level:\s*(\d+)/i))) { mb.lv = clampN(m[1], 1, 100); lvSet = true; }
      else if (/^Shiny:\s*Yes/i.test(l)) mb.shiny = true;
      else if ((m = l.match(/^EVs:\s*(.+)$/i))) {
        if (statMode() === 'ev') spread(m[1], mb.ev, evCap());
        else if (statMode() === 'sp') { const a = Array(6).fill(0); spread(m[1], a, 252); mb.ev = spFit(a.some((x) => x > SP_MAX) ? a.map(evToSp) : a); } // EVs from other formats become stat points
      }
      else if ((m = l.match(/^IVs:\s*(.+)$/i))) { if (statMode() === 'ev') spread(m[1], mb.iv, 31); }
      else if ((m = l.match(/^(\w+)\s+Nature/i))) { const n = INF.natures.find((x) => x[0].toLowerCase() === m[1].toLowerCase()); if (n && G.gen >= 3) mb.nat = n[0]; }
      else if ((m = l.match(/^[-~]\s*(.+)$/))) { const id = K.mv.get(norm(m[1].replace(/\[.*\]/, ''))); if (id && !moves.includes(id)) moves.push(id); }
    }
    if (moves.length) mb.mv = moves.slice(0, 4);
    else if (!lvSet) mb.mv = lastMoves(pid, mb.lv);
    if (statMode() === 'ev') Object.assign(mb, fitStats(mb.iv, mb.ev, G)); // "252 / 252 / 252" is more than the 510 a Pokémon can have
    if (statMode() === 'sp') { mb.lv = 50; if (out.some((x) => MON.get(x.pid).sid === pm.sid)) { skipped++; continue; } } // one of each Pokémon
    out.push(mb);
    if (out.length === 6) break;
  }
  return { mons: out, skipped };
}
