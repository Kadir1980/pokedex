// Battle engine for the Pokédex app: Pokémon Showdown's simulator (via the pkmn/ps packages, MIT)
// plus an opponent that picks its moves the way the main-series games' trainers do.
// Runs in a Web Worker; without one (old browsers, sandboxes) it exposes self.PdxBattle for the page.
import {BattleStreams, Dex, Teams, toID} from '@pkmn/sim';
import {Generations} from '@pkmn/data';
import {Battle as ClientBattle} from '@pkmn/client';
import {Protocol} from '@pkmn/protocol';
import {LogFormatter} from '@pkmn/view';

// every Pokémon, move and item the engine knows, also those from other generations: a Gen 5 team can fight Red
const gens = new Generations(Dex, (d) => !!d.exists && !(d.kind === 'Ability' && d.id === 'noability'));
const MAX_TURNS = 300;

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
  const eff = dex.getEffectiveness(move, foe);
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

// Trainers in the games score every move: useless ones are dropped (basic), the hardest hit and
// knock-outs are preferred (strong), a few setups and status moves get a bonus when they make sense
// (expert). They only switch when a Pokémon faints, and then send the next one in team order.
class GameAI extends BattleStreams.BattlePlayer {
  constructor(stream, battleStream, slot, teraAces) {
    super(stream);
    this.bs = battleStream;
    this.slot = slot;
    this.teraAces = new Set(teraAces || []); // Pokémon that carry a Tera Type in the game's data
  }

  receiveError() {
    this.choose('default');
  }

  receiveRequest(req) {
    if (req.wait) return;
    let choice = 'default';
    try {
      if (req.forceSwitch) choice = this.nextIn(req);
      else if (req.active && !req.teamPreview) choice = this.pickMove(req);
    } catch (e) {
      choice = 'default'; // never stall a battle over a scoring problem
    }
    this.choose(choice);
  }

  nextIn(req) {
    const k = req.side.pokemon.findIndex((p) => !p.active && !p.condition.endsWith(' fnt'));
    return k >= 0 ? `switch ${k + 1}` : 'pass';
  }

  pickMove(req) {
    const battle = this.bs.battle, me = battle[this.slot].active[0], foe = battle[this.slot === 'p1' ? 'p2' : 'p1'].active[0];
    const opts = req.active[0].moves.map((m, i) => ({n: i + 1, m, mv: battle.dex.moves.get(m.id)}))
      .filter((o) => !o.m.disabled && (o.m.pp === undefined || o.m.pp > 0));
    if (!opts.length || !me || !foe) return 'move 1';
    for (const o of opts) o.dmg = estimate(battle, me, foe, o.mv) * (o.mv.accuracy === true ? 1 : o.mv.accuracy / 100);
    const best = Math.max(...opts.map((o) => o.dmg));
    const hp = me.hp / me.maxhp;
    for (const o of opts) {
      const mv = o.mv;
      let s = 100 + Math.random() * 0.6;
      if (mv.category !== 'Status') {
        if (o.dmg <= 0) s -= 10;
        else {
          if (o.dmg >= foe.hp) s += mv.priority > 0 ? 6 : 4;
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
        } else if (mv.volatileStatus === 'confusion') {
          s += foe.volatiles.confusion || immune ? -10 : 0;
        } else if (mv.boosts && mv.target === 'self') {
          const maxed = Object.keys(mv.boosts).every((k) => me.boosts[k] >= 6);
          s += maxed ? -10 : hp > 0.7 && me.activeTurns <= 1 ? 1 : -1;
        } else if (mv.heal || mv.flags.heal) {
          s += me.hp >= me.maxhp ? -10 : hp < 0.5 ? 3 : -1;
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

/* ---------------- what the page sees ---------------- */

const VOLS = ['substitute', 'confusion', 'dynamax', 'leechseed', 'taunt', 'encore', 'perishsong', 'yawn', 'curse', 'attract'];
const mon = (p) => p && {
  species: p.speciesForme, name: p.name, level: p.level, hp: p.hp, maxhp: p.maxhp, status: p.status || '', fainted: !!p.fainted,
  boosts: {...p.boosts}, types: p.types, ability: p.ability || '', item: p.item || '', moves: p.moveSlots.map((m) => m.id), tera: p.terastallized || '',
  vol: Object.keys(p.volatiles || {}).filter((k) => VOLS.includes(k)),
};
const side = (s) => ({name: s.name, active: mon(s.active[0]), team: s.team.map(mon), total: s.totalPokemon});
const snapshot = (b) => ({turn: b.turn, weather: b.field.weather || '', p1: side(b.p1), p2: side(b.p2)});
// '(Samurott lost ||−260/260||100%|| of its health!)' -> '(Samurott lost 100% of its health!)'
const clean = (text) => (text || '').replace(/\*\*/g, '').replace(/\|\|[^|]*\|\|([^|]*)\|\|/g, '$1').split('\n').map((x) => x.replace(/^[|]+/, '').trim()).filter(Boolean);

function createEngine(post) {
  let live = null;

  function start(msg) {
    stop();
    const bs = new BattleStreams.BattleStream();
    const streams = BattleStreams.getPlayerStreams(bs);
    // a replay feeds a finished battle's input log back in: same seed, same choices, the same battle again
    const replay = Array.isArray(msg.replay) ? msg.replay.filter((x) => /^>(start|player|p1|p2|forcetie|forcewin|forcelose|tiebreak|reseed) /.test(x + ' ')) : null;
    if (!replay) void new GameAI(streams.p2, bs, 'p2', msg.p2.team.filter((m) => m.tera).map((m) => speciesName(Dex.forFormat(msg.format), m.species, m.form))).start();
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
          const {args, kwArgs} = Protocol.parseBattleLine(line);
          const key = args[0];
          let text = [];
          try {
            text = key === 'turn' ? [] : clean(fmt.formatText(args, kwArgs));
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
        post({t: 'log', id: me.id, items, request});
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
    let wins = 0, ties = 0, turns = 0, koBy = {}, best = null;
    const koBy2 = {}, down1 = {}, down2 = {}; // knock-outs by the other side, and how often each Pokémon fainted
    const t0 = Date.now();
    for (let i = 0; i < msg.n; i++) {
      const bs = new BattleStreams.BattleStream();
      const streams = BattleStreams.getPlayerStreams(bs);
      void new GameAI(streams.p1, bs, 'p1').start();
      void new GameAI(streams.p2, bs, 'p2', msg.p2.team.filter((m) => m.tera).map((m) => speciesName(Dex.forFormat(msg.format), m.species, m.form))).start();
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
            } else if (line.startsWith('|move|p1a: ')) hitter = line.split('|')[2].slice(5);
            else if (line.startsWith('|move|p2a: ')) hitter2 = line.split('|')[2].slice(5);
            else if (line.startsWith('|faint|p2a: ')) { const n = line.slice(12); down2[n] = (down2[n] || 0) + 1; if (hitter) koBy[hitter] = (koBy[hitter] || 0) + 1; }
            else if (line.startsWith('|faint|p1a: ')) { const n = line.slice(12); down1[n] = (down1[n] || 0) + 1; if (hitter2) koBy2[hitter2] = (koBy2[hitter2] || 0) + 1; }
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
