/* ---------------- Battle Frontier, the fights: what moves look like ----------------
   Everything is made of squares in the colours of the type, in the grain of the field. A is the picture (view.js):
   A.sx/A.sy turn a place of the field into one of the screen, A.k is how large a unit is there. faShotDraw() draws a
   shot of rules.js by its shape (the letters are explained in tools/battle/arena_moves.mjs). */
// light, middle, dark; by type
const FA_COL = { 0: ['#FFFFFF', '#D8D4C8', '#8E8C7E'], 1: ['#FFFFFF', '#DAD6C6', '#97947F'], 2: ['#FFE0C8', '#E4603A', '#A8321E'], 3: ['#FFFFFF', '#B7CDF6', '#7C93CE'], 4: ['#F6CCFF', '#B457D0', '#6E2A8A'], 5: ['#F4DCA8', '#CFA057', '#8A5F2C'], 6: ['#E9DDB8', '#A8966A', '#6B5C3C'], 7: ['#F4FFB0', '#A9BE2E', '#6B7E16'], 8: ['#D9C8FF', '#7A5CC0', '#46307E'], 9: ['#FFFFFF', '#B4C4D8', '#6E8098'], 10: ['#FFF2A0', '#FF9A2E', '#D8401A'], 11: ['#E6F9FF', '#5DB8F0', '#2468C0'], 12: ['#E4FFC2', '#7CC24A', '#3C8A34'], 13: ['#FFFFFF', '#FFE14A', '#D9A21B'], 14: ['#FFE0F0', '#FF6FA8', '#C2306E'], 15: ['#FFFFFF', '#A6E4F4', '#58AFCB'], 16: ['#D8D0FF', '#7A62F0', '#4A34B8'], 17: ['#C9BFD8', '#6A5A78', '#2E2638'], 18: ['#FFFFFF', '#FFB0DC', '#E0689E'] };
const faCol = (A, ty) => FA_COL[A.F.hall === 'normal' ? 1 : ty] || FA_COL[1];
const faBox = (A, x, y, w, h, c) => { A.g.fillStyle = c; A.g.fillRect(A.sx(x), A.sy(y), w * A.k, h * A.k); };
const faOval = (A, x, y, a, b) => { A.g.beginPath(); A.g.ellipse(A.sx(x), A.sy(y), Math.max(0.1, a * A.k), Math.max(0.1, b * A.k), 0, 0, 6.2832); };
const faDisc = (A, x, y, a, b, c) => { A.g.fillStyle = c; faOval(A, x, y, a, b); A.g.fill(); };
const faRing = (A, x, y, a, b, w, c) => { A.g.strokeStyle = c; A.g.lineWidth = w * A.k; faOval(A, x, y, a, b); A.g.stroke(); };

/* small bits that fly about */
// n of them from x, y in the colours of a type; up: how they rise, v: how fast, s: how large
function faPuff(A, x, y, ty, n = 6, up = -14, v = 40, s = 2, C) {
  if (A.calm) n = Math.ceil(n / 3);
  const c = C || faCol(A, ty), heavy = [5, 6, 11].includes(ty);
  for (let i = 0; i < n && A.parts.length < 460; i++) { const a = Math.random() * 6.28, q = v * (0.3 + Math.random() * 0.7) * (n > 1 ? 1 : 0.2); A.parts.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q * 0.7 + up, g: heavy ? 130 : -10, l: 0.35 + Math.random() * 0.35, t: 0, c: c[(Math.random() * c.length) | 0], s: s * (0.6 + Math.random() * 0.8) }); }
}
function faParts(A, dt) {
  for (const p of A.parts) { p.t += dt; if (p.t < 0) continue; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; const q = 1 - p.t / p.l; if (q > 0) { const s = p.s * (0.4 + q * 0.6); faBox(A, p.x - s / 2, p.y - s / 2, s, s, p.c); } }
  A.parts = A.parts.filter((p) => p.t < p.l);
}

/* ---- the shots ---- */
// a bolt from a to b that finds a new way every few frames
function faBolt(A, x0, y0, x1, y1, c, w, t, wild = 9) {
  const g = A.g, n = 8, seed = Math.floor(t * 22), a = Math.atan2(y1 - y0, x1 - x0) + 1.57;
  g.lineJoin = 'miter'; g.lineCap = 'butt';
  for (const [k, col] of [[w * 2.4, c[2]], [w * 1.5, c[1]], [w * 0.6, c[0]]]) { g.strokeStyle = col; g.lineWidth = k * A.k; g.beginPath(); for (let i = 0; i <= n; i++) { const j = i && i < n ? Math.sin((i * 9.7 + seed * 5.3) * 12.9) * wild : 0; g.lineTo(A.sx(x0 + ((x1 - x0) * i) / n + Math.cos(a) * j), A.sy(y0 + ((y1 - y0) * i) / n + Math.sin(a) * j)); } g.stroke(); }
}
// a spike of something that comes out of the ground (or, upside down, from above)
function faSpike(A, x, y, h, w, c) { for (let k = 0; k < h; k += 2) { const q = 1 - k / h, b = Math.max(1, w * q); faBox(A, x - b, y - k - 2, b * 2, 2.2, c[1]); faBox(A, x - b, y - k - 2, b * 0.7, 2.2, c[0]); faBox(A, x + b * 0.45, y - k - 2, b * 0.55, 2.2, c[2]); } }
function faShotDraw(A, s) {
  if (s.t < 0 || s.s === 't') return;
  const { g, F } = A, m = s.m, ty = faTypeOf(F, s.u, m), c = faCol(A, ty), q = Math.min(1, s.t / s.life), big = m.sig ? 1.6 : m.p > 90 ? 1.2 : 1, k = A.k, live = Math.random() < A.pace;
  if (s.s === 'd') { if (live) faPuff(A, s.u.x, s.u.y - 7, ty, 2, 0, 20, 3 * big); return; }
  if (s.s === 'l' || s.s === 'm' || s.s === 'j') {
    const x0 = s.u.x, y0 = s.u.y - 9, x1 = s.x1, y1 = s.y1 - 9;
    if (s.s === 'l') { g.globalAlpha = 1 - q * q; faBolt(A, x0, y0, x1, y1, c, 1.7 * big, s.t); g.globalAlpha = 1; if (live) faPuff(A, x1, y1, ty, 2, 0, 55); return; }
    const head = Math.min(1, s.t / s.at), tail = Math.max(0, (s.t - s.at - 0.16) / 0.18);
    if (s.s === 'm') {
      g.lineCap = 'round';
      for (const [w, col] of [[6.4, c[2]], [4.4, c[1]], [2, c[0]]]) { g.strokeStyle = col; g.lineWidth = w * big * k * (0.78 + Math.sin(A.s * 40) * 0.13); g.beginPath(); g.moveTo(A.sx(x0 + (x1 - x0) * tail), A.sy(y0 + (y1 - y0) * tail)); g.lineTo(A.sx(x0 + (x1 - x0) * head), A.sy(y0 + (y1 - y0) * head)); g.stroke(); }
      if (tail < 0.3) faDisc(A, x0 + (x1 - x0) * 0.04, y0 + (y1 - y0) * 0.04, 4.6 * big, 4.6 * big, c[0]);
      if (head === 1 && live) faPuff(A, x1, y1, ty, 2 * big, 0, 60 * big);
      return;
    }
    for (let i = 0; i < 30; i++) { const a = i / 30; if (a > head || a < tail) continue; const w = (1.5 + a * 5) * big, j = Math.sin(i * 2.4 + A.s * 24) * a * 6 * big; faBox(A, x0 + (x1 - x0) * a - w / 2 + j * 0.6, y0 + (y1 - y0) * a - w / 2 + j, w, w, c[(i + Math.floor(A.s * 20)) % 3]); }
    return;
  }
  if (s.hit) {
    const R = q * s.R, x = s.x, y = s.y;
    if (s.boom) { for (let i = 0; i < 26; i++) { const a = i * 2.4, d = R * (0.3 + ((i * 7) % 10) / 14), w = (13 + (i % 4) * 5) * (1 - q * 0.55); faDisc(A, x + Math.cos(a) * d, y - 8 + Math.sin(a) * d * 0.75 - q * 16, w * 0.6, w * 0.6, q < 0.2 ? '#FFFFFF' : ['#FFF2A0', '#FF9A2E', '#D8401A', '#5A4A48'][Math.min(3, Math.floor(q * 3.2 + (i % 3) * 0.4))]); } return; }
    g.globalAlpha = Math.min(1, (1 - q) * 1.7);
    if (s.s === 'c') {
      // a front that sweeps over everybody it meets
      const dx = Math.cos(s.a), dy = Math.sin(s.a);
      for (let i = 0; i < 54; i++) { const f = R - ((i * 13) % 40) * 0.9, w = ((i * 37) % 78) - 39 + Math.sin(A.s * 9 + i) * 4; if (f < 6) continue; const z = 2 + ((i * 7) % 5) * 0.9 * big; faBox(A, x + dx * f - dy * w - z / 2, y - 8 + dy * f + dx * w - z / 2, z * (ty === 15 ? 1 : 1.4), z, c[i % 3]); }
    } else if (s.s === 'q') { for (let i = 0; i < 38; i++) { const a = (i / 38) * 6.283, j = (i % 3) * 4, z = 4 * big; faBox(A, x + Math.cos(a) * (R - j) - z / 2, y + Math.sin(a) * (R - j) * 0.74 - 4 * Math.sin(q * 3.14) * (1 + (i % 2)), z, z, c[i % 3]); } if (live) faPuff(A, x + (Math.random() - 0.5) * R * 1.6, y + (Math.random() - 0.5) * R, 5, 2, -28, 30); }
    else if (s.s === 'n') { for (let i = 0; i < 5; i++) { const r = R - i * 8; if (r > 2) faRing(A, x, y - 6, r, r * 0.74, (1.6 - i * 0.2) * big, i % 2 ? c[1] : c[0]); } }
    else for (const [d, w, col] of [[0, 6, c[2]], [-4, 5, c[1]], [-7, 2, c[0]]]) faRing(A, x, y, Math.max(1, R + d), Math.max(1, (R + d) * 0.74), w * big, col);
    g.globalAlpha = 1;
    return;
  }
  const x = s.x, y = s.y;
  if (s.s === 'g') { for (let i = 0; i < 9; i++) { const u = s.t * 1.6 - i * 0.07; if (u < 0.3 || u > 1.3) continue; const a = u - 0.3, X = s.v.x + (s.u.x - s.v.x) * a + Math.sin(a * 6 + i) * 7, Y = s.v.y - 9 + (s.u.y - s.v.y) * a - Math.sin(a * 3.14) * 10; faDisc(A, X, Y, 2.8 * big, 2.8 * big, c[1]); faDisc(A, X - 0.6, Y - 0.8, 1.4 * big, 1.4 * big, c[0]); } return; }
  if (s.s === 'y') { const v = s.v; for (let i = 0; i < 3; i++) { const r = Math.max(0, 1 - q * 1.5 + i * 0.22) * 26 * big; if (r > 3 && r < 40) faRing(A, v.x, v.y - 8, r, r * 0.8, 1.8 * big, c[i % 2]); } if (q > 0.36 && live) faPuff(A, v.x, v.y - 8, ty, 2, 0, 60 * big, 2.4); return; }
  if (s.s === 'a') { const v = s.v; for (let i = 0; i < 8; i++) { const u = faWrap(q * 1.4 + i / 8, 1), a = i * 0.785 + A.s * 3; g.globalAlpha = 1 - q; faBox(A, v.x + Math.cos(a) * 13 - 1.5, v.y - 26 + u * 22 + Math.sin(a) * 3, 3, 3, c[i % 3]); } g.globalAlpha = 1; return; }
  if (s.s === 'f') {
    if (ty === 13) { if (s.t > s.at - 0.08) { g.globalAlpha = Math.max(0, 1 - (s.t - s.at) / 0.3); faBolt(A, x + 12, y - 170, x, y - 4, c, 3 * big, s.t, 14); g.globalAlpha = 1; if (live) faPuff(A, x, y - 4, 13, 4, -10, 80); } else faDisc(A, x, y, s.R * 0.7 * (s.t / s.at), s.R * 0.45 * (s.t / s.at), 'rgba(255,225,74,.28)'); return; }
    const n = m.sig ? 8 : 5; for (let i = 0; i < n; i++) { const a = i * 2.4, X = x + Math.cos(a) * (i ? 15 : 0) * big, Y = y - 3 + Math.sin(a) * (i ? 9 : 0) * big, z = Math.max(0, 1 - s.t / (s.at + (i % 3) * 0.06)) * 130, w = (i ? 7.5 : 10) * big; if (s.t > s.at + 0.26) continue; faDisc(A, X, Y + 3, w * 0.7, w * 0.3, 'rgba(12,16,30,.32)'); if (ty === 15) { faBox(A, X - w / 4, Y - w * 1.6 - z, w / 2, w * 1.6, c[1]); faBox(A, X - w / 4, Y - w * 1.6 - z, w / 6, w * 1.6, c[0]); faBox(A, X - w / 8, Y - z, w / 4, w * 0.5, c[2]); } else { faBox(A, X - w / 2, Y - w - z, w, w, c[2]); faBox(A, X - w / 2, Y - w - z, w * 0.78, w * 0.78, c[1]); faBox(A, X - w * 0.4, Y - w * 0.94 - z, w * 0.4, w * 0.24, c[0]); } }
    if (s.t > s.at && s.t < s.at + 0.1 && live) faPuff(A, x, y, ty, 5, -20, 60);
    return;
  }
  if (s.s === 'p') { const n = m.sig ? 9 : 6, u = Math.min(1, Math.max(0, (s.t - s.at + 0.12) / 0.12)) * Math.min(1, (s.life - s.t) / 0.2); if (u <= 0) { if (live) faPuff(A, x + (Math.random() - 0.5) * 26, y + (Math.random() - 0.5) * 14, ty, 1, -16, 20); return; } for (let i = 0; i < n; i++) { const a = i * 2.4, r = i ? 13 * big * (0.6 + (i % 3) * 0.25) : 0; faSpike(A, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6 + 3, (i ? 15 : 26) * big * u, (i ? 3.4 : 5) * big, c); } return; }
  if (s.s === 'v') { g.globalAlpha = Math.min(1, (1 - q) * 3, q * 8); for (let i = 0; i < 46; i++) { const Y = (i / 46) * 42 * big, a = A.s * 13 + i * 0.75, r = (4 + Y * 0.44); faBox(A, x + Math.cos(a) * r - 2, y - Y + Math.sin(a) * r * 0.35, 4.4, 2.2, c[i % 5 === 0 ? 0 : i % 3 ? 1 : 2]); } g.globalAlpha = 1; return; }
  if (s.s === 'u') { g.globalAlpha = Math.min(1, (1 - q) * 2); for (let i = 0; i < 30; i++) { const a = i * 2.4, d = s.R * (0.2 + (i % 6) * 0.15) * (0.6 + q * 0.5); faBox(A, x + Math.cos(a) * d, y - 24 + q * 24 + ((i * 7) % 12) + Math.sin(a) * d * 0.4, 2.4, 2.4, c[i % 3]); } g.globalAlpha = 1; return; }
  // what flies
  const a = s.a || 0;
  if (s.s === 'r') { faBox(A, x - 4, y - 1, 8, 2, c[0]); faBox(A, x - 1, y - 4, 2, 8, c[0]); faBox(A, x - 2.4, y - 2.4, 4.8, 4.8, '#FFE14A'); if (live) faPuff(A, x, y, 13, 1, 0, 10, 1.6); }
  else if (s.s === 'e') { for (let i = -4; i <= 4; i++) faBox(A, x + Math.cos(a + 1.57) * i * 2 * big - Math.cos(a) * i * i * 0.4 - 1.7, y + Math.sin(a + 1.57) * i * 2 * big - Math.sin(a) * i * i * 0.4 - 1.7, 3.4, 3.4, i % 2 ? c[1] : c[0]); }
  else if (s.s === 'k') { const w = 3.4 * big; faBox(A, x - w / 2 - Math.cos(a) * 5, y - w / 2 - Math.sin(a) * 5, w * 0.7, w * 0.7, c[2]); faBox(A, x - w / 2, y - w / 2, w, w, c[1]); faBox(A, x - w / 2, y - w / 2, w * 0.55, w * 0.55, c[0]); if (live && ty === 10) faPuff(A, x, y, ty, 1, -8, 14, 2); }
  else { const r = (m.p > 75 ? 5.6 : 4.2) * big; faDisc(A, x, y, r + 1.3, r + 1.3, c[2]); faDisc(A, x, y, r, r, c[1]); faDisc(A, x - 1, y - 1.3, r * 0.5, r * 0.5, c[0]); if (live) faPuff(A, x, y, ty, 1, 0, 40, 2.4 * big); }
}
// what gathers around somebody whose big move is coming: bits that fly in, a ring that closes, rays at the end
function faCharge(A, u, m, k) {
  const c = faCol(A, faTypeOf(A.F, u, m)), x = u.x, y = u.y - 8 * u.big;
  for (let i = 0; i < 16; i++) { const p = faWrap(A.s * 1.5 + i / 16, 1), a = i * 2.4 + p * 1.5, d = (1 - p) * 40 * u.big, w = 1.5 + p * 3; faBox(A, x + Math.cos(a) * d - w / 2, y + Math.sin(a) * d * 0.8 - w / 2, w, w, c[i % 2]); }
  const r = (1 - k) * 34 + 9; A.g.globalAlpha = 0.4 + k * 0.6; faRing(A, x, y + 7, r * u.big, r * 0.5 * u.big, 1.6, c[0]); A.g.globalAlpha = 1;
}
