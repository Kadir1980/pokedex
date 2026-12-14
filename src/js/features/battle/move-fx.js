/* ---------------- move animations ---------------- */
// What a move looks like. Every type has its own particles (bolts, flames, drops, leaves…) and every move
// a shape picked from its name and category: a contact hit with claw, bite or punch marks, a shot, a
// stream, a beam, something falling from the sky, a wave over the whole field, or an aura. Strong moves
// darken or tint the field, and a few well-known moves have their own look. All of it is drawn here
// (CSS and small SVG shapes), so nothing comes from other battle clients.
const FX_TYPE = { // particle shape, second colour, field tint for strong moves, how strong the tint is
  1: ['star', '#fff', '#FFFFFF', 0.3], 2: ['star', '#FFD0A0', '#FF8A2A', 0.18], 3: ['feather', '#fff', '#BFE0FF', 0.25], 4: ['bubble', '#D59BF0', '#7A2BAA', 0.22],
  5: ['rock', '#D9B98A', '#8A5A20', 0.22], 6: ['rock', '#E4DCC0', '#8A7A50', 0.2], 7: ['leaf', '#D6E25A', '#9AB020', 0.18], 8: ['wisp', '#B48CD8', '#1A0626', 0.38],
  9: ['shard', '#EAF2F6', '#C8D8E0', 0.3], 10: ['flame', '#FFD23A', '#FF5A10', 0.22], 11: ['drop', '#BFE3FF', '#1E64D0', 0.2], 12: ['leaf', '#B9F28A', '#3FA129', 0.18],
  13: ['bolt', '#FFF6A0', '#FFFBE0', 0.45], 14: ['ring', '#FFC2DA', '#FF4FA0', 0.2], 15: ['shard', '#E6FBFF', '#9FE8FF', 0.3], 16: ['flame', '#9FB0FF', '#3040C0', 0.25],
  17: ['wisp', '#2A2024', '#140A10', 0.42], 18: ['star', '#FFD6F6', '#FF9BE6', 0.24],
};
const FX_BEAM = /beam|ray\b|laser|cannon|hyper beam|prismatic|solar blade|moongeist|photon|eternabeam|dynamax cannon|focus blast|aura sphere/i;
const FX_FALL = /^thunder$|meteor|rock slide|stone edge|sky attack|blizzard|hail|draco|sky drop|bolt strike|fleur|spacial rend|diamond storm|precipice|head smash|sacred fire/i;
const FX_WAVE = /surf|earthquake|magnitude|bulldoze|discharge|heat wave|hurricane|explosion|self-destruct|boomburst|lava plume|sludge wave|muddy water|dazzling gleam|origin pulse|petal blizzard|snarl|icy wind|razor leaf|parabolic|eruption|water spout|earth power|misty explosion/i;
const FX_STREAM = /thrower|pump|water gun|scald|bubble ?beam|ember|fire spin|sludge|acid|spray|blast burn|hydro cannon|frenzy plant|giga drain|mega drain|absorb|draining|whirlpool|sand tomb|leaf storm|overheat/i;
const FX_SOUND = /voice|song|sing\b|roar|growl|screech|snore|uproar|echoed|chatter|perish|disarming|round|clanging|torch song|alluring|psychic noise|overdrive|sparkling aria/i;
const FX_SHIELD = /^(protect|detect|king's shield|spiky shield|baneful bunker|obstruct|silk trap|burning bulwark|max guard|endure|wide guard|quick guard|mat block|crafty shield)$/i;
const FX_HAZARD = /^(stealth rock|spikes|toxic spikes|sticky web|g-max steelsurge)$/i;
const FX_HEAL = /recover|roost|synthesis|morning sun|moonlight|soft-boiled|milk drink|slack off|heal order|shore up|rest|wish|life dew|jungle healing|aqua ring|ingrain/i;
const FX_MARK = (name) => (/bite|fang|crunch|jaw|chomp/i.test(name) ? 'bite' : /claw|scratch|slash|cut|scissor|blade|sword|razor|fury cutter|night slash|leaf blade|aerial ace/i.test(name) ? 'claw'
  : /punch|fist|hammer|chop|smash|mach|drain punch|meteor mash|close combat|cross chop|brick break|karate|jab/i.test(name) ? 'fist' : /kick|stomp|axe|jump|triple axel|blaze kick/i.test(name) ? 'kick' : 'hit');
const fxRnd = (a, b) => a + Math.random() * (b - a);
const FX_K = 1.35; // particle size on the phone's field

// a coloured veil over the whole field for strong moves ("the screen darkens for Thunderbolt")
async function fxTint(v, col, alpha, ms) {
  if (!col || !motionOK()) return;
  const f = v.sc.querySelector('.bfield'), el = document.createElement('div');
  el.className = 'bfx tint';
  el.style.background = col;
  f.appendChild(el);
  await bAnim(v, el, [{ opacity: 0 }, { opacity: alpha, offset: 0.2 }, { opacity: alpha, offset: 0.75 }, { opacity: 0 }], ms);
  el.remove();
}
function fxShake(v, px, ms) {
  return bAnim(v, v.sc.querySelector('.bfield'), [{ transform: 'none' }, { transform: `translate(${-px}px,${px * 0.3}px)` }, { transform: `translate(${px * 0.8}px,${-px * 0.2}px)` },
    { transform: `translate(${-px * 0.5}px,0)` }, { transform: `translate(${px * 0.3}px,0)` }, { transform: 'none' }], ms);
}
// n particles from one point towards another, spread out and one after the other
function fxParticles(v, shape, c1, c2, from, to, o = {}) {
  const n = o.n || 8, size = (o.size || 18) * FX_K, jobs = [];
  for (let i = 0; i < n; i++) {
    const s = size * fxRnd(0.7, 1.25), el = bFx(v, `p ${shape}`, from[0], from[1], s, `--c:${i % 3 ? c1 : c2}`);
    const sx = o.spread ? fxRnd(-o.spread, o.spread) : 0, sy = o.spread ? fxRnd(-o.spread, o.spread) : 0, rot = fxRnd(-180, 180);
    const dx = to[0] - from[0] + sx, dy = to[1] - from[1] + sy;
    jobs.push(bAnim(v, el, [
      { transform: `translate(0,0) rotate(0deg) scale(${o.grow ? 0.3 : 1})`, opacity: 0 },
      { opacity: 1, offset: 0.15 },
      { transform: `translate(${dx}px,${dy}px) rotate(${rot}deg) scale(${o.grow ? 1.4 : 1})`, opacity: o.keep ? 1 : 0 },
    ], o.ms || 520, { delay: i * (o.gap ?? 45), easing: o.ease || 'ease-out' }).then(() => el.remove()));
  }
  return Promise.all(jobs);
}
// particles bursting out of one point
function fxBurst(v, shape, c1, c2, at, o = {}) {
  const n = o.n || 10, r = o.r || 60, jobs = [];
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 + fxRnd(-0.3, 0.3), d = r * fxRnd(0.6, 1.1), s = (o.size || 16) * FX_K * fxRnd(0.7, 1.3);
    const el = bFx(v, `p ${shape}`, at[0], at[1], s, `--c:${i % 2 ? c1 : c2}`);
    jobs.push(bAnim(v, el, [{ transform: 'translate(0,0) scale(.4)', opacity: 1 }, { transform: `translate(${Math.cos(ang) * d}px,${Math.sin(ang) * d}px) rotate(${fxRnd(-120, 120)}deg) scale(1)`, opacity: 0 }],
      o.ms || 480, { delay: fxRnd(0, 60), easing: 'cubic-bezier(.2,.7,.3,1)' }).then(() => el.remove()));
  }
  return Promise.all(jobs);
}
// a mark on the target: claw lines, a bite, a fist, a kick or a plain hit star
async function fxMark(v, mark, at, col) {
  const el = bFx(v, `mark ${mark}`, at[0], at[1], mark === 'hit' ? 70 : 80, `--c:${col}`);
  await bAnim(v, el, mark === 'claw' ? [{ clipPath: 'inset(0 100% 0 0)', opacity: 1 }, { clipPath: 'inset(0 0 0 0)', opacity: 1, offset: 0.5 }, { clipPath: 'inset(0 0 0 0)', opacity: 0 }]
    : mark === 'bite' ? [{ transform: 'scaleY(1.6)', opacity: 0 }, { transform: 'scaleY(1)', opacity: 1, offset: 0.4 }, { transform: 'scaleY(.85)', opacity: 0 }]
      : [{ transform: 'scale(.3) rotate(-20deg)', opacity: 1 }, { transform: 'scale(1.15) rotate(0)', opacity: 1, offset: 0.45 }, { transform: 'scale(1.3)', opacity: 0 }], 360);
  el.remove();
}
// a beam from the attacker to the target
async function fxBeam(v, from, to, c1, c2, thick, ms) {
  const dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) * 180 / Math.PI;
  const el = bFx(v, 'beam', from[0], from[1], 10, `--c:${c1};--c2:${c2};width:${len}px;height:${thick}px;left:${from[0]}px;top:${from[1] - thick / 2}px;transform-origin:0 50%;transform:rotate(${ang}deg) scaleX(0)`);
  await bAnim(v, el, [{ transform: `rotate(${ang}deg) scaleX(0)`, opacity: 1 }, { transform: `rotate(${ang}deg) scaleX(1)`, opacity: 1, offset: 0.3 },
    { transform: `rotate(${ang}deg) scaleX(1) scaleY(1.25)`, opacity: 1, offset: 0.75 }, { transform: `rotate(${ang}deg) scaleX(1) scaleY(.2)`, opacity: 0 }], ms);
  el.remove();
}
// lightning bolts dropping onto the target (Thunderbolt: three, Thunder: one big one)
function fxBolts(v, at, n, big) {
  const jobs = [];
  for (let i = 0; i < n; i++) {
    const x = at[0] + (n > 1 ? (i - (n - 1) / 2) * 22 : 0), h = big ? 210 : 120;
    const el = bFx(v, 'p bolt', x, at[1] - h / 2 + 10, big ? 70 : 40, `--c:#FFE94D;height:${h}px;top:${at[1] - h + 18}px`);
    jobs.push(bAnim(v, el, [{ transform: 'scaleY(0)', transformOrigin: '50% 0', opacity: 1 }, { transform: 'scaleY(1)', opacity: 1, offset: 0.35 }, { opacity: 0.2, offset: 0.6 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }],
      big ? 520 : 380, { delay: i * 150 }).then(() => el.remove()));
  }
  return Promise.all(jobs);
}
// a shield bubble around the user (Protect, Detect…)
async function fxShield(v, at, size, col) {
  const el = bFx(v, 'shield', at[0], at[1], size, `--c:${col}`);
  await bAnim(v, el, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.3 }, { transform: 'scale(1.02)', opacity: 0.9, offset: 0.8 }, { transform: 'scale(1.1)', opacity: 0 }], 720);
  el.remove();
}
// an aura for moves that raise the user's own stats; Swords Dance gets its circle of swords
async function fxAura(v, at, size, c1, c2, swords) {
  return fxParticles(v, swords ? 'sword' : 'star', c1, c2, [at[0], at[1] + size * 0.35], [at[0], at[1] - size * 0.55], { n: swords ? 6 : 10, spread: size * 0.45, size: swords ? 38 : 16, ms: 760, gap: 60 });
}

// the whole move: the attacker's side, the move's name, where it goes, and how it ended
async function bMoveAnim(v, side, mv, target, kw) {
  const st = v.state, name = mv.name, type = mv.type, cat = mv.cat;
  // the target's spot; in Doubles a spread move aims between the two foes
  const foe = target ? spotOf(st, target) : sideOf(side) === 'p1' ? 'p2' : 'p1';
  const [shape, c2, tint, tintA] = FX_TYPE[type] || FX_TYPE[1], c1 = TCOL[type] || '#999';
  const me = bPic(v, side), them = bPic(v, foe);
  const from = bCenter(v, me), size = me.offsetHeight || 120;
  let to = bCenter(v, them);
  if (st.dbl && kw.spread && sideOf(foe) !== sideOf(side)) { const o = bPic(v, spotIx(foe) ? sideOf(foe) : sideOf(foe) + 'b'); if (o && !o.classList.contains('out')) { const b = bCenter(v, o); to = [(to[0] + b[0]) / 2, (to[1] + b[1]) / 2]; } }
  const self = !target || spotOf(st, target) === side;
  const strong = (mv.power || 0) >= 90 || /^(max|g-max) /i.test(name);
  const field = v.sc.querySelector('.bfield'), fw = field.offsetWidth;
  const tintIt = (ms) => (strong || (cat === 3 && (mv.power || 0) >= 80) ? fxTint(v, tint, tintA, ms) : null);
  // status moves
  if (cat === 1 || !mv.power) {
    if (FX_SHIELD.test(name)) return fxShield(v, from, size * 1.15, /king|spiky|baneful|obstruct|silk|bulwark/i.test(name) ? c1 : '#7CD0FF');
    if (FX_HAZARD.test(name)) {
      const ground = [to[0], to[1] + size * 0.35];
      return fxParticles(v, /stealth|steelsurge/i.test(name) ? 'rock' : /sticky/i.test(name) ? 'ring' : 'shard', c1, c2, from, ground, { n: 6, spread: 40, size: 16, ms: 620, keep: false, ease: 'cubic-bezier(.3,.1,.6,1)' });
    }
    if (FX_HEAL.test(name)) return fxParticles(v, 'star', '#7EE29C', '#fff', [from[0], from[1] + size * 0.3], [from[0], from[1] - size * 0.5], { n: 10, spread: size * 0.4, size: 12, ms: 700, gap: 50 });
    if (self) return fxAura(v, from, size, c1, c2, /swords dance/i.test(name));
    if (FX_SOUND.test(name)) return fxRings(v, from, to, c1);
    // aimed at the target: a cloud for powders, sparks for Thunder Wave, flames for Will-O-Wisp, rings otherwise
    if (/powder|spore|sleep|stun|poison gas|smokescreen|sand attack|cotton/i.test(name)) return fxParticles(v, 'dust', c1, c2, [to[0], to[1] - size * 0.6], to, { n: 12, spread: 34, size: 14, ms: 700, gap: 30 });
    if (/will-o-wisp/i.test(name)) return fxParticles(v, 'flame', '#5B7CFF', '#B6C6FF', from, to, { n: 5, spread: 12, size: 22, ms: 640, gap: 110 });
    if (/thunder wave|nuzzle|glare/i.test(name)) return fxBurst(v, 'bolt', '#FFE94D', '#fff', to, { n: 8, r: 46, size: 20 });
    if (/leech seed/i.test(name)) return fxParticles(v, 'seed', '#6DB33F', '#A6E06B', from, to, { n: 3, spread: 16, size: 14, ms: 620, gap: 90, ease: 'cubic-bezier(.3,-.4,.7,1)' });
    if (/toxic|poison/i.test(name)) return fxBurst(v, 'bubble', c1, c2, to, { n: 10, r: 40, size: 16, ms: 620 });
    return fxRings(v, from, to, c1);
  }
  if (self) return fxAura(v, from, size, c1, c2, false);
  const hitAt = (dur) => (kw.miss ? null : fxBurst(v, shape, c1, c2, to, { n: strong ? 14 : 9, r: strong ? 70 : 52, size: strong ? 20 : 16, ms: dur || 460 }));
  // signature looks
  if (/^thunderbolt$/i.test(name) || /^10,000,000 volt/i.test(name)) { await Promise.all([tintIt(700), fxBolts(v, to, 3, false)]); return; }
  if (/^thunder$|bolt strike|wildbolt/i.test(name)) { await Promise.all([fxTint(v, 'rgba(255,255,220,1)', 0.45, 600), fxBolts(v, to, 1, true)]); if (!kw.miss) fxShake(v, 6, 300); return; }
  if (/earthquake|magnitude|bulldoze|fissure|precipice/i.test(name)) {
    await Promise.all([fxShake(v, 9, 700), fxTint(v, '#8A5A20', 0.18, 700), fxParticles(v, 'rock', '#B08850', '#7A5A30', [fw * 0.1, field.offsetHeight * 0.95], [fw * 0.9, field.offsetHeight * 0.7], { n: 14, spread: 40, size: 20, ms: 620, gap: 28 })]);
    return;
  }
  // physical contact: the attacker lunges, the mark lands
  const contact = cat === 2 && !FX_FALL.test(name) && !FX_WAVE.test(name) && !/rock|bullet|seed|throw|tomb|bonemerang|bone rush|icicle|pin|arrow/i.test(name);
  if (contact) {
    const dx = (to[0] - from[0]) * 0.32, dy = (to[1] - from[1]) * 0.32;
    await bAnim(v, me, [{ transform: 'none' }, { transform: `translate(${dx}px,${dy}px) scale(1.04)`, offset: 0.45 }, { transform: 'none' }], 360);
    if (kw.miss) return;
    await Promise.all([fxMark(v, FX_MARK(name), to, type === 1 ? '#fff' : c2), type !== 1 ? fxBurst(v, shape, c1, c2, to, { n: 7, r: 44, size: 15, ms: 420 }) : null, strong ? fxShake(v, 4, 240) : null]);
    return;
  }
  if (FX_BEAM.test(name)) {
    await Promise.all([tintIt(820), fxBeam(v, from, to, c1, c2, strong ? 30 : 18, 760)]);
    await hitAt(420);
    return;
  }
  if (FX_FALL.test(name)) {
    await Promise.all([tintIt(760), fxParticles(v, shape, c1, c2, [to[0], -20], to, { n: strong ? 9 : 6, spread: 50, size: shape === 'rock' ? 26 : 22, ms: 520, gap: 70, ease: 'ease-in' })]);
    await Promise.all([hitAt(400), fxShake(v, strong ? 6 : 3, 260)]);
    return;
  }
  if (FX_WAVE.test(name)) {
    const y = field.offsetHeight * 0.55;
    await Promise.all([tintIt(900), fxShake(v, strong ? 6 : 3, 600), fxParticles(v, shape, c1, c2, [sideOf(side) === 'p1' ? -20 : fw + 20, y], [sideOf(side) === 'p1' ? fw + 20 : -20, y - 30], { n: 16, spread: 70, size: 24, ms: 720, gap: 22 })]);
    return;
  }
  if (FX_SOUND.test(name)) { await fxRings(v, from, to, c1); await hitAt(380); return; }
  if (/hydro pump|hydro cannon|water spout|scald|hydro steam/i.test(name)) {
    await Promise.all([tintIt(820), fxBeam(v, from, to, '#5AA8FF', '#E8F6FF', strong ? 26 : 18, 700), fxParticles(v, 'drop', c1, c2, from, to, { n: 14, spread: 18, size: 20, ms: 460, gap: 34, ease: 'linear' })]);
    await hitAt(380);
    return;
  }
  if (FX_STREAM.test(name) || shape === 'flame' || shape === 'drop') {
    await Promise.all([tintIt(820), fxParticles(v, shape, c1, c2, from, to, { n: strong ? 18 : 12, spread: 16, size: strong ? 28 : 22, ms: 440, gap: 30, ease: 'linear', grow: true })]);
    await hitAt(380);
    return;
  }
  // everything else: a shot with a trail of its type, then the burst
  const big = strong ? 44 : 30, orb = bFx(v, 'orb', from[0], from[1], big, `--c:${c1}`);
  const trail = fxParticles(v, shape, c1, c2, from, to, { n: 5, spread: 8, size: 12, ms: 420, gap: 40, ease: 'ease-in' });
  await Promise.all([tintIt(700), trail, bAnim(v, orb, [{ transform: 'translate(0,0) scale(.5)', opacity: 0.6 }, { transform: `translate(${(to[0] - from[0]) * (kw.miss ? 1.35 : 1)}px,${(to[1] - from[1]) * (kw.miss ? 1.35 : 1)}px) scale(1.1)`, opacity: kw.miss ? 0 : 1 }], 420, { easing: 'ease-in' })]);
  orb.remove();
  await hitAt(420);
}
// sound and mind moves: rings travelling from the user to the target
function fxRings(v, from, to, col) {
  const jobs = [];
  for (let i = 0; i < 3; i++) {
    const el = bFx(v, 'ring', from[0], from[1], 40, `--c:${col}`);
    jobs.push(bAnim(v, el, [{ transform: 'translate(0,0) scale(.4)', opacity: 0.9 }, { transform: `translate(${to[0] - from[0]}px,${to[1] - from[1]}px) scale(2.2)`, opacity: 0 }], 560, { delay: i * 140 }).then(() => el.remove()));
  }
  return Promise.all(jobs);
}
