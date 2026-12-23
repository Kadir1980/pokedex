/* the fight itself */
// Showdown's battle log is played back step by step: every line gets its animation and its text,
// then the buttons for the next choice appear.
const BST = { par: ['PAR', '#C9A227'], slp: ['SLP', '#7C8490'], psn: ['PSN', '#9B4FB0'], tox: ['TOX', '#7B2F91'], brn: ['BRN', '#D2522B'], frz: ['FRZ', '#3E9BC9'] };
// short stat names in the app's language (Atk/Ang, SpD/SpV…), plus accuracy and evasion
const BOOST_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const boostLabel = (k) => (k === 'accuracy' ? t('bAcc') : k === 'evasion' ? t('bEva') : t('statsShort')[BOOST_KEYS.indexOf(k)] || k);
const WEATHER = { raindance: 'rain', primordialsea: 'rain', sunnyday: 'sun', desolateland: 'sun', sandstorm: 'sand', hail: 'snow', snow: 'snow', snowscape: 'snow', deltastream: 'wind' };
// where a Pokémon stands: 'p1' and 'p2' are the first spot of each side, Doubles adds 'p1b' and 'p2b'
const spotOf = (st, ident) => { const s = String(ident || ''), side = s.startsWith('p1') ? 'p1' : 'p2'; return st.dbl && s[2] === 'b' ? side + 'b' : side; };
const sideOf = (spot) => String(spot).slice(0, 2);
const bSpots = (st) => (st.dbl ? ['p1', 'p1b', 'p2', 'p2b'] : ['p1', 'p2']);
const spotIx = (spot) => (String(spot).length > 2 ? 1 : 0);
const spotMon = (sn, spot) => { const sd = sn && sn[sideOf(spot)]; return !sd ? null : sd.act ? sd.act[spotIx(spot)] || null : spotIx(spot) ? null : sd.active; };
const GIMMICK = { mega: '#2F9E94', zmove: '#C2900B', dynamax: '#D6334D', ultra: '#C9A100' };
let TYID = null, MVID = null, PSPID = null, ABID = null, ITID = null;
const typeIdOf = (name) => { if (!TYID) { TYID = new Map(); TYPE.forEach((x) => TYID.set(bid(x.name), x.id)); } return TYID.get(bid(name)) || 0; };
const moveOf = (name) => { if (!MVID) { MVID = new Map(); MOVE.forEach((m) => { if (!MVID.has(bid(m.name))) MVID.set(bid(m.name), m); }); } return MVID.get(bid(name)) || null; };
function abilIdOf(x) { if (!ABID) { ABID = new Map(); ABIL.forEach((a) => ABID.set(bid(a.name), a.id)); } return ABID.get(bid(x)) || 0; }
const abilShown = (x) => { const id = abilIdOf(x); return id ? abilName(id) : x; };
const itemShown = (x) => { if (!ITID) { ITID = new Map(); for (const k in INF.items) ITID.set(bid(INF.items[k]), +k); } const id = ITID.get(bid(x)); return (id && itemName(id)) || x; };
// the app's Pokémon behind a Showdown name, forms included ('Charizard-Mega-X', 'Raichu-Alola', 'Zacian-Crowned')
function pidOfForme(name) {
  if (!PSPID) {
    PSPID = new Map();
    const region = (s) => s.replace(/^alolan\b/i, 'Alola').replace(/^galarian\b/i, 'Galar').replace(/^hisuian\b/i, 'Hisui').replace(/^paldean\b/i, 'Paldea').replace(/^gigantamax\b/i, 'Gmax');
    for (const m of MON.values()) {
      const base = SP[m.sid].name;
      if (m.pid < 10000 || !m.label) { if (!PSPID.has(bid(base))) PSPID.set(bid(base), m.pid); continue; }
      const lab = m.label.replace(/[()]/g, ' ');
      const short = lab.replace(/\b(forme?|breed|mask|mode|style|cloak|reversion|sword|shield|rider|core|mane|wings)\b/gi, ' ');
      for (const k of [lab, region(lab), region(short), region(short).split(/\s+/).filter(Boolean)[0] || '']) {
        const key = bid(base + k);
        if (k && !PSPID.has(key)) PSPID.set(key, m.pid);
      }
    }
  }
  return PSPID.get(bid(name)) || 0;
}
function bPid(st, side, species) {
  side = sideOf(side);
  const ids = st.names ? st.names[side] : [], key = bid(species);
  const k = ids.indexOf(key);
  if (k >= 0) return st.pids[side][k];
  const f = pidOfForme(species);
  if (f) return f;
  const base = bid(String(species).split('-')[0]), j = ids.findIndex((x) => x.startsWith(base));
  return st.pids[side][j >= 0 ? j : 0];
}
// type matchups of the battle's generation, abilities that are already known included
const BCHART = {};
function bEff(type, defTypes, gen, abil) {
  if (!type || type > 18) return 1;
  if (!BCHART[gen]) {
    const ch = {};
    for (let a = 1; a <= 18; a++) {
      ch[a] = {};
      for (let d = 1; d <= 18; d++) {
        let x = C.chart[a - 1][d - 1], best = null;
        for (const r of C.chartPast) if (r[0] === a && r[1] === d && r[3] >= gen && (!best || r[3] < best[3])) best = r;
        if (best) x = best[2];
        ch[a][d] = x / 2;
      }
    }
    BCHART[gen] = ch;
  }
  let x = 1;
  for (const d of defTypes) if (d && d <= 18) x *= BCHART[gen][type][d];
  const ab = abil && gen >= 3 ? abilIdOf(abil) : 0;
  if (ab) {
    if ((ABIL_IMMUNE[ab] || []).includes(type) || (gen >= 5 && (ABIL_IMMUNE5[ab] || []).includes(type))) return 0;
    if ((ABIL_HALF[ab] || []).includes(type)) x *= 0.5;
    if (ab === 25 && x <= 1) return 0;
  }
  return x;
}
const motionOK = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const bSfx = (v, name, o) => { if (shownNow(v.el)) sfx(name, o); };
// Web Animations at the page's speed; nothing moves for people who turned motion off
function bAnim(v, el, frames, ms, opt) {
  if (!el || !motionOK()) return Promise.resolve();
  return el.animate(frames, { duration: ms * (v.state.fast ? 0.6 : 1), easing: 'ease', ...opt }).finished.catch(() => {});
}
function bWait(v, ms) {
  const st = v.state, id = st.id;
  return new Promise((res) => {
    const done = () => { clearTimeout(tm); if (st.skip === done) st.skip = null; res(); };
    const tm = setTimeout(done, st.id === id ? ms * (st.fast ? 0.45 : 1) : 0);
    st.skip = done;
  });
}
const readMs = (line) => Math.min(1800, 750 + line.length * 16);
const unparen = (s) => s.replace(/^\((.*)\)$/, '$1');
const youFix = (s) => s.replace(/(^|[.!?] )You's /g, '$1Your ').replace(/\bYou's /g, 'your ');
function bSayNow(v, line) {
  const el = v.sc.querySelector('.btext p');
  if (el) el.textContent = line;
}
// one line after the other; "[X's Intimidate]" pops up next to the Pokémon, "(small print)" only goes to the log
async function bSay(v, lines, own) {
  const st = v.state, id = st.id;
  for (let line of lines || []) {
    if (!line || st.id !== id) continue;
    const de = isDE() && BTX && !own; // own: written by the app, in its language
    if (isDE() && !BTX) loadBattleTextDe();
    const ab = /^\[(.*)\]$/.exec(line);
    line = own ? line : de ? battleLineDe(line) : youFix(line);
    if (st.wild) line = wildLine(line);
    st.log.push(line);
    if (ab) { await bAbilityFx(v, ab[1], de ? abilityPopDe(ab[1]) : null); continue; }
    if (/^\(.*\)$/.test(line)) continue;
    bSayNow(v, line);
    await bWait(v, readMs(line));
  }
}
// a wild Pokémon is not "the opposing" one
const wildLine = (s) => s.replace(/\b(the) opposing (?!team|side|pokémon)/gi, '$1 wild ').replace(/\b(das|dem|des) gegnerische(n?) (?!Team|Seite|Pokémon)/gi, '$1 wilde$2 ');
const bPic = (v, spot) => v.sc.querySelector(`.bpic[data-s="${spot}"]`);
// the Pokémon on the field: Showdown's animated sprites from PokéAPI, from behind for your own side like in
// the games, shiny when the team member is; the artwork stays when there is none or no connection
const BANI = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/';
const bAniUrl = (pid, side, shiny) => `${BANI}${sideOf(side) === 'p1' ? 'back/' : ''}${shiny ? 'shiny/' : ''}${pid}.gif`;
const BANI_BAD = new Set();
function bShiny(v, side, pid) {
  if (v.state.fr) return frShinyIn(side, pid); // the Battle Frontier keeps its own Pokémon
  if (sideOf(side) !== 'p1') return false;
  const tm = teamById(v.state.team);
  return !!(tm && tm.mons.some((m) => m.pid === pid && m.shiny));
}
function bSprite(v, side, pid) {
  const pic = bPic(v, side), shiny = bShiny(v, side, pid), url = bAniUrl(pid, side, shiny);
  pic.dataset.mon = pid;
  pic.innerHTML = art(pid, shiny);
  if (BANI_BAD.has(url)) return;
  const img = new Image();
  img.className = 'bani';
  img.alt = '';
  img.decoding = 'async';
  img.onload = () => {
    if (+pic.dataset.mon !== pid) return;
    // pixel sprites at a size that suits the spot: the near side a little larger, like the games' camera
    // never wider or taller than the spot, so big Pokémon (Charizard, Haxorus) stay clear of the name card
    const sp = pic.parentElement, spot = sp.offsetHeight || 140, wide = sp.offsetWidth || spot;
    const k = Math.min(Math.max(1, spot / (sideOf(side) === 'p1' ? 110 : 88)), (wide * 1.02) / img.naturalWidth, (spot * (sideOf(side) === 'p1' ? 0.98 : 1.02)) / img.naturalHeight);
    img.style.width = Math.round(img.naturalWidth * k) + 'px';
    const a = pic.querySelector('.art');
    pic.insertBefore(img, a);
    if (a) a.remove();
  };
  img.onerror = () => BANI_BAD.add(url);
  img.src = url;
}
// load both teams' sprites while the battle starts, so a switch shows the new Pokémon at once
function bPreload(v, ids) {
  for (const [side, pid] of ids) { const i = new Image(); i.src = bAniUrl(pid, side, bShiny(v, side, pid)); }
}
// the Pokémon's cry when it comes out and, lower, when it faints, like in the games
function bCry(v, pid, faint) {
  if (!sndOn() || !shownNow(v.el)) return;
  const m = MON.get(pid);
  if (!m) return;
  const base = SP[m.sid].forms[0], old = G.gen <= 5 && G.id !== CHAMP && !v.state.fr; // the Battle Frontier has today's cries only
  const urls = [...(old ? [`snd/cryo/${pid}.mp3`, `snd/cryo/${base}.mp3`] : []), `snd/cry/${pid}.mp3`, `snd/cry/${base}.mp3`].filter((u, i, a) => a.indexOf(u) === i);
  const at = (i) => {
    if (i >= urls.length) return;
    const a = new Audio(vq(urls[i]));
    a.volume = 0.55;
    if (faint) { a.preservesPitch = false; a.playbackRate = 0.8; }
    a.addEventListener('error', () => at(i + 1), { once: true });
    a.play().catch(() => { /* blocked or missing: no cry */ });
  };
  at(0);
}
function bCenter(v, el) {
  const f = v.sc.querySelector('.bfield').getBoundingClientRect(), r = el.getBoundingClientRect();
  return [r.left - f.left + r.width / 2, r.top - f.top + r.height / 2];
}
function bFx(v, cls, x, y, size, style) {
  const fx = document.createElement('div');
  fx.className = 'bfx ' + cls;
  fx.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;${style || ''}`;
  v.sc.querySelector('.bfield').appendChild(fx);
  return fx;
}
async function bAbilityFx(v, text, shown) {
  const f = v.sc.querySelector('.bfield');
  if (!f) return;
  const side = /^The opposing /.test(text) ? 'p2' : 'p1';
  const el = document.createElement('div');
  el.className = 'babil ' + side;
  el.textContent = shown || text.replace(/^The opposing /, '');
  f.appendChild(el);
  bSfx(v, 'ability', { pan: sidePan(side) });
  await bAnim(v, el, [{ transform: `translateX(${side === 'p2' ? -100 : 100}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 260, { easing: 'ease-out' });
  await bWait(v, 1000);
  await bAnim(v, el, [{ opacity: 1 }, { opacity: 0 }], 220);
  el.remove();
}
async function bBurst(v, side, col, big) {
  const [x, y] = bCenter(v, bPic(v, side));
  const fx = bFx(v, 'burst', x, y, big ? 150 : 110, `--c:${col}`);
  await bAnim(v, fx, [{ transform: 'scale(.25)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], big ? 460 : 340);
  fx.remove();
}
// what a move looks like: physical moves lunge, special moves fire a shot in the move's type colour, the rest glow
async function bMoveFx(v, side, moveName, target, kw) {
  if (kw.still || kw.notarget) return;
  const mv = moveOf(moveName), foe = sideOf(side) === 'p1' ? 'p2' : 'p1';
  if (!mv) return;
  const col = TCOL[mv.type] || '#8a8f98', me = bPic(v, side), big = mv.power >= 150 || /^(max|g-max) /i.test(moveName);
  const self = !target || spotOf(v.state, target) === side;
  const pa = sidePan(side), pt = sidePan(target && !self ? spotOf(v.state, target) : foe);
  // the sound on contact: physical moves get a touch of their element, special moves the full sound of their type, status moves a softer one
  const land = () => {
    if (land.done) return;
    land.done = true;
    if (kw.miss) bSfx(v, 'miss', { pan: pt });
    else if (mv.cat === 2) { if (ELEMENT_TOUCH.has(mv.type)) bSfx(v, 'impact', { type: mv.type, pan: pt, k: 0.55 }); }
    else bSfx(v, 'impact', { type: mv.type, pan: pt, big, k: mv.cat === 1 ? 0.6 : 1 });
  };
  if (self) bSfx(v, 'buff', { pan: pa });
  else if (mv.cat === 2) bSfx(v, 'swoosh', { pan: pa, slash: SLASHY.test(mv.name) });
  else bSfx(v, 'shot', { pan: pa });
  if (!motionOK()) { if (!self) land(); return; }
  // the look comes from move-fx.js; the sound of contact lands about when the move reaches its target
  const tm = self ? 0 : setTimeout(land, mv.cat === 2 ? 170 : 400);
  try { await bMoveAnim(v, side, mv, target, kw); } catch (e) { /* a broken effect must not stop the battle */ }
  if (tm) { clearTimeout(tm); land(); }
}
async function bHitFx(v, side, kind) {
  const big = kind === 'se' || kind === 'crit', pic = bPic(v, side);
  bSfx(v, 'hit', { kind, pan: sidePan(side) });
  // a short freeze in a white flash, then the flicker; the field shakes harder the better the hit
  await bAnim(v, pic, [{ filter: 'brightness(2.6)' }, { filter: 'brightness(2.6)' }], 90);
  await Promise.all([
    bAnim(v, pic, [{ opacity: 1 }, { opacity: 0.15 }, { opacity: 1 }, { opacity: 0.15 }, { opacity: 1 }], 420),
    kind === 'weak' ? null : fxShake(v, big ? 8 : 3, big ? 340 : 220),
  ]);
}
async function bHealFx(v, side) {
  bSfx(v, 'heal', { pan: sidePan(side) });
  const [x, y] = bCenter(v, bPic(v, side));
  const dots = [-34, -14, 4, 22, 40].map((dx, i) => bFx(v, 'spark', x + dx, y + 24 - (i % 2) * 16, 12));
  await Promise.all(dots.map((d, i) => bAnim(v, d, [{ transform: 'translateY(0)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'translateY(-50px)', opacity: 0 }], 620, { delay: i * 60 })));
  dots.forEach((d) => d.remove());
}
async function bBoostFx(v, side, up) {
  bSfx(v, up ? 'up' : 'down', { pan: sidePan(side) });
  const pic = bPic(v, side), [x, y] = bCenter(v, pic);
  const fx = bFx(v, 'boost ' + (up ? 'up' : 'down'), x, y, pic.offsetWidth * 0.85);
  await bAnim(v, fx, [{ opacity: 0, backgroundPosition: '0 0' }, { opacity: 0.9, offset: 0.25 }, { opacity: 0, backgroundPosition: up ? '0 -64px' : '0 64px' }], 720);
  fx.remove();
}
async function bStatusFx(v, side, status) {
  bSfx(v, 'status', { s: status, pan: sidePan(side) });
  const col = (BST[status] || [])[1] || '#888', glow = `drop-shadow(0 0 14px ${col})`, none = 'drop-shadow(0 0 0 transparent)';
  await bAnim(v, bPic(v, side), [{ filter: none }, { filter: glow }, { filter: none }, { filter: glow }, { filter: none }], 720);
}
async function bFaintFx(v, side) {
  const pic = bPic(v, side);
  if (pic.dataset.sub) fieldSubClear(pic);
  bCry(v, +pic.dataset.mon, true);
  await bWait(v, 260);
  bSfx(v, 'faint', { pan: sidePan(side) });
  await bAnim(v, pic, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(50px)', opacity: 0 }], 520, { easing: 'ease-in' });
  pic.classList.add('out');
}
async function bRecallFx(v, side) {
  bSfx(v, 'recall', { pan: sidePan(side) });
  const pic = bPic(v, side);
  await bAnim(v, pic, [{ transform: 'none', filter: 'brightness(1)', opacity: 1 }, { transform: 'scale(.2)', filter: 'brightness(1.6) sepia(1) saturate(7) hue-rotate(-50deg)', opacity: 0 }], 360);
  pic.classList.add('out');
}
// a Poké Ball flies in and opens, the Pokémon grows out of the light
async function bSendFx(v, side, pid) {
  const pic = bPic(v, side), field = v.sc.querySelector('.bfield');
  bSprite(v, side, pid);
  fieldSubClear(pic);
  pic.classList.remove('out', 'dmax', 'tera');
  if (v.state.wild && sideOf(side) === 'p2') { // a wild Pokémon walks in by itself
    bCry(v, pid);
    return bAnim(v, pic, [{ transform: 'translateX(-120%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 620, { easing: 'cubic-bezier(.2,.8,.3,1)' });
  }
  if (!motionOK()) { bSfx(v, 'open', { pan: sidePan(side) }); bCry(v, pid); return; }
  bSfx(v, 'throw', { pan: sidePan(side) });
  pic.style.opacity = '0';
  const [x, y] = bCenter(v, pic), fw = field.offsetWidth;
  const sx = sideOf(side) === 'p1' ? -16 : fw + 16, sy = sideOf(side) === 'p1' ? field.offsetHeight - 24 : y - 36;
  const ball = bFx(v, 'pball', sx, sy, 22);
  await bAnim(v, ball, [{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${(x - sx) * 0.55}px,${(y - sy) * 0.4 - 70}px) rotate(320deg)`, offset: 0.5 }, { transform: `translate(${x - sx}px,${y - sy}px) rotate(640deg)` }], 460, { easing: 'linear' });
  ball.remove();
  bSfx(v, 'open', { pan: sidePan(side) });
  const flash = bFx(v, 'flash', x, y, 130);
  pic.style.opacity = '';
  await Promise.all([
    bAnim(v, flash, [{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.4)', opacity: 0 }], 380),
    bAnim(v, pic, [{ transform: 'scale(.15)', filter: 'brightness(5)', opacity: 0.2 }, { transform: 'scale(1.06)', filter: 'brightness(1.4)', opacity: 1, offset: 0.7 }, { transform: 'none', filter: 'brightness(1)', opacity: 1 }], 440),
  ]);
  flash.remove();
  bCry(v, pid);
}
// Mega Evolution, Tera, Dynamax, forme changes: light, then the new look
async function bChangeFx(v, side, pid, cls, big) {
  bSfx(v, 'change', { pan: sidePan(side), big });
  const pic = bPic(v, side), [x, y] = bCenter(v, pic);
  const glow = bFx(v, 'flash big', x, y, pic.offsetWidth * 1.3);
  await Promise.all([bAnim(v, pic, [{ filter: 'brightness(1)' }, { filter: 'brightness(3) saturate(0)' }], 380), bAnim(v, glow, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 380)]);
  if (pid && +pic.dataset.mon !== pid) bSprite(v, side, pid);
  if (cls) pic.classList.add(cls);
  await Promise.all([bAnim(v, pic, [{ filter: 'brightness(3) saturate(0)' }, { filter: 'brightness(1)' }], 440), bAnim(v, glow, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 0 }], 440)]);
  glow.remove();
}
function bWeather(v, w, quiet) {
  const f = v.sc.querySelector('.bfield'), wx = WEATHER[bid(w || '')] || '';
  if (!quiet && wx && wx !== v.state.wx) bSfx(v, 'weather', { w: wx });
  v.state.wx = wx;
  if (f) f.dataset.w = wx;
}
function bTrainerEl(v) {
  const b = v.state.foeB, own = v.state.foePic; // the Battle Frontier brings its own picture
  if (!own && (!b || !TPICS || picIndex(b) < 0)) return null;
  let el = v.sc.querySelector('.btrainer');
  if (!el) {
    el = document.createElement('div');
    el.className = 'btrainer';
    el.hidden = true;
    el.innerHTML = own || trainerFull(b);
    v.sc.querySelector('.bfield').appendChild(el);
  }
  return el;
}
async function bTrainerIn(v) {
  const el = bTrainerEl(v);
  if (!el || !el.hidden) return;
  el.hidden = false;
  await bAnim(v, el, [{ transform: 'translateX(130%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 520, { easing: 'cubic-bezier(.2,.8,.3,1)' });
}
async function bTrainerOut(v) {
  const el = v.sc.querySelector('.btrainer');
  if (!el || el.hidden) return;
  await bAnim(v, el, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(130%)', opacity: 0 }], 380, { easing: 'ease-in' });
  el.hidden = true;
}
