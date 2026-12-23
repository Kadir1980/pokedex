// Battle engine for the Pokédex app: Pokémon Showdown's simulator (via the pkmn/ps packages, MIT)
// plus an opponent that picks its moves the way the main-series games' trainers do.
// Runs in a Web Worker; without one (old browsers, sandboxes) it exposes self.PdxBattle for the page.
import {BattleStreams, Dex, Teams, toID} from '@pkmn/sim';
import {Generations} from '@pkmn/data';
import {Battle as ClientBattle} from '@pkmn/client';
import {Protocol} from '@pkmn/protocol';
import {LogFormatter} from '@pkmn/view';
import {setArena, arenaSpeed, arenaEqual} from './arenas.mjs';

// every Pokémon, move and item the engine knows, also those from other generations: a Gen 5 team can fight Red
const gens = new Generations(Dex, (d) => !!d.exists && !(d.kind === 'Ability' && d.id === 'noability'));
const MAX_TURNS = 300;
let OFF = new Set(); // for tests: parts of the smart opponent switched off

/* ---------------- teams ---------------- */

const FORME = {alolan: 'Alola', galarian: 'Galar', hisuian: 'Hisui', paldean: 'Paldea'};

// "Raichu" + "Alolan Form" -> "Raichu-Alola"; unknown forms fall back to the species
function speciesName(dex, name, form) {
  if (form) {
    const f = form.replace(/\s*form$/i, '').trim();
    const word = FORME[f.toLowerCase()] || f.replace(/\s+/g, '-');
    for (const c of [`${name}-${word}`, `${name}-${f.split(' ')[0]}`]) {
      const s = dex.species.get(c);
      if (s.exists) return s.name;
    }
  }
  const s = dex.species.get(name);
  return s.exists ? s.name : name;
}

// a set from the app -> a Showdown set that exists in this generation
function toSet(dex, m) {
  const species = speciesName(dex, m.species, m.form);
  const sp = dex.species.get(species);
  const moves = (m.moves || []).filter((x) => x && dex.moves.get(x).exists).slice(0, 4);
  const ability = m.ability && dex.abilities.get(m.ability).exists ? m.ability : (sp.abilities && sp.abilities[0]) || '';
  return {
    name: m.name || '',
    species,
    level: Math.max(1, Math.min(100, m.level || 50)),
    moves: moves.length ? moves : ['Tackle'],
    ability: dex.gen >= 3 ? ability : '',
    item: dex.gen >= 2 && m.item && dex.items.get(m.item).exists ? m.item : '',
    nature: dex.gen >= 3 && m.nature ? m.nature : '',
    ivs: m.ivs,
    evs: m.evs,
    gender: '',
    teraType: dex.gen >= 9 && m.tera ? m.tera : undefined,
  };
}

function startCommand(msg) {
  const dex = Dex.forFormat(msg.format);
  const p1 = msg.p1.team.map((m) => toSet(dex, m)), p2 = msg.p2.team.map((m) => toSet(dex, m));
  const spec = {formatid: msg.format};
  if (msg.seed) spec.seed = msg.seed;
  return {
    p1, p2,
    text: `>start ${JSON.stringify(spec)}\n` +
      `>player p1 ${JSON.stringify({name: msg.p1.name, team: Teams.pack(p1)})}\n` +
      `>player p2 ${JSON.stringify({name: msg.p2.name, team: Teams.pack(p2)})}`,
  };
}

/* ---------------- the opponent ---------------- */

// a stat with its stat stages; the battle's own getStat runs ability and item effects that expect a move in use
const statOf = (p, k) => {
  const b = p.boosts[k] || 0;
  return p.storedStats[k] * (b >= 0 ? (2 + b) / 2 : 2 / (2 - b));
};

// rough damage of a move, from the battle's real stats, boosts and types
function estimate(battle, me, foe, move) {
  if (move.category === 'Status') return 0;
  const dex = battle.dex;
  if (!dex.getImmunity(move, foe)) return 0;
  const ab = foe.ability;
  if ((move.type === 'Ground' && ab === 'levitate') || (move.type === 'Water' && ['waterabsorb', 'stormdrain', 'dryskin'].includes(ab)) ||
    (move.type === 'Electric' && ['voltabsorb', 'motordrive', 'lightningrod'].includes(ab) && battle.gen >= 3) ||
    (move.type === 'Fire' && ab === 'flashfire') || (move.type === 'Grass' && ab === 'sapsipper')) return 0;
  const eff = arenaEqual(battle) ? 0 : dex.getEffectiveness(move, foe);
  if (ab === 'wonderguard' && eff <= 0) return 0;
  if (move.damage === 'level') return me.level;
  if (typeof move.damage === 'number') return move.damage;
  if (move.ohko) return foe.hp * 0.3;
  let bp = move.basePower > 1 ? move.basePower : 60;
  if (move.multihit) bp *= Array.isArray(move.multihit) ? 3 : move.multihit;
  const phys = move.category === 'Physical';
  const atk = statOf(me, phys ? 'atk' : 'spa'), def = statOf(foe, phys ? 'def' : 'spd');
  let d = Math.floor(Math.floor(Math.floor((2 * me.level) / 5 + 2) * bp * atk / Math.max(1, def)) / 50) + 2;
  if (me.hasType(move.type)) d *= 1.5;
  d *= 2 ** eff;
  if (me.status === 'brn' && phys && me.ability !== 'guts') d /= 2;
  return d * 0.92;
}

// the best hit one Pokémon has on another: rough damage (accuracy counted) and the move
function bestHit(battle, att, def) {
  let d = 0, mv = null;
  for (const s of att.moveSlots) {
    if (s.disabled || s.pp === 0) continue;
    const m = battle.dex.moves.get(s.id);
    const x = estimate(battle, att, def, m) * (m.accuracy === true ? 1 : m.accuracy / 100);
    if (x > d) { d = x; mv = m; }
  }
  return {d, mv};
}
// who moves first: Speed with its stages, paralysis, Trick Room
function speedOf(battle, p) {
  return statOf(p, 'spe') * arenaSpeed(battle, p) * (p.status === 'par' ? (battle.gen >= 7 ? 0.5 : 0.25) : 1);
}
const faster = (battle, a, b) => (battle.field.pseudoWeather.trickroom ? -1 : 1) * (speedOf(battle, a) - speedOf(battle, b)) > 0;

// Trainers in the games score every move: useless ones are dropped (basic), the hardest hit and
// knock-outs are preferred (strong), a few setups and status moves get a bonus when they make sense
// (expert). They only switch when a Pokémon faints, and then send the next one in team order.
// The smart opponent ('smart') thinks one step further, like a good human player: it switches out of a
// matchup it loses to a Pokémon that takes the hit and hits back, sends in the best answer after a
// knock-out, sets up and heals only when it is safe, and puts status on what it cannot beat.
class GameAI extends BattleStreams.BattlePlayer {
  constructor(stream, battleStream, slot, teraAces, smart) {
    super(stream);
    this.bs = battleStream;
    this.slot = slot;
    this.teraAces = new Set(teraAces || []); // Pokémon that carry a Tera Type in the game's data
    this.smart = !!smart;
    this.switched = -9; // the turn of the last switch by choice: never twice in a row
  }

  // how well a Pokémon of mine does against the foe: the part of the foe's HP it takes, and of its own it keeps
  matchup(p, foe, incoming) {
    const battle = this.bs.battle, mine = bestHit(battle, p, foe).d, theirs = bestHit(battle, foe, p).d;
    const hp = p.hp - (incoming ? theirs : 0); // switching in takes a hit first
    if (hp <= 0) return -1;
    const iFirst = faster(battle, p, foe);
    let v = Math.min(1, mine / Math.max(1, foe.hp)) + Math.max(0, 1 - theirs / Math.max(1, hp));
    if (mine >= foe.hp && (iFirst || theirs < hp)) v += 1; // wins the exchange
    if (theirs >= hp && !(mine >= foe.hp && iFirst)) v -= 1; // loses it
    return v;
  }

  receiveError() {
    this.choose('default');
  }

  receiveRequest(req) {
    if (req.wait) return;
    let choice = 'default';
    try {
      if (req.forceSwitch) choice = req.forceSwitch.length > 1 ? this.nextInDouble(req) : this.nextIn(req);
      else if (req.active && !req.teamPreview) choice = req.active.length > 1 ? this.pickDouble(req) : this.pickMove(req);
    } catch (e) {
      choice = 'default'; // never stall a battle over a scoring problem
    }
    this.choose(choice);
  }

  nextIn(req) {
    const k = req.side.pokemon.findIndex((p) => !p.active && !p.condition.endsWith(' fnt'));
    if (k < 0) return 'pass';
    if (!this.smart || OFF.has('lead')) return `switch ${k + 1}`;
    const battle = this.bs.battle, foe = battle[this.slot === 'p1' ? 'p2' : 'p1'].active[0];
    if (!foe || foe.fainted) return `switch ${k + 1}`;
    const team = battle[this.slot].pokemon;
    let best = k, bv = -Infinity;
    team.forEach((p, i) => {
      if (p.isActive || p.fainted || req.side.pokemon[i].condition.endsWith(' fnt')) return;
      const v = this.matchup(p, foe, false) + Math.random() * 0.05;
      if (v > bv) { bv = v; best = i; }
    });
    return `switch ${best + 1}`;
  }

  // Doubles: who replaces a fainted Pokémon (the best answer to both foes when smart, else team order)
  nextInDouble(req) {
    const battle = this.bs.battle, foes = battle[this.slot === 'p1' ? 'p2' : 'p1'].active.filter((p) => p && !p.fainted), used = new Set();
    return req.forceSwitch.map((must) => {
      if (!must) return 'pass';
      let best = -1, bv = -Infinity;
      req.side.pokemon.forEach((p, i) => {
        if (p.active || p.condition.endsWith(' fnt') || used.has(i)) return;
        const mon = battle[this.slot].pokemon[i];
        const v = this.smart && foes.length ? foes.reduce((a, f) => a + this.matchup(mon, f, false), 0) / foes.length + Math.random() * 0.05 : -i;
        if (v > bv) { bv = v; best = i; }
      });
      if (best < 0) return 'pass';
      used.add(best);
      return `switch ${best + 1}`;
    }).join(', ');
  }

  // Doubles, like a VGC player: spread moves for both foes (not into the partner), Fake Out on the first turn,
  // Protect when threatened (not twice in a row), Tailwind and Trick Room when they help, redirection to save
  // the partner, status and set-up as in Singles; every single-target move gets its best target
  pickDouble(req) {
    const battle = this.bs.battle, mine = battle[this.slot], other = battle[this.slot === 'p1' ? 'p2' : 'p1'];
    const out = [];
    let gimmick = false;
    const threat = (f, me) => bestHit(battle, f, me).d / Math.max(1, me.hp);
    req.active.forEach((act, s) => {
      const me = mine.active[s], mon = req.side.pokemon[s];
      if (!me || me.fainted || !act || !mon || mon.condition.endsWith(' fnt')) { out.push('pass'); return; }
      const ally = mine.active[1 - s] && !mine.active[1 - s].fainted ? mine.active[1 - s] : null;
      const foes = [0, 1].map((k) => ({f: other.active[k], t: k + 1})).filter((x) => x.f && !x.f.fainted);
      const danger = foes.reduce((a, x) => Math.max(a, threat(x.f, me)), 0);
      const allyDanger = ally ? foes.reduce((a, x) => Math.max(a, threat(x.f, ally)), 0) : 0;
      const locked = /^choice/.test(me.item), hp = me.hp / me.maxhp, slower = foes.length && foes.every((x) => speedOf(battle, x.f) > speedOf(battle, me));
      let best = null;
      const take = (v, n, t) => { const sc = v + Math.random() * 0.5; if (!best || sc > best.s) best = {s: sc, n, t}; };
      act.moves.forEach((m, i) => {
        if (m.disabled || m.pp === 0) return;
        const mv = battle.dex.moves.get(m.id), tg = m.target || mv.target, acc = mv.accuracy === true ? 1 : mv.accuracy / 100;
        const hit = (f) => estimate(battle, me, f, mv) * acc;
        const worth = (d, f) => Math.min(1, d / Math.max(1, f.hp)) * 3 + (d >= f.hp ? 2 + (mv.priority > 0 ? 1 : 0) : 0);
        if (mv.category !== 'Status') {
          if (mv.id === 'fakeout' || mv.id === 'firstimpression') {
            if (me.activeTurns > 0) return;
            for (const x of foes) take(worth(hit(x.f), x.f) + (mv.id === 'fakeout' && this.smart ? 3.2 + threat(x.f, me) + (ally ? threat(x.f, ally) : 0) : 0), i + 1, x.t);
            return;
          }
          if (tg === 'allAdjacentFoes' || tg === 'allAdjacent') {
            let v = foes.reduce((a, x) => a + worth(hit(x.f) * 0.75, x.f), 0);
            if (tg === 'allAdjacent' && ally) { const d = estimate(battle, me, ally, mv); v -= Math.min(1, d / Math.max(1, ally.hp)) * 4 + (d >= ally.hp ? 3 : 0); }
            take(v, i + 1, 0);
            return;
          }
          if (tg === 'self' || tg === 'randomNormal') { const x = foes[0]; if (x) take(worth(hit(x.f), x.f), i + 1, 0); return; }
          for (const x of foes) take(worth(hit(x.f), x.f) + (['icywind', 'electroweb', 'snarl'].includes(mv.id) ? 0.4 : 0), i + 1, x.t);
          return;
        }
        const id = mv.id;
        if (locked) { take(-4, i + 1, 0); return; } // a Choice item would lock it into this move
        // like the games: now and then a status move, without a plan
        if (!this.smart) { const x = foes[Math.floor(Math.random() * foes.length)]; take(0.8, i + 1, x && ['normal', 'any', 'adjacentFoe'].includes(tg) ? x.t : 0); return; }
        if (mv.stallingMove || ['protect', 'detect', 'spikyshield', 'kingsshield', 'banefulbunker', 'silktrap', 'obstruct', 'burningbulwark'].includes(id)) {
          take(me.volatiles.stall ? -5 : danger >= 0.6 ? 2.6 : danger >= 0.35 ? 1.2 : 0.2, i + 1, 0);
        } else if (id === 'tailwind') take(mine.sideConditions.tailwind ? -10 : slower ? 3 : 1.5, i + 1, 0);
        else if (id === 'trickroom') take(battle.field.pseudoWeather.trickroom ? -10 : slower ? 3.2 : -2, i + 1, 0);
        else if (id === 'followme' || id === 'ragepowder') take(ally && allyDanger >= 0.6 && danger < 0.6 ? 2.4 : 0.1, i + 1, 0);
        else if (id === 'helpinghand') take(ally ? 0.9 : -10, i + 1, 0);
        else if (mv.boosts && mv.target === 'self') {
          const up = Object.keys(mv.boosts).reduce((a, k) => a + Math.max(0, me.boosts[k]), 0);
          take(danger < 0.3 && up < 4 ? 2.2 : danger < 0.5 && up < 2 ? 0.8 : -2, i + 1, 0);
        } else if (mv.heal || mv.flags.heal) take(hp < 0.5 && danger < 0.45 ? 2.2 : -2, i + 1, 0);
        else if (mv.status) {
          for (const x of foes) {
            const f = x.f, blocked = f.status || !battle.dex.getImmunity(mv, f) || (mv.flags.powder && f.hasType('Grass')) || (mv.status === 'brn' && f.hasType('Fire')) ||
              ((mv.status === 'psn' || mv.status === 'tox') && (f.hasType('Poison') || f.hasType('Steel'))) || (mv.status === 'par' && f.hasType('Electric'));
            if (!blocked) take(mv.status === 'slp' ? 2.2 : mv.status === 'par' ? 1.4 + (speedOf(battle, f) > speedOf(battle, me) ? 0.6 : 0) : 1.1, i + 1, x.t);
          }
        } else take(0.2, i + 1, tg === 'normal' || tg === 'any' || tg === 'adjacentFoe' ? (foes[0] ? foes[0].t : 0) : 0);
      });
      if (!best) { out.push('move 1'); return; }
      let c = `move ${best.n}${best.t ? ' ' + best.t : ''}`;
      // Mega Evolution once per side, on the first that can
      if (act.canMegaEvo && !gimmick) { c += ' mega'; gimmick = true; }
      else if (act.canTerastallize && !gimmick && me.set.teraType && this.teraAces.has(me.set.species)) { c += ' terastallize'; gimmick = true; }
      out.push(c);
    });
    return out.join(', ');
  }

  // switch out of a lost matchup when a teammate takes the hit and does better; null when staying is better
  wantSwitch(req, me, foe) {
    const act = req.active[0], battle = this.bs.battle;
    if (act.trapped || act.maybeTrapped || battle.turn - this.switched <= 1 || me.volatiles.substitute) return null;
    const stay = this.matchup(me, foe, false), boosted = Object.values(me.boosts).some((b) => b >= 2);
    if (stay > 0.4 || boosted) return null;
    let best = -1, bv = -Infinity;
    battle[this.slot].pokemon.forEach((p, i) => {
      if (p.isActive || p.fainted || req.side.pokemon[i].condition.endsWith(' fnt')) return;
      const v = this.matchup(p, foe, true);
      if (v > bv) { bv = v; best = i; }
    });
    if (best < 0 || bv < stay + 0.7 || Math.random() < 0.15) return null; // and a little unpredictable
    this.switched = battle.turn;
    return `switch ${best + 1}`;
  }

  pickMove(req) {
    const battle = this.bs.battle, me = battle[this.slot].active[0], foe = battle[this.slot === 'p1' ? 'p2' : 'p1'].active[0];
    const opts = req.active[0].moves.map((m, i) => ({n: i + 1, m, mv: battle.dex.moves.get(m.id)}))
      .filter((o) => !o.m.disabled && (o.m.pp === undefined || o.m.pp > 0));
    if (!opts.length || !me || !foe) return 'move 1';
    if (this.smart && !OFF.has('switch')) { const sw = this.wantSwitch(req, me, foe); if (sw) return sw; }
    for (const o of opts) o.dmg = estimate(battle, me, foe, o.mv) * (o.mv.accuracy === true ? 1 : o.mv.accuracy / 100);
    const best = Math.max(...opts.map((o) => o.dmg));
    const hp = me.hp / me.maxhp;
    // what the foe can do to me this turn (the smart opponent looks at it)
    const theirs = this.smart ? bestHit(battle, foe, me).d / Math.max(1, me.hp) : 0, iFirst = this.smart && faster(battle, me, foe);
    for (const o of opts) {
      const mv = o.mv;
      let s = 100 + Math.random() * 0.6;
      if (mv.category !== 'Status') {
        if (o.dmg <= 0) s -= 10;
        else {
          if (o.dmg >= foe.hp) s += mv.priority > 0 ? 6 : 4;
          if (this.smart && !OFF.has('prio') && !iFirst && theirs >= 1 && mv.priority > 0 && o.dmg > 0) s += o.dmg >= foe.hp ? 3 : 1; // it would not move otherwise
          if (o.dmg === best) s += 2;
          if (mv.self && mv.self.volatileStatus === 'mustrecharge' && o.dmg < foe.hp) s -= 2;
          if (mv.selfdestruct && hp > 0.3) s -= 3;
          if (mv.id === 'dreameater' && foe.status !== 'slp') s -= 10;
          if (mv.id === 'focuspunch') s -= 2;
        }
      } else {
        const immune = !battle.dex.getImmunity(mv, foe);
        if (mv.status) {
          const blocked = foe.status || immune || (mv.flags.powder && battle.gen >= 6 && foe.hasType('Grass')) ||
            (mv.status === 'brn' && foe.hasType('Fire')) || ((mv.status === 'psn' || mv.status === 'tox') && (foe.hasType('Poison') || foe.hasType('Steel'))) ||
            (mv.status === 'par' && battle.gen >= 6 && foe.hasType('Electric'));
          s += blocked ? -10 : mv.status === 'slp' ? 1 : 0;
          // status on what it can't knock out soon: sleep and paralysis on a faster threat, poison and burn on a wall
          if (this.smart && !OFF.has('status') && !blocked && best < foe.hp) s += mv.status === 'slp' ? 2 : mv.status === 'par' && !iFirst ? 2 : mv.status === 'brn' && foe.storedStats.atk > foe.storedStats.spa ? 2 : (mv.status === 'tox' || mv.status === 'psn') && best < foe.hp * 0.25 ? 2 : 0;
        } else if (mv.volatileStatus === 'confusion') {
          s += foe.volatiles.confusion || immune ? -10 : 0;
        } else if (mv.boosts && mv.target === 'self') {
          const maxed = Object.keys(mv.boosts).every((k) => me.boosts[k] >= 6);
          if (this.smart && !OFF.has('setup')) {
            // set up while the foe can't hurt much, and not when a knock-out is already there
            const up = Object.keys(mv.boosts).reduce((a, k) => a + Math.max(0, me.boosts[k]), 0);
            s += maxed ? -10 : best >= foe.hp ? -3 : theirs < 0.3 && up < 4 ? 3 : theirs < 0.5 && up < 2 ? 1 : -3;
          } else s += maxed ? -10 : hp > 0.7 && me.activeTurns <= 1 ? 1 : -1;
        } else if (mv.heal || mv.flags.heal) {
          if (this.smart && !OFF.has('heal')) s += me.hp >= me.maxhp ? -10 : hp < 0.55 && theirs < 0.45 * me.maxhp / Math.max(1, me.hp) ? 4 : hp < 0.35 ? 1 : -2;
          else s += me.hp >= me.maxhp ? -10 : hp < 0.5 ? 3 : -1;
        } else if (mv.weather) {
          s += battle.field.isWeather(mv.weather) ? -10 : 0;
        } else if (mv.boosts) {
          s -= 1;
        }
      }
      o.score = s;
    }
    opts.sort((a, b) => b.score - a.score);
    const pick = opts[0], act = req.active[0];
    const last = req.side.pokemon.filter((p) => !p.condition.endsWith(' fnt')).length === 1;
    let choice = `move ${pick.n}`;
    // like the games: Mega Evolution right away, a Z-Move with the attack it boosts, Dynamax and Tera for the last Pokémon or the ace
    if (act.canMegaEvo) choice += ' mega';
    else if (act.canZMove && act.canZMove[pick.n - 1] && pick.dmg > 0) choice += ' zmove';
    else if (act.canDynamax && last) choice += ' dynamax';
    else if (act.canTerastallize && (me.set.teraType && this.teraAces.has(me.set.species) || last)) choice += ' terastallize';
    return choice;
  }
}

/* ---------------- damage that carries over ---------------- */

// The Battle Frontier keeps each Pokémon's HP from one battle to the next, and its boons and curses change stats:
// team members may say `hp` (a share of their max HP) and `mul` ({hp, atk, def, spa, spd, spe}: factors on the final
// stats); p1's may have their own `types`; msg.arena is the rule of a Gym (arenas.mjs). All apply before the battle starts, so it is shown that way from the first turn.
class FrontierStream extends BattleStreams.BattleStream {
  constructor(msg) {
    super();
    this.extra = {p1: msg.p1.team, p2: msg.p2.team};
    this.slot = '';
    this.seen = {p1: 0, p2: 0};
    this.arena = msg.arena || '';
    this.mul = new Map(); // set -> factors
  }
  _writeLine(type, message) {
    if (type === 'player') this.slot = message.slice(0, 2);
    super._writeLine(type, message);
    const b = this.battle;
    if (type === 'start' && b) {
      // every stat of a Pokémon goes through here, when it is made and again after a forme change; the sets of a
      // team are seen for the first time in team order
      const plain = b.spreadModify.bind(b);
      b.spreadModify = (base, set) => {
        if (!this.mul.has(set)) this.mul.set(set, (this.extra[this.slot][this.seen[this.slot]++] || {}).mul || null);
        const stats = plain(base, set), f = this.mul.get(set);
        if (f) for (const k in f) if (stats[k]) stats[k] = Math.max(1, Math.floor(stats[k] * f[k]));
        return stats;
      };
      if (this.arena) setArena(b, this.arena);
    }
    if (b && b.frArena) b.frArena.open();
    // p1 joins first, so the battle has not started yet
    if (type === 'player' && this.slot === 'p1' && b) {
      b.p1.pokemon.forEach((p) => {
        const x = this.extra.p1[b.p1.team.indexOf(p.set)] || {}, f = x.hp;
        if (Array.isArray(x.types) && x.types.length) {
          // the types belong to the species, which is looked up again on every switch: give this one its own copy
          const own = Object.assign(Object.create(Object.getPrototypeOf(p.baseSpecies)), p.baseSpecies, {types: x.types});
          p.baseSpecies = p.species = own;
          p.types = p.baseTypes = x.types;
          p.apparentType = x.types.join('/');
        }
        if (typeof f === 'number' && f > 0 && f < 1) p.hp = Math.max(1, Math.round(p.maxhp * f));
      });
    }
  }
}
const newStream = (msg) => (msg.arena || msg.p1.team.some((m) => m.mul || m.types || (typeof m.hp === 'number' && m.hp < 1)) || msg.p2.team.some((m) => m.mul) ? new FrontierStream(msg) : new BattleStreams.BattleStream());
// each of p1's Pokémon at the end, in team order: the share of HP left (0 when fainted)
const hpLeft = (b) => b.p1.team.map((set) => {
  const p = b.p1.pokemon.find((x) => x.set === set);
  return !p ? 1 : p.fainted ? 0 : Math.round((p.hp / p.maxhp) * 1000) / 1000;
});

/* ---------------- what the page sees ---------------- */

const VOLS = ['substitute', 'confusion', 'dynamax', 'leechseed', 'taunt', 'encore', 'perishsong', 'yawn', 'curse', 'attract'];
const mon = (p) => p && {
  species: p.speciesForme, name: p.name, level: p.level, hp: p.hp, maxhp: p.maxhp, status: p.status || '', fainted: !!p.fainted,
  boosts: {...p.boosts}, types: p.types, ability: p.ability || '', item: p.item || '', moves: p.moveSlots.map((m) => m.id), tera: p.terastallized || '',
  vol: Object.keys(p.volatiles || {}).filter((k) => VOLS.includes(k)),
};
const side = (s) => ({name: s.name, active: mon(s.active[0]), act: s.active.map(mon), team: s.team.map(mon), total: s.totalPokemon});
const snapshot = (b) => ({turn: b.turn, weather: b.field.weather || '', p1: side(b.p1), p2: side(b.p2)});
// '(Samurott lost ||−260/260||100%|| of its health!)' -> '(Samurott lost 100% of its health!)'
const clean = (text) => (text || '').replace(/\*\*/g, '').replace(/\|\|[^|]*\|\|([^|]*)\|\|/g, '$1').split('\n').map((x) => x.replace(/^[|]+/, '').trim()).filter(Boolean);

const ON_PAGE = !(typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope);
function createEngine(post) {
  let live = null;

  function start(msg) {
    stop();
    OFF = new Set();
    const bs = newStream(msg);
    const streams = BattleStreams.getPlayerStreams(bs);
    // a replay feeds a finished battle's input log back in: same seed, same choices, the same battle again
    const replay = Array.isArray(msg.replay) ? msg.replay.filter((x) => /^>(start|player|p1|p2|forcetie|forcewin|forcelose|tiebreak|reseed) /.test(x + ' ')) : null;
    if (!replay) void new GameAI(streams.p2, bs, 'p2', msg.p2.team.filter((m) => m.tera).map((m) => speciesName(Dex.forFormat(msg.format), m.species, m.form)), msg.ai === 'smart').start();
    const client = new ClientBattle(gens);
    const fmt = new LogFormatter('p1', client);
    const me = {bs, streams, id: msg.id};
    live = me;
    const cmd = startCommand(msg);
    post({t: 'started', id: msg.id, p1: cmd.p1.map((s) => s.species), p2: cmd.p2.map((s) => s.species)});
    (async () => {
      for await (const chunk of streams.p1) {
        if (live !== me) return;
        const items = [];
        let request = null;
        for (const line of chunk.split('\n')) {
          if (line.startsWith('|request|')) {
            const req = JSON.parse(line.slice(9));
            if (replay) continue;
            if (req.teamPreview) void streams.p1.write('default'); // the games have no team preview: lead with the first Pokémon
            else request = req;
            continue;
          }
          if (!line.startsWith('|')) continue;
          // what the arena does: the page has the words for it
          if (line.startsWith('|arena|')) { items.push({k: 'arena', a: line.split('|').slice(2), kw: {}, text: [], snap: snapshot(client)}); continue; }
          const {args, kwArgs} = Protocol.parseBattleLine(line);
          const key = args[0];
          let text = [];
          try {
            text = key === 'turn' || kwArgs.from === 'arena' ? [] : clean(fmt.formatText(args, kwArgs));
          } catch (e) {
            text = [];
          }
          try {
            client.add(args, kwArgs);
          } catch (e) { /* keep going: the log is only for show */ }
          const kw = {};
          for (const k of ['from', 'of', 'miss', 'still', 'upkeep', 'notarget', 'spread', 'silent']) if (kwArgs[k] !== undefined) kw[k] = kwArgs[k] === true ? 1 : String(kwArgs[k]);
          items.push({k: key, a: args.slice(1), kw, text, snap: snapshot(client)});
          if (key === 'turn' && +args[1] > MAX_TURNS && !replay) void bs.write('>forcetie');
        }
        if (request) {
          try {
            client.update(Protocol.parseRequest(JSON.stringify(request)));
          } catch (e) { /* the request still reaches the page */ }
        }
        post(bs.battle && bs.battle.ended ? {t: 'log', id: me.id, items, request, end: hpLeft(bs.battle)} : {t: 'log', id: me.id, items, request});
      }
    })().catch((e) => post({t: 'error', id: me.id, msg: String(e && e.message || e)}));
    void streams.omniscient.write(replay ? replay.join('\n') : cmd.text);
  }

  function stop() {
    if (live) {
      const old = live;
      live = null;
      try {
        void old.bs.writeEnd();
      } catch (e) { /* already over */ }
    }
  }

  async function auto(msg) {
    OFF = new Set(msg.off || []);
    let wins = 0, ties = 0, turns = 0, koBy = {}, best = null;
    const koBy2 = {}, down1 = {}, down2 = {}; // knock-outs by the other side, and how often each Pokémon fainted
    const t0 = Date.now();
    for (let i = 0; i < msg.n; i++) {
      const bs = newStream(msg);
      const streams = BattleStreams.getPlayerStreams(bs);
      void new GameAI(streams.p1, bs, 'p1', [], (msg.ai1 || msg.ai) === 'smart').start();
      void new GameAI(streams.p2, bs, 'p2', msg.p2.team.filter((m) => m.tera).map((m) => speciesName(Dex.forFormat(msg.format), m.species, m.form)), msg.ai === 'smart').start();
      let winner = null, turn = 0, hitter = '', hitter2 = ''; // the Pokémon of each side that attacked last
      const cmd = startCommand(msg);
      const done = (async () => {
        for await (const chunk of streams.omniscient) {
          for (const line of chunk.split('\n')) {
            if (line.startsWith('|win|')) winner = line.slice(5);
            else if (line === '|tie') winner = '';
            else if (line.startsWith('|turn|')) {
              turn = +line.slice(6);
              if (turn > MAX_TURNS) void bs.write('>forcetie');
            } else if (/^\|move\|p1[ab]: /.test(line)) hitter = line.split('|')[2].slice(5);
            else if (/^\|move\|p2[ab]: /.test(line)) hitter2 = line.split('|')[2].slice(5);
            else if (/^\|faint\|p2[ab]: /.test(line)) { const n = line.slice(12); down2[n] = (down2[n] || 0) + 1; if (hitter) koBy[hitter] = (koBy[hitter] || 0) + 1; }
            else if (/^\|faint\|p1[ab]: /.test(line)) { const n = line.slice(12); down1[n] = (down1[n] || 0) + 1; if (hitter2) koBy2[hitter2] = (koBy2[hitter2] || 0) + 1; }
          }
          if (winner !== null) break;
        }
      })();
      void streams.omniscient.write(cmd.text);
      await done;
      // the battle worth watching again: a win with the most Pokémon and HP left, else the closest loss
      const b = bs.battle, hp = (s) => s.pokemon.reduce((a, p) => a + (p.fainted ? 0 : p.hp / p.maxhp), 0);
      if (b) {
        const won = winner === msg.p1.name, score = (won ? 1000 : 0) + 20 * (b.p1.pokemonLeft - b.p2.pokemonLeft) + 5 * (hp(b.p1) - hp(b.p2));
        if (!best || score > best.score) best = {score, win: won, left: b.p1.pokemonLeft, foeLeft: b.p2.pokemonLeft, turns: turn, log: b.inputLog.slice()};
      }
      if (winner === msg.p1.name) wins++;
      else if (!winner) ties++;
      turns += turn;
      if ((i + 1) % 5 === 0 || i + 1 === msg.n) post({t: 'progress', id: msg.id, done: i + 1, wins});
      // without a worker (inside Claude) the page runs the battles itself: let it draw between them
      if (ON_PAGE) await new Promise((r) => setTimeout(r, 0));
      if (live && live.stopAuto === msg.id) break;
    }
    post({t: 'autoDone', id: msg.id, n: msg.n, wins, ties, turns: turns / msg.n, koBy, koBy2, down1, down2, best, ms: Date.now() - t0});
  }

  return {
    handle(msg) {
      try {
        if (msg.t === 'start') start(msg);
        else if (msg.t === 'choose' && live && live.id === msg.id) void live.streams.p1.write(msg.choice);
        else if (msg.t === 'forfeit' && live && live.id === msg.id) void live.bs.write('>forcelose p1');
        else if (msg.t === 'stop') stop();
        else if (msg.t === 'auto') auto(msg).catch((e) => post({t: 'error', id: msg.id, msg: String(e && e.message || e)}));
      } catch (e) {
        post({t: 'error', id: msg.id, msg: String(e && e.message || e)});
      }
    },
  };
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  const engine = createEngine((m) => self.postMessage(m));
  self.onmessage = (e) => engine.handle(e.data);
  self.postMessage({t: 'ready'});
} else {
  self.PdxBattle = {create: (post) => createEngine(post), toID};
}
