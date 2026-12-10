/* ---------------- Pokémon Champions ---------------- */
// The current season, what each update brought and the most used builds. data/champions.json is rebuilt
// a few times a day by a GitHub Action (tools/champions/build.py) from Pokémon Showdown, Smogon's usage
// statistics and the season list. The page reads the newest copy from GitHub and keeps the last one offline.
const CH_URL = 'https://raw.githubusercontent.com/Kadir1980/pokedex/main/data/champions.json';
const CH_KEY = 'pdxc.champ'; // cached data, kept apart from the pdx. settings so it is never synced
const CH_FRESH = 30 * 60000;
let CH = null, CH_LOAD = null, CH_AT = 0, CH_TRIED = false;
Object.assign(T.en, {
  champ: 'Champions', chSub: 'Season, new Pokémon and the meta', chRanked: 'Ranked Battles', chSeason: (s) => `Season ${s}`, chReg: (r) => `Regulation ${r}`,
  chLeftD: (n) => (n === 1 ? '1 day left' : `${n} days left`), chLeftH: (n) => `${n} h left`, chEnds: (d) => `ends ${d}`, chNext: 'Next season',
  chNextAt: (s, d) => `${s} starts ${d}`, chUntil: (d) => `until ${d}`, chNoDates: 'Dates not announced yet', chEndTbd: 'end date not announced yet',
  chBetween: 'Between seasons', chUpdate: (v) => `Update ${v}`, chNewIn: (r) => `New in Regulation ${r}`, chFound: (d) => `Spotted ${d}`,
  chPokemon: (n) => `${n} Pokémon`, chMegas: (n) => (n === 1 ? '1 Mega Evolution' : `${n} Mega Evolutions`), chItems: (n) => (n === 1 ? '1 item' : `${n} items`),
  chMoves: (n) => (n === 1 ? '1 move' : `${n} moves`), chAbils: (n) => (n === 1 ? '1 ability' : `${n} abilities`), chChanges: 'Balance changes', chGone: 'No longer usable',
  chF: { basePower: 'Power', accuracy: 'Accuracy', pp: 'PP', priority: 'Priority', type: 'Type', category: 'Category', chance: 'Effect chance' },
  chMeta: 'Meta builds', chDoubles: 'Doubles', chSingles: 'Singles',
  chMetaSrc: (r, m, n) => `Pokémon Showdown ladder · Regulation ${r} · ${m} · ${n} battles`,
  chMetaOld: (r) => `Regulation ${r} numbers come with the next monthly statistics.`,
  chShowAll: (n) => `Show all ${n}`, chUsedOn: (p) => `On ${p} of teams`, chBMoves: 'Moves', chBItems: 'Items', chBAbil: 'Ability', chBSpread: 'Nature and stat points', chMates: 'Common teammates',
  chSpNote: 'Stat points take the place of EVs in Champions: 66 in total, up to 32 in one stat.', chMegaStones: 'Mega Stones', chHeld: 'Held items',
  chOpenDex: 'Open in Pokédex', chSeasons: 'Seasons', chNow: 'Now', chEnded: 'Ended', chSoon: 'Next', chEarlier: 'Earlier updates', chLaunch: 'Launch',
  chLaunchSub: 'Changed from Scarlet & Violet', chLaunchCount: (p, m, i) => `${p} Pokémon, ${m} Mega Evolutions and ${i} items at launch.`,
  chUsable: 'Usable now', chPokemonL: 'Pokémon', chMegasL: 'Mega Evolutions', chItemsL: 'Items', chRules: 'Rules',
  chRuleFlat: 'Everyone is set to level 50. Bring 6 Pokémon and choose 4 in Doubles or 3 in Singles.', chRuleClause: 'One of each Pokémon and each held item per team. No Mythical or restricted Legendary Pokémon.',
  chRuleMega: 'Mega Evolution is allowed, once per battle.', chRuleOts: 'Doubles use open team sheets: both players see the moves, items and abilities.',
  chChecked: (d) => `Data checked ${d}.`, chSrc: 'From Pokémon Showdown, Smogon’s monthly usage statistics (via pkmn) and Bulbapedia’s season list, refreshed automatically several times a day.',
  chLoading: 'Loading the Champions data…', chFail: 'The Champions data could not be loaded. Check your connection.', chNew: 'New', chSearch: 'Search', chNone: 'Nothing found.',
  chSeeAll: 'Show all seasons',
});
Object.assign(T.de, {
  champ: 'Champions', chSub: 'Saison, neue Pokémon und die Meta', chRanked: 'Ranglistenkämpfe', chSeason: (s) => `Saison ${s}`, chReg: (r) => `Regelset ${r}`,
  chLeftD: (n) => (n === 1 ? 'Noch 1 Tag' : `Noch ${n} Tage`), chLeftH: (n) => `Noch ${n} Std.`, chEnds: (d) => `endet ${d}`, chNext: 'Nächste Saison',
  chNextAt: (s, d) => `${s} beginnt ${d}`, chUntil: (d) => `bis ${d}`, chNoDates: 'Termine noch nicht bekannt', chEndTbd: 'Ende noch nicht bekannt',
  chBetween: 'Zwischen zwei Saisons', chUpdate: (v) => `Update ${v}`, chNewIn: (r) => `Neu in Regelset ${r}`, chFound: (d) => `Entdeckt am ${d}`,
  chPokemon: (n) => `${n} Pokémon`, chMegas: (n) => (n === 1 ? '1 Mega-Entwicklung' : `${n} Mega-Entwicklungen`), chItems: (n) => (n === 1 ? '1 Item' : `${n} Items`),
  chMoves: (n) => (n === 1 ? '1 Attacke' : `${n} Attacken`), chAbils: (n) => (n === 1 ? '1 Fähigkeit' : `${n} Fähigkeiten`), chChanges: 'Balance-Änderungen', chGone: 'Nicht mehr nutzbar',
  chF: { basePower: 'Stärke', accuracy: 'Genauigkeit', pp: 'AP', priority: 'Priorität', type: 'Typ', category: 'Kategorie', chance: 'Effekt-Chance' },
  chMeta: 'Meta-Builds', chDoubles: 'Doppel', chSingles: 'Einzel',
  chMetaSrc: (r, m, n) => `Ladder von Pokémon Showdown · Regelset ${r} · ${m} · ${n} Kämpfe`,
  chMetaOld: (r) => `Zahlen für Regelset ${r} kommen mit der nächsten Monatsstatistik.`,
  chShowAll: (n) => `Alle ${n} zeigen`, chUsedOn: (p) => `In ${p} der Teams`, chBMoves: 'Attacken', chBItems: 'Items', chBAbil: 'Fähigkeit', chBSpread: 'Wesen und Statuspunkte', chMates: 'Häufige Teamkollegen',
  chSpNote: 'Statuspunkte ersetzen in Champions die EVs: 66 insgesamt, höchstens 32 in einem Wert.', chMegaStones: 'Mega-Steine', chHeld: 'Items zum Tragen',
  chOpenDex: 'Im Pokédex öffnen', chSeasons: 'Saisons', chNow: 'Jetzt', chEnded: 'Vorbei', chSoon: 'Als Nächstes', chEarlier: 'Frühere Updates', chLaunch: 'Start',
  chLaunchSub: 'Geändert gegenüber Karmesin & Purpur', chLaunchCount: (p, m, i) => `${p} Pokémon, ${m} Mega-Entwicklungen und ${i} Items zum Start.`,
  chUsable: 'Jetzt nutzbar', chPokemonL: 'Pokémon', chMegasL: 'Mega-Entwicklungen', chItemsL: 'Items', chRules: 'Regeln',
  chRuleFlat: 'Alle Pokémon kämpfen auf Level 50. Du bringst 6 mit und wählst 4 im Doppel oder 3 im Einzel.', chRuleClause: 'Jedes Pokémon und jedes getragene Item nur einmal pro Team. Keine mysteriösen und keine besonders legendären Pokémon.',
  chRuleMega: 'Mega-Entwicklung ist erlaubt, einmal pro Kampf.', chRuleOts: 'Im Doppel gelten offene Teamlisten: Beide sehen Attacken, Items und Fähigkeiten.',
  chChecked: (d) => `Daten geprüft: ${d}.`, chSrc: 'Aus Pokémon Showdown, den monatlichen Nutzungsstatistiken von Smogon (über pkmn) und der Saisonliste von Bulbapedia, mehrmals täglich automatisch aktualisiert.',
  chLoading: 'Champions-Daten werden geladen…', chFail: 'Die Champions-Daten konnten nicht geladen werden. Prüfe deine Verbindung.', chNew: 'Neu', chSearch: 'Suchen', chNone: 'Nichts gefunden.',
  chSeeAll: 'Alle Saisons zeigen',
});

function champCached() {
  if (!CH) {
    try { const d = JSON.parse(localStorage.getItem(CH_KEY) || 'null'); if (d && d.v === 1 && d.schedule) CH = d; } catch (e) { /* nothing saved yet */ }
  }
  return CH;
}
// the newest copy: GitHub first (updated by the Action), then the copy that came with the app
function champLoad() {
  if (CH_LOAD) return CH_LOAD;
  CH_TRIED = true;
  CH_LOAD = (async () => {
    for (const url of IN_CLAUDE ? ['data/champions.json'] : [CH_URL, 'data/champions.json']) {
      try {
        const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 7000);
        const r = await fetch(url, { cache: 'no-cache', signal: ctl.signal });
        clearTimeout(timer);
        if (!r.ok) continue;
        const d = await r.json();
        if (!d || d.v !== 1 || !d.schedule) continue;
        if (!CH || d.built >= CH.built) {
          CH = d;
          try { localStorage.setItem(CH_KEY, JSON.stringify(d)); } catch (e) { /* storage full: still shown this time */ }
        }
        CH_AT = Date.now();
        return CH;
      } catch (e) { /* try the next copy */ }
    }
    return CH;
  })().finally(() => { CH_LOAD = null; });
  return CH_LOAD;
}
// load in the background and redraw the pages that show the data when something new arrived
function champRefresh() {
  const before = CH && CH.built;
  return champLoad().then((d) => {
    if (!d || d.built === before) return;
    for (const k in STACKS) for (const v of STACKS[k]) if ((v.o.render === renderHub || v.o.render === renderChamp) && v.el.isConnected) { const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; }
  });
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && CH_TRIED && Date.now() - CH_AT > CH_FRESH) champRefresh();
});

// times in the file are UTC ('2026-12-02T02:00Z'); a season's end minute counts as part of it
const chT = (s) => Date.parse(/T\d\d:\d\dZ$/.test(s) ? s.replace('Z', ':00Z') : s);
const chDay = (ms) => new Date(ms).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
const chDayY = (ms) => new Date(ms).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' });
const chWhen = (ms) => new Date(ms).toLocaleString(locale(), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const chMonth = (m) => (m ? new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1, 1)).toLocaleDateString(locale(), { month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const chUpDay = (u) => chT(u.date + 'T00:00Z');
function chLeft(ms) {
  const d = ms / 86400000;
  return d >= 1 ? t('chLeftD', Math.ceil(d)) : t('chLeftH', Math.max(1, Math.ceil(ms / 3600000)));
}
function champWhen(ch, now = Date.now()) {
  const S = ch.schedule.seasons.map((s) => ({ ...s, a: chT(s.start), b: chT(s.end) + 60000 }));
  const R = ch.schedule.regs.map((r) => ({ ...r, a: chT(r.start), b: r.end ? chT(r.end) + 60000 : Infinity }));
  const k = S.findIndex((s) => now < s.b);
  let cur = null, next = null;
  if (k >= 0 && now >= S[k].a) { cur = S[k]; next = S[k + 1] || null; } else if (k >= 0) next = S[k];
  else { // past the last season we know of: the next one has started, its dates are not out yet
    const last = S[S.length - 1];
    cur = { id: 'M-' + (+last.id.split('-')[1] + 1), reg: null, a: last.b, b: 0 };
  }
  const reg = R.find((r) => now >= r.a && now < r.b) || null;
  const regId = (cur && cur.reg) || (reg && reg.id) || ch.now.reg;
  return { S, R, cur, next, reg: R.find((r) => r.id === regId) || reg, regId, now };
}

// Showdown names ('Tatsugiri-Droopy-Mega') to the app's Pokémon; forms the app lacks use their base sprite
const CH_FORM = { F: '♀', M: '♂' };
function chMon(name) {
  let pid = pidOfForme(name);
  if (!pid) pid = pidOfForme(name.replace(/-F(?=-|$)/, '-Female').replace(/-M(?=-|$)/, ''));
  const exact = !!pid;
  if (!pid) pid = pidOfForme(name.replace(/^(.+?)-[A-Za-z]+-(Mega(?:-[XYZ])?)$/, '$1-$2'));
  if (!pid) pid = pidOfForme(name.split('-')[0]);
  let label = name;
  if (exact) label = monName(pid);
  else {
    const parts = name.split('-'), base = pid ? spName(MON.get(pid).sid) : parts[0], rest = parts.slice(1);
    const mi = rest.indexOf('Mega'), xyz = mi >= 0 && /^[XYZ]$/.test(rest[mi + 1] || '') ? rest[mi + 1] : '';
    const form = rest.filter((x, i) => i !== mi && !(xyz && i === mi + 1)).map((x) => CH_FORM[x] || x).join(' ');
    label = (mi >= 0 ? (isDE() ? `Mega-${base}` : `Mega ${base}`) + (xyz ? ' ' + xyz : '') : base) + (form ? ` (${form})` : '');
  }
  return { pid, label };
}
const chSpr = (pid, size) => (pid ? spr(pid, size) : `<i class="spr" style="width:${size}px;height:${size}px" aria-hidden="true"></i>`);
let CH_ITID = null;
function chItemId(name) {
  if (ITEMS) {
    if (!CH_ITID) { CH_ITID = new Map(); ITEMS.byId.forEach((o) => { if (!CH_ITID.has(bid(o.en))) CH_ITID.set(bid(o.en), o.id); }); }
    const id = CH_ITID.get(bid(name));
    if (id) return id;
  }
  itemShown('');
  return ITID.get(bid(name)) || 0;
}
const chTypes = (ch, name) => ((ch.pokemon[bid(name)] || {}).t || []).map(typeIdOf).filter(Boolean);

// the hub banner: always the current season, and a badge while an update is new
function champBanner() {
  const ch = champCached();
  if (!CH_TRIED) champRefresh();
  if (!ch) return '';
  const w = champWhen(ch), c = w.cur;
  let line = t('chReg', w.regId), prog = 0;
  if (c && c.b) { line += ' · ' + chLeft(c.b - w.now); prog = Math.min(1, Math.max(0.02, (w.now - c.a) / (c.b - c.a))); } else if (c) line += ' · ' + t('chNoDates');
  else if (w.next) line = t('chNextAt', t('chSeason', w.next.id), chDay(w.next.a));
  const up = ch.updates.find((u) => !u.launch);
  const fresh = up && store.get('champSeen', '') !== up.id && w.now - chUpDay(up) < 45 * 86400000;
  let pics = [];
  if (fresh && up.add && up.add.pokemon) pics = champHeadline(ch, up).slice(0, 3).map((id) => chMon((ch.pokemon[id] || { n: id }).n).pid);
  else if (ch.meta && ch.meta.vgc) pics = ch.meta.vgc.top.slice(0, 3).map((p) => chMon(p.n).pid);
  return `<button class="cban" data-go="champ"><span class="cbt"><span class="ck">Pokémon Champions</span><b>${esc(c ? t('chSeason', c.id) : t('chBetween'))}</b><span class="cm">${esc(line)}</span>${prog ? `<span class="cprog"><i style="width:${(prog * 100).toFixed(1)}%"></i></span>` : ''}</span>${fresh ? `<span class="cnew">${esc(t('chNew'))}</span>` : ''}<span class="cart" aria-hidden="true">${pics.filter(Boolean).map((p) => spr(p, 54)).join('')}</span></button>`;
}
// the additions people talk about first: those with a new Mega Evolution, then the strongest
function champHeadline(ch, u) {
  const megaBase = new Set(((u.add || {}).megas || []).map((m) => bid((ch.pokemon[m] || {}).b || '')));
  const bst = (id) => { const p = chMon((ch.pokemon[id] || { n: id }).n).pid, m = MON.get(p); return m ? m.stats.reduce((a, x) => a + x, 0) : 0; };
  return [...((u.add || {}).pokemon || [])].sort((a, b) => (megaBase.has(b) - megaBase.has(a)) || bst(b) - bst(a));
}

function viewChamp() { return View({ title: '', back: true, large: true, render: renderChamp, route: ['page', 'champ'], state: { fmt: 'vgc', all: false, sall: false } }); }
function champTile(ch, id, mega) {
  const o = ch.pokemon[id] || { n: id, t: [] }, m = chMon(o.n);
  const sub = mega && o.it ? itemShown(o.it) : (o.t || []).map((x) => tname(typeIdOf(x))).join(' · ');
  return `<button class="cmon"${m.pid ? ` data-pid="${m.pid}"` : ''}>${chSpr(m.pid, 56)}<span>${esc(m.label)}</span><small>${esc(sub)}</small></button>`;
}
function champItemRow(ch, id) {
  const [name, desc] = ch.items[id] || [id, ''], iid = chItemId(name);
  const txt = (isDE() && iid && itemText(iid)) || desc || (iid && itemText(iid)) || '';
  const tag = iid ? `button class="lrow" data-item="${iid}"` : 'div class="lrow"';
  return `<${tag}>${itemIcon(iid, 32)}<span class="grow">${esc(iid ? itemName(iid) : name)}${txt ? `<small>${esc(txt)}</small>` : ''}</span>${iid ? ICON.chev : ''}</${iid ? 'button' : 'div'}>`;
}
function champMoveChip(ch, id) {
  const o = ch.moves[id] || { n: id, t: '' }, m = moveOf(o.n), tid = m ? m.type : typeIdOf(o.t);
  const attr = m ? ` data-move="${m.id}"` : o.d ? ` data-info="${esc(o.n + ': ' + o.d)}"` : '';
  return `<button${attr} style="--tc:${TCOL[tid] || TCOL[0]}"><i></i>${esc(m ? moveName(m.id) : o.n)}</button>`;
}
function champChanges(ch, chg) {
  const by = new Map();
  for (const c of chg || []) {
    if (typeof c.a === 'boolean' || typeof c.b === 'boolean') continue; // "can't miss" flags read badly as numbers
    if (!by.has(c.move)) by.set(c.move, []);
    by.get(c.move).push(c);
  }
  const F = t('chF');
  const val = (f, x) => (x == null ? '—' : f === 'accuracy' || f === 'chance' ? pct(x) : f === 'type' ? tname(typeIdOf(x)) : String(x));
  return [...by].map(([id, cs]) => {
    const o = ch.moves[id] || { n: id }, m = moveOf(o.n);
    const tag = m ? `button class="lrow" data-move="${m.id}"` : 'div class="lrow"';
    return `<${tag}><span class="grow">${esc(m ? moveName(m.id) : o.n)}<small>${esc(cs.map((c) => `${F[c.f] || c.f} ${val(c.f, c.a)} → ${val(c.f, c.b)}`).join(' · '))}</small></span>${m ? ICON.chev : ''}</${m ? 'button' : 'div'}>`;
  }).join('');
}
// everything one update brought, in the order players care about
function champUpdateHtml(ch, u) {
  const add = u.add || {}, rem = u.rem || {};
  let h = '';
  if (add.pokemon) h += `<div class="ssh">${esc(t('chPokemon', add.pokemon.length))}</div><div class="cstrip">${champHeadline(ch, u).map((id) => champTile(ch, id)).join('')}</div>`;
  if (add.megas) h += `<div class="ssh">${esc(t('chMegas', add.megas.length))}</div><div class="cstrip">${add.megas.map((id) => champTile(ch, id, true)).join('')}</div>`;
  if (add.items) h += `<div class="ssh">${esc(t('chItems', add.items.length))}</div><div class="list cl">${add.items.map((id) => champItemRow(ch, id)).join('')}</div>`;
  if (add.moves) h += `<div class="ssh">${esc(t('chMoves', add.moves.length))}</div><div class="cmv">${add.moves.map((id) => champMoveChip(ch, id)).join('')}</div>`;
  if (add.abilities) h += `<div class="ssh">${esc(t('chAbils', add.abilities.length))}</div><div class="cmv">${add.abilities.map((id) => { const [n, d] = ch.abilities[id] || [id, '']; const aid = abilIdOf(n); return `<button${aid ? ` data-abil="${aid}"` : d ? ` data-info="${esc(n + ': ' + d)}"` : ''}>${esc(aid ? abilName(aid) : n)}</button>`; }).join('')}</div>`;
  const chg = champChanges(ch, u.chg);
  if (chg) h += `<div class="ssh">${esc(u.launch ? t('chLaunchSub') : t('chChanges'))}</div><div class="list cl">${chg}</div>`;
  const gone = [...(rem.pokemon || []), ...(rem.megas || [])];
  if (gone.length) h += `<div class="ssh">${esc(t('chGone'))}</div><div class="cstrip">${gone.map((id) => champTile(ch, id)).join('')}</div>`;
  if (rem.items) h += `<div class="ssh">${esc(t('chGone'))} · ${esc(t('chItemsL'))}</div><div class="list cl">${rem.items.map((id) => champItemRow(ch, id)).join('')}</div>`;
  return h;
}
const champUpdTitle = (u) => (u.launch ? `${t('chLaunch')} · ${t('chReg', u.reg)}` : u.id.length > 3 ? t('chFound', chDayY(chUpDay(u))) : t('chReg', u.reg) + (u.ver ? ` · ${t('chUpdate', u.ver)}` : ''));
function champUpdSum(u) {
  const a = u.add || {}, c = u.count;
  const parts = c ? [t('chPokemon', c.pokemon), t('chMegas', c.megas), t('chItems', c.items)]
    : [a.pokemon && t('chPokemon', a.pokemon.length), a.megas && t('chMegas', a.megas.length), a.items && t('chItems', a.items.length), a.moves && t('chMoves', a.moves.length), (u.chg || []).length && t('chChanges')];
  return [chDayY(chUpDay(u)), parts.filter(Boolean).join(', ')].filter(Boolean).join(' · ');
}
const champSheetTap = (e) => {
  const el = e.target.closest('[data-pid],[data-move],[data-item],[data-abil],[data-info]');
  if (!el) return;
  if (el.dataset.info != null) { toast(el.dataset.info, 4200); return; }
  closeSheet();
  if (el.dataset.pid) push(viewMon(+el.dataset.pid));
  else if (el.dataset.move) push(viewMove(+el.dataset.move));
  else if (el.dataset.abil) push(viewAbility(+el.dataset.abil));
  else push(viewItem(+el.dataset.item));
};
function champUpdSheet(ch, u) {
  if (!u) return;
  const intro = u.launch && u.count ? `<p class="note" style="margin-top:0">${esc(t('chLaunchCount', u.count.pokemon, u.count.megas, u.count.items))}</p>` : `<p class="note" style="margin-top:0">${esc(chDayY(chUpDay(u)))}</p>`;
  openSheet(champUpdTitle(u), `<div class="csh">${intro}${champUpdateHtml(ch, u)}</div>`, champSheetTap);
}
// one Pokémon's build from the usage statistics
function champBuild(ch, p, fmt) {
  const m = chMon(p.n), S = t('statsShort');
  const mega = CGD ? Object.values(CGD.pk).find((e) => e.length > 3 && e[0] === p.n) : null;
  const base = mega ? mega[3] : p.n;
  const full = CGD ? ((CGD.builds[base] || {})[fmt] || []).filter((b) => !mega || b.i === mega[4]) : [];
  const bar = (label, x, sub) => `<div class="cbar"><span class="grow"><span>${label}</span>${sub ? `<small>${esc(sub)}</small>` : ''}<span class="tr"><i style="width:${Math.min(100, x).toFixed(1)}%"></i></span></span><b>${esc(pct(x))}</b></div>`;
  const pts = (s) => s.split('/').map((x, i) => (+x ? `${x} ${S[i]}` : '')).filter(Boolean).join(' · ');
  const tys = chTypes(ch, p.n);
  let h = `<div class="cbh">${chSpr(m.pid, 72)}<div class="grow"><b>${esc(t('chUsedOn', pct(p.u)))}</b>${tys.length ? pills(tys, 'sm') : ''}</div></div>`;
  if (full.length) h += `<h3 class="sh">${esc(t('chBuilds'))}</h3><div class="bstrip">${full.map((b, k) => champBuildCard(b, k, 'cadd')).join('')}</div>${noteI(t('chBuildsShort'), t('chBuildsNote'))}`;
  h += `<h3 class="sh">${esc(t('chBMoves'))}</h3><div class="card">${p.mv.map(([k, x]) => { const mv = moveOf(k); return bar(`<em class="cdot" style="--tc:${TCOL[mv ? mv.type : 0]}"></em>${esc(mv ? moveName(mv.id) : k)}`, x); }).join('')}</div>`;
  if (p.it.length) h += `<h3 class="sh">${esc(t('chBItems'))}</h3><div class="card">${p.it.map(([k, x]) => bar(esc(itemShown(k)), x)).join('')}</div>`;
  if (p.ab.length) h += `<h3 class="sh">${esc(t('chBAbil'))}</h3><div class="card">${p.ab.map(([k, x]) => bar(esc(abilShown(k)), x)).join('')}</div>`;
  if (p.sp.length) h += `<h3 class="sh">${esc(t('chBSpread'))}</h3><div class="card">${p.sp.map(([nat, s, x]) => bar(esc(natureName(nat) === '—' ? nat : natureName(nat)), x, pts(s))).join('')}</div><p class="note">${esc(t('chSpNote'))}</p>`;
  if (p.tm.length) h += `<h3 class="sh">${esc(t('chMates'))}</h3><div class="cgrid">${p.tm.map(([n, x]) => { const q = chMon(n); return `<button class="cmon"${q.pid ? ` data-pid="${q.pid}"` : ''}>${chSpr(q.pid, 50)}<span>${esc(q.label)}</span><small>${esc(pct(x))}</small></button>`; }).join('')}</div>`;
  if (m.pid) h += `<div class="pad cbtn"><button class="btn sec" data-pid="${m.pid}">${esc(t('chOpenDex'))}</button></div>`;
  openSheet(m.label, `<div class="csh">${h}</div>`, (e) => {
    const add = e.target.closest('[data-act=cadd]');
    if (add) { const b = full[+add.dataset.b]; if (b) champAddBuild(base, b); return; }
    champSheetTap(e);
  });
}
// every usable Pokémon, Mega Evolution or item, with a search field
function champRoster(ch, kind) {
  let groups;
  if (kind === 'items') {
    const cell = (id) => { const [n] = ch.items[id] || [id], iid = chItemId(n), nm = iid ? itemName(iid) : n; return [nm, `<button class="cmon ci"${iid ? ` data-item="${iid}"` : ''} data-q="${esc(norm(nm) + ' ' + norm(n))}">${itemIcon(iid, 36)}<span>${esc(nm)}</span></button>`]; };
    const ids = ch.itemlist || [], stone = (id) => (ch.items[id] || [])[2] === 1, byName = (a, b) => a[0].localeCompare(b[0], locale());
    groups = [[t('chHeld'), ids.filter((id) => !stone(id)).map(cell).sort(byName)], [t('chMegaStones'), ids.filter(stone).map(cell).sort(byName)]].filter((g) => g[1].length);
  } else groups = [['', (kind === 'megas' ? ch.megas : ch.roster).map((id) => { const o = ch.pokemon[id] || { n: id, t: [] }, m = chMon(o.n); return [m.label, `<button class="cmon"${m.pid ? ` data-pid="${m.pid}"` : ''} data-q="${esc(norm(m.label) + ' ' + norm(o.n))}">${chSpr(m.pid, 50)}<span>${esc(m.label)}</span><small>${esc((o.t || []).map((x) => tname(typeIdOf(x))).join(' · '))}</small></button>`]; })]];
  const total = groups.reduce((a, g) => a + g[1].length, 0);
  const title = kind === 'items' ? t('chItemsL') : kind === 'megas' ? t('chMegasL') : t('chPokemonL');
  const html = `<div class="pad"><label class="search">${ICON.search}<input type="search" placeholder="${esc(t('chSearch'))}" aria-label="${esc(t('chSearch'))}" autocomplete="off" autocorrect="off" spellcheck="false"></label></div>${groups.map(([g, cells]) => `<div class="cgrp">${g ? `<div class="ssh">${esc(g)}</div>` : ''}<div class="cgrid croster">${cells.map((c) => c[1]).join('')}</div></div>`).join('')}<p class="empty cnone" hidden>${esc(t('chNone'))}</p>`;
  openSheet(`${title} · ${total}`, html, champSheetTap, (body) => {
    const inp = body.querySelector('input'), grps = [...body.querySelectorAll('.cgrp')], none = body.querySelector('.cnone');
    inp.addEventListener('input', () => {
      const q = norm(inp.value.trim());
      let n = 0;
      for (const g of grps) {
        let k = 0;
        for (const b of g.querySelectorAll('.cmon')) { const on = !q || b.dataset.q.includes(q); b.hidden = !on; k += on; }
        g.hidden = !k;
        n += k;
      }
      none.hidden = n > 0;
    });
  });
}

function renderChamp(v) {
  v.title(t('champ'));
  const ch = champCached();
  if (!v.state.loaded) { v.state.loaded = true; if (!ch || Date.now() - CH_AT > CH_FRESH) champRefresh().then(() => { if (!CH && v.el.isConnected) v.render(); }); }
  const head = `<div class="lt"><div><h2>${esc(t('champ'))}</h2><p>Pokémon Champions</p></div></div>`;
  if (!ch) {
    v.sc.innerHTML = head + `<div class="empty">${esc(CH_LOAD ? t('chLoading') : t('chFail'))}${CH_LOAD ? '' : `<div style="margin-top:12px"><button class="btn sm" data-act="retry">${esc(t('retry'))}</button></div>`}</div>`;
    v.acts = { retry: () => { champRefresh().then(() => v.render()); v.render(); } };
    return;
  }
  needItems(v);
  const w = champWhen(ch), c = w.cur, r = w.reg;
  let h = head;
  // the season right now
  h += `<div class="chero"><div class="chk">${esc(t('chRanked'))} · ${esc(t('chReg', w.regId))}</div><div class="chs">${esc(c ? t('chSeason', c.id) : t('chBetween'))}</div>`;
  if (c && c.b) {
    const prog = Math.min(1, Math.max(0.02, (w.now - c.a) / (c.b - c.a)));
    h += `<span class="cprog" role="progressbar" aria-label="${esc(c ? t('chSeason', c.id) : '')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(prog * 100)}"><i style="width:${(prog * 100).toFixed(1)}%"></i></span><div class="chd"><span>${esc(chDay(c.a))}</span><span>${esc(chDay(c.b - 60000))}</span></div><div class="chl">${esc(chLeft(c.b - w.now))} · ${esc(t('chEnds', chWhen(c.b - 60000)))}</div>`;
  } else if (c) h += `<div class="chl">${esc(t('chNoDates'))}</div>`;
  else if (w.next) h += `<div class="chl">${esc(t('chNextAt', t('chSeason', w.next.id), chWhen(w.next.a)))}</div>`;
  h += '</div>';
  const rows = [];
  if (c && w.next) rows.push([t('chNext'), `${t('chNextAt', w.next.id, chWhen(w.next.a))} · ${t('chUntil', chDay(w.next.b - 60000))}`]);
  else if (c && c.b) rows.push([t('chNext'), `${t('chNextAt', 'M-' + (+c.id.split('-')[1] + 1), chWhen(c.b))} · ${t('chEndTbd')}`]);
  if (r) rows.push([t('chReg', r.id), (r.b < Infinity ? `${chDayY(r.a)} – ${chDayY(r.b - 60000)}` : chDayY(r.a)) + (r.ver ? ` · ${t('chUpdate', r.ver)}` : '')]);
  if (rows.length) h += `<div class="list">${rows.map(([a, b]) => `<div class="lrow"><span class="grow">${esc(a)}<small>${esc(b)}</small></span></div>`).join('')}</div>`;

  // what this regulation brought
  for (const u of ch.updates.filter((x) => x.reg === w.regId && !x.launch)) {
    const when = [u.ver ? t('chUpdate', u.ver) : '', chDayY(chUpDay(u))].filter(Boolean).join(' · ');
    h += `<h3 class="sh">${esc(u.id.length > 3 ? t('chFound', chDayY(chUpDay(u))) : t('chNewIn', u.reg))}<b>${esc(u.id.length > 3 ? '' : when)}</b></h3>${champUpdateHtml(ch, u)}`;
  }

  // the meta
  const M = ch.meta || {}, fmts = ['vgc', 'bss'].filter((k) => M[k] && M[k].top.length), fmt = fmts.includes(v.state.fmt) ? v.state.fmt : fmts[0];
  if (fmt) {
    const f = M[fmt], shown = v.state.all ? f.top : f.top.slice(0, 15), max = f.top[0].u || 1;
    h += `<h3 class="sh">${esc(t('chMeta'))}</h3><div class="pad"><div class="seg" role="group" aria-label="${esc(t('chMeta'))}">${fmts.map((k) => `<button data-act="cfmt" data-f="${k}" class="${k === fmt ? 'on' : ''}" aria-pressed="${k === fmt}">${esc(t(k === 'vgc' ? 'chDoubles' : 'chSingles'))}</button>`).join('')}</div></div>`;
    h += `<p class="note">${esc(t('chMetaSrc', f.reg || '?', chMonth(f.month), f.battles.toLocaleString(locale())))}${f.reg && f.reg !== w.regId ? `<br>${esc(t('chMetaOld', w.regId))}` : ''}</p>`;
    h += `<div class="list">${shown.map((p, i) => {
      const m = chMon(p.n), sub = [p.it[0] && itemShown(p.it[0][0]), p.ab[0] && abilShown(p.ab[0][0])].filter(Boolean).join(' · ');
      return `<button class="cbrow" data-act="cbuild" data-i="${i}"><span class="rk">${i + 1}</span>${chSpr(m.pid, 50)}<span class="grow"><span class="nm">${esc(m.label)}</span><small>${esc(sub)}</small></span><span class="pc">${esc(pct(p.u))}<i style="width:${Math.max(6, (p.u / max) * 100).toFixed(0)}%"></i></span></button>`;
    }).join('')}</div>`;
    if (!v.state.all && f.top.length > shown.length) h += `<div class="pad cbtn"><button class="btn sm ghost" data-act="call">${esc(t('chShowAll', f.top.length))}</button></div>`;
  }

  // teams from open team sheets, and the way into the team builder
  if (!CGD && !v.state.cgd) { v.state.cgd = true; cgdReady().then((d) => { if (d && v.el.isConnected) { const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; } }); }
  if (CGD && CGD.teams.length) h += `<h3 class="sh">${esc(t('chTeams'))}<b>${esc(t('chDoubles'))}</b></h3><div class="list">${CGD.teams.slice(0, v.state.tall ? 24 : 6).map(champTeamRow).join('')}</div>${CGD.teams.length > 6 && !v.state.tall ? `<div class="pad cbtn"><button class="btn sm ghost" data-act="tall">${esc(t('chShowAll', CGD.teams.length))}</button></div>` : ''}<p class="note">${esc(t('chTeamsSub', CGD.teams.length))}</p>`;
  h += `<div class="list" style="margin-top:14px"><button class="lrow" data-act="cplay"><span class="ic" style="background:#1B5659"><svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><path d="M10 4v12M4 10h12"/></svg></span><span class="grow">${esc(t('chPlayAs'))}<small>${esc(t('chGameSub'))}</small></span>${ICON.chev}</button></div>`;

  // seasons, newest first
  const now = w.now, seasons = [...w.S].reverse(), sShown = v.state.sall ? seasons : seasons.slice(0, 5);
  h += `<h3 class="sh">${esc(t('chSeasons'))}</h3><div class="list">${sShown.map((s) => {
    const st = now >= s.b ? 'ended' : now >= s.a ? 'now' : 'soon';
    return `<div class="lrow"><span class="grow">${esc(t('chSeason', s.id))}<small>${esc(`${t('chReg', s.reg)} · ${chDay(s.a)} – ${chDayY(s.b - 60000)}`)}</small></span><span class="ctag ${st}">${esc(t(st === 'now' ? 'chNow' : st === 'ended' ? 'chEnded' : 'chSoon'))}</span></div>`;
  }).join('')}</div>`;
  if (!v.state.sall && seasons.length > sShown.length) h += `<div class="pad cbtn"><button class="btn sm ghost" data-act="sall">${esc(t('chSeeAll'))}</button></div>`;

  // earlier updates
  const older = ch.updates.filter((u) => u.reg !== w.regId || u.launch);
  if (older.length) h += `<h3 class="sh">${esc(t('chEarlier'))}</h3><div class="list">${older.map((u) => `<button class="lrow" data-act="cupd" data-u="${esc(u.id)}"><span class="grow">${esc(champUpdTitle(u))}<small>${esc(champUpdSum(u))}</small></span>${ICON.chev}</button>`).join('')}</div>`;

  // what can be used, and the rules
  const n = ch.counts || {};
  h += `<h3 class="sh">${esc(t('chUsable'))}</h3><div class="list">${[['pokemon', t('chPokemonL'), n.pokemon], ['megas', t('chMegasL'), n.megas], ['items', t('chItemsL'), n.items]].filter((x) => x[2] && (x[0] !== 'items' || ch.itemlist)).map(([k, l, c2]) => `<button class="lrow" data-act="croster" data-k="${k}"><span class="grow">${esc(l)}</span><span class="ccount">${c2}</span>${ICON.chev}</button>`).join('')}</div>`;
  const rules = ch.now.rules || [], lines = [];
  if (rules.includes('Flat Rules')) lines.push(t('chRuleFlat'), t('chRuleClause'));
  lines.push(t('chRuleMega'));
  if (rules.includes('Open Team Sheets')) lines.push(t('chRuleOts'));
  h += `<h3 class="sh">${esc(t('chRules'))}</h3><div class="card"><ul class="crules">${lines.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  h += `<p class="note cfoot">${esc(t('chChecked', chWhen(chT(ch.built))))} ${esc(t('chSrc'))}</p>`;
  v.sc.innerHTML = h;

  const up = ch.updates.find((u) => !u.launch);
  if (up && store.get('champSeen', '') !== up.id) store.set('champSeen', up.id);
  const keep = (fn) => () => { const y = v.sc.scrollTop; fn(); v.render(); v.sc.scrollTop = y; };
  v.acts = {
    cfmt: (el) => { v.state.fmt = el.dataset.f; v.state.all = false; v.render(); },
    call: keep(() => { v.state.all = true; }),
    sall: keep(() => { v.state.sall = true; }),
    tall: keep(() => { v.state.tall = true; }),
    cbuild: (el) => champBuild(ch, M[fmt].top[+el.dataset.i], fmt),
    cteam: (el) => champTeamSheet(CGD.teams[+el.dataset.k]),
    cplay: () => champToTeams(() => setTab('team')),
    cupd: (el) => champUpdSheet(ch, ch.updates.find((u) => u.id === el.dataset.u)),
    croster: (el) => champRoster(ch, el.dataset.k),
  };
}

