/* ---------------- Battle Frontier: the land seen from the ground ----------------
   The backdrop of everything that happens outdoors, painted with the colours, plants and clouds of the map (world.js):
   195 x 375 pixels, twice as large on the page. The horizon lies at 188. */
const FR_AIRS = { day: ['#4FA6EA', '#CDEBFB'], dawn: ['#7C9FDC', '#FFD3BC'], gold: ['#6C9FDB', '#FFDC98'], dusk: ['#3B397F', '#F0918A'], night: ['#0A0F34', '#3C4D94'], blood: ['#24081A', '#B8383A'] };
const FR_SCENES = new Map();
const frSceneHour = (M, o) => (o.sign === 'blood' ? 'blood' : o.night && !['dusk', 'night'].includes(M.hour) ? 'night' : M.hour);
const frSceneKey = (M, o) => [M.seed, M.land, frSceneHour(M, o), M.sky, o.duel, o.bare, o.pool, o.sign].join();
const frScene = (M, o) => { const key = frSceneKey(M, o); return FR_SCENES.get(key) || frPaint('scene', key, () => frSceneGen(M, o)); };
const frSceneAhead = (M, o, ok, wait) => { const key = frSceneKey(M, o); if (!FR_SCENES.has(key)) frAhead('scene', key, () => frSceneGen(M, o), ok, wait); };
function* frSceneGen(M, o) {
  const hour = frSceneHour(M, o), key = frSceneKey(M, o);
  const L = FR_LANDS[M.land], w = 195, h = 375, H = 188, rnd = frMul32(M.seed + 11), n1 = frNoise(rnd), n2 = frNoise(rnd), cv = frCanvas(w, h), g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  const mix = (a, b, k) => { const A = frRgb(frHex6(a)), B = frRgb(frHex6(b)); return `#${A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join('')}`; };
  const px = (x, y, c, a = 1, b = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), a, b); };
  const oval = (x, y, a, b, c) => { g.fillStyle = c; for (let j = -b; j <= b; j++) { const s = Math.round(a * Math.sqrt(1 - (j / (b + 0.5)) ** 2)); g.fillRect(Math.round(x - s), Math.round(y + j), s * 2, 1); } };
  const late = ['dusk', 'night', 'blood'].includes(hour), grim = ['rain', 'blizzard', 'ash'].includes(M.sky), smoke = M.land === 'volcano' ? '#4A3036' : M.land === 'murk' ? '#5A4A86' : null;
  let [top, low] = FR_AIRS[hour];
  if (smoke) { top = mix(top, smoke, 0.62); low = mix(low, M.land === 'volcano' ? '#E0683A' : '#A78CD0', 0.5); }
  if (grim) { top = mix(top, late ? '#1A2036' : '#7788A6', 0.6); low = mix(low, late ? '#3A4668' : '#C3CEDD', 0.55); }
  // the sky in bands that melt into each other
  const air = Array.from({ length: 9 }, (_, i) => mix(top, low, i / 8));
  for (let y = 0; y < H + 8; y++) { if (y % 12 === 0) yield; for (let x = 0; x < w; x++) px(x, y, air[Math.max(0, Math.min(8, Math.floor((y / H) ** 1.15 * 8 + FR_BAYER[(x & 3) + ((y & 3) << 2)])))]); }
  if (late && !grim) for (let k = 0; k < 60; k++) { const x = rnd() * w, y = rnd() * 120, c = mix('#FFFFFF', top, rnd() * 0.5); px(x, y, c); if (k % 9 === 0) { px(x - 1, y, mix(c, top, 0.5), 3); px(x, y - 1, mix(c, top, 0.5), 1, 3); px(x, y, '#FFFFFF'); } }
  // sun or moon
  const sx = 128 + rnd() * 40, sy = hour === 'day' ? 80 + rnd() * 14 : hour === 'night' ? 82 : 112 + rnd() * 24;
  if (!grim) {
    if (hour === 'blood') { oval(sx, 66, 23, 23, '#F2684E'); oval(sx - 7, 60, 4, 4, '#D64E3E'); oval(sx + 8, 73, 6, 5, '#D64E3E'); } else if (hour === 'night') { oval(sx, sy, 15, 15, '#FFF6D8'); oval(sx + 6, sy - 3, 13, 13, air[2]); } else { g.globalAlpha = 0.28; oval(sx, sy, 26, 26, '#FFFFFF'); g.globalAlpha = 0.4; oval(sx, sy, 20, 20, '#FFF6D0'); g.globalAlpha = 1; oval(sx, sy, 14, 14, hour === 'dusk' ? '#FFD0A0' : '#FFF9E0'); }
  }
  if (o.sign === 'stars') for (let k = 0; k < 6; k++) { const x = 20 + rnd() * 160, y = 14 + rnd() * 90; for (let q = 0; q < 13; q++) px(x - q * 1.6, y + q, mix('#FFFFFF', top, q / 14), 2); }
  // clouds, tinted by the hour
  const P = frPuffs(M.land, late), puff = (x, y, n, a) => { g.globalAlpha = a; for (let q = 0; q < n; q++) { const u = q / (n - 1 || 1); g.drawImage(P[(q * 5 + n) % 6].rim, Math.round(x - 22 + (u - 0.5) * n * 15), Math.round(y - 18 - Math.sin(u * Math.PI) * 9)); } g.globalAlpha = 1; };
  if (grim) for (let k = 0; k < 9; k++) puff(k * 26 - 6, 26 + (k % 3) * 11 + rnd() * 6, 4, 0.92); else { puff(30 + rnd() * 30, 84 + rnd() * 20, 4, 0.95); puff(140 + rnd() * 40, 104 + rnd() * 16, 3, 0.85); if (rnd() > 0.4) puff(rnd() * 190, 138, 3, 0.7); }
  yield;
  // far away: mountains, table hills or the sea
  const ridge = (base, tall, f, c, cap, flat) => { for (let x = 0; x < w; x++) { let t = n1(x * f + base, base * 0.1) * tall; if (flat) t = Math.round(t / flat) * flat; const y = Math.round(base - t); px(x, y, c, 1, H + 12 - y); px(x, y, mix(c, '#FFFFFF', 0.22)); if (cap && t > tall * 0.44) { const d = Math.round((t - tall * 0.4) * 0.7 + n2(x / 3, 4) * 4); px(x, y, cap, 1, d); } else if (x % 5 === 0 && t > 8) px(x, y + 3, mix(c, '#000000', 0.12), 1, 4 + (x % 3) * 2); } };
  const haze = low;
  if (M.land === 'coast') {
    for (let y = 168; y < H + 8; y++) for (let x = 0; x < w; x++) px(x, y, y === 168 ? mix(L.water[2], haze, 0.35) : L.water[(y - 168) / 26 + FR_BAYER[(x & 3) + ((y & 3) << 2)] * 0.5 > 0.62 ? 2 : 1]);
    for (let k = 0; k < 70; k++) px(rnd() * w, 170 + rnd() * 24, L.water[3], 2 + rnd() * 4);
    for (const x of [28 + rnd() * 20, 150 + rnd() * 24]) { oval(x, 168, 17, 7, mix(L.tree[1], haze, 0.4)); px(x - 22, 168, mix(L.ground[1], haze, 0.3), 44, 3); }
  } else {
    ridge(186, M.land === 'snow' ? 92 : M.land === 'canyon' ? 62 : 52, M.land === 'canyon' ? 0.05 : 0.06, mix(M.land === 'canyon' ? L.ground[0] : M.land === 'volcano' ? '#3A262C' : L.tree[1], haze, 0.62), M.land === 'snow' || (M.high > 0.6 && !['volcano', 'murk', 'canyon'].includes(M.land)) ? mix('#FFFFFF', haze, 0.22) : null, M.land === 'canyon' ? 11 : 0);
    if (M.land === 'volcano') { const cx = 52 + rnd() * 90; for (let y = 0; y < 74; y++) { const a = 7 + y * 0.86 + (y > 40 ? (y - 40) * 0.5 : 0); px(cx - a, 116 + y, '#33222A', a * 2); px(cx - a, 116 + y, '#4A333B', a * 0.7); } px(cx - 7, 115, '#FF8226', 14, 3); for (let y = 0; y < 50; y++) px(cx - 1 + Math.sin(y / 6) * 3 + y * 0.08, 118 + y, y % 7 ? '#DB3F15' : '#FFB04A', 2); for (let q = 0; q < 5; q++) { g.globalAlpha = 0.85 - q * 0.14; g.drawImage(P[q].rim, Math.round(cx - 22 + q * 9), Math.round(92 - q * 13)); } g.globalAlpha = 1; }
    ridge(193, 30, 0.045, mix(M.land === 'canyon' ? L.ground[1] : L.tree[2], haze, 0.36), null, M.land === 'canyon' ? 7 : 0);
  }
  // the ground: bands of grass that get wider towards you
  for (let y = H + 6; y < h; y++) { if (y % 8 === 0) yield; const u = (y - H - 6) / (h - H - 6), wave = Math.sin(Math.sqrt(u) * 21) * 0.12; for (let x = 0; x < w; x++) { const v = 0.74 - u * 0.42 + wave + (n1(x / (9 + u * 24), y / (3 + u * 15)) - 0.5) * 0.52 + (FR_BAYER[(x & 3) + ((y & 3) << 2)] - 0.5) * 0.14; px(x, y, L.ground[v > 0.72 ? 3 : v > 0.42 ? 2 : v > 0.2 ? 1 : 0]); } }
  if (M.land === 'coast') { for (let x = 0; x < w; x++) { const y = H + 5 + Math.sin(x / 11) * 2; px(x, y - 3, L.water[2], 1, 3); px(x, y, '#FFFFFF', 1, 2); px(x, y + 2, mix(L.ground[0], '#6B4A2A', 0.25), 1, 1); } }
  // plants: a wall of them in the distance, single ones to the sides
  const tree = (k, x, y, z = 1) => { const im = frPlant(k, L, rnd)[0], a = Math.round(im.width * z), b = Math.round(im.height * z); g.drawImage(im, Math.round(x - a / 2), Math.round(y - b + 1), a, b); };
  const kinds = L.trees, any = () => kinds[(rnd() * kinds.length) | 0];
  if (M.land !== 'coast') for (let x = -4; x < w + 8; x += M.land === 'canyon' || M.land === 'volcano' ? 17 + rnd() * 12 : 12 + rnd() * 6) { yield; g.globalAlpha = 0.2; oval(x + 2, H + 12, 9, 2, '#0E1630'); g.globalAlpha = 1; tree(any(), x, H + 9 + rnd() * 5); }
  for (const [x, y] of [[4 + rnd() * 12, H + 34], [w - 6 - rnd() * 10, H + 27], [22 + rnd() * 14, H + 20], [w - 26 - rnd() * 16, H + 17]]) { g.globalAlpha = 0.22; oval(x + 3, y, 12, 3, '#0E1630'); g.globalAlpha = 1; tree(any(), x, y); }
  yield;
  // little things in the grass, larger the nearer they are
  const tufts = frTuft(L, rnd);
  for (let k = 0; k < 74; k++) { const u = rnd() ** 0.8, y = H + 26 + u * (h - H - 30), x = rnd() * w, c = L.bloom[(n2(x / 24, y / 24) * 3) | 0]; if (n1(x / 19 + 30, y / 15) > 0.55) { px(x, y - 1, frHex6(c), 2, 1); px(x - 1, y, frHex6(c), 4, 2); px(x, y + 2, frHex6(c), 2, 1); px(x, y, '#FFF3B0', 2, 2); } else { px(x - 2, y - 2, L.ground[0], 1, 2); px(x, y - 1, L.ground[0], 1, 2); px(x + 2, y - 2, L.ground[0], 1, 2); } }
  if (o.sign === 'drought') { g.globalAlpha = 0.4; px(0, H + 6, '#D9A441', w, h); g.globalAlpha = 1; }
  if (o.duel) for (const [x, y, a, b] of [[137, 212, 54, 10], [49, 287, 64, 14]]) {
    g.globalAlpha = 0.22; oval(x + 2, y + 3, a + 2, b + 1, '#0E1630'); g.globalAlpha = 1;
    oval(x, y, a, b, L.road[0]); oval(x, y - 1, a - 1, b - 1, L.road[1]); oval(x, y - 1, a - 4, b - 2, L.road[2]); oval(x - a * 0.12, y - 2, a * 0.66, b * 0.55, L.road[3]);
    for (let k = 0; k < 22; k++) { const q = rnd() * 6.3; px(x + Math.cos(q) * a * rnd() * 0.85, y - 1 + Math.sin(q) * b * rnd() * 0.75, L.road[1], 2, 1); }
    for (const q of [2.6, 2.95, 3.4, 5.9, 6.2, 0.35, 0.8]) g.drawImage(tufts[0], Math.round(x + Math.cos(q) * a - 5), Math.round(y + Math.sin(q) * b - 7));
  }
  if (o.pool) {
    const cx = 98, cy = 330, a = 97, b = 46, W = ['#2F7FB8', '#4BA3D3', '#79C8E8', '#C9F1FB'], T = ['#4B5262', '#6E7787', '#959EAD', '#C2C9D4'];
    for (let y = -b; y <= b; y++) { const s = Math.round(a * Math.sqrt(1 - (y / (b + 0.5)) ** 2)); for (let x = -s; x <= s; x++) { const q = (x / (a - 9)) ** 2 + (y / (b - 8)) ** 2, d = FR_BAYER[((cx + x) & 3) + (((cy + y) & 3) << 2)] - 0.5; px(cx + x, cy + y, q > 1 ? T[y < -b * 0.3 ? 1 : 2] : q > 0.93 ? W[0] : W[n1((cx + x) / 26, y / 7) + d * 0.3 - y / 190 > 0.56 ? 2 : 1]); } }
    for (let k = 0; k < 26; k++) { const q = rnd() * 6.3, u = rnd() * 0.75; px(cx + Math.cos(q) * a * u, cy + Math.sin(q) * b * u, W[3], 4 + rnd() * 9); }
    // stones around it, the near ones last
    const ring = Array.from({ length: 30 }, (_, k) => (k / 30) * 6.283).sort((p, q) => Math.sin(p) - Math.sin(q));
    for (const q of ring) { const x = cx + Math.cos(q) * (a - 3), y = cy + Math.sin(q) * (b - 2), r = 7 + rnd() * 6, t = r * (0.6 + rnd() * 0.25); oval(x, y + 2, r + 1, Math.round(t), '#2B3040'); for (let v = -Math.round(t); v <= t; v++) { const s = Math.round(r * Math.sqrt(1 - (v / (t + 0.5)) ** 2)); for (let u = -s; u <= s; u++) { const l = -v / t * 0.6 - u / r * 0.4 + (FR_BAYER[((x + u + 40) & 3) + (((y + v) & 3) << 2)] - 0.5) * 0.4; px(x + u, y + v, l > 0.5 ? T[3] : l > -0.05 ? T[2] : T[1]); } } }
  }
  if (!o.bare) for (const [x, y, z] of [[-6, h + 6, 3], [18, h + 10, 3], [w - 34, h + 9, 3], [w - 14, h + 4, 4], [w - 58, h + 14, 3]]) g.drawImage(tufts[0], x, y - 11 * z, 11 * z, 11 * z);
  // the light, and what falls from the sky
  const [lc, ls] = hour === 'blood' ? ['#8E1220', 0.42] : FR_HOURS[hour];
  g.globalCompositeOperation = 'multiply';
  if (ls) for (let y = 0; y < h; y++) { g.globalAlpha = ls * (0.35 + 0.58 * Math.max(0, Math.min(1, (y - 90) / 90))); px(0, y, lc, w); }
  if (grim) { g.globalAlpha = 0.24; px(0, 0, M.sky === 'ash' ? '#8A7F80' : '#7F93B8', w, h); }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  if (M.sky === 'rain') { g.globalAlpha = 0.55; for (let k = 0; k < 120; k++) { const x = rnd() * w, y = rnd() * h; px(x, y, '#CFE4FF', 1, 5); px(x + 1, y - 4, '#CFE4FF', 1, 4); } }
  if (M.land === 'snow' || M.sky === 'blizzard') for (let k = 0; k < (M.sky ? 170 : 70); k++) px(rnd() * w, rnd() * h, '#FFFFFF', M.sky ? 3 : rnd() > 0.6 ? 2 : 1, M.sky ? 1 : rnd() > 0.6 ? 2 : 1);
  if (M.land === 'blossom') for (let k = 0; k < 40; k++) px(rnd() * w, rnd() * h, ['#FFC1D8', '#FF9CC2', '#FFFFFF'][k % 3], 2, 1 + (k % 2));
  if (M.land === 'autumn') for (let k = 0; k < 24; k++) px(rnd() * w, 90 + rnd() * h, ['#E0562B', '#F2A33A', '#B44E1D'][k % 3], 2, 1 + (k % 2));
  if (M.land === 'volcano') for (let k = 0; k < 44; k++) px(rnd() * w, 60 + rnd() * h, ['#FFE680', '#FF8226', '#DB3F15'][k % 3], 1 + (k % 5 === 0), 1);
  if (M.land === 'murk' || (M.land === 'meadow' && late)) for (let k = 0; k < 18; k++) { const x = rnd() * w, y = H - 20 + rnd() * 170, c = M.land === 'murk' && k % 3 === 0 ? '#C77DFF' : '#CFFF7A'; g.globalAlpha = 0.4; px(x - 1, y - 1, c, 3, 3); g.globalAlpha = 1; px(x, y, '#FBFFE0'); }
  g.globalAlpha = 1;
  // mist lies in long bands over the ground and thins out upwards
  if (M.sky === 'mist' || o.sign === 'fog') {
    const thick = o.sign === 'fog' ? 0.3 : 0, c = late ? '#8C9AC8' : '#FFFFFF';
    for (let y = 70; y < h; y++) {
      if (y % 12 === 0) yield;
      const near = Math.exp(-(((y - H - 14) / (thick ? 95 : 52)) ** 2));
      for (let x = 0; x < w; x++) { const v = (n2(x / 34, y / 7 + 60) * 0.75 + n1(x / 12, y / 4) * 0.25 + thick) * near + (FR_BAYER[(x & 3) + ((y & 3) << 2)] - 0.5) * 0.09; if (v > 0.3) { g.globalAlpha = v > 0.52 ? 0.66 : v > 0.41 ? 0.46 : 0.24; px(x, y, c); } }
    }
    g.globalAlpha = 1;
  }
  yield;
  const url = cv.toDataURL();
  if (FR_SCENES.size > 7) FR_SCENES.delete(FR_SCENES.keys().next().value);
  FR_SCENES.set(key, url);
  return url;
}
