/* ---------------- Battle Frontier, the fights: the rule of each hall ----------------
   One rule for both sides, in space and time, and something the player can do about it (the table in
   tools/battle/frontier-fights.md). What it looks like is in ground.js and hall-live.js; they read what is kept in F here.
   A hall may answer: init, step(F, dt), enter(F, u), ko(F, v, by), force (a factor on damage), quick (on speed), steer
   (where somebody would rather be, as a push), soak (damage before it is taken), crit, push, grip (how well feet hold),
   wall, lure (whom to go for). faSay(F, 'hall', who, key) says one of its sentences. */
const FA_HALL = (() => {
  const spot = (F, away = [], gap = 34) => { for (let k = 0; k < 24; k++) { const p = [30 + Math.random() * 135, F.h * (0.33 + Math.random() * 0.52)]; if (away.every(([x, y]) => Math.hypot(p[0] - x, p[1] - y) > gap)) return p; } return [30 + Math.random() * 135, F.h * (0.33 + Math.random() * 0.52)]; };
  const all = (F) => [...faOn(F, 0), ...faOn(F, 1)];
  // a push away from (or, negative, towards) a point, stronger the nearer it is
  const flee = (u, x, y, r, k = 1) => { const dx = u.x - x, dy = u.y - y, d = Math.hypot(dx, dy) || 1; return d > r ? null : [(dx / d) * k * (1.15 - d / r), (dy / d) * k * (1.15 - d / r)]; };
  const sum = (l) => l.reduce((a, x) => (x ? [a[0] + x[0], a[1] + x[1]] : a), [0, 0]);
  const sting = (F, u, part, ty, more) => faHurt(F, u, u.max * part, null, { m: { t: ty }, q: 1, hall: 1, ...more });
  return {
    normal: {}, // types do not count: faEff

    // the belt: on the floor, or on whoever took it
    fighting: {
      init: (F) => { F.belt = { x: 97, y: F.h * 0.54, on: null }; },
      step: (F) => {
        const b = F.belt;
        if (b.on) { if (b.on.hp > 0 && b.on.where === 'field') { b.x = b.on.x; b.y = b.on.y; return; } b.on = null; }
        if (!F.open) return;
        for (const u of all(F)) if (Math.hypot(u.x - b.x, u.y - b.y) < u.r + 7 && !u.hid) { b.on = u; faSay(F, 'hall', u, 'belt'); break; }
      },
      ko: (F, v, by) => { if (F.belt.on === v) { F.belt.on = null; if (by && by.hp > 0 && by.side !== v.side && by.where === 'field') { F.belt.on = by; faSay(F, 'hall', by, 'cheer'); } } },
      force: (F, u) => (F.belt.on === u ? (u.t.includes(2) ? 1.42 : 1.3) : 1),
      lure: (F, u, v) => (F.belt.on === v ? 0.45 : 0),
      steer: (F, u) => (F.belt.on || !F.open ? null : flee(u, F.belt.x, F.belt.y, 90, -1.5)),
    },

    // the wind: 1 blows up the field, with the player's side, -1 down
    flying: {
      init: (F) => { F.wind = 0; F.windTo = Math.random() < 0.5 ? 1 : -1; F.windAt = 8; },
      step: (F, dt) => {
        if (F.t > F.windAt) { F.windTo = -F.windTo; F.windAt = F.t + 7.5; faSay(F, 'hall', null, F.windTo > 0 ? 'p1' : 'p2'); }
        F.wind += (F.windTo - F.wind) * Math.min(1, dt * 1.4);
        for (const u of all(F)) if (!u.t.includes(3) && !u.vol.root) u.y -= F.wind * 8 * dt;
      },
      quick: (F, u) => 1 + 0.27 * (u.t.includes(3) ? Math.abs(F.wind) : u.side ? -F.wind : F.wind),
    },

    // pools that well up and stay
    poison: {
      init: (F) => { F.pools = []; F.poolAt = 1.4; },
      step: (F, dt) => {
        const add = (x, y, max) => { F.pools.push({ x, y, r: 2, max, n: Math.random() * 9 }); if (F.pools.length > 9) F.pools[0].dry = 1; };
        if (F.t > F.poolAt && F.open) { F.poolAt = F.t + 4.4; const p = spot(F, F.pools.map((q) => [q.x, q.y]), 36); add(p[0], p[1], 15 + Math.random() * 7); }
        for (const p of F.pools) p.r += (p.dry ? -9 : (p.max - p.r) * 1.5) * dt;
        F.pools = F.pools.filter((p) => p.r > 1);
        for (const u of all(F)) {
          const at = !faAir(F, u) && F.pools.some((p) => Math.hypot(u.x - p.x, (u.y - p.y) * 1.45) < p.r);
          u.slime = at ? (u.slime || 0) + dt : 0;
          if (u.slime > 0.3 && !u.t.includes(4) && !u.st && !faHealthy(F, u, 'psn', null)) { faAil(F, u, 'psn', null); faSay(F, 'hall', u, 'step'); }
          if (at && u.t.includes(4)) { u.bath = (u.bath || 0) + dt; if (u.bath > 1) { u.bath = 0; faHeal(F, u, u.max / 26, 2); } }
        }
      },
      ko: (F, v) => { F.pools.push({ x: v.x, y: v.y, r: 3, max: 17, n: Math.random() * 9 }); },
      steer: (F, u) => (faAir(F, u) || u.t.includes(9) ? null : u.t.includes(4) ? (u.hp < u.max * 0.7 && F.pools.length ? (() => { const p = F.pools.reduce((a, q) => (Math.hypot(q.x - u.x, q.y - u.y) < Math.hypot(a.x - u.x, a.y - u.y) ? q : a)); return flee(u, p.x, p.y, 80, -0.6); })() : null) : sum(F.pools.map((p) => flee(u, p.x, p.y, p.r + 13, 1.5)))),
    },

    // the funnel: opens where the crowd is
    ground: {
      init: (F) => { F.pit = null; F.pitAt = 3; },
      step: (F, dt) => {
        if (!F.pit) {
          if (F.t < F.pitAt || !F.open) return;
          const l = all(F); if (!l.length) return;
          F.pit = { x: faClamp(l.reduce((a, u) => a + u.x, 0) / l.length + (Math.random() - 0.5) * 46, 46, 149), y: faClamp(l.reduce((a, u) => a + u.y, 0) / l.length + (Math.random() - 0.5) * 40, F.h * 0.38, F.h * 0.8), t: 0, r: 40 };
          faSay(F, 'hall', null, 'crack');
          return;
        }
        const p = F.pit; p.t += dt;
        p.k = p.t < 1.3 ? p.t / 1.3 * 0.35 : p.t < 7 ? Math.min(1, (p.t - 1.3) * 1.6 + 0.35) : Math.max(0, 1 - (p.t - 7) / 0.9);
        if (p.t > 7.9) { F.pit = null; F.pitAt = F.t + 1.6; return; }
        if (p.t < 1.3) return;
        for (const u of all(F)) {
          if (faAir(F, u) || u.t.includes(5)) continue;
          const dx = p.x - u.x, dy = p.y - u.y, d = Math.hypot(dx, dy * 1.3) || 1;
          if (d > p.r) continue;
          const k = p.k * (1.15 - d / p.r) * 24;
          u.x += (dx / d) * k * dt; u.y += (dy / d) * k * dt;
          if (d < 13) { u.sunk = (u.sunk || 0) + dt; if (u.sunk > 0.9) { u.sunk = 0; sting(F, u, 1 / 18, 5); if (!p.said) { p.said = 1; faSay(F, 'hall', u, 'sink'); } } }
        }
      },
      quick: (F, u) => { const p = F.pit; return p && p.t > 1.3 && !faAir(F, u) && !u.t.includes(5) && Math.hypot(p.x - u.x, (p.y - u.y) * 1.3) < p.r ? 0.62 : 1; },
      steer: (F, u) => (F.pit && F.pit.t > 0.4 && !faAir(F, u) && !u.t.includes(5) ? flee(u, F.pit.x, F.pit.y, F.pit.r + 8, 1.7) : null),
    },

    // boulders: first a shadow, then a wall
    rock: {
      init: (F) => { F.rocks = []; F.rockAt = 2.4; },
      step: (F, dt) => {
        if (F.t > F.rockAt && F.open) {
          F.rockAt = F.t + 3.7;
          const l = all(F), u = l[Math.floor(Math.random() * l.length)];
          if (u) { const p = { x: faClamp(u.x + (Math.random() - 0.5) * 30, 26, 169), y: faClamp(u.y + (Math.random() - 0.5) * 24, F.h * 0.32, F.h * 0.86), r: 12, fall: 1.25, hp: 3, n: Math.floor(Math.random() * 1e6) }; F.rocks.push(p); }
          const up = F.rocks.filter((r) => !(r.fall > 0) && !r.gone); if (up.length > 4) faCrack(F, up[0], 9);
        }
        for (const r of F.rocks) {
          if (r.gone) { r.gone -= dt; continue; }
          if (!(r.fall > 0)) continue;
          r.fall -= dt;
          if (r.fall > 0) continue;
          r.fall = 0; faSay(F, 'rock', null, r);
          for (const u of all(F)) { const d = Math.hypot(u.x - r.x, u.y - r.y); if (d > r.r + u.r * 0.7) continue; const a = Math.atan2(u.y - r.y, u.x - r.x); if (!u.t.includes(6)) sting(F, u, 1 / 7, 6, { q: 0 }); u.vx += Math.cos(a) * 60; u.vy += Math.sin(a) * 60; }
        }
        F.rocks = F.rocks.filter((r) => r.gone === undefined || r.gone > 0);
      },
      steer: (F, u) => sum(F.rocks.filter((r) => r.fall > 0 && r.fall < 0.85 && !u.t.includes(6)).map((r) => flee(u, r.x, r.y, r.r + 16, 1.6))),
    },

    // the swarm goes for whoever was hit last
    bug: {
      init: (F) => { F.swarm = { x: 97, y: F.h * 0.28, on: null, since: 0, bite: 0, calm: 1.5 }; },
      step: (F, dt) => {
        const s = F.swarm; s.since += dt; s.calm -= dt;
        for (const e of F.ev) if (e.k === 'hurt' && e.x.by && e.x.m && !e.seen) {
          e.seen = 1;
          // fire sends it off for a while
          if (e.x.ty === 10 && Math.hypot(e.u.x - s.x, e.u.y - s.y) < 34) { s.on = null; s.calm = 4; faSay(F, 'hall', null, 'scatter'); }
          else if (s.calm <= 0 && !e.u.t.includes(7) && e.u.hp > 0 && (!s.on || s.since > 3) && e.u !== s.on) { s.on = e.u; s.since = 0; }
        }
        const v = s.on;
        if (v && (v.hp <= 0 || v.where !== 'field')) { s.on = null; const l = all(F).filter((u) => !u.t.includes(7)); if (s.calm <= 0 && l.length) { s.on = l.sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0]; s.since = 0; } }
        const gx = s.on ? s.on.x : 97 + Math.cos(F.t * 0.8) * 60, gy = s.on ? s.on.y - 8 : F.h * 0.3 + Math.sin(F.t * 1.1) * 14, d = Math.hypot(gx - s.x, gy - s.y) || 1, V = s.calm > 0 ? 60 : 38;
        s.x += ((gx - s.x) / d) * Math.min(d, V * dt); s.y += ((gy - s.y) / d) * Math.min(d, V * dt);
        s.bite += dt;
        if (s.bite > 0.55 && s.calm <= 0) { s.bite = 0; let hit = 0; for (const u of all(F)) if (!u.t.includes(7) && Math.hypot(u.x - s.x, u.y - 8 - s.y) < 15) { sting(F, u, 1 / 30, 7); hit = 1; if (u === s.on && !u.stung) { u.stung = 1; faSay(F, 'hall', u, 'swarm'); } } if (hit) faSay(F, 'bite', null, s); }
      },
      steer: (F, u) => (F.swarm.on === u ? flee(u, F.swarm.x, F.swarm.y, 40, 0.8) : !u.t.includes(7) && F.swarm.calm <= 0 ? flee(u, F.swarm.x, F.swarm.y, 24, 0.7) : null),
    },

    // the fallen haunt whoever brought them down
    ghost: {
      init: (F) => { F.haunt = []; },
      ko: (F, v, by) => { if (by && by.side !== v.side && by.hp > 0 && !by.t.includes(8) && by.where === 'field') { F.haunt.push({ v, on: by, x: v.x, y: v.y, t: 9.5, tick: 0, dir: 0 }); faSay(F, 'hall', v, 'grudge'); } },
      step: (F, dt) => {
        for (const g of F.haunt) {
          g.t -= dt; g.tick += dt;
          const u = g.on;
          if (u.hp <= 0 || u.where !== 'field') { g.t = Math.min(g.t, 0.8); continue; }
          const dx = u.x - g.x, dy = u.y - 5 - g.y, d = Math.hypot(dx, dy) || 1; g.dir = (Math.round((Math.atan2(dx, dy) / Math.PI) * 4) + 8) % 8;
          if (d > 15) { const q = Math.min(1, ((46 * dt) / d)); g.x += dx * q; g.y += dy * q; }
          if (d < 26 && g.tick > 1 && g.t > 0.8) { g.tick = 0; sting(F, u, 1 / 27, 8); }
        }
        F.haunt = F.haunt.filter((g) => g.t > 0);
      },
      quick: (F, u) => (F.haunt.some((g) => g.on === u) ? 0.86 : 1),
    },

    // everybody wears armour when they come in; the bench rivets a new one
    steel: {
      enter: (F, u) => { if (u.arm > 0 || (u.armed && F.t - u.back > 90) || (u.armed && (u.rested || 0) < 4)) return; u.armed = 1; u.arm = u.armMax = u.max * (u.t.includes(9) ? 0.32 : 0.22); faSay(F, 'hall', u, 'plate'); },
      step: (F, dt) => { for (const u of F.units) u.rested = u.where === 'bench' ? (u.rested || 0) + dt : u.where === 'ball' ? u.rested : 0; },
      soak: (F, v, d, info) => { if (!(v.arm > 0) || !info.m || info.q) return d; const n = Math.min(v.arm, d); v.arm -= n; faSay(F, 'plate', v, v.arm > 0 ? 0 : 1); if (v.arm <= 0) v.arm = 0; return d - n; },
    },

    // walls of fire: a crack glows, then it burns and cuts the field in two
    fire: {
      init: (F) => { F.wall = null; F.wallAt = 2.6; F.wallN = 0; },
      step: (F, dt) => {
        if (!F.wall) {
          if (F.t < F.wallAt || !F.open) return;
          const n = F.wallN++, how = n % 4, y = F.h * (0.5 + Math.random() * 0.08);
          F.wall = { x: how === 1 ? 97 : 97 + (Math.random() - 0.5) * 36, y: how === 1 ? F.h * 0.54 : y, a: [1.57, 0, 0.72, -0.72][how] + (Math.random() - 0.5) * 0.12, t: 0 };
          faSay(F, 'hall', null, n ? '' : 'glow');
          return;
        }
        const w = F.wall; w.t += dt; w.on = w.t > 1.5 && w.t < 6;
        if (w.t > 6.5) { F.wall = null; F.wallAt = F.t + 2.3; return; }
        if (!w.on) return;
        for (const u of all(F)) {
          const s = -(u.x - w.x) * Math.sin(w.a) + (u.y - w.y) * Math.cos(w.a);
          u.scorch = Math.max(0, (u.scorch || 0) - dt);
          if (Math.abs(s) > 7 + u.r * 0.25 || u.t.includes(10) || u.scorch > 0) continue;
          u.scorch = 0.55; sting(F, u, 1 / 13, 10, { q: 0 });
          const k = Math.sign(s) || 1; u.vx += -Math.sin(w.a) * k * 46; u.vy += Math.cos(w.a) * k * 46;
          if (Math.random() < 0.4 && !u.st) { faAil(F, u, 'brn', null); if (!F.hot) { F.hot = 1; faSay(F, 'hall', u, 'hot'); } }
        }
      },
      steer: (F, u) => { const w = F.wall; if (!w || u.t.includes(10) || w.t < 0.3) return null; const s = -(u.x - w.x) * Math.sin(w.a) + (u.y - w.y) * Math.cos(w.a), r = 24; if (Math.abs(s) > r) return null; const k = (Math.sign(s) || 1) * (1.2 - Math.abs(s) / r) * 2.6; return [-Math.sin(w.a) * k, Math.cos(w.a) * k]; },
    },

    // the tide, in five steps, with two islands
    water: {
      init: (F) => { F.level = 0; F.pads = [[48, F.h * 0.42, 25], [147, F.h * 0.6, 25]]; F.drip = 0; F.stage = 0; },
      step: (F, dt) => {
        const n = Math.floor(F.t / 5) % 8, to = n > 5 ? 0 : n;
        if (to !== F.stage) { F.stage = to; faSay(F, 'hall', null, to); }
        F.level += (to - F.level) * Math.min(1, dt * 1.6); if (F.level < 0.03) F.level = 0;
        F.drip += dt;
        if (F.drip > 1) { F.drip = 0; if (F.level > 3.4) for (const u of all(F)) if (faWet(F, u)) sting(F, u, F.level > 4.4 ? 1 / 17 : 1 / 28, 11); }
      },
      force: (F, u, m, v, ty) => (F.level > 1 ? (ty === 11 ? 1.2 : ty === 10 ? 0.75 : 1) : 1),
      quick: (F, u) => (F.level > 1 ? (u.t.includes(11) ? 1.22 : faWet(F, u) ? 0.66 : 1) : 1),
      steer: (F, u) => { if (F.level < 3 || !faWet(F, u)) return null; const p = F.pads.slice().sort((a, b) => Math.hypot(u.x - a[0], u.y - a[1]) - Math.hypot(u.x - b[0], u.y - b[1]))[0], d = Math.hypot(p[0] - u.x, p[1] - u.y) || 1; return [((p[0] - u.x) / d) * 1.3, ((p[1] - u.y) / d) * 1.3]; },
    },

    // flowers: whoever gets there first
    grass: {
      init: (F) => { F.flowers = []; F.flowerAt = 1; },
      step: (F, dt) => {
        if (F.t > F.flowerAt && F.open && F.t < 40) { F.flowerAt = F.t + 3.6; if (F.flowers.length < 4) { const p = spot(F, F.flowers.map((q) => [q.x, q.y]), 40); F.flowers.push({ x: p[0], y: p[1], t: 0, n: Math.floor(Math.random() * 1e6) }); } }
        if (F.t > 40 && !F.dry) { F.dry = 1; faSay(F, 'hall', null, 'wither'); }
        for (const f of F.flowers) {
          f.t += dt * (F.dry ? -1.4 : 1);
          if (f.t < 1.6 || F.dry) continue;
          const u = all(F).find((q) => q.hp < q.max && Math.hypot(q.x - f.x, q.y - f.y) < q.r + 5);
          if (u) { f.t = -9; faHeal(F, u, u.max * (u.t.includes(12) ? 0.2 : 0.14)); u.st = ''; faSay(F, 'pick', u, f); }
        }
        F.flowers = F.flowers.filter((f) => f.t > 0);
      },
      steer: (F, u) => { if (u.hp > u.max * 0.86) return null; let best = null, d = 105; for (const f of F.flowers) { const q = Math.hypot(f.x - u.x, f.y - u.y); if (f.t > 1 && q < d) { d = q; best = f; } } return best ? [((best.x - u.x) / (d || 1)) * (0.7 + (1 - u.hp / u.max) * 1.2), ((best.y - u.y) / (d || 1)) * (0.7 + (1 - u.hp / u.max) * 1.2)] : null; },
    },

    // hot potato
    electric: {
      init: (F) => { F.spark = { on: null, t: 0, x: 97, y: F.h * 0.5, wait: 2.6 }; },
      step: (F, dt) => {
        const s = F.spark, near = () => all(F).filter((u) => !u.hid).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
        if (!F.open) return;
        if (!s.on) { s.wait -= dt; if (s.wait > 0) return; const u = near(); if (u) { s.on = u; s.t = 6; s.keep = 0.5; faSay(F, 'hall', u, 'spark'); } return; }
        // it does not like to be left alone
        if (s.on.hp <= 0 || s.on.where !== 'field') { const u = near(); if (u) { s.on = u; s.t = Math.max(s.t, 1.6); s.keep = 0.5; faSay(F, 'jump', u); } else { s.on = null; s.wait = 1; } return; }
        const u = s.on; s.x = u.x; s.y = u.y; s.t -= dt; s.keep -= dt;
        if (s.keep <= 0) { const v = faOn(F, 1 - u.side).find((w) => !w.hid && faDist(u, w) < u.r + w.r + 9); if (v) { s.on = v; s.t = Math.max(s.t, 1.5); s.keep = 0.7; faSay(F, 'jump', v); return; } }
        if (s.t > 0) return;
        faSay(F, 'zap', u); s.on = null; s.wait = 3.2; s.x = 97; s.y = F.h * 0.5;
        const home = u.t.includes(13);
        for (const w of all(F)) { const d = w === u ? 0 : faDist(u, w); if (d > 30 || w.t.includes(13) || (home && w.side === u.side)) continue; sting(F, w, w === u ? 1 / 4.6 : 1 / 9, 13, { q: 0 }); if (w === u) faAil(F, w, 'par', null); }
      },
      quick: (F, u) => (F.spark.on === u ? (u.t.includes(13) ? 1.35 : 1.12) : 1),
      steer: (F, u) => {
        const s = F.spark.on; if (!s) return null;
        if (s === u) { if (u.t.includes(13)) return null; const v = faNear(F, u); if (!v) return null; const d = faDist(u, v) || 1, k = F.spark.t < 3.5 ? 2.2 : 1.2; return [((v.x - u.x) / d) * k, ((v.y - u.y) / d) * k]; }
        return s.side !== u.side && !u.t.includes(13) ? flee(u, s.x, s.y, 46, 1.3) : null;
      },
    },

    // the clock runs backwards for a while: slow is fast
    psychic: {
      wild: 1,
      init: (F) => { F.turned = 0; F.turnAt = 5; },
      step: (F) => { if (F.t > F.turnAt) { F.turned = F.turned ? 0 : 1; F.turnAt = F.t + 8.5; for (const u of F.units) u.qAt = -9; faSay(F, 'hall', null, F.turned ? 'back' : 'on'); } },
    },

    // slippery
    ice: {
      grip: (F, u) => (u.t.includes(15) || faAir(F, u) ? 7 : 1.15),
      push: 1.6,
      wall: (F, u) => { const v = Math.hypot(u.vx, u.vy); if (v < 52 || u.t.includes(15) || F.t - (u.bump || -9) < 0.6) return; u.bump = F.t; sting(F, u, faClamp(v / 1500, 0.03, 0.08), 15, { q: 0 }); u.stun = Math.max(u.stun, 0.35); faSay(F, 'hall', u, 'crash'); },
    },

    // it wakes up, eye by eye
    dragon: {
      init: (F) => { F.eyes = 0; },
      step: (F) => { const n = Math.min(6, Math.floor(F.t / 6.5)); if (n > F.eyes) { F.eyes = n; faSay(F, 'hall', null, n); } },
      force: (F) => 1 + 0.12 * F.eyes,
    },

    // whoever does not see it coming is hit hard
    dark: {
      crit: (F, u, v) => { if (v.t.includes(17)) return false; const a = (v.dir * Math.PI) / 4, d = faDist(u, v) || 1; return (Math.sin(a) * (u.x - v.x) + Math.cos(a) * (u.y - v.y)) / d < -0.25; },
      lure: (F, u, v) => (v.target && v.target !== u ? 0.25 : 0),
    },

    // three stars, each for whoever needs it most on the side that is behind
    fairy: {
      init: (F) => { F.stars = 3; F.starAt = 4; F.star = null; },
      step: (F, dt) => {
        if (F.star) { F.star.t -= dt; const u = F.star.on; if (F.star.t <= 0) { F.star = null; if (u.hp > 0 && u.where === 'field') { faHeal(F, u, u.max * 0.36); u.st = ''; faBoost(F, u, { atk: 1, spa: 1 }, u); faSay(F, 'hall', u, 'wish'); } } return; }
        if (!F.stars || F.t < F.starAt) return;
        F.starAt = F.t + 0.5;
        const k = [0, 1].map((s) => { const l = F.units.filter((u) => u.side === s); return l.reduce((a, u) => a + u.hp / u.max, 0) / l.length; }), low = k[0] < k[1] ? 0 : 1;
        if (Math.abs(k[0] - k[1]) < 0.16) return;
        const u = faFriend(F, faOn(F, low)[0] || {}, (q) => -q.hp / q.max, 1);
        if (!faOn(F, low).length || !u || u.hp > u.max * 0.5) return;
        F.stars--; F.starAt = F.t + 6; F.star = { on: u, t: 0.75 };
      },
    },
  };
})();
// standing in the water without wanting to
const faWet = (F, u) => F.level > 0 && !faAir(F, u) && !u.t.includes(11) && !F.pads.some(([x, y, r]) => Math.hypot(u.x - x, (u.y - y) * 1.5) < r);
function faCrack(F, r, n) { if (r.gone !== undefined) return; r.hp -= n; if (r.hp <= 0) { r.gone = 0.5; r.fall = 1e9; faSay(F, 'crumble', null, r); } else faSay(F, 'chip', null, r); }
