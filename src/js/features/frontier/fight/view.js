/* ---------------- Battle Frontier, the fights: the picture ----------------
   One canvas: the ground (a small picture, see ground.js and hall-live.js), everybody sorted by their feet, what flies, the
   air. The camera follows them, and goes in when somebody has a big move coming: then everything else is dark and slow.
   faOpenView() makes the picture A for a fight, faFrame() draws one frame; screen.js runs them and holds the buttons.
   The rules are in rules.js and never ask what anything looks like. */
const FA_BARH = 104; // height of the bar with your team below the field, in CSS pixels
const FA_IMGS = new Map(); // on their way
const faImage = (src) => { if (!FA_IMGS.has(src)) FA_IMGS.set(src, new Promise((ok) => { const i = new Image(), done = (x) => { FA_IMGS.delete(src); ok(x); }; i.onload = () => done(i); i.onerror = () => done(null); i.src = vq(src); })); return FA_IMGS.get(src); };
// the sheet of a Pokémon, in its shiny colours if it is one
const FA_SHEETS = new Map();
async function faSheetOf(pid, shiny) {
  const id = faSheet(pid), key = `${id}.${shiny ? 1 : 0}`;
  if (!id) return null;
  if (FA_SHEETS.has(key)) return FA_SHEETS.get(key);
  const im = await faImage(`img/walk/${id}.webp`), map = shiny && FA_WALK.shiny[id];
  let out = im;
  if (!im) return null; // no connection: the small icon fights this time
  if (map) {
    const to = new Map(map.split(' ').map((x) => { const [a, b] = x.split('>'); return [parseInt(a, 16), parseInt(b, 16)]; })), cv = frCanvas(im.width, im.height), g = cv.getContext('2d');
    g.drawImage(im, 0, 0);
    const D = g.getImageData(0, 0, im.width, im.height), d = D.data;
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const c = to.get((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); if (c != null) { d[i] = c >> 16; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; } }
    g.putImageData(D, 0, 0);
    out = cv;
  }
  FA_SHEETS.set(key, out);
  if (FA_SHEETS.size > 40) FA_SHEETS.delete(FA_SHEETS.keys().next().value);
  return out;
}
// on the page before a fight: fetch what it will need, so that it starts at once
const faWarm = (run, foes) => faNeed().then(() => Promise.all([...frAlive(run), ...foes].map((m) => faSheetOf(m.pid, m.shiny)))).catch(() => {});
// everything a fight needs to be drawn: the sheets of both teams, and the small icons for those without one
const faLoadSheets = (F) => Promise.all([...F.units.map(async (u) => { u.im = await faSheetOf(u.pid, u.shiny); if (u.mega) await faSheetOf(u.mega.pid, u.shiny); }), new Promise((ok) => { if (frIcons(ok)) ok(); })]);

/* ---- setting it up ---- */
function faOpenView(v, F, run) {
  const A = { v, F, s: 0, pace: 1, cam: { x: 97, y: F.h / 2, z: 1 }, shake: 0, parts: [], pops: [], cheer: 0, at: {}, glow: null, calm: !motionOK(), stop: 0, dark: 0, seen: -9, W: 390, Hh: 700, S: 2, D: 2, H: F.h, h: F.h + 24, top: Math.round(F.h * 0.145), armed: '', drag: null, phase: 'start' };
  A.low = frCanvas(FA_W, A.h); A.lg = A.low.getContext('2d'); A.up = frCanvas(FA_W, A.h); A.ug = A.up.getContext('2d');
  A.cut = frCanvas(128, 128); A.cg = A.cut.getContext('2d', { willReadFrequently: true });
  A.belt = frCanvas(22, 11);
  { const g = A.belt.getContext('2d'), px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; px(0, 3, 22, 5, '#5A2A18'); px(0, 3, 22, 1, '#8E4A2A'); px(2, 4, 3, 3, '#F0D076'); px(17, 4, 3, 3, '#F0D076'); px(6, 0, 10, 11, '#8A6420'); px(7, 0, 8, 10, '#F0D076'); px(7, 0, 8, 2, '#FFF6D0'); px(9, 3, 4, 4, '#D8352B'); px(9, 3, 2, 2, '#FF9A8A'); }
  const M = run.map.mood, hall = frKindNow(run) === 'boss' ? frHallOf(frBoss(frRegion(run.r), frFoeNow(run).b)) : '';
  A.hall = hall;
  if (hall) {
    const P = faPen(A.h, hall.length * 977 + hall.charCodeAt(0));
    P.H = A.H; P.top = A.top;
    FA_FLOORS[hall](P);
    A.P = P; A.base = P.cv; A.L = FA_LIVE[hall];
  } else {
    const W = faLand2(run, A.h), inside = (o) => o.y > A.H * 0.2 && o.y < A.H * 0.95 && o.x > 14 && o.x < 181;
    // tall grass stands between them; trees at the lower edge in front of them, everything else behind
    W.back = W.things.filter((o) => !inside(o) && o.y < A.H * 0.86); W.mid = W.things.filter(inside); W.front = W.things.filter((o) => !inside(o) && o.y >= A.H * 0.86);
    const hour = run.sign === 'blood' ? ['#8E1220', 0.42, 0.9] : frIsDark() && FR_HOURS[M.hour][2] < 0.6 ? FR_HOURS.night : FR_HOURS[M.hour];
    A.land = W; A.base = W.cv; A.L = FA_LIVE.land; A.hour = hour;
    A.air = frAirs(A.ug, FA_W, W.L, M.sky, hour[2], M.sky === 'mist' ? frPuffs(W.land, hour[2] >= 0.6) : null);
  }
  A.sx = (x) => (x - A.cam.x) * A.k + A.W / 2;
  A.sy = (y) => (y - A.cam.y) * A.k + A.Hh / 2;
  A.wx = (X) => (X - A.W / 2) / A.k + A.cam.x;
  A.wy = (Y) => (Y - A.Hh / 2) / A.k + A.cam.y;
  return A;
}
// how high a field is in this window, in units
const faHeight = (W, H) => Math.max(236, Math.min(400, Math.round((H - FA_BARH) / (W / FA_W))));
function faSize(A, el) {
  const W = el.clientWidth || 390, H = el.clientHeight || 700, D = Math.max(1, Math.min(3, window.devicePixelRatio || 1) * (A.fine || 1));
  // on a wide window the field stays as wide as a phone and stands in the middle
  A.vw = W; A.W = W; A.Hh = H - FA_BARH; A.S = Math.max(Math.min(W, 560) / FA_W, A.Hh / A.H); if (W > 620) A.S = A.Hh / A.H; A.D = D; A.k = A.S * A.cam.z;
  if (A.cv.width !== Math.round(W * D) || A.cv.height !== Math.round(A.Hh * D)) { A.cv.width = Math.round(W * D); A.cv.height = Math.round(A.Hh * D); }
}

/* ---- the camera ---- */
function faCam(A, dt) {
  const F = A.F, l = F.units.filter((u) => u.hp > 0 && (u.where === 'field' || u.where === 'ball'));
  let z = 1, x = 97, y = A.H * 0.5, fast = 1.6;
  const b = F.big;
  if (A.calm) { /* stays where it is */ }
  else if (b && A.phase === 'fight') { const on = F.t < b.hit ? b.u : b.v; z = F.t < b.hit ? 1.75 : 1.5; x = on.x * 0.8 + (on === b.u ? b.v : b.u).x * 0.2; y = on.y * 0.8 + (on === b.u ? b.v : b.u).y * 0.2 - 8; fast = 6.5; }
  else if (A.phase !== 'start' && l.length) { const a = Math.min(...l.map((u) => u.x)), c = Math.max(...l.map((u) => u.x)), d = Math.min(...l.map((u) => u.y)), e = Math.max(...l.map((u) => u.y)); z = Math.max(1, Math.min(1.42, FA_W / (c - a + 88), A.H / (e - d + 135))); x = (a + c) / 2; y = (d + e) / 2 - 8; }
  const q = Math.min(1, dt * fast), C = A.cam;
  C.z += (z - C.z) * q; C.x += (x - C.x) * q; C.y += (y - C.y) * q;
  A.k = A.S * C.z;
  const hw = Math.min(FA_W / 2, A.W / 2 / A.k), hh = Math.min(A.H / 2, A.Hh / 2 / A.k);
  C.x = faClamp(C.x, hw, FA_W - hw); C.y = faClamp(C.y, hh, A.H - hh + 2);
}

/* ---- somebody ---- */
function faPose(u, F) {
  const L = u.L || (u.L = faLook(u.pid));
  let k = 'idle', t = u.walk * 60, loop = 1, len = 0;
  if (u.hp <= 0) { k = L.faint ? 'faint' : 'hurt'; t = (F.t - u.gone) * 60; loop = 0; }
  else if (u.dash) { k = 'hit'; t = 0; loop = 0; }
  else if (u.cast) {
    const c = u.cast, a = L[c.m.s === 't' || c.m.s === 'd' ? 'hit' : 'cast'] || L.hit; k = a === L.hit ? 'hit' : 'cast'; loop = 0;
    // the frame that hits falls together with the hit; before a big move they draw themselves up
    if (a) { const at = a.d.slice(0, a.hit).reduce((p, q) => p + q, 0) || a.sum / 2; t = c.t < c.wind ? Math.min(at * 0.4, (c.t / Math.max(0.01, c.wind)) * at * 0.4) : c.t < c.hit ? at * (0.4 + 0.6 * ((c.t - c.wind) / (c.hit - c.wind))) : at + ((c.t - c.hit) / 0.3) * (a.sum - at); }
  } else if (u.flash > 0) { k = 'hurt'; t = (0.16 - u.flash) * 60; loop = 0; }
  else if (u.st === 'slp') k = L.sleep ? 'sleep' : 'idle';
  else if (u.st === 'frz') { t = 0; loop = 0; }
  else if (u.moving || u.where === 'leaving') k = 'walk';
  void len;
  const a = L[k] || L.idle;
  if (!a) return null;
  t = loop ? t % a.sum : faClamp(t, 0, a.sum - 0.01);
  let i = 0; while (i < a.d.length - 1 && t >= a.d[i]) { t -= a.d[i]; i++; }
  const row = a.rows > 1 ? u.dir % a.rows : 0;
  return [a, i, row];
}
// the sprite with its feet at x, y; tint: a colour over it
function faSprite(A, u, x, y, tint, o = {}) {
  const g = A.g, k = A.k * u.big * (o.k || 1), P = faPose(u, A.F);
  if (!u.im || !P) {
    // nobody has drawn this one walking yet: the small icon of the map hops along
    const im = frIcons(), m = MON.get(u.pid); if (!im || !m) return;
    const hop = u.moving || u.where === 'leaving' ? Math.abs(Math.sin(u.walk * 11)) * 4 : Math.sin(u.walk * 4) * 0.6, w = 40 * k, h = 30 * k, sq = u.hp <= 0 ? 0.5 : 1;
    g.save(); g.translate(A.sx(x), A.sy(y) - hop * k); if (u.dir > 0 && u.dir < 4) g.scale(-1, 1); if (tint) g.filter = 'brightness(2.4)'; g.drawImage(im, (m.idx % 32) * 40, Math.floor(m.idx / 32) * 30, 40, 30, -w / 2, -h * sq + 3 * k, w, h * sq); g.restore();
    return;
  }
  const [a, i, r] = P, sx = i * a.w, sy = a.y + r * a.h, X = A.sx(x) - a.at[r][0] * k, Y = A.sy(y) - (a.at[r][1] + (o.up || 0)) * k;
  let src = u.im, qx = sx, qy = sy;
  if (tint) { const c = A.cg; if (a.w > A.cut.width || a.h > A.cut.height) { A.cut.width = Math.max(A.cut.width, a.w); A.cut.height = Math.max(A.cut.height, a.h); } c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, A.cut.width, A.cut.height); c.drawImage(u.im, sx, sy, a.w, a.h, 0, 0, a.w, a.h); c.globalCompositeOperation = 'source-atop'; c.fillStyle = tint; c.fillRect(0, 0, a.w, a.h); src = A.cut; qx = qy = 0; }
  // deep in the water only the upper half shows clearly
  const deep = o.deep || 0;
  if (!deep) { g.drawImage(src, qx, qy, a.w, a.h, X, Y, a.w * k, a.h * k); return; }
  const line = faClamp(Math.round(a.at[r][1] - deep), 1, a.h);
  g.drawImage(src, qx, qy, a.w, line, X, Y, a.w * k, line * k);
  if (line < a.h) { const o2 = g.globalAlpha; g.globalAlpha = o2 * 0.3; g.drawImage(src, qx, qy + line, a.w, a.h - line, X, Y + line * k, a.w * k, (a.h - line) * k); g.globalAlpha = o2; const w = Math.min(a.w * 0.7, 20), q = Math.sin(A.s * 5 + u.i) * 1.5; g.fillStyle = 'rgba(230,249,255,.85)'; g.fillRect(A.sx(x) - (w / 2 + q) * k, Y + line * k, (w + 2 * q) * k, k); }
}
function faDrawUnit(A, u) {
  const F = A.F, g = A.g, dead = u.hp <= 0, age = dead ? F.t - u.gone : 0, L = u.L || (u.L = faLook(u.pid));
  if ((dead && age > 1.15) || (u.where === 'bench')) return;
  if (u.where === 'ball') { faDrawBall(A, u); return; }
  if (u.hid) { if (u.hid === 'air') faDisc(A, u.x, u.y, 9, 4, 'rgba(12,16,30,.3)'); else if (Math.random() < 0.5 * A.pace) faPuff(A, u.x, u.y, u.hid === 'dig' ? 5 : u.hid === 'dive' ? 11 : 8, 1, -14, 26); return; }
  const sh = [0, 8, 11, 15][L.sh] || 11, R = sh * u.big, wet = F.level > 0.4 && F.pads && !faAir(F, u) && !F.pads.some(([x, y, r]) => Math.hypot(u.x - x, (u.y - y) * 1.5) < r), pick = A.armed && !u.side && !dead;
  g.save();
  if (dead) g.globalAlpha = Math.max(0, 1 - Math.max(0, age - 0.5) / 0.6);
  else if (u.look === 'glass') g.globalAlpha = 0.78;
  // whose it is: a ring on the floor
  if (!wet) faDisc(A, u.x, u.y + 1, R, R * 0.42, 'rgba(12,16,30,.34)');
  if (!dead && !(F.hall === 'dark' && u.side && A.phase === 'fight')) { const big = pick ? 1 + Math.sin(performance.now() / 130) * 0.12 : 1; faRing(A, u.x, u.y + 1, (R + 2) * big, (R + 2) * 0.45 * big, pick ? 1.6 : 0.9, pick ? '#FFD84A' : u.side ? 'rgba(232,69,60,.9)' : 'rgba(110,199,255,.95)'); }
  // a glow for the last one standing, for rage, for whoever wears the belt
  const aura = dead ? '' : F.lone[u.side] === u ? '#FFD84A' : F.belt && F.belt.on === u ? '#FFC23A' : u.look === 'rage' ? '#FF5A3A' : '';
  if (aura && !A.calm) for (let i = 0; i < 7; i++) { const q = faWrap(A.s * 1.1 + i / 7, 1), a = i * 0.9; g.globalAlpha = (1 - q) * 0.9; faBox(A, u.x + Math.cos(a) * R - 1, u.y - q * 26 * u.big + Math.sin(a) * R * 0.4, 2, 4, aura); g.globalAlpha = 1; }
  const lift = A.drag && A.drag.u === u ? 8 : u.popT > 0 ? Math.sin(Math.min(1, u.popT) * 3.14) * 6 : 0, grip = F.shots.some((s) => s.s === 'y' && s.v === u && s.t > 0) ? 5 + Math.sin(A.s * 30) : 0;
  const tint = u.flash > 0.09 ? '#FFFFFF' : u.st === 'frz' ? 'rgba(150,225,250,.6)' : dead ? `rgba(20,24,42,${Math.min(0.6, age).toFixed(2)})` : u.st === 'psn' && faWrap(A.s, 1.4) < 0.14 ? 'rgba(180,87,208,.55)' : u.st === 'brn' && faWrap(A.s, 1.4) < 0.14 ? 'rgba(255,120,40,.5)' : u.lit > 0.4 ? '#FFFFFF' : u.arm > 0 ? `rgba(${faWrap(A.s * 0.9 + u.i * 0.3, 2) < 0.12 ? '236,244,252,.8' : '150,168,190,.62'})` : '';
  // shaking before a big move
  const jit = F.big && F.big.u === u && F.t < F.big.hit && !A.calm ? (Math.random() - 0.5) * 1.6 : 0;
  faSprite(A, u, u.x + jit, u.y, tint, { up: lift + grip, deep: wet && !dead ? Math.min(L.ht * 0.5, F.level * 2.6) : 0 });
  g.restore();
  if (dead) return;
  faGear(A, u, L);
}
// what somebody wears or has on them: armour, the belt, a spark, a shield, hearts, sleep
function faGear(A, u, L) {
  const F = A.F, g = A.g, h = L.ht * u.big, x = u.x, y = u.y;
  // armour: rivets that catch the light, fewer with every blow (the metal itself is a tint, see faDrawUnit)
  if (u.arm > 0) { const n = Math.ceil((u.arm / (u.armMax || 1)) * 5); for (let i = 0; i < n; i++) { const X = x + (faHash(i, u.n) - 0.5) * L.wd * 0.5 * u.big, Y = y - h * (0.2 + faHash(i, u.n + 5) * 0.55); faBox(A, X - 1, Y - 1, 2.6, 2.6, '#3E4A5C'); faBox(A, X - 0.6, Y - 0.6, 1.4, 1.4, faWrap(A.s * 1.2 + i * 0.3, 1) < 0.2 ? '#FFFFFF' : '#C4D0DE'); } }
  if (F.belt && F.belt.on === u) g.drawImage(A.belt, A.sx(x - 10 * u.big), A.sy(y - h * 0.4 - 4), 20 * u.big * A.k, 10 * u.big * A.k);
  if (F.spark && F.spark.on === u) { const t = F.spark.t, fast = t < 2 ? 26 : t < 3.5 ? 15 : 9; for (let i = 0; i < 4; i++) { const n = Math.floor(A.s * fast) + i * 7, a = faHash(n) * 6.28, r = 11 * u.big; faBolt(A, x + Math.cos(a) * r, y - h * 0.45 + Math.sin(a) * r * 0.9, x + Math.cos(a + 1.1) * r * 1.2, y - h * 0.45 + Math.sin(a + 1.1) * r, ['#FFFFFF', '#FFE14A', '#D9A21B'], 0.7, A.s, 3); } const q = t / 6; g.strokeStyle = 'rgba(20,24,42,.7)'; g.lineWidth = 2.6 * A.k; g.beginPath(); g.arc(A.sx(x), A.sy(y - h - 12), 5 * A.k, 0, 6.29); g.stroke(); g.strokeStyle = t < 2 ? '#FF6E5A' : '#FFE14A'; g.lineWidth = 1.8 * A.k; g.beginPath(); g.arc(A.sx(x), A.sy(y - h - 12), 5 * A.k, -1.57, -1.57 + q * 6.283); g.stroke(); }
  if (u.vol.shield > 0) { g.globalAlpha = 0.5 + Math.sin(A.s * 20) * 0.15; faDisc(A, x, y - h * 0.45, h * 0.62 + 4, h * 0.62 + 4, 'rgba(120,230,170,.35)'); faRing(A, x, y - h * 0.45, h * 0.62 + 4, h * 0.62 + 4, 1.4, '#D6FFE6'); g.globalAlpha = 1; }
  if (u.vol.sub > 0) { faBox(A, x - 14, y - 9, 8, 9, '#4F8A4A'); faBox(A, x - 14, y - 9, 8, 5, '#7CC26A'); faBox(A, x - 12, y - 7, 1.4, 1.4, '#14182A'); faBox(A, x - 9.4, y - 7, 1.4, 1.4, '#14182A'); }
  if (u.vol.seed > 0) for (let i = 0; i < 3; i++) { faBox(A, x - 8 + i * 7, y - 4 - (i % 2) * 3, 3, 3, '#3C8A34'); faBox(A, x - 7 + i * 7, y - 7 - (i % 2) * 3, 1.4, 3, '#7CC24A'); }
  if (u.vol.conf > 0 || u.vol.charm > 0) for (let i = 0; i < 3; i++) { const a = A.s * 5 + i * 2.1, X = x + Math.cos(a) * 9, Y = y - h - 3 + Math.sin(a) * 3; if (u.vol.charm > 0) { faBox(A, X - 2, Y - 1, 4, 2, '#FF6FA8'); faBox(A, X - 1, Y + 1, 2, 1.4, '#FF6FA8'); } else { faBox(A, X - 1.6, Y, 3.2, 1.2, '#FFE14A'); faBox(A, X - 0.6, Y - 1.2, 1.2, 3.4, '#FFE14A'); } }
  if (u.vol.root > 0) { faRing(A, x, y - 2, 10 * u.big, 4.4 * u.big, 1.6, '#8A7A5A'); }
  if (u.st === 'slp') for (let i = 0; i < 2; i++) { const q = faWrap(A.s * 0.6 + i * 0.5, 1); g.globalAlpha = 1 - q; faWord(A, 'Z', A.sx(x + 8 + q * 7), A.sy(y - h + 4 - q * 14), 9 + q * 8, '#FFFFFF'); g.globalAlpha = 1; }
  if (u.st && Math.random() < 0.2 * A.pace) { const X = x + (Math.random() - 0.5) * 18, Y = y - 6 - Math.random() * h * 0.6, ty = { brn: 10, psn: 4, par: 13 }[u.st]; if (ty) faPuff(A, X, Y, ty, 1, u.st === 'par' ? 0 : -14); }
}
// a ball on its way: it comes from the edge, spins, opens in light
function faDrawBall(A, u) {
  const q = 1 - u.ballT / 0.5, x = u.x + (u.side ? 26 : -26) * (1 - q), y0 = u.side ? A.top * 0.7 : A.H + 14, y = y0 + (u.y - y0) * q - Math.sin(q * 3.14) * 34, r = 4.6, a = A.s * 18;
  faDisc(A, u.x, u.y, 5 * q, 2.2 * q, 'rgba(12,16,30,.35)');
  faDisc(A, x, y, r + 1, r + 1, '#14182A'); faDisc(A, x, y, r, r, '#F4F4F4');
  const g = A.g; g.fillStyle = '#E5484D'; g.beginPath(); g.arc(A.sx(x), A.sy(y), r * A.k, a, a + 3.14); g.fill(); g.strokeStyle = '#14182A'; g.lineWidth = 1.2 * A.k; g.beginPath(); g.moveTo(A.sx(x + Math.cos(a) * r), A.sy(y + Math.sin(a) * r)); g.lineTo(A.sx(x - Math.cos(a) * r), A.sy(y - Math.sin(a) * r)); g.stroke(); faDisc(A, x, y, 1.5, 1.5, '#FFFFFF');
}
// how they are doing: a bar over the head, arrows for boosts; bright over everything
function faBars(A, u) {
  if (u.hp <= 0 || u.where === 'bench' || u.where === 'ball' || u.hid || A.phase === 'start') return;
  const F = A.F, g = A.g, L = u.L || faLook(u.pid);
  if (F.hall === 'dark' && u.side) return;
  if (u.side && u.hp >= u.max && !u.st && A.F.max[1] > 3 && faOn(A.F, 1).length > 3) return; // a swarm is crowded enough: a bar only for whoever is hurt
  const w = (u.big > 1.2 ? 30 : 22) * A.S, X = Math.round(A.sx(u.x) - w / 2), Y = Math.round(A.sy(u.y - L.ht * u.big * 0.95) - 9), k = u.hp / u.max;
  u.show = u.show == null ? k : u.show + (k - u.show) * 0.16; // what was lost runs after it in white
  g.fillStyle = '#14182A'; g.fillRect(X - 1.5, Y - 1.5, w + 3, 7); g.fillStyle = '#4A5070'; g.fillRect(X, Y, w, 4);
  if (u.show > k) { g.fillStyle = '#FFFFFF'; g.fillRect(X, Y, w * u.show, 4); }
  g.fillStyle = k > 0.5 ? '#3DC963' : k > 0.22 ? '#F2B92C' : '#F04E3E'; g.fillRect(X, Y, w * k, 4);
  if (u.arm > 0) { g.fillStyle = '#DCE5EF'; g.fillRect(X, Y - 4, w * (u.arm / (u.armMax || 1)), 2.5); }
  const n = Object.values(u.b).reduce((a, x) => a + x, 0); if (n) { const c = n > 0 ? '#FFB03A' : '#6EA8FF', x = X + w + 3; g.fillStyle = '#14182A'; g.fillRect(x - 1, Y - 3, 8, 9); g.fillStyle = c; for (let i = 0; i < 3; i++) g.fillRect(x + 3 - i, n > 0 ? Y - 2 + i * 1.6 : Y + 4 - i * 1.6, i * 2 + 1, 1.7); g.fillRect(x + 2, n > 0 ? Y + 2 : Y - 2, 2.6, 3); }
}
function faWord(A, s, x, y, px, c, line = '#14182A') { const g = A.g; g.font = `900 ${px}px ui-rounded,"SF Pro Rounded",Nunito,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = px * 0.3; g.strokeStyle = line; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
// a short word over somebody
const faPop = (A, u, s, c = '#FFFFFF', l = 0.9) => { A.pops = A.pops.filter((p) => p.u !== u || p.s !== s); A.pops.push({ u, s, c, t: 0, l, up: A.pops.filter((p) => p.u === u && p.t < 0.5).length }); };
function faWords(A, dt) {
  for (const p of A.pops) { p.t += dt; const q = p.t / p.l, L = p.u.L || faLook(p.u.pid); A.g.globalAlpha = faClamp(q < 0.1 ? q * 10 : (1 - q) * 4, 0, 1); faWord(A, p.s, faClamp(A.sx(p.u.x), 40, A.W - 40), A.sy(p.u.y - L.ht * p.u.big * 0.95) - 20 - q * 9 - p.up * 17, 14, p.c); A.g.globalAlpha = 1; }
  A.pops = A.pops.filter((p) => p.t < p.l);
}

/* ---- the ground and the air ---- */
function faGround(A, real) {
  if (A.s - A.seen < 0.05 && A.seen >= 0) return;
  A.dt = Math.min(0.2, A.s - A.seen); A.seen = A.s;
  const px = (x, y, c, a = 1, b = 1) => { A.cg2.fillStyle = c; A.cg2.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(a)), Math.max(1, Math.round(b))); }, s = A.calm ? 1 : A.s;
  A.cg2 = A.g2 = A.lg; const live = Object.create(A); live.g = A.lg; live.h = A.h; live.H = A.H; live.top = A.top;
  A.lg.globalAlpha = 1; A.lg.drawImage(A.base, 0, 0);
  if (A.L.low) A.L.low(px, s, A.F, live);
  A.clock = live.clock == null ? A.clock : live.clock;
  if (A.hour && A.hour[1]) { A.lg.globalAlpha = A.hour[1]; A.lg.globalCompositeOperation = 'multiply'; px(0, 0, A.hour[0], FA_W, A.h); A.lg.globalCompositeOperation = 'source-over'; A.lg.globalAlpha = 1; }
  A.cg2 = A.ug; live.g = A.ug;
  A.ug.globalAlpha = 1; A.ug.clearRect(0, 0, FA_W, A.h);
  if (A.L.up) A.L.up(px, s, A.F, live);
  if (A.hour && A.hour[1]) { A.ug.globalAlpha = A.hour[1] * 0.45; A.ug.globalCompositeOperation = 'source-over'; px(0, 0, A.hour[0], FA_W, A.h); A.ug.globalAlpha = 1; }
  void real;
}
// weather and terrain that somebody made: over the whole field, for as long as it lasts
function faSkyDraw(A) {
  const F = A.F, g = A.g, s = A.s;
  if (F.turf) { const c = { electric: '#FFE14A', grassy: '#8BE28A', psychic: '#FF6FA8', misty: '#FFC4E4' }[F.turf]; g.globalAlpha = 0.14 + Math.sin(s * 2) * 0.03; faBox(A, 0, A.top, FA_W, A.h - A.top, c); g.globalAlpha = 0.7; for (let i = 0; i < 26; i++) { const q = faWrap(faHash(i) + s * 0.22, 1); faBox(A, 10 + faHash(i, 1) * 175, A.top + faHash(i, 2) * (A.H - A.top) - q * 12, 2, 2, c); } g.globalAlpha = 1; }
}
function faSkyOver(A) {
  const F = A.F, g = A.g, s = A.s;
  if (!F.sky) return;
  g.globalAlpha = 0.16; faBox(A, -5, -5, FA_W + 10, A.h + 10, { rain: '#1E3C78', sun: '#FFB03A', sand: '#B8883A', hail: '#CFE8F8' }[F.sky]); g.globalAlpha = 1;
  for (let i = 0; i < 60; i++) { const a = faHash(i), b = faHash(i, 1), c = faHash(i, 2), x = (n) => faWrap(n, FA_W), y = (n) => faWrap(n, A.h); if (F.sky === 'rain') faBox(A, x(a * FA_W - s * 34), y(b * A.h + s * (190 + c * 80)), 1, 7, 'rgba(207,228,255,.65)'); if (F.sky === 'sand') faBox(A, x(a * FA_W + s * (90 + c * 90)), b * A.h, 8 + c * 12, 1.3, 'rgba(240,212,150,.55)'); if (F.sky === 'hail') faBox(A, x(a * FA_W - s * 20), y(b * A.h + s * (60 + c * 60)), 1.8, 1.8, '#FFFFFF'); }
  if (F.sky === 'sun') { g.fillStyle = 'rgba(255,244,190,.10)'; for (let i = 0; i < 4; i++) { const x = 10 + i * 60 + Math.sin(s * 0.4 + i) * 8; g.beginPath(); g.moveTo(A.sx(x), A.sy(-4)); g.lineTo(A.sx(x + 22), A.sy(-4)); g.lineTo(A.sx(x - 40), A.sy(A.h)); g.lineTo(A.sx(x - 88), A.sy(A.h)); g.fill(); } }
}
// what lies on the ground for whoever comes next, and walls somebody put up
function faSides(A) {
  for (const side of [0, 1]) {
    const s = A.F.sc[side], y = side ? A.H * 0.29 : A.H * 0.86;
    if (s.stealthrock) for (let i = 0; i < 6; i++) faBox(A, 26 + i * 28 + Math.sin(A.s + i) * 2, y - 8 + Math.sin(A.s * 2 + i) * 2, 5, 5, i % 2 ? '#A8966A' : '#6B5C3C');
    if (s.spikes || s.toxicspikes) for (let i = 0; i < 9; i++) faSpike(A, 24 + i * 18, y + (i % 2) * 5, 6, 2.4, s.toxicspikes ? FA_COL[4] : FA_COL[9]);
    if (s.stickyweb) for (let i = 0; i < 5; i++) faRing(A, 97, y, 20 + i * 14, 5 + i * 3, 0.6, 'rgba(255,255,255,.55)');
    if (s.reflect || s.lightscreen || s.auroraveil) { A.g.globalAlpha = 0.22 + Math.sin(A.s * 3) * 0.05; faBox(A, 12, side ? A.H * 0.47 : A.H * 0.6, 171, 5, s.auroraveil ? '#A6F0E0' : s.reflect ? '#FFB07A' : '#FFF0A0'); A.g.globalAlpha = 1; }
    if (s.tailwind) for (let i = 0; i < 7; i++) faBox(A, 20 + faHash(i, side) * 155, faWrap(faHash(i, 3) * A.H + A.s * (side ? 150 : -150), A.H), 1, 16, 'rgba(255,255,255,.6)');
  }
}

/* ---- one frame ---- */
function faFrame(A, real, dt) {
  const g = A.g, F = A.F, b = A.phase === 'fight' ? F.big : null, dark = b && F.t < b.hit + 0.12 ? 1 : 0;
  A.dark += (dark - A.dark) * Math.min(1, real * 12);
  faGround(A, real);
  g.setTransform(A.D, 0, 0, A.D, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = '#14182A'; g.fillRect(0, 0, A.W, A.Hh);
  g.save();
  if (A.shake > 0.05 && !A.calm) g.translate((Math.random() - 0.5) * A.shake * 2, (Math.random() - 0.5) * A.shake * 2);
  g.drawImage(A.low, A.sx(0), A.sy(0), FA_W * A.k, A.h * A.k);
  faSkyDraw(A); faSides(A);
  F.shots.filter((s) => (s.hit && !s.boom) || s.s === 'u').forEach((s) => faShotDraw(A, s));
  // everybody and everything by where they stand
  const l = F.units.filter((u) => u.where !== 'bench').map((u) => ({ y: u.y, u }));
  if (A.L.stand) for (const o of A.L.stand(F, A.calm ? 1 : A.s, A)) l.push(o);
  if (F.haunt) for (const h of F.haunt) l.push({ y: h.y + 1, h });
  l.sort((p, q) => p.y - q.y);
  const one = (o) => {
    if (o.u) return faDrawUnit(A, o.u);
    if (o.h) { const h = o.h, k = { ...h.v, hp: 1, x: h.x, y: h.y, dir: h.dir, cast: null, dash: 0, flash: 0, st: '', moving: true, walk: A.s, L: faLook(h.v.pid), where: 'field' }; g.globalAlpha = Math.min(0.62, h.t * 0.7) * (0.8 + Math.sin(A.s * 6) * 0.2); faSprite(A, k, h.x, h.y - 3 + Math.sin(A.s * 4) * 2, 'rgba(150,110,255,.72)'); g.globalAlpha = 1; return null; }
    const w = o.im.width * (o.k || 1), h = o.im.height * (o.k || 1); if (o.dim) g.globalAlpha = 0.6; g.drawImage(o.im, A.sx(o.x - w / 2 + (o.sh || 0)), A.sy(o.y - (o.oy || o.im.height) * (o.k || 1)), w * A.k, h * A.k); g.globalAlpha = 1; return null;
  };
  l.forEach(one);
  g.drawImage(A.up, A.sx(0), A.sy(0), FA_W * A.k, A.h * A.k);
  // the field goes dark, only those two are in the light
  if (A.dark > 0.02 && F.hall !== 'dark') {
    g.fillStyle = `rgba(8,9,28,${(A.dark * 0.66).toFixed(3)})`; g.fillRect(-9, -9, A.W + 18, A.Hh + 18);
    if (b) { const k = faClamp((F.t - b.at) / Math.max(0.01, b.hit - b.at), 0, 1); if (F.t < b.hit) faCharge(A, b.u, b.m, k); [b.v, b.u].sort((p, q) => p.y - q.y).forEach((u) => { if (u.where !== 'bench') faDrawUnit(A, u); }); }
  }
  F.shots.filter((s) => !(s.hit && !s.boom) && s.s !== 'u').forEach((s) => faShotDraw(A, s));
  faSkyOver(A);
  faParts(A, dt);
  for (const u of F.units) faBars(A, u);
  g.restore();
  faWords(A, dt);
  if (F.focus) { const u = F.focus, r = (13 + Math.sin(A.s * 7) * 1.5) * A.k, x = A.sx(u.x), y = A.sy(u.y - 9); g.strokeStyle = '#FFD84A'; g.lineWidth = 3; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(x + p * r, y + q * r * 0.45); g.lineTo(x + p * r, y + q * r); g.lineTo(x + p * r * 0.45, y + q * r); g.stroke(); } }
  // slow: the edges close in
  if (A.pace < 0.85 && A.phase === 'fight' && !A.calm) { const q = Math.min(1, (0.9 - A.pace) * 1.2), r = g.createRadialGradient(A.W / 2, A.Hh / 2, A.W * 0.35, A.W / 2, A.Hh / 2, Math.max(A.W, A.Hh) * 0.68); r.addColorStop(0, 'rgba(20,30,70,0)'); r.addColorStop(1, `rgba(14,18,46,${(0.66 * q).toFixed(3)})`); g.fillStyle = r; g.fillRect(0, 0, A.W, A.Hh); }
}
