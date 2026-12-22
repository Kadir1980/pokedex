/* ---------------- Battle Frontier: a brush for small pixel pictures ----------------
   What props.js and pics.js paint with. Light always comes from the upper left; T gives a colour its four tones. */
function frBrush(w, h, seed = 1) {
  const cv = frCanvas(w, h), g = cv.getContext('2d'), rnd = frMul32(seed);
  const mix = (a, b, k) => { const A = frRgb(frHex6(a)), B = frRgb(frHex6(b)); return `#${A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join('')}`; };
  const px = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), a, b); };
  const T = (c) => [mix(c, '#120C1E', 0.55), mix(c, '#1A1230', 0.28), frHex6(c), mix(c, '#FFFFFF', 0.34)];
  // a round thing, or any other shape inside(x, y) gives, with x and y from -1 to 1
  const blob = (x, y, a, b, c, inside) => { const t = T(c); for (let j = -b; j <= b; j++) for (let i = -a; i <= a; i++) { if (!inside(i / (a + 0.01), j / (b + 0.01))) continue; const l = -j / b * 0.7 - i / a * 0.45 + (FR_BAYER[((Math.round(x + i)) & 3) + (((Math.round(y + j)) & 3) << 2)] - 0.5) * 0.4; px(x + i, y + j, 1, 1, l > 0.6 ? t[3] : l > -0.35 ? t[2] : t[1]); } };
  const ball = (x, y, a, b, c) => { const t = T(c); for (let j = -b; j <= b; j++) { const s = Math.round(a * Math.sqrt(1 - (j / (b + 0.5)) ** 2)); for (let i = -s; i <= s; i++) { const l = -j / b * 0.7 - i / a * 0.45 + (FR_BAYER[((Math.round(x + i)) & 3) + (((Math.round(y + j)) & 3) << 2)] - 0.5) * 0.4; px(x + i, y + j, 1, 1, l > 0.6 ? t[3] : l > -0.35 ? t[2] : t[1]); } } };
  const poly = (pts, c) => { const ys = pts.map((p) => p[1]); for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; if ((y1 <= y) !== (y2 <= y)) xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)); } xs.sort((p, q) => p - q); for (let i = 0; i + 1 < xs.length; i += 2) px(xs[i], y, Math.max(1, Math.round(xs[i + 1] - xs[i])), 1, c); } };
  const line = (x1, y1, x2, y2, c, t = 1) => { const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1); for (let i = 0; i <= n; i++) px(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, t, t, c); };
  const post = (x, y, a, b, c) => { const t = T(c); px(x, y, a, b, t[2]); px(x, y, Math.max(1, a >> 2), b, t[3]); px(x + a - Math.max(1, a >> 2), y, Math.max(1, a >> 2), b, t[1]); };
  // an arc of dots, in degrees from the right, clockwise
  const arc = (x, y, a, b, from, to, c, t = 1) => { for (let q = from; q <= to; q += 3) px(x + Math.cos(q / 57.3) * a, y + Math.sin(q / 57.3) * b, t, t, c); };
  const seen = () => { const d = g.getImageData(0, 0, w, h).data; return (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 40; };
  const rim = (c = '#1B1626') => { const on = seen(), o = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) o.push([x, y]); o.forEach(([x, y]) => px(x, y, 1, 1, c)); };
  // flat shapes get a light edge above and a dark one below
  const bevel = () => { const on = seen(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { if (!on(x, y - 1) || !on(x - 1, y)) { g.globalAlpha = 0.34; px(x, y, 1, 1, '#FFFFFF'); } else if (!on(x, y + 1) || !on(x + 1, y)) { g.globalAlpha = 0.3; px(x, y, 1, 1, '#120C1E'); } } g.globalAlpha = 1; };
  return { cv, g, rnd, mix, px, T, blob, ball, poly, line, post, arc, rim, bevel };
}
