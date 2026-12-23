/* ---------------- Battle Frontier, the fights: what moves in the places ----------------
   Two small pictures lie under and over the Pokémon, drawn about 20 times a second in the measure of the field:
     FA_LIVE[kind].low(px, s, F, A)   on the floor and at the wall (water, pools, the crowd, the clock)
     FA_LIVE[kind].up(px, s, F, A)    in front of everybody (wind, darkness, falling stars)
     FA_LIVE[kind].stand(F, s)        things that stand between them: [{ y, x, im }], sorted in by their foot
   px(x, y, colour, w, h) paints, s are seconds, F is the fight (rules.js, halls.js), A what the view knows: h, H, top, g
   (the canvas), cheer 0..1 how loud the crowd is, glow { c, t } the colour of the last big move, calm (no motion). */
const FA_LIVE = (() => {
  const W = FA_W, R = faHash, wrap = faWrap;
  const oval = (g, x, y, a, b, c) => { g.fillStyle = c; for (let j = -Math.ceil(b); j <= b; j++) { const s = Math.round(a * Math.sqrt(Math.max(0, 1 - (j / (b + 0.4)) ** 2))); if (s > 0) g.fillRect(Math.round(x - s), Math.round(y + j), s * 2, 1); } };
  const line = (px, x1, y1, x2, y2, c, t = 1) => { const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1); for (let i = 0; i <= n; i++) px(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, c, t, t); };
  const pic = (w, h, f) => { const cv = frCanvas(w, h), g = cv.getContext('2d'); f((x, y, c, a = 1, b = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); }, g); return cv; };
  const made = {}, once = (k, f) => made[k] || (made[k] = f());
  // the crowd: heads in rows that jump when something happens
  const heads = () => once('heads', () => Array.from({ length: 12 }, (_, i) => pic(9, 11, (px, g) => { const skin = ['#F2CFA8', '#E9B98F', '#C98A5E', '#8A5A3E'][i % 4], hair = ['#3A2A20', '#7A4A28', '#D9B25A', '#23202E', '#A83A2E'][i % 5], c = ['#D8574A', '#4A86C8', '#F2F0E6', '#58A06A', '#E0A53C', '#8C62B8'][i % 6]; oval(g, 4.5, 9, 4.4, 3, faMix(c, '#101428', 0.18)); px(1, 7, c, 7, 4); oval(g, 4.5, 4, 3, 3, skin); px(1.5, 0.6, hair, 6, 2.4); })));
  const crowd = (px, s, A, y0, n, dim) => { const l = heads(); for (let r = 0; r < n; r++) for (let x = (r % 2) * 5 - 4, i = 0; x < W; x += 10, i++) { const k = r * 31 + i, up = A.calm ? 0 : Math.max(0, Math.sin(s * (7 + R(k) * 4) + k)) * (A.cheer * 5 + (R(k, 2) > 0.86 ? 1.4 : 0)); A.g.drawImage(l[Math.floor(R(k, 1) * 12)], Math.round(x), Math.round(y0 + r * 8 - up)); } if (dim) px(0, y0 - 4, dim, W, n * 8 + 8); };
  const flashes = (px, s, y0, y1) => { for (let i = 0; i < 4; i++) { const k = Math.floor(s * 0.9 + i * 0.37), q = wrap(s * 0.9 + i * 0.37, 1), x = 4 + R(k, i) * 186, y = y0 + R(k, i + 4) * (y1 - y0); if (q < 0.1) { px(x - 2, y, '#FFFFFF', 5, 1); px(x, y - 2, '#FFFFFF', 1, 5); px(x - 1, y - 1, '#FFFFFF', 3, 3); } } };
  const drift = (px, s, A, n, C, up, side, big = 0.8) => { for (let i = 0; i < n; i++) { const f = Math.sin(s * 1.6 + i * 2.3); if (f < -0.35) continue; const z = R(i, 3) > big ? 2 : 1; px(wrap(R(i) * W + s * side * (0.5 + R(i, 4)) + Math.sin(s * 0.6 + i) * 4, W), wrap(R(i, 1) * A.h - s * up * (0.6 + R(i, 2)), A.h), C[i % C.length], z, z); } };
  const flame = (px, x, y, s, i, C = ['#FFF6C0', '#FFC040', '#F0702A'], k = 1) => { const f = Math.floor(s * 9 + i) % 3; px(x - 3 * k, y - 3 * k, C[2], 6 * k, 4 * k); px(x - 2 * k + (f === 1 ? 1 : 0), y - (6 + f) * k, C[2], 4 * k, 5 * k); px(x - k + (f === 2 ? 1 : 0), y - (8 + f) * k, C[2], 2 * k, 4 * k); px(x - 2 * k, y - 3 * k, C[1], 4 * k, 3 * k); px(x - k, y - (5 + f) * k, C[1], 2 * k, 4 * k); px(x - k, y - 2 * k, C[0], 2 * k, 2 * k); };
  // how long ago the last sentence of this kind was, in seconds
  const ago = (A, k, s) => (A.at && A.at[k] != null ? s - A.at[k] : 99);
  const boulder = (n) => once(`rock${n % 5}`, () => pic(34, 32, (px, g) => { const T = ['#3E342A', '#6A5D4E', '#938470', '#C2B29A'], a = 12 + (n % 5) * 0.7; oval(g, 17, 27, 14, 4, 'rgba(10,8,18,.4)'); for (let y = -14; y <= 11; y++) for (let x = -15; x <= 15; x++) { const an = Math.atan2(y, x), r = a * (0.88 + Math.sin(an * 3 + n) * 0.09 + Math.sin(an * 5 + n * 2) * 0.05), d = Math.hypot(x, y * 1.08); if (d > r) continue; const v = 0.5 - (x * 0.5 + y) / (a * 2.1) + (FR_BAYER[((x + 20) & 3) + (((y + 20) & 3) << 2)] - 0.5) * 0.3; px(17 + x, 16 + y, d > r - 1.3 ? T[0] : v > 0.72 ? T[3] : v > 0.36 ? T[2] : T[1]); } for (let k = 0; k < 3; k++) { let x = 11 + R(n, k) * 12, y = 8 + R(n, k + 3) * 9; for (let q = 0; q < 6; q++) { px(x, y, T[0]); x += R(n + q, k) - 0.4; y += 1; } } }));
  const bud = (n, k) => once(`bud${n % 4}.${k}`, () => pic(19, 22, (px, g) => { const C = [['#FF6E8A', '#FFB0C2'], ['#FFC93A', '#FFF0A8'], ['#B06CF0', '#DDBBFF'], ['#FF8A3C', '#FFC79A']][n % 4], h = [4, 8, 12, 12][k]; for (let y = 0; y < h; y++) px(9 + Math.sin(y / 4), 20 - y, '#2F7A3A', 1.6, 1); if (k) { px(5, 16, '#4FAE4A', 4, 2); px(11, 14, '#4FAE4A', 4, 2); } if (k === 1) oval(g, 9.5, 20 - h, 2.6, 3, C[0]); if (k === 2) oval(g, 9.5, 19 - h, 4, 4, C[0]); if (k === 3) { for (let q = 0; q < 6; q++) { const a = (q / 6) * 6.28; oval(g, 9.5 + Math.cos(a) * 4.6, 7.5 + Math.sin(a) * 4, 3, 3, q % 2 ? C[0] : faMix(C[0], '#FFFFFF', 0.22)); } oval(g, 9.5, 7.5, 3, 2.8, '#FFF6D0'); oval(g, 9.5, 7.9, 1.8, 1.6, '#F2A93C'); } }));
  const fire = (f) => once(`fire${f}`, () => pic(15, 24, (px) => { const C = ['#C22A12', '#F0702A', '#FFB53A', '#FFF2B0'], top = [3, 0, 2, 1][f], w = [7, 6.4, 6.8, 6][f]; for (let y = top; y < 23; y++) { const q = (y - top) / (23 - top), a = w * Math.pow(Math.sin(Math.min(1, q * 1.12) * 1.75), 0.9), off = Math.sin(q * 5 + f * 1.6) * 1.8 * (1 - q); for (const [k, c] of [[1, C[0]], [0.76, C[1]], [0.5, C[2]], [0.25, C[3]]]) { const b = a * k; if (q > (1 - k) * 0.72 && b > 0.4) px(7.5 + off - b, y, c, b * 2, 1); } } }));

  return {
    champ: {
      low: (px, s, F, A) => {
        crowd(px, s, A, -1, 5, 'rgba(12,14,50,.34)'); flashes(px, s, 2, A.top - 10);
        // the emblem takes the colour of the last big move
        const q = A.glow ? 1 - (s - A.glow.t) / 3 : 0; if (q > 0) { A.g.globalAlpha = q * 0.75; for (let i = 0; i < 360; i += 1.2) { const a = (i / 180) * 3.1416, y = A.H * 0.54; for (const r of [64, 20]) px(97 + Math.cos(a) * r - 1, y + Math.sin(a) * r - 1, A.glow.c, 3, 3); } A.g.globalAlpha = q * 0.22; oval(A.g, 97, A.H * 0.54, 62, 62, A.glow.c); A.g.globalAlpha = 1; }
        for (let k = 0; k < 7; k++) { const y = A.top + 16 + k * 38; if (y < A.H) for (const x of [6, 188]) flame(px, x, y - 11, s, k + x); }
      },
      up: (px, s, F, A) => { const g = A.g; for (const [x, k] of [[30, 0], [165, 2]]) { const a = Math.sin(s * 0.45 + k) * 46; g.fillStyle = 'rgba(255,244,200,.075)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 7, 0); g.lineTo(97 + a + 44, A.h); g.lineTo(97 + a - 34, A.h); g.fill(); } drift(px, s, A, 16, ['#FFF0B8', '#E0B84A'], -6, 2, 0.6); },
    },
    normal: {
      low: (px, s, F, A) => { for (let i = 0; i < 9; i++) { const x = 6 + i * 22, c = ['#D8452F', '#F4F1E6', '#3E77C9'][i % 3]; for (let j = 0; j < 7; j++) px(x + j * 0.6, 2 + j + Math.sin(s * 2 + i) * 0.8, c, 11 - j * 1.4, 1); } px(0, 1, '#5B3A22', W, 1); },
      up: (px, s, F, A) => { drift(px, s, A, 20, ['#FFF6DC', '#E9CF9C'], -2, 1); },
    },
    fighting: {
      low: (px, s, F, A) => {
        crowd(px, s, A, 0, 7, 'rgba(16,10,28,.42)'); flashes(px, s, 4, A.H * 0.18);
        const y0 = A.H * 0.205; for (const [k, c] of [[13, '#D8452F'], [8, '#F4F1E6'], [3, '#3E77C9']]) { px(12, y0 - k, c, 171, 1.6); px(12, y0 - k + 2, 'rgba(0,0,0,.35)', 171, 1); }
        for (const x of [8, 185]) for (const [k, c] of [[0, '#D8452F'], [2, '#F4F1E6'], [4, '#3E77C9']]) px(x + (x < 97 ? -k : k), y0, c, 1, A.H * 0.76);
        const b = F.belt; if (b && !b.on) { A.g.drawImage(A.belt, Math.round(b.x - 11), Math.round(b.y - 5)); const q = wrap(s * 0.8, 1); if (q < 0.3) { px(b.x - 8 + q * 40, b.y - 4, '#FFFFFF', 1, 5); px(b.x - 10 + q * 40, b.y - 2, '#FFFFFF', 5, 1); } }
      },
      up: (px, s, F, A) => {
        const y1 = A.H * 0.965; for (const [k, c] of [[14, '#D8452F'], [9, '#F4F1E6'], [4, '#3E77C9']]) { px(12, y1 - k, c, 171, 1.6); px(12, y1 - k + 2, 'rgba(0,0,0,.3)', 171, 1); }
        crowd(px, s, A, y1 + 6, 3, 'rgba(16,10,28,.5)');
        const q = ago(A, 'cheer', s) / 2; if (q < 1) for (let i = 0; i < 60; i++) px(R(i, 1) * W + Math.sin(s * 5 + i) * 4, R(i, 2) * 60 - 40 + q * (A.h * (0.7 + R(i, 3) * 0.6)), ['#FFD84A', '#FF5C6E', '#6EC7FF', '#8BE28A', '#FFFFFF'][i % 5], Math.sin(s * 9 + i) > 0 ? 3 : 1, 2);
      },
    },
    flying: {
      low: (px, s, F, A) => {
        const to = Math.sign(F.wind || 1);
        // clouds pass below, on both sides and behind
        for (let i = 0; i < 9; i++) { const y = wrap(R(i) * (A.h + 60) - s * to * (9 + R(i, 1) * 10), A.h + 60) - 30, x = i % 2 ? 187 + R(i, 2) * 8 : 2 + R(i, 2) * 6; oval(A.g, x, y, 9, 13, '#EAF6FC'); oval(A.g, x - 1, y - 3, 6, 8, '#FFFFFF'); } 
        px(16, A.top, '#5A3E28', 1, A.h); px(178, A.top, '#5A3E28', 1, A.h); px(17, A.top + 5, '#F6F1E0', 1, A.H); px(177, A.top + 5, '#F6F1E0', 1, A.H);
        for (let i = 0; i < 4; i++) { const x = wrap(R(i, 6) * 260 + s * (3 + i), 260) - 30, y = 8 + i * 8; oval(A.g, x, y, 15, 4, '#FFFFFF'); oval(A.g, x + 6, y - 2, 8, 4, '#FFFFFF'); }
        px(14, A.top - 2, '#5A3E28', 167, 3);
        for (const [x, y] of [[22, A.top + 10], [172, A.top + 10], [22, A.H * 0.94], [172, A.H * 0.94]]) { px(x, y - 14, '#7E8794', 2, 15); px(x, y - 14, '#D6DDE7', 1, 15); for (let i = 0; i < 15; i++) { const w = Math.max(2, 7 - (i >> 2)), sway = Math.sin(s * 9 - i * 0.6) * (i * 0.16) * (Math.abs(F.wind || 1)); px(x + 1 - w / 2 + sway, y - 13 - i * to * Math.min(1, Math.abs(F.wind || 1) + 0.2), i % 8 < 4 ? '#F0563C' : '#FFFFFF', w, 1.4); } }
      },
      up: (px, s, F, A) => { const w = F.wind || 0; for (let i = 0; i < 26; i++) { const v = 150 + R(i, 2) * 150, L = (12 + R(i, 3) * 26) * Math.abs(w), y = wrap(R(i, 1) * (A.h + 60) - s * v * Math.sign(w), A.h + 60) - 30, x = 16 + R(i) * 164 + Math.sin(y / 40 + i) * 5; if (L < 3) continue; px(x, y, i % 3 ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.75)', 1, L); if (i % 5 === 0) { px(x + Math.sin(s * 8 + i) * 3, y - 3, i % 2 ? '#8CCB5E' : '#FFFFFF', 3, 2); } } },
    },
    poison: {
      low: (px, s, F, A) => {
        for (let i = 0; i < 26; i++) { const y = wrap(R(i) * A.h + s * (10 + R(i, 2) * 12), A.h), x = i % 2 ? 1 + R(i, 3) * 6 : 186 + R(i, 3) * 6; if (y > A.top) px(x, y, i % 3 ? '#F0A8FF' : '#6E1F88', 2, 4); }
        for (const x of [58, 128]) for (let i = 0; i < 4; i++) { const q = wrap(i * 0.25 + s * 0.8, 1); px(x + ((i * 3) % 5), A.top - 2 + q * 7, '#EBA0FF', 2, 3); }
        for (const p of F.pools || []) {
          const a = p.r, b = p.r * 0.69, w = Math.sin(s * 2 + p.n) * 0.6;
          oval(A.g, p.x, p.y + 1.5, a + 1.5, b + 1.4, '#3A1450'); oval(A.g, p.x, p.y, a + w, b, '#8E2FB0'); oval(A.g, p.x - 1, p.y - 1, a * 0.84, b * 0.8, '#B23FD0'); oval(A.g, p.x - a * 0.25, p.y - b * 0.35, a * 0.4, b * 0.24, '#E48AF8');
          for (let i = 0; i < 4; i++) { const q = wrap(s * (0.5 + R(i, p.n) * 0.5) + R(p.n, i), 1), x = p.x + (R(i + 3, p.n) - 0.5) * a * 1.2, y = p.y + (R(i + 7, p.n) - 0.5) * b; if (q < 0.8) { const z = 1 + q * 3; px(x - z / 2, y - z / 2, '#F6CCFF', z, z); } else { px(x - 3, y - 1, '#F6CCFF', 1, 1); px(x + 3, y - 2, '#F6CCFF', 1, 1); px(x, y - 4, '#F6CCFF', 1, 1); } }
        }
      },
      up: (px, s, F, A) => { A.g.globalAlpha = 0.14; for (let i = 0; i < 9; i++) { const x = wrap(R(i) * 260 + s * (4 + R(i, 1) * 6), 260) - 32, y = A.top + 30 + R(i, 2) * (A.H - A.top - 20); oval(A.g, x, y, 30, 7, '#D88AF0'); oval(A.g, x + 14, y - 4, 18, 5, '#D88AF0'); } A.g.globalAlpha = 1; },
    },
    ground: {
      low: (px, s, F, A) => {
        const p = F.pit;
        if (p) {
          const r = p.r * p.k; if (r > 2) { const C = ['#C99A58', '#B4854A', '#96693A', '#74502C', '#4E351E', '#2A1C12']; for (let i = 0; i < 6; i++) { const q = 1 - i * 0.17; oval(A.g, p.x, p.y + i * 0.7, r * q, r * q * 0.77, C[i]); } for (let i = 0; i < 46; i++) { const q = wrap(R(i) - s * 0.35, 1), t = i * 1.7 + (1 - q) * 6, d = q * r; px(p.x + Math.cos(t) * d, p.y + Math.sin(t) * d * 0.77, i % 3 ? '#F0D49A' : '#6B4726', q > 0.5 ? 2 : 1, 1); }
            // whoever lives down there
            if (p.k > 0.8) { const o = Math.sin(s * 9) * 2; px(p.x - 7 - o, p.y - 1, '#F2E2B8', 5, 2); px(p.x + 3 + o, p.y - 1, '#F2E2B8', 5, 2); px(p.x - 3, p.y + 1, '#FFE14A', 2, 2); px(p.x + 2, p.y + 1, '#FFE14A', 2, 2); } }
        }
      },
      up: (px, s, F, A) => { for (let i = 0; i < 22; i++) { const x = wrap(R(i) * 250 + s * (34 + R(i, 1) * 46), 250) - 26, y = R(i, 2) * A.h; px(x, y, 'rgba(246,219,176,.5)', 4 + R(i, 3) * 9, 1); } },
    },
    rock: {
      low: (px, s, F, A) => { for (const r of F.rocks || []) if (r.fall > 0 && r.gone === undefined) { const q = 1 - r.fall / 1.25, f = q > 0.6 && Math.sin(s * 26) > 0; oval(A.g, r.x, r.y + 2, r.r * (0.35 + q * 0.75), r.r * (0.35 + q * 0.75) * 0.62, f ? 'rgba(150,40,20,.5)' : `rgba(10,8,18,${(0.2 + q * 0.38).toFixed(2)})`); } },
      stand: (F, s) => (F.rocks || []).filter((r) => r.gone === undefined && !(r.fall > 0)).map((r) => ({ y: r.y + 6, x: r.x, im: boulder(r.n), oy: 24, sh: r.hp < 1.6 ? Math.sin(s * 60) * 0.4 : 0 })),
      up: (px, s, F, A) => {
        for (const r of F.rocks || []) { if (r.fall > 0 && r.fall < 0.5 && r.gone === undefined) A.g.drawImage(boulder(r.n), Math.round(r.x - 17), Math.round(r.y - 24 - r.fall * 420)); if (r.gone !== undefined && r.gone > 0) for (let i = 0; i < 12; i++) { const q = 1 - r.gone / 0.5, a = i * 0.52; px(r.x + Math.cos(a) * q * 24, r.y - 6 + Math.sin(a) * q * 12 - Math.sin(q * 3) * 14, i % 2 ? '#938470' : '#5E5244', 4 - q * 2, 4 - q * 2); } }
        for (let i = 0; i < 26; i++) { const q = wrap(R(i) + s * (0.16 + R(i, 1) * 0.2), 1); px(R(i, 2) * W, q * A.h, 'rgba(210,196,170,.5)', 1, 2); }
      },
    },
    bug: {
      low: (px, s, F, A) => { for (let i = 0; i < 7; i++) { const q = wrap(s * 0.2 + R(i), 1), x = 12 + R(i, 1) * 170, y = 6 + R(i, 2) * (A.top - 16); if (q < 0.92) { px(x, y, '#FFE680', 2, 2); px(x + 4, y, '#FFE680', 2, 2); } } const w = F.swarm; if (w) oval(A.g, w.x, w.y + 14, 13, 4, 'rgba(8,12,8,.34)'); },
      up: (px, s, F, A) => {
        const w = F.swarm; if (w) for (let i = 0; i < 46; i++) { const a = s * (6 + R(i) * 5) * (i % 2 ? 1 : -1) + i, r = (3 + R(i, 1) * (w.calm > 0 ? 30 : 12)), x = w.x + Math.cos(a) * r, y = w.y + Math.sin(a * 1.3) * r * 0.75; px(x, y, i % 4 ? '#1E2412' : '#D8E04A', 2, 2); if (i % 3 === 0) px(x - 1, y - 1, 'rgba(255,255,255,.7)', 1, 1); }
        for (let i = 0; i < 12; i++) { const f = Math.sin(s * 1.5 + i * 2.1); if (f > 0) { const x = wrap(R(i) * W + Math.sin(s * 0.5 + i) * 14, W), y = wrap(R(i, 1) * A.h - s * 3 + Math.cos(s * 0.7 + i) * 8, A.h); px(x, y, '#E9FF8A', f > 0.6 ? 2 : 1, f > 0.6 ? 2 : 1); } }
      },
    },
    ghost: {
      low: (px, s, F, A) => {
        for (const [x, y] of [[44, 13], [84, 15]]) { px(x + 2 + Math.sin(s * 0.7) * 1.3 - 6, y + 4, '#FFE08A', 1, 1); }
        for (const [x, y] of [[20, A.top + 14], [175, A.top + 14], [20, A.H * 0.56], [175, A.H * 0.6], [22, A.H * 0.93], [174, A.H * 0.95]]) { px(x - 1, y - 4, '#E9E2F4', 3, 6); px(x - 3, y + 2, '#5E4C78', 7, 2); const f = Math.floor(s * 8 + x) % 3; px(x - 1, y - 8 - (f === 1 ? 1 : 0), '#7AF0C8', 3, 3); px(x, y - 10 - (f === 2 ? 1 : 0), '#7AF0C8', 1, 3); px(x, y - 7, '#FFFFFF', 1, 2); A.g.globalAlpha = 0.12 + Math.sin(s * 7 + x) * 0.03; oval(A.g, x, y, 15, 11, '#7AF0C8'); A.g.globalAlpha = 1; }
      },
      up: (px, s, F, A) => { A.g.globalAlpha = 0.15; for (let i = 0; i < 10; i++) { const x = wrap(R(i) * 270 - s * (4 + R(i, 1) * 6), 270) - 36, y = A.top + 24 + R(i, 2) * (A.H - A.top - 10); oval(A.g, x, y, 34, 6, '#B9A8E8'); oval(A.g, x + 16, y - 4, 20, 5, '#B9A8E8'); } A.g.globalAlpha = 1; },
    },
    steel: {
      low: (px, s, F, A) => {
        for (const [x, y, r, d] of [[34, A.top * 0.46, 13, 1], [57, A.top * 0.6, 9, -1.44], [140, A.top * 0.5, 14, -1], [166, A.top * 0.42, 9, 1.55]]) { for (let k = 0; k < 8; k++) { const a = s * 0.9 * d + (k / 8) * 6.283; px(x + Math.cos(a) * r - 2.5, y + Math.sin(a) * r - 2.5, '#7E8A9C', 5, 5); } oval(A.g, x, y, r - 1, r - 1, '#8E9AAC'); oval(A.g, x - 1, y - 1, r - 3, r - 3, '#B4BFCE'); oval(A.g, x, y, r * 0.36, r * 0.36, '#3A404C'); }
        px(92, 8, '#23262E', 13, 9); px(94, 10, wrap(s, 1.2) < 0.6 ? '#FF5D4A' : '#7A2A22', 4, 5); px(99, 10, wrap(s, 1.2) < 0.6 ? '#2F6A3A' : '#6EE08A', 4, 5);
        px(0, A.top - 5, '#23262E', W, 1);
      },
      up: (px, s, F, A) => { for (const x of [16, 178]) for (let i = 0; i < 6; i++) { const q = wrap(s * 0.45 + i / 6 + x, 1); A.g.globalAlpha = (1 - q) * 0.4; oval(A.g, x + Math.sin(q * 5 + i) * 4, A.H * 0.36 - q * 46, 3 + q * 7, 3 + q * 6, '#F0F4F8'); } A.g.globalAlpha = 1; },
    },
    fire: {
      low: (px, s, F, A) => {
        for (let i = 0; i < 40; i++) { const y = wrap(R(i) * A.h + s * (7 + R(i, 2) * 8), A.h), x = i % 2 ? R(i, 3) * 4 : 190 + R(i, 3) * 4; if (y > A.top) px(x, y, i % 3 ? '#FFE680' : '#A81D0C', 2, 3); }
        for (const [x, y] of [[20, A.H * 0.3], [174, A.H * 0.3], [20, A.H * 0.8], [174, A.H * 0.8]]) flame(px, x, y, s, x + y, undefined, 1.25);
        for (const x of [40, 97, 154]) for (let i = 0; i < 9; i++) { const q = wrap(i / 9 + s * 0.3, 1); px(x - 4 + ((i * 5) % 8), q * A.top, i % 3 ? '#FF8226' : '#FFE680', 3, 5); }
        const w = F.wall; if (w) { const q = w.on ? 1 : w.t < 1.5 ? 0.35 + Math.abs(Math.sin(w.t * 7)) * 0.65 : Math.max(0, 1 - (w.t - 6) * 2); A.g.globalAlpha = q; for (let k = -150; k < 150; k += 1.5) { const x = w.x + Math.cos(w.a) * k, y = w.y + Math.sin(w.a) * k; if (x < 7 || x > 188 || y < A.top + 4 || y > A.h) continue; const j = (R(Math.floor(k / 4)) - 0.5) * 4; px(x - 3 + j, y - 2 + j * 0.5, '#8E1C0A', 7, 4); px(x - 1 + j, y - 1 + j * 0.5, w.on ? '#FFE680' : '#FF8226', 3, 2); } A.g.globalAlpha = 1; }
      },
      stand: (F, s) => { const w = F.wall; if (!w || !w.on) return []; const l = [], up = Math.min(1, (w.t - 1.5) * 4, (6 - w.t) * 4); for (let k = -150; k < 150; k += 7) { const x = w.x + Math.cos(w.a) * k, y = w.y + Math.sin(w.a) * k; if (x < 9 || x > 186 || y < F.h * 0.17 || y > F.h * 1.05) continue; l.push({ y: y + 2, x: x + (R(k) - 0.5) * 4, im: fire(Math.floor(s * 10 + R(k) * 4) % 4), oy: 22, k: up * (0.8 + R(k, 2) * 0.45) }); } return l; },
      up: (px, s, F, A) => { for (let i = 0; i < 34; i++) { const y = wrap(R(i) * A.h - s * (14 + R(i, 1) * 22), A.h), f = Math.sin(s * 7 + i * 2); px(wrap(R(i, 2) * W + Math.sin(s * 1.6 + i) * 4, W), y, f > 0.3 ? '#FFE680' : f > -0.4 ? '#FF8226' : '#A83A1C', R(i, 3) > 0.75 ? 2 : 1, R(i, 3) > 0.75 ? 2 : 1); } },
    },
    water: {
      low: (px, s, F, A) => {
        crowd(px, s, A, 0, 4, 'rgba(12,44,84,.36)'); px(0, A.top - 11, '#F7FBFF', W, 2); px(0, A.top - 9, '#4AA3D2', W, 9); for (let x = 0; x < W; x += 10) px(x, A.top - 9, '#3C8FBE', 1, 9);
        const l = F.level || 0, g = A.g, top = A.top + 7;
        if (l > 0) {
          g.save(); g.beginPath();
          if (l < 1.7) { const r = l * 105; for (const [x, y] of [[32, 0.25], [162, 0.3], [97, 0.84], [97, 0.5], [22, 0.62], [172, 0.7]]) g.ellipse(x, y * A.H, r * (0.7 + (x % 7) / 14), r * 0.62, 0, 0, 7); g.clip(); g.beginPath(); }
          g.fillStyle = `rgba(36,128,200,${Math.min(0.66, 0.24 + l * 0.095)})`; g.fillRect(9, top, 177, A.h - top);
          for (let i = 0; i < 90; i++) { const X = 12 + R(i) * 166 + Math.sin(s * 0.9 + i) * 5, Y = top + 4 + R(i, 1) * (A.h - top), q = Math.sin(s * 1.7 + i * 1.9); if (q > 0) px(X, Y, i % 3 ? `rgba(200,240,252,${(q * 0.75).toFixed(2)})` : `rgba(16,82,150,${(q * 0.5).toFixed(2)})`, 5 + (i % 5) * 2, 1); }
          g.restore();
        }
        for (const [x, y, r] of F.pads) { const bob = l > 0.6 ? Math.sin(s * 1.4 + x) * 1.1 : 0; g.drawImage(once('pad', () => pic(54, 44, (p2, q) => { const x2 = 27, y2 = 19, a = 25, b = 16.5; oval(q, x2, y2 + 6, a, b, '#8A4A3C'); oval(q, x2, y2 + 5, a, b, '#C9604E'); oval(q, x2, y2, a, b, '#FFFFFF'); oval(q, x2, y2, a - 3, b - 2, '#E8705E'); oval(q, x2, y2, a - 7, b - 5, '#FFF4EC'); oval(q, x2 - 3, y2 - 2, a - 12, b - 9, '#FFFFFF'); })), Math.round(x - 27), Math.round(y - 19 + bob)); }
      },
      up: (px, s, F, A) => { if ((F.level || 0) > 3.4) for (let i = 0; i < 22; i++) { const q = wrap(R(i) + s * (0.3 + R(i, 1) * 0.3), 1); px(12 + R(i, 2) * 170 + Math.sin(q * 9 + i) * 2, A.H - q * (A.H - A.top), 'rgba(230,249,255,.8)', q > 0.5 ? 2 : 3, q > 0.5 ? 2 : 3); } },
    },
    grass: {
      low: (px, s, F, A) => { for (let i = 0; i < 24; i++) { const x = 16 + R(i) * 162, y = A.top + 12 + R(i, 1) * (A.H - A.top - 12), b = Math.sin(s * 2 + x / 20) > 0.2 ? 1 : 0; px(x + b, y - 3, '#C6F49A', 1, 2); px(x, y - 1, '#3E8A36', 1, 2); } if (F.dry) { A.g.globalAlpha = Math.min(0.42, (F.t - 40) * 0.06); px(11, A.top, '#A8843A', 172, A.h); A.g.globalAlpha = 1; } },
      stand: (F, s) => (F.flowers || []).map((f) => ({ y: f.y, x: f.x + (F.dry ? 0 : Math.sin(s * 2 + f.n) * 0.4), im: bud(f.n, f.t < 0.5 ? 0 : f.t < 1 ? 1 : f.t < 1.6 ? 2 : 3), oy: 20, dim: F.dry ? 1 : 0 })),
      up: (px, s, F, A) => { for (let i = 0; i < 4; i++) { const x = wrap(R(i) * W + s * 7 + Math.sin(s * 2 + i) * 9, W), y = wrap(R(i, 1) * A.h + Math.sin(s * 1.4 + i * 2) * 18, A.h), q = Math.floor(s * 8 + i) % 2, C = ['#FFF3A0', '#8FD3FF', '#FFB0D0', '#FFFFFF'][i]; px(x - (q ? 3 : 2), y - 2, C, q ? 3 : 2, 3); px(x + 1, y - 2, C, q ? 3 : 2, 3); px(x, y - 1, '#3A2A2A', 1, 3); } drift(px, s, A, 14, ['#FFFBD0', '#E8FFC2'], 3, 1); },
    },
    electric: {
      low: (px, s, F, A) => {
        for (let x = 6; x < 190; x += 9) for (let y = 7; y < A.top - 10; y += 9) { const on = R(x + Math.floor(s * 2.4), y) > 0.62; px(x, y, on ? ['#FFE14A', '#6EE0FF', '#FF6E5A'][Math.floor(R(x, y) * 3)] : '#101A30', 4, 4); }
        const l = A.P.tracks || [], c = F.spark && F.spark.on ? 1 : 0.35;
        l.forEach((t, k) => { const len = t.slice(1).map((p, i) => Math.hypot(p[0] - t[i][0], p[1] - t[i][1])), sum = len.reduce((a, b) => a + b, 0); for (let n = 0; n < 2; n++) { let d = wrap(s * 90 * c + k * 37 + n * sum / 2, sum), i = 0; for (let q = 0; q < 10; q++) { let e = Math.max(0, d - q * 1.4); i = 0; while (i < len.length - 1 && e > len[i]) { e -= len[i]; i++; } const u = e / len[i]; px(t[i][0] + (t[i + 1][0] - t[i][0]) * u, t[i][1] + (t[i + 1][1] - t[i][1]) * u, q < 3 ? '#FFFFFF' : '#FFE14A', 3, 3); } } });
        const z = F.spark; if (z && !z.on && F.open) { const r = 5 + Math.max(0, 2.6 - z.wait) * 3; oval(A.g, z.x, z.y, r, r, 'rgba(255,225,74,.35)'); oval(A.g, z.x, z.y, r * 0.6, r * 0.6, '#FFF6B0'); }
      },
      up: (px, s, F, A) => { for (const [x, y] of [[17, A.H * 0.27], [177, A.H * 0.27], [17, A.H * 0.87], [177, A.H * 0.87]]) if (R(Math.floor(s * 11), x + y) > 0.45) { let X = x, Y = y - 16; const a = R(Math.floor(s * 11), x) * 6.28; for (let k = 0; k < 6; k++) { const nx = X + Math.cos(a) * 4 + (R(k, s * 11) - 0.5) * 6, ny = Y + Math.sin(a) * 3 + (R(k + 9, s * 11) - 0.5) * 6; line(px, X, Y, nx, ny, k % 2 ? '#BFF0FF' : '#FFFFFF'); X = nx; Y = ny; } } },
    },
    psychic: {
      low: (px, s, F, A) => {
        // the clock: forwards, and then backwards
        const cy = A.H * 0.54, back = F.turned || F.trick > 0; A.clock = (A.clock || 0) + (A.dt || 0.05) * (back ? -2.6 : 1);
        for (const [len, sp, w, c] of [[27, 0.14, 4, '#5A1C64'], [40, 1.7, 2.6, back ? '#E0408A' : '#8E3FA8']]) { const a = A.clock * sp - 1.57; for (let k = -6; k < len; k++) px(97 + Math.cos(a) * k - w / 2, cy + Math.sin(a) * k - w / 2, c, w, w); } oval(A.g, 97, cy, 4, 4, '#F0D076');
        for (const [x, y] of [[17, A.H * 0.26], [177, A.H * 0.26], [17, A.H * 0.88], [177, A.H * 0.88]]) { const q = Math.sin(s * 3 + x) * 0.5 + 0.5; A.g.globalAlpha = 0.18 + q * 0.2; oval(A.g, x, y - 6, 12, 12, back ? '#FF6FA8' : '#D9A6FF'); A.g.globalAlpha = 1; }
      },
      up: (px, s, F, A) => { if (F.turned || F.trick > 0) { A.g.globalAlpha = 0.13; px(0, 0, '#FF4FA3', W, A.h); A.g.globalAlpha = 0.5; for (let i = 0; i < 40; i++) { const a = i * 0.7 - s * 1.6, r = wrap(i * 17 - s * 22, 150); px(97 + Math.cos(a) * r, A.H * 0.54 + Math.sin(a) * r, '#FFD0EA', 3, 2); } A.g.globalAlpha = 1; } else drift(px, s, A, 16, ['#FFD0EA', '#D9A6FF'], 4, 2); },
    },
    ice: {
      low: (px, s, F, A) => { crowd(px, s, A, 4, 3, 'rgba(50,90,140,.3)'); for (let x = 2; x < W; x += 7) { const t = 4 + R(x) * 9; for (let k = 0; k < t; k++) px(x + k * 0.12, k, k > t - 3 ? '#FFFFFF' : '#CFEAF6', Math.max(1, 4 - (k / t) * 4)); } px(0, A.top - 9, '#F4FBFF', W, 2); for (let x = 0; x < W; x += 24) px(x, A.top - 7, (x / 24) % 2 ? '#FFFFFF' : '#D8452F', 24, 5); px(0, A.top - 2, '#2F6FA0', W, 2); for (let i = 0; i < 16; i++) { const f = Math.sin(s * 1.3 + i * 2.1), x = 14 + R(i) * 166, y = A.top + 12 + R(i, 1) * (A.H - A.top); if (f > 0.7) { px(x - 1, y, '#FFFFFF', 3, 1); px(x, y - 1, '#FFFFFF', 1, 3); } } },
      up: (px, s, F, A) => { for (let i = 0; i < 40; i++) px(wrap(R(i) * W + Math.sin(s * 0.8 + i) * 5 - s * 3, W), wrap(R(i, 1) * A.h + s * (9 + R(i, 2) * 13), A.h), '#FFFFFF', R(i, 3) > 0.7 ? 2 : 1, R(i, 3) > 0.7 ? 2 : 1); },
    },
    dragon: {
      low: (px, s, F, A) => {
        const n = F.eyes || 0, q = 0.5 + Math.sin(s * (2 + n)) * 0.5;
        // three eyes in each head
        [[44, -1], [150, -1]].forEach(([x], h) => [[-9, -12, 7, 4], [9, -12, 7, 4], [0, -19, 4, 4]].forEach(([dx, dy, a, b], i) => { if (n > h + i * 2) { const X = x + dx - a / 2, Y = A.top + dy; px(X, Y, '#FF5A2A', a, b); px(X + 1, Y + 1, q > 0.4 ? '#FFF0A0' : '#FFB53A', a - 2, b - 2); A.g.globalAlpha = 0.25; oval(A.g, x + dx, Y + 2, 9, 6, '#FF5A2A'); A.g.globalAlpha = 1; } }));
        if (n) { A.g.globalAlpha = (0.1 + n * 0.09) * (0.55 + q * 0.45); for (let i = 0; i < 300; i++) { const k = i / 300, a = k * 11.5 - 0.6, r = 10 + (1 - k) * 58; px(97 + Math.cos(a) * r - 2, A.H * 0.54 + Math.sin(a) * r * 0.98 - 2, '#FF7A3A', 4, 4); } A.g.globalAlpha = 1; }
        for (let k = 0; k < 6; k++) for (const x of [5, 189]) { const y = A.top + 24 + k * 42; if (y < A.H && k < 1 + n) flame(px, x, y - 11, s, k + x); }
      },
      up: (px, s, F, A) => { const n = F.eyes || 0; for (let i = 0; i < 8 + n * 7; i++) { const y = wrap(R(i) * A.h - s * (12 + R(i, 1) * 24), A.h); px(wrap(R(i, 2) * W + Math.sin(s * 1.6 + i) * 5, W), y, i % 3 ? '#FF9A3A' : '#FFE680', R(i, 3) > 0.7 ? 2 : 1, 2); } if (n) { const g = A.g; g.globalAlpha = n * 0.03; px(0, 0, '#FF3A1A', W, A.h); g.globalAlpha = 1; } },
    },
    dark: {
      low: (px, s, F, A) => { if (wrap(s, 3.7) < 0.09 || wrap(s, 5.3) < 0.12) px(120, 4, 'rgba(20,16,30,.85)', 56, A.top - 8); },
      up: (px, s, F, A) => {
        // night, and holes in it: around yours, around whoever strikes, and what flies glows
        const g = A.g; g.globalCompositeOperation = 'source-over'; px(0, 0, 'rgba(7,5,16,.86)', W, A.h);
        g.globalCompositeOperation = 'destination-out';
        const hole = (x, y, r, a = 1) => { g.globalAlpha = a; g.drawImage(once(`hole${r}`, () => pic(r * 2, r * 2, (p2) => { for (let y2 = 0; y2 < r * 2; y2++) for (let x2 = 0; x2 < r * 2; x2++) { const d = Math.hypot(x2 + 0.5 - r, (y2 + 0.5 - r) * 1.1) / r, k = Math.floor((1 - d) * 4.4 + FR_BAYER[(x2 & 3) + ((y2 & 3) << 2)]) / 4; if (k > 0) p2(x2, y2, `rgba(0,0,0,${Math.min(1, k).toFixed(2)})`); } })), Math.round(x - r), Math.round(y - r)); };
        for (const u of F.units) { if (u.hp <= 0 || (u.where !== 'field' && u.where !== 'leaving')) continue; if (!u.side) hole(u.x, u.y - 6, 40); else if (u.cast && u.cast.t > 0.1) hole(u.x, u.y - 6, 26, 0.9); else if (u.flash > 0) hole(u.x, u.y - 6, 26, 0.8); else if (u.st === 'brn') hole(u.x, u.y - 6, 18, 0.7); }
        for (const q of F.shots) if (q.t > 0) hole(q.x, q.y, 22, 0.75);
        if (F.big) hole(F.big.u.x, F.big.u.y - 6, 62);
        const L = [97 + Math.sin(s * 0.5) * 62, A.H * 0.52 + Math.cos(s * 0.37) * 76]; hole(L[0], L[1], 30, 0.5);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        // eyes in the dark
        for (const u of F.units) if (u.side && u.hp > 0 && u.where === 'field' && u.st !== 'slp' && !faOn(F, 0).some((w) => Math.hypot(w.x - u.x, w.y - u.y) < 38) && wrap(s + u.i * 1.3, 3) > 0.14) { const a = (u.dir * Math.PI) / 4, dx = Math.sin(a) * 3; if (Math.cos(a) > -0.3) { px(u.x - 4 + dx, u.y - 11, '#FF5C6E', 2, 2); px(u.x + 2 + dx, u.y - 11, '#FF5C6E', 2, 2); } }
      },
    },
    fairy: {
      low: (px, s, F, A) => { for (let i = 0; i < 12; i++) { const f = Math.sin(s * 1.6 + i * 2.2), x = 16 + R(i) * 162, y = A.top + 10 + R(i, 1) * (A.H - A.top); if (f > 0.55) { px(x - 2, y, '#FFFFFF', 5, 1); px(x, y - 2, '#FFFFFF', 1, 5); } } },
      up: (px, s, F, A) => {
        const st = once('star', () => pic(23, 23, (p2) => { for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) { const d = Math.hypot(i, j), q = Math.abs(faWrap((Math.atan2(j, i) + 1.5708) / 1.2566 + 0.5, 1) - 0.5) * 2, e = 11 / (1 + q * 1.4); if (d < e) p2(11 + i, 11 + j, d > e - 1.6 ? '#D8922A' : i + j * 0.6 < -1 ? '#FFF6C8' : '#FFD65A'); } }));
        for (let i = 0; i < (F.stars || 0); i++) { const x = 97 + (i - 1) * 52, y = 21 + (i === 1 ? -4 : 3) + Math.sin(s * 1.5 + i * 2) * 2; px(x, 0, 'rgba(255,255,255,.7)', 1, y - 9); A.g.drawImage(st, Math.round(x - 11), Math.round(y - 11)); const q = wrap(s * 0.7 + i * 0.4, 1); if (q < 0.3) { px(x + 5, y - 7, '#FFFFFF', 1, 5); px(x + 3, y - 5, '#FFFFFF', 5, 1); } }
        const f = F.star; if (f) { const q = 1 - f.t / 0.75, u = f.on, x = 97 + (F.stars - 1) * 52, X = x + (u.x - x) * q, Y = 21 + (u.y - 30) * q * q; for (let k = 0; k < 9; k++) { const p = Math.max(0, q - k * 0.035); px(x + (u.x - x) * p, 21 + (u.y - 30) * p * p, ['#FFFFFF', '#FFD65A', '#F7A8D0'][k % 3], 4 - k * 0.3, 4 - k * 0.3); } A.g.drawImage(st, Math.round(X - 11), Math.round(Y - 11)); }
        drift(px, s, A, 26, ['#FFFFFF', '#FFE48A', '#F7A8D0', '#A8D8F8'], 5, 2, 0.6);
      },
    },
    // in the open: trees in the wind, water, what drifts through the air
    land: {
      low: (px, s, F, A) => {
        const L = A.land, g = A.g;
        for (const [x, y, p, n] of L.sparks) if (Math.sin(s * 1.6 + p) > 0.45) px(x, y, L.L.water[3], n, 1);
        for (let i = 0; i < L.shore.length; i += 2) if ((i / 2 + Math.floor(s * 2)) % 7 === 0) px(L.shore[i], L.shore[i + 1], L.L.water[3]);
        // some of those who live here watch from the edge
        const im = frIcons(); if (im) for (const w of L.wild) { if (w.wet) px(w.x - 8, w.y, 'rgba(255,255,255,.5)', 16, 1); const m = MON.get(w.pid), up = Math.max(0, Math.sin(s * 5 + w.s * 9)) * (A.cheer * 4 + (wrap(s + w.s * 5, 5) < 0.6 ? 2 : 0)); g.save(); g.translate(Math.round(w.x), Math.round(w.y - up)); if (w.x < 97) g.scale(-1, 1); g.drawImage(im, (m.idx % 32) * 40, Math.floor(m.idx / 32) * 30, 40, w.wet ? 22 : 30, -20, w.wet ? -21 : -29, 40, w.wet ? 22 : 30); g.restore(); }
        for (const o of L.back) { const p = o.p[Math.sin(s * 1.3 + o.x / 26 + o.s) > 0.55 ? 1 : 0]; g.drawImage(p, Math.round(o.x - p.width / 2), Math.round(o.y - p.height + 1)); }
      },
      stand: (F, s, A) => A.land.mid.map((o) => { const p = o.p[(Math.sin(s * 1.6 + o.x / 18 + o.s) > 0.4) || F.units.some((u) => u.moving && Math.abs(u.x - o.x) < 9 && Math.abs(u.y - o.y) < 7) ? 1 : 0]; return { y: o.y, x: o.x, im: p, oy: p.height - 1 }; }),
      up: (px, s, F, A) => { for (const o of A.land.front) { const p = o.p[Math.sin(s * 1.3 + o.x / 26 + o.s) > 0.55 ? 1 : 0]; A.g.drawImage(p, Math.round(o.x - p.width / 2), Math.round(o.y - p.height + 1)); } A.air(s * 1000, 0, A.h); },
    },
  };
})();
