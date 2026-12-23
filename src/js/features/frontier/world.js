/* ---------------- Battle Frontier: the land a floor lies in ----------------
   The map is a small pixel-art world, painted by code: two CSS pixels are one pixel of the picture (FR_PX), so a floor
   is only about 195 x 1300 of them. frWorld() paints the ground of a whole floor once and says what grows on it;
   frLive() draws everything that moves on a second canvas, about 14 times a second: water, trees in the wind, weather,
   lights at night, and the clouds over land nobody has seen yet. */
const FR_PX = 2, FR_WW = FR_W / FR_PX, FR_PAD = 260; // width of the picture, and land above and below the outermost rooms
// which lands a Gym's type can lie in; a floor draws one of them (frMood)
const FR_LAND_OF = { 1: ['meadow', 'autumn', 'coast'], 2: ['canyon', 'autumn', 'meadow'], 3: ['meadow', 'coast', 'blossom'], 4: ['murk', 'autumn', 'meadow'], 5: ['canyon', 'coast', 'volcano'], 6: ['canyon', 'snow', 'volcano'], 7: ['meadow', 'blossom', 'autumn'], 8: ['murk', 'snow', 'autumn'], 9: ['autumn', 'canyon', 'snow'], 10: ['volcano', 'canyon', 'autumn'], 11: ['coast', 'meadow', 'snow'], 12: ['meadow', 'blossom', 'autumn', 'coast'], 13: ['autumn', 'meadow', 'canyon'], 14: ['blossom', 'murk', 'snow'], 15: ['snow'], 16: ['canyon', 'volcano', 'snow'], 17: ['murk', 'autumn', 'volcano'], 18: ['blossom', 'meadow', 'snow'] };
// colours from dark to light. wet: how much water, high: how much raised ground, dense: how thick the forest is,
// trees: what grows, air: what drifts through it
const FR_LANDS = {
  meadow: { ground: ['#4C9A4A', '#5FB054', '#74C260', '#93D674'], road: ['#9C7747', '#C9A268', '#DEBE82', '#EFD8A2'], tree: ['#173F33', '#236943', '#369257', '#62BC67'], wood: ['#3E2A20', '#6B4A33'], water: ['#2768B4', '#3A8BD6', '#5CADEB', '#D2F3FF'], bloom: ['#F2574E', '#FFD24A', '#FFFFFF'], wet: 0.6, high: 0.66, dense: 0.95, trees: ['round', 'round', 'round', 'pine'], air: 'pollen' },
  coast: { ground: ['#D0AE72', '#E4C88D', '#F1DBA7', '#FBECC6'], road: ['#9A7646', '#BC965F', '#CFAB74', '#DDBE8B'], tree: ['#14493C', '#1F7450', '#3B9F5F', '#7CCB74'], wood: ['#5A3D28', '#8D6540'], water: ['#1479BC', '#2499D6', '#4CBDE8', '#E2FBFF'], bloom: ['#FF7E6B', '#FFF', '#FFC75A'], grass: ['#4E7A34', '#6E9C44', '#97C25C', '#C6E584'], wet: 0.44, high: 0.9, dense: 0.34, trees: ['palm', 'palm', 'bush'], air: 'gulls' },
  canyon: { ground: ['#B06A3B', '#C67F4A', '#D8975F', '#E8B47C'], road: ['#8A5431', '#DDAE79', '#EBC592', '#F6DBB0'], tree: ['#4B2D20', '#7D4C2F', '#A66C41', '#CF9760'], wood: ['#3A2418', '#6A442B'], water: ['#2B7F9E', '#3FA2B8', '#66C2CB', '#DDF7F2'], bloom: ['#F2C14A', '#E86A4A', '#FFF1D0'], grass: ['#6B4420', '#9A6A2C', '#C6953F', '#EBC76C'], wet: 0.72, high: 0.5, dense: 0.62, trees: ['rock', 'cactus', 'rock', 'dry'], air: 'dust' },
  snow: { ground: ['#B4CEE6', '#CFE2F2', '#E4F0FA', '#FFFFFF'], road: ['#7F9ABA', '#A9C0D8', '#BFD2E5', '#D6E4F1'], tree: ['#163B47', '#235A62', '#3C7F80', '#F4FBFF'], wood: ['#39302F', '#5F4C44'], water: ['#6BA6D2', '#8CC1E4', '#B2DAF1', '#FFFFFF'], bloom: ['#8AB9E0', '#C9E2F4', '#FFF'], wet: 0.62, high: 0.56, dense: 0.8, trees: ['fir', 'fir', 'fir', 'snowrock'], air: 'snow' },
  volcano: { ground: ['#382B31', '#4B3B42', '#5E4B51', '#776065'], road: ['#241A1F', '#7E6156', '#977767', '#B2917E'], tree: ['#150E12', '#2B1E23', '#42302F', '#6A4B42'], wood: ['#150E12', '#33252A'], water: ['#A81D0C', '#DB3F15', '#FF8226', '#FFE680'], bloom: ['#FF8A2B', '#E4491A', '#8A6F72'], grass: ['#2A1D1C', '#5C3A2C', '#8E5634', '#C8803F'], wet: 0.6, high: 0.52, dense: 0.5, trees: ['dead', 'ashrock', 'dead', 'ashrock'], air: 'embers', lava: 1 },
  murk: { ground: ['#34424A', '#415358', '#516767', '#6A827B'], road: ['#3A3340', '#655A69', '#7C7080', '#978A99'], tree: ['#17162C', '#29284C', '#3F3C6C', '#655E94'], wood: ['#17131F', '#3B3040'], water: ['#33285A', '#4C3D80', '#6D58A6', '#BFA9EC'], bloom: ['#B9F26B', '#C77DFF', '#7BE0D0'], grass: ['#12302F', '#1F5450', '#35807A', '#6FBBA6'], wet: 0.54, high: 0.7, dense: 0.86, trees: ['twisted', 'dead', 'twisted', 'shroom'], air: 'wisps' },
  blossom: { ground: ['#62AC66', '#79C076', '#94D28A', '#B5E4A4'], road: ['#A17E69', '#D3B197', '#E5CAB3', '#F4E2D1'], tree: ['#7A2C57', '#C5558B', '#EB86AF', '#FFC1D8'], wood: ['#3F2A2C', '#6E4A44'], water: ['#3577BF', '#4C9ADC', '#77BCEF', '#E4F7FF'], bloom: ['#FF9CC2', '#FFFFFF', '#FFE17A'], grass: ['#1F5A40', '#2F8354', '#4FAE66', '#8ED688'], wet: 0.58, high: 0.68, dense: 0.8, trees: ['round', 'round', 'willow'], air: 'petals' },
  autumn: { ground: ['#98963F', '#B2AD4D', '#C8C160', '#DED67E'], road: ['#8D6A40', '#C39C66', '#D8B680', '#EAD09E'], tree: ['#6A2A14', '#B44E1D', '#DF7B28', '#FAB04A'], wood: ['#3C271B', '#6A4830'], water: ['#2C6E9E', '#4090BC', '#66B0D2', '#DDF4FA'], bloom: ['#E0562B', '#FFD24A', '#FFF3C4'], grass: ['#6B4E16', '#A67C22', '#D3A83A', '#F4D675'], wet: 0.64, high: 0.62, dense: 0.84, trees: ['round', 'round', 'pine', 'round'], air: 'leaves' },
  league: { ground: ['#27324F', '#314063', '#3E4F77', '#52658F'], road: ['#2B3049', '#737A98', '#8D94B0', '#AEB5CB'], tree: ['#0F172D', '#1A2745', '#283A60', '#43588A'], wood: ['#141626', '#2D3048'], water: ['#1B2F66', '#2A4688', '#4568AE', '#C7DAFF'], bloom: ['#8FB4FF', '#FFF', '#C6A8FF'], grass: ['#122A45', '#1F4666', '#356B8C', '#6FA8C2'], wet: 0.62, high: 0.5, dense: 0.9, trees: ['pine', 'pine', 'column', 'pine'], air: 'stars', cobble: 1 },
};
// the hours of a day: a colour over everything, how strong it is, and how bright the lamps burn
const FR_HOURS = { day: ['#FFFFFF', 0, 0], dawn: ['#FFB7A0', 0.16, 0.25], gold: ['#FFB347', 0.17, 0.1], dusk: ['#8A3F8C', 0.3, 0.65], night: ['#16205C', 0.5, 1] };
// what the sky can do in each land besides its own weather
const FR_SKIES = { meadow: ['rain', 'mist'], coast: ['rain', 'mist'], canyon: ['dust'], snow: ['blizzard', 'mist'], volcano: ['ash'], murk: ['rain', 'mist'], blossom: ['rain', 'mist'], autumn: ['rain', 'mist', 'wind'], league: ['mist'] };
// Rolls what a floor looks like, once, when it is made: no land twice in a row, later floors more often in the dark.
function frMood(run, type, last) {
  const f = run.floor, end = f >= FR_FLOORS - 1, lands = FR_LAND_OF[type] || ['meadow'], pick = lands.filter((x) => x !== last && (f > 1 || (x !== 'volcano' && x !== 'murk')));
  const hours = end ? ['night'] : f < 2 ? ['day', 'day', 'day', 'gold', 'dawn'] : f < 6 ? ['day', 'day', 'dawn', 'gold', 'dusk', 'night'] : ['day', 'gold', 'dusk', 'dusk', 'night', 'night'], land = end ? 'league' : frRand(pick.length ? pick : lands);
  return { land, hour: frRand(hours), sky: Math.random() < 0.34 ? frRand(FR_SKIES[land]) : '', wet: Math.random(), dense: Math.random(), high: Math.random(), seed: frInt(1, 1e9) };
}

const frMul32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
// smooth noise from 0 to 1 that repeats every 64 steps
function frNoise(rnd) {
  const g = new Float32Array(4096).map(() => rnd());
  const at = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b), i = X & 63, j = (Y & 63) << 6, k = (X + 1) & 63, l = ((Y + 1) & 63) << 6; return (g[i + j] * (1 - u) + g[k + j] * u) * (1 - w) + (g[i + l] * (1 - u) + g[k + l] * u) * w; };
  return (x, y) => at(x, y) * 0.6 + at(x * 2.1 + 17, y * 2.1 + 5) * 0.28 + at(x * 4.3 + 3, y * 4.3 + 29) * 0.12;
}
const frRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const frHex6 = (h) => (h.length === 4 ? `#${h[1]}${h[1]}${h[2]}${h[2]}${h[3]}${h[3]}` : h);
const frCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const FR_BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((x) => x / 16);

/* ---- the ways between the rooms ---- */
// a winding way, the same every time: its four Bézier points, x in percent of the width and y in CSS pixels
function frWay(N, i, j) {
  const a = N[i], z = N[j], w = ((a.w || 0) + (z.w || 0) || 9) * 2.3, dx = ((z.px - a.px) * FR_W) / 100, dy = z.py - a.py, l = Math.hypot(dx, dy) || 1, ox = ((-dy / l) * w * 100) / FR_W, oy = (dx / l) * w;
  return [[a.px, a.py], [a.px + (z.px - a.px) * 0.3 + ox, a.py + dy * 0.3 + oy], [a.px + (z.px - a.px) * 0.7 - ox, a.py + dy * 0.7 - oy], [z.px, z.py]];
}
const frOnWay = (B, k) => [0, 1].map((c) => (1 - k) ** 3 * B[0][c] + 3 * (1 - k) ** 2 * k * B[1][c] + 3 * (1 - k) * k * k * B[2][c] + k ** 3 * B[3][c]);

/* ---- what grows ---- */
// every plant is a little canvas with its foot in the middle of the bottom edge; two pictures, the second one leaning
// in the wind. Round shapes are lit from the upper left in four tones with a dark rim.
function frPlant(kind, L, rnd) {
  const C = L.tree.map(frHex6), W = L.wood.map(frHex6), w = 30, h = 36, cv = frCanvas(w, h), g = cv.getContext('2d'), px = (x, y, c, a = 1, b = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), a, b); };
  // balls: [x, y, r]; tones by the light on each ball
  const blob = (balls, tone = C, rough = 0.5) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let best = -1, lit = 0;
      for (const [bx, by, r] of balls) { const dx = (x + 0.5 - bx) / r, dy = (y + 0.5 - by) / r, q = dx * dx + dy * dy; if (q > 1) continue; const z = Math.sqrt(1 - q) * r + by * 0.15; if (z > best) { best = z; lit = -dx * 0.45 - dy * 0.75 + Math.sqrt(1 - q) * 0.45; } }
      if (best < 0) continue;
      const v = lit + (rnd() - 0.5) * rough * 0.5 + (FR_BAYER[(x & 3) + ((y & 3) << 2)] - 0.5) * 0.34;
      px(x, y, v > 0.72 ? tone[3] : v > 0.22 ? tone[2] : tone[1]);
    }
  };
  const rim = (c = C[0]) => { const d = g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0, out = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) out.push([x, y]); out.forEach(([x, y]) => px(x, y, c)); };
  const m = w / 2;
  if (kind === 'round') { const r = 7 + rnd() * 1.6; px(m - 2, h - 9, W[1], 4, 8); px(m + 1, h - 9, W[0], 1, 8); blob([[m, h - 21, r + 1], [m - 6, h - 16, r - 1.4], [m + 6, h - 16, r - 1.4], [m, h - 13, r - 1], [m - 3, h - 25, r - 3], [m + 4, h - 24, r - 3]]); rim(); }
  if (kind === 'pine' || kind === 'fir') {
    px(m - 1, h - 6, W[1], 3, 5);
    const tiers = kind === 'fir' ? 4 : 3 + (rnd() > 0.5 ? 1 : 0);
    for (let k = tiers - 1; k >= 0; k--) { const top = h - 30 + (4 - tiers) * 5 + k * 6, rows = 10; for (let y = 0; y < rows; y++) { const half = 1 + ((y + 1) * (4.2 + k * 1.5)) / rows; for (let x = -Math.round(half); x <= Math.round(half); x++) { const e = (x + half) / (2 * half), v = 1 - e + (FR_BAYER[((x + 40) & 3) + ((y & 3) << 2)] - 0.5) * 0.5 - y / rows * 0.35; let c = v > 0.72 ? C[kind === 'fir' ? 2 : 3] : v > 0.3 ? C[2] : C[1]; if (kind === 'fir' && y < 5 - Math.abs(x) * 0.45 + rnd() * 1.4) c = v > 0.35 ? '#FFFFFF' : '#CFE2F2'; px(m + x, top + y, c); } } }
    rim();
  }
  if (kind === 'palm') {
    const lean = rnd() > 0.5 ? 1 : -1; let tx = m, ty = h - 2;
    for (let k = 0; k < 20; k++) { tx = m + lean * Math.sin(k / 13) * 4.5; ty = h - 2 - k; px(tx - 1, ty, k % 3 ? W[1] : W[0], 3); }
    for (const [ax, dy] of [[-10, 3], [10, 3], [-9, -3], [9, -3], [-5, -6], [5, -6], [-6, 7], [6, 7]]) for (let k = 0; k <= 10; k++) { const q = k / 10, X = tx + ax * q, Y = ty + dy * q + q * q * 5 - Math.sin(q * 3) * 2.4; px(X, Y, q < 0.5 ? C[3] : C[2], 2); px(X, Y + 1, q > 0.8 ? C[1] : C[2], 2); if (k % 2) px(X, Y + 2, C[1]); }
    px(tx - 1, ty + 1, '#7A4A2A', 2, 2); px(tx + 1, ty + 2, '#8F5A34', 2, 2); rim();
  }
  if (kind === 'willow') { px(m - 2, h - 13, W[1], 4, 12); px(m + 1, h - 13, W[0], 1, 12); blob([[m, h - 23, 8.5], [m - 6, h - 20, 6], [m + 6, h - 20, 6]]); for (let k = 0; k < 13; k++) { const X = m - 11 + k * 1.8, l = 6 + rnd() * 7; for (let y = 0; y < l; y++) px(X, h - 19 + y, y > l - 3 ? C[3] : y % 3 ? C[2] : C[1]); } rim(); }
  if (kind === 'bush') { blob([[m - 4, h - 6, 5], [m + 4, h - 6, 5], [m, h - 8, 5.5]]); rim(); }
  if (['rock', 'snowrock', 'ashrock'].includes(kind)) {
    const T = kind === 'snowrock' ? ['#4A5E78', '#7088A6', '#93AAC6', '#FFFFFF'] : kind === 'ashrock' ? ['#170F13', '#392B31', '#54424A', '#78626A'] : [C[0], C[1], C[2], C[3]], tall = 11 + rnd() * 9, half = 7 + rnd() * 3;
    for (let y = 0; y < tall; y++) { const q = y / tall, a = half * (0.42 + 0.58 * Math.sqrt(q)) + (rnd() - 0.5); for (let x = -Math.round(a); x <= Math.round(a); x++) { const v = 0.95 - (x + a) / (2 * a) - q * 0.3 + (FR_BAYER[((x + 40) & 3) + ((y & 3) << 2)] - 0.5) * 0.28; px(m + x, h - 1 - tall + y, (kind === 'snowrock' && y < 3 + rnd()) || v > 0.68 ? T[3] : v > 0.34 ? T[2] : T[1]); } }
    for (let k = 0; k < 2; k++) { const X = m - 3 + rnd() * 7; for (let y = 0; y < 5; y++) px(X + (y % 2), h - 9 + y, T[0]); } rim(T[0]);
  }
  if (kind === 'cactus') { const K = ['#17402F', '#2B6B45', '#46935A', '#7ABD73']; const col = (x, y0, y1, r) => { for (let y = y0; y < y1; y++) { px(x - r, y, K[3]); px(x - r + 1, y, y % 3 ? K[2] : K[3], r); px(x + 1, y, K[1], r); } }; col(m, h - 23, h - 1, 2); col(m - 7, h - 17, h - 11, 1); px(m - 7, h - 11, K[2], 6, 2); col(m + 7, h - 20, h - 13, 1); px(m + 2, h - 13, K[1], 6, 2); px(m - 1, h - 24, '#F2719A', 2); rim(K[0]); }
  if (kind === 'dry') { for (const [ax, ay] of [[-7, -9], [7, -10], [-3, -13], [4, -14], [0, -11], [-9, -5], [9, -5]]) for (let k = 0; k <= 9; k++) px(m + (ax * k) / 9, h - 2 + (ay * k) / 9, k < 4 ? '#7A5230' : k < 8 ? '#A87B45' : '#D0A765'); }
  if (kind === 'dead' || kind === 'twisted') {
    const T = kind === 'dead' ? [C[0], C[2], C[3]] : [W[0], W[1], '#5C4A62'], arm = (x, y, a, l, t) => { for (let k = 0; k < l; k++) { x += Math.cos(a); y += Math.sin(a); a += (rnd() - 0.5) * 0.5; px(x - t / 2, y, t > 2 && k % 3 ? T[1] : T[2], Math.max(1, Math.round(t))); if (t > 1.6) px(x + t / 2 - 1, y, T[0]); if (k === Math.floor(l * 0.5) && l > 6) { arm(x, y, a - 0.8, l * 0.55, t * 0.6); arm(x, y, a + 0.8, l * 0.55, t * 0.6); } } };
    arm(m, h, -Math.PI / 2 + (rnd() - 0.5) * 0.3, 21, 4);
    if (kind === 'twisted') blob([[m - 6, h - 24, 5], [m + 6, h - 22, 5.5], [m, h - 27, 6]]);
    rim(C[0]);
  }
  if (kind === 'shroom') { const T = rnd() > 0.5 ? ['#3A1750', '#8A3FB8', '#B66BE0', '#E3B4FF'] : ['#0F3F47', '#1F8A8C', '#3FBDB4', '#A6F2E0']; px(m - 2, h - 10, '#CFC2D8', 4, 9); px(m + 1, h - 10, '#9A8BA8', 1, 9); for (let y = 0; y < 8; y++) { const a = Math.sqrt(1 - ((7 - y) / 8) ** 2) * 9; for (let x = -Math.round(a); x <= Math.round(a); x++) px(m + x, h - 17 + y, y < 2 || (x < -2 && y < 4) ? T[3] : x > 3 ? T[1] : T[2]); } px(m - 4, h - 14, '#fff', 2, 2); px(m + 2, h - 15, '#fff', 2, 1); rim(T[0]); }
  if (kind === 'column') { const T = ['#141C38', '#46557F', '#6D7DA8', '#A4B2D4']; px(m - 5, h - 4, T[1], 10, 3); px(m - 5, h - 4, T[3], 10); for (let y = 0; y < 22; y++) { px(m - 3, h - 26 + y, T[3]); px(m - 2, h - 26 + y, T[2], 3); px(m + 1, h - 26 + y, T[1], 2); } if (rnd() > 0.5) { px(m - 5, h - 29, T[2], 10, 3); px(m - 5, h - 29, T[3], 10); } else px(m - 3, h - 27, T[2], 3); rim(T[0]); }
  // the same again with its upper part one pixel to the right
  const lean = frCanvas(w, h), q = lean.getContext('2d'), still = ['rock', 'snowrock', 'ashrock', 'column', 'cactus'].includes(kind), mid = kind === 'bush' ? h - 7 : h - 15;
  if (still) q.drawImage(cv, 0, 0); else { q.drawImage(cv, 0, 0, w, mid, 1, 0, w, mid); q.drawImage(cv, 0, mid, w, h - mid, 0, mid, w, h - mid); }
  return [cv, lean];
}

/* ---- the places ---- */
const FR_FOLK = `....KKKK....
..KKHHHHKK..
..KHHHHHHK..
.KHHHHHHHhK.
.KKKKKKKKKK.
..KSSSSSSK..
..KSESSESK..
..KSSSSSSK..
...KSSSsK...
..KKCCCCKK..
.KCCCCCCCcK.
.KCKCCCCKcK.
.KSKCCCCKSK.
..KKCCCcKK..
...KPPPpK...
...KPKKpK...
...KPKKpK...
..KBBKKBBK..
..KKKK.KKKK.`.split('\n');
const FR_SKULL = `..KKKKKKK..
.KWWWWWWwK.
KWWWWWWWWwK
KWKKWWKKWwK
KWKKWWKKWwK
KWWWKKWWWwK
.KWWWWWWwK.
..KWKWKwK..
..KKKKKKK..`.split('\n');
const FR_CLOTHES = [['#E0503A', '#A8321F', '#3A5FA8'], ['#3B78C8', '#25508F', '#5A4A3A'], ['#4FA05A', '#2F6E3C', '#8A6A3F'], ['#E6A63A', '#AE7420', '#4A5568'], ['#8C5CC0', '#613C8C', '#39415A']];
// a place as a picture with its foot at the bottom centre. o: t type of the Gym, done, open, seed.
// Also says what happens there: lights [x, y, radius, colour] from the foot, and fx for frLive.
function frPlaceArt(kind, o, L) {
  const w = 84, h = 78, cv = frCanvas(w, h), g = cv.getContext('2d'), m = w / 2, lights = [], fx = [];
  const px = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), a, b); };
  const map = (rows, x, y, pal) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (pal[c]) px(x + i, y + j, 1, 1, pal[c]); }));
  const rim = (c = '#1B1626') => { const d = g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0, out = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) out.push([x, y]); out.forEach(([x, y]) => px(x, y, 1, 1, c)); };
  const mix = (a, b, k) => { const A = frRgb(a), B = frRgb(b); return `#${A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join('')}`; };
  const tones = (c) => [mix(c, '#120C1E', 0.55), mix(c, '#1A1230', 0.28), c, mix(c, '#FFFFFF', 0.34)];
  // a house from the front with its roof seen from above, like in the games
  const house = (cx, by, W, wall, roof, R, T, more = {}) => {
    const x0 = Math.round(cx - W / 2), top = by - wall;
    px(x0, top, W, wall, T[2]); px(x0, top, 2, wall, T[3]); px(x0 + W - 4, top, 4, wall, T[1]);
    for (let y = top + 6; y < by - 2; y += 5) px(x0 + 2, y, W - 6, 1, mix(T[2], T[1], 0.35));
    px(x0, by - 3, W, 3, T[1]); px(x0, top, W, 3, T[0]);
    for (let r = 0; r < roof; r++) {
      const q = r / roof, inset = Math.round((1 - q) ** 1.6 * (more.steep || 6)), y = top - roof + r + 2, a = x0 - 4 + inset, b = W + 8 - 2 * inset;
      px(a, y, b, 1, r < 2 ? R[3] : r % 4 === 3 ? R[1] : R[2]); px(a, y, 2, 1, R[3]); px(a + b - Math.round(b * 0.16), y, Math.round(b * 0.16), 1, r % 4 === 3 ? R[0] : R[1]);
      if (r % 4 !== 3) for (let k = (Math.floor(r / 4) % 2) * 4 + 3; k < b - 3; k += 8) px(a + k, y, 1, 1, R[1]);
    }
    px(x0 - 4, top + 1, W + 8, 2, R[0]);
  };
  const windowAt = (x, y, a = 7, b = 7) => { px(x - 1, y - 1, a + 2, b + 2, '#4A4258'); px(x, y, a, b, o.done ? '#53627E' : o.night ? '#FFC65C' : '#9FDCF5'); px(x, y, a, 2, o.done ? '#6A7A98' : o.night ? '#FFF0B8' : '#DDF6FF'); px(x + (a >> 1), y, 1, b, '#4A4258'); if (!o.done) lights.push([x + a / 2 - m, y + b / 2 - h, 15, '#FFD98A']); fx.push(['window', x - m, y - h, a, b]); };
  const doorAt = (x, by, a, b, c = '#7A5236') => { px(x - 1, by - b - 1, a + 2, b + 1, '#3A2C38'); px(x, by - b, a, b, c); px(x, by - b, a, 2, mix(c, '#FFFFFF', 0.3)); px(x + a - 3, by - (b >> 1), 1, 2, '#FFE08A'); };
  const W = tones('#EDE6DA'), S = tones('#8E93A4');
  if (kind === 'center') {
    house(m, h - 1, 48, 22, 24, tones('#E5484D'), W);
    px(m - 9, h - 41, 18, 16, '#FFFFFF'); px(m - 9, h - 27, 18, 2, '#D5CFC6'); px(m - 2, h - 39, 5, 12, '#E5484D'); px(m - 6, h - 35, 13, 4, '#E5484D');
    windowAt(m - 19, h - 17); windowAt(m + 12, h - 17); doorAt(m - 6, h - 1, 13, 14, '#B7DCEB'); px(m, h - 15, 1, 14, '#4A4258'); lights.push([0, -8, 26, '#FFE3B0']);
  } else if (kind === 'mart') {
    house(m, h - 1, 46, 21, 20, tones('#2F7FD0'), W);
    for (let k = 0; k < 8; k++) { px(m - 24 + k * 6, h - 22, 6, 5, k % 2 ? '#FFFFFF' : '#2F7FD0'); px(m - 24 + k * 6, h - 17, 6, 1, k % 2 ? '#CBD6E2' : '#1F5A9A'); }
    px(m - 9, h - 38, 18, 13, '#FFFFFF'); px(m - 5, h - 32, 10, 6, '#2F7FD0'); px(m - 3, h - 35, 1, 3, '#2F7FD0'); px(m + 2, h - 35, 1, 3, '#2F7FD0'); px(m - 3, h - 36, 6, 1, '#2F7FD0');
    windowAt(m - 19, h - 14, 11, 8); windowAt(m + 9, h - 14, 11, 8); doorAt(m - 5, h - 1, 11, 13, '#B7DCEB'); lights.push([0, -8, 24, '#FFE3B0']);
  } else if (kind === 'lab') {
    house(m, h - 1, 50, 22, 10, tones('#B9C4D2'), tones('#E9EEF3'), { steep: 3 });
    const G = tones('#4FCBB4'); for (let y = 0; y < 13; y++) { const a = Math.sqrt(1 - ((13 - y) / 14) ** 2) * 15; px(m - a, h - 44 + y, a * 2, 1, G[2]); px(m - a, h - 44 + y, 3, 1, G[3]); px(m + a - 4, h - 44 + y, 4, 1, G[1]); } px(m - 6, h - 42, 4, 3, '#E9FFFA'); px(m, h - 44, 1, 13, G[1]); px(m - 15, h - 32, 30, 2, G[0]);
    px(m + 19, h - 44, 2, 15, S[1]); px(m + 17, h - 46, 6, 2, S[3]); fx.push(['blink', 20, -47]);
    windowAt(m - 21, h - 16, 9, 7); windowAt(m + 12, h - 16, 9, 7); doorAt(m - 5, h - 1, 11, 14, '#7F8CA0'); lights.push([0, -38, 26, '#7CF5D6']); fx.push(['smoke', -17, -34, '#9FF0DC']);
  } else if (kind === 'library') {
    const B = tones('#A67B52'), R = tones('#4F6D4A'); house(m, h - 1, 40, 38, 18, R, B, { steep: 12 });
    for (const y of [h - 32, h - 16]) { windowAt(m - 16, y, 7, 9); windowAt(m + 9, y, 7, 9); }
    px(m - 9, h - 36, 18, 12, '#5A3B28'); px(m - 7, h - 34, 6, 8, '#FFF3D6'); px(m + 1, h - 34, 6, 8, '#FFF3D6'); px(m - 1, h - 35, 2, 10, '#C9A878'); for (let k = 0; k < 3; k++) { px(m - 6, h - 32 + k * 2, 4, 1, '#B09A7A'); px(m + 2, h - 32 + k * 2, 4, 1, '#B09A7A'); }
    doorAt(m - 5, h - 1, 11, 14, '#6A3E28'); lights.push([0, -8, 20, '#FFC871']);
  } else if (kind === 'arcade') {
    house(m, h - 1, 52, 26, 8, tones('#5B2D86'), tones('#8B4FC4'), { steep: 2 });
    px(m - 22, h - 48, 44, 18, '#2B1244'); px(m - 20, h - 46, 40, 14, '#F2C230'); px(m - 20, h - 34, 40, 2, '#B98A12');
    for (let k = 0; k < 3; k++) { px(m - 16 + k * 12, h - 44, 9, 9, '#FFFFFF'); px(m - 13 + k * 12, h - 42, 4, 1, '#E5484D'); px(m - 10 + k * 12, h - 41, 1, 2, '#E5484D'); px(m - 11 + k * 12, h - 39, 1, 3, '#E5484D'); }
    fx.push(['bulbs', -22, -49, 44, 19]); windowAt(m - 22, h - 18, 10, 9); windowAt(m + 12, h - 18, 10, 9); doorAt(m - 7, h - 1, 15, 16, '#FF4FA3'); px(m, h - 17, 1, 16, '#3A1550'); lights.push([0, -36, 34, '#FF7EC8'], [0, -8, 22, '#FFB0DE']);
  } else if (kind === 'boss') {
    // the Gym, in the colour of its Leader
    const T = tones(TCOL[o.t] || TCOL[0]), K = tones('#D9DCE6'); house(m, h - 1, 66, 25, 24, T, K);
    for (const x of [m - 29, m - 17, m + 13, m + 25]) { px(x, h - 24, 5, 22, K[3]); px(x + 4, h - 24, 1, 22, K[1]); px(x - 1, h - 25, 7, 2, K[2]); px(x - 1, h - 3, 7, 2, K[1]); }
    for (let y = 0; y < 19; y++) { const a = y < 5 ? y * 2 + 1 : y > 13 ? (18 - y) * 2 + 1 : 10; px(m - a, h - 53 + y, a * 2, 1, '#FFFFFF'); if (y > 1 && y < 17) { const b = Math.max(0, a - 2); px(m - b, h - 53 + y, b * 2, 1, T[2]); px(m - b, h - 53 + y, b, 1, y < 9 ? T[3] : T[2]); } }
    px(m - 9, h - 21, 19, 21, '#2A2436'); if (o.open) { px(m - 8, h - 20, 17, 20, '#FFF1C2'); px(m - 5, h - 17, 11, 17, '#FFFFFF'); lights.push([0, -10, 40, '#FFF1C2']); fx.push(['beam', 0, -10]); } else { px(m - 8, h - 20, 17, 20, T[1]); px(m, h - 20, 1, 20, '#2A2436'); px(m - 8, h - 20, 17, 2, T[2]); if (o.shut) for (let k = 0; k < 6; k++) px(m - 8 + k * 3, h - 20, 1, 20, '#C9CEDB'); if (o.shut) { px(m - 8, h - 14, 17, 1, '#C9CEDB'); px(m - 8, h - 7, 17, 1, '#C9CEDB'); } }
    for (const x of [m - 38, m + 34]) { px(x, h - 30, 1, 30, '#6A6478'); px(x + 1, h - 30, 6, 11, T[2]); px(x + 1, h - 21, 6, 2, T[1]); px(x + 3, h - 27, 2, 3, '#fff'); } lights.push([-24, -8, 18, '#FFE3B0'], [24, -8, 18, '#FFE3B0']);
  } else if (kind === 'treasure') {
    px(m - 17, h - 6, 34, 5, S[2]); px(m - 17, h - 6, 34, 1, S[3]); px(m - 17, h - 2, 34, 1, S[1]); px(m - 13, h - 9, 26, 3, S[3]); px(m - 13, h - 7, 26, 1, S[1]);
    const B = tones('#A5622E'), G = tones('#F0B93A'); px(m - 11, h - 19, 22, 10, B[2]); px(m - 11, h - 11, 22, 2, B[1]); px(m - 11, h - 15, 22, 1, B[1]); for (let y = 0; y < 7; y++) { const a = 11 - (y < 2 ? 2 - y : 0); px(m - a, h - 26 + y, a * 2, 1, y < 2 ? B[3] : B[2]); } px(m - 11, h - 20, 22, 2, B[0]);
    for (const x of [m - 11, m + 8]) { px(x, h - 25, 3, 16, G[2]); px(x, h - 25, 1, 16, G[3]); } px(m - 3, h - 22, 6, 6, G[2]); px(m - 3, h - 22, 6, 1, G[3]); px(m - 1, h - 20, 2, 3, '#4A2A18'); lights.push([0, -16, 22, '#FFE08A']); fx.push(['glint', 0, -20, 15]);
  } else if (kind === 'curse') {
    const T = tones('#5B5470'); for (const x of [m - 20, m + 12]) { px(x, h - 38, 8, 37, T[2]); px(x, h - 38, 2, 37, T[3]); px(x + 6, h - 38, 2, 37, T[1]); for (let y = h - 32; y < h - 3; y += 7) px(x, y, 8, 1, T[1]); px(x - 1, h - 41, 10, 3, T[3]); px(x - 1, h - 4, 10, 3, T[1]); }
    for (let k = 0; k < 40; k++) { const a = Math.PI - (k / 39) * Math.PI; px(m + Math.cos(a) * 16 - 3, h - 40 - Math.sin(a) * 12, 6, 6, k % 5 ? T[2] : T[1]); } for (let y = 0; y < 38; y++) { const a = y < 10 ? Math.sqrt(1 - ((10 - y) / 11) ** 2) * 12 : 12; px(m - a, h - 47 + y + 9, a * 2, 1, y < 14 ? '#1E0B2C' : '#12061C'); }
    map(FR_SKULL, m - 5, h - 62, { K: '#1B1626', W: '#F2EBDD', w: '#BDB2A6' }); fx.push(['flame', -16, -42, '#C77DFF', '#6A2BC0'], ['flame', 16, -42, '#C77DFF', '#6A2BC0'], ['eyes', 0, -22, '#FF4D6D']); lights.push([-16, -44, 20, '#B56BFF'], [16, -44, 20, '#B56BFF']);
  } else if (kind === 'sacrifice') {
    const T = tones('#6B5560'); px(m - 23, h - 9, 46, 8, T[2]); px(m - 23, h - 9, 46, 2, T[3]); px(m - 23, h - 3, 46, 2, T[1]); px(m - 18, h - 14, 36, 5, T[2]); px(m - 18, h - 14, 36, 1, T[3]);
    for (let k = 0; k < 7; k++) { const x = m - 15 + k * 5, t = k % 2 ? 11 : 15; for (let y = 0; y < t; y++) { const a = Math.ceil((y / t) * 2.2); px(x - a, h - 14 - t + y, a, 1, '#F1F3F7'); px(x, h - 14 - t + y, a, 1, '#8E97A8'); } } px(m - 9, h - 13, 5, 2, '#B0202E'); px(m + 3, h - 12, 7, 2, '#B0202E'); px(m + 6, h - 10, 2, 4, '#B0202E');
    fx.push(['flame', -21, -12, '#FF7A4D', '#C22A1E'], ['flame', 21, -12, '#FF7A4D', '#C22A1E']); lights.push([0, -14, 26, '#FF5A4D']);
  } else if (kind === 'dice') {
    // a giant die in a ring of coloured stones
    for (let y = 0; y < 13; y++) { const a = Math.min(12, 2 * y + 1); px(m - a, h - 34 + y * 0.5, a * 2, 1, '#FFFFFF'); } const poly = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
    poly([[m, h - 36], [m + 15, h - 28], [m, h - 20], [m - 15, h - 28]], '#FFFFFF'); poly([[m - 15, h - 28], [m, h - 20], [m, h - 3], [m - 15, h - 11]], '#D8DEEA'); poly([[m + 15, h - 28], [m, h - 20], [m, h - 3], [m + 15, h - 11]], '#A5AFC4');
    const dot = (x, y, a = 3, b = 4) => { px(x + (a > 3 ? 1 : 0), y, a - (a > 3 ? 2 : 0), b, '#D9352B'); px(x, y + 1, a, b - 2, '#D9352B'); }; dot(m - 3, h - 30, 6, 4); for (const [x, y] of [[-12, -23], [-8, -16], [-5, -9]]) dot(m + x, h + y); for (const [x, y] of [[3, -17], [10, -21], [3, -9], [10, -13]]) dot(m + x, h + y); fx.push(['glint', 0, -24, 16]); lights.push([0, -18, 22, '#FFFFFF']);
  } else if (kind === 'event') {
    // a stranger's tent
    const T = tones('#8455C8'), Y = tones('#F0C04A'); for (let y = 0; y < 32; y++) { const a = 2 + (y / 32) ** 1.2 * 21; for (let k = -Math.round(a); k <= Math.round(a); k++) { const band = Math.floor(((k + a) / (2 * a)) * 6) % 2, side = k > a * 0.45; px(m + k, h - 33 + y, 1, 1, band ? (side ? Y[1] : Y[2]) : side ? T[1] : T[2]); } } for (let k = 0; k < 10; k++) px(m - 21 + k * 4.6, h - 2, 3, 2, '#FFFFFF');
    for (let y = 0; y < 17; y++) px(m - 1 - y * 0.35, h - 17 + y, 2 + y * 0.7, 1, '#1C0F2E'); px(m, h - 42, 1, 10, '#6A6478'); px(m + 1, h - 42, 8, 5, '#FF5D5D'); fx.push(['question', 0, -50]); lights.push([0, -9, 22, '#FFCB7A']);
  } else if (kind === 'alpha') {
    const T = L.tree === FR_LANDS.canyon.tree ? tones('#A66C41') : tones('#7B7F8C'); for (let y = 0; y < 30; y++) { const a = Math.sqrt(1 - ((30 - y) / 31) ** 2) * 25; for (let k = -Math.round(a); k <= Math.round(a); k++) { const v = 1 - (k + a) / (2 * a) - (y / 30) * 0.25 + (FR_BAYER[((k + 40) & 3) + ((y & 3) << 2)] - 0.5) * 0.3; px(m + k, h - 31 + y, 1, 1, v > 0.74 ? T[3] : v > 0.36 ? T[2] : T[1]); } } for (let y = 0; y < 19; y++) { const a = Math.sqrt(1 - ((19 - y) / 20) ** 2) * 13; px(m - a, h - 20 + y, a * 2, 1, '#120A12'); } for (const [x, y] of [[-14, -23], [15, -20], [-20, -9]]) px(m + x, h + y, 4, 1, T[0]);
    fx.push(['eyes', 0, -11, '#FF3B30'], ['smoke', 0, -20, '#FF9A6B']); lights.push([0, -10, 24, '#FF6A4D']);
  } else if (kind === 'secret') {
    const T = tones('#6B7180'); for (let y = 0; y < 26; y++) { const a = y < 12 ? Math.sqrt(1 - ((12 - y) / 13) ** 2) * 18 : 18; px(m - a, h - 27 + y, a * 2, 1, y % 6 === 5 ? T[1] : T[2]); px(m - a, h - 27 + y, 3, 1, T[3]); px(m + a - 4, h - 27 + y, 4, 1, T[1]); } for (let y = 0; y < 20; y++) { const a = y < 9 ? Math.sqrt(1 - ((9 - y) / 10) ** 2) * 11 : 11; px(m - a, h - 21 + y, a * 2, 1, '#0D0A16'); } for (let k = 0; k < 4; k++) px(m - 9 + k, h - 5 + k, 18 - 2 * k, 1, '#2A2540'); fx.push(['glint', 0, -12, 9]); lights.push([0, -10, 20, '#9FB4FF']);
  } else if (kind === 'trainer') {
    const c = FR_CLOTHES[o.seed % FR_CLOTHES.length], skin = o.seed % 3 ? '#F6C9A0' : '#B97A50'; map(FR_FOLK, m - 6, h - 20, { K: '#1B1626', H: c[0], h: c[1], S: skin, s: mix(skin, '#8A4A30', 0.3), E: '#1B1626', C: c[0], c: c[1], P: c[2], p: mix(c[2], '#120C1E', 0.3), B: '#F2F2F2' }); return { cv, w, h, lights, fx, bob: 1 };
  } else if (kind === 'meet') {
    // bushes somebody hides behind; frLive puts the shape between them
    for (const [x, y, r] of [[-17, 6, 8], [17, 5, 8], [-8, 4, 6], [8, 4, 6]]) { for (let j = -r; j <= r * 0.7; j++) { const s = Math.round(r * Math.sqrt(1 - (j / (r + 0.5)) ** 2)); for (let k = -s; k <= s; k++) { const v = -j / r * 0.7 - k / r * 0.4 + (FR_BAYER[((k + 40) & 3) + (((j + 40) & 3) << 2)] - 0.5) * 0.4; px(m + x + k, h - y + j, 1, 1, v > 0.55 ? L.tree[3] : v > -0.1 ? L.tree[2] : L.tree[1]); } } }
    if (!o.done) fx.push(['question', 0, -44]);
  } else if (kind === 'fog') {
    // omen of the mist: nobody knows what is there
    const B = tones('#9C6B3F'); px(m - 2, h - 14, 4, 13, B[2]); px(m + 1, h - 14, 1, 13, B[1]); px(m - 13, h - 30, 26, 17, B[2]); px(m - 13, h - 30, 26, 2, B[3]); px(m - 13, h - 15, 26, 2, B[1]); for (const [x, y, a, b] of [[-3, -27, 6, 2], [-4, -26, 2, 2], [2, -26, 2, 3], [0, -23, 3, 2], [-1, -21, 2, 2], [-1, -18, 2, 2]]) px(m + x, h + y, a, b, '#FFF3D6');
  } else if (kind === 'start') {
    const B = tones('#9C6B3F'); for (const x of [m - 17, m + 13]) { px(x, h - 28, 4, 27, B[2]); px(x, h - 28, 1, 27, B[3]); px(x + 3, h - 28, 1, 27, B[1]); } px(m - 21, h - 34, 42, 8, B[2]); px(m - 21, h - 34, 42, 2, B[3]); px(m - 21, h - 28, 42, 2, B[1]); for (let k = 0; k < 5; k++) { px(m - 14 + k * 6, h - 26, 5, 5, ['#F2574E', '#FFD24A', '#4FA05A', '#3B78C8', '#C77DFF'][k]); px(m - 13 + k * 6, h - 21, 3, 1, ['#F2574E', '#FFD24A', '#4FA05A', '#3B78C8', '#C77DFF'][k]); }
  }
  rim();
  return { cv, w, h, lights, fx };
}
// a tuft of tall grass, upright and in the wind
function frTuft(L, rnd) {
  const c = (L.grass || L.tree).map(frHex6), out = [];
  for (const lean of [0, 1]) { const cv = frCanvas(11, 11), g = cv.getContext('2d'), r = frMul32(rnd() * 1e6 + 7); for (const [x, t, d] of [[1, 6, -1], [3, 9, 0], [5, 10, 0], [7, 9, 1], [9, 6, 1]]) for (let y = 0; y < t; y++) { const q = y / t, X = x + (q > 0.55 ? d : 0) + (lean && q > 0.45 ? 1 : 0); g.fillStyle = q > 0.75 ? c[3] : q > 0.35 ? c[2] : c[1]; g.fillRect(X, 10 - y, q > 0.8 ? 1 : 2, 1); } void r; out.push(cv); }
  return out;
}

/* ---- the ground ---- */
// what stands where people walk: how far the forest keeps away from it, and what the floor around it is made of
const FR_ROOMS = { boss: [42, 'paved'], center: [28, 'paved'], mart: [28, 'paved'], lab: [29, 'paved'], library: [26, 'paved'], arcade: [30, 'paved'], wild: [25, 'grass'], trainer: [19, ''], elite: [24, ''], start: [26, ''], fog: [18, ''], meet: [25, ''], fight: [80, ''] };
const frRoomArea = (k) => FR_ROOMS[k] || [25, ''];
let FRW = null; // the world of the floor you are on

/* Painting takes a moment, so the painters are generators: they yield after every few rows. Whoever needs the picture now
   runs one to its end (frPaint); while you look at something else it is painted ahead in slices of a few milliseconds
   between two frames (frAhead), so no tap ever waits for it. slot: 'world' or 'scene' */
const FR_JOBS = {};
function frPaint(slot, key, make) {
  const j = FR_JOBS[slot] && FR_JOBS[slot].key === key ? FR_JOBS[slot] : { gen: make() };
  delete FR_JOBS[slot];
  for (;;) { const r = j.gen.next(); if (r.done) return r.value; }
}
function frAhead(slot, key, make, ok, wait) {
  if (FR_JOBS[slot] && FR_JOBS[slot].key === key) return;
  const j = FR_JOBS[slot] = { key, gen: make() }, step = () => {
    if (FR_JOBS[slot] !== j) return;
    if (!ok()) { delete FR_JOBS[slot]; return; }
    for (const t = performance.now(); performance.now() - t < 6;) if (j.gen.next().done) { delete FR_JOBS[slot]; return; }
    setTimeout(step, 24);
  };
  setTimeout(step, wait);
}

// Paints the land of a floor for a page W pixels wide. Rooms and ways come from the map; everything else grows from the
// run's own seed, so the same floor always looks the same.
const frWorldKey = (run, W) => [run.t0, run.floor, run.map.nodes.length, W, run.map.mood.land].join();
const frWorld = (run, W) => { const key = frWorldKey(run, W); return FRW && FRW.key === key ? FRW : frPaint('world', key, () => frWorldGen(run, W)); };
const frWorldAhead = (run, W, ok, wait) => { const key = frWorldKey(run, W); if (!FRW || FRW.key !== key) frAhead('world', key, () => frWorldGen(run, W), ok, wait); };
// field: a place to fight instead of a map: { seed, h (in the picture's pixels), nodes }, one big clearing with a way through it
function* frWorldGen(run, W, field) {
  const M = run.map.mood, land = M.land, N = field ? field.nodes : run.map.nodes, key = frWorldKey(run, W);
  // every floor of a land has a character of its own: drier or wetter, open or overgrown, flat or steep
  const base = FR_LANDS[land], L = { ...base, wet: base.wet + 0.09 - M.wet * 0.17, dense: Math.min(1.12, base.dense * (0.62 + M.dense * 0.62)), high: base.high + 0.1 - M.high * 0.22 }, old = FRW && FRW.base === key.replace(/^([^,]*,[^,]*),.*$/, '$1') ? FRW : null;
  const rnd = frMul32(field ? field.seed : M.seed), n1 = frNoise(rnd), n2 = frNoise(rnd), n3 = frNoise(rnd);
  const y0 = field ? 0 : Math.min(...N.map((n) => n.py)) - FR_PAD, w = Math.ceil(W / FR_PX), h = field ? field.h : Math.ceil((Math.max(...N.map((n) => n.py)) + FR_PAD - y0) / FR_PX);
  const X = (p) => (W >= FR_W ? (W - FR_W) / 2 + (p / 100) * FR_W : (p / 100) * W) / FR_PX, Y = (p) => (p - y0) / FR_PX;
  const rooms = N.map((n) => { const [r, floor] = frRoomArea(n.k); return { x: X(n.px), y: Y(n.py), r, floor, k: n.k }; });
  // how far every spot is from the next way and the next room
  const far = 60, rd = new Float32Array(w * h).fill(far), ri = new Int16Array(w * h).fill(-1), rm = new Float32Array(w * h).fill(far), pts = [];
  const stamp = (D, cx, cy, R, less, I, id) => {
    for (let y = Math.max(0, Math.floor(cy - R)), y9 = Math.min(h - 1, cy + R); y <= y9; y++) {
      const dy = y + 0.5 - cy, q0 = y * w;
      for (let x = Math.max(0, Math.floor(cx - R)), x9 = Math.min(w - 1, cx + R); x <= x9; x++) { const dx = x + 0.5 - cx, d = Math.sqrt(dx * dx + dy * dy) - less; if (d < D[q0 + x]) { D[q0 + x] = d; if (I) I[q0 + x] = id; } }
    }
  };
  const ways = [];
  N.forEach((n, i) => n.to.forEach((j) => {
    if (j < i) return;
    const B = frWay(N, i, j), P = [];
    let len = 0;
    for (let k = 0; k <= 60; k++) { const [a, b] = frOnWay(B, k / 60), p = [X(a), Y(b)]; if (k) len += Math.hypot(p[0] - P[k - 1][0], p[1] - P[k - 1][1]); P.push([...p, len]); }
    ways.push({ i, j, B, P });
    P.forEach((p, k) => { const q = P[Math.min(60, k + 1)], o = P[Math.max(0, k - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1; pts.push([p[0], p[1], p[2], (q[0] - o[0]) / l, (q[1] - o[1]) / l]); if (k % 2 === 0) stamp(rd, p[0], p[1], 22, 0, ri, pts.length - 1); });
  }));
  rooms.forEach((r) => stamp(rm, r.x, r.y + 3, r.r + 24, r.r));
  yield;
  // a stream or two from side to side, where no room is in the way; the roads cross them on bridges
  const rivers = [];
  for (let t = 0; t < 60 && rivers.length < Math.round((h / 330) * (0.4 + M.wet * 1.4)); t++) {
    const y = 60 + rnd() * (h - 120), a = 9 + rnd() * 16, f = 0.018 + rnd() * 0.014, p = rnd() * 6, hw = 6 + rnd() * 3, at = (x) => y + Math.sin(x * f + p) * a + Math.sin(x * 0.07 + p * 2) * 3;
    if (rivers.some((r) => Math.abs(r.y - y) < 90) || rooms.some((r) => Math.abs(at(r.x) - r.y - 3) < r.r + hw + 5)) continue;
    // a way may cross it, but not run along inside it
    if (ways.some((o) => { let k = 0; for (const q of o.P) if (Math.abs(at(q[0]) - q[1]) < hw + 2) k++; return k > 22; })) continue;
    rivers.push({ y, at, hw, line: Float32Array.from({ length: w }, (_, x) => at(x)) });
  }
  const kind = new Uint8Array(w * h), GROUND = 0, ROAD = 1, WATER = 2, HIGH = 3, CLIFF = 4, BRIDGE = 5, PAVED = 6, WALL = L.lava ? 5 : 8;
  for (let y = 0; y < h; y++) { if (y % 12 === 0) yield; for (let x = 0; x < w; x++) {
    const q = y * w + x, b = n2(x / 7, y / 7), d = rd[q], m = rm[q], road = 4.6 + b * 2.6;
    let wet = d > 13 && m > 9 && n1(x / 30, y / 26) > L.wet + 0.06;
    for (const r of rivers) if (Math.abs(y - r.line[x]) < r.hw + (b - 0.5) * 3) wet = true;
    if (d < road) kind[q] = wet && m > 0 ? BRIDGE : ROAD;
    else if (wet && m > -2) kind[q] = WATER;
    else if (field ? m < -12 && n3(x / 21 + 7, y / 15) > 0.6 : m < -7 + b * 5) kind[q] = ROAD;
    else if (d > 15 && m > 8 && n3(x / 27, y / 21) > L.high) kind[q] = HIGH;
  } }
  yield;
  // the plaza in front of a house
  rooms.forEach((r) => { if (r.floor === 'paved') for (let y = Math.round(r.y - 6); y < r.y + 15; y++) for (let x = Math.round(r.x - r.r * 0.72); x <= r.x + r.r * 0.72; x++) if (x >= 0 && y >= 0 && x < w && y < h && (Math.abs(x - r.x) < r.r * 0.72 - 2 || (y > r.y - 5 && y < r.y + 13))) kind[y * w + x] = PAVED; });
  // a puddle is no pond and a lump is no plateau: patches that are too small go
  const seen = new Uint8Array(w * h), heap = [];
  for (let q0 = 0; q0 < w * h; q0++) {
    const k = kind[q0];
    if (seen[q0] || (k !== WATER && k !== HIGH)) continue;
    const patch = [];
    for (heap.push(q0), seen[q0] = 1; heap.length;) { const q = heap.pop(), x = q % w; patch.push(q); for (const o of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (o >= 0 && o < w * h && !seen[o] && kind[o] === k) { seen[o] = 1; heap.push(o); } }
    if (patch.length < (k === WATER ? 170 : 330)) for (const q of patch) kind[q] = GROUND;
  }
  yield;
  // tiny leftovers of high ground look like dirt: only wide enough ones stay, then they get a rock face below
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = y * w + x; if (kind[q] !== HIGH) continue; let a = x, z = x; while (a > 0 && kind[y * w + a - 1] === HIGH) a--; while (z < w - 1 && kind[y * w + z + 1] === HIGH) z++; if (z - a < 13) for (let i = a; i <= z; i++) kind[y * w + i] = GROUND; x = z; }
  for (let y = h - 1; y >= 0; y--) for (let x = 0; x < w; x++) { const q = y * w + x; if (kind[q] !== HIGH || (y < h - 1 && kind[q + w] === HIGH)) continue; for (let k = 1; k <= 8 && y + k < h; k++) { const u = q + k * w; if (kind[u] !== GROUND) break; kind[u] = CLIFF; } }

  const cv = frCanvas(w, h), g = cv.getContext('2d'), im = g.createImageData(w, h), D = im.data;
  const pal = {}; for (const k of ['ground', 'road', 'water', 'tree', 'wood', 'bloom']) pal[k] = L[k].map((c) => frRgb(frHex6(c)));
  const mul = (c, k) => c.map((x) => Math.round(x * k)), wall = [mul(pal.road[0], 0.52), mul(pal.road[0], 0.74), pal.road[0], pal.road[1]], plank = [mul(pal.wood[1], 0.62), pal.wood[1], mul(pal.wood[1], 1.35).map((x) => Math.min(255, x)), mul(pal.wood[1], 1.7).map((x) => Math.min(255, x))];
  const stone = ['#8D8798', '#B9B4C4', '#D3CFDB', '#ECE9F1'].map(frRgb), waterAt = (q) => kind[q] === WATER, sparks = [], shore = [];
  for (let y = 0; y < h; y++) { if (y % 12 === 0) yield; for (let x = 0; x < w; x++) {
    const q = y * w + x, k = kind[q], up = y ? kind[q - w] : k, dn = y < h - 1 ? kind[q + w] : k, lf = x ? kind[q - 1] : k, rt = x < w - 1 ? kind[q + 1] : k, dith = FR_BAYER[(x & 3) + ((y & 3) << 2)] - 0.5, b = n2(x / 11 + 9, y / 11), r = rnd();
    let c;
    if (k === GROUND || k === HIGH) {
      const v = n1(x / 17, y / 17) * 0.62 + b * 0.38 + dith * 0.13 + (k === HIGH ? 0.1 : 0);
      c = pal.ground[v > 0.63 ? 3 : v > 0.42 ? 2 : 1];
      const roady = (o) => o === ROAD || o === PAVED;
      if (roady(up) || roady(lf) || roady(rt) || roady(dn)) c = pal.ground[0];
      if (k === GROUND && (up === CLIFF || (y > 1 && kind[q - 2 * w] === CLIFF))) c = mul(pal.ground[0], 0.86);
      if (k === HIGH && (up !== HIGH || lf !== HIGH || rt !== HIGH)) c = pal.ground[3];
      if (k === HIGH && dn !== HIGH) c = mul(pal.ground[3], 1.06).map((z) => Math.min(255, z));
    } else if (k === CLIFF) {
      let d = 1; while (d < 9 && kind[q - d * w] === CLIFF) d++;
      c = d === 1 ? wall[0] : wall[(x * 7 + ((y / 5) | 0) * 3) % 9 === 0 ? 0 : d < 4 ? ((x + (d > 2 ? 2 : 0)) % 5 < 2 ? 3 : 2) : d < 7 ? ((x + 1) % 4 ? 2 : 1) : 1];
      if (dn !== CLIFF) c = wall[0];
    } else if (k === ROAD) {
      const v = b + dith * 0.35;
      c = pal.road[v > 0.66 ? 3 : v > 0.3 ? 2 : 1];
      const off = (o) => o === GROUND || o === HIGH || o === CLIFF;
      if (off(up)) c = pal.road[0]; else if (off(lf) || off(rt) || off(dn) || (y > 1 && off(kind[q - 2 * w]))) c = pal.road[1];
      if (L.cobble && c !== pal.road[0]) c = y % 4 === 0 || (x + (((y / 4) | 0) % 2) * 3) % 6 === 0 ? pal.road[1] : pal.road[r > 0.8 ? 3 : 2];
    } else if (k === PAVED) {
      c = (y % 5 === 0 || (x + (((y / 5) | 0) % 2) * 4) % 8 === 0) ? stone[1] : stone[r > 0.86 ? 3 : 2];
      if (dn !== PAVED && dn !== ROAD) c = stone[0]; else if ((lf !== PAVED && lf !== ROAD) || (rt !== PAVED && rt !== ROAD)) c = stone[1];
      if (land === 'league' || land === 'murk') c = mul(c, 0.8);
    } else if (k === BRIDGE) {
      const p = pts[ri[q]], along = p[2] + (x - p[0]) * p[3] + (y - p[1]) * p[4], side = (x - p[0]) * -p[4] + (y - p[1]) * p[3], a = Math.abs(side);
      c = a > 4.6 ? plank[0] : a > 3.6 ? plank[3] : ((Math.round(along) % 4) + 4) % 4 === 0 ? plank[0] : plank[Math.floor(along / 4) % 3 ? 1 : 2];
    } else {
      // water lies lower than the land: a strip of earth, a line of foam, then deeper and deeper
      let d = 1; while (d < 7 && y - d >= 0 && waterAt(q - d * w)) d++;
      const bank = y - d >= 0 && kind[q - d * w] !== BRIDGE, side = !waterAt(q - 1) || !waterAt(q + 1) || !waterAt(q + w), deep = b + dith * 0.3 - (d < 5 ? 0.2 : 0);
      c = pal.water[deep > 0.62 ? 0 : deep > 0.2 ? 1 : 2];
      if (bank && d < 3) c = wall[d === 1 ? 1 : 0]; else if (!bank && d < 4) c = mul(pal.water[0], 0.74); else if ((bank && d === 3) || side) { c = pal.water[2]; shore.push(x, y); } else if (r < 0.022) sparks.push([x, y, rnd() * 6.3, 2 + ((rnd() * 3) | 0)]);
    }
    const o = q * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255;
  } }
  g.putImageData(im, 0, 0);
  yield;
  const dot = (x, y, c, a = 1, b = 1) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, a, b); }, at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 9 : kind[(y | 0) * w + (x | 0)]), dry = (x, y) => { const k = at(x, y); return k === GROUND || k === HIGH; };
  // little things on the ground: blades, flowers in patches, pebbles beside the road
  for (let k = 0; k < (w * h) / 60; k++) {
    const x = rnd() * w, y = rnd() * h;
    if (!dry(x, y) || !dry(x + 2, y) || !dry(x, y - 2)) continue;
    const f = n3(x / 13 + 40, y / 13), c = L.bloom[(n2(x / 20, y / 20) * 3) | 0] || L.bloom[0];
    if (f > 0.58 && land !== 'snow') { dot(x, y - 1, c); dot(x - 1, y, c); dot(x + 1, y, c); dot(x, y + 1, L.tree[2]); dot(x, y, land === 'volcano' ? '#FFE680' : '#FFF3B0'); } else if (rnd() > 0.35) { dot(x - 1, y - 1, L.ground[0]); dot(x, y, L.ground[0]); dot(x + 1, y - 1, L.ground[0]); } else { dot(x, y, L.road[1], 2, 1); dot(x, y - 1, L.road[3]); }
  }
  // cracks of glowing lava
  if (L.lava) for (let k = 0; k < h / 22; k++) { let x = rnd() * w, y = rnd() * h, a = rnd() * 6.3; for (let s = 0; s < 22 && dry(x, y); s++) { dot(x, y, s % 5 ? '#DB3F15' : '#FF8226'); a += (rnd() - 0.5) * 1.3; x += Math.cos(a); y += Math.sin(a) * 0.7; } }

  // the forest: dense where the noise says so and along the edges, never on a road, a room or in the water
  yield;
  const seeds = {};
  for (const k of new Set(L.trees)) { seeds[k] = []; for (let q = 0; q < 4; q++) { seeds[k].push(frPlant(k, L, rnd)); yield; } }
  const bushes = Array.from({ length: 3 }, () => frPlant(L.lava ? 'ashrock' : land === 'canyon' ? 'dry' : land === 'snow' ? 'snowrock' : 'bush', L, rnd)), things = [], shade = (x, y, a, b, o = 0.24) => { g.fillStyle = `rgba(16,20,44,${o})`; for (let j = -b; j <= b; j++) { const s = Math.round(a * Math.sqrt(1 - (j / (b + 0.5)) ** 2)); g.fillRect(Math.round(x - s), Math.round(y + j), s * 2, 1); } };
  // free: nothing you need to see is behind it; tall: how high it stands over its foot
  const free = (x, y, half, tall) => { for (let dy = 3; dy >= -tall; dy -= 3) for (const dx of [-half, 0, half]) { const X1 = Math.round(x + dx), Y1 = Math.round(y + dy); if (X1 < 0 || X1 >= w || Y1 < 0 || Y1 >= h) continue; const q = Y1 * w + X1; if (rd[q] < 7.5 || rm[q] < (dy < -8 ? -9 : -1)) return false; } return true; };
  for (let gy = 8, row = 0; gy < h + 22; gy += 11, row++) { if (row % 10 === 0) yield; for (let gx = -6; gx < w + 10; gx += 15.5) {
    // rows that stand in each other's gaps, with room for every trunk
    const x = gx + (rnd() - 0.5) * 7 + (row % 2) * 7.8, y = gy + (rnd() - 0.5) * 6, side = Math.min(x, w - x), dens = n1(x / 24 + 50, y / 24 + 9) + (side < 16 ? 0.2 : 0);
    if (dens < 1 - L.dense * 0.62 || !(dry(x, y) || y >= h) || !free(x, y, 9, 25) || (y < h && (!dry(x - 5, y) || !dry(x + 5, y)))) { if (dens > 0.42 && rnd() < 0.24 && dry(x, y) && dry(x - 4, y) && dry(x + 4, y) && free(x, y, 6, 6)) { things.push({ x, y, p: bushes[(rnd() * 3) | 0], s: rnd() }); shade(x + 1, y, 7, 2); } continue; }
    const kinds = L.trees, k = kinds[(rnd() * kinds.length) | 0];
    things.push({ x, y, p: seeds[k][(rnd() * 4) | 0], s: rnd() });
    shade(x + 2, y, 9, 3);
  } }
  yield;
  // tall grass: a meadow of it where wild Pokémon wait, and some more on the way
  const tufts = Array.from({ length: 3 }, () => frTuft(L, rnd)), patch = (cx, cy, r, room) => { for (let y = cy - r * 0.62; y < cy + r * 0.62; y += 4.4) for (let x = cx - r; x < cx + r; x += 6) { const X1 = x + (rnd() - 0.5) * 2.4 + ((y / 4.4) | 0) % 2 * 3, d = Math.hypot((X1 - cx) / r, (y - cy) / (r * 0.62)) + (n2(X1 / 6, y / 6) - 0.5) * 0.5; if (d < 0.92 && at(X1, y) !== WATER && at(X1, y) < 9 && (room != null || (rd[(y | 0) * w + (X1 | 0)] > 8 && rm[(y | 0) * w + (X1 | 0)] > 2 && dry(X1, y)))) things.push({ x: X1, y: y + 3, p: tufts[(rnd() * 3) | 0], s: rnd(), t: 1, room }); } };
  rooms.forEach((r, i) => { if (r.k === 'wild') patch(r.x, r.y + 2, 23, i); });
  for (let k = 0; k < h / 70; k++) patch(rnd() * w, rnd() * h, 9 + rnd() * 9);
  if (field) for (const [x, y, r] of field.grass) patch(x, y, r, 0);
  rooms.forEach((r) => { if (!['wild', 'trainer', 'elite', 'fight'].includes(r.k)) shade(r.x + 4, r.y - 1, r.k === 'boss' ? 38 : 26, 4, 0.22); });
  things.sort((a, z) => a.y - z.y);

  yield;
  // Pokémon of this place in the meadows, and water Pokémon in the water
  const pool = [...new Set(frFloor(run).pool.map((r) => r[0]))].map((p) => [rnd(), p]).sort((a, z) => a[0] - z[0]).map((x) => x[1]), swim = pool.filter((p) => MON.get(p).types.includes(11)), walk = pool.filter((p) => !swim.includes(p)), wild = [];
  for (let t = 0; t < 900 && wild.length < h / 58; t++) {
    const x = 12 + rnd() * (w - 24), y = 24 + rnd() * (h - 40), wet = at(x, y) === WATER && at(x - 7, y) === WATER && at(x + 7, y) === WATER && !L.lava, list = wet ? swim : walk;
    if (!list.length || (!wet && (!dry(x, y) || !dry(x - 8, y) || !dry(x + 8, y) || !dry(x, y - 6) || at(x, y + 5) === CLIFF)) || rd[(y | 0) * w + (x | 0)] < (wet ? 11 : 15) || rm[(y | 0) * w + (x | 0)] < 8 || wild.some((c) => Math.hypot(c.x - x, c.y - y) < 40) || things.some((o) => !o.t && Math.abs(o.x - x) < 15 && o.y > y - 5 && o.y < y + 26)) continue;
    const pid = list.map((o) => [wild.filter((c) => c.pid === o).length + rnd(), o]).sort((a, z) => a[0] - z[0])[0][1];
    wild.push({ x, y, hx: x, hy: y, pid, wet, face: rnd() > 0.5 ? 1 : -1, next: rnd() * 4000, s: rnd() });
  }
  if (field) return { w, h, land, L, cv, things, wild, sparks, shore, at, dry };
  // what covers the land you have not seen
  const puffs = [];
  for (let y = -150; y < h + 150; y += 9) for (let x = -6; x < w + 12; x += 12) puffs.push({ x: x + (rnd() - 0.5) * 8 + ((y / 9) | 0) % 2 * 6, y: y + (rnd() - 0.5) * 5, k: (rnd() * 6) | 0, s: rnd() * 6.3, a: 1, to: 1, low: n3(x / 34 + 90, y / 24 + 200) < 0.46, fold: n1(x / 21 + 90, y / 15 + 200) > 0.6 && rnd() > 0.45 });
  FRW = { key, base: [run.t0, run.floor].join(), W, w, h, y0, land, L, X, Y, cv, kind, rooms, ways, things, wild, puffs, sparks, shore, puffPics: null, places: new Map(), at, dry };
  if (old && old.w === w) puffs.forEach((p, i) => { const o = old.puffs[i]; if (o) p.a = o.a; });
  return FRW;
}
// clouds in six shapes, each as a body without detail, a lit one for the rim, and its shadow; every land has its own:
// white, steam, purple mist, smoke
function frPuffs(land, night) {
  let T = { volcano: ['#3B3135', '#5A4C51', '#74666A', '#93858A'], murk: ['#3B3560', '#544C82', '#6E659E', '#968EC0'], league: ['#3A477A', '#52629C', '#6E80BA', '#A0B0E0'], snow: ['#A9C0DC', '#CFDEEF', '#EAF2FA', '#FFFFFF'], blossom: ['#D3AFC9', '#EBCFDF', '#FAEDF3', '#FFFFFF'], canyon: ['#CFA680', '#E9C9A4', '#F8E7CF', '#FFF9EC'], autumn: ['#CDB690', '#E8D6B6', '#F8EFDC', '#FFFFFF'] }[land] || ['#A6BEDC', '#CDDDEF', '#EEF5FB', '#FFFFFF'];
  const mix = (a, b, k) => { const A = frRgb(a), B = frRgb(b); return `#${A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join('')}`; };
  if (night) T = T.map((c) => mix(c, '#2C3A78', land === 'league' || land === 'murk' ? 0.25 : 0.55));
  const rnd = frMul32(77), W1 = 44, H1 = 34;
  return Array.from({ length: 6 }, (_, k) => {
    const z = 0.82 + k * 0.075, balls = [[22, 20, 11 * z], [22 - 10 * z, 23, (6.5 + rnd() * 2) * z], [22 + 10 * z, 23, (6.5 + rnd() * 2) * z], [22 - (3 + rnd() * 3) * z, 14, 7 * z], [22 + (4 + rnd() * 2) * z, 15, (6 + rnd() * 2) * z]];
    const paint = (tone) => { const cv = frCanvas(W1, H1), g = cv.getContext('2d'); for (let y = 0; y < H1; y++) for (let x = 0; x < W1; x++) { let best = -9, lit = 0; for (const [bx, by, r] of balls) { const a = (x + 0.5 - bx) / r, b = (y + 0.5 - by) / r, q = a * a + b * b; if (q > 1) continue; const h = Math.sqrt(1 - q) * r; if (h > best) { best = h; lit = -b * 0.85 - a * 0.3; } } if (best < -8) continue; g.fillStyle = tone(lit + (FR_BAYER[(x & 3) + ((y & 3) << 2)] - 0.5) * 0.24, y); g.fillRect(x, y, 1, 1); } return cv; };
    return { body: paint(() => T[2]), low: paint(() => mix(T[2], T[1], 0.3)), rim: paint((v) => (v > 0.5 ? T[3] : v > -0.3 ? T[2] : v > -0.72 ? T[1] : T[0])), fold: paint((v) => (v > 0.36 ? T[3] : v > 0.05 ? mix(T[3], T[2], 0.55) : v > -0.3 ? T[2] : v > -0.62 ? mix(T[2], T[1], 0.3) : mix(T[2], T[1], 0.62))), dark: paint(() => '#0E1630') };
  });
}

/* ---- everything that moves ---- */
let FR_ICONS = null; // the sheet with a small icon of every Pokémon (tools/build_icons.py), 40 x 30 each, 32 in a row
function frIcons(then) {
  if (!FR_ICONS) { FR_ICONS = new Image(); FR_ICONS.src = vq('img/mons.webp'); }
  if (FR_ICONS.complete && FR_ICONS.naturalWidth) return FR_ICONS;
  if (then) FR_ICONS.addEventListener('load', then, { once: true });
  return null;
}
const frIsDark = () => { const s = document.documentElement.dataset.theme; return s ? s === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; };
// a round light, brightest in the middle, in steps like everything else here
const FR_GLOWS = new Map();
function frLampGlow(r, c) {
  const key = r + c;
  if (!FR_GLOWS.has(key)) { const cv = frCanvas(r * 2, r * 2), g = cv.getContext('2d'), [R, G2, B] = frRgb(c); for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const d = Math.hypot(x + 0.5 - r, (y + 0.5 - r) * 1.15) / r, k = Math.floor((1 - d) * 5 + FR_BAYER[(x & 3) + ((y & 3) << 2)] * 0.8) / 5; if (k > 0) { g.fillStyle = `rgba(${R},${G2},${B},${(k * 0.62).toFixed(2)})`; g.fillRect(x, y, 1, 1); } } FR_GLOWS.set(key, cv); }
  return FR_GLOWS.get(key);
}
// the light on the ground around a room you have not been in: half its width and height, by what stands there
const FR_GLADE = { wild: [62, 34], boss: [66, 27], center: [58, 23], mart: [55, 23], lab: [58, 23], arcade: [58, 23], library: [54, 23], trainer: [34, 16], elite: [38, 18], curse: [46, 20] }, FR_GLADES = new Map();
// (on sand it is a deeper gold, or nobody would see it)
function frGlade(k, land) {
  const [a, b] = FR_GLADE[k] || [44, 20], c = ['coast', 'canyon'].includes(land) ? '255,184,28' : '255,216,96', key = `${a}.${b}.${c}`;
  if (!FR_GLADES.has(key)) {
    const cv = frCanvas(a * 2, b * 2), g = cv.getContext('2d');
    for (let y = 0; y < b * 2; y++) for (let x = 0; x < a * 2; x++) { const d = Math.hypot((x + 0.5 - a) / a, (y + 0.5 - b) / b), q = Math.floor((1 - d) * 5 + FR_BAYER[(x & 3) + ((y & 3) << 2)] * 0.9) / 4; if (q > 0) { g.fillStyle = `rgba(${c},${Math.min(1, q)})`; g.fillRect(x, y, 1, 1); } }
    FR_GLADES.set(key, cv);
  }
  return FR_GLADES.get(key);
}
/* What drifts through the air of a land, and what falls from its sky, for the map and for the places you stand in (scene.js).
   g: the canvas, w: its width, pics: the land's clouds. Gives a function that draws the moment T between y0 and y0 + h. */
function frAirs(g, w, L, sky, lamps, pics) {
  const px = (x, y, c, a = 1, b = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), a, b); };
  // what drifts through the air, in the part of the picture you see
  const bits = Array.from({ length: { snow: 60, petals: 26, leaves: 20, embers: 34, wisps: 18, pollen: 20, dust: 18, stars: 22, gulls: 4 }[L.air] }, (_, i) => [((i * 97.13) % 1000) / 1000, ((i * 61.7) % 1000) / 1000, ((i * 37.9) % 1000) / 1000]);
  const drops = sky === 'rain' ? 70 : sky === 'blizzard' ? 60 : sky === 'ash' ? 40 : sky === 'dust' || sky === 'wind' ? 26 : sky === 'mist' ? 7 : 0, fall = Array.from({ length: drops }, (_, i) => [((i * 83.17) % 1000) / 1000, ((i * 47.3) % 1000) / 1000, ((i * 29.1) % 1000) / 1000]);
  const storm = (T, y0, h) => {
    const H = h + 40, s = T / 1000, wrap = (k, n) => ((k % n) + n) % n;
    fall.forEach(([a, b, c], i) => {
      if (sky === 'rain') { const y = wrap(b * H + s * (150 + c * 60), H), x = wrap(a * w - s * 34, w); g.globalAlpha = 0.6; px(x, y0 + y - 20, '#CFE4FF', 1, 5); px(x + 1, y0 + y - 23, '#CFE4FF', 1, 3); if (i % 3 === 0) { const u = (s * 2.2 + a * 7) % 1, X = ((i * 53) % w), Y = y0 + ((i * 71) % h); if (u < 0.5) { px(X - 1 - u * 5, Y, '#E6F2FF'); px(X + 1 + u * 5, Y, '#E6F2FF'); px(X, Y - 2 + u * 3, '#E6F2FF'); } } g.globalAlpha = 1; }
      if (sky === 'blizzard') { const x = wrap(a * w - s * (60 + c * 50), w), y = wrap(b * H + s * (24 + c * 20), H); px(x, y0 + y - 20, '#FFFFFF', c > 0.5 ? 3 : 2, 1); }
      if (sky === 'ash') { const x = wrap(a * w + Math.sin(s + i) * 6, w), y = wrap(b * H + s * (6 + c * 8), H); px(x, y0 + y - 20, c > 0.5 ? '#B8AFB2' : '#7E7478', c > 0.7 ? 2 : 1); }
      if (sky === 'dust' || sky === 'wind') { const x = wrap(a * w + s * (70 + c * 70), w + 60) - 30; g.globalAlpha = 0.4; px(x, y0 + b * H - 20, sky === 'dust' ? '#F6DBB0' : '#FFFFFF', 9 + Math.round(c * 14)); g.globalAlpha = 1; }
      if (sky === 'mist') { const x = wrap(a * (w + 120) + s * (3 + c * 5), w + 160) - 80; g.globalAlpha = 0.2; for (let q = -2; q < 3; q++) g.drawImage(pics[(i + q + 8) % 6].body, Math.round(x + q * 21), Math.round(y0 + b * h + (q % 2) * 5)); g.globalAlpha = 1; }
    });
  };
  const weather = (T, y0, h) => {
    const H = h + 30, s = T / 1000;
    bits.forEach(([a, b, c], i) => {
      const wrap = (k, n) => ((k % n) + n) % n;
      if (L.air === 'snow') { const y = wrap(b * H + s * (9 + c * 13), H), x = wrap(a * w + Math.sin(s * 0.8 + i) * 5 - s * 3, w); px(x, y0 + y - 12, c > 0.6 ? '#FFFFFF' : '#EAF3FB', c > 0.6 ? 2 : 1, c > 0.6 ? 2 : 1); }
      if (L.air === 'petals' || L.air === 'leaves') { const y = wrap(b * H + s * (7 + c * 8), H), x = wrap(a * w + Math.sin(s * 1.1 + i * 2) * 9 + s * 7, w), f = Math.floor(s * 4 + i) % 3, C = L.air === 'petals' ? ['#FFC1D8', '#FF9CC2', '#FFFFFF'] : ['#E0562B', '#F2A33A', '#B44E1D']; px(x, y0 + y - 12, C[i % 3], f ? 2 : 1, f === 1 ? 1 : 2); }
      if (L.air === 'embers') { const y = wrap(b * H - s * (10 + c * 16), H), x = wrap(a * w + Math.sin(s * 1.6 + i) * 4, w), f = Math.sin(s * 7 + i * 2); px(x, y0 + y - 12, f > 0.3 ? '#FFE680' : f > -0.4 ? '#FF8226' : '#A83A1C', c > 0.8 ? 2 : 1, c > 0.8 ? 2 : 1); }
      if (L.air === 'pollen') { const x = wrap(a * w + Math.sin(s * 0.5 + i) * 12, w), y = wrap(b * H - s * 2.2 + Math.cos(s * 0.7 + i) * 5, H), f = Math.sin(s * 1.7 + i * 1.3); if (lamps < 0.5 ? f > 0 : f > -0.2) px(x, y0 + y - 12, lamps >= 0.5 ? '#D9FF7A' : '#FFFBD0', lamps >= 0.5 && f > 0.5 ? 2 : 1); if (i < 3 && lamps < 0.5) { const X = wrap(a * w + s * 6 + Math.sin(s * 2 + i) * 8, w), Y = y0 + wrap(b * H + Math.sin(s * 1.4 + i * 2) * 16, H) - 12, q = Math.floor(T / 130 + i) % 2, C = ['#FFF3A0', '#8FD3FF', '#FFB0D0'][i]; px(X - (q ? 2 : 1), Y - 1, C, q ? 2 : 1, 2); px(X + 1, Y - 1, C, q ? 2 : 1, 2); px(X, Y, '#3A2A2A', 1, 2); } }
      if (L.air === 'wisps') { const x = wrap(a * w + Math.sin(s * 0.4 + i) * 16, w), y = wrap(b * H - s * 3 + Math.cos(s * 0.6 + i * 2) * 7, H), f = Math.sin(s * 1.5 + i), C = i % 3 ? '#B9F26B' : '#C77DFF'; if (f > -0.1) { g.globalAlpha = Math.min(1, 0.35 + f); px(x - 1, y0 + y - 12, C, 3); px(x, y0 + y - 13, C, 1, 3); px(x, y0 + y - 12, '#FFFFFF'); g.globalAlpha = 1; } }
      if (L.air === 'dust') { const x = wrap(a * w + s * (22 + c * 34), w + 40) - 20, y = b * H; g.globalAlpha = 0.5; px(x, y0 + y - 12, '#F6DBB0', 4 + Math.round(c * 7)); g.globalAlpha = 1; }
      if (L.air === 'stars') { const f = Math.sin(s * 1.3 + i * 2.1), x = a * w, y = wrap(b * H - s * 1.5, H); if (f > 0.35) { px(x, y0 + y - 12, '#DCE7FF'); if (f > 0.85) { px(x - 1, y0 + y - 12, '#8FB4FF', 3); px(x, y0 + y - 13, '#8FB4FF', 1, 3); px(x, y0 + y - 12, '#FFFFFF'); } } }
      if (L.air === 'gulls') { const x = wrap(a * 400 + s * (14 + c * 8), w + 160) - 60, y = y0 + b * h * 0.9 + Math.sin(s * 0.7 + i) * 6, q = Math.floor(T / 260 + i) % 3; g.globalAlpha = 0.22; px(x + 6, y + 24, '#123', 9, 2); g.globalAlpha = 1; px(x - 1, y, '#FFFFFF', 3, 2); px(x - 5, y - (q === 0 ? 2 : q === 1 ? 0 : -1), '#FFFFFF', 4, 1); px(x + 2, y - (q === 0 ? 2 : q === 1 ? 0 : -1), '#FFFFFF', 4, 1); px(x - 7, y - (q === 0 ? 3 : q === 1 ? 0 : -2), '#8A98AA', 2); px(x + 6, y - (q === 0 ? 3 : q === 1 ? 0 : -2), '#8A98AA', 2); px(x + 1, y + 1, '#F2A33A', 1); }
    });
  };
  return (T, y0, h) => { weather(T, y0, h); if (drops) storm(T, y0, h); };
}
// Draws the world of a floor into a canvas and keeps it moving for as long as the canvas is on the page.
// o: top (where the picture starts in the world, in its pixels), h, node(i) -> { k, shown, done, open, shut, next }, at, pid
function frLive(v, run, el, W, o) {
  const g = el.getContext('2d'), calm = !motionOK(), L = W.L, t = TCOL[o.t] ? o.t : 0, N = W.rooms, sc = v.sc;
  const M = run.map.mood, sky = M.sky, [lc, ls, lamps] = run.sign === 'blood' ? ['#8E1220', 0.42, 0.9] : frIsDark() && FR_HOURS[M.hour][2] < 0.6 ? FR_HOURS.night : FR_HOURS[M.hour];
  W.puffPics = frPuffs(W.land, lamps >= 0.6);
  const clear = run.sign === 'sight', me = { x: N[o.at].x, y: N[o.at].y + 8, face: 1, hop: 0, pid: o.pid, low: o.low }, S = { me, el, raf: 0, last: -1e9, a: 0, b: 0, busy: 0, now: 0 };
  // two of your team come along: they wait on the road you came by, and trot in your steps when you go on
  const pals = o.pals.map((q) => ({ ...q, x: me.x, y: me.y, face: 1, hop: 0 })), trail = [[me.x, me.y]], prints = [], soft = { snow: '#B9CBE0', coast: '#C9A468', canyon: '#A8673C', volcano: '#2C1E22' }[W.land];
  const behind = (d) => { let [x, y] = trail[trail.length - 1]; for (let k = trail.length - 2; k >= 0; k--) { const [a, b] = trail[k], l = Math.hypot(a - x, b - y); if (l >= d) return [x + ((a - x) * d) / l, y + ((b - y) * d) / l]; d -= l; [x, y] = [a, b]; } return [x, y]; };
  const line = (still) => pals.forEach((q, j) => { const [x, y] = behind(20 * (j + 1)); if (still || Math.abs(x - q.x) > 0.15) q.face = still ? (me.x >= x ? 1 : -1) : x > q.x ? 1 : -1; q.x = x; q.y = y; });
  {
    const w = W.ways.find((q) => (q.i === o.at && q.j === o.prev) || (q.j === o.at && q.i === o.prev)), P = w ? (w.i === o.at ? w.P : w.P.slice().reverse()) : null;
    if (P) for (let k = 0; k <= 60 && Math.hypot(P[k][0] - me.x, P[k][1] + 8 - me.y) < 54; k++) trail.unshift([P[k][0], P[k][1] + 8]); else trail.unshift([me.x - 40, me.y + 5], [me.x - 20, me.y + 4]);
    line(true);
  }
  // the clouds: away from every room you have been in, and just off the ones next door
  const seen = N.map((r, i) => [r, o.node(i)]).filter(([, n]) => n.shown), roads = W.ways.filter((w) => o.node(w.i).shown && o.node(w.j).shown && (o.node(w.i).been || o.node(w.j).been));
  for (const p of W.puffs) {
    let d = 99;
    for (const [r, n] of seen) d = Math.min(d, Math.hypot(p.x - r.x, p.y - r.y + n.tall * 0.4) - (n.been ? 62 : 26 + n.tall * 0.42));
    for (const w of roads) for (let k = 4; k < 60; k += 7) d = Math.min(d, Math.hypot(p.x - w.P[k][0], p.y - w.P[k][1]) - 24);
    d += Math.sin(p.s * 3) * 5;
    p.to = clear || d < 0 ? 0 : 1;
    p.rim = d < 17;
    if (calm) p.a = p.to; else if (p.a !== p.to) S.busy = 1600;
  }
  const place = (i) => {
    const n = o.node(i), key = `${i}.${n.k}.${n.done ? 1 : 0}${n.open ? 1 : 0}${n.shut ? 1 : 0}${lamps >= 0.6 ? 'n' : ''}`;
    if (!W.places.has(key)) W.places.set(key, frPlaceArt(n.k, { t, seed: i + (run.t0 % 7), done: n.done, open: n.open, shut: n.shut, night: lamps >= 0.6 }, L));
    return W.places.get(key);
  };
  const icon = (pid, x, y, face, wet, k = 1) => {
    const im = frIcons(() => { S.last = -1e9; draw(performance.now()); });
    if (!im) return;
    const m = MON.get(pid) || MON.get(1), sx = (m.idx % 32) * 40, sy = Math.floor(m.idx / 32) * 30, hh = wet ? 24 : 30;
    g.save(); g.translate(Math.round(x), Math.round(y)); if (face > 0) g.scale(-1, 1); if (k !== 1) g.scale(k, k);
    g.drawImage(im, sx, sy, 40, hh, -20, -hh + 1, 40, hh); g.restore();
  };
  const oval = (x, y, a, b, c) => { g.fillStyle = c; for (let j = -b; j <= b; j++) { const s = Math.round(a * Math.sqrt(1 - (j / (b + 0.5)) ** 2)); g.fillRect(Math.round(x - s), Math.round(y + j), s * 2, 1); } };
  const px = (x, y, c, a = 1, b = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), a, b); };
  // a Pokémon you do not know yet, only as a dark shape with a light rim
  const shapes = new Map(), shape = (pid, x, y) => {
    const im = frIcons();
    if (!im) return;
    if (!shapes.has(pid)) {
      const m = MON.get(pid) || MON.get(1), cut = (c) => { const cv = frCanvas(42, 32), q = cv.getContext('2d'); q.drawImage(im, (m.idx % 32) * 40, Math.floor(m.idx / 32) * 30, 40, 30, 1, 1, 40, 30); q.globalCompositeOperation = 'source-in'; q.fillStyle = c; q.fillRect(0, 0, 42, 32); return cv; };
      shapes.set(pid, [cut('#F4ECC8'), cut('#1B1430')]);
    }
    const [rim, dark] = shapes.get(pid), X = Math.round(x - 21), Y = Math.round(y - 30);
    for (const [a, b] of [[-1, 0], [1, 0], [0, -1]]) g.drawImage(rim, X + a, Y + b);
    g.drawImage(dark, X, Y);
  };
  // the first thing that can be seen from y on
  const from = (y) => { let a = 0, z = W.things.length; while (a < z) { const m = (a + z) >> 1; if (W.things[m].y < y) a = m + 1; else z = m; } return a; };

  // what happens at a place: smoke, flames, lights, eyes
  const effect = (f, x, y, T, i) => {
    const [k, a, b] = f, X = x + a, Y = y + b;
    if (k === 'smoke') for (let q = 0; q < 4; q++) { const u = (T / 2600 + q / 4) % 1; g.globalAlpha = (1 - u) * 0.75; px(X + Math.sin(u * 5 + q) * 3 + u * 5, Y - u * 22, f[3], u < 0.35 ? 2 : 3, u < 0.35 ? 2 : 3); g.globalAlpha = 1; }
    if (k === 'flame') { const s = Math.floor(T / 110 + a) % 3; oval(X, Y, 3, 2, f[4]); px(X - 2, Y - 4 - (s === 1 ? 1 : 0), f[4], 4, 4); px(X - 1 + (s === 2 ? 1 : 0), Y - 7 - s, f[4], 2, 4); px(X - 1, Y - 2, f[3], 3, 3); px(X, Y - 4, f[3], 1, 2); px(X, Y, '#FFF6D8'); }
    if (k === 'eyes') { const u = (T / 1000 + i * 1.7) % 5; if (u > 0.18 && !(u > 2.4 && u < 2.55)) { px(X - 5, Y, f[3], 3, 2); px(X + 3, Y, f[3], 3, 2); px(X - 3, Y + 1, '#FFFFFF'); px(X + 3, Y + 1, '#FFFFFF'); } }
    if (k === 'glint') { const u = (T / 900 + i) % 3, q = Math.floor(T / 2700 + i), r = f[3], X1 = X + Math.sin(q * 7.3) * r, Y1 = Y + Math.cos(q * 4.1) * r * 0.6; if (u < 0.6) { const s = u < 0.15 || u > 0.45 ? 1 : 2; px(X1 - s, Y1, '#FFFFFF', s * 2 + 1); px(X1, Y1 - s, '#FFFFFF', 1, s * 2 + 1); } }
    if (k === 'blink' && T % 1400 < 700) { px(X - 1, Y, '#FF5D5D', 2, 2); }
    if (k === 'bulbs') { const [, , , w, h] = f, s = Math.floor(T / 220) % 3; for (let q = 0, n = 0; q < 2 * (w + h); q += 4, n++) { const X1 = q < w ? q : q < w + h ? w - 1 : q < 2 * w + h ? 2 * w + h - q : 0, Y1 = q < w ? 0 : q < w + h ? q - w : q < 2 * w + h ? h - 1 : 2 * (w + h) - q; px(X + X1, Y + Y1, n % 3 === s ? '#FFF7C2' : '#FF4FA3', 2, 2); } }
    if (k === 'question') { const y1 = Y + Math.sin(T / 420 + i) * 2; g.fillStyle = '#1B1626'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 0]]) { g.fillStyle = dx || dy ? '#1B1626' : '#FFE08A'; for (const [qx, qy, qw, qh] of [[-3, -9, 6, 2], [-4, -8, 2, 2], [2, -8, 2, 3], [0, -5, 3, 2], [-1, -3, 2, 2], [-1, 0, 2, 2]]) g.fillRect(Math.round(X + qx + dx), Math.round(y1 + qy + dy), qw, qh); } }
    if (k === 'beam') { const s = 2 + Math.sin(T / 300) * 1.5; g.globalAlpha = 0.5; oval(X, Y + 16, 13 + s, 4, '#FFF1C2'); g.globalAlpha = 1; for (let q = 0; q < 5; q++) { const u = (T / 1500 + q / 5) % 1; px(X - 8 + ((q * 37) % 17), Y + 10 - u * 26, '#FFFFFF'); } }
  };
  const bubble = (x, y, c, T) => { const b = Math.floor(T / 420) % 2; px(x - 4, y - 13 - b, '#1B1626', 9, 12); px(x - 3, y - 12 - b, '#FFFFFF', 7, 10); px(x - 1, y - 2 - b, '#1B1626', 3, 2); px(x, y - 2 - b, '#FFFFFF'); px(x - 1, y - 10 - b, c, 3, 4); px(x - 1, y - 5 - b, c, 3, 2); };
  const arrow = (x, y, T) => { const b = Math.round(Math.sin(T / 240) * 1.6 + 1.6); for (let q = 0; q < 6; q++) px(x - 6 + q, y - 8 + q - b, '#1B1626', 13 - 2 * q, 2); px(x - 5, y - 9 - b, '#1B1626', 11); for (let q = 0; q < 4; q++) px(x - 4 + q, y - 8 + q - b, q ? '#FFD24A' : '#FFF0A8', 9 - 2 * q); };

  // wild Pokémon hop about where they live
  const roam = (T) => {
    for (const c of W.wild) {
      if (c.jump) { const u = (T - c.jump) / 420; if (u >= 1) c.jump = 0; }
      if (c.go) { const u = Math.min(1, (T - c.go.t) / c.go.ms); c.x = c.go.x0 + (c.go.x1 - c.go.x0) * u; c.y = c.go.y0 + (c.go.y1 - c.go.y0) * u; if (u >= 1) { c.go = null; c.next = T + 900 + Math.random() * 4200; } continue; }
      if (!c.next || c.next > T + 9000) c.next = T + Math.random() * 3000;
      if (T < c.next) continue;
      const a = Math.random() * 6.3, d = 6 + Math.random() * 12, x = c.hx + Math.cos(a) * d, y = c.hy + Math.sin(a) * d * 0.6, k = W.at(x, y), fits = c.wet ? k === 2 && W.at(x - 6, y) === 2 && W.at(x + 6, y) === 2 : W.dry(x, y) && W.dry(x - 6, y) && W.dry(x + 6, y);
      if (Math.random() < 0.3) { c.face *= -1; c.next = T + 700 + Math.random() * 2500; } else if (fits) { c.face = x > c.x ? 1 : -1; c.go = { x0: c.x, y0: c.y, x1: x, y1: y, t: T, ms: Math.hypot(x - c.x, y - c.y) * (c.wet ? 90 : 55) + 60 }; } else c.next = T + 400;
    }
  };

  const airs = frAirs(g, W.w, L, sky, lamps, W.puffPics);

  const draw = (T) => {
    if (!el.isConnected) return;
    S.now = T;
    const edge = sc.getBoundingClientRect().top - el.getBoundingClientRect().top, y0 = Math.max(0, Math.floor(edge / FR_PX) - 26), y1 = Math.min(el.height, Math.ceil((edge + sc.clientHeight) / FR_PX) + 26), top = o.top, s = T / 1000;
    if (y1 <= y0) return;
    S.a = y0; S.b = y1;
    g.save();
    g.beginPath(); g.rect(0, y0, W.w, y1 - y0); g.clip();
    g.translate(0, -top);
    const Y0 = y0 + top, Y1 = y1 + top, h = Y1 - Y0;
    g.fillStyle = L.ground[1]; g.fillRect(0, Y0, W.w, h);
    g.drawImage(W.cv, 0, 0);
    // glitter on the water and foam along its shores
    for (const [x, y, p, l] of W.sparks) if (y > Y0 && y < Y1) { const u = Math.sin(s * 1.7 + p); if (u > 0.25) { px(x + Math.round(Math.sin(s * 0.6 + p) * 2), y, L.water[u > 0.75 ? 3 : 2], l + (u > 0.75 ? 1 : 0)); } }
    g.fillStyle = L.water[3];
    for (let q = 0; q < W.shore.length; q += 2) { const y = W.shore[q + 1]; if (y < Y0) continue; if (y > Y1) break; const x = W.shore[q]; if (Math.sin(x * 0.42 + y * 0.31 - s * (L.lava ? 1 : 2.1)) > 0.42) g.fillRect(x, y, 1, 1); }
    // where you have just walked: prints in snow and sand, a little dust everywhere
    for (let k = prints.length - 1; k >= 0; k--) { const [x, y, t0] = prints[k], u = (T - t0) / 1000; if (u > 14) { prints.splice(k, 1); continue; } if (soft) { g.globalAlpha = Math.min(1, (14 - u) / 5) * 0.8; px(x - 2, y, soft, 2, 1); px(x + 1, y + 1, soft, 2, 1); } if (u < 0.4) { g.globalAlpha = (0.4 - u) * 1.8; const r = 2 + u * 14; px(x - r, y - u * 6, '#FFFFFF', 2, 2); px(x + r - 1, y - u * 5, '#FFFFFF', 2, 2); px(x, y - 1 - u * 9, '#FFFFFF', 2, 1); } g.globalAlpha = 1; }
    // the ground of every room you have not been in yet breathes light, so you see where there is still a way
    const breath = (i) => (calm ? 0.6 : 0.5 + 0.5 * Math.sin(s * 1.9 + i * 0.9)), pools = (k, wild = k) => { N.forEach((r, i) => { const n = o.node(i); if (!n.lit || r.y < Y0 - 30 || r.y > Y1 + 30) return; const P = frGlade(n.k, W.land); g.globalAlpha = (n.k === 'wild' ? wild : k) * (0.5 + 0.5 * breath(i)); g.drawImage(P, Math.round(r.x - P.width / 2), Math.round(r.y + 2 - P.height / 2)); }); g.globalAlpha = 1; };
    pools(0.72);
    // plants, places, people and Pokémon from back to front
    const list = [];
    N.forEach((r, i) => { const n = o.node(i); if (n.shown && r.y > Y0 - 20 && r.y < Y1 + 90) list.push({ y: r.y - (n.k === 'trainer' ? 0 : n.k === 'wild' ? 22 : 2), f: () => room(r, i, n, T) }); });
    for (const c of W.wild) if (c.y > Y0 && c.y < Y1 + 34) list.push({ y: c.y, f: () => { const u = c.jump ? Math.min(1, (T - c.jump) / 420) : 0, hop = c.jump ? Math.sin(u * Math.PI) * 13 : c.go && !c.wet ? Math.abs(Math.sin(((T - c.go.t) / 150) * Math.PI * 0.5)) * 3 : Math.floor(s * 1.9 + c.s * 9) % 2; if (c.wet) { oval(c.x, c.y - 4, 13, 1, L.water[3]); oval(c.x, c.y - 4, 11, 1, L.water[1]); } else oval(c.x, c.y, 9, 2, 'rgba(16,20,44,.26)'); icon(c.pid, c.x, c.y - (c.wet ? 4 : 0) - hop, c.face, c.wet); if (c.jump) { px(c.x - 1, c.y - 40 - hop * 0.3, '#1B1626', 4, 9); px(c.x, c.y - 39 - hop * 0.3, '#FFD24A', 2, 4); px(c.x, c.y - 34 - hop * 0.3, '#FFD24A', 2, 2); } } });
    [me, ...pals].forEach((c, j) => list.push({ y: c.y - j * 0.1, f: () => {
      const u = c.jump ? (T - c.jump) / 420 : 1, up = c.hop + (u < 1 ? Math.sin(u * Math.PI) * 13 : me.walk ? 0 : Math.floor(s * 2.1 + j * 0.6) % 2);
      oval(c.x, c.y, 10, 2, 'rgba(16,20,44,.3)');
      icon(c.pid, c.x, c.y - up, c.face);
      // somebody who is badly hurt sweats
      if (c.low) { const d = (s * 0.8 + j * 0.4) % 1; g.globalAlpha = 1 - d * 0.7; px(c.x + c.face * 11, c.y - 24 - up + d * 7, '#1B1626', 4, 5); px(c.x + c.face * 11 + 1, c.y - 23 - up + d * 7, '#8FD3FF', 2, 3); g.globalAlpha = 1; }
    } }));
    list.sort((a, z) => a.y - z.y);
    let q = 0;
    for (let k = from(Y0 - 4); k < W.things.length; k++) {
      const c = W.things[k];
      if (c.y > Y1 + 36) break;
      while (q < list.length && list[q].y <= c.y) list[q++].f();
      if (c.room != null) { const n = o.node(c.room); if (n.done && c.s > 0.35) continue; }
      // a gust runs over the land; grass also bends around you and rustles where something hides
      let bend = Math.sin(s * 1.5 - c.x * 0.045 - c.y * 0.028 + c.s) > (c.t ? 0.1 : 0.45) ? 1 : 0;
      if (c.t && Math.abs(c.x - me.x) < 9 && Math.abs(c.y - me.y) < 7) bend = Math.floor(T / 120 + c.s * 4) % 2;
      if (c.t && c.room != null && !o.node(c.room).done && o.node(c.room).shown) { const r = N[c.room], u = (s + c.room * 1.3) % 3.4; if (u < 0.7 && Math.hypot(c.x - r.x - Math.sin(c.room) * 9, c.y - r.y - 3) < 9) { bend = Math.floor(T / 70) % 2; } }
      const im = c.p[calm ? 0 : bend];
      g.drawImage(im, Math.round(c.x - im.width / 2), Math.round(c.y - im.height + 1));
    }
    while (q < list.length) list[q++].f();
    // the light also lies on whoever stands in it, and most of all on tall grass, which hides the ground
    g.globalCompositeOperation = 'lighter'; pools(0.2, ['coast', 'canyon'].includes(W.land) ? 0.32 : 0.5); g.globalCompositeOperation = 'source-over';
    // shadows of clouds pass over the land by day
    if (lamps < 0.5 && !calm && sky !== 'rain') for (let k = 0; k < 3; k++) { const y = Y0 + ((k * 0.37 + 0.1) % 1) * h, x = ((s * 5 + k * 137) % (W.w + 160)) - 80; g.globalAlpha = 0.1; oval(x, y, 44, 13, '#101C3C'); oval(x + 22, y + 9, 34, 11, '#101C3C'); g.globalAlpha = 1; }
    if (!calm) airs(T, Y0, h);
    // clouds
    const step = S.busy ? Math.min(0.12, (T - (S.pt || T)) / 700) : 1;
    S.pt = T;
    const cloud = [];
    for (const p of W.puffs) {
      if (p.a !== p.to) p.a = p.to > p.a ? Math.min(p.to, p.a + step) : Math.max(p.to, p.a - step * (0.55 + (p.s % 1) * 0.9));
      if (p.a <= 0 || p.y < Y0 - 20 || p.y > Y1 + 20) continue;
      const k = p.a, x = Math.round(p.x - 22 + Math.sin(s * 0.35 + p.s) * 2.4 + (1 - k) * (p.s > 3.14 ? 18 : -18)), y = Math.round(p.y - 18 + Math.cos(s * 0.28 + p.s * 2) * 1.6 - (1 - k) * 8);
      cloud.push([p, x, y]);
      if (p.rim) { g.globalAlpha = 0.09 * k; g.drawImage(W.puffPics[p.k].dark, x + 3, y + 13); }
    }
    for (const [p, x, y] of cloud) { if (p.a < 1) g.globalAlpha = p.a; else g.globalAlpha = 1; const P = W.puffPics[p.k]; g.drawImage(p.rim || p.a < 1 ? P.rim : p.low ? P.low : P.body, x, y); }
    for (const [p, x, y] of cloud) if (p.fold && !p.rim && p.a === 1) g.drawImage(W.puffPics[p.k].fold, x, y - 3);
    g.globalAlpha = 1;
    // the light of the day, and lamps, windows and fire at night
    if (['rain', 'blizzard', 'ash'].includes(sky)) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.3; g.fillStyle = sky === 'ash' ? '#8A7F80' : '#7F93B8'; g.fillRect(0, Y0, W.w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (ls) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = ls; g.fillStyle = lc; g.fillRect(0, Y0, W.w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (lamps || L.lava) {
      g.globalCompositeOperation = 'lighter';
      const lit = (x, y, r, c, k) => { if (y < Y0 - r || y > Y1 + r) return; g.globalAlpha = Math.min(1, k); g.drawImage(frLampGlow(r, c), Math.round(x - r), Math.round(y - r)); };
      if (L.lava) for (let q = 0; q < W.sparks.length; q += 3) { const [x, y, p] = W.sparks[q]; lit(x, y, 20, '#FF5A1E', 0.2 + lamps * 0.12 + Math.sin(s * 1.3 + p) * 0.05); }
      if (lamps) {
        pools(0.34 * lamps);
        N.forEach((r, i) => { const n = o.node(i); if (!n.shown) return; if (n.k === 'wild' || n.k === 'trainer' || n.k === 'elite' || n.k === 'start') return; const A = place(i); for (const [x, y, rad, c] of A.lights) lit(r.x + x, r.y - 2 + y, Math.round(rad), c, lamps * (n.done ? 0.2 : i === o.at ? 0.28 : 0.46) * (0.92 + Math.sin(s * 5 + i + x) * 0.05)); });
        lit(me.x, me.y - 10, 34, '#FFD9A0', lamps * 0.4);
        if (o.foes) o.foes.forEach(([x, y]) => lit(x, y - 12, 24, '#FFE3C0', lamps * 0.4));
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
    // where you can go next
    if (S.busy < 500) N.forEach((r, i) => { const n = o.node(i); if (!n.shown || !n.next || me.walk || r.y < Y0 - 20 || r.y > Y1 + 90) return; if (n.k === 'trainer') bubble(r.x, r.y - 21, '#E5484D', T + i * 90); else arrow(r.x, r.y - n.tall, T + i * 130); });
    g.restore();
  };
  const room = (r, i, n, T) => {
    if (n.k === 'wild' || n.k === 'elite') return;
    const A = place(i), x = Math.round(r.x + (n.k === 'trainer' && n.done ? 13 : 0)), y = Math.round(r.y - (n.k === 'trainer' ? 0 : 2)), bob = A.bob && !n.done && Math.floor(T / 520 + i) % 2 ? 1 : 0;
    if (n.k === 'trainer') oval(x, y, 7, 2, 'rgba(16,20,44,.3)');
    if (n.k === 'meet' && !n.done) { oval(x, y - 2, 10, 2, 'rgba(16,20,44,.3)'); const hop = Math.floor(T / 460) % 7 === 0 ? 3 : Math.floor(T / 520) % 2; if (n.been) icon(n.pid, x, y - 3 - hop, -1); else shape(n.pid, x, y - 3 - hop); }
    if (n.done && n.k !== 'start') g.globalAlpha = 1;
    // breathing: the upper half goes down by one
    if (bob) { g.drawImage(A.cv, 0, 0, A.w, A.h - 9, x - A.w / 2, y - A.h + 2, A.w, A.h - 9); g.drawImage(A.cv, 0, A.h - 9, A.w, 9, x - A.w / 2, y - 8, A.w, 9); } else g.drawImage(A.cv, x - A.w / 2, y - A.h + 1);
    if (!n.done || n.k === 'boss') for (const f of A.fx) if (f[0] !== 'window') effect(f, x, y, T, i);
  };

  // about 14 pictures a second are enough for a world like this; walking and parting clouds get all of them
  const loop = (T) => {
    if (!el.isConnected || S.off) return;
    S.raf = requestAnimationFrame(loop);
    if (document.hidden) return;
    if (S.walk) S.walk(T);
    else if (T - S.last < (S.busy > 0 ? 30 : 70)) return;
    const dt = Math.min(200, T - S.last);
    S.last = T;
    if (S.busy > 0) S.busy = Math.max(0, S.busy - dt);
    roam(T);
    draw(T);
  };
  // scrolled past what is drawn: draw at once
  const onScroll = () => { if (!el.isConnected) return; const edge = (sc.getBoundingClientRect().top - el.getBoundingClientRect().top) / FR_PX, end = edge + sc.clientHeight / FR_PX; if (edge < S.a && S.a > 0 || end > S.b && S.b < el.height) draw(calm ? 0 : performance.now()); };
  sc.addEventListener('scroll', onScroll, { passive: true });
  // walks along a way: P are its points, pace 1 is a stroll. Three hops a step, dust where the feet come down.
  S.go = (P, pace, follow) => new Promise((done) => {
    const len = Math.abs(P[60][2] - P[0][2]) || 1, ms = Math.max(260, len * 13 * pace), hops = Math.max(2, Math.round(len / 15)), t0 = performance.now();
    me.walk = true;
    S.walk = (T) => {
      const u = Math.max(0, Math.min(1, (T - t0) / ms)), k = u * 60, i = Math.min(59, Math.floor(k)), f = k - i, x = P[i][0] + (P[i + 1][0] - P[i][0]) * f, y = P[i][1] + (P[i + 1][1] - P[i][1]) * f + 8;
      if (Math.abs(x - me.x) > 0.2) me.face = x > me.x ? 1 : -1;
      Object.assign(me, { x, y, hop: Math.abs(Math.sin(u * Math.PI * hops)) * 6 });
      trail.push([x, y]);
      if (trail.length > 400) trail.splice(0, 200);
      line();
      pals.forEach((c, j) => { c.hop = Math.abs(Math.sin((u * hops - 0.3 * (j + 1)) * Math.PI)) * 5; });
      const step = Math.floor(u * hops); // feet come down
      if (step !== S.step) { S.step = step; prints.push([x, y, T]); pals.forEach((c) => prints.push([c.x, c.y, T])); }
      follow(y - 8);
      if (u >= 1) { S.walk = null; me.hop = 0; me.walk = false; pals.forEach((c) => { c.hop = 0; }); done(); }
    };
  });
  S.stop = () => { S.off = true; cancelAnimationFrame(S.raf); sc.removeEventListener('scroll', onScroll); };
  S.draw = () => draw(calm ? 0 : performance.now());
  S.start = () => { S.draw(); if (!calm) S.raf = requestAnimationFrame(loop); };
  // whoever is under your finger jumps: one of yours, or a wild one
  S.poke = (x, y) => { const own = me.walk ? null : [me, ...pals].find((q) => Math.hypot(q.x - x, (q.y - 12 - y) * 1.1) < 15); if (own) { own.jump = performance.now(); return own; } const c = W.wild.map((q) => [Math.hypot(q.x - x, (q.y - 12 - y) * 1.1), q]).filter((q) => q[0] < 19).sort((a, z) => a[0] - z[0])[0]; if (!c || W.puffs.some((p) => p.a > 0.5 && Math.hypot(p.x - c[1].x, p.y - c[1].y + 8) < 11)) return null; c[1].jump = performance.now(); c[1].go = null; return c[1]; };
  return S;
}
