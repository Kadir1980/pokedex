/* ---------------- trainers ---------------- */
function viewBosses() { return View({ title: '', back: true, large: true, render: renderBosses, fresh: true, route: ['page', 'trainers'] }); }
function bossRow(i, r, grouped) {
  const b = GD.boss[i], lv = Math.max(0, ...b.p.map((p) => p[1]));
  const seen = new Set(), team = b.p.filter((p) => { const k = p[0] + ':' + p[1]; if (seen.has(k)) return false; seen.add(k); return true; });
  const done = r && isBeaten(i, r);
  return `<button class="trow${done ? ' done' : ''}" data-boss="${i}">${trainerAv(b, 52, team)}<span class="grow"><span class="tl1"><b>${esc(bossName(b.n))}</b>${verBadge(b.v)}<span class="tlv">${done ? `<span class="okmark" aria-label="${esc(t('beaten'))}">✓</span>` : ''}Lv. ${lv}</span></span><small>${esc([grouped ? bossKind(b) : bossLoc(b.l), b.t ? tname(b.t) : ''].filter(Boolean).join(' · '))}</small><span class="minis">${team.slice(0, 6).map((p) => spr(p[0], 40)).join('')}</span></span></button>`;
}
// what kind of battle it is, for rows under a place heading
const bossKind = (b) => (b.c === 'gym' && (G.id === 'sm' || G.id === 'usum') ? t('bcat1').trials : t('bcat1')[b.c] || t('bcat1').other);
// battles in story order, one block per place; the Elite Four rooms and the Champion share one block
function bossBlocks() {
  const blocks = [];
  GD.boss.forEach((b, i) => {
    const league = b.c === 'e4' || b.c === 'champ', key = league ? '#league' : bossLoc(b.l) || '—', last = blocks[blocks.length - 1];
    if (last && last.key === key) last.items.push(i);
    else blocks.push({ key, title: league ? vsGroupName('league') : key, items: [i] });
  });
  return blocks;
}
// the next big battle with a button to tick it off; nothing when the game has no story order
function gymList() {
  const seen = new Set();
  return GD.boss.map((b, i) => i).filter((i) => { if (VS_GROUP[GD.boss[i].c] !== 'gym') return false; const k = stepOf(i) ?? 'x' + i; if (seen.has(k)) return false; seen.add(k); return true; });
}
function upNextHtml(r) {
  const nb = nextFight(r), gyms = gymList();
  const done = gyms.filter((i) => isBeaten(i, r)).length;
  return `<h3 class="sh">${esc(t('upNext'))}<b>${done}/${gyms.length} ${esc(vsGroupName('gym'))}</b></h3>${nb >= 0 ? `<div class="list">${bossRow(nb, r)}<button class="lrow" data-act="beat" data-b="${nb}"><span class="grow" style="color:var(--accent)">${esc(t('markBeaten'))}</span></button></div>` : `<div class="card"><p class="txt">${esc(t('storyDone'))}</p></div>`}`;
}
function renderBosses(v) {
  v.title(t('trainers'));
  needTrainerPics(v);
  const B = GD.boss;
  let h = `<div class="lt"><div><h2>${esc(t('trainers'))}</h2><p>${esc(t('trainersSub'))}</p></div>${gamePill()}</div>`;
  if (!B.length) {
    v.sc.innerHTML = h + `<div class="empty"><b>${esc(t('noGymTitle'))}</b>${esc(t('noGymTip', gameName(G)))}</div>`;
    return;
  }
  const r = runAvail() ? runOf() : null;
  if (r) h += upNextHtml(r);
  h += bossBlocks().map((bl) => `<h3 class="sh">${esc(bl.title)}</h3><div class="list">${bl.items.map((i) => bossRow(i, r, true)).join('')}</div>`).join('');
  v.sc.innerHTML = h + noteI(t('bossNoteShort'), t('bossNote'));
  v.acts = { beat: (btn) => { setBeaten(+btn.dataset.b, true); const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; } };
}
function viewBoss(i) { const v = View({ title: '', back: true, render: renderBoss, route: ['boss', i] }); v.i = i; return v; }
// notes from the trainer lists are English and often repeat the game or the trainer's name: keep only useful ones
function bossNote(b) {
  const x = (b.x || '').trim();
  if (!x || /^(black|white|black and white|n - (black|white))$/i.test(x) || norm(x) === norm(b.n.replace(/\s*\(.*\)$/, '')) || x === '???') return '';
  if (!isDE()) return x;
  return DE.bossLoc && DE.bossLoc[x] && DE.bossLoc[x] !== x ? DE.bossLoc[x] : '';
}
/* gym details: badge, obedience, TM reward and prize money (decompilations for Gen 1-3; well-known lists for later games) */
const BADGES = {
  kanto: [['Boulder', 'Felsorden'], ['Cascade', 'Quellorden'], ['Thunder', 'Donnerorden'], ['Rainbow', 'Farborden'], ['Soul', 'Seelenorden'], ['Marsh', 'Sumpforden'], ['Volcano', 'Vulkanorden'], ['Earth', 'Erdorden']],
  johto: [['Zephyr', 'Flügelorden'], ['Hive', 'Insektorden'], ['Plain', 'Basisorden'], ['Fog', 'Phantomorden'], ['Storm', 'Faustorden'], ['Mineral', 'Stahlorden'], ['Glacier', 'Eisorden'], ['Rising', 'Drachenorden']],
  hoenn: [['Stone', 'Steinorden'], ['Knuckle', 'Knöchelorden'], ['Dynamo', 'Dynamo-Orden'], ['Heat', 'Hitzeorden'], ['Balance', 'Balanceorden'], ['Feather', 'Federorden'], ['Mind', 'Mentalorden'], ['Rain', 'Schauerorden']],
  sinnoh: [['Coal', 'Kohleorden'], ['Forest', 'Waldorden'], ['Cobble', 'Bergorden'], ['Fen', 'Fennorden'], ['Relic'], ['Mine', 'Minenorden'], ['Icicle'], ['Beacon', 'Lichtorden']],
  unova: [['Trio'], ['Basic'], ['Insect'], ['Bolt'], ['Quake', 'Seismo-Orden'], ['Jet'], ['Freeze', 'Eiszapforden'], ['Legend', 'Legendenorden'], ['Toxic'], ['Wave']],
  kalos: [['Bug'], ['Cliff'], ['Rumble'], ['Plant'], ['Voltage'], ['Fairy'], ['Psychic'], ['Iceberg']],
  galar: [['Grass'], ['Water'], ['Fire'], ['Fighting'], ['Ghost'], ['Fairy'], ['Rock'], ['Ice', 'Eis-Orden'], ['Dark'], ['Dragon']],
};
// per game: leader -> [region, badge index, obedience level after it (0: none, 100: all), TM move]
const KANTO8 = ['Brock', 'Misty', 'Lt. Surge', 'Erika', 'Koga', 'Sabrina', 'Blaine', 'Giovanni'];
const GYMS = (() => {
  const g = {}, put = (gid, region, names, obey, tms) => { g[gid] = {}; names.forEach((n, i) => { if (n) g[gid][n] = [region, i, obey[i] || 0, tms[i] || '']; }); };
  const RB_TM = ['Bide', 'Bubble Beam', 'Thunderbolt', 'Mega Drain', 'Toxic', 'Psywave', 'Fire Blast', 'Fissure'], KOBEY = [0, 30, 0, 50, 0, 70, 0, 100];
  put('rb', 'kanto', KANTO8, KOBEY, RB_TM); put('y', 'kanto', KANTO8, KOBEY, RB_TM);
  put('frlg', 'kanto', KANTO8, KOBEY, ['Rock Tomb', 'Water Pulse', 'Shock Wave', 'Giga Drain', 'Toxic', 'Calm Mind', 'Fire Blast', 'Earthquake']);
  put('lgpe', 'kanto', KANTO8, [], []);
  const J8 = ['Falkner', 'Bugsy', 'Whitney', 'Morty', 'Chuck', 'Jasmine', 'Pryce', 'Clair'], K8 = ['Brock', 'Misty', 'Lt. Surge', 'Erika', 'Janine', 'Sabrina', 'Blaine', 'Blue'];
  for (const gid of ['gs', 'c']) {
    put(gid, 'johto', J8, [0, 30, 0, 50, 70, 0, 0, 100], ['Mud-Slap', 'Fury Cutter', 'Attract', 'Shadow Ball', 'Dynamic Punch', 'Iron Tail', 'Icy Wind', 'Dragon Breath']);
    K8.forEach((n, i) => { g[gid][n] = ['kanto', i, 0, n === 'Erika' ? 'Giga Drain' : n === 'Janine' ? 'Toxic' : '']; });
  }
  put('hgss', 'johto', J8, [20, 30, 40, 50, 60, 70, 80, 100], ['Roost', 'U-turn', 'Attract', 'Shadow Ball', 'Focus Punch', 'Iron Tail', 'Hail', 'Dragon Pulse']);
  ['Rock Slide', 'Water Pulse', 'Shock Wave', 'Giga Drain', 'Poison Jab', 'Skill Swap', 'Overheat', 'Trick Room'].forEach((m, i) => { g.hgss[K8[i]] = ['kanto', i, 0, m]; });
  const H8 = ['Roxanne', 'Brawly', 'Wattson', 'Flannery', 'Norman', 'Winona', 'Tate & Liza', 'Wallace'], HTM = ['Rock Tomb', 'Bulk Up', 'Shock Wave', 'Overheat', 'Facade', 'Aerial Ace', 'Calm Mind', 'Water Pulse'];
  put('rs', 'hoenn', H8, [0, 30, 0, 50, 0, 70, 0, 100], HTM);
  put('e', 'hoenn', [...H8.slice(0, 7), 'Juan'], [0, 30, 0, 50, 0, 70, 0, 100], HTM);
  put('oras', 'hoenn', H8, [], ['Rock Tomb', 'Bulk Up', 'Volt Switch', 'Overheat', 'Retaliate', 'Roost', 'Calm Mind', '']);
  // Sinnoh: obedience follows how many badges you hold, so it depends on the order the story gives them
  const S8 = ['Roark', 'Gardenia', 'Maylene', 'Crasher Wake', 'Fantina', 'Byron', 'Candice', 'Volkner'], STM = ['Stealth Rock', 'Grass Knot', 'Drain Punch', 'Brine', 'Shadow Claw', 'Flash Cannon', 'Avalanche', 'Charge Beam'];
  put('dp', 'sinnoh', S8, [20, 30, 40, 50, 60, 70, 80, 100], STM); put('bdsp', 'sinnoh', S8, [20, 30, 40, 50, 60, 70, 80, 100], STM);
  put('pt', 'sinnoh', S8, [20, 30, 50, 60, 40, 70, 80, 100], STM);
  put('bw', 'unova', ['Chili, Cress or Cilan', 'Lenora', 'Burgh', 'Elesa', 'Clay', 'Skyla', 'Brycen', 'Drayden'], [20, 30, 40, 50, 60, 70, 80, 100], ['Work Up', 'Retaliate', 'Struggle Bug', 'Volt Switch', 'Bulldoze', 'Acrobatics', 'Frost Breath', 'Dragon Tail']);
  g.bw.Iris = ['unova', 7, 100, 'Dragon Tail'];
  g.b2w2 = { Cheren: ['unova', 1, 20, 'Work Up'], Roxie: ['unova', 8, 30, 'Venoshock'], Burgh: ['unova', 2, 40, 'Struggle Bug'], Elesa: ['unova', 3, 50, 'Volt Switch'], Clay: ['unova', 4, 60, 'Bulldoze'], Skyla: ['unova', 5, 70, 'Acrobatics'], Drayden: ['unova', 7, 80, 'Dragon Tail'], Marlon: ['unova', 9, 100, 'Scald'] };
  put('xy', 'kalos', ['Viola', 'Grant', 'Korrina', 'Ramos', 'Clemont', 'Valerie', 'Olympia', 'Wulfric'], [], ['Infestation', 'Rock Tomb', 'Power-Up Punch', 'Grass Knot', 'Thunderbolt', 'Dazzling Gleam', 'Calm Mind', 'Ice Beam']);
  put('swsh', 'galar', ['Milo', 'Nessa', 'Kabu', 'Bea', 'Allister', 'Opal', 'Gordie', 'Melony', 'Piers', 'Raihan'], [], ['Magical Leaf', 'Whirlpool', 'Will-O-Wisp', 'Revenge', 'Hex', 'Charm', 'Rock Tomb', 'Icy Wind', 'Snarl', 'Breaking Swipe']);
  g.swsh.Allister[1] = 4; g.swsh.Gordie[1] = 6; g.swsh.Melony[1] = 7; g.swsh.Piers[1] = 8; g.swsh.Raihan[1] = 9;
  return g;
})();
const SV_BADGE = { Katy: 7, Brassius: 12, Iono: 13, Kofu: 11, Larry: 1, Ryme: 8, Tulip: 14, Grusha: 15 }; // badge named after the Gym's type
// prize money, where the formula and the class base are confirmed from the game code
function bossPrize(b, team) {
  const last = team.length ? team[team.length - 1][1] : 0;
  if (!last) return 0;
  if (G.id === 'rb' || G.id === 'y') return ['gym', 'e4', 'champ'].includes(b.c) ? 99 * last : 0;
  if (G.id === 'e') return b.c === 'gym' || b.c === 'e4' ? 100 * last : b.c === 'champ' ? 200 * last : 0;
  if (G.id === 'frlg') return ['gym', 'e4', 'champ'].includes(b.c) ? 100 * last : 0;
  return 0;
}
function gymCard(b, team) {
  const rows = [], kv = (k, val, extra = '') => `<div class="mdkv"><span>${esc(k)}</span><b>${val}</b></div>${extra}`;
  const info = b.c === 'gym' && (GYMS[G.id] || {})[b.n];
  if (info) {
    const [region, bi, obey, tm] = info, nm = BADGES[region][bi], badge = isDE() && nm[1] ? nm[1] : `${nm[0]} Badge`;
    rows.push(kv(t('badge'), esc(badge)));
    if (obey) rows.push(kv(t('obeyUpTo'), esc(obey >= 100 ? t('obeyAll') : t('obeyLv', obey))));
    const mid = tm && moveIdByName(tm);
    if (mid) { const mk = GD.tm[mid] ? machine(GD.tm[mid]) + ' · ' : ''; rows.push(`<button class="mdkv mdlink" data-move="${mid}"><span>${esc(t('tmReward'))}</span><b>${esc(mk + moveName(mid))}</b>${ICON.chev}</button>`); }
  } else if (G.id === 'sv' && b.c === 'gym' && SV_BADGE[b.n]) rows.push(kv(t('badge'), esc(isDE() ? `${tname(SV_BADGE[b.n])}-Arenaorden` : `${tname(SV_BADGE[b.n])} Badge`)));
  const money = bossPrize(b, team);
  if (money) rows.push(kv(t('prizeMoney'), esc('₽' + money.toLocaleString(locale()))));
  return rows.length ? `<h3 class="sh">${esc(t(b.c === 'gym' ? 'gymInfo' : 'battleInfo'))}</h3><div class="card mdcard">${rows.join('')}</div>` : '';
}
function renderBoss(v) {
  const b = GD.boss[v.i];
  if (!b) { v.title(''); v.sc.innerHTML = `<div class="empty"><b>${esc(t('notInGameTrainer'))}</b></div>`; return; }
  const nm = bossName(b.n);
  v.title(nm);
  const order = ['grass', 'fire', 'water'];
  const conds = [...new Set(b.p.map((p) => p[5]).filter(Boolean))].sort((a, c) => order.indexOf(a) - order.indexOf(c));
  const key = 'starter.' + G.id;
  let pick = store.get(key, 'grass');
  if (conds.length && !conds.includes(pick)) pick = conds[0];
  const st = STARTERS[G.id];
  const label = (c) => (st ? spName(st[order.indexOf(c)]) : c);
  const team = bossTeam(b);
  const tags = [bossLoc(b.l), b.t ? t('typeTag', tname(b.t)) : '', b.d ? t('double') : '', b.v ? G.vers.filter((x, k) => b.v & (1 << k)).map((x) => t('only', verName(x))).join(', ') : '', bossNote(b)].filter(Boolean);
  const ch = chart(), score = {};
  for (const a of typeIds()) {
    score[a] = 0;
    for (const p of team) { let x = 1; for (const d of typesOf(MON.get(p[0]))) if (d <= 18) x *= ch[a][d]; if (x >= 2) score[a]++; }
  }
  const best = Object.keys(score).map(Number).filter((a) => score[a] > 0).sort((a, c) => score[c] - score[a]).slice(0, 6);
  const canPick = st && G.id !== 'y' && GD.enc.length > 0;
  const starter = conds.length ? pick : (canPick && key in store.mem ? store.get(key) : '');
  const cn = GD.enc.length ? counters(v.i, team, starter) : null;
  const kon = (i) => (cn && cn.perFoe[i] && cn.perFoe[i].length ? `<div class="kon"><span>${esc(t('counters'))}</span>${cn.perFoe[i].map((r) => `<button data-pid="${r.pid}">${esc(monName(r.pid))}</button>`).join('<i aria-hidden="true">·</i>')}</div>` : '');
  needTrainerPics(v);
  const full = TPICS ? trainerFull(b, starter || pick) : '';
  const beaten = runAvail() && isBeaten(v.i);
  v.sc.innerHTML = `<div class="bhero${full ? ' pic' : ''}" style="${tvars(b.t || 0)}"><div class="bht"><h2>${esc(nm)}</h2><div class="tags">${tags.map((x) => `<span>${esc(x)}</span>`).join('')}</div></div>${full}</div>
  ${runAvail() ? `<div class="pad" style="margin-top:12px"><button class="beatbtn${beaten ? ' on' : ''}" data-act="beat" aria-pressed="${beaten}">${beaten ? `✓ ${esc(t('beaten'))}` : esc(t('markBeaten'))}</button></div>` : ''}
  ${gymCard(b, team)}
  ${conds.length ? `<h3 class="sh">${esc(G.id === 'y' ? t('eeveeBecomes') : t('yourStarter'))}</h3><div class="pad"><div class="seg" style="margin-top:0" role="group">${conds.map((c) => `<button data-act="pick" data-c="${c}" class="${c === pick ? 'on' : ''}">${esc(label(c))}</button>`).join('')}</div></div>` : ''}
  <h3 class="sh">${esc(t('team'))}<b>${esc(t('nPkmn', team.length))}</b></h3><div class="card">${team.map((p, ti) => {
    const [pid, lv, moves, ab, it, , tera] = p;
    const m = MON.get(pid);
    const info = [ab ? `<span>${esc(t('ability'))} <strong>${esc(abilName(ab))}</strong></span>` : '', it ? `<span>${esc(t('item'))} <button class="itlink" data-item="${it}">${ITEMS ? itemIcon(it, 20) : ''}<strong>${esc(itemName(it))}</strong></button></span>` : '', tera ? `<span>${esc(t('tera'))} ${pill(tera, 'xs')}</span>` : ''].filter(Boolean).join('');
    return `<div class="mem"><button data-pid="${pid}" aria-label="${esc(monName(pid))}">${spr(pid, 64)}</button><div class="top"><b>${esc(monName(pid))}</b><span class="lv">Lv. ${lv}</span>${pills(typesOf(m), 'xs')}</div>${info ? `<div class="info">${info}</div>` : ''}${moves.length ? `<div class="mvl">${moves.map((id) => { const o = mv(id); return o ? `<button data-move="${id}">${cat(o.cat)}<span>${esc(o.name)}</span>${pill(o.type, 'xs')}</button>` : ''; }).join('')}</div>` : ''}${kon(ti)}</div>`;
  }).join('')}</div>
  ${cn ? `<h3 class="sh">${esc(t('recCounters'))}<b>Lv. ${cn.A}</b></h3>
  ${canPick && !conds.length ? `<div class="pad"><div class="seg" style="margin:0 0 10px" role="group" aria-label="${esc(t('yourStarter'))}">${order.map((c) => `<button data-act="pick" data-c="${c}" class="${c === starter ? 'on' : ''}">${esc(label(c))}</button>`).join('')}</div></div>` : ''}
  ${cn.top.length ? `<div class="card">${cn.top.map((r) => counterRow(r, team.length)).join('')}</div>` : `<div class="empty" style="margin-top:0">${esc(t('noCounters'))}</div>`}
  ${noteI(t('counterNoteShort', cn.A), t('counterNote', cn.A) + (canPick && !conds.length && !starter ? ' ' + t('pickStarter') : ''))}` : ''}
  ${best.length ? `<h3 class="sh">${esc(t('goodTypes'))}<b>${esc(t('byTypeOnly'))}</b></h3><div class="card picks">${best.map((a) => `<div class="pk">${pill(a, 'sm')}<span>${esc(t('superOn', score[a], team.length))}</span></div>`).join('')}</div>` : ''}
  ${b.p.some((p) => p[2].length) ? '' : `<p class="note">${esc(t('noBossMoves'))}</p>`}`;
  v.acts = {
    pick: (btn) => { store.set(key, btn.dataset.c); const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; },
    beat: () => { setBeaten(v.i, !isBeaten(v.i)); const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; },
  };
}

