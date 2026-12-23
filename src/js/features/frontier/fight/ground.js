/* ---------------- Battle Frontier, the fights: the places, painted from above ----------------
   A field is FA_W picture pixels wide, one for each unit of the rules, so everything here is in the measure of rules.js.
   Out in the open it is a clearing in the land of the floor, painted by the painter of the map (frWorldGen). Each hall
   has a painting of its own: FA_FLOORS[kind](P) with the tools of faPen(). What moves in them is in hall-live.js. */
const FA_W = 195;
const faWrap = (v, n) => ((v % n) + n) % n;
const faHash = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const faMix = (a, b, k) => { const A = frRgb(frHex6(a)), B = frRgb(frHex6(b)); return `#${A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join('')}`; };
function faPen(h, seed) {
  const cv = frCanvas(FA_W, h), g = cv.getContext('2d'), rnd = frMul32(seed), noise = frNoise(rnd), im = g.createImageData(FA_W, h), d = im.data, rgb = {};
  const P = {
    cv, g, h, rnd, noise, top: Math.round((h - 24) * 0.145), H: h - 24, mix: faMix,
    // one of a row of colours for 0..1; neighbours melt into each other in a dither pattern
    ramp: (cs, k, x, y) => cs[Math.max(0, Math.min(cs.length - 1, Math.floor(k * (cs.length - 1) + FR_BAYER[(x & 3) + ((y & 3) << 2)])))],
    // the colour of every point at once, before anything else is painted
    all: (f) => { for (let y = 0; y < h; y++) for (let x = 0; x < FA_W; x++) { const c = f(x, y), q = rgb[c] || (rgb[c] = frRgb(frHex6(c))), i = (y * FA_W + x) * 4; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255; } g.putImageData(im, 0, 0); },
    px: (x, y, c, a = 1, b = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); },
    oval: (x, y, a, b, c) => { g.fillStyle = c; for (let j = -Math.ceil(b); j <= b; j++) { const s = Math.round(a * Math.sqrt(Math.max(0, 1 - (j / (b + 0.4)) ** 2))); if (s > 0) g.fillRect(Math.round(x - s), Math.round(y + j), s * 2, 1); } },
    line: (x1, y1, x2, y2, c, t = 1) => { const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1); for (let i = 0; i <= n; i++) P.px(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, c, t, t); },
    // a ring, thin in steps
    ring: (x, y, r, c, t = 1, f = 1) => { const n = Math.ceil(r * 7); for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; P.px(x + Math.cos(a) * r - t / 2, y + Math.sin(a) * r * f - t / 2, c, t, t); } },
    // a lump of stone, lit from the upper left; tones from dark to light
    stone: (x, y, a, b, T, up = 0.7) => { P.oval(x + 1.5, y + b * 0.8, a + 1, b * 0.55, 'rgba(8,8,18,.35)'); P.oval(x, y, a, b, T[0]); P.oval(x - a * 0.06, y - b * up * 0.3, a * 0.93, b * 0.82, T[1]); P.oval(x - a * 0.16, y - b * up * 0.55, a * 0.72, b * 0.55, T[2]); P.oval(x - a * 0.28, y - b * up * 0.8, a * 0.4, b * 0.26, T[3]); },
    shade: (x, y, a, b, o = 0.3) => P.oval(x, y, a, b, `rgba(8,10,24,${o})`),
  };
  return P;
}
// a band of light and dark stone for walls
const faWall = (P, cs, w = 14, b = 7) => (x, y) => { const row = Math.floor(y / b), q = faWrap(x + (row % 2) * (w / 2), w); return faWrap(y, b) < 1 || q < 1 ? cs[0] : P.ramp(cs.slice(1), 0.2 + faHash(row, Math.floor((x + (row % 2) * (w / 2)) / w)) * 0.6, x, y); };
// the lines of a sports ground: a rectangle, a line across, a circle
const faCourt = (P, x, y, m = 20, t = 1) => { const a = P.top + 14, z = P.H * 0.95, c = P.H * 0.54, q = Math.hypot(x - 97, (y - c) * 1.02); return (Math.abs(x - m) < t || Math.abs(x - (194 - m)) < t) && y > a && y < z ? 1 : (Math.abs(y - a) < t || Math.abs(y - z) < t || Math.abs(y - c) < t * 0.8) && x > m - 1 && x < 195 - m ? (q < 26 && Math.abs(y - c) < t ? 0 : 1) : Math.abs(q - 27) < t ? 1 : 0; };

const FA_FLOORS = {
  // the last hall: dark marble, gold, a carpet on both sides and a great ball in the middle
  champ: (P) => {
    const { H, top } = P, cy = H * 0.54;
    P.all((x, y) => {
      if (y < top - 7) return P.ramp(['#0A0E2A', '#141C48', '#22306A'], y / top, x, y);
      if (y < top) return y < top - 5 ? '#F0D076' : y < top - 3 ? '#B8862E' : P.ramp(['#1A1F48', '#2A3060'], 0.5, x, y);
      const d = Math.hypot(x - 97, y - cy), e = Math.min(x, 194 - x);
      if (e < 13) return e > 11 ? '#E8C04A' : e > 10 ? '#8A6420' : P.ramp(['#6B1626', '#8A2032', '#A62E40'], 0.35 + P.noise(x / 4, y / 4) * 0.5 - (faWrap(y, 6) < 1 ? 0.3 : 0), x, y);
      if (Math.abs(d - 64) < 1.4 || Math.abs(d - 20) < 1.4) return '#F0D076';
      if (Math.abs(d - 68) < 0.7) return '#B8862E';
      if (d < 10) return d < 7 ? '#FFF0B8' : d < 8.6 ? '#C99A3E' : '#F0D076';
      if (d < 64 && d > 20 && Math.abs(y - cy) < 2) return '#F0D076';
      const j = faWrap(x - 13, 21) < 1 || faWrap(y - top, 21) < 1, v = P.noise(x / 9, y / 9) * 0.5, shine = Math.max(0, Math.sin((x + y * 0.6) / 30)) * 0.16;
      if (d < 64 && y < cy && !j) return P.ramp(['#4A2450', '#6A3468', '#8A487C', '#A8648E'], 0.2 + v + shine, x, y);
      if (d < 64 && !j) return P.ramp(['#33407E', '#44549A', '#5A6CB4', '#7E90D0'], 0.2 + v + shine, x, y);
      return j ? '#171C42' : P.ramp(['#222A5E', '#2C3676', '#3A468C', '#4C5AA4'], 0.12 + v + shine, x, y);
    });
    for (let k = 0; k < 7; k++) { const y = top + 16 + k * 38; if (y > H) break; for (const x of [6, 188]) { P.shade(x, y + 7, 7, 3, 0.5); P.px(x - 5, y - 7, '#8A6420', 10, 14); P.px(x - 5, y - 7, '#F0D076', 3, 14); P.px(x + 3, y - 7, '#5E4212', 2, 14); P.px(x - 6, y - 10, '#FFF0B8', 12, 3); P.px(x - 6, y + 5, '#C99A3E', 12, 2); } }
  },
  // an old gym hall: boards, chalk lines, light through the windows
  normal: (P) => {
    const { H, top } = P;
    P.all((x, y) => {
      if (y < top) { if (y > top - 5) return y > top - 2 ? '#5B3A22' : '#8A5E38'; const q = faWrap(x + 6, 39); if (y > 5 && y < top - 9 && q > 7 && q < 32) return q === 8 || q === 31 || y === 6 || y === top - 10 || q === 19 || q === 20 ? '#8A5E38' : P.ramp(['#6FB4EA', '#A9D8F5', '#E4F4FB'], y / top, x, y); return P.ramp(['#C99B62', '#E2BC83', '#EDD0A0'], y / top, x, y); }
      const e = Math.min(x, 194 - x); if (e < 8) return e > 6 ? '#7A5230' : P.ramp(['#9C6A3C', '#B58049'], 0.5, x, y);
      const line = faCourt(P, x, y), p = Math.floor(x / 9), q = faWrap(y + p * 23, 46), v = 0.3 + faHash(p, Math.floor((y + p * 23) / 46)) * 0.55;
      const sun = faWrap(x + y * 0.55 - 14, 39), lit = sun > 6 && sun < 28 && y < H * 0.72 ? 0.26 * (1 - y / (H * 0.76)) : 0;
      if (line) return lit > 0.05 ? '#FFFFFF' : '#FBF2DC';
      return faWrap(x, 9) < 1 || q < 1 ? '#A56C38' : P.ramp(['#B97C42', '#CD9152', '#DDA866', '#EDC184', '#F8DAA6'], v + lit + (P.noise(x / 2, y / 14) - 0.5) * 0.2, x, y);
    });
    // benches, a rope, a vaulting box
    for (const [x, y] of [[4, H * 0.4], [190, H * 0.66]]) { P.shade(x + 1, y + 26, 5, 3); P.px(x - 4, y - 24, '#8A5E38', 8, 48); P.px(x - 4, y - 24, '#E2BC83', 6, 47); for (let k = -20; k < 24; k += 8) P.px(x - 4, y + k, '#C99B62', 6, 1); }
    P.oval(97, H * 0.54, 7, 7, '#FBF2DC'); P.oval(97, H * 0.54, 4.5, 4.5, '#CD9152');
  },
  // a ring: canvas, ropes, corners; around it only the dark
  fighting: (P) => {
    const { H, top } = P, y0 = Math.round(H * 0.205), y1 = Math.round(H * 0.965);
    P.all((x, y) => {
      const e = Math.min(x, 194 - x);
      if (y < y0 - 4 || y > y1 + 4 || e < 6) return P.ramp(['#120E1E', '#1E1730', '#33233E'], 0.25 + P.noise(x / 8, y / 8) * 0.5, x, y);
      if (y < y0 || y > y1 || e < 10) return P.ramp(['#7A1E22', '#A82C2E', '#C8403C'], 0.5 + (y > y1 ? -0.3 : 0), x, y);
      const d = Math.hypot(x - 97, (y - H * 0.54) * 1.02), v = 0.42 + (P.noise(x / 12, y / 12) - 0.5) * 0.7 - Math.max(0, d - 70) / 260;
      if (d < 33 && d > 30.5) return '#B8433A';
      // a fist in the middle
      if (d < 30) { const X = x - 97, Y = y - H * 0.54, glove = Math.hypot(X / 15, (Y + 4) / 12) < 1 || Math.hypot((X + 13) / 6, (Y - 1) / 8) < 1, cuff = Math.abs(X - 1) < 9 && Y > 8 && Y < 18; if (cuff) return Y > 10 && Y < 12 ? '#EBE1C6' : '#B8433A'; if (glove) return Math.abs(Math.hypot((X + 13) / 6, (Y - 1) / 8) - 1) < 0.16 && X > -13 ? '#8E3030' : P.ramp(['#A83A34', '#C24A40', '#DC6A58'], 0.62 - (Y + 6) / 26 + (X < -2 ? 0.1 : -0.05), x, y); }
      if (faWrap(x - 10, 44) < 1 || faWrap(y - y0, 52) < 1) return '#C9BC98';
      return P.ramp(['#CDBF9A', '#DED2B2', '#EBE1C6', '#F6EFDC'], v, x, y);
    });
    // dried spots, scuffs
    for (let i = 0; i < 26; i++) { const x = 16 + P.rnd() * 160, y = y0 + 8 + P.rnd() * (y1 - y0 - 16); P.px(x, y, 'rgba(120,96,70,.28)', 3 + P.rnd() * 9, 1); }
    for (const [x, y] of [[9, y0], [185, y0], [9, y1], [185, y1]]) { P.shade(x + 1, y + 4, 9, 4, 0.5); P.oval(x, y, 8, 7, '#2A2238'); P.oval(x - 0.5, y - 1.5, 7, 6, x < 50 === y < 150 ? '#D8452F' : '#3E77C9'); P.oval(x - 2, y - 3.5, 3.4, 2.4, x < 50 === y < 150 ? '#F48A70' : '#8AB4F0'); }
  },
  // a deck high up in the sky: boards, a railing, nothing below but clouds
  flying: (P) => {
    const { H, top } = P;
    P.all((x, y) => {
      const e = Math.min(x, 194 - x), sky = y < top - 2 || e < 14;
      if (sky) { const c = P.noise(x / 26 + y / 70, y / 13); return c > 0.6 ? P.ramp(['#C7E2F4', '#EAF6FC', '#FFFFFF'], (c - 0.55) * 3.4, x, y) : P.ramp(['#2E8BE0', '#59ABEE', '#8CCBF6', '#BFE4FA'], 0.25 + (y / H) * 0.6, x, y); }
      if (y < top + 1 || e < 16) return '#5A3E28';
      if (e < 19 || y < top + 5) return e === 16 || y === top + 1 ? '#D9B688' : '#A67C52';
      const row = Math.floor((y - top) / 9), q = faWrap(x + (row % 2) * 34, 68), v = 0.22 + faHash(row, Math.floor((x + (row % 2) * 34) / 68)) * 0.55;
      const d = Math.hypot(x - 97, (y - H * 0.54) * 1.02);
      if (Math.abs(d - 40) < 1.4 || Math.abs(d - 45) < 0.7) return '#F6F1E0';
      // a wing on each side
      const X = Math.abs(x - 97), Y = y - H * 0.54; if (X > 5 && X < 33) { const f = Math.floor((X - 5) / 7), up = -9 + f * 2.6 - (X - 5) * 0.22, lo = 12 - f * 4.2; if (Y > up && Y < lo && faWrap(X - 5, 7) > 0.8) return '#F6F1E0'; }
      return faWrap(y - top, 9) < 1 || q < 1 ? '#7A583A' : (q === 3 || q === 65) && faWrap(y - top, 9) === 4 ? '#5A3E28' : P.ramp(['#A67C52', '#BC9164', '#CFA678', '#DFBC90'], v + (P.noise(x / 16, y / 2) - 0.5) * 0.24, x, y);
    });
    for (let y = top + 6; y < H + 20; y += 34) for (const x of [16, 176]) { P.px(x, y, '#3E2A1A', 4, 6); P.px(x, y - 2, '#E9C99A', 4, 4); P.px(x, y - 2, '#FFF0D0', 2, 2); }
    P.px(17, top + 5, '#F6F1E0', 1, H); P.px(177, top + 5, '#F6F1E0', 1, H);
  },
  // under the city: slick tiles, gutters on both sides, pipes that drip
  poison: (P) => {
    const { H, top } = P, wall = faWall(P, ['#1B1226', '#2A1C3C', '#3E2A54', '#54386C'], 18, 9);
    P.all((x, y) => {
      if (y < top) return wall(x, y);
      const e = Math.min(x, 194 - x);
      if (e < 11) return e > 9 ? '#1B1226' : P.ramp(['#6E1F88', '#9A34B8', '#C24FE0', '#E48AF8'], P.noise(x / 5, y / 9) * 1.15, x, y);
      if (e < 13) return '#6A5480';
      const a = Math.floor((x - 13) / 17), b = Math.floor((y - top) / 17), j = faWrap(x - 13, 17) < 1 || faWrap(y - top, 17) < 1, wet = P.noise(x / 15 + 40, y / 15);
      if (j) return '#241A30';
      if (faWrap(a * 3 + b * 5, 11) === 0) return faWrap(x - 13, 4) < 2 ? '#1B1226' : '#5C4A70'; // a grate
      return wet > 0.62 ? P.ramp(['#4C3A5C', '#6B4C86', '#8E63B0'], (wet - 0.62) * 5, x, y) : P.ramp(['#33273F', '#40314F', '#4E3D5F', '#5F4B72'], 0.15 + faHash(a, b) * 0.55 + (P.noise(x / 7, y / 7) - 0.5) * 0.4, x, y);
    });
    for (const [y, c] of [[top * 0.18, '#5E7A54'], [top * 0.55, '#6E8A60']]) { P.px(0, y, P.mix(c, '#000000', 0.45), 195, 9); P.px(0, y + 1, c, 195, 5); P.px(0, y + 2, P.mix(c, '#FFFFFF', 0.4), 195, 1); for (const x of [24, 88, 146]) { P.px(x, y - 1, P.mix(c, '#000000', 0.3), 7, 12); P.px(x + 1, y - 1, P.mix(c, '#FFFFFF', 0.25), 2, 12); } }
    for (const x of [58, 128]) { P.px(x - 5, top - 10, '#2B3526', 12, 9); P.oval(x + 1, top + 5, 13, 5, '#8E2FB0'); P.oval(x + 1, top + 5, 10, 3.5, '#C24FE0'); }
    P.px(0, top - 1, '#120A1A', 195, 2);
  },
  // the bottom of a gorge: sand in waves, bones, layered rock all around
  ground: (P) => {
    const { H, top } = P;
    P.all((x, y) => {
      const e = Math.min(x, 194 - x) - P.noise(3, y / 13) * 9;
      if (y < top + P.noise(x / 17, 2) * 6 - 3) { const k = y + P.noise(x / 30, 4) * 8; return y > top - 3 ? '#6B3A1E' : faWrap(k, 11) < 2 ? '#8A4A26' : P.ramp(['#A55A2E', '#C27440', '#D68C52', '#E8A868'], P.noise(x / 9, y / 24) * 0.9, x, y); }
      if (e < 4) return e > 2 ? '#7A4A26' : faWrap(y + P.noise(x, 9) * 6, 13) < 2 ? '#8A4A26' : P.ramp(['#A55A2E', '#C27440', '#D68C52'], P.noise(x / 5, y / 9), x, y);
      const w = P.noise(x / 30, y / 22) * 20, k = 0.5 + Math.sin((y + w * 1.6 + Math.sin(x / 24) * 5) / 3.4) * 0.17 + (P.noise(x / 26, y / 26) - 0.5) * 0.6;
      return P.ramp(['#B98848', '#C99A58', '#D9AE6C', '#E8C488', '#F4DAA6'], k, x, y);
    });
    // cracks, stones, the bones of something large
    for (let i = 0; i < 9; i++) { let x = 20 + P.rnd() * 155, y = top + 20 + P.rnd() * (H - top - 30), a = P.rnd() * 6.3; for (let k = 0; k < 16; k++) { P.px(x, y, '#9A6C36', 2, 1); a += (P.rnd() - 0.5) * 1.1; x += Math.cos(a) * 1.6; y += Math.sin(a); } }
    const T = ['#7A4426', '#A8623A', '#C98252', '#E6AE7C'];
    for (const [x, y, a] of [[9, H * 0.3, 11], [186, H * 0.42, 12], [6, H * 0.63, 9], [189, H * 0.8, 13], [12, H * 0.94, 12], [178, H * 0.24, 7]]) P.stone(x, y, a, a * 0.72, T);
    for (let i = 0; i < 6; i++) { const x = 34 + i * 6, y = H * 0.86 - Math.abs(i - 2.5) * 0.8; P.px(x, y - 9 + Math.abs(i - 2.5) * 2, '#C9B48A', 2, 18 - Math.abs(i - 2.5) * 4); P.px(x, y - 9 + Math.abs(i - 2.5) * 2, '#FFF6DE', 1, 17 - Math.abs(i - 2.5) * 4); } P.px(30, H * 0.86, '#E9DAB4', 44, 2); P.oval(77, H * 0.86, 7, 5, '#E9DAB4'); P.oval(76, H * 0.857, 5.5, 3.6, '#FFF6DE'); P.px(77, H * 0.853, '#6B4A2C', 2, 2); P.px(81, H * 0.86, '#6B4A2C', 2, 1);
  },
  // a quarry: broken slabs, crystals along the edge
  rock: (P) => {
    const { H, top } = P;
    const cell = (x, y) => { const X = x / 24 + P.noise(x / 26, y / 26) * 1.5, Y = y / 20 + P.noise(y / 26 + 9, x / 26) * 1.5, a = Math.floor(X), b = Math.floor(Y), e = Math.min(X - a, 1 - X + a, Y - b, 1 - Y + b); return [a, b, e]; };
    P.all((x, y) => {
      const side = Math.min(x, 194 - x) - P.noise(5, y / 11) * 10;
      if (y < top + P.noise(x / 12, 7) * 7 - 4 || side < 5) { const k = P.noise(x / 11, y / 11) * 0.7 + P.noise(x / 4, y / 5 + 40) * 0.3; return k < 0.3 ? '#2B241E' : P.ramp(['#3A3028', '#4F4438', '#6A5D4E', '#877864'], k * 0.9, x, y); }
      const [a, b, e] = cell(x, y); if (e < 0.045) return '#4A4034';
      return P.ramp(['#6A5D4E', '#7E705F', '#938470', '#A99A85', '#BFB19C'], 0.16 + faHash(a, b) * 0.55 + (e < 0.11 ? 0.2 : 0) + (P.noise(x / 6, y / 6) - 0.5) * 0.35, x, y);
    });
    const T = ['#3E342A', '#64584A', '#8A7C68', '#B4A48C'];
    for (const [x, y, a] of [[10, H * 0.24, 12], [187, H * 0.33, 11], [5, H * 0.52, 10], [190, H * 0.6, 12], [9, H * 0.79, 11], [186, H * 0.9, 13]]) P.stone(x, y, a, a * 0.74, T);
    for (const [x, y, c] of [[19, H * 0.36, '#5EC8D8'], [176, H * 0.48, '#D88A5E'], [15, H * 0.67, '#D88A5E'], [181, H * 0.74, '#5EC8D8'], [52, top + 3, '#5EC8D8'], [142, top + 4, '#D88A5E']]) for (const [dx, t, w] of [[-4, 8, 3], [0, 13, 4], [4, 7, 3]]) { for (let k = 0; k < t; k++) { const q = Math.min(1, (t - k) / 4) * w; P.px(x + dx - q / 2, y - k, k > t - 3 ? '#FFFFFF' : P.mix(c, '#000000', 0.1), q); } P.px(x + dx - w / 2, y - t + 3, P.mix(c, '#FFFFFF', 0.55), 1, t - 3); P.px(x + dx + w / 2 - 1, y - t + 4, P.mix(c, '#0E1430', 0.45), 1, t - 4); }
  },
  // an overgrown hive: honeycomb in the ground, moss, webs in the corners
  bug: (P) => {
    const { H, top } = P;
    P.all((x, y) => {
      const n = P.noise(x / 19, y / 19), side = Math.min(x, 194 - x) - P.noise(2, y / 9) * 12;
      if (y < top + P.noise(x / 9, 5) * 6 - 4 || side < 4) { const v = P.noise(x / 5, y / 4) * 0.75 + P.noise(x / 14, y / 14) * 0.4; return P.ramp(['#122414', '#1E3A1E', '#2F5A2A', '#4C8238', '#74AA4C'], v, x, y); }
      // six-sided cells, open where the moss leaves them free
      const s = 9, q = (x * 0.577 - y / 3) / s, r = (y * 0.667) / s, cx = Math.round(q), cz = Math.round(r), cy = Math.round(-q - r); let X = cx, Z = cz; const dx = Math.abs(cx - q), dz = Math.abs(cz - r), dy = Math.abs(cy + q + r); if (dx > dy && dx > dz) X = -cy - cz; else if (dz > dy) Z = -cx - cy;
      const mx = x - s * 1.732 * (X + Z / 2), my = y - s * 1.5 * Z, edge = Math.max(Math.abs(mx), Math.abs(mx) * 0.5 + Math.abs(my) * 0.866) / (s * 0.866);
      if (n > 0.5) { const k = faHash(X * 3.1 + 7, Z * 1.7); return edge > 0.8 ? (my < 0 ? '#D89A34' : '#9A6218') : k > 0.7 ? P.ramp(['#C8801E', '#E8A42E', '#FFD05A', '#FFE9A0'], 0.75 - (my + mx * 0.5) / s * 0.4, x, y) : P.ramp(['#4A2E10', '#5E3C14', '#7A5020', '#94662C'], 0.45 + (my + mx * 0.3) / s * 0.45 + k * 0.15, x, y); }
      if (n > 0.475) return '#3A5A20';
      return P.ramp(['#33551F', '#446E28', '#5A8832', '#76A440', '#9AC65A'], P.noise(x / 6, y / 6) * 0.65 + P.noise(x / 17 + 30, y / 17) * 0.4, x, y);
    });
    // webs
    for (const [x, y, s1, s2] of [[0, top - 3, 1, 1], [194, top - 3, -1, 1], [194, H + 4, -1, -1]]) { for (let k = 0; k < 5; k++) { const a = (k / 4) * 1.57; P.line(x, y, x + Math.cos(a) * 40 * s1, y + Math.sin(a) * 34 * s2, 'rgba(240,248,255,.6)'); } for (let r = 10; r < 40; r += 9) for (let k = 0; k < 4; k++) { const a = (k / 4) * 1.57, b2 = ((k + 1) / 4) * 1.57; P.line(x + Math.cos(a) * r * s1, y + Math.sin(a) * r * 0.86 * s2, x + Math.cos(b2) * r * s1, y + Math.sin(b2) * r * 0.86 * s2, 'rgba(240,248,255,.45)'); } }
    for (const [x, y, c] of [[15, H * 0.72, '#E0503A'], [22, H * 0.755, '#E0503A'], [178, H * 0.4, '#D8A03A'], [12, H * 0.42, '#D8A03A'], [181, H * 0.7, '#E0503A']]) { P.shade(x + 1, y + 2, 6, 2); P.px(x - 1.5, y - 4, '#F2E6D0', 4, 6); P.oval(x, y - 6, 6.5, 4, P.mix(c, '#000000', 0.3)); P.oval(x - 0.5, y - 7, 6, 3.3, c); P.px(x - 4, y - 8, '#FFF6E6', 2, 2); P.px(x + 1, y - 9, '#FFF6E6', 2, 1); P.px(x + 3, y - 6, '#FFF6E6', 2, 1); }
  },
  // a hall nobody has cleaned in a hundred years
  ghost: (P) => {
    const { H, top } = P;
    P.all((x, y) => {
      if (y < top) { if (y > top - 4) return y > top - 2 ? '#0E0A18' : '#3A2C4E'; const q = faWrap(x, 13); return P.ramp(['#1E1630', '#2A2042', '#382B54'], 0.4 + (q < 1 ? -0.4 : 0) + P.noise(x / 9, y / 9) * 0.5, x, y); }
      const e = Math.min(x, 194 - x), c = Math.abs(x - 97), torn = P.noise(x / 6, y / 6) * 7;
      if (c < 42 - (y > H * 0.9 ? 0 : torn * 0.3)) { const j = c > 36 && c < 38.5, d = Math.hypot(x - 97, y - H * 0.54), moth = P.noise(x / 9 + 60, y / 9) > 0.71; if (!moth) return j ? '#C9A24E' : (Math.abs(d - 24) < 1 || Math.abs(d - 11) < 1) ? '#B08A3E' : P.ramp(['#3A1E52', '#4E2A6A', '#633A82', '#7A4E9A'], 0.25 + P.noise(x / 5, y / 5) * 0.5 + (faWrap(y, 5) < 1 ? -0.14 : 0), x, y); }
      const p = Math.floor(x / 8), q = faWrap(y + p * 19, 40);
      if (e < 3) return '#0E0A18';
      return faWrap(x, 8) < 1 || q < 1 ? '#1A1424' : P.ramp(['#2C2438', '#3A3048', '#4A3E5A', '#5C4E6E'], 0.1 + faHash(p, Math.floor((y + p * 19) / 40)) * 0.6 + (P.noise(x / 2, y / 12) - 0.5) * 0.3, x, y);
    });
    // moonlight from a broken window, pictures that hang crooked, gravestones
    P.g.globalAlpha = 0.16; for (let y = 0; y < 92; y++) P.px(118 - y * 0.42, top + 2 + y, '#B8C8FF', 15, 1), P.px(137 - y * 0.42, top + 2 + y, '#B8C8FF', 15, 1); P.g.globalAlpha = 1;
    P.px(116, 5, '#14102A', 38, top - 13); P.px(118, 7, '#7E92D8', 34, top - 17); P.px(118, 7, '#C9D6FF', 34, 5); P.px(134, 7, '#14102A', 2, top - 17); P.px(118, top * 0.5, '#14102A', 34, 2); P.line(122, 9, 131, 20, '#14102A'); P.line(131, 20, 127, 27, '#14102A');
    for (const [x, t] of [[24, 0], [62, 2]]) { P.px(x - 1, 8 + t, '#6E5426', 26, 22); P.px(x + 1, 10 + t, '#241A38', 22, 18); P.oval(x + 12, 18 + t, 5, 5, '#8E7CA8'); P.px(x + 6, 23 + t, '#5E4C78', 12, 5); P.px(x + 9, 17 + t, '#FFE08A', 2, 2); P.px(x + 13, 17 + t, '#FFE08A', 2, 2); }
    for (const [x, y] of [[13, H * 0.33], [181, H * 0.46], [11, H * 0.68], [183, H * 0.83]]) { P.shade(x + 1, y + 9, 10, 3, 0.5); P.px(x - 7, y - 7, '#4A4660', 14, 16); P.oval(x, y - 7, 7, 6, '#4A4660'); P.px(x - 7, y - 7, '#8580A0', 3, 15); P.oval(x - 1, y - 8, 5.5, 4.4, '#6E698A'); P.px(x - 5, y - 6, '#6E698A', 10, 13); P.px(x - 3, y - 4, '#3A3650', 6, 1); P.px(x - 3, y - 1, '#3A3650', 6, 1); P.px(x - 1, y - 8, '#3A3650', 2, 9); }
  },
  // a workshop: riveted plates, yellow and black, wheels at the wall
  steel: (P) => {
    const { H, top } = P;
    P.all((x, y) => {
      if (y < top) return y > top - 5 ? (faWrap(x + y, 12) < 6 ? '#F2C230' : '#23262E') : P.ramp(['#3A404C', '#4C5462', '#5E6878'], 0.4 + P.noise(x / 12, y / 5) * 0.5 - (faWrap(x, 26) < 1 ? 0.5 : 0), x, y);
      const e = Math.min(x, 194 - x);
      if (e < 11) return e > 9 ? '#23262E' : e > 4 ? (faWrap(y + e, 14) < 7 ? '#F2C230' : '#2C3038') : '#3A404C';
      const a = Math.floor((x - 11) / 29), b = Math.floor((y - top) / 29), X = faWrap(x - 11, 29), Y = faWrap(y - top, 29), shine = Math.sin((x - y * 0.8) / 13 + a * 2 + b) * 0.14;
      if (X < 1 || Y < 1) return '#4A5260';
      if (X === 1 || Y === 1) return '#C9D2DE';
      if (X === 28 || Y === 28) return '#6E7888';
      if ((X > 2 && X < 6 || X > 23 && X < 27) && (Y > 2 && Y < 6 || Y > 23 && Y < 27)) return (X === 3 || X === 24) && (Y === 3 || Y === 24) ? '#E6ECF4' : '#66707F';
      if (faHash(a * 3, b * 7) > 0.76 && X > 8 && X < 22 && Y > 8 && Y < 22) return faWrap(X + Y, 5) < 2 ? '#6E7888' : '#A3AEBC';
      return P.ramp(['#8490A0', '#94A0B0', '#A5B0C0', '#B9C3D1'], 0.36 + faHash(a, b) * 0.3 + shine + (P.noise(x / 9, y / 3) - 0.5) * 0.2, x, y);
    });
    const d = H * 0.54; P.ring(97, d, 34, '#4A5260', 3); P.ring(97, d - 1, 34, '#D6DDE7', 1); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; P.px(97 + Math.cos(a) * 34 - 2, d + Math.sin(a) * 34 - 2, '#4A5260', 5, 5); P.px(97 + Math.cos(a) * 34 - 1, d + Math.sin(a) * 34 - 1, '#D6DDE7', 2, 2); }
    P.ring(97, d, 12, '#4A5260', 2); P.ring(97, d - 1, 12, '#D6DDE7', 1);
  },
  // the inside of a volcano: black slabs that float on something bright
  fire: (P) => {
    const { H, top } = P;
    const cell = (x, y) => { const X = x / 27 + P.noise(x / 24, y / 24) * 1.4, Y = y / 25 + P.noise(y / 24 + 9, x / 24) * 1.4, a = Math.floor(X), b = Math.floor(Y); return [a, b, Math.min(X - a, 1 - X + a, Y - b, 1 - Y + b)]; };
    P.all((x, y) => {
      const e = Math.min(x, 194 - x) - P.noise(4, y / 10) * 6;
      if (y < top) return y > top - 3 ? '#1A0E10' : P.ramp(['#1E1216', '#2E1C20', '#44282A', '#5E3630'], P.noise(x / 9, y / 7) * 0.9 + y / top * 0.2, x, y);
      if (e < 7) return e > 5 ? '#1A0E10' : P.ramp(['#A81D0C', '#DB3F15', '#FF8226', '#FFC040'], P.noise(x / 5, y / 8) * 1.1, x, y);
      const [a, b, q] = cell(x, y);
      if (q < 0.02) return '#F07A2A'; if (q < 0.036) return '#B4330F'; if (q < 0.066) return '#4A1812';
      return P.ramp(['#2A2024', '#382C30', '#483A3E', '#5C4C4E'], 0.15 + faHash(a, b) * 0.5 + (q < 0.13 ? 0.24 : 0) + (P.noise(x / 6, y / 6) - 0.5) * 0.4, x, y);
    });
    for (const [x, y] of [[20, H * 0.3], [174, H * 0.3], [20, H * 0.8], [174, H * 0.8]]) { P.shade(x + 1, y + 6, 9, 3, 0.5); P.oval(x, y + 2, 8, 5, '#3A2A28'); P.oval(x, y, 8, 5, '#6E5148'); P.oval(x, y - 0.5, 6, 3.4, '#1A0E10'); P.px(x - 8, y - 1, '#9A766A', 3, 3); }
  },
  // the pool, still empty: tiles, two islands, a rim with everything a pool has
  water: (P) => {
    const { H, top } = P;
    P.all((x, y) => {
      if (y < top - 11) return P.ramp(['#1E5E92', '#2F7FB4', '#4AA3D2'], y / top, x, y);
      if (y < top) return y < top - 9 ? '#F7FBFF' : faWrap(x, 10) < 1 ? '#3C8FBE' : P.ramp(['#4AA3D2', '#69BCE2'], 0.5, x, y);
      const e = Math.min(x, 194 - x), a = Math.floor(x / 13), b = Math.floor((y - top) / 13), j = faWrap(x, 13) < 1 || faWrap(y - top, 13) < 1;
      if (e < 9 || y < top + 7) return e < 1 ? '#7FA9C0' : e === 8 || y === top + 6 ? '#5E93B4' : j ? '#B9D3E0' : P.ramp(['#D6E6EE', '#EAF4F8', '#FFFFFF'], 0.35 + P.noise(x / 6, y / 6) * 0.6, x, y);
      if ((Math.abs(x - 65) < 2 || Math.abs(x - 130) < 2) && y > top + 16) return faWrap(y, 14) < 8 ? '#2F78B4' : '#3D8CC6';
      if (Math.abs(Math.hypot(x - 97, (y - H * 0.5) * 1.02) - 38) < 1.6) return '#2F78B4';
      return j ? '#7CC0DC' : P.ramp(['#8FD0E6', '#A6DCEC', '#BDE8F2', '#D3F1F7'], (a + b) % 2 * 0.34 + P.noise(x / 9, y / 9) * 0.5 + (y < top + 14 ? -0.4 : 0), x, y);
    });
    for (const [x, y] of [[4, H * 0.36], [190, H * 0.62]]) { P.oval(x, y, 7, 8, '#E8503E'); P.px(x - 7, y - 2, '#FFFFFF', 14, 4); P.px(x - 2, y - 8, '#FFFFFF', 4, 16); P.oval(x, y, 3, 4, '#D6E6EE'); }
    for (const y of [H * 0.5, H * 0.78]) for (const x of [6, 182]) { for (const k of [-9, -3, 3]) P.px(x, y + k, '#7E8C9C', 7, 2); P.px(x, y - 12, '#E6EDF4', 1, 20); P.px(x + 6, y - 12, '#A9B6C4', 1, 20); }
    for (const [x, y] of [[32, H * 0.25], [162, H * 0.3], [97, H * 0.84]]) { P.oval(x, y, 5, 3, '#4E7F9C'); for (let k = -3; k <= 3; k += 2) P.px(x + k, y - 2, '#23465C', 1, 5); }
  },
  // a glasshouse: lawn, beds, a round path
  grass: (P) => {
    const { H, top } = P;
    P.all((x, y) => {
      if (y < top) { if (y > top - 4) return y > top - 2 ? '#4A6A4A' : '#8FB48A'; const q = faWrap(x, 19), g2 = P.noise(x / 8, y / 8); return q < 2 || faWrap(y, 15) < 1 ? '#DDEBDD' : g2 > 0.6 && y > top * 0.4 ? P.ramp(['#4E9A4A', '#78BC60'], g2, x, y) : P.ramp(['#9FD8E8', '#C4ECF2', '#E8FAF8'], y / top + g2 * 0.3 - 0.1, x, y); }
      const e = Math.min(x, 194 - x), d = Math.hypot(x - 97, (y - H * 0.54) * 1.02), w = (P.noise(x / 7, y / 7) - 0.5) * 3;
      if (e < 11) return e > 9 ? '#6A4A30' : P.ramp(['#1F5A2E', '#2F7A3A', '#469A48', '#6CBC5C'], P.noise(x / 3, y / 3) * 1.1, x, y);
      if (Math.abs(d - 56) < 5.5 + w * 0.4 || (Math.abs(x - 97) < 6 + w * 0.4 && d > 56)) { const r = Math.abs(d - 56) > 4.4; return r && d < 62 && d > 50 ? '#A08A60' : P.ramp(['#C4AE80', '#D8C498', '#EADAB4'], faHash(Math.floor(x / 4), Math.floor(y / 3)), x, y); }
      const m = faWrap(Math.floor((x + y) / 13), 2) ? 0.12 : 0; // mown in stripes
      return P.ramp(['#4E9E42', '#5FB24C', '#74C65A', '#90DA70', '#B2EC8C'], P.noise(x / 13, y / 13) * 0.5 + P.noise(x / 3, y / 3) * 0.2 + m, x, y);
    });
    for (let i = 0; i < 70; i++) { const s = i % 2, x = s ? 3 + P.rnd() * 6 : 185 + P.rnd() * 6, y = top + 6 + P.rnd() * (H - top), c = ['#FF6E8A', '#FFD84A', '#FFFFFF', '#C98AF0'][i % 4]; P.px(x - 1, y, c, 3, 1); P.px(x, y - 1, c, 1, 3); P.px(x, y, '#FFF3B0'); }
    for (let i = 0; i < 80; i++) { const x = 16 + P.rnd() * 162, y = top + 8 + P.rnd() * (H - top - 8); P.px(x, y, '#3E8A36', 1, 2); P.px(x + 1, y - 1, '#B2EC8C', 1, 2); }
  },
  // a power station: tracks of light in the floor, a coil in every corner
  electric: (P) => {
    const { H, top } = P;
    P.all((x, y) => {
      if (y < top) return y > top - 3 ? '#0A1020' : P.ramp(['#141C34', '#1E2A4A', '#2C3C62'], 0.4 + P.noise(x / 9, y / 9) * 0.4 - (faWrap(x, 24) < 1 ? 0.5 : 0), x, y);
      const e = Math.min(x, 194 - x); if (e < 6) return e > 4 ? '#0A1020' : '#2C3C62';
      const X = faWrap(x - 6, 26), Y = faWrap(y - top, 26);
      return X < 1 || Y < 1 ? '#101A30' : X === 1 || Y === 1 ? '#33466E' : P.ramp(['#1A2542', '#213052', '#2A3C64', '#365078'], 0.2 + faHash(Math.floor((x - 6) / 26), Math.floor((y - top) / 26)) * 0.45 + (P.noise(x / 8, y / 8) - 0.5) * 0.35, x, y);
    });
    // the tracks run along the grid and turn at right angles
    const cx = 97, cy = Math.round(H * 0.54); P.tracks = [];
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) for (const k of [8, 15, 22]) { const l = [[cx + sx * k, cy + sy * 24], [cx + sx * k, cy + sy * (52 + k)], [cx + sx * (30 + k * 1.6), cy + sy * (82 - k * 0.4)], [cx + sx * 74, cy + sy * (82 - k * 0.4)]]; P.tracks.push(l); for (let i = 1; i < l.length; i++) { P.line(...l[i - 1], ...l[i], '#0A1020', 3); } for (let i = 1; i < l.length; i++) P.line(l[i - 1][0] + 1, l[i - 1][1] + 1, l[i][0] + 1, l[i][1] + 1, '#C99A1E'); }
    P.ring(cx, cy, 24, '#0A1020', 5); P.ring(cx, cy, 24, '#C99A1E', 2); P.oval(cx, cy, 19, 19, '#101A30'); for (const [dx, dy, a, b2] of [[2, -13, 6, 6], [-1, -8, 7, 5], [-5, -4, 11, 4], [-1, 0, 6, 5], [-4, 5, 6, 4], [-6, 9, 4, 4]]) P.px(cx + dx - 1, cy + dy, '#FFE14A', a, b2);
    for (const [x, y] of [[17, H * 0.27], [177, H * 0.27], [17, H * 0.87], [177, H * 0.87]]) { P.shade(x + 1, y + 5, 11, 5, 0.5); P.oval(x, y + 3, 10, 6, '#3A4660'); P.oval(x, y + 1, 9, 5, '#5E7092'); for (let k = 0; k < 4; k++) { P.oval(x, y - k * 3, 6 - k * 0.6, 3, '#8A4E1E'); P.oval(x, y - 1 - k * 3, 6 - k * 0.6, 2.6, '#E0954A'); } P.oval(x, y - 15, 5.5, 5, '#8E9AB4'); P.oval(x - 1, y - 16.5, 4, 3.2, '#D6DEEC'); }
  },
  // a room where nothing is quite straight, and a clock in the floor
  psychic: (P) => {
    const { H, top } = P, cy = H * 0.54;
    P.all((x, y) => {
      if (y < top) return y > top - 3 ? '#3A1444' : P.noise(x / 1.7, y / 1.7) > 0.88 ? '#FFFFFF' : P.ramp(['#2A1048', '#4A1C68', '#7A3088', '#B04C9A'], y / top, x, y);
      const e = Math.min(x, 194 - x); if (e < 8) return e > 6 ? '#3A1444' : P.ramp(['#7A2C84', '#9A3E9A'], 0.5, x, y);
      const X = x - 97, Y = y - cy, d = Math.hypot(X, Y), a = Math.atan2(Y, X), t = d < 62 ? 0 : (d - 62) / 26;
      if (d < 58) { if (d > 55) return '#5A1C64'; if (d > 52) return '#F2C6E8'; const m = faWrap(a / 6.2832 * 12 + 0.5, 1); if (d > 43 && Math.abs(m - 0.5) < 0.07) return '#5A1C64'; if (d > 47 && Math.abs(faWrap(a / 6.2832 * 60 + 0.5, 1) - 0.5) < 0.12) return '#A0569C'; return P.ramp(['#F6D9EE', '#FBE8F5', '#FFF6FC'], 0.4 + P.noise(x / 12, y / 12) * 0.5 - (d / 58) * 0.2, x, y); }
      // the chequered floor turns with the distance
      const b = a + Math.sin(t * 0.9) * 0.5, U = Math.floor((b / 6.2832) * 26), V = Math.floor(Math.log(d / 58) * 7.5), k = (U + V) % 2;
      return k ? P.ramp(['#A8468E', '#BE5A9A', '#D274AA'], 0.4 + P.noise(x / 14, y / 14) * 0.6, x, y) : P.ramp(['#6E3288', '#823E98', '#984EA8'], 0.35 + P.noise(x / 14, y / 14) * 0.6, x, y);
    });
    for (const [x, y] of [[17, H * 0.26], [177, H * 0.26], [17, H * 0.88], [177, H * 0.88]]) { P.shade(x, y + 5, 9, 4); P.oval(x, y + 2, 8, 5, '#C99A3E'); P.oval(x, y + 1, 7, 4, '#F0D076'); P.oval(x, y - 6, 8, 8, '#8E3FA8'); P.oval(x - 1, y - 7, 6.6, 6.6, '#D06ED8'); P.oval(x - 2.5, y - 9.5, 2.6, 2.2, '#FFFFFF'); }
  },
  // a rink: boards, lines under the ice, scratches
  ice: (P) => {
    const { H, top } = P, cy = H * 0.54;
    P.all((x, y) => {
      if (y < top) { if (y > top - 9) return y > top - 2 ? '#2F6FA0' : y < top - 7 ? '#F4FBFF' : faWrap(x, 48) < 24 ? '#D8452F' : '#FFFFFF'; return P.ramp(['#3E6E9E', '#6C9EC8', '#A6CDE6', '#DCF1FA'], y / top + P.noise(x / 10, y / 10) * 0.3 - 0.1, x, y); }
      const e = Math.min(x, 194 - x), c = Math.hypot(Math.max(0, 34 - e), Math.max(0, top + 30 - y));
      if (e < 9 || c > 30) return e > 7 && c <= 30 ? '#2F6FA0' : P.ramp(['#C4DCEC', '#E2F0F8', '#FFFFFF'], 0.3 + P.noise(x / 5, y / 5) * 0.8, x, y);
      const d = Math.hypot(x - 97, y - cy), v = P.noise(x / 24 + y / 40, y / 24) * 0.7 + P.noise(x / 5, y / 5) * 0.2, shine = Math.max(0, Math.sin((x * 0.9 + y) / 21)) ** 6 * 0.4;
      if (Math.abs(y - cy) < 2) return shine > 0.2 ? '#F48A90' : '#D85A66'; if (Math.abs(d - 30) < 1.2) return '#5C8ED8'; if (d < 3.5) return '#5C8ED8';
      if (Math.abs(y - (top + 46)) < 1.5 || Math.abs(y - H * 0.86) < 1.5) return '#7EA8E4';
      return P.ramp(['#A9D8EE', '#BFE6F5', '#D6F1FA', '#ECFAFE', '#FFFFFF'], v * 0.9 + shine, x, y);
    });
    for (let i = 0; i < 46; i++) { const x = 14 + P.rnd() * 160, y = top + 12 + P.rnd() * (H - top - 16), a = P.rnd() * 6.3, r = 8 + P.rnd() * 22; for (let k = 0; k < r; k++) P.px(x + Math.cos(a + k / 26) * k, y + Math.sin(a + k / 26) * k * 0.8, i % 3 ? 'rgba(255,255,255,.75)' : 'rgba(96,156,200,.45)'); }
    for (let x = 2; x < 195; x += 7) { const t = 4 + faHash(x) * 9; for (let k = 0; k < t; k++) P.px(x + k * 0.12, k, k > t - 3 ? '#FFFFFF' : '#CFEAF6', Math.max(1, 4 - (k / t) * 4)); }
    for (const [x, y, a] of [[7, H * 0.4, 9], [188, H * 0.55, 10], [6, H * 0.8, 10], [189, H * 0.9, 9]]) P.stone(x, y, a, a * 0.6, ['#8EB4D0', '#C4DCEC', '#E8F4FA', '#FFFFFF']);
  },
  // a temple: jade and gold, a dragon in the floor, two heads that sleep
  dragon: (P) => {
    const { H, top } = P, cy = H * 0.54;
    P.all((x, y) => {
      if (y < top) return y > top - 4 ? (y > top - 2 ? '#1A0E22' : '#C99A3E') : P.ramp(['#1C1030', '#2C1A48', '#3E2660'], 0.3 + P.noise(x / 8, y / 8) * 0.6 - (faWrap(x, 21) < 1 ? 0.4 : 0), x, y);
      const e = Math.min(x, 194 - x); if (e < 12) return e > 10 ? '#C99A3E' : e > 9 ? '#6B4A16' : P.ramp(['#24304A', '#30405E', '#3E5274'], P.noise(x / 6, y / 6) + (faWrap(y, 16) < 1 ? -0.6 : 0), x, y);
      const a = Math.floor((x - 12) / 19), b = Math.floor((y - top) / 19), j = faWrap(x - 12, 19) < 1 || faWrap(y - top, 19) < 1;
      return j ? '#123838' : P.ramp(['#1C4E4C', '#266460', '#327A72', '#469084'], 0.14 + faHash(a * 5, b * 3) * 0.45 + (P.noise(x / 8, y / 8) - 0.5) * 0.5, x, y);
    });
    // the dragon: a body that winds into the middle
    const at = (k) => { const a = k * 11.5 - 0.6, r = 10 + (1 - k) * 58; return [97 + Math.cos(a) * r, cy + Math.sin(a) * r * 0.98]; };
    for (const [w, c] of [[8, '#6B4A16'], [6, '#D8A93E'], [3, '#F6DC8A']]) for (let i = 0; i < 520; i++) { const k = i / 520, [x, y] = at(k), t = w * (0.35 + 0.65 * Math.sin(Math.min(1, k * 1.15) * 2.6)); P.px(x - t / 2, y - t / 2, c, t, t); }
    for (let i = 14; i < 500; i += 9) { const [x, y] = at(i / 520), [x2, y2] = at(i / 520 + 0.01), l = Math.hypot(x2 - x, y2 - y) || 1; P.px(x - ((y2 - y) / l) * 5 - 1, y + ((x2 - x) / l) * 5 - 1, '#D8A93E', 2, 2); }
    P.oval(97 - 7, cy - 6, 8, 6, '#D8A93E'); P.oval(96 - 7, cy - 7, 6, 4, '#F6DC8A'); P.px(93 - 7, cy - 8, '#8E1E2C', 3, 2); P.line(95, cy - 12, 103, cy - 18, '#F6DC8A', 2); P.line(87, cy - 12, 83, cy - 19, '#F6DC8A', 2);
    // two heads of stone at the wall; their eyes are lit in hall-live.js
    for (const x of [44, 150]) { P.shade(x, top + 7, 24, 5, 0.5); P.oval(x, top - 9, 21, 13, '#3A4660'); P.oval(x - 1, top - 12, 19, 10, '#5E6E90'); P.oval(x - 3, top - 16, 13, 5, '#8494B6'); P.px(x - 9, top - 3, '#3A4660', 19, 9); P.px(x - 8, top - 3, '#5E6E90', 16, 6); P.px(x - 6, top + 2, '#1A2238', 2, 2); P.px(x + 4, top + 2, '#1A2238', 2, 2); for (const s of [-1, 1]) { P.line(x + s * 13, top - 19, x + s * 21, top - 32, '#8494B6', 3); P.px(x + s * 9 - 3, top - 12, '#141A2C', 7, 4); } for (let k = -3; k < 4; k++) P.px(x + k * 3 - 1, top + 5, '#E9EDF6', 2, 3); }
    for (let k = 0; k < 6; k++) for (const x of [5, 189]) { const y = top + 24 + k * 42; if (y > H) break; P.shade(x, y + 6, 6, 3, 0.4); P.px(x - 4, y - 8, '#8A2030', 9, 14); P.px(x - 4, y - 8, '#C84050', 3, 14); P.px(x - 5, y - 11, '#E8C04A', 11, 3); P.px(x - 5, y + 5, '#C99A3E', 11, 2); }
  },
  // a club after closing time: black tiles, neon signs, one lamp still on
  dark: (P) => {
    const { H, top } = P;
    P.all((x, y) => {
      if (y < top) return y > top - 3 ? '#07060C' : P.ramp(['#14101E', '#1E182C', '#2A223C'], 0.3 + P.noise(x / 9, y / 9) * 0.6 - (faWrap(x + (Math.floor(y / 7) % 2) * 9, 18) < 1 || faWrap(y, 7) < 1 ? 0.5 : 0), x, y);
      const e = Math.min(x, 194 - x); if (e < 7) return e > 5 ? '#07060C' : '#2A223C';
      const a = Math.floor((x - 7) / 18), b = Math.floor((y - top) / 18), j = faWrap(x - 7, 18) < 1 || faWrap(y - top, 18) < 1, neon = Math.max(0, 1 - Math.hypot(x - 60, (y - top) * 0.8) / 120) * 0.35, red = Math.max(0, 1 - Math.hypot(x - 146, (y - top) * 0.8) / 110) * 0.35;
      if (j) return '#0C0A14';
      const v = 0.2 + ((a + b) % 2) * 0.3 + (P.noise(x / 7, y / 7) - 0.5) * 0.35;
      return P.ramp(neon > red ? ['#1E1A2C', '#2C2842', '#363A62', '#40588A'] : ['#1E1A2C', '#2E2640', '#482C54', '#6E345E'], v + Math.max(neon, red) * 1.1, x, y);
    });
    // a moon and an eye in neon
    P.ring(60, top * 0.45, 11, '#0E2A44', 4); P.ring(60, top * 0.45, 11, '#5EE0FF', 1.6); P.oval(65, top * 0.38, 9, 9, '#1E182C'); P.ring(65, top * 0.38, 9, '#5EE0FF', 1);
    for (const [r2, c] of [[2.6, '#4A1230'], [1.2, '#FF5C9E']]) { for (let k = 0; k <= 40; k++) { const x = 128 + k, s = Math.sin((k / 40) * 3.1416) * 9; P.px(x, top * 0.45 - s, c, r2, r2); P.px(x, top * 0.45 + s, c, r2, r2); } } P.oval(148, top * 0.45, 4.5, 4.5, '#FF5C9E'); P.oval(148, top * 0.45, 2.2, 3.4, '#1E182C');
    P.ring(97, H * 0.54, 40, '#8E7CC8', 1.2); P.ring(97, H * 0.54, 36, '#4C4270', 1.2);
  },
  // somewhere behind the mirror: pastel stone, ribbons, stars in the floor
  fairy: (P) => {
    const { H, top } = P, cy = H * 0.54;
    const star = (x, y, R, c) => { for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j), a = Math.atan2(j, i); const q = Math.abs(faWrap((a + 1.5708) / 1.2566 + 0.5, 1) - 0.5) * 2; if (d < R / (1 + q * 1.55)) P.px(x + i, y + j, typeof c === 'function' ? c(i, j, d) : c); } };
    P.all((x, y) => {
      if (y < top) { const c = P.noise(x / 22, y / 11); return y > top - 3 ? '#C98AB8' : c > 0.57 ? P.ramp(['#FFD8EC', '#FFECF6', '#FFFFFF'], (c - 0.5) * 3, x, y) : P.ramp(['#8E9CEC', '#B4B4F4', '#E0C4F4', '#FFD2E8'], y / top, x, y); }
      const e = Math.min(x, 194 - x) + Math.sin(y / 9) * 3; if (e < 10) return e > 8 ? '#C98AB8' : P.ramp(['#FFC2DC', '#FFD8EA', '#FFF0F8'], P.noise(x / 6, y / 6) * 1.1, x, y);
      const a = Math.floor((x + y) / 17), b = Math.floor((x - y + 600) / 17), j = faWrap(x + y, 17) < 1 || faWrap(x - y + 600, 17) < 1, d = Math.hypot(x - 97, y - cy);
      if (Math.abs(d - 58) < 1.6) return '#FFF6C8'; if (Math.abs(d - 63) < 0.8) return '#E8A8D0';
      if (j) return '#EBC4E2';
      return (a + b) % 2 ? P.ramp(['#FBD6EC', '#FFE6F4', '#FFF4FA'], 0.4 + P.noise(x / 9, y / 9) * 0.6, x, y) : P.ramp(['#CFE4FA', '#DCF0FC', '#ECFAFF'], 0.4 + P.noise(x / 9 + 50, y / 9) * 0.6, x, y);
    });
    star(97, cy, 44, () => '#F0B84E'); star(97, cy - 1, 41, (i, j) => (i + j * 0.6 < 0 ? '#FFE99A' : '#FBD06A'));
    for (let i = 0; i < 26; i++) { const x = 20 + P.rnd() * 154, y = top + 12 + P.rnd() * (H - top - 14); if (Math.hypot(x - 97, y - cy) > 66) star(Math.round(x), Math.round(y), 3, ['#FFE48A', '#FFFFFF', '#F7A8D0'][i % 3]); }
    for (const [x, y, c] of [[14, H * 0.3, '#F78AC0'], [181, H * 0.38, '#8EC8F8'], [13, H * 0.62, '#A8E0A0'], [182, H * 0.76, '#F78AC0'], [15, H * 0.92, '#8EC8F8']]) { P.shade(x + 1, y + 3, 9, 3, 0.2); P.px(x - 2, y - 5, '#FFF8F0', 5, 9); P.oval(x, y - 8, 10, 6.5, P.mix(c, '#8A3A7A', 0.3)); P.oval(x - 0.5, y - 9, 9, 5.4, c); P.oval(x - 4, y - 11, 2.4, 1.6, '#FFFFFF'); P.oval(x + 3, y - 9, 1.9, 1.4, '#FFFFFF'); }
  },
};

/* ---- the open air ---- */
// the clearing somebody fights in: always the same one for the same room of the same floor
function faLand2(run, h) {
  const M = run.map.mood, seed = (M.seed + 977 * (run.node + 3) + 31 * run.floor) % 1000000007, r = frMul32(seed), py = (k) => k * h * FR_PX, x0 = 34 + r() * 32, x1 = 34 + r() * 32;
  const nodes = [{ px: 50, py: py(0.45), k: 'fight', to: [1, 2], w: 12 * (r() - 0.5) }, { px: 50, py: py(0.76), k: 'fight', to: [3], w: 0 }, { px: x0, py: py(-0.1), k: 'start', to: [], w: 14 * (r() - 0.5) }, { px: x1, py: py(1.12), k: 'start', to: [], w: 0 }];
  const grass = Array.from({ length: 2 + Math.floor(r() * 2) }, (_, i) => [i % 2 ? 150 - r() * 26 : 44 + r() * 26, h * (0.36 + r() * 0.44), 13 + r() * 6]);
  const gen = frWorldGen(run, FA_W * FR_PX, { seed, h: Math.round(h), nodes, grass });
  for (;;) { const s = gen.next(); if (s.done) return s.value; }
}
