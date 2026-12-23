// The Gyms of the Battle Frontier: every type has a rule of its own, for both sides. The rules hook into the battle's
// events (Showdown's onEvent), so they count in every generation. What happens is written into the battle log as
// |arena|KIND|EVENT|WHO or HOW MUCH; the app has the words and the pictures for it (frontier/arenas.js).
//
// normal    every type hits every type the same            bug       the swarm bites whoever was hit
// fighting  a knock-out lifts Attack and Special Attack     ghost     whoever knocks one out is cursed
// flying    the wind doubles the Speed of one side, two     steel     the first hit on whoever comes in does half
//           turns each                                      fire      whoever stays for three turns is burned
// poison    whoever is switched in gets poisoned            water     the water rises, then drains
// ground    whoever stands on the sand gets slower          grass     everybody heals a little, for six turns
// rock      the sandstorm never ends                        electric  every third turn lightning strikes both
// psychic   every two turns slow and fast change places     ice       whoever does not attack freezes
// dragon    every turn all attacks get stronger             dark      nobody sees the HP, critical hits are common
// fairy     three wishes, one every third turn, for whoever is worse off
const HURT = {id: 'frarena', name: 'arena', fullname: 'arena', effectType: 'Condition', exists: true};

export function setArena(b, kind) {
  const A = b.frArena = {kind, n: 0, wind: kind === 'flying' ? 'p2' : '', now: {}, came: new Map(), free: new Set(), held: new Set(), done: new Set(), did: new Set(), turn: 0};
  const say = (what, x = '') => b.add('arena', kind, what, x);
  const on = (event, priority, f) => b.onEvent(event, b.format, priority, f);
  const active = () => b.sides.map((s) => s.active[0]).filter((p) => p && p.hp && !p.fainted);
  const is = (p, ...types) => types.some((t) => p.hasType(t));
  const hurt = (p, part) => b.damage(Math.max(1, Math.floor(p.baseMaxhp * part)), p, null, HURT);
  const heal = (p, part) => b.heal(Math.max(1, Math.floor(p.baseMaxhp * part)), p, null, HURT);
  const koBy = (f) => on('Faint', 0, (target, source) => { if (source && source.side !== target.side && source.hp && !source.fainted) f(source, target); });
  const byMove = (f) => on('Damage', -50, (damage, target, source, effect) => (effect && effect.effectType === 'Move' && source && source !== target && damage > 0 ? f(damage, target) : undefined));

  // somebody new on the field: arrive(p, how) with how = lead, fall (for one that fainted) or swap
  const arrive = {
    poison: (p, how) => { if (how !== 'lead' && p.isGrounded() && !is(p, 'Poison', 'Steel') && !p.status) { say('step', p); p.trySetStatus('psn', p, HURT); } },
    steel: (p) => { A.done.delete(p); },
  }[kind];
  on('Update', 0, (p) => {
    const s = p.side.id, was = A.now[s];
    if (was === p || !p.hp) return;
    A.now[s] = p;
    A.came.set(p, b.turn);
    const how = !b.turn ? 'lead' : was && !was.hp ? 'fall' : 'swap';
    if (how !== 'swap') A.free.add(p); else A.free.delete(p);
    if (arrive) arrive(p, how);
  });

  // at the end of every turn
  const every = {
    flying: () => { if (b.turn % 2 === 0) { A.wind = A.wind === 'p1' ? 'p2' : 'p1'; say('wind', A.wind); } },
    ground: () => active().forEach((p) => { if (p.isGrounded() && !is(p, 'Ground') && p.boosts.spe > -4) { say('sink', p); b.boost({spe: -1}, p, p, HURT); } }),
    rock: () => sand(),
    fire: () => active().forEach((p) => {
      const n = b.turn - A.came.get(p) - (A.came.get(p) ? 0 : 1) + 1;
      if (is(p, 'Fire') || p.status) return;
      if (n >= 3) { say('burn', p); p.trySetStatus('brn', p, HURT); } else if (n === 2) say('hot', p);
    }),
    water: () => {
      A.n = (A.n + 1) % 6;
      say('level', A.n);
      const part = [0, 0, 0, 1 / 16, 1 / 10, 1 / 6][A.n];
      if (part) active().forEach((p) => { if (!is(p, 'Water') && p.isGrounded()) hurt(p, part); });
    },
    grass: () => {
      if (b.turn > 6) return;
      active().forEach((p) => { if (p.hp < p.maxhp) heal(p, 1 / 10); });
      if (b.turn === 6) say('wither');
    },
    electric: () => {
      A.n = b.turn % 3;
      if (A.n) return say('load', A.n);
      say('bolt');
      active().forEach((p) => { if (!is(p, 'Electric', 'Ground')) hurt(p, 1 / 5); });
    },
    psychic: () => {
      if (b.turn % 2) return;
      const p = active()[0] || b.sides[0].active[0];
      if (b.field.getPseudoWeather('trickroom')) b.field.removePseudoWeather('trickroom');
      else if (p && b.field.addPseudoWeather('trickroom', p, HURT)) b.field.pseudoWeather.trickroom.duration = 0;
    },
    ice: () => {
      active().forEach((p) => { if (!is(p, 'Ice') && !A.did.has(p) && !(A.came.get(p) === b.turn && A.free.has(p))) { say('cold', p); hurt(p, 1 / 8); } });
      A.did.clear();
    },
    // the grudge takes hold after the turn, so there is time to get away from it
    ghost: () => { A.held.forEach((p) => { if (p.isActive && p.hp) p.addVolatile('curse', p); }); A.held.clear(); },
    dragon: () => { A.n = Math.min(8, b.turn); say('rage', A.n); },
    fairy: () => {
      if (b.turn % 3 || A.n > 2) return;
      const p = active().sort((x, y) => x.hp / x.maxhp - y.hp / y.maxhp)[0];
      if (p && p.hp < p.maxhp) { A.n++; say('wish', p); heal(p, 1 / 3); }
    },
  }[kind];
  if (every) on('Residual', 0, () => { if (A.turn === b.turn || b.ended) return; A.turn = b.turn; every(); });

  // while they fight
  const sand = () => { if (b.field.isWeather('sandstorm')) return; const p = active()[0]; if (p) { b.field.setWeather('sandstorm', p, HURT); b.field.weatherState.duration = 0; } };
  if (kind === 'normal') on('Effectiveness', 100, () => 0);
  if (kind === 'fighting') koBy((p) => { say('cheer', p); b.boost({atk: 1, spa: 1}, p, p, HURT); });
  if (kind === 'ghost') koBy((p, dead) => { if (!p.volatiles.curse && !A.held.has(p)) { A.held.add(p); say('grudge', dead); } });
  if (kind === 'flying') on('ModifySpe', 0, (spe, p) => (p.side.id === A.wind ? b.chainModify(2) : undefined));
  if (kind === 'steel') byMove((d, p) => { if (A.done.has(p)) return undefined; A.done.add(p); say('plate', p); return Math.max(1, Math.floor(d / 2)); });
  if (kind === 'dragon') byMove((d) => Math.max(1, Math.floor(d * (1 + 0.12 * A.n))));
  if (kind === 'dark') on('ModifyCritRatio', 0, (r) => r + 1);
  if (kind === 'ice') on('BeforeMove', 1000, (p, t, move) => { if (move && move.category !== 'Status') A.did.add(p); });
  if (kind === 'bug') on('AfterMoveSecondary', 0, (target, source, move) => { if (move && move.category !== 'Status' && target.hp && target !== source && !target.fainted) { say('swarm', target); hurt(target, 1 / 12); } });
  // before the first choice, when both sides stand there, the arena shows what it is
  A.open = () => { if (A.shown || b.turn !== 1) return; A.shown = true; say('open', kind === 'flying' ? A.wind : ''); if (kind === 'rock') sand(); };
}
// what the Gym Leader has to know about the place
export const arenaSpeed = (b, p) => (b.frArena && b.frArena.wind === p.side.id ? 2 : 1);
export const arenaEqual = (b) => !!b.frArena && b.frArena.kind === 'normal';
