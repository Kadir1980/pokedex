/* ---------------- Battle Frontier, the fights: abilities and held items ----------------
   By their English names without spaces. Every list is one question the rules ask: how hard does it hit, how much does it
   shrug off, what happens on a touch, on arrival, over time. An ability that has nothing to do in a real-time fight is
   simply not here. Teravolt and the like switch off what defends (faGuard). */
const FA_BREAK = new Set(['moldbreaker', 'teravolt', 'turboblaze']);
const faAb = (F, u) => (F.gas && u.ab !== 'neutralizinggas' ? '' : u.ab);
const faGuard = (F, v, u) => (u && FA_BREAK.has(faAb(F, u)) ? '' : faAb(F, v));
const faItem = (F, u) => (faAb(F, u) === 'klutz' ? '' : u.it);

// types it does not even feel, and what it gets out of them
const FA_DRINK = { levitate: [5], voltabsorb: [13, 'hp'], motordrive: [13, { spe: 1 }], lightningrod: [13, { spa: 1 }], waterabsorb: [11, 'hp'], dryskin: [11, 'hp'], stormdrain: [11, { spa: 1 }], flashfire: [10, 'fire'], wellbakedbody: [10, { def: 2 }], sapsipper: [12, { atk: 1 }], eartheater: [5, 'hp'] };
function faDrink(F, v, m, u) {
  const ab = faGuard(F, v, u), d = FA_DRINK[ab];
  if (d && d[0] === m.t && !(ab === 'levitate' && (F.grav || m.id === 614)) && !((ab === 'lightningrod' || ab === 'stormdrain') && F.gen < 5)) return d[1] || 'no';
  if (v.it === 'airballoon' && m.t === 5) return 'no';
  if (v.vol.rise && m.t === 5) return 'no';
  if ((ab === 'soundproof' && faIs(m, 's')) || (ab === 'bulletproof' && faIs(m, 'o')) || ((ab === 'overcoat' || v.t.includes(12)) && F.gen >= 6 && faIs(m, 'd'))) return 'no';
  if (ab === 'windrider' && faIs(m, 'w')) return { atk: 1 };
  if (m.pr && ['queenlymajesty', 'dazzling', 'armortail'].some((x) => faOn(F, v.side).some((w) => faGuard(F, w, u) === x))) return 'no';
  if (ab === 'goodasgold' && m.c === 1) return 'no';
  return '';
}
// what type a move becomes in these hands, and the push that comes with it
const FA_TURN = { aerilate: 3, pixilate: 18, refrigerate: 15, galvanize: 13 };
const faTypeOf = (F, u, m) => { const ab = faAb(F, u); return ab === 'normalize' && m.t ? 1 : m.t === 1 && FA_TURN[ab] ? FA_TURN[ab] : ab === 'liquidvoice' && faIs(m, 's') ? 11 : m.x === 'weather' && F.sky ? { sun: 10, rain: 11, sand: 6, hail: 15 }[F.sky] : m.t; };

/* how hard: a factor on the damage of u's move m (type ty, effectiveness k) against v */
const FA_PINCH = { overgrow: 12, blaze: 10, torrent: 11, swarm: 7 };
const FA_FAVOUR = { steelworker: 9, steelyspirit: 9, transistor: 13, dragonsmaw: 16, rockypayload: 6, waterbubble: 11 };
const FA_FLAGGED = { ironfist: ['p', 1.2], strongjaw: ['b', 1.5], megalauncher: ['u', 1.5], sharpness: ['l', 1.5], toughclaws: ['c', 1.3], punkrock: ['s', 1.3] };
const FA_TYPED = { silkscarf: 1, blackbelt: 2, sharpbeak: 3, poisonbarb: 4, softsand: 5, hardstone: 6, silverpowder: 7, spelltag: 8, metalcoat: 9, charcoal: 10, mysticwater: 11, miracleseed: 12, magnet: 13, twistedspoon: 14, nevermeltice: 15, dragonfang: 16, blackglasses: 17, normalgem: 1, flyinggem: 3 };
const faExtra = (m) => m.ail || (m.b && m.c !== 1) || m.fl || (m.cf && m.c !== 1) || m.u; // has more to it than damage
function faForce(F, u, m, v, ty, k) {
  const ab = faAb(F, u), it = faItem(F, u), phys = m.c === 2;
  let x = 1;
  if (FA_FLAGGED[ab] && faIs(m, FA_FLAGGED[ab][0])) x *= FA_FLAGGED[ab][1];
  if (FA_PINCH[ab] === ty && u.hp < u.max / 3) x *= 1.5;
  if (FA_FAVOUR[ab] === ty) x *= ab === 'waterbubble' ? 2 : 1.5;
  if (FA_TURN[ab] && m.t === 1) x *= 1.2;
  if (ab === 'normalize') x *= 1.2;
  switch (ab) {
    case 'hugepower': case 'purepower': if (phys) x *= 2; break;
    case 'gorillatactics': case 'hustle': if (phys) x *= 1.5; break;
    case 'guts': if (phys && u.st) x *= 1.5; break;
    case 'toxicboost': if (phys && u.st === 'psn') x *= 1.5; break;
    case 'flareboost': if (!phys && u.st === 'brn') x *= 1.5; break;
    case 'technician': if (m.p <= 60) x *= 1.5; break;
    case 'reckless': if (m.rc || m.cd2) x *= 1.2; break;
    case 'sheerforce': if (faExtra(m)) x *= 1.3; break;
    case 'analytic': if (u.spe < v.spe) x *= 1.3; break;
    case 'stakeout': if (F.t - v.inAt < 3) x *= 2; break;
    case 'tintedlens': if (k < 1) x *= 2; break;
    case 'neuroforce': if (k > 1) x *= 1.25; break;
    case 'solarpower': if (!phys && F.sky === 'sun') x *= 1.5; break;
    case 'sandforce': if (F.sky === 'sand' && [5, 6, 9].includes(ty)) x *= 1.3; break;
    case 'parentalbond': x *= 1.25; break;
    case 'defeatist': if (u.hp < u.max / 2) x *= 0.5; break;
    case 'slowstart': if (phys && F.t - u.inAt < 14) x *= 0.5; break;
    case 'supremeoverlord': x *= 1 + 0.1 * F.units.filter((w) => w.side === u.side && w.hp <= 0).length; break;
    case 'orichalcumpulse': if (phys && F.sky === 'sun') x *= 1.33; break;
    case 'hadronengine': if (!phys && F.turf === 'electric') x *= 1.33; break;
    case 'protosynthesis': if (F.sky === 'sun') x *= 1.25; break;
    case 'quarkdrive': if (F.turf === 'electric') x *= 1.25; break;
    case 'plus': case 'minus': if (!phys && faOn(F, u.side).some((w) => w !== u && /^(plus|minus)$/.test(w.ab))) x *= 1.5; break;
    case 'rivalry': x *= 1.1; break;
    case 'flowergift': if (phys && F.sky === 'sun') x *= 1.5; break;
    default:
  }
  if (u.fire && ty === 10) x *= 1.5;
  for (const w of faOn(F, u.side)) if (w !== u) { if (w.ab === 'battery' && !phys) x *= 1.3; if (w.ab === 'powerspot') x *= 1.3; if (w.ab === 'steelyspirit' && ty === 9) x *= 1.5; }
  if (F.aura === 17 && ty === 17) x *= 1.33;
  if (F.aura === 18 && ty === 18) x *= 1.33;
  if (F.ruin) for (const w of F.ruin) if (w !== v && w.hp > 0 && w.where === 'field') { if (w.ab === 'swordofruin' && phys) x *= 1.25; if (w.ab === 'beadsofruin' && !phys) x *= 1.25; }
  // what it carries
  if (FA_TYPED[it] === ty) x *= it.endsWith('gem') ? 1.3 : 1.2;
  if (it === 'choiceband' && phys) x *= 1.5;
  if (it === 'choicespecs' && !phys) x *= 1.5;
  if (it === 'lifeorb') x *= 1.3;
  if (it === 'expertbelt' && k > 1) x *= 1.2;
  if (it === 'muscleband' && phys) x *= 1.1;
  if (it === 'wiseglasses' && !phys) x *= 1.1;
  if (it === 'lightball' && [25, 10080].includes(u.pid)) x *= 2;
  if (it === 'thickclub' && phys && [104, 105].includes(u.pid)) x *= 2;
  return x;
}
/* how much of it v shrugs off */
function faShrug(F, u, m, v, ty, k) {
  const ab = faGuard(F, v, u), it = faItem(F, v), phys = m.c === 2;
  let x = 1;
  switch (ab) {
    case 'thickfat': if (ty === 10 || ty === 15) x *= 0.5; break;
    case 'heatproof': case 'waterbubble': if (ty === 10) x *= 0.5; break;
    case 'dryskin': if (ty === 10) x *= 1.25; break;
    case 'purifyingsalt': if (ty === 8) x *= 0.5; break;
    case 'filter': case 'solidrock': case 'prismarmor': if (k > 1) x *= 0.75; break;
    case 'multiscale': case 'shadowshield': if (v.hp >= v.max) x *= 0.5; break;
    case 'terashell': if (v.hp >= v.max && k >= 1) x *= 0.5 / k; break;
    case 'furcoat': if (phys) x *= 0.5; break;
    case 'icescales': if (!phys) x *= 0.5; break;
    case 'marvelscale': if (phys && v.st) x *= 0.67; break;
    case 'fluffy': if (faIs(m, 'c')) x *= 0.5; if (ty === 10) x *= 2; break;
    case 'punkrock': if (faIs(m, 's')) x *= 0.5; break;
    case 'wonderguard': if (k <= 1 && m.t) x = 0; break;
    case 'grasspelt': if (phys && F.turf === 'grassy') x *= 0.67; break;
    case 'tabletsofruin': if (phys) x *= 0.75; break;
    case 'vesselofruin': if (!phys) x *= 0.75; break;
    default:
  }
  if (faOn(F, v.side).some((w) => w !== v && w.ab === 'friendguard')) x *= 0.75;
  if (it === 'assaultvest' && !phys) x *= 0.67;
  if (it === 'eviolite' && (EVO_FROM.get(v.pid) || []).length) x *= 0.67;
  return x;
}
// speed, for walking and for how often somebody can act
function faHaste(F, u) {
  const ab = faAb(F, u), it = faItem(F, u);
  let x = 1;
  if ({ chlorophyll: 'sun', swiftswim: 'rain', sandrush: 'sand', slushrush: 'hail' }[ab] === F.sky && F.sky) x *= 2;
  if (ab === 'surgesurfer' && F.turf === 'electric') x *= 2;
  if (ab === 'quickfeet' && u.st) x *= 1.5;
  if (ab === 'unburden' && u.had && !u.it) x *= 2;
  if (ab === 'slowstart' && F.t - u.inAt < 14) x *= 0.5;
  if (it === 'choicescarf') x *= 1.5;
  if (it === 'ironball') x *= 0.5;
  if (u.st === 'par' && ab !== 'quickfeet') x *= F.gen < 7 ? 0.35 : 0.5;
  if (F.sc[u.side].tailwind) x *= 1.8;
  return x;
}
// what no illness gets past
function faHealthy(F, v, st, u) {
  const ab = faGuard(F, v, u), T = v.t;
  if (v.st || (F.sc[v.side].safeguard && u && u.side !== v.side)) return true;
  if ((st === 'brn' && T.includes(10)) || (st === 'frz' && T.includes(15)) || (st === 'par' && T.includes(13) && F.gen >= 6) || (st === 'psn' && (T.includes(4) || T.includes(9)) && !(u && u.ab === 'corrosion'))) return true;
  if (F.turf === 'misty' && !faAir(F, v)) return true;
  if (['comatose', 'purifyingsalt', 'goodasgold'].includes(ab) || (ab === 'leafguard' && F.sky === 'sun') || (ab === 'shieldsdown' && v.hp > v.max / 2)) return true;
  if (faOn(F, v.side).some((w) => (w.ab === 'flowerveil' && T.includes(12)) || (st === 'slp' && w.ab === 'sweetveil') || (st === 'psn' && w.ab === 'pastelveil'))) return true;
  return { slp: ['insomnia', 'vitalspirit'], par: ['limber'], psn: ['immunity'], brn: ['waterveil', 'waterbubble', 'thermalexchange'], frz: ['magmaarmor'] }[st].includes(ab) || (st === 'slp' && F.turf === 'electric');
}

/* somebody arrives */
const FA_SKY = { drizzle: 'rain', primordialsea: 'rain', drought: 'sun', desolateland: 'sun', orichalcumpulse: 'sun', sandstream: 'sand', snowwarning: 'hail' };
const FA_TURF = { electricsurge: 'electric', hadronengine: 'electric', psychicsurge: 'psychic', grassysurge: 'grassy', mistysurge: 'misty' };
function faArrive(F, u) {
  const ab = faAb(F, u), foes = faOn(F, 1 - u.side), show = () => faSay(F, 'abil', u);
  if (FA_SKY[ab]) { show(); faSky(F, FA_SKY[ab], u, 24); }
  if (FA_TURF[ab]) { show(); faTurf(F, FA_TURF[ab], u, 24); }
  if (ab === 'intimidate' && foes.length) { show(); for (const w of foes) if (!['innerfocus', 'oblivious', 'owntempo', 'scrappy'].includes(w.ab) || F.gen < 8) faBoost(F, w, { atk: -1 }, u); }
  if (ab === 'download' && foes.length) { const d = foes.reduce((a, w) => a + w.s.def - w.s.spd, 0); show(); faBoost(F, u, d < 0 ? { atk: 1 } : { spa: 1 }, u); }
  if (ab === 'intrepidsword') { show(); faBoost(F, u, { atk: 1 }, u); }
  if (ab === 'dauntlessshield') { show(); faBoost(F, u, { def: 1 }, u); }
  if (ab === 'trace' && foes.length) { const w = foes[Math.floor(Math.random() * foes.length)]; if (w.ab && !['trace', 'multitype', 'illusion', 'wonderguard'].includes(w.ab)) { u.ab = w.ab; u.abName = w.abName; show(); if (u.ab !== 'trace') faArrive(F, u); } return; }
  if (ab === 'imposter' && foes.length && !u.was) FA_DO.transform(F, u, null, faNear(F, u));
  if (ab === 'supersweetsyrup') { show(); for (const w of foes) faBoost(F, w, { eva: -1 }, u); }
  if (ab === 'hospitality') { const w = faFriend(F, u, (q) => -q.hp / q.max, 1); if (w && w.hp < w.max) { show(); faHeal(F, w, w.max * 0.18); } }
  if (ab === 'screencleaner') for (const s of F.sc) for (const k of ['reflect', 'lightscreen', 'auroraveil']) delete s[k];
  if (ab === 'neutralizinggas') { show(); F.gas = 1; }
  if (ab === 'darkaura' || ab === 'fairyaura') { show(); F.aura = ab === 'darkaura' ? 17 : 18; }
  if (/ofruin$/.test(ab)) { show(); (F.ruin = F.ruin || []).push(u); }
  if (ab === 'dragonize' || ab === 'megasol') show();
}
/* somebody leaves the field on their own feet */
function faDepart(F, u) {
  if (u.ab === 'regenerator') faHeal(F, u, u.max * 0.25, 1);
  if (u.ab === 'naturalcure') u.st = '';
  if (u.ab === 'neutralizinggas') F.gas = 0;
}
/* a touch: m was a move with contact from u, d the damage it did to v */
function faTouch(F, u, m, v, d) {
  const ab = faGuard(F, v, u), can = u.ab !== 'longreach' && !(u.it === 'protectivepads') && u.ab !== 'magicguard', luck = (n) => Math.random() * 100 < n;
  if (u.hp > 0 && u.ab !== 'longreach' && u.it !== 'protectivepads') {
    if (ab === 'static' && luck(25)) faAil(F, u, 'par', v);
    if (ab === 'flamebody' && luck(25)) faAil(F, u, 'brn', v);
    if (ab === 'poisonpoint' && luck(25)) faAil(F, u, 'psn', v);
    if (ab === 'effectspore' && !u.t.includes(12) && luck(22)) faAil(F, u, ['psn', 'par', 'slp'][Math.floor(Math.random() * 3)], v);
    if (ab === 'cutecharm' && luck(20)) FA_DO.charm(F, v, null, u);
    if (ab === 'gooey' || ab === 'tanglinghair') faBoost(F, u, { spe: -1 }, v);
    if (can && (ab === 'roughskin' || ab === 'ironbarbs')) faHurt(F, u, u.max / 14, null, { m: { t: ab === 'ironbarbs' ? 9 : 16 }, q: 1 });
    if (can && faItem(F, v) === 'rockyhelmet') faHurt(F, u, u.max / 12, null, { m: { t: 6 }, q: 1 });
    if (v.spiky && v.vol.shield) { if (v.spiky === 'hurt') faHurt(F, u, u.max / 10, null, { q: 1 }); else if (v.spiky === 'atk') faBoost(F, u, { atk: -1 }, v); else faAil(F, u, v.spiky, v); }
    if (v.hp <= 0 && ab === 'aftermath' && can) faHurt(F, u, u.max / 5, null, { m: { t: 10 } });
  }
  if (v.hp > 0 && u.ab === 'poisontouch' && luck(25)) faAil(F, v, 'psn', u);
}
/* v was hit by a move and is still standing */
function faStruck(F, u, m, v, d, k, crit, ty) {
  const ab = faAb(F, v), it = faItem(F, v), up = (b) => faBoost(F, v, b, v), half = v.hp < v.max / 2 && v.hp + d >= v.max / 2;
  if (ab === 'stamina') up({ def: 1 });
  if (ab === 'weakarmor' && m.c === 2) up({ def: -1, spe: 2 });
  if (ab === 'justified' && ty === 17) up({ atk: 1 });
  if (ab === 'rattled' && [7, 8, 17].includes(ty)) up({ spe: 1 });
  if (ab === 'watercompaction' && ty === 11) up({ def: 2 });
  if (ab === 'steamengine' && (ty === 10 || ty === 11)) up({ spe: 6 });
  if (ab === 'thermalexchange' && ty === 10) up({ atk: 1 });
  if (ab === 'angerpoint' && crit) up({ atk: 6 });
  if (ab === 'berserk' && half) up({ spa: 1 });
  if (ab === 'angershell' && half) up({ atk: 1, spa: 1, spe: 1, def: -1, spd: -1 });
  if (ab === 'cottondown') for (const w of faOn(F, u.side)) faBoost(F, w, { spe: -1 }, v);
  if (ab === 'toxicdebris' && m.c === 2) F.sc[u.side].toxicspikes = 1;
  if (ab === 'seedsower') faTurf(F, 'grassy', v);
  if (ab === 'sandspit') faSky(F, 'sand', v);
  if (ab === 'electromorphosis' || (ab === 'windpower' && faIs(m, 'w'))) v.vol.volt = 8;
  if (ab === 'cursedbody' && Math.random() < 0.3) { const x = u.m.find((q) => q.id === m.id); if (x) x.cd += 5; }
  if (ab === 'colorchange' && ty) v.t = [ty];
  if (it === 'weaknesspolicy' && k > 1) { faEat(F, v); up({ atk: 2, spa: 2 }); }
  if (it === 'airballoon') faEat(F, v);
}
// one-way items and berries: eaten when they are needed
const faEat = (F, u) => { const it = u.it; u.had = 1; u.it = ''; faSay(F, 'eat', u, it); if (u.ab === 'cheekpouch') faHeal(F, u, u.max * 0.25, 1); };
const FA_BERRY = { sitrusberry: [0.5, (F, u) => faHeal(F, u, u.max * 0.25, 1)], oranberry: [0.5, (F, u) => faHeal(F, u, 10, 1)], berryjuice: [0.5, (F, u) => faHeal(F, u, 20, 1)], liechiberry: [0.27, (F, u) => faBoost(F, u, { atk: 1 }, u)], petayaberry: [0.27, (F, u) => faBoost(F, u, { spa: 1 }, u)], salacberry: [0.27, (F, u) => faBoost(F, u, { spe: 1 }, u)], ganlonberry: [0.27, (F, u) => faBoost(F, u, { def: 1 }, u)], apicotberry: [0.27, (F, u) => faBoost(F, u, { spd: 1 }, u)] };
function faHungry(F, u) {
  const it = faItem(F, u), b = FA_BERRY[it];
  if (b && u.hp > 0 && u.hp <= u.max * (b[0] < 0.4 && u.ab === 'gluttony' ? 0.5 : b[0]) && !faOn(F, 1 - u.side).some((w) => w.ab === 'unnerve')) { faEat(F, u); b[1](F, u); }
  if (it === 'lumberry' && (u.st || u.vol.conf)) { faEat(F, u); u.st = ''; u.vol.conf = 0; }
  if (it === 'whiteherb' && Object.values(u.b).some((x) => x < 0)) { faEat(F, u); for (const k in u.b) if (u.b[k] < 0) u.b[k] = 0; }
}
/* every three seconds on the field: a "turn" */
function faTurn(F, u) {
  const ab = faAb(F, u), it = faItem(F, u), sky = F.sky, air = faAir(F, u), safe = ab === 'magicguard', n = u.turns = (u.turns || 0) + 1;
  if (it === 'leftovers') faHeal(F, u, u.max / 20, 2);
  if (it === 'blacksludge') { if (u.t.includes(4)) faHeal(F, u, u.max / 20, 2); else if (!safe) faHurt(F, u, u.max / 14, null, { q: 1 }); }
  if (it === 'flameorb') faAil(F, u, 'brn', null);
  if (it === 'toxicorb') faAil(F, u, 'psn', null);
  if (ab === 'speedboost' && n % 2 === 0) faBoost(F, u, { spe: 1 }, u);
  if ((ab === 'raindish' || ab === 'dryskin') && sky === 'rain') faHeal(F, u, u.max / 18, 2);
  if (ab === 'icebody' && sky === 'hail') faHeal(F, u, u.max / 18, 2);
  if ((ab === 'solarpower' || ab === 'dryskin') && sky === 'sun') faHurt(F, u, u.max / 18, null, { q: 1 });
  if ((ab === 'shedskin' && Math.random() < 0.33) || (ab === 'hydration' && sky === 'rain')) if (u.st) { u.st = ''; faSay(F, 'fresh', u); }
  if (ab === 'healer') { const w = faOn(F, u.side).find((q) => q !== u && q.st); if (w && Math.random() < 0.4) { w.st = ''; faSay(F, 'fresh', w); } }
  if (ab === 'moody') { const k = ['atk', 'def', 'spa', 'spd', 'spe'], i = Math.floor(Math.random() * 5); faBoost(F, u, { [k[i]]: 2, [k[(i + 1 + Math.floor(Math.random() * 4)) % 5]]: -1 }, u); }
  if (ab === 'baddreams') for (const w of faOn(F, 1 - u.side)) if (w.st === 'slp') faHurt(F, w, w.max / 12, null, { q: 1 });
  if (F.turf === 'grassy' && !air) faHeal(F, u, u.max / 24, 2);
  if (!safe && ab !== 'overcoat') {
    if (sky === 'sand' && !u.t.some((x) => [5, 6, 9].includes(x)) && !['sandveil', 'sandrush', 'sandforce'].includes(ab)) faHurt(F, u, u.max / 26, null, { q: 1, m: { t: 6 } });
    if (sky === 'hail' && F.gen < 9 && !u.t.includes(15) && !['icebody', 'snowcloak', 'slushrush'].includes(ab)) faHurt(F, u, u.max / 26, null, { q: 1, m: { t: 15 } });
  }
}
/* u has just brought v down */
function faBeat(F, u, v) {
  if (['moxie', 'chillingneigh', 'asone'].includes(u.ab)) faBoost(F, u, { atk: 1 }, u);
  if (u.ab === 'grimneigh') faBoost(F, u, { spa: 1 }, u);
  if (u.ab === 'battlebond') faBoost(F, u, { atk: 1, spa: 1, spe: 1 }, u);
  if (u.ab === 'beastboost') faBoost(F, u, { [Object.keys(u.s).reduce((a, k) => (u.s[k] > u.s[a] ? k : a), 'atk')]: 1 }, u);
  for (const w of [...faOn(F, 0), ...faOn(F, 1)]) if (w.ab === 'soulheart') faBoost(F, w, { spa: 1 }, w);
}
