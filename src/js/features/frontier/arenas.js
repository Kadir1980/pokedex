/* ---------------- Battle Frontier: the arenas ----------------
   Every Gym looks like its type and has a rule of its own that counts for both sides. The rules are in the battle engine
   (tools/battle/arenas.mjs); here is what they look like: frArenaPaint() paints the hall once, FR_HALLS[kind].live moves
   what is in it, .front draws what lies between you and the Pokémon (water, darkness, lightning). Everything in the
   grain of the other rooms: 195 x 450, the foe stands at 137/212, yours at 49/287. */
const FR_KINDS = ['champ', 'normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy'];
const frKindOf = (ty) => FR_KINDS[ty] || 'champ';
// where a boss waits: Gym Leaders and the Elite Four in the hall of their type, with its rule; the Champion needs no tricks
const frHallOf = (b) => (b && ['gym', 'e4'].includes(b.c) ? frKindOf(b.t || 0) : 'champ');
const frHallDark = (kind) => !FR_HALLS[kind].day;
const frRuleOf = (b) => (frHallOf(b) === 'champ' ? '' : frHallOf(b));
const FR_STAND = [[137, 212, 54, 10], [49, 287, 64, 14]]; // where both stand: x, y, half width, half height
const FR_BODY = { p2: [137, 182], p1: [49, 244] };

function frArenaPaint(kind) {
  const w = FR_SW, h = 450, F = 186, cv = frCanvas(w, h), g = cv.getContext('2d'), H = FR_HALLS[kind], rnd = frMul32(kind.length * 977 + kind.charCodeAt(0)), D = g.createImageData(w, h), d = D.data;
  const rgb = {}, C = (c) => rgb[c] || (rgb[c] = frRgb(frHex6(c))), noise = frNoise(rnd);
  const mix = (a, b, k) => { const A = C(a), B = C(b); return `#${A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join('')}`; };
  // one of a row of colours for 0..1, neighbours melt into each other in a dither pattern
  const ramp = (cs, k, x, y) => cs[Math.max(0, Math.min(cs.length - 1, Math.floor(k * (cs.length - 1) + FR_BAYER[(x & 3) + ((y & 3) << 2)])))];
  const put = (x, y, c) => { const i = (y * w + x) * 4, q = C(c); d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255; };
  // the floor in perspective: u to the side, z into the distance
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x, y, y < F ? H.wall(x, y, ramp, noise) : H.floor(((x - 97) / (y - 140)) * 46, 5200 / (y - 140), x, y, ramp, noise));
  g.putImageData(D, 0, 0);
  const px = (x, y, c, a = 1, b = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), a, b); };
  const oval = (x, y, a, b, c) => { g.fillStyle = c; for (let j = -b; j <= b; j++) { const s = Math.round(a * Math.sqrt(1 - (j / (b + 0.5)) ** 2)); g.fillRect(Math.round(x - s), Math.round(y + j), s * 2, 1); } };
  const P = { g, px, oval, mix, rnd, w, F, crowd: (y0, c, n = 3) => { for (let r = 0; r < n; r++) for (let x = (r % 2) * 5 - 2; x < w; x += 10) { const y = y0 + r * 8 + Math.round(rnd() * 2), k = mix(c, ['#FFFFFF', '#000000', '#E8A070', '#7FA8E8'][(rnd() * 4) | 0], 0.12 + rnd() * 0.14); oval(x + 4, y, 3, 3, k); px(x, y + 4, mix(k, '#000000', 0.25), 9, 5); } } };
  if (H.set) H.set(P);
  // the two places to stand
  const [a, b, c, e] = H.mat;
  for (const [x, y, rx, ry] of FR_STAND) { g.globalAlpha = 0.3; oval(x + 1, y + 3, rx + 2, ry + 1, '#05060F'); g.globalAlpha = 1; oval(x, y + 1, rx, ry, a); oval(x, y, rx, ry, b); oval(x, y - 1, rx - 3, ry - 2, c); oval(x - 3, y - 2, rx * 0.62, ry * 0.5, e); }
  if (H.over) H.over(P);
  return cv;
}
// colours and things of each hall. wall and floor give the colour of a point, set stands things in front of the wall;
// day: bright enough for dark letters.
const FR_HALLS = (() => {
  const wrap = (v, n) => ((v % n) + n) % n, r = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const line = (P, x1, y1, x2, y2, c, t = 1) => { const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1); for (let i = 0; i <= n; i++) P.px(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, c, t, t); };
  // white lines of a court
  const court = (u, z) => Math.abs(Math.abs(u) - 34) < 0.9 || Math.abs(z - 72) < 1.3 || Math.abs(Math.hypot(u, (z - 72) * 0.9) - 11) < 0.9;
  const drift = (n, C, up, side, [X, Y, W, Hh], big = 0.8) => (px, s) => { for (let i = 0; i < n; i++) { const f = Math.sin(s * 1.6 + i * 2.3); if (f < -0.35) continue; const z = r(i, 3) > big ? 2 : 1; px(X + wrap(r(i) * W + s * side * (0.5 + r(i, 4)) + Math.sin(s * 0.6 + i) * 4, W), Y + wrap(r(i, 1) * Hh - s * up * (0.6 + r(i, 2)), Hh), C[f > 0.35 ? 0 : 1], z, z); } };
  const flashes = (px, s, y0 = 160) => { for (let i = 0; i < 5; i++) { const k = Math.floor(s * 0.9 + i * 0.37), q = wrap(s * 0.9 + i * 0.37, 1), x = 4 + r(k, i) * 186, y = y0 + r(k, i + 4) * 14; if (q < 0.1) { px(x - 3, y, '#FFFFFF', 7, 1); px(x, y - 3, '#FFFFFF', 1, 7); px(x - 1, y - 1, '#FFFFFF', 3, 3); } } };
  // open water: light in the distance, deep near you, with small waves that wander sideways
  const sea = (px, s, y0, y1, x0, w2, al) => {
    y0 = Math.round(y0);
    for (let y = y0; y < y1; y += 2) { const k = Math.min(1, (y - 160) / 200); px(x0, y, `rgba(${Math.round(78 - k * 52)},${Math.round(176 - k * 62)},${Math.round(224 - k * 42)},${al})`, w2, Math.min(2, y1 - y)); }
    if (w2 === 195) px(0, y0 - 1, '#D6F4FC', 195, 1);
    for (let i = 0; i < 74; i++) { const y = 166 + Math.floor(r(i, 21) ** 1.3 * 280), L2 = Math.round(4 + (y - 160) / 9 + r(i, 22) * 8), q = Math.sin(s * 1.1 + i * 1.9), x = wrap(r(i, 23) * 230 + s * (i % 2 ? 5 : -4), 230) - 20, a = Math.max(x, x0), b = Math.min(x + L2, x0 + w2); if (y < y0 + 2 || y >= y1 || b <= a || q < -0.4) continue; px(a, y, i % 3 ? 'rgba(150,222,246,.75)' : 'rgba(18,92,156,.55)', b - a, y > 270 && i % 3 === 0 ? 2 : 1); if (q > 0.6 && i % 3 === 1) px(Math.max(a, x + L2 * 0.3), y - 1, '#F4FCFF', Math.max(0, Math.min(b, x + L2 * 0.7) - Math.max(a, x + L2 * 0.3)), 1); }
  };
  // how long ago something happened, 0..1 over its time, or -1
  const since = (S, ev, sec, s) => { const q = S.at && S.at[ev]; return q == null || s - q > sec || s < q ? -1 : (s - q) / sec; };
  const body = (S) => FR_BODY[S.side || 'p2'];
  return {
    champ: {
      mat: ['#6E4E12', '#E0B84A', '#F0D076', '#FFF0B8'],
      wall: (x, y, R, n) => { const b2 = Math.abs(x - 97 + (y - 0) * 0.16) < 7 + y * 0.12 || Math.abs(x - 97 - y * 0.16) < 7 + y * 0.12; if (y < 118) return n(x / 1.8, y / 1.8) > 0.86 && y < 96 ? '#FFFFFF' : R(b2 ? ['#24306E', '#3A4A94', '#5A6CB8'] : ['#0A0E2A', '#141C48', '#22306A'], y / 118, x, y); return y < 122 ? '#E8C04A' : R(['#1A1F48', '#2A3060'], (y - 122) / 64, x, y); },
      floor: (u, z, x, y, R) => { const q = Math.hypot(u, (z - 72) * 0.9); if (Math.abs(q - 13) < 1 || Math.abs(q - 30) < 1.1 || Math.abs(Math.abs(u) - 40) < 0.9) return '#F0D076'; const a = Math.atan2((z - 72) * 0.9, u), s2 = q < 11 && q > 0.5 && Math.cos(a * 5 + 1.57) > q / 11 - 0.3; return s2 ? '#F0D076' : wrap(u + 300, 20) < 0.4 || wrap(z, 24) < 0.7 ? '#1A2050' : R(['#2C3676', '#3A468C', '#4C5AA4'], 0.3 + r(Math.floor((u + 300) / 20), Math.floor(z / 24)) * 0.5, x, y); },
      set: (P) => { P.crowd(128, '#5A5C9A', 6); for (const x of [6, 48, 136, 178]) { P.px(x, 96, '#8A6A1E', 11, 92); P.px(x, 96, '#E8C04A', 8, 92); P.px(x, 96, '#FFF0B8', 2, 92); P.px(x - 3, 92, '#F0D076', 17, 5); P.px(x - 3, 182, '#F0D076', 17, 6); } },
      live: (px, s) => { flashes(px, s, 128); drift(20, ['#FFF0B8', '#E0B84A'], -6, 2, [0, 0, 195, 190], 0.6)(px, s); },
    },
    normal: {
      day: 1, mat: ['#7A5430', '#E9C98F', '#F3DDB0', '#FFF0CE'],
      wall: (x, y, R) => { if (y > 172) return y > 183 ? '#5B3A22' : '#8A5E38'; const p = wrap(x, 39); if (y > 34 && y < 128 && p > 8 && p < 31) return p === 9 || p === 30 || y === 35 || y === 127 || p === 19 || p === 20 || y === 80 ? '#8A5E38' : R(['#6FB4EA', '#A9D8F5', '#E4F4FB'], (y - 34) / 94, x, y); return R(['#C99B62', '#E2BC83', '#EDD0A0'], y / 172, x, y); },
      floor: (u, z, x, y, R) => { if (court(u, z)) return '#FFFDF4'; const p = Math.floor((u + 400) / 5), q = wrap(z * 1.4 + p * 17, 40); return wrap(u + 400, 5) < 0.35 || q < 0.9 ? '#9A6434' : R(['#B97C42', '#CD9152', '#DDA866'], 0.35 + r(p, Math.floor((z * 1.4 + p * 17) / 40)) * 0.5, x, y); },
      set: (P) => { for (let i = 0; i < 9; i++) { const x = 8 + i * 22, c = ['#D8452F', '#F4F1E6', '#3E77C9'][i % 3]; for (let j = 0; j < 9; j++) P.px(x + j * 0.6, 14 + j + Math.sin(i) * 2, c, 12 - j * 1.2, 1); } line(P, 0, 12, 195, 14, '#5B3A22'); P.crowd(150, '#8A7BA8', 2); P.px(0, 171, '#F4F1E6', 195, 2); },
      live: (px, s) => drift(14, ['#FFF6DC', '#E9CF9C'], -1.5, 1, [0, 40, 195, 140])(px, s),
    },
    fighting: {
      mat: ['#7A3A2C', '#E9DFC2', '#F4EDD6', '#FFFAEA'],
      wall: (x, y, R) => (Math.abs(x - 60) < y * 0.22 || Math.abs(x - 140) < y * 0.22 ? R(['#3A3150', '#5C4A66', '#8A6C74'], 1 - y / 186, x, y) : R(['#120E1E', '#1E1730', '#33233E'], y / 186, x, y)),
      floor: (u, z, x, y, R) => (Math.abs(u) > 40 ? R(['#1A1428', '#2B2038'], 0.5, x, y) : Math.abs(u) > 37 ? '#C23B2B' : court(u, z) && Math.abs(u) < 30 ? '#E9DFC2' : wrap(u + 200, 20) < 0.4 || wrap(z, 26) < 0.6 ? '#3E4A78' : R(['#4C5A8C', '#5D6CA0', '#7080B4'], 0.75 - (y - 186) / 420, x, y)),
      set: (P) => {
        P.crowd(136, '#6A4A6E', 5);
        for (const [y, c] of [[166, '#D8452F'], [174, '#F4F1E6'], [182, '#3E77C9']]) { P.px(22, y, c, 152, 2); P.px(22, y + 2, 'rgba(0,0,0,.35)', 152, 1); }
        for (const x of [16, 172]) { P.px(x, 156, '#2A2238', 8, 34); P.px(x + 1, 156, '#8E86A8', 2, 34); P.px(x - 1, 152, '#D8452F', 10, 5); }
      },
      live: (px, s) => flashes(px, s, 138),
      front: (px, s, S) => { const q = since(S, 'cheer', 1.8, s); if (q >= 0) for (let i = 0; i < 46; i++) { const x = r(i, 1) * 195 + Math.sin(s * 5 + i) * 4, y = 30 + r(i, 2) * 90 + q * (150 + r(i, 3) * 90); px(x, y, ['#FFD84A', '#FF5C6E', '#6EC7FF', '#8BE28A', '#FFFFFF'][i % 5], Math.sin(s * 9 + i) > 0 ? 3 : 1, 2); } },
    },
    flying: {
      day: 1, mat: ['#6E5136', '#A98258', '#C39B6B', '#D9B688'],
      wall: (x, y, R, n) => { const c = n(x / 34 + y / 60, y / 15); return c > 0.62 - (y - 60) / 520 + Math.max(0, 74 - y) / 130 ? R(['#C7E2F4', '#EAF6FC', '#FFFFFF'], (c - 0.45) * 2.4, x, y) : R(['#2E8BE0', '#59ABEE', '#8CCBF6', '#C4E8FB'], y / 186, x, y); },
      floor: (u, z, x, y, R, n) => { if (Math.abs(u) > 42) return R(['#A9D4F0', '#D3ECF9', '#FFFFFF'], n(x / 30, y / 12), x, y); if (Math.abs(u) > 39.5) return '#5A3E28'; const p = Math.floor(z / 5); return wrap(z, 5) < 0.5 ? '#7A583A' : Math.abs(Math.abs(u) - 30) < 0.8 ? '#F6F1E0' : R(['#A67C52', '#BC9164', '#CFA678'], 0.2 + r(p) * 0.7, x, y); },
      set: (P) => { for (const [x, d] of [[14, 1], [180, 1]]) { P.px(x, 122, '#7E8794', 2, 66); P.px(x, 122, '#C9D0DA', 1, 66); } for (const x of [30, 58, 86, 114, 142, 170]) { P.px(x, 172, '#8A6A48', 3, 16); } P.px(20, 174, '#C9A070', 156, 3); P.px(20, 181, '#A67C52', 156, 2); },
      // the wind socks show where the wind goes
      live: (px, s, S) => { const to = (S.wind || 'p2') === 'p1' ? 1 : -1; for (const x of [15, 181]) for (let i = 0; i < 16; i++) { const y = 124 + Math.sin(s * 9 - i * 0.6) * (i * 0.14), c = i % 8 < 4 ? '#F0563C' : '#FFFFFF'; px(x + i * to, y + i * 0.12, c, 1, 7 - (i >> 2)); } },
      front: (px, s, S) => { const to = (S.wind || 'p2') === 'p1' ? 1 : -1; for (let i = 0; i < 20; i++) { const v = 120 + r(i, 2) * 120, L = 10 + r(i, 3) * 22, x = wrap(r(i) * 260 + s * v * to, 260) - 30, y = 70 + r(i, 1) * 220 - x * 0.18 + 18; px(x, y, i % 3 ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.85)', L, 1); if (i % 5 === 0) px(x + (to > 0 ? L : -3), y - 2 + Math.sin(s * 8 + i) * 3, '#8CCB5E', 3, 2); } },
    },
    poison: {
      mat: ['#33244A', '#6A4C86', '#7E5E9C', '#9878B4'],
      wall: (x, y, R) => { const row = Math.floor(y / 12), q = wrap(x + (row % 2) * 13, 26); return wrap(y, 12) < 1 || q < 1 ? '#1B1226' : R(['#2A1C3C', '#3E2A54', '#54386C'], 0.2 + r(row, Math.floor((x + (row % 2) * 13) / 26)) * 0.5 + (y / 186) * 0.25, x, y); },
      floor: (u, z, x, y, R, n) => { const k = n(u / 9 + 50, z / 15); if (k > 0.6) return k > 0.72 ? R(['#B23FD0', '#D86BF0', '#F0A8FF'], (k - 0.72) * 6, x, y) : k < 0.62 ? '#4A1C5E' : '#8E2FB0'; return R(['#2C2038', '#3B2C4A', '#4C3A5C'], 0.3 + r(Math.floor(u / 8), Math.floor(z / 10)) * 0.5, x, y); },
      set: (P) => {
        for (const [y, c] of [[52, '#5E7A54'], [96, '#6E8A60']]) { P.px(0, y, P.mix(c, '#000000', 0.45), 195, 13); P.px(0, y + 1, c, 195, 8); P.px(0, y + 2, P.mix(c, '#FFFFFF', 0.4), 195, 2); for (const x of [20, 84, 150]) { P.px(x, y - 2, P.mix(c, '#000000', 0.3), 9, 17); P.px(x + 1, y - 2, P.mix(c, '#FFFFFF', 0.25), 2, 17); } }
        for (const x of [118, 60]) { P.px(x, 108, '#2B3526', 12, 9); P.px(x + 2, 116, '#C24FE0', 8, 70); P.px(x + 3, 116, '#EBA0FF', 2, 70); P.oval(x + 6, 186, 15, 4, '#D86BF0'); }
      },
      live: (px, s) => { for (const X of [62, 120]) for (let i = 0; i < 7; i++) px(X + (i * 3) % 8, 116 + wrap(i * 11 + s * 60, 70), '#F6CCFF', 1, 6); for (let i = 0; i < 16; i++) { const q = wrap(s * (0.3 + r(i, 2) * 0.4) + r(i), 1), z = q < 0.8 ? 1 + Math.round(q * 3) : 0; if (z) px(r(i, 3) * 190, 200 + r(i, 4) * 180, '#F0A8FF', z, z); } },
      front: (px, s, S) => { for (let i = 0; i < 12; i++) { const x = wrap(r(i) * 240 + s * (5 + r(i, 1) * 6), 240) - 30, y = 236 + r(i, 2) * 90; px(x, y, 'rgba(190,110,220,.2)', 40, 5); px(x + 6, y - 3, 'rgba(190,110,220,.16)', 26, 3); } const q = since(S, 'step', 1.1, s), [bx, by] = body(S); if (q >= 0) for (let i = 0; i < 14; i++) { const a = i * 0.45, d2 = 10 + q * 28; px(bx + Math.cos(a) * d2, by + 28 - Math.sin(q * 3.1) * (12 + r(i) * 20), i % 2 ? '#D86BF0' : '#F6CCFF', 3, 3); } },
    },
    ground: {
      day: 1, mat: ['#8A5F2C', '#D0A058', '#DDB26C', '#EBC888'],
      wall: (x, y, R, n) => { const e = 40 + n(x / 26, 1) * 34; if (y < e) return R(['#F0B860', '#F8D48A', '#FCE8B8'], y / e, x, y); const k = y + n(x / 30, 4) * 8; return wrap(k, 17) < 2 ? '#8A4A26' : R(['#A55A2E', '#C27440', '#D68C52'], n(x / 9, y / 24) * 0.8 + 0.1, x, y); },
      floor: (u, z, x, y, R, n) => { let k = 0.5 + n(u / 12, z / 10) * 0.3; for (const [sx, sy, a, b] of FR_STAND) { const dx = (x - sx) / a, dy = (y - sy) / b, q = Math.hypot(dx, dy); if (q < 1.75) k = 0.5 + Math.sin(q * 11 - Math.atan2(dy, dx) * 2) * 0.32; } return R(['#A8783C', '#C49250', '#D8AC68', '#E8C488'], k, x, y); },
      set: (P) => { for (const [x, y, a] of [[10, 184, 17], [186, 186, 20], [36, 189, 8], [160, 190, 7]]) { P.oval(x, y - a * 0.5, a, Math.round(a * 0.62), '#7A3F20'); P.oval(x - 1, y - a * 0.62, a - 2, Math.round(a * 0.5), '#B4683A'); P.oval(x - a * 0.25, y - a * 0.8, a * 0.5, Math.round(a * 0.24), '#D68C52'); } },
      live: (px, s) => { for (const [X, Y, a, b] of FR_STAND) for (let i = 0; i < 20; i++) { const q = wrap(r(i) - s * 0.09, 1), t2 = i * 1.7 + s * 0.9 + (1 - q) * 4, d2 = 0.5 + q * 1.2; px(X + Math.cos(t2) * a * d2, Y + Math.sin(t2) * b * d2, i % 2 ? '#F4DCA8' : '#8A5F2C', 2, 1); } },
      front: (px, s, S) => { const q = since(S, 'sink', 1, s), [bx, by] = body(S); if (q >= 0) for (let i = 0; i < 18; i++) px(bx - 34 + r(i) * 68, by + 32 - Math.sin(q * 3.14) * (6 + r(i, 1) * 22), i % 2 ? '#EBC888' : '#A8783C', 2, 2); },
    },
    rock: {
      mat: ['#4B4238', '#8E806C', '#A29480', '#BDB09A'],
      wall: (x, y, R, n) => { const k = n(x / 13, y / 13) * 0.7 + n(x / 5, y / 6 + 40) * 0.3; return k < 0.32 ? '#2B241E' : R(['#4A3F34', '#65574A', '#7F7060'], k * 0.8 + (y < 60 ? -0.15 : 0.1), x, y); },
      floor: (u, z, x, y, R, n) => { const a = Math.floor(u / 7 + n(u / 9, z / 9) * 2), b = Math.floor(z / 9 + n(z / 9, u / 9) * 2), e = wrap(u / 7 + n(u / 9, z / 9) * 2, 1) < 0.07 || wrap(z / 9 + n(z / 9, u / 9) * 2, 1) < 0.07; return e ? '#54493C' : R(['#77695A', '#8C7D6B', '#A19180'], 0.2 + r(a, b) * 0.7, x, y); },
      set: (P) => {
        // boulders with a broken outline, lit from the upper left
        const rock = (x, y, a, b) => {
          const n = 7, top = Array.from({ length: n + 1 }, (_, i) => b * (0.5 + 0.5 * Math.sin((i / n) * 3.1416)) * (0.78 + P.rnd() * 0.3));
          P.g.globalAlpha = 0.35; P.oval(x + 3, y + 1, a + 3, 4, '#0E0B08'); P.g.globalAlpha = 1;
          for (let i = -a; i <= a; i++) {
            const k = ((i + a) / (2 * a)) * n, q = Math.min(n - 1, Math.floor(k)), hh = Math.round(top[q] + (top[q + 1] - top[q]) * (k - q) - Math.max(0, Math.abs(i) - a * 0.82) * 1.6), up = top[q + 1] >= top[q];
            if (hh < 2) continue;
            P.px(x + i, y - hh, i > a * 0.45 ? '#57493C' : up ? '#8E7E6B' : '#73655A', 1, hh);
            P.px(x + i, y - hh, up ? '#BBAA92' : '#8E7E6B', 1, 2 + Math.round(hh * (up ? 0.2 : 0.06)));
            P.px(x + i, y - Math.round(hh * 0.22), '#4B3F35', 1, Math.round(hh * 0.22));
          }
        };
        rock(12, 190, 24, 50); rock(182, 191, 27, 66); rock(45, 189, 13, 20); rock(152, 192, 10, 14); rock(97, 187, 8, 9);
        for (const [x, l, m] of [[24, 30, 9], [70, 44, 11], [92, 24, 8], [128, 34, 9], [150, 52, 12], [178, 26, 10]]) for (let q = 0; q < l; q++) { const s2 = Math.max(1, m * (1 - q / l) ** 1.3); P.px(x - s2, q, '#3A3028', s2 * 2); P.px(x - s2, q, '#6E6050', s2 * 0.8); }
      },
      live: (px, s) => drift(20, ['#D9C49A', '#A9926A'], -3, 26, [0, 90, 195, 150])(px, s),
      front: (px, s) => { for (let i = 0; i < 34; i++) { const v = 150 + r(i, 2) * 90, x = wrap(r(i) * 240 + s * v, 240) - 24, y = 60 + r(i, 1) * 250 + Math.sin(s * 2 + i) * 4; px(x, y, i % 3 ? 'rgba(226,196,138,.7)' : 'rgba(150,116,70,.7)', 4 + r(i, 3) * 9, 1); } },
    },
    bug: {
      mat: ['#33451E', '#6B8A3A', '#7FA046', '#9CBC5C'],
      wall: (x, y, R, n) => { const q = wrap(x + 12, 39), wood = q < 13 + Math.sin(y / 20) * 1.6; return wood ? (q < 2 ? '#2A1E14' : R(['#3A2A1C', '#523C28', '#6B5036'], 0.8 - q / 16 + n(x / 3, y / 18) * 0.3, x, y)) : R(['#0E2014', '#1A3820', '#2C5A2C', '#4B8238'], n(x / 11, y / 13) * 0.6 + (y / 186) * 0.3, x, y); },
      floor: (u, z, x, y, R, n) => R(['#2E4A1E', '#40642A', '#547C36', '#6B9444'], n(u / 6, z / 7) * 0.8 + 0.1, x, y),
      set: (P) => {
        // one large web between the trees, and what hangs in it
        const web = (cx, cy, R2, k) => { const A = Array.from({ length: k }, (_, i) => (i / k) * 6.283 + 0.2); P.g.globalAlpha = 0.75; for (const a of A) line(P, cx, cy, cx + Math.cos(a) * R2 * 1.15, cy + Math.sin(a) * R2 * 0.9, '#DDE8E0'); for (let q = 1; q < 6; q++) A.forEach((a, i) => { const b = A[(i + 1) % k] + (i === k - 1 ? 6.283 : 0), d2 = (R2 * q) / 5.4; line(P, cx + Math.cos(a) * d2, cy + Math.sin(a) * d2 * 0.8, cx + Math.cos(b) * d2, cy + Math.sin(b) * d2 * 0.8, '#C6D4CC'); }); P.g.globalAlpha = 1; };
        web(97, 100, 74, 11); web(6, 40, 34, 9); web(188, 30, 30, 9);
        for (const [x, y, a] of [[36, 74, 1], [160, 92, 0.8], [120, 40, 0.7]]) { line(P, x, 0, x, y, '#DDE8E0'); for (let j = 0; j < 24 * a; j++) { const s2 = Math.sin((j / (24 * a)) * 3.14) * 7 * a; P.px(x - s2, y + j, j % 4 ? '#E6E2CC' : '#B7B296', s2 * 2 + 1); } }
        P.g.globalAlpha = 0.5; for (const [X, Y, a, b] of FR_STAND) for (let i = 0; i < 9; i++) { const q = (i / 9) * 6.283; line(P, X, Y, X + Math.cos(q) * a * 1.25, Y + Math.sin(q) * b * 1.35, '#DDE8E0'); } P.g.globalAlpha = 1;
      },
      live: (px, s) => drift(12, ['#F4FFB0', '#A9CC4A'], 2, 3, [0, 60, 195, 160], 0.6)(px, s),
      // the swarm waits above and comes down on whoever was hit
      front: (px, s, S) => { const q = since(S, 'swarm', 0.95, s), [bx, by] = body(S), k = q < 0 ? 0 : Math.sin(Math.min(1, q * 1.15) * 3.14), cx = 97 + (bx - 97) * k + Math.sin(s * 0.7) * 26 * (1 - k), cy = 92 + (by - 92) * k; for (let i = 0; i < 30; i++) { const a = s * (3 + r(i, 1) * 4) + i * 2.1, d2 = 7 + r(i) * 20, x = cx + Math.cos(a) * d2, y = cy + Math.sin(a * 1.3) * d2 * 0.62; px(x, y, '#1B1410', 2, 2); px(x + (Math.sin(s * 40 + i) > 0 ? -1 : 1), y - 1, 'rgba(255,255,255,.85)', 2, 1); if (i % 4 === 0) px(x, y + 1, '#F2B21E', 2, 1); } },
    },
    ghost: {
      mat: ['#1B1630', '#4A3F6A', '#5A4E7C', '#74679A'],
      wall: (x, y, R) => { const a = Math.abs(x - 97), arch = y > 26 && a < 32 && (y > 62 || Math.hypot(a, y - 62) < 32); if (arch) { const m = Math.hypot(x - 108, y - 98); return m < 11 ? '#F2EBC8' : a === 31 || a === 0 || y === 90 ? '#120D20' : R(['#2B2A5E', '#4A4386', '#7A64A8'], (y - 26) / 160, x, y); } if (a < 37 && a > 31 && y > 26) return '#0D0A18'; return wrap(y, 14) < 1 || wrap(x + (Math.floor(y / 14) % 2) * 12, 24) < 1 ? '#0F0B1A' : R(['#1C1630', '#282040', '#362B52'], y / 220 + r(Math.floor(y / 14), Math.floor(x / 24)) * 0.3, x, y); },
      floor: (u, z, x, y, R, n) => { const c = (Math.floor(u / 9 + 100) + Math.floor(z / 11)) % 2; return R(c ? ['#241C3A', '#30264C', '#3E3260'] : ['#3A2F58', '#4A3D6C', '#5C4E82'], 0.2 + n(u / 7, z / 7) * 0.7, x, y); },
      set: (P) => {
        const stone = (x, y, a, b, t2) => { P.px(x - a, y - b, '#0D0A18', a * 2 + 2, b); P.oval(x + 1, y - b, a, a - 2, '#0D0A18'); P.px(x - a, y - b, '#6F6A84', a * 2, b); P.oval(x, y - b, a, a - 2, '#6F6A84'); P.px(x - a, y - b, '#9792AC', 2, b); for (let j = 0; j < 3; j++) P.px(x - a * 0.5, y - b + 2 + j * 4, '#4A4560', a * (j === 2 ? 0.6 : 1), 1); P.px(x - a + 1, y - 3, '#4E6A48', a * 0.8, 3); };
        stone(18, 194, 10, 22); stone(176, 193, 11, 25); stone(48, 190, 7, 14); stone(148, 190, 6, 12);
        for (const [x, y, k] of [[64, 188, 13], [70, 190, 8], [128, 188, 11], [134, 190, 15]]) { P.px(x, y - k, '#E9E2CC', 4, k); P.px(x, y - k, '#FFFBEA', 1, k); P.px(x - 1, y, '#8C7A3A', 6, 2); }
      },
      live: (px, s) => { for (const [x, y] of [[65, 172], [71, 179], [129, 174], [135, 172]]) { const f = Math.floor(s * 9 + x) % 3; px(x - 3, y - 6, 'rgba(150,130,255,.22)', 8, 8); px(x, y - 4 - f, '#A9C4FF', 2, 5 + f); px(x, y - 1, '#FFFFFF', 2, 2); } },
      front: (px, s, S) => {
        const wisp = (x, y, k) => { for (let i = 5; i >= 0; i--) px(x - Math.sin(s * 5 + i * 0.7 + k) * i * 0.9 - 2, y + i * 2.2, `rgba(170,150,255,${0.5 - i * 0.07})`, 5 - (i >> 1), 3); px(x - 3, y - 3, '#CFC2FF', 7, 6); px(x - 2, y - 2, '#FFFFFF', 5, 3); px(x - 2, y - 1, '#2B1F52', 1, 2); px(x + 1, y - 1, '#2B1F52', 1, 2); };
        const q = since(S, 'grudge', 1.5, s), a = FR_BODY[S.side], z = FR_BODY[S.side === 'p1' ? 'p2' : 'p1'];
        if (q >= 0 && a) for (let i = 0; i < 4; i++) { const k = Math.max(0, Math.min(1, q * 1.5 - i * 0.12)); wisp(a[0] + (z[0] - a[0]) * k + Math.sin(k * 6 + i) * 14, a[1] + (z[1] - a[1]) * k - Math.sin(k * 3.14) * 34, i); }
        for (let i = 0; i < 3; i++) wisp(97 + Math.cos(s * 0.4 + i * 2.1) * 88, 120 + Math.sin(s * 0.6 + i * 2.6) * 34, i);
        for (let i = 0; i < 9; i++) px(wrap(r(i) * 250 + s * (4 + i % 3 * 3), 250) - 40, 200 + r(i, 1) * 110, 'rgba(180,170,230,.13)', 56, 6);
      },
    },
    steel: {
      mat: ['#2C3440', '#8A97A8', '#A3B0C0', '#C6D0DC'],
      wall: (x, y, R) => { const p = wrap(x, 48), q = wrap(y, 46); if (p < 1 || q < 1) return '#232A34'; if ((p < 6 || p > 43) && (q < 6 || q > 41) && wrap(p, 4) < 2 && wrap(q, 4) < 2) return '#B9C4D2'; return R(['#3C4654', '#4E5A6A', '#647284'], 0.7 - p / 90 - q / 130 + (y / 186) * 0.2, x, y); },
      floor: (u, z, x, y, R) => { const p = wrap(u + 300, 18), q = wrap(z, 20); if (p < 0.6 || q < 0.8) return '#2A323E'; const a = wrap(u + z * 0.5, 4.5) < 1.1 && wrap(u - z * 0.5, 4.5) < 2.6; return a ? '#93A0B2' : R(['#566376', '#667488', '#78879A'], 0.6 - p / 40, x, y); },
      set: (P) => { P.px(0, 178, '#E0A81E', 195, 8); for (let x = -8; x < 195; x += 14) for (let j = 0; j < 8; j++) P.px(x + j, 178 + j, '#1E242C', 7); P.px(0, 176, '#C6D0DC', 195, 2); },
      // wheels that turn behind the wall
      live: (px, s) => { const gear = (cx, cy, R2, n, v, c, e) => { for (let i = 0; i < n; i++) { const a = s * v + (i / n) * 6.283; px(cx + Math.cos(a) * (R2 + 3) - 3, cy + Math.sin(a) * (R2 + 3) - 3, c, 7, 7); } for (let j = -R2; j <= R2; j++) { const k = Math.round(Math.sqrt(R2 * R2 - j * j)); px(cx - k, cy + j, j < -R2 * 0.3 ? e : c, k * 2, 1); } const m = R2 * 0.42; for (let j = -m; j <= m; j++) { const k = Math.round(Math.sqrt(m * m - j * j)); px(cx - k, cy + j, '#1B2129', k * 2, 1); } for (let i = 0; i < 3; i++) { const a = s * v + i * 2.09; px(cx + Math.cos(a) * R2 * 0.7 - 2, cy + Math.sin(a) * R2 * 0.7 - 2, '#1B2129', 4, 4); } }; gear(44, 92, 32, 12, 0.35, '#7F8C9E', '#9FACBD'); gear(103, 118, 19, 8, -0.56, '#6E7B8C', '#8D9AAC'); gear(154, 82, 27, 10, 0.4, '#8794A6', '#A8B5C5'); },
      front: (px, s, S) => { const q = since(S, 'plate', 0.8, s), [bx, by] = body(S); if (q < 0) return; const a = q < 0.7 ? 1 : (1 - q) / 0.3; for (let j = -26; j <= 26; j++) { const k = Math.round(j < 6 ? 24 : 24 - (j - 6) * 1.15); if (k <= 0) continue; px(bx - k, by + j, `rgba(150,166,186,${0.78 * a})`, k * 2, 1); px(bx - k, by + j, `rgba(235,242,250,${a})`, 2, 1); px(bx + k - 2, by + j, `rgba(60,72,90,${a})`, 2, 1); const g2 = bx - 40 + q * 110 - j * 0.6; if (g2 > bx - k && g2 < bx + k - 8) px(g2, by + j, `rgba(255,255,255,${0.9 * a})`, 8, 1); } for (const [x, y] of [[-17, -20], [14, -20], [-17, 2], [14, 2]]) px(bx + x, by + y, `rgba(60,72,90,${a})`, 3, 3); },
    },
    fire: {
      mat: ['#1C1214', '#4A3834', '#5E4841', '#7A6054'],
      wall: (x, y, R, n) => { const k = n(x / 12, y / 16), f = Math.abs(x - 97 - Math.sin(y / 17) * 5) < 17 + Math.sin(y / 9) * 2; if (f) return R(['#FFF2A0', '#FFC23E', '#F4761C', '#D8401A'], Math.abs(x - 97) / 22 + n(x / 4, y / 14) * 0.5, x, y); return k > 0.66 ? R(['#8C2A16', '#C23E1A'], k, x, y) : R(['#1A0F12', '#2C191A', '#432624', '#5E342C'], k * 0.9 + (Math.abs(x - 97) < 44 ? 0.25 : 0), x, y); },
      floor: (u, z, x, y, R, n) => { const k = Math.abs(n(u / 11 + 20, z / 14) - 0.5) + Math.abs(n(u / 4, z / 5 + 9) - 0.5) * 0.18; return k < 0.035 ? '#FFE27A' : k < 0.065 ? '#FF9A2E' : k < 0.095 ? '#C8391A' : R(['#221618', '#332221', '#47302C'], n(u / 5, z / 6), x, y); },
      set: (P) => { for (const x of [22, 172]) { P.px(x - 3, 140, '#3A2A28', 7, 48); P.px(x - 3, 140, '#6A4F48', 2, 48); P.px(x - 12, 128, '#2A1C1C', 25, 5); P.px(x - 10, 133, '#3A2A28', 21, 7); } P.oval(97, 187, 34, 5, '#FF9A2E'); P.oval(97, 187, 26, 3, '#FFE27A'); },
      live: (px, s) => { for (const x of [22, 172]) for (let i = 0; i < 16; i++) { const q = wrap(r(i, x) + s * (0.9 + r(i, 1) * 0.6), 1), k = (1 - q) * 9; px(x - k + r(i, 2) * k * 2 - 1, 127 - q * 30, q < 0.3 ? '#FFF2A0' : q < 0.62 ? '#FFB02E' : '#E8481A', 3, 4); } for (let i = 0; i < 12; i++) px(82 + r(i, 5) * 30, wrap(r(i, 6) * 186 + s * 34, 186), i % 2 ? '#FFF6C0' : '#F4761C', 2, 7); },
      front: (px, s, S) => { drift(30, ['#FFC23E', '#F4561C'], 26, 5, [0, 60, 195, 250], 0.7)(px, s); for (const ev of ['hot', 'burn']) { const q = since(S, ev, 1.2, s), [bx, by] = body(S); if (q >= 0) for (let i = 0; i < 16; i++) { const y = by + 32 - wrap(q * 1.6 + r(i), 1) * (ev === 'burn' ? 46 : 26); px(bx - 24 + r(i, 1) * 48, y, ev === 'burn' ? (i % 2 ? '#FFB02E' : '#F4561C') : 'rgba(240,235,230,.6)', 4, 4); } } },
    },
    water: {
      day: 1, mat: ['#5A6E86', '#D8E4EE', '#EEF5FA', '#FFFFFF'],
      wall: (x, y, R) => { if (y > 150) return y > 180 ? '#1C6C9C' : y > 176 ? '#F2F8FC' : wrap(x, 8) < 1 || wrap(y, 8) < 1 ? '#8FC4DC' : R(['#BEE3F0', '#D6F0F8'], r(Math.floor(x / 8), Math.floor(y / 8)), x, y); const p = wrap(x, 49); if (y > 24 && y < 132 && p > 5 && p < 43) return p === 6 || p === 42 || y === 25 || y === 131 || p === 24 ? '#F2F8FC' : R(['#4FA8E4', '#8ED0F2', '#D8F0FA'], (y - 24) / 108, x, y); return R(['#6FB6D4', '#93CCE2', '#B2DEEC'], y / 150, x, y); },
      floor: (u, z, x, y, R, n) => { if (Math.abs(u) > 46) return wrap(u, 6) < 0.6 || wrap(z, 8) < 0.7 ? '#9CC9DC' : '#DDF1F8'; if (Math.abs(u) > 43.5) return '#F2F8FC'; const k = n(u / 7, z / 5) * 0.75 + Math.sin(z / 2.6 + n(u / 9, z / 9) * 6) * 0.12 + 0.14; if (Math.abs(Math.abs(u) - 15) < 0.7) return wrap(z, 6) < 3 ? '#F2705C' : '#FFFFFF'; return k > 0.72 ? '#D6F4FC' : R(['#1C7FC0', '#2F9AD4', '#56B6E4'], k, x, y); },
      set: (P) => { for (const x of [8, 180]) { P.px(x, 120, '#E8EEF4', 6, 68); P.px(x, 120, '#FFFFFF', 2, 68); P.px(x - 2, 134, '#F2705C', 10, 4); P.px(x - 2, 154, '#F2705C', 10, 4); } for (const [x, y] of [[60, 158], [132, 160]]) { P.oval(x, y, 8, 8, '#F2705C'); P.px(x - 8, y - 2, '#FFFFFF', 16, 4); P.px(x - 2, y - 8, '#FFFFFF', 4, 16); P.oval(x, y, 4, 4, '#D6F0F8'); } },
      // the basin fills up: the whole floor turns into water, with its edge a little higher every turn
      live: (px, s, S) => { const L = S.lv || 0; for (let i = 0; i < 22; i++) { const y = 194 + r(i) * 190, q = Math.sin(s * 1.7 + i * 2); if (q > 0) px(r(i, 1) * 170 + 8 + q * 3, y, '#FFFFFF', 5 + (y - 190) / 20, 1); } if (L > 0) sea(px, s, 186 - L * 0.55, 450, 0, 195, 0.93); },
      front: (px, s, S) => {
        const L = S.lv || 0;
        if (L <= 0) return;
        for (const [X, Y, a, b, k] of [[137, 212, 56, 10, 0.95], [49, 287, 68, 14, 1.35]]) { const top = Y - L * k; for (let j = 0; j < Math.round(b * 0.5); j++) { const s2 = Math.round(a * Math.sqrt(1 - (1 - j / (b * 0.5)) ** 2)); px(X - s2, top - b * 0.5 + j, 'rgba(86,182,228,.78)', s2 * 2, 1); } sea(px, s, top, Y + b, X - a, a * 2, 0.78); for (let i = 0; i < 7; i++) { const q = Math.sin(s * 2.4 + i * 1.3); px(X - a * 0.7 + (i / 6) * a * 1.4 - 5 + q * 2, top + Math.round(q), '#E6F9FF', 9, 1); } }
        for (let i = 0; i < 10; i++) { const q = wrap(r(i) + s * 0.5, 1), B = i % 2 ? [137, 212, 0.95] : [49, 287, 1.35]; if (L * B[2] > 14) px(B[0] - 30 + r(i, 1) * 60, B[1] - q * L * B[2], 'rgba(230,249,255,.9)', 2, 2); }
      },
    },
    grass: {
      day: 1, mat: ['#3F7A2C', '#7CC24A', '#93D45C', '#B4E67A'],
      wall: (x, y, R, n) => { const p = wrap(x, 32), q = wrap(y + Math.abs(x - 97) * 0.35, 30); if (y > 134 + n(x / 8, 3) * 16) return R(['#1E5A2A', '#2F7A34', '#4C9C40', '#74BC52'], n(x / 5, y / 5), x, y); if (p < 2 || q < 2) return '#F2F8F2'; return R(['#7CC8F0', '#A8DEF6', '#D4F0FA', '#EFFAF0'], y / 150 + (wrap(x + y, 32) < 7 ? 0.25 : 0), x, y); },
      floor: (u, z, x, y, R, n) => (n(u / 3, z / 3) > 0.76 ? '#9AD65E' : R(wrap(z, 26) < 13 ? ['#4E9A38', '#62AE44', '#76C050'] : ['#408A30', '#529E3A', '#66B248'], n(u / 6, z / 6), x, y)),
      set: (P) => { const B = ['#FF7FA8', '#FFD84A', '#FFFFFF', '#C98BFF', '#FF6A55']; for (let i = 0; i < 74; i++) { const x = P.rnd() * 195, y = 146 + P.rnd() * 42, c = B[(P.rnd() * 5) | 0]; P.px(x - 1, y, c, 3, 1); P.px(x, y - 1, c, 1, 3); P.px(x, y, '#FFF3B0'); } for (let i = 0; i < 90; i++) { const x = P.rnd() * 195, y = 196 + P.rnd() ** 0.8 * 230, c = B[(P.rnd() * 5) | 0], k = y > 300 ? 2 : 1; P.px(x - k, y, c, k * 3, k); P.px(x, y - k, c, k, k * 3); P.px(x, y, '#FFF3B0', k, k); } for (const x of [30, 97, 164]) for (let j = 0; j < 44; j++) P.px(x + Math.sin(j / 5) * 4, j, j % 7 < 3 ? '#4C9C40' : '#2F7A34', 3, 1); },
      live: (px, s) => drift(12, ['#FFFFFF', '#FFE27A'], 3, 5, [0, 60, 195, 150], 0.6)(px, s),
      front: (px, s, S) => { const C = S.wither ? ['#A98A5A', '#C9A86A'] : ['#FFC2D6', '#FF9ABB', '#FFFFFF']; for (let i = 0; i < 24; i++) { const y = wrap(r(i, 1) * 280 + s * (12 + r(i, 2) * 14), 280) + 40, x = wrap(r(i) * 210 + s * 9 + Math.sin(s * 1.6 + i) * 9, 210) - 8; px(x, y, C[i % C.length], Math.sin(s * 3 + i) > 0 ? 3 : 2, 2); } },
    },
    electric: {
      mat: ['#0C1424', '#2B3E60', '#38507A', '#4E6A98'],
      wall: (x, y, R) => { const p = wrap(x, 39), q = wrap(y, 31); if (p < 1 || q < 1) return '#070C18'; if (y > 20 && ((p === 9 && q > 5) || (q === 15 && p > 9 && p < 30) || (p === 30 && q > 15))) return '#1F6E8C'; return R(['#101A30', '#182642', '#223456'], 0.3 + (y / 186) * 0.5, x, y); },
      floor: (u, z, x, y, R) => { const p = wrap(u + 300, 15), q = wrap(z, 17), a = Math.floor((u + 300) / 15) + Math.floor(z / 17); if (p < 0.5 || q < 0.7) return '#0A1020'; if ((a % 3 === 0 && Math.abs(p - 7.5) < 0.55) || (a % 3 === 1 && Math.abs(q - 8.5) < 0.8)) return '#FFD83A'; return R(['#16223C', '#1F3052', '#2A4068'], 0.25 + r(a) * 0.5, x, y); },
      set: (P) => {
        for (const x of [20, 174]) { P.px(x - 9, 176, '#2A3448', 19, 12); P.px(x - 3, 96, '#5A6478', 7, 82); P.px(x - 3, 96, '#8E99AE', 2, 82); for (let j = 0; j < 9; j++) { P.px(x - 8 + (j > 5 ? j - 5 : 0), 170 - j * 8, '#C8742E', 17 - (j > 5 ? (j - 5) * 2 : 0), 4); P.px(x - 8 + (j > 5 ? j - 5 : 0), 170 - j * 8, '#F0A860', 17 - (j > 5 ? (j - 5) * 2 : 0), 1); } P.oval(x, 88, 13, 9, '#8E99AE'); P.oval(x - 3, 85, 7, 4, '#D6DEEA'); }
        P.px(54, 120, '#070C18', 87, 32); P.px(56, 122, '#2A3448', 83, 28); P.px(56, 122, '#46536C', 83, 1); // the board with the three lamps, low enough for a battle
      },
      live: (px, s, S) => {
        const n = since(S, 'bolt', 0.8, s) >= 0 ? 3 : S.n || 0;
        for (let i = 0; i < 3; i++) { const x = 72 + i * 25, on = i < n; for (let j = -8; j <= 8; j++) { const k = Math.round(Math.sqrt(64 - j * j)); px(x - k, 136 + j, on ? '#FFD83A' : '#182030', k * 2, 1); } if (on) { px(x - 4, 131, '#FFFBD0', 5, 4); px(x - 11, 135, 'rgba(255,216,58,.35)', 22, 3); px(x - 1, 125, 'rgba(255,216,58,.35)', 3, 22); } else px(x - 4, 131, '#2E3A50', 4, 2); }
        const k = Math.floor(s * 12), arcs = n > 1 ? 3 : n; for (const X of [20, 174]) for (let a = 0; a < arcs; a++) { let x = X, y = 86; const to = X < 97 ? 1 : -1; for (let i = 0; i < 7; i++) { const nx = x + to * (3 + r(k, i + a * 9) * 7) * (a % 2 ? -0.7 : 1), ny = y + (r(k, i + 20 + a * 9) - 0.5) * 16; const m = Math.max(1, Math.round(Math.abs(nx - x))); for (let j = 0; j < m; j++) px(x + ((nx - x) * j) / m, y + ((ny - y) * j) / m, i % 2 ? '#FFFFFF' : '#9CF0FF', 2, 1); x = nx; y = ny; } }
      },
      front: (px, s, S) => { const q = since(S, 'bolt', 0.7, s); if (q < 0) return; if (q < 0.12 || (q > 0.24 && q < 0.32)) px(0, 0, 'rgba(255,252,210,.72)', 195, 450); const k = Math.floor(s * 16); if (q < 0.75) for (const [X, Y] of [[137, 206], [49, 280]]) { let x = X + (r(k, X) - 0.5) * 50, y = 0; for (let i = 0; i < 11; i++) { const ny = (Y * (i + 1)) / 11, nx = i === 10 ? X : X + (r(k, i + X) - 0.5) * (44 - i * 3), m = Math.max(1, Math.round(ny - y)); for (let j = 0; j < m; j++) { const a = x + ((nx - x) * j) / m; px(a - 3, y + j, 'rgba(255,216,58,.55)', 8, 1); px(a - 1, y + j, '#FFFFFF', 3, 1); } x = nx; y = ny; } px(X - 26, Y, '#FFF6B0', 52, 3); } },
    },
    psychic: {
      mat: ['#3A1450', '#B45AC8', '#C878DA', '#E2A2EE'],
      wall: (x, y, R, n) => { const dx = x - 97, dy = y - 92, q = Math.hypot(dx, dy * 1.05), a = Math.atan2(dy, dx); if (q < 62) return Math.sin(a * 2 + q * 0.28) > 0 ? R(['#FF9AD8', '#D65CC0', '#8A2F98'], q / 66, x, y) : R(['#6A2A8C', '#4A1C70', '#321456'], q / 66, x, y); return n(x / 2.2, y / 2.2) > 0.83 ? '#FFFFFF' : R(['#160A34', '#26104A', '#3C1A64'], y / 186, x, y); },
      floor: (u, z, x, y, R) => { const c = (Math.floor(u / 11 + 100) + Math.floor(z / 13)) % 2, e = wrap(u + 1100, 11) < 0.6 || wrap(z, 13) < 0.8; return Math.abs(u) > 44 ? ((x * 7 + y * 13) % 97 === 0 ? '#FFFFFF' : '#1C0C3C') : e ? '#FFD0F4' : R(c ? ['#5A2A86', '#6C3698', '#8046AC'] : ['#C060CC', '#D67ADC', '#EA9AEA'], 0.4 + (y - 186) / 500, x, y); },
      set: (P) => { for (const [x, y, a] of [[24, 70, 9], [170, 54, 11], [16, 132, 7], [178, 128, 8]]) { P.px(x - a, y - a * 0.4, '#3A1450', a * 2, a); P.px(x - a, y - a * 0.4, '#D67ADC', a * 2, Math.round(a * 0.5)); P.px(x - a, y - a * 0.4, '#FFD0F4', a * 2, 1); } },
      live: (px, s, S) => { const v = S.flip ? -1 : 1; for (let i = 0; i < 26; i++) { const q = wrap(r(i) - s * 0.12 * v, 1), a = i * 0.9 + s * 0.7 * v + q * 5, d2 = q * 60; px(97 + Math.cos(a) * d2, 92 + Math.sin(a) * d2 * 0.95, i % 3 ? '#FFD0F4' : '#FFFFFF', q > 0.5 ? 2 : 1, q > 0.5 ? 2 : 1); } drift(12, ['#FFFFFF', '#C9A6FF'], 4, 0, [0, 0, 195, 180])(px, s); },
      front: (px, s, S) => { for (let i = 0; i < 9; i++) { const y = wrap(r(i, 1) * 260 + s * 9 * (S.flip ? -1 : 1), 260) + 60, x = 6 + r(i) * 180, k = 2 + (i % 3); for (let j = -k; j <= k; j++) px(x - (k - Math.abs(j)), y + j, 'rgba(255,208,244,.75)', (k - Math.abs(j)) * 2 + 1, 1); } },
    },
    ice: {
      day: 1, mat: ['#6FA6C8', '#CDEBF8', '#E4F6FD', '#FFFFFF'],
      wall: (x, y, R, n) => { const a = Math.abs(wrap(x, 28) - 14), k = n(x / 14, y / 20); return y < 20 + (14 - a) * (2 + r(Math.floor(x / 28)) * 3.4) ? R(['#FFFFFF', '#D6F2FC', '#A6DAF0'], a / 15 + y / 120, x, y) : R(['#2E6E9E', '#4A92C0', '#74B6DA', '#A6DAF0'], k * 0.75 + (y / 186) * 0.25, x, y); },
      floor: (u, z, x, y, R, n) => { const s2 = wrap(u * 0.9 + z * 0.55, 34); return Math.abs(n(u / 14, z / 16) - 0.5) < 0.012 ? '#6FA6C8' : s2 < 5 || (s2 > 8 && s2 < 9.6) ? '#F4FCFF' : R(['#8CC8E4', '#A8DAF0', '#C6EAF8'], 0.3 + n(u / 9, z / 9) * 0.5, x, y); },
      set: (P) => { for (const [x, y, a, b] of [[14, 188, 11, 58], [30, 189, 7, 32], [182, 189, 12, 66], [165, 190, 7, 28]]) for (let j = 0; j < b; j++) { const s2 = Math.max(1, Math.min(a, (b - j) * 0.9)) * (j < b * 0.6 ? 1 : 1); P.px(x - s2, y - j, '#74B6DA', s2 * 2); P.px(x - s2, y - j, '#E4F6FD', s2 * 0.7); P.px(x + s2 * 0.4, y - j, '#4A92C0', s2 * 0.6); } },
      live: (px, s) => { for (let i = 0; i < 9; i++) { const f = Math.sin(s * 1.4 + i * 1.9); if (f > 0.7) { const x = r(i) * 190, y = 60 + r(i, 1) * 180; px(x - 3, y, '#FFFFFF', 7, 1); px(x, y - 3, '#FFFFFF', 1, 7); } } },
      front: (px, s, S) => { for (let i = 0; i < 40; i++) { const y = wrap(r(i, 1) * 300 + s * (22 + r(i, 2) * 26), 300) + 30, x = wrap(r(i) * 210 + Math.sin(s * 1.2 + i) * 9 + s * 8, 210) - 8, z = r(i, 3) > 0.7 ? 3 : 2; px(x, y, '#FFFFFF', z, z); } const q = since(S, 'cold', 1.1, s), [bx, by] = body(S); if (q >= 0) for (let i = 0; i < 12; i++) { const a = i * 0.524, d2 = 14 + q * 24; for (let j = 0; j < 5; j++) px(bx + Math.cos(a) * (d2 - j * 2), by + Math.sin(a) * (d2 - j * 2), j ? '#A6DAF0' : '#FFFFFF', 3, 3); } },
    },
    dragon: {
      mat: ['#4A1420', '#B08A3C', '#C9A24E', '#E8C878'],
      wall: (x, y, R, n) => { const p = wrap(x + 14, 48); if (p < 22 && y > 12) return y < 24 || y > 170 ? (p < 2 || p > 19 ? '#8A6A2E' : '#D8B058') : p < 2 ? '#3A2E44' : R(['#A89AB0', '#8A7C98', '#665A78', '#4A4060'], (p - 2) / 20, x, y); return R(['#1C1030', '#2E1840', '#4A2450', '#7A3048'], y / 186 + n(x / 9, y / 9) * 0.12, x, y); },
      floor: (u, z, x, y, R) => { if (Math.abs(u) < 17) return Math.abs(u) > 15.4 ? '#E8C04A' : R(['#7A1626', '#961E30', '#B02A3C'], 0.4 + Math.sin(z / 3) * 0.2, x, y); return wrap(u + 300, 16) < 0.5 || wrap(z, 18) < 0.8 ? '#2A2238' : R(['#4A4060', '#5A4F72', '#6C6086'], 0.2 + r(Math.floor((u + 300) / 16), Math.floor(z / 18)) * 0.6, x, y); },
      set: (P) => {
        // the head of something very old looks out from between the columns
        const c = '#3C2A54', l = '#5E4680', x = 97, y = 104; for (let j = 0; j < 58; j++) { const a = j < 20 ? 14 + j * 0.8 : j < 36 ? 30 - (j - 20) * 0.5 : 22 - (j - 36) * 0.62; P.px(x - a, y + j, c, a * 2); P.px(x - a, y + j, l, 3); P.px(x - 2, y + j, l, 4); }
        for (const d2 of [-1, 1]) { for (let j = 0; j < 38; j++) P.px(x + d2 * (13 + j * 0.62) - 3, y + 6 - j, j % 6 < 2 ? '#C9B28A' : '#A08A66', Math.max(2, 8 - j * 0.18)); for (let j = 0; j < 8; j++) P.px(x + d2 * (7 + j * 1.5) - 3, y + 21 - j * 0.6, '#170C26', 6, 5); P.px(x + d2 * 6 - 1, y + 46, '#170C26', 3, 3); }
        for (const x2 of [28, 166]) { P.px(x2 - 7, 170, '#2A1C30', 15, 18); P.px(x2 - 9, 166, '#8A6A2E', 19, 5); }
      },
      live: (px, s, S) => { const n = S.n || 0, k = Math.sin(s * 2) * 0.5 + 0.5; for (const d2 of [-1, 1]) { const o = 1 + Math.min(4, n * 0.6); px(97 + d2 * 12 - 4, 122 - o / 2, n > 5 ? '#FFF2A0' : '#FF5A2E', 8, o); px(97 + d2 * 12 - 1, 122 - o / 2, '#FFFFFF', 2, o); if (n > 2) px(97 + d2 * 12 - 7, 120, `rgba(255,90,46,${0.15 + k * 0.2})`, 14, 6); } for (const x2 of [28, 166]) for (let i = 0; i < 12; i++) { const q = wrap(r(i, x2) + s * (0.8 + r(i, 1) * 0.5), 1), a = (1 - q) * 8; px(x2 - a + r(i, 2) * a * 2 - 1, 165 - q * (20 + n * 2), q < 0.35 ? '#D6C4FF' : q < 0.65 ? '#9A6CFF' : '#5A34C0', 3, 4); } },
      front: (px, s, S) => { const n = S.n || 0; if (n) px(0, 0, `rgba(170,20,50,${n * 0.018})`, 195, 450); drift(8 + n * 6, ['#FFB04A', '#E4491A'], 16 + n * 6, 6, [0, 60, 195, 260], 0.7)(px, s); },
    },
    dark: {
      mat: ['#0A0A14', '#2C2C40', '#38384E', '#4C4C66'],
      wall: (x, y, R) => { const b = Math.floor(x / 39), top = 60 + r(b) * 46, p = wrap(x, 39), q = wrap(y - Math.floor(top), 14); if (y < top) { const m = Math.hypot(x - 150, y - 34); return m < 15 && Math.hypot(x - 144, y - 31) > 12 ? '#F2EBC8' : R(['#07070F', '#10101E', '#1E1A34'], y / 110, x, y); } if (p > 5 && p < 34 && wrap(p - 5, 10) < 5 && q > 4 && q < 11 && y < 164) return r(b + Math.floor(p / 10) * 7, Math.floor((y - Math.floor(top)) / 14)) > 0.68 ? '#E8B84A' : '#0C0C18'; return p < 1 ? '#05050B' : R(['#1A1A2A', '#222236', '#2A2A40'], r(b, 3), x, y); },
      floor: (u, z, x, y, R, n) => (n(u / 10, z / 12) > 0.66 ? R(['#2E3458', '#4A5284'], n(u / 3, z / 3), x, y) : Math.abs(u) < 1.2 && wrap(z, 20) < 11 ? '#8A7A3E' : R(['#12121E', '#1A1A28', '#242434'], n(u / 4, z / 4), x, y)),
      set: (P) => { P.px(18, 108, '#05050B', 46, 20); P.px(156, 90, '#2A2A40', 3, 98); P.px(140, 90, '#2A2A40', 19, 3); P.px(136, 93, '#3C3C56', 9, 4); },
      live: (px, s) => { const on = wrap(s, 4.7) > 0.12 && Math.abs(wrap(s, 4.7) - 0.3) > 0.05; for (const [x, y, w2, h2] of [[21, 111, 40, 2], [21, 123, 40, 2], [21, 111, 2, 14], [59, 111, 2, 14]]) px(x, y, on ? '#FF4FA3' : '#4A1C38', w2, h2); for (const [x, y] of [[29, 116], [35, 116], [41, 116], [47, 116]]) px(x, y, on ? '#40E0FF' : '#143A46', 4, 5); if (on) px(19, 108, 'rgba(255,79,163,.12)', 44, 20); },
      // almost everything is black; only where the two stand there is a little light
      front: (px, s, S) => {
        const off = S.at.open == null ? 0 : Math.min(1, Math.max(0, (s - S.at.open) / 0.9)), K = off < 0.12 || (off > 0.3 && off < 0.4) ? 0 : off, ink = (o) => `rgba(4,4,12,${o * K})`;
        if (!K) return;
        const f = 1 + Math.sin(s * 3) * 0.03 + (wrap(s, 6.1) < 0.1 ? -0.25 : 0);
        for (let y = 56; y < 330; y += 2) {
          const cut = []; for (const [X, Y, R2] of [[137, 186, 43], [49, 252, 50]]) { const d2 = (y - Y) / (R2 * f * 0.96); if (Math.abs(d2) < 1) { const k = Math.sqrt(1 - d2 * d2) * R2 * f; cut.push([X - k, X + k]); } }
          let x = 0; cut.sort((a, b) => a[0] - b[0]); for (const [a, b] of cut) { const e = Math.max(x, Math.round(a / 2) * 2), z = Math.round(b / 2) * 2; if (e > x) px(x, y, ink(0.86), e - x, 2); px(e, y, ink(0.4), 5, 2); px(z - 5, y, ink(0.4), 5, 2); x = Math.max(x, z); } if (x < 195) px(x, y, ink(0.86), 195 - x, 2);
        }
        px(0, 0, ink(0.62), 195, 56); px(0, 330, ink(0.86), 195, 120);
        for (let i = 0; i < 5; i++) { const k = Math.floor(s / 2.9 + i * 0.61), q = wrap(s / 2.9 + i * 0.61, 1), x = 8 + r(k, i) * 170, y = 84 + r(k, i + 9) * 70; if (q > 0.15 && q < 0.8 && Math.abs(q - 0.5) > 0.03) for (const e of [0, 8]) { px(x + e, y, '#FFE27A', 4, 2); px(x + e + 1, y, '#8A2F1A', 2, 2); } }
      },
    },
    fairy: {
      mat: ['#B85A90', '#FFC2DE', '#FFD6EA', '#FFF0F8'],
      wall: (x, y, R) => { const a = Math.abs(x - 97); if (a > 60 - Math.max(0, 40 - y) * 0.9) { const p = wrap(x + Math.sin(y / 30) * 2, 11); return R(['#8A2458', '#B83A74', '#DC5C94', '#F08AB4'], p / 11, x, y); } if (y < 16) return '#8A2458'; return R(['#6A5AC0', '#9A82DA', '#D6A6E6', '#FFD0E6'], (y - 16) / 170, x, y); },
      floor: (u, z, x, y, R) => { const c = (Math.floor(u / 12 + 100) + Math.floor(z / 14)) % 2; return wrap(u + 1200, 12) < 0.5 || wrap(z, 14) < 0.7 ? '#FFFFFF' : R(c ? ['#F0A6CC', '#F8BCDA', '#FFD0E6'] : ['#C9B0F0', '#D8C4F6', '#E8DAFC'], 0.5, x, y); },
      set: (P) => { P.px(0, 12, '#E8C04A', 195, 3); for (let i = 0; i < 14; i++) { P.oval(i * 15, 14, 8, 6, '#B83A74'); P.px(i * 15 - 1, 20, '#E8C04A', 3, 3); } for (const [x, y, a] of [[70, 176, 14], [88, 180, 11], [112, 178, 15], [130, 181, 10]]) P.oval(x, y, a, Math.round(a * 0.6), '#FFF4FA'); for (const x of [34, 158]) P.px(x, 110, '#E8C04A', 6, 4); },
      // the wishes that are left hang from the ceiling
      live: (px, s, S) => { const left = 3 - (S.n || 0); for (let i = 0; i < 3; i++) { const x = 73 + i * 24, y = 128 + (i % 2) * 13 + Math.sin(s * 1.3 + i) * 2, on = i < left; for (let j = 0; j < 46; j++) if (j < 26 || j % (j < 36 ? 2 : 4) === 0) px(x, y - 7 - j, '#FFF0C8'); const c = on ? '#FFE27A' : '#8A78B8'; for (const [a, b, w2, h2] of [[-1, -7, 3, 4], [-7, -3, 15, 3], [-5, 0, 11, 3], [-5, 3, 4, 4], [2, 3, 4, 4], [-3, -1, 7, 5]]) px(x + a, y + b, c, w2, h2); if (on) { px(x - 2, y - 2, '#FFFFFF', 3, 2); if (Math.sin(s * 3 + i * 2) > 0.4) { px(x - 11, y - 1, '#FFFFFF', 3, 1); px(x + 9, y - 1, '#FFFFFF', 3, 1); px(x, y - 12, '#FFFFFF', 1, 3); } } } },
      front: (px, s, S) => { drift(22, ['#FFFFFF', '#FFD0E6'], -7, 3, [0, 40, 195, 270], 0.7)(px, s); const q = since(S, 'wish', 1.2, s), [bx, by] = body(S); if (q >= 0) { const k = Math.min(1, q * 1.7), x = 97 + (bx - 97) * k, y = 130 + (by - 138) * k; for (let i = 0; i < 12; i++) px(x - (bx - 97) * i * 0.012 * k - 2, y - i * 4 * (1 - k * 0.4), i % 2 ? '#FFF6C8' : '#FFC2DE', 4, 3); px(x - 5, y - 2, '#FFE27A', 11, 5); px(x - 2, y - 5, '#FFE27A', 5, 11); px(x - 1, y - 1, '#FFFFFF', 3, 3); if (q > 0.55) for (let i = 0; i < 16; i++) { const a = i * 0.39, d2 = (q - 0.55) * 80; px(bx + Math.cos(a) * d2, by + Math.sin(a) * d2 * 0.9, i % 2 ? '#FFE27A' : '#FFFFFF', 3, 3); } } },
    },
  };
})();
// the hall as a page background; it is painted when it is first needed
function frArena(kind) {
  const k = `hall-${kind}`;
  if (!FR_INDOOR.has(k)) FR_INDOOR.set(k, frArenaPaint(kind));
  return frIndoorTag(k, k); // its sound has the same name (ambience.js)
}

/* ---- the rule of a hall during a battle ---- */
// what happened so far: n (how far it has come), wind, flip, wither, and when each thing happened last (at, in seconds)
const frTwOf = (v) => v.state.tw || (v.state.tw = { at: {} });
const FR_WET = [0, 5, 11, 18, 28, 38];
function frHallDraw(v, kind, px, s, front) {
  const S = v.state.phase === 'fight' ? frTwOf(v) : { at: {} }, H = FR_HALLS[kind];
  if (kind === 'water' && !front) { const to = FR_WET[S.n || 0]; S.lv = motionOK() && S.lv != null ? S.lv + (to - S.lv) * 0.09 : to; if (S.lv < 0.4 && !to) S.lv = 0; }
  const f = front ? H.front : H.live;
  if (f) f(px, s, S);
}
const frHallKind = (key) => (/^hall-/.test(key || '') ? key.slice(5) : '');
// the layer in front of both Pokémon; the camera moves it like the hall behind them
const frFrontTag = (kind) => `<div class="frcam frfront" aria-hidden="true"><canvas class="frbg" width="${FR_SW}" height="450" data-front="${kind}"></canvas></div>`;
const FR_TW_SND = { cheer: ['won', 0.4], wind: ['wind', 0.5], step: ['slime', 0.6], sink: ['sand', 0.4], swarm: ['grass', 0.5], grudge: ['curse', 0.36], plate: ['metal', 0.55], hot: ['fire', 0.24], level: ['water', 0.36], bolt: ['elec', 0.9], cold: ['ice', 0.45], wish: ['sparkle', 0.4] };
// one line of the battle's log about the hall
async function frTwist(v, [kind, what, x]) {
  const st = v.state, S = frTwOf(v), T = t('frHall')[kind] || {}, side = /^p[12]/.test(x || '') ? x.slice(0, 2) : '', name = side && x.includes(': ') ? monName(pidOfForme(x.split(': ')[1])) : '';
  S.at[what] = performance.now() / 1000;
  if (side) S.side = side;
  if (what === 'wind' || (what === 'open' && side)) S.wind = side;
  if (what === 'level' || what === 'rage' || what === 'load') S.n = +x;
  if (what === 'bolt') S.n = 0;
  if (what === 'wish') S.n = (S.n || 0) + 1;
  if (what === 'wither') S.wither = 1;
  if (what === 'open') v.sc.querySelector('.bfield')?.classList.toggle('nohp', kind === 'dark');
  const snd = FR_TW_SND[what];
  if (snd && !(what === 'level' && !S.n)) bSfx(v, 'hall', { snd, pan: side ? sidePan(side) : 0 });
  if (what === 'bolt') { bSfx(v, 'hall', { snd: ['boom', 0.6], pan: 0 }); fxShake(v, 9, 420); }
  if (what === 'rage' && [2, 5, 8].includes(S.n)) { bSfx(v, 'hall', { snd: ['boom', 0.26 + S.n * 0.04], pan: 0 }); fxShake(v, 3 + S.n * 0.7, 380); }
  if (!motionOK()) frHallStill(v);
  const line = what === 'open' ? T.s : what === 'wind' ? T[side] : what === 'level' || what === 'rage' || what === 'load' ? (T.n || {})[S.n] : T[what];
  const said = typeof line === 'function' ? line(name) : line;
  if (said) await bSay(v, [/[.!?]$/.test(said) ? said : `${said}.`], true);
  else if (['cheer', 'swarm', 'bolt', 'wish'].includes(what)) await bWait(v, 500);
}
// with reduced motion the hall stands still and is only drawn again when something has changed
function frHallStill(v) {
  v.sc.querySelectorAll('canvas[data-front], canvas.frbg[data-r^="hall-"]').forEach((el) => {
    const kind = el.dataset.front || frHallKind(el.dataset.r), g = el.getContext('2d'), px = (x, y, c, a = 1, b = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), a, b); };
    g.clearRect(0, 0, el.width, el.height);
    if (!el.dataset.front) g.drawImage(FR_INDOOR.get(el.dataset.r), 0, 0);
    const S = frTwOf(v), at = S.at;
    S.at = {}; // no flash, no star caught in the middle of its way
    frHallDraw(v, kind, px, 1.3, !!el.dataset.front);
    S.at = at;
  });
}
