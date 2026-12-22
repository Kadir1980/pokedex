/* ---------------- Battle Frontier: the land seen from the ground ----------------
   Where everything outdoors happens: encounters, battles, events. Painted with the colours, plants and clouds of the map
   (world.js), 195 pixels wide and twice as large on the page. frSceneGen() paints it once in layers, frSceneDraw() puts
   them together about 14 times a second: clouds drift between the sky and the land, plants bend in the wind, weather
   falls. The horizon lies at 188 of 375; below that the ground goes on to 450, for battles, where the camera looks
   further down (the page moves the canvas up). */
const FR_AIR = { day: ['#4FA6EA', '#CDEBFB'], dawn: ['#7C9FDC', '#FFD3BC'], gold: ['#6C9FDB', '#FFDC98'], dusk: ['#3B397F', '#F0918A'], night: ['#0A0F34', '#3C4D94'], blood: ['#24081A', '#B8383A'] };
const FR_SCENES = new Map(), FR_SW = 195, FR_SH = 450, FR_SY = 188; // the painted scenes; their width, height and horizon
const frSceneHour = (M, o) => (o.sign === 'blood' ? 'blood' : o.night && !['dusk', 'night'].includes(M.hour) ? 'night' : M.hour);
const frSceneKey = (M, o) => [M.seed, M.land, frSceneHour(M, o), M.sky, o.duel, o.bare, o.pool, o.sign, o.prop].map((x) => (x === true ? 1 : x || 0)).join('-');
const frScene = (M, o) => { const key = frSceneKey(M, o); return FR_SCENES.get(key) || frPaint('scene', key, () => frSceneGen(M, o)); };
const frSceneAhead = (M, o, ok, wait) => { const key = frSceneKey(M, o); if (!FR_SCENES.has(key)) frAhead('scene', key, () => frSceneGen(M, o), ok, wait); };
function* frSceneGen(M, o) {
  const hour = frSceneHour(M, o), key = frSceneKey(M, o), L = FR_LANDS[M.land], w = FR_SW, h = FR_SH, H = FR_SY, rnd = frMul32(M.seed + 11), n1 = frNoise(rnd), n2 = frNoise(rnd);
  const sky = frCanvas(w, H + 12), land = frCanvas(w, h);
  let g = sky.getContext('2d');
  const mix = (a, b, k) => { const A = frRgb(frHex6(a)), B = frRgb(frHex6(b)); return `#${A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join('')}`; };
  const px = (x, y, c, a = 1, b = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), a, b); };
  const oval = (x, y, a, b, c) => { g.fillStyle = c; for (let j = -b; j <= b; j++) { const s = Math.round(a * Math.sqrt(1 - (j / (b + 0.5)) ** 2)); g.fillRect(Math.round(x - s), Math.round(y + j), s * 2, 1); } };
  const late = ['dusk', 'night', 'blood'].includes(hour), grim = ['rain', 'blizzard', 'ash'].includes(M.sky), smoke = M.land === 'volcano' ? '#4A3036' : M.land === 'murk' ? '#5A4A86' : null;
  let [top, low] = FR_AIR[hour];
  if (smoke) { top = mix(top, smoke, 0.62); low = mix(low, M.land === 'volcano' ? '#E0683A' : '#A78CD0', 0.5); }
  if (grim) { top = mix(top, late ? '#1A2036' : '#7788A6', 0.6); low = mix(low, late ? '#3A4668' : '#C3CEDD', 0.55); }
  // the hour lies over a picture like a coloured glass, stronger towards the ground; see-through stays see-through
  const [lc, ls] = hour === 'blood' ? ['#8E1220', 0.42] : FR_HOURS[hour];
  const glass = (cv, y0) => {
    if (!ls && !grim) return cv;
    const q = cv.getContext('2d'), was = frCanvas(cv.width, cv.height);
    was.getContext('2d').drawImage(cv, 0, 0);
    q.save();
    q.globalCompositeOperation = 'multiply';
    if (ls) for (let y = 0; y < cv.height; y++) { q.globalAlpha = ls * (0.35 + 0.58 * Math.max(0, Math.min(1, (y + y0 - 90) / 90))); q.fillStyle = lc; q.fillRect(0, y, cv.width, 1); }
    if (grim) { q.globalAlpha = 0.24; q.fillStyle = M.sky === 'ash' ? '#8A7F80' : '#7F93B8'; q.fillRect(0, 0, cv.width, cv.height); }
    q.globalAlpha = 1;
    q.globalCompositeOperation = 'destination-in';
    q.drawImage(was, 0, 0);
    q.restore();
    return cv;
  };
  // the sky in bands that melt into each other, with stars
  const air = Array.from({ length: 9 }, (_, i) => mix(top, low, i / 8)), stars = [];
  for (let y = 0; y < H + 12; y++) { if (y % 12 === 0) yield; for (let x = 0; x < w; x++) px(x, y, air[Math.max(0, Math.min(8, Math.floor((y / H) ** 1.15 * 8 + FR_BAYER[(x & 3) + ((y & 3) << 2)])))]); }
  if (late && !grim) for (let k = 0; k < 60; k++) { const x = rnd() * w, y = rnd() * 120, c = mix('#FFFFFF', top, rnd() * 0.5); if (k % 3) px(x, y, c); else stars.push([Math.round(x), Math.round(y), c, mix(c, top, 0.5), rnd() * 6.3, k % 9 === 0]); }
  // sun or moon
  const sx = 128 + rnd() * 40, sy = hour === 'day' ? 80 + rnd() * 14 : hour === 'night' ? 82 : 112 + rnd() * 24;
  if (!grim) {
    if (hour === 'blood') { oval(sx, 66, 23, 23, '#F2684E'); oval(sx - 7, 60, 4, 4, '#D64E3E'); oval(sx + 8, 73, 6, 5, '#D64E3E'); } else if (hour === 'night') { oval(sx, sy, 15, 15, '#FFF6D8'); oval(sx + 6, sy - 3, 13, 13, air[2]); } else { g.globalAlpha = 0.28; oval(sx, sy, 26, 26, '#FFFFFF'); g.globalAlpha = 0.4; oval(sx, sy, 20, 20, '#FFF6D0'); g.globalAlpha = 1; oval(sx, sy, 14, 14, hour === 'dusk' ? '#FFD0A0' : '#FFF9E0'); }
  }
  glass(sky, 0);
  // clouds, tinted by the hour; each drifts at its own pace: picture, x, y, speed, how solid
  const P = frPuffs(M.land, late), clouds = [], cloud = (x, y, n, a) => { const cv = frCanvas(n * 15 + 48, 46), q = cv.getContext('2d'); for (let k = 0; k < n; k++) { const u = k / (n - 1 || 1); q.drawImage(P[(k * 5 + n) % 6].rim, Math.round(cv.width / 2 - 22 + (u - 0.5) * n * 15), Math.round(12 - Math.sin(u * Math.PI) * 9)); } clouds.push([glass(cv, y - 60), x, y - 28, 0.7 + rnd() * 1.1, a]); };
  if (grim) for (let k = 0; k < 11; k++) cloud(k * 30 - 6, 24 + (k % 3) * 11 + rnd() * 6, 4, 0.94); else { cloud(30 + rnd() * 30, 84 + rnd() * 20, 4, 0.95); cloud(150 + rnd() * 60, 104 + rnd() * 16, 3, 0.85); cloud(rnd() * 260, 138, 3, 0.7); if (rnd() > 0.4) cloud(190 + rnd() * 90, 66, 3, 0.8); }
  yield;

  g = land.getContext('2d');
  g.imageSmoothingEnabled = false;
  // far away: mountains, table hills or the sea
  const ridge = (base, tall, f, c, cap, flat) => { for (let x = 0; x < w; x++) { let t = n1(x * f + base, base * 0.1) * tall; if (flat) t = Math.round(t / flat) * flat; const y = Math.round(base - t); px(x, y, c, 1, H + 12 - y); px(x, y, mix(c, '#FFFFFF', 0.22)); if (cap && t > tall * 0.44) { const d = Math.round((t - tall * 0.4) * 0.7 + n2(x / 3, 4) * 4); px(x, y, cap, 1, d); } else if (x % 5 === 0 && t > 8) px(x, y + 3, mix(c, '#000000', 0.12), 1, 4 + (x % 3) * 2); } };
  const haze = low, glints = [];
  let crater = null;
  if (M.land === 'coast') {
    for (let y = 168; y < H + 8; y++) for (let x = 0; x < w; x++) px(x, y, y === 168 ? mix(L.water[2], haze, 0.35) : L.water[(y - 168) / 26 + FR_BAYER[(x & 3) + ((y & 3) << 2)] * 0.5 > 0.62 ? 2 : 1]);
    for (let k = 0; k < 90; k++) glints.push([rnd() * w, 170 + rnd() * 22, 2 + rnd() * 4, rnd() * 6.3]);
    for (const x of [28 + rnd() * 20, 150 + rnd() * 24]) { oval(x, 168, 17, 7, mix(L.tree[1], haze, 0.4)); px(x - 22, 168, mix(L.ground[1], haze, 0.3), 44, 3); }
  } else {
    ridge(186, M.land === 'snow' ? 92 : M.land === 'canyon' ? 62 : 52, M.land === 'canyon' ? 0.05 : 0.06, mix(M.land === 'canyon' ? L.ground[0] : M.land === 'volcano' ? '#3A262C' : L.tree[1], haze, 0.62), M.land === 'snow' || (M.high > 0.6 && !['volcano', 'murk', 'canyon'].includes(M.land)) ? mix('#FFFFFF', haze, 0.22) : null, M.land === 'canyon' ? 11 : 0);
    if (M.land === 'volcano') { crater = 52 + rnd() * 90; for (let y = 0; y < 74; y++) { const a = 7 + y * 0.86 + (y > 40 ? (y - 40) * 0.5 : 0); px(crater - a, 116 + y, '#33222A', a * 2); px(crater - a, 116 + y, '#4A333B', a * 0.7); } }
    ridge(193, 30, 0.045, mix(M.land === 'canyon' ? L.ground[1] : L.tree[2], haze, 0.36), null, M.land === 'canyon' ? 7 : 0);
  }
  // the ground: bands of grass that get wider towards you
  for (let y = H + 6; y < h; y++) { if (y % 8 === 0) yield; const u = Math.min(1, (y - H - 6) / (375 - H - 6)), wave = Math.sin(Math.sqrt((y - H - 6) / (375 - H - 6)) * 21) * 0.12; for (let x = 0; x < w; x++) { const v = 0.74 - u * 0.42 + wave + (n1(x / (9 + u * 24), y / (3 + u * 15)) - 0.5) * 0.52 + (FR_BAYER[(x & 3) + ((y & 3) << 2)] - 0.5) * 0.14; px(x, y, L.ground[v > 0.72 ? 3 : v > 0.42 ? 2 : v > 0.2 ? 1 : 0]); } }
  if (M.land === 'coast') for (let x = 0; x < w; x++) { const y = H + 5 + Math.sin(x / 11) * 2; px(x, y - 3, L.water[2], 1, 3); px(x, y, '#FFFFFF', 1, 2); px(x, y + 2, mix(L.ground[0], '#6B4A2A', 0.25), 1, 1); }
  // plants: a wall of them in the distance, single ones to the sides. They bend in the wind, so they are not painted here.
  const plants = [], tree = (x, y) => { plants.push({ x, y, p: frPlant(L.trees[(rnd() * L.trees.length) | 0], L, rnd).map((c) => glass(c, 160)), s: rnd() }); };
  if (M.land !== 'coast') for (let x = -4; x < w + 8; x += M.land === 'canyon' || M.land === 'volcano' ? 17 + rnd() * 12 : 12 + rnd() * 6) { yield; g.globalAlpha = 0.2; oval(x + 2, H + 12, 9, 2, '#0E1630'); g.globalAlpha = 1; tree(x, H + 9 + rnd() * 5); }
  for (const [x, y] of [[4 + rnd() * 12, H + 34], [w - 6 - rnd() * 10, H + 27], [22 + rnd() * 14, H + 20], [w - 26 - rnd() * 16, H + 17]]) { if (o.prop && x < 40) continue; g.globalAlpha = 0.22; oval(x + 3, y, 12, 3, '#0E1630'); g.globalAlpha = 1; tree(x, y); }
  yield;
  // little things in the grass, larger the nearer they are
  const tufts = frTuft(L, rnd).map((c) => glass(c, 200));
  for (let k = 0; k < 92; k++) { const u = rnd() ** 0.8, y = H + 26 + u * (h - H - 30), x = rnd() * w, c = L.bloom[(n2(x / 24, y / 24) * 3) | 0]; if (n1(x / 19 + 30, y / 15) > 0.55 && M.land !== 'snow') { px(x, y - 1, frHex6(c), 2, 1); px(x - 1, y, frHex6(c), 4, 2); px(x, y + 2, frHex6(c), 2, 1); px(x, y, '#FFF3B0', 2, 2); } else { px(x - 2, y - 2, L.ground[0], 1, 2); px(x, y - 1, L.ground[0], 1, 2); px(x + 2, y - 2, L.ground[0], 1, 2); } }
  if (o.sign === 'drought') { g.globalAlpha = 0.4; px(0, H + 6, '#D9A441', w, h); g.globalAlpha = 1; }
  if (o.duel) for (const [x, y, a, b] of [[137, 212, 54, 10], [49, 287, 64, 14]]) {
    g.globalAlpha = 0.22; oval(x + 2, y + 3, a + 2, b + 1, '#0E1630'); g.globalAlpha = 1;
    oval(x, y, a, b, L.road[0]); oval(x, y - 1, a - 1, b - 1, L.road[1]); oval(x, y - 1, a - 4, b - 2, L.road[2]); oval(x - a * 0.12, y - 2, a * 0.66, b * 0.55, L.road[3]);
    for (let k = 0; k < 22; k++) { const q = rnd() * 6.3; px(x + Math.cos(q) * a * rnd() * 0.85, y - 1 + Math.sin(q) * b * rnd() * 0.75, L.road[1], 2, 1); }
    for (const q of [2.6, 2.95, 3.4, 5.9, 6.2, 0.35, 0.8]) plants.push({ x: x + Math.cos(q) * a, y: y + Math.sin(q) * b + 3, p: tufts, s: rnd(), t: 1 });
  }
  // the one thing this place is about, beside whoever is there. What gives light keeps its colour at night.
  if (o.prop) {
    g.globalAlpha = 0.26; oval(60, 210, 45, 6, '#0E1630'); g.globalAlpha = 1;
    const im = [0, 1].map((f) => { const cv = frProp(o.prop, L, M.seed + 5, f), lit = frPropLit(cv); glass(cv, 211 - cv.height); if (lit) cv.getContext('2d').drawImage(lit, 0, 0); return cv; });
    plants.push({ x: 58, y: 213, p: im, s: 0, still: 1 });
  }
  const steam = [];
  if (o.pool) {
    const cx = 98, cy = 330, a = 97, b = 46, W = ['#2F7FB8', '#4BA3D3', '#79C8E8', '#C9F1FB'], T = ['#4B5262', '#6E7787', '#959EAD', '#C2C9D4'];
    for (let y = -b; y <= b; y++) { const s = Math.round(a * Math.sqrt(1 - (y / (b + 0.5)) ** 2)); for (let x = -s; x <= s; x++) { const q = (x / (a - 9)) ** 2 + (y / (b - 8)) ** 2, d = FR_BAYER[((cx + x) & 3) + (((cy + y) & 3) << 2)] - 0.5; px(cx + x, cy + y, q > 1 ? T[y < -b * 0.3 ? 1 : 2] : q > 0.93 ? W[0] : W[n1((cx + x) / 26, y / 7) + d * 0.3 - y / 190 > 0.56 ? 2 : 1]); } }
    for (let k = 0; k < 40; k++) { const q = rnd() * 6.3, u = rnd() * 0.72; glints.push([cx + Math.cos(q) * a * u, cy - Math.abs(Math.sin(q)) * b * u, 4 + rnd() * 9, rnd() * 6.3]); }
    for (let k = 0; k < 9; k++) steam.push([cx - 62 + rnd() * 124, cy - 18 + rnd() * 26, rnd()]);
    // stones around it, the near ones last
    const ring = Array.from({ length: 30 }, (_, k) => (k / 30) * 6.283).sort((p, q) => Math.sin(p) - Math.sin(q));
    for (const q of ring) { const x = cx + Math.cos(q) * (a - 3), y = cy + Math.sin(q) * (b - 2), r = 7 + rnd() * 6, t = r * (0.6 + rnd() * 0.25); oval(x, y + 2, r + 1, Math.round(t), '#2B3040'); for (let v = -Math.round(t); v <= t; v++) { const s = Math.round(r * Math.sqrt(1 - (v / (t + 0.5)) ** 2)); for (let u = -s; u <= s; u++) { const l = -v / t * 0.6 - u / r * 0.4 + (FR_BAYER[((x + u + 40) & 3) + (((y + v) & 3) << 2)] - 0.5) * 0.4; px(x + u, y + v, l > 0.5 ? T[3] : l > -0.05 ? T[2] : T[1]); } } }
  }
  glass(land, 0);
  // high grass right in front of you
  const front = o.bare ? [] : [[-6, 381, 3], [18, 385, 3], [w - 34, 384, 3], [w - 14, 379, 4], [w - 58, 389, 3]].map(([x, y, z]) => ({ x, y, z, s: rnd() }));
  // mist in long bands over the ground, on a strip that joins at its ends
  let mist = null;
  if (M.sky === 'mist' || o.sign === 'fog') {
    const thick = o.sign === 'fog' ? 0.3 : 0, W = w * 2, q = (mist = frCanvas(W, 375)).getContext('2d'), at = (x, y) => n2(x / 34, y / 7 + 60) * 0.75 + n1(x / 12, y / 4) * 0.25;
    q.fillStyle = late ? '#8C9AC8' : '#FFFFFF';
    for (let y = 70; y < 375; y++) {
      if (y % 6 === 0) yield;
      const near = Math.exp(-(((y - H - 14) / (thick ? 95 : 52)) ** 2));
      if (near < 0.2) continue;
      for (let x = 0; x < W; x++) { const e = Math.max(0, (x - W + 70) / 70), v = ((e ? at(x, y) * (1 - e) + at(x - W, y) * e : at(x, y)) + thick) * near + (FR_BAYER[(x & 3) + ((y & 3) << 2)] - 0.5) * 0.09; if (v > 0.3) { q.globalAlpha = v > 0.52 ? 0.66 : v > 0.41 ? 0.46 : 0.24; q.fillRect(x, y, 1, 1); } }
    }
  }
  yield;
  plants.sort((a, z) => a.y - z.y);
  const lamps = late ? (hour === 'dusk' ? 0.65 : 1) : 0;
  const S = { key, L, hour, sky, land, clouds, stars, plants, front, tufts, glints, crater, steam, mist, water: o.pool ? '#C9F1FB' : L.water[3], storm: M.sky === 'rain', smoke: P, lamps, weather: M.sky === 'mist' ? '' : M.sky, seed: M.seed % 97, airs: null, g: null };
  if (FR_SCENES.size > 5) FR_SCENES.delete(FR_SCENES.keys().next().value);
  FR_SCENES.set(key, S);
  return S;
}
// One moment of a scene. calm: motion is reduced, so it stands still and nothing falls.
function frSceneDraw(g, S, T, calm, front = true) {
  const s = calm ? 0 : T / 1000, w = FR_SW, px = (x, y, c, a = 1, b = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), a, b); };
  g.imageSmoothingEnabled = false;
  g.drawImage(S.sky, 0, 0);
  for (const [x, y, c, d, p, big] of S.stars) { const u = Math.sin(s * 1.4 + p); if (u < -0.7) continue; px(x, y, u > 0.2 ? '#FFFFFF' : c); if (big && u > 0) { px(x - 1, y, d, 3); px(x, y - 1, d, 1, 3); px(x, y, '#FFFFFF'); } }
  for (const [im, x, y, v, a] of S.clouds) { const W = w + im.width + 60; g.globalAlpha = a; g.drawImage(im, Math.round((((x + s * v + 60) % W) + W) % W - im.width / 2 - 60), y); }
  g.globalAlpha = 1;
  // a flash behind the clouds now and then, when it rains
  const bolt = S.storm && !calm ? (s + S.seed) % 13 : 9, flash = bolt < 0.09 ? 0.6 : bolt > 0.17 && bolt < 0.24 ? 0.35 : 0;
  if (flash) { g.globalAlpha = flash; px(0, 0, '#EAF2FF', w, FR_SY + 12); g.globalAlpha = 1; }
  g.drawImage(S.land, 0, 0);
  if (S.crater != null) {
    // the mountain smokes, and the glow runs down its side
    px(S.crater - 7, 115, Math.sin(s * 3) > 0 ? '#FF8226' : '#FFB04A', 14, 3);
    for (let y = 0; y < 50; y++) px(S.crater - 1 + Math.sin(y / 6) * 3 + y * 0.08, 118 + y, (y - Math.floor(s * 9) + 700) % 9 < 2 ? '#FFD27A' : (y - Math.floor(s * 9) + 700) % 9 < 4 ? '#FF8226' : '#DB3F15', 2);
    for (let k = 0; k < 7; k++) { const u = (s * 0.07 + k / 7) % 1; g.globalAlpha = Math.min(1, u * 6) * (1 - u) * 0.95; g.drawImage(S.smoke[k % 6].rim, Math.round(S.crater - 22 + u * 44 + Math.sin(k * 2) * 4), Math.round(98 - u * 104)); }
    g.globalAlpha = 1;
  }
  for (const [x, y, l, p] of S.glints) { const u = Math.sin(s * 1.6 + p); if (calm || u > 0) px(x + Math.sin(s * 0.5 + p) * 3, y, S.water, l * (calm ? 0.7 : u)); }
  for (const c of S.plants) { const im = c.p[c.still ? (calm ? 0 : Math.floor(s * 4) % 2) : !calm && Math.sin(s * 1.5 - c.x * 0.03 + c.s * (c.t ? 5 : 1)) > (c.t ? 0.1 : 0.4) ? 1 : 0]; g.drawImage(im, Math.round(c.x - im.width / 2), Math.round(c.y - im.height + 1)); }
  for (const [x, y, p] of S.steam) for (let k = 0; k < 2; k++) { const u = calm ? 0.3 : (s * 0.16 + p + k * 0.5) % 1, r = 3 + u * 6; g.globalAlpha = 0.36 * Math.sin(u * Math.PI); for (let q = 0; q < 3; q++) px(x + Math.sin(u * 4 + p * 9 + q) * 5 - r / 2 + q * 4, y - u * 50 - q * 3, '#FFFFFF', r, r - 1); g.globalAlpha = 1; }
  if (!calm) { if (!S.airs || S.g !== g) { S.g = g; S.airs = frAirs(g, w, S.L, S.weather, S.lamps, S.smoke); } S.airs(T, 0, 375); }
  if (front) for (const c of S.front) { const im = S.tufts[!calm && Math.sin(s * 1.2 + c.s * 6 - c.x * 0.02) > 0.15 ? 1 : 0]; g.drawImage(im, c.x, c.y - 11 * c.z, 11 * c.z, 11 * c.z); }
  if (S.mist) { const W = S.mist.width, x = calm ? 0 : -((s * 3.4) % W); g.drawImage(S.mist, Math.round(x), 0); g.drawImage(S.mist, Math.round(x) + W, 0); }
  if (flash) { g.globalAlpha = flash * 0.3; px(0, 0, '#EAF2FF', w, FR_SH); g.globalAlpha = 1; }
}
// Starts every scene on a page that was just drawn, and keeps it going for as long as it is there.
function frSceneRun(v) {
  frIndoorRun(v);
  frWake(v);
  frAmbience(v);
  v.sc.querySelectorAll('canvas.frbg[data-k]').forEach((el) => {
    const S = FR_SCENES.get(el.dataset.k), g = el.getContext('2d'), calm = !motionOK(), front = !el.closest('.frcam');
    if (!S) return;
    frSceneDraw(g, S, performance.now(), calm, front);
    if (calm) return;
    let last = 0;
    const loop = (T) => { if (!el.isConnected) return; requestAnimationFrame(loop); if (document.hidden || T - last < 70) return; last = T; frSceneDraw(g, S, T, false, front); };
    requestAnimationFrame(loop);
  });
}
