/* ---------------- Battle Frontier, the fights: the screen ----------------
   What lies over the picture and what you touch: your team at the bottom, the bag, who waits on the other side, the name
   of a big move, the scene when a Leader has only one left. It also keeps the fight running (faRun), turns what happened
   (F.ev) into light, sound and words, and brings the end back into the run. */
// from the page before the fight into it. say: words at the start and after a win (the tests of an encounter)
async function faBegin(v, run, say = {}) {
  const st = v.state;
  if (st.starting) return;
  st.starting = 1;
  const free = () => { st.starting = 0; v.el.inert = false; };
  v.el.inert = true; // nothing else can be touched until it is ready
  sndInit();
  const door = motionOK() ? (sfx('throw', { pan: 0 }), frDoor2(v, 'iris', 1, [0.5, 0.42])) : null;
  try {
    await faNeed();
    const el = v.el, W = el.offsetWidth || 390, H = el.offsetHeight || 760, F = faMake(faSetUp(run, W > 620 ? 300 : faHeight(W, H)));
    await Promise.all([faLoadSheets(F), door]);
    free();
    if (!el.isConnected || run.phase !== 'battle') return;
    const A = faOpenView(v, F, run), foe = frFoeNow(run);
    Object.assign(A, { foe, kind: frKindNow(run), tr: foe.wild ? null : foe.b ? frBoss(frRegion(run.r), foe.b) : null, sayStart: say.start || '', sayWon: say.won || '', big: !foe.wild && ['boss', 'elite'].includes(frKindNow(run)) });
    // trainers keep theirs in the ball until it starts
    if (!foe.wild) for (const u of F.units) if (u.side && u.where === 'field') { u.where = 'bench'; u.first = 1; }
    faSee(F);
    st.fa = A; st.phase = 'fight'; st.over = ''; st.wild = !!foe.wild;
  } catch (e) {
    free();
    if (run.phase !== 'battle') return;
    v.el.querySelectorAll('.frdoor').forEach((x) => x.remove());
    run.phase = 'foe'; frSave(run); renderInPlace(v); toast(t('loadFail'));
    return;
  }
  v.render();
  v.sc.scrollTop = 0;
  if (motionOK()) frDoor2(v, 'iris', -1, [0.5, 0.45]);
  // out in the wild nobody waits for you to be ready
  if (st.wild && !st.fa.foe.meet) setTimeout(() => { if (st.fa && st.fa.phase === 'start' && !st.fa.drag) faGo2(v); }, motionOK() ? 900 : 200);
}

const faName = (u) => monName(u.pid);
// how fast it goes: a tap for twice, another for three times, a third one back to normal; the next fight goes on like that
const FA_FF = `<svg viewBox="0 0 34 16" aria-hidden="true">${[1, 12, 23].map((x) => `<path d="M${x} 1h3v2h2v2h2v2h2v2h-2v2h-2v2h-2v2h-3z"/>`).join('')}</svg>`;
const faSpeedOf = () => Math.max(1, Math.min(3, store.get('fr.speed', 1) | 0));
// what you read stays a little longer than that
const faBrief = (A, ms) => ms / (0.6 + 0.4 * A.speed);
function faTempo(A, n) { const b = A.el.querySelector('.faspeed'); A.speed = n; b.className = `faspeed x${n}`; b.setAttribute('aria-label', t('faSpeed', n)); }
// the portrait at the top of a Pokémon's sheet; who has none shows the small picture of the app
const faPort = (u, px = 40) => { const id = u.im === null ? 0 : faSheet(u.was ? u.was.pid : u.pid); return id ? `<i class="faface" style="background-image:url(${vq(`img/walk/${id}.webp`)});--p:${px}px"></i>` : `<i class="faface no" style="--p:${px}px">${spr(u.pid, px * 1.3, u.shiny)}</i>`; };
function faScreen(v) {
  const st = v.state, A = st.fa, run = frRun();
  if (!A || !run) { st.phase = 'setup'; return renderFrontier(v); }
  const F = A.F, foes = F.units.filter((u) => u.side), mine = F.units.filter((u) => !u.side);
  v.el.classList.add('frstg', 'frfight2', 'frdk');
  v.sc.innerHTML = `<div class="fa${A.phase === 'start' ? ' pre' : ''}"><canvas class="fac" role="img" aria-label="${esc(t('faField'))}"></canvas>
    ${A.tr || A.foe.cls != null ? `<span class="fatr" aria-hidden="true">${frFoePic(run, A.foe, A.tr)}</span>` : ''}
    ${A.foe.wild ? '' : `<div class="faballs" role="img" aria-label="${foes.length} Pokémon">${foes.map(() => '<i></i>').join('')}</div>`}
    <p class="fasay" aria-live="polite"></p>
    <div class="fabig" aria-hidden="true"></div>
    <button class="faspeed" data-act="faspeed">${FA_FF}</button>
    <div class="fatray" role="group" aria-label="${esc(t('faBag'))}"><p></p><div></div></div>
    <div class="fastart">${A.foe.wild && !A.foe.meet ? '' : `${store.get('fr.drag', 0) < 3 ? `<p>${esc(t('faDrag'))}</p>` : ''}<button class="btn" data-act="fago">${esc(t('faGo'))}</button>`}</div>
    <div class="fabar"><div class="fateam n${mine.length}">${mine.map((u) => `<button class="facard" data-act="facard" data-n="${u.n}">${faPort(u)}<b><i></i></b><em></em></button>`).join('')}</div><button class="fabagb" data-act="fabag" aria-expanded="false" aria-label="${esc(t('faBag'))}">${FR_BAG}<i aria-hidden="true">${FR_BAG}</i></button></div></div>`;
  A.el = v.sc.querySelector('.fa'); A.cv = A.el.querySelector('.fac'); A.g = A.cv.getContext('2d'); A.sayEl = A.el.querySelector('.fasay'); A.cards = [...A.el.querySelectorAll('.facard')]; A.bagEl = A.el.querySelector('.fabagb'); A.trEl = A.el.querySelector('.fatr'); A.state = '';
  faSize(A, A.el);
  faInput(v, A);
  faTempo(A, faSpeedOf());
  faHud(A);
  Object.assign(v.acts, {
    fago: () => faGo2(v),
    fabag: () => faTray(A, !A.open),
    faspeed: () => { const n = (A.speed % 3) + 1; store.set('fr.speed', n); faTempo(A, n); sfx('tap'); },
    faitem: (b) => { A.armed = A.armed === b.dataset.k ? '' : b.dataset.k; sfx('tap'); faTray(A, true); },
    facard: (b) => faCard(v, A, F.units[+b.dataset.n]),
  });
  if (A.phase === 'start') { const s = t('frHall')[F.hall]; if (A.sayStart || s) faLine(A, A.sayStart || s.s, 9e3); }
  frAmbience(v);
  if (!A.running) { A.running = 1; A.last = 0; requestAnimationFrame((n) => faRun(v, A, n)); }
}
// one line at the top, for a moment
function faLine(A, s, ms = 2300) { A.sayEl.textContent = s; A.sayEl.classList.add('on'); clearTimeout(A.sayT); A.sayT = setTimeout(() => A.sayEl && A.sayEl.classList.remove('on'), ms); }
// off we go
function faGo2(v) {
  const A = v.state.fa, F = A.F;
  if (A.phase !== 'start') return;
  sndInit();
  if (!A.foe.wild || A.foe.meet) { const n = store.get('fr.drag', 0); if (n < 3) store.set('fr.drag', n + 1); } // said three times, or until you have done it once
  A.phase = 'fight'; A.drag = null;
  A.el.classList.remove('pre');
  A.sayEl.classList.remove('on');
  sfx('start');
  let k = 0;
  for (const u of F.units) if (u.first) { u.first = 0; const { x, y } = u; faSend2(F, u, x, y); u.ballT = 0.5 + 0.17 * k++; }
  faSee(F);
  A.openAt = k ? 0.4 : 0;
  if (!k) faOpen(F); else { for (const u of F.units) if (!u.side && u.where === 'field') { u.inAt = 0; u.used = 1; F.used.add(u.id); } F.open = 1; A.late = 1; }
  if (!A.foe.wild) sfx('throw', { pan: 0.2 }); else bCry(v, F.units.find((u) => u.side).pid);
  if (A.trEl && !A.calm) A.trEl.firstElementChild.animate([{ rotate: '0deg', translate: '0 0' }, { rotate: '-7deg', translate: '-3px -4px' }, { rotate: '0deg', translate: '0 0' }], { duration: 420, easing: 'ease-out' });
}

/* ---- the clockwork ---- */
function faRun(v, A, now) {
  const st = v.state, F = A.F;
  if (st.fa !== A || !v.el.isConnected) { A.running = 0; return; }
  requestAnimationFrame((n) => faRun(v, A, n));
  const real = Math.min(0.05, (now - (A.last || now)) / 1000); A.last = now;
  if (!shownNow(v.el)) return;
  if (A.el.clientWidth !== A.vw || A.el.clientHeight !== A.vh) { A.vh = A.el.clientHeight; faSize(A, A.el); }
  const held = !$('#sheet').hidden || A.scene, b = F.big;
  // the bag gives you time at any speed, everything else runs as fast as you like
  const want = A.phase !== 'fight' ? 1 : held ? 0 : A.open ? 0.07 : (A.slow > 0 ? 0.26 : b && F.t < b.hit ? 0.52 : 1) * A.speed;
  A.pace += (want - A.pace) * Math.min(1, real * (want < A.pace ? 14 : 8));
  if (held) A.pace = 0;
  if (A.stop > 0) A.stop -= real * A.speed;
  const dt = A.stop > 0 ? 0 : real * A.pace;
  A.s += Math.max(dt, held ? 0 : real * 0.25);
  if (A.phase === 'fight') {
    A.acc = (A.acc || 0) + dt;
    let n = 0;
    while (A.acc > 1 / 120 && n++ < 14) { const q = Math.min(1 / 60, A.acc); A.acc -= q; faStep(F, q); }
    // yours arrive for real only when the others are there as well
    if (A.late && F.units.every((u) => !u.side || u.where !== 'ball')) { A.late = 0; for (const u of faOn(F, 0)) faHello(F, u); }
    faEvents(v, A);
    if (A.slow > 0) { A.slow -= real * A.speed; if (A.slow <= 0 && F.over && !A.ended) { A.ended = 1; faFinish(v, A); } }
    if (F.t - (A.kept || 0) > 2.5 && !F.over) { A.kept = F.t; faSaveNow(v, A); }
  } else for (const u of F.units) u.walk += real;
  for (const u of F.units) { if (u.popT > 0) u.popT = Math.max(0, u.popT - real * 3); if (u.lit > 0) u.lit -= real * 3.4; if (A.joy && !u.side && u.hp > 0 && u.where === 'field') { u.popT = Math.abs(Math.sin(A.s * 5 + u.i)); u.dir = 0; } }
  A.cheer = Math.max(0, A.cheer - real * 0.6); A.shake = Math.max(0, A.shake - real * 15);
  faCam(A, real);
  const t0 = performance.now();
  faFrame(A, real, Math.max(dt, held ? 0 : real * 0.12));
  faEase(A, real, performance.now() - t0);
  // the trainer stands at the upper edge and moves with the ground
  if (A.trEl) { const k = A.k / 2; A.trEl.style.transform = `translate(${A.sx(97).toFixed(1)}px,${A.sy(A.top + 3).toFixed(1)}px) translate(-50%,-100%) scale(${(k * 0.62).toFixed(3)})`; }
  faHud(A);
}
// a phone that cannot keep up gets a coarser picture: only when painting itself takes long, not when it saves power
function faEase(A, real, ms) {
  const E = A.ease || (A.ease = { n: 0, late: 0 });
  if (real > 0.022 && ms > 11) E.late++;
  if (++E.n < 60) return;
  if (E.late > 30 && (A.fine || 1) > 0.5) { A.fine = (A.fine || 1) * 0.75; faSize(A, A.el); }
  E.n = E.late = 0;
}
const faSaveNow = (v, A) => { const run = frRun(); if (run && run.phase === 'battle') { faKeep(run, A.F); frSave(run); } };

/* ---- what happened ---- */
const FA_BUSY = {};
// a recording, slower and deeper while time is slow; never the same one twice at once
function faPlay(A, key, gain, x = 97, rate = 1) { const c = SND.ctx; if (!sndOn() || !c || c.state !== 'running') return; const now = c.currentTime; if (now - (FA_BUSY[key] || -1) < 0.06) return; FA_BUSY[key] = now; play(key, { gain, rate: rate * (0.6 + 0.4 * Math.min(1, A.pace + 0.05)), pan: faClamp((x - 97) / 130, -0.7, 0.7) }); }
function faEvents(v, A) {
  const F = A.F, W = t('frHall')[F.hall];
  for (const e of F.ev) {
    const u = e.u, x = e.x, k = e.k, h = u ? (u.L || (u.L = faLook(u.pid))).ht * u.big : 20;
    if (k === 'move') { const s = TYPE_SND[faTypeOf(F, u, x)] || TYPE_SND[1]; if (x.s === 't' || x.s === 'd') faPlay(A, SLASHY.test((MOVE.get(x.id) || {}).name || '') ? 'slash' : 'whoosh', 0.2, u.x); else if (x.c === 1) faPlay(A, 'sparkle', 0.14, u.x, 0.9); else faPlay(A, s[0], s[2] * 0.42, u.x, s[1]); }
    else if (k === 'big') { faBanner(A, u, x); faPlay(A, 'buff', 0.34, u.x); if (!u.side || A.big) bCry(v, u.pid); }
    else if (k === 'bigrel') { const s = TYPE_SND[faTypeOf(F, u, x)] || TYPE_SND[1]; faPlay(A, s[0], s[2] * 1.05, u.x, s[1] * 0.94); A.glow = { c: faCol(A, faTypeOf(F, u, x))[1], t: A.s }; A.shake = Math.max(A.shake, 2); }
    else if (k === 'hurt') {
      const ty = x.m ? (x.ty == null ? x.m.t : x.ty) : { psn: 4, brn: 10 }[x.st] || 1, se = x.e > 1, big = x.sig;
      faPuff(A, u.x, u.y - h * 0.4, ty, big ? 26 : se ? 14 : x.m && x.by ? 7 : 3, -14, big ? 110 : se ? 85 : 55, big ? 3.6 : se ? 3 : 2);
      if (x.by && x.m) {
        faPlay(A, (se || big ? 'hith' : 'hit') + (1 + Math.floor(Math.random() * 3)), big ? 0.7 : se ? 0.46 : x.e < 1 ? 0.15 : 0.27, u.x, x.e < 1 ? 1.2 : 1);
        if (faIs(x.m, 'c')) A.parts.push({ x: u.x, y: u.y - h * 0.4, vx: 0, vy: 0, g: 0, l: 0.12, t: 0, c: '#FFFFFF', s: big ? 24 : se ? 15 : 9 });
        if (big) { A.shake = Math.max(A.shake, 5.5); if (!A.calm) A.stop = Math.max(A.stop, 0.09); A.cheer = 1; faPlay(A, 'boom', 0.55, u.x); }
        else if (se || x.crit) A.shake = Math.max(A.shake, 2.2);
        if (x.crit) faPlay(A, 'crack', 0.3, u.x);
      } else if (x.q === 0) { faPlay(A, (TYPE_SND[ty] || TYPE_SND[1])[0], 0.36, u.x); A.shake = Math.max(A.shake, 2.6); }
    } else if (k === 'ko') {
      faPlay(A, u.side ? 'ko' : 'fell', 0.5, u.x); bCry(v, u.was ? u.was.pid : u.pid, true); faPuff(A, u.x, u.y - 6, 1, 16, -8, 64, 3); A.shake = Math.max(A.shake, 3.6); A.cheer = 1;
      if (u.side && A.trEl && !A.calm) A.trEl.firstElementChild.animate([{ translate: '0 0' }, { translate: '-5px 0' }, { translate: '5px 0' }, { translate: '-3px 0' }, { translate: '0 0' }], { duration: 360 });
      if (!u.side && A.open && A.armed) faTray(A, true);
    } else if (k === 'miss') faPlay(A, 'whoosh', 0.16, u.x, 0.85);
    else if (k === 'none' && x === undefined) faPop(A, u, t('faNone'), '#BFD8FF');
    else if (k === 'ail') { faPop(A, u, t('faSt')[x], faCol(A, { brn: 10, psn: 4, par: 13, slp: 1, frz: 15 }[x])[1], 1.1); const s = STATUS_SND[x]; if (s) faPlay(A, s[0], s[2] * 0.6, u.x, s[1]); }
    else if (k === 'heal') { if (x.how !== 2) { faPuff(A, u.x, u.y - h * 0.4, 12, x.how === 3 ? 4 : 11, -28, 24, 2.2, ['#D6FFE6', '#7BE09A', '#FFFFFF']); if (x.how !== 3) faPlay(A, 'sparkle', 0.3, u.x); } }
    else if (k === 'item') { faPuff(A, u.x, u.y - h * 0.4, 12, 22, -36, 34, 2.6, ['#D6FFE6', '#7BE09A', '#FFFFFF']); faPlay(A, 'heal', 0.5, u.x); }
    else if (k === 'eat') { faPlay(A, 'ding', 0.2, u.x, 1.2); faPuff(A, u.x, u.y - h * 0.5, 12, 6, -20, 20, 2, ['#FF8AA0', '#FFD84A', '#FFFFFF']); }
    else if (k === 'boost') { faPuff(A, u.x, u.y - 6, 1, 8, x > 0 ? -44 : 26, 22, 2.4, x > 0 ? ['#FFB03A', '#FFE08A'] : ['#6EA8FF', '#BFD8FF']); faPlay(A, x > 0 ? 'buff' : 'down', 0.14, u.x); }
    else if (k === 'abil') { const n = u.abName && ABIL.get(u.abName); faPop(A, u, n ? abilName(u.abName) : '', '#FFF0C8', 1.2); faPlay(A, 'ping', 0.16, u.x); }
    else if (k === 'ball' && F.t > 0.1) faPlay(A, 'throw', 0.26, u.x);
    else if (k === 'in') { u.popT = u.lit = 1; faPlay(A, 'pop', 0.4, u.x); faPuff(A, u.x, u.y - 8, 1, 18, -16, 80, 3, ['#FFFFFF', '#FFF6D0', '#A6E4F4']); faDiscs(A, u); if (u.side) { bCry(v, u.pid); if (A.big && F.t > 1.2) faNamed(A, u); } }
    else if (k === 'recall') { faPlay(A, 'recall', 0.24, u.x); if (F.focus && F.focus === u) F.focus = null; }
    else if (k === 'splash') { faPop(A, u, t('faSplash'), '#BFE6FF', 1); u.popT = 1; faPuff(A, u.x, u.y - 2, 11, 14, -40, 50); }
    else if (k === 'name') faPop(A, u, moveName(x.id), faCol(A, x.t)[1], 1.1);
    else if (k === 'morph') { faSheetOf(u.pid, u.shiny).then((im) => { u.im = im; u.L = faLook(u.pid); }); u.L = null; faPuff(A, u.x, u.y - 8, 14, 30, -10, 70, 3); faPlay(A, 'change', 0.4, u.x); }
    else if (k === 'mega') {
      faSheetOf(u.pid, u.shiny).then((im) => { u.im = im; u.L = faLook(u.pid); });
      u.L = null; u.lit = u.popT = 1; A.shake = 5; A.cheer = 1; if (!A.calm) A.stop = 0.12;
      faDiscs(A, u); faPuff(A, u.x, u.y - 12, 14, 46, -30, 130, 3.4, ['#FF8AB0', '#FFE08A', '#8BE2C0', '#8AC6FF', '#FFFFFF']);
      faPlay(A, 'change', 0.7, u.x, 0.8); faPlay(A, 'boom', 0.4, u.x); bCry(v, u.pid);
      if (F.lone[u.side] !== u) faNamed(A, u);
    }
    else if (k === 'shield' || k === 'shielded') { if (k === 'shielded') { faPlay(A, 'metal', 0.3, u.x, 1.3); faPuff(A, u.x, u.y - 10, 12, 8, 0, 60, 2, ['#D6FFE6', '#FFFFFF']); } }
    else if (k === 'charm' || k === 'conf' || k === 'taunt') faPlay(A, k === 'charm' ? 'fairy' : 'psychic', 0.24, u.x);
    else if (k === 'sky' && x) { const w = { rain: 'rain', sun: 'sun', sand: 'sand', hail: 'snow' }[x], s = WEATHER_SND[w]; faPlay(A, s[0], 0.3, 97, s[1]); }
    else if (k === 'turf' && x) faPlay(A, 'sparkle', 0.3);
    else if (k === 'oops') faPop(A, u, t('faRep'), '#FFD0B0');
    else if (k === 'lone') faLone(v, A, u);
    else if (k === 'over') { A.slow = x === 'won' ? 1.15 : 1.4; A.open = false; A.armed = ''; faTray(A, false); A.cheer = 1; }
    // the halls
    else if (k === 'hall') {
      A.at[x] = A.s;
      const s = W && (typeof x === 'number' ? W.n && W.n[x] : W[x]);
      if (s) faLine(A, typeof s === 'function' ? s(faName(u)) : s);
      const snd = { belt: ['metal', 0.4, 1.2], cheer: ['ding', 0.4], p1: ['wind', 0.5], p2: ['wind', 0.5, 0.8], crack: ['earth', 0.45, 0.8], glow: ['fire', 0.3, 0.7], swarm: ['grass', 0.35, 1.6], scatter: ['fire', 0.3], grudge: ['curse', 0.32], plate: ['metal', 0.3], spark: ['elec', 0.35, 1.2], back: ['change', 0.35, 0.8], on: ['change', 0.35, 1.1], crash: ['ice', 0.4], wish: ['fairy', 0.45], wither: ['down', 0.3] }[x] || (typeof x === 'number' ? (F.hall === 'water' ? ['water', 0.26, 0.8] : ['earth', 0.4, 0.7]) : null);
      if (snd) faPlay(A, snd[0], snd[1], u ? u.x : 97, snd[2] || 1);
      if (F.hall === 'dragon') { A.shake = 3 + x * 0.4; A.cheer = 1; }
      if (x === 'cheer') A.cheer = 1;
    } else if (k === 'rock') { faPlay(A, 'rock', 0.5, x.x); A.shake = Math.max(A.shake, 4); faPuff(A, x.x, x.y, 6, 14, -30, 70, 3); }
    else if (k === 'chip' || k === 'crumble') { faPlay(A, 'rock', k === 'chip' ? 0.2 : 0.42, x.x, k === 'chip' ? 1.4 : 1); faPuff(A, x.x, x.y - 8, 6, k === 'chip' ? 5 : 16, -24, 60, 3); }
    else if (k === 'plate') { faPlay(A, 'metal', x ? 0.5 : 0.24, u.x, x ? 0.9 : 1.3); faPuff(A, u.x, u.y - h * 0.5, 9, x ? 20 : 5, -26, x ? 90 : 60, x ? 4 : 2); }
    else if (k === 'pick') { faPlay(A, 'grass', 0.3, u.x, 1.2); faPuff(A, x.x, x.y - 8, 12, 14, -30, 50, 2.6, ['#FF8AB0', '#FFE08A', '#FFFFFF', '#8BE28A']); }
    else if (k === 'jump') { faPlay(A, 'elec', 0.28, u.x, 1.4); faPuff(A, u.x, u.y - 10, 13, 10, 0, 80); }
    else if (k === 'zap') { faPlay(A, 'elec', 0.8, u.x, 0.9); faPlay(A, 'boom', 0.6, u.x); A.shake = 6; F.shots.push({ s: 'f', u, m: { t: 13, s: 'f', sig: 1, p: 100, f: '' }, v: u, x: u.x, y: u.y, t: 0.42, at: 0.42, life: 0.8, R: 0.1, one: u, show: 1 }); }
    else if (k === 'bite') faPlay(A, 'grass', 0.12, x.x, 1.8);
  }
  F.ev.length = 0;
}
// a flash of rings where somebody comes out
const faDiscs = (A, u) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; A.parts.push({ x: u.x, y: u.y - 4, vx: Math.cos(a) * 110, vy: Math.sin(a) * 62, g: 0, l: 0.3, t: 0, c: '#FFFFFF', s: 3.4 }); } };

/* ---- the big moments ---- */
// a big move: who and what, across the screen, from their side
function faBanner(A, u, m) {
  const el = A.el.querySelector('.fabig'), ty = A.F.hall === 'normal' ? 1 : faTypeOf(A.F, u, m) || 1;
  el.className = `fabig on ${u.side ? 'foe' : 'me'}`;
  el.style.cssText = tvars(ty);
  el.innerHTML = `<span>${faPort(u, 40)}<b>${esc(moveName(m.id))}</b></span>`;
  clearTimeout(A.bigT);
  const s = el.firstElementChild, d = u.side ? 1 : -1;
  if (!A.calm) s.animate([{ translate: `${d * 110}% 0` }, { translate: '0 0', offset: 0.18, easing: 'linear' }, { translate: `${-d * 2}% 0`, offset: 0.86, easing: 'ease-in' }, { translate: `${-d * 120}% 0` }], { duration: faBrief(A, 1500), easing: 'cubic-bezier(.1,.8,.2,1)', fill: 'both' });
  A.bigT = setTimeout(() => el.classList.remove('on'), faBrief(A, 1500));
}
// a Leader sends somebody new: their name, small, at the side they come from
function faNamed(A, u) {
  if (A.F.lone[1] === u || (A.F.units.filter((w) => w.side && w.hp > 0).length === 1 && A.F.units.filter((w) => w.side).length > 1)) return; // that one gets a scene of its own
  const el = document.createElement('div');
  el.className = 'fanew'; el.innerHTML = `${faPort(u, 40)}<b>${esc(faName(u))}</b>`;
  A.el.querySelectorAll('.fanew').forEach((x) => x.remove());
  A.el.append(el);
  if (!A.calm) el.animate([{ translate: '110% 0' }, { translate: '0 0', offset: 0.14, easing: 'linear' }, { translate: '0 0', offset: 0.84 }, { translate: '110% 0' }], { duration: faBrief(A, 1700), easing: 'cubic-bezier(.1,.8,.2,1)', fill: 'both' });
  setTimeout(() => el.remove(), faBrief(A, 1700));
}
// only one left. Against a Leader, a rival or a villain time stands still for it
function faLone(v, A, u) {
  const F = A.F;
  // whoever stands too close has to give way
  for (const w of faOn(F, 1 - u.side)) { const d = faDist(u, w) || 1, k = Math.max(0, 1 - d / 95) * 210; w.vx += ((w.x - u.x) / d) * k; w.vy += ((w.y - u.y) / d) * k; w.stun = Math.max(w.stun, 0.3); }
  if (!u.side || !A.big) { faLine(A, t('faOnly', faName(u))); faPlay(A, 'buff', 0.4, u.x); return; }
  const el = document.createElement('div'), ty = u.t[0] || 1, say = t('faLast'), quick = faBrief(A, A.calm ? 900 : 1900);
  el.className = 'falone'; el.style.cssText = tvars(ty);
  el.innerHTML = `<i class="s1"></i><i class="s2"></i><i class="s3"></i><span>${art(u.pid, u.shiny)}</span><p><b>${esc(faName(u))}</b>${A.tr ? `<q>${esc(say[(u.lv + F.units.length + u.pid) % say.length])}</q>` : ''}</p>`;
  A.el.append(el);
  A.scene = 1; A.open = false; A.armed = ''; faTray(A, false);
  sfx('change', { pan: 0, big: 0 }); setTimeout(() => { if (A.scene) bCry(v, u.pid); }, 350);
  if (!A.calm) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140 });
    el.querySelector('span').animate([{ translate: '70% 0', opacity: 0 }, { translate: '0 0', opacity: 1, offset: 0.2, easing: 'linear' }, { translate: '-5% 0', opacity: 1, offset: 0.88 }, { translate: '-70% 0', opacity: 0 }], { duration: quick, easing: 'cubic-bezier(.1,.8,.2,1)', fill: 'both' });
    el.querySelector('p').animate([{ translate: '-60% 0', opacity: 0 }, { translate: '0 0', opacity: 1, offset: 0.26, easing: 'linear' }, { translate: '3% 0', opacity: 1, offset: 0.88 }, { translate: '60% 0', opacity: 0 }], { duration: quick, easing: 'cubic-bezier(.1,.8,.2,1)', fill: 'both' });
  }
  const off = () => { if (!A.scene) return; A.scene = 0; el.remove(); A.shake = 7; faPlay(A, 'boom', 0.6, u.x); A.cheer = 1; faPuff(A, u.x, u.y - 8, ty, 34, -20, 130, 4); faDiscs(A, u); };
  el.addEventListener('click', off);
  setTimeout(off, quick);
}

/* ---- your team and the bag ---- */
function faHud(A) {
  const F = A.F;
  A.cards.forEach((el) => {
    const u = F.units[+el.dataset.n], k = Math.max(0, u.hp / u.max), w = u.hp <= 0 ? 'gone' : u.where === 'bench' ? (F.next === u ? 'next' : 'bench') : u.where === 'leaving' ? 'leave' : u.where === 'ball' ? 'next' : 'field', hot = w === 'field' && u.sigm && u.sigm.cd <= 0 && F.t >= F.bigOf[0] - 0.5 && !F.over, c = `facard ${w}${k <= 0.22 && w !== 'gone' ? ' low' : ''}${hot ? ' hot' : ''}${A.armed && w !== 'gone' && k < 1 ? ' can' : ''}${u.st ? ` st-${u.st}` : ''}`;
    if (el.className !== c) { el.className = c; el.setAttribute('aria-label', t('faCard', faName(u), Math.ceil(u.hp), t('faW')[w === 'gone' ? 'gone' : w === 'bench' ? 'bench' : 'field'])); }
    const b = el.querySelector('b i'), wd = `${(k * 100).toFixed(1)}%`; if (b.style.width !== wd) { b.style.width = wd; b.className = k > 0.5 ? '' : k > 0.22 ? 'mid' : 'low'; }
  });
  // after a potion the bag fills up again before it opens
  const rest = faRests(F), full = `${Math.round((1 - rest) * 100)}%`;
  if (A.full !== full) { A.full = full; A.bagEl.style.setProperty('--full', full); A.bagEl.classList.toggle('rest', rest > 0); A.bagEl.setAttribute('aria-disabled', rest > 0); if (!rest && !A.calm && F.usedAt > 0) A.bagEl.animate([{ scale: 1 }, { scale: 1.16 }, { scale: 1 }], { duration: 260, easing: 'ease-out' }); }
  const s = `${F.units.filter((u) => u.side).map((u) => (u.hp > 0 ? 1 : 0)).join('')}|${Object.values(F.bag).reduce((a, x) => a + x, 0)}`;
  if (s === A.state) return;
  A.state = s;
  const balls = A.el.querySelectorAll('.faballs i'), foes = F.units.filter((u) => u.side); balls.forEach((el, i) => el.classList.toggle('out', foes[foes.length - 1 - i] ? foes.filter((u) => u.hp <= 0).length > i : false));
  A.bagEl.disabled = !Object.values(F.bag).some((x) => x > 0);
}
const FA_ORDER = ['potion', 'super', 'hyper', 'max'];
function faTray(A, open) {
  if (open && (A.phase !== 'fight' || A.F.over || A.scene)) return;
  if (open && faRests(A.F)) { faPlay(A, 'thud', 0.35); if (!A.calm) A.bagEl.animate([0, -5, 4, -2, 0].map((d) => ({ translate: `${d}px -4px` })), { duration: 240 }); return; }
  if (open && !A.open) sfx('open', { pan: 0 }); else if (!open && A.open) sfx('tap');
  A.open = open; if (!open) A.armed = '';
  A.el.classList.toggle('aim', !!A.armed);
  A.bagEl.setAttribute('aria-expanded', open);
  const el = A.el.querySelector('.fatray');
  el.classList.toggle('on', open);
  if (!open) return;
  el.querySelector('p').textContent = A.armed ? t('faWho') : '';
  el.querySelector('div').innerHTML = FA_ORDER.filter((k) => A.F.bag[k] > 0).map((k) => `<button data-act="faitem" data-k="${k}" aria-pressed="${A.armed === k}" aria-label="${esc(`${itemName(FR_IT[k])}, ${A.F.bag[k]}`)}">${itemIcon(FR_IT[k], 48)}<b>${A.F.bag[k]}</b></button>`).join('');
}
function faGive(v, A, u) {
  const k = A.armed;
  if (!faUse(A.F, k, u)) { faPlay(A, 'thud', 0.4, u.x); return; }
  const run = frRun(); frSpend(run, k); faKeep(run, A.F); frSave(run);
  faTray(A, false);
}
function faCard(v, A, u) {
  const F = A.F;
  if (!u || u.hp <= 0 || F.over || A.scene) return;
  if (A.phase === 'start') return faSwapStart(A, u);
  if (A.armed) return faGive(v, A, u);
  if (A.open) faTray(A, false);
  if (u.where === 'field') { if (!faRecall(F, u)) { faPlay(A, 'thud', 0.35, u.x); faLine(A, t('faStay'), 1400); } } else if (!faCall(F, u)) faPlay(A, 'thud', 0.3, u.x); else sfx('tap');
}
// before it starts: whoever waits takes the place of the last one, whoever stands there makes room for the next
function faSwapStart(A, u) {
  const F = A.F, on = F.units.filter((w) => !w.side && w.where === 'field'), off = F.units.filter((w) => !w.side && w.hp > 0 && w.where === 'bench');
  const w = u.where === 'field' ? off[0] : on[on.length - 1], a = u.where === 'field' ? w : u, b = u.where === 'field' ? u : w;
  if (!a || !b || a === b) { faPlay(A, 'thud', 0.3); return; }
  a.where = 'field'; a.x = b.x; a.y = b.y; a.popT = a.lit = 1; b.where = 'bench'; faSee(F); sfx('open', { pan: -0.2 });
}
// touching the field: a foe is pointed at, one of yours is called back; before the start they can be dragged
function faInput(v, A) {
  const F = A.F, cv = A.cv, at = (e) => { const r = cv.getBoundingClientRect(); return [A.wx(e.clientX - r.left), A.wy(e.clientY - r.top) + 8]; }, near = (l, x, y, R) => l.map((u) => [u, Math.hypot(u.x - x, u.y - y)]).filter(([u, d]) => d < R * Math.max(1, u.big)).sort((a, b) => a[1] - b[1])[0];
  cv.onpointerdown = (e) => {
    sndInit();
    const [x, y] = at(e);
    if (A.phase === 'start') { const u = near(F.units.filter((w) => !w.side && w.where === 'field'), x, y, 32); if (u) { A.drag = { u: u[0], dx: u[0].x - x, dy: u[0].y - y }; cv.setPointerCapture(e.pointerId); sfx('tap'); } return; }
    if (A.phase !== 'fight' || F.over || A.scene) return;
    if (A.armed) { const u = near(F.units.filter((w) => !w.side && w.hp > 0 && (w.where === 'field' || w.where === 'leaving')), x, y, 44); if (u) faGive(v, A, u[0]); else faTray(A, false); return; }
    if (A.open) return faTray(A, false);
    const a = near(F.units.filter((w) => !w.side && w.hp > 0 && w.where === 'field'), x, y, 24), b = F.hall === 'dark' ? near(faOn(F, 1), x, y, 20) : near(faOn(F, 1), x, y, 26);
    if (a && (!b || a[1] <= b[1])) return faCard(v, A, a[0]);
    if (b) { F.focus = F.focus === b[0] ? null : b[0]; sfx('tap'); for (const u of faOn(F, 0)) u.think = 0; }
  };
  cv.onpointermove = (e) => { if (!A.drag) return; const [x, y] = at(e), u = A.drag.u; u.x = faClamp(x + A.drag.dx, 18, 177); u.y = faClamp(y + A.drag.dy, F.h * 0.5, F.h * 0.8); };
  cv.onpointerup = cv.onpointercancel = () => { if (A.drag) store.set('fr.drag', 3); A.drag = null; };
}

/* ---- the end ---- */
function faFinish(v, A) {
  const st = v.state, F = A.F, won = F.over === 'won';
  A.phase = 'end';
  sfx(won ? 'win' : 'lose', { wild: st.wild });
  if (won) { A.joy = 1; if (A.sayWon) faLine(A, A.sayWon, 4000); } else faLine(A, t('frRunOver'), 4000);
  st.over = won ? 'win' : 'loss';
  const run = frRun();
  frRecord(run, faTold(F));
  let gone = false;
  const on = () => { if (gone || st.fa !== A) return; gone = true; faLeave(v); };
  A.el.addEventListener('click', on);
  setTimeout(on, faBrief(A, won ? 1500 : 2200));
}
// back to the page of the run
async function faLeave(v) {
  const st = v.state;
  if (motionOK() && v.el.isConnected) await frDoor2(v, 'iris', 1, [0.5, 0.45]);
  st.fa = null; st.phase = 'setup';
  if (!v.el.isConnected) return;
  st.door = motionOK() ? 'iris' : '';
  frShow(v);
}
// away from a wild one (or giving up): the damage stays
function faRanOff(v) {
  const run = frRun(), A = v.state.fa;
  faKeep(run, A.F);
  const gone = frFlee(run);
  sfx('recall');
  v.state.over = 'run';
  faLeave(v).then(() => frPickup(v, '', gone.length ? t('frFell', monName(gone[0].pid)) : t('frGotAway')));
}
