/* ---------------- Battle Frontier: indoor rooms in pixels ----------------
   The backdrops of stage.js are drawn as shapes. Here they become pixel pictures of the same grain as the land outside:
   painted at half size and brought down to few colours, with a dither pattern where they fade. On top of that every room
   has something that moves: dust in the light, eyes in the dark, bubbles in the tubes. */
const FR_INDOOR = new Map(), FR_BG_SRC = new Map(), FR_EVENING = { center: '#6664AC' };
function frBgTag(s, air) {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  // in dark mode the bright rooms are seen in the evening
  const k = `${h}.${s.length}${frIsDark() && FR_EVENING[air] ? `.${air}` : ''}`;
  FR_BG_SRC.set(k, s);
  return FR_INDOOR.has(k) ? frIndoorTag(k, air) : `<svg class="frbg" viewBox="0 0 390 900" data-r="${k}" data-air="${air}" aria-hidden="true">${s}</svg>`;
}
const frIndoorTag = (k, air) => `<canvas class="frbg" width="${FR_SW}" height="450" data-r="${k}" data-air="${air}" aria-hidden="true"></canvas>`;
function frIndoorPaint(k, then) {
  const im = new Image();
  im.onload = () => {
    const cv = frCanvas(FR_SW, 450), g = cv.getContext('2d', { willReadFrequently: true });
    try {
      g.drawImage(im, 0, 0, FR_SW, 450);
      const eve = FR_EVENING[k.split('.')[2]];
      if (eve) { g.globalCompositeOperation = 'multiply'; g.fillStyle = eve; g.fillRect(0, 0, FR_SW, 450); g.globalCompositeOperation = 'source-over'; }
      const D = g.getImageData(0, 0, FR_SW, 450), d = D.data, was = new Uint32Array(d.slice().buffer), N = 20;
      // one even colour all around stays as it is; only what fades gets a pattern
      const even = (x, y, i) => { const c = was[i]; return (x < 3 || was[i - 3] === c) && (x > FR_SW - 4 || was[i + 3] === c) && (y < 3 || was[i - 3 * FR_SW] === c) && (y > 446 || was[i + 3 * FR_SW] === c); };
      for (let y = 0, i = 0; y < 450; y++) for (let x = 0; x < FR_SW; x++, i += 4) {
        if (!d[i + 3]) continue;
        if (d[i + 3] > 127) d[i + 3] = 255;
        if (even(x, y, i >> 2)) continue;
        const b = (FR_BAYER[(x & 3) + ((y & 3) << 2)] - 0.47) * N;
        d[i] = Math.round((d[i] + b) / N) * N; d[i + 1] = Math.round((d[i + 1] + b) / N) * N; d[i + 2] = Math.round((d[i + 2] + b) / N) * N;
      }
      g.putImageData(D, 0, 0);
    } catch (e) { return; }
    FR_INDOOR.set(k, cv);
    then();
  };
  im.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${FR_SW}" height="450" viewBox="0 0 390 900" shape-rendering="crispEdges">${FR_BG_SRC.get(k)}</svg>`)}`;
}
// what moves in a room; s: seconds, r(i): a fixed random number for the i-th thing
const FR_ALIVE = (() => {
  const r = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }, wrap = (v, n) => ((v % n) + n) % n;
  // small lights that drift: how many, their colours, speed upwards, how far they sway, and where [x, y, width, height]
  const drift = (n, C, up, sway, [X, Y, W, H], big = 0.8) => (px, s) => { for (let i = 0; i < n; i++) { const f = Math.sin(s * 1.6 + i * 2.3); if (f < -0.35) continue; const x = X + wrap(r(i) * W + Math.sin(s * 0.6 + i) * sway, W), y = Y + wrap(r(i, 1) * H - s * up * (0.6 + r(i, 2)), H), z = r(i, 3) > big ? 2 : 1; px(x, y, C[f > 0.45 ? 0 : 1], z, z); } };
  const stars = (px, s) => {
    for (let i = 0; i < 14; i++) { const x = r(i, 7) * 195, y = r(i, 8) * 150 + 6, f = Math.sin(s * 1.5 + i * 1.9); if (f > 0.3) px(x, y, '#FFFFFF'); if (f > 0.8) { px(x - 1, y, '#AEB8FF', 3); px(x, y - 1, '#AEB8FF', 1, 3); px(x, y, '#FFFFFF'); } }
    const q = wrap(s, 9); // a falling star now and then
    if (q < 0.7) { const k = Math.floor(s / 9), x = 30 + r(k, 4) * 120 + q * 60, y = 14 + r(k, 5) * 40 + q * 34; for (let i = 0; i < 6; i++) px(x - i * 2, y - i * 1.1, i ? '#BFC6FF' : '#FFFFFF', 2, 1); }
  };
  const dust = drift(24, ['#FFF3C4', '#D9B870'], -1.5, 6, [48, 20, 100, 260]), sparks = drift(26, ['#FFB04A', '#E4491A'], 13, 5, [0, 60, 195, 300]), dark = drift(24, ['#FF5C6E', '#8E1230'], 8, 6, [0, 60, 195, 280]), fire = drift(9, ['#F2FF9A', '#8FB84A'], 1.5, 14, [10, 210, 175, 90]);
  return {
    vault: dust,
    books: (px, s) => { drift(18, ['#FFDFA0', '#B98A4A'], -1.2, 7, [0, 30, 195, 220])(px, s); },
    thorns: (px, s) => { for (let i = 0; i < 4; i++) { const k = Math.floor(s / 3.4 + i * 0.7), q = wrap(s / 3.4 + i * 0.7, 1), x = 62 + r(k, i) * 66, y = 128 + r(k, i + 9) * 120; if (q > 0.12 && q < 0.8 && !(q > 0.44 && q < 0.48)) for (const e of [0, 7]) { px(x + e, y, '#FF3B4E', 3, 2); px(x + e + 1, y, '#FFC2B0'); } } },
    spikes: (px, s) => { sparks(px, s); const q = wrap(s * 0.5, 2.6); if (q < 1) { const k = Math.floor(q * 7), x = 2 + k * 32, y = k % 2 ? 236 : 222; px(x, y - 4, '#FFFFFF', 1, 9); px(x - 4, y, '#FFFFFF', 9, 1); } },
    table: (px, s) => { for (let i = 0; i < 6; i++) { const f = Math.sin(s * 1.2 + i * 1.7); if (f > 0.75) { const q = r(i, 2) * 6.28, x = 97 + Math.cos(q) * 93, y = 198 + Math.sin(q) * 74; px(x - 2, y, '#FFF3C4', 5); px(x, y - 2, '#FFF3C4', 1, 5); } } },
    neon: (px, s) => {
      for (const X of [2, 176]) for (let i = 0; i < 15; i++) px(X + (i % 5) * 4, 182 + Math.floor(i / 5) * 6, ['#FF4FA3', '#40E0FF', '#FFD15A', '#7CF58A'][Math.floor(s * 3 + i * 1.7) % 4], 2, 2);
      const q = Math.floor(s * 9) % 24; for (let k = 0; k < 4; k++) { px(wrap(q * 8 + k * 50, 195), 296, '#FF9AD0', 6, 1); px(wrap(195 - q * 8 + k * 50, 195), 316, '#9AF0FF', 6, 1); }
      if (wrap(s, 5.3) < 0.09 || Math.abs(wrap(s, 5.3) - 0.22) < 0.05) px(0, 0, 'rgba(12,4,30,.45)', 195, 120);
    },
    lab: (px, s) => { for (const [X, W] of [[2, 26], [168, 25]]) for (let i = 0; i < 7; i++) { const y = 218 - wrap(r(i, X) * 110 + s * (7 + r(i, 3) * 9), 112), z = r(i, 5) > 0.6 ? 3 : 2, x = X + r(i, 6) * W + Math.sin(s * 2 + i) * 1.5; px(x, y, '#BFFFEF', z, z); px(x, y, '#FFFFFF'); } if (wrap(s, 1.4) < 0.7) px(28, 58, '#A6FFE9', 3, 3); if (wrap(s + 0.6, 1.1) < 0.5) px(138, 83, '#A6FFE9', 3, 3); },
    shadow: dark,
    light: (px, s) => { for (let i = 0; i < 9; i++) { const y = wrap(r(i) * 330 + s * (6 + r(i, 1) * 5), 330), a = Math.sin(s * 1.1 + i * 2), x = r(i, 2) * 195 + a * 10; px(x, y, '#FFFFFF', a > 0 ? 5 : 4, 1); px(x + 1, y + (a > 0 ? -1 : 1), '#FFFFFF', 2, 1); px(x + 1, y + 2, 'rgba(190,140,60,.35)', 3, 1); } },
    night: stars,
    shrine: (px, s) => { stars(px, s); fire(px, s); const f = Math.floor(s * 7) % 3; px(88 - f, 208 - f, 'rgba(255,205,110,.45)', 7 + f * 2, 9 + f * 2); px(90, 210, '#FFE9A8', 3, 5); },
    gold: (px, s) => { drift(34, ['#FFF3C4', '#E0A92E'], -9, 5, [0, 0, 195, 330], 0.6)(px, s); },
    // cameras in the stands, and dust in the light of the lamps
    gym: (px, s) => { for (let i = 0; i < 5; i++) { const k = Math.floor(s * 0.9 + i * 0.37), q = wrap(s * 0.9 + i * 0.37, 1), x = 4 + r(k, i) * 186, y = 166 + r(k, i + 4) * 8; if (q < 0.1) { px(x - 3, y, '#FFFFFF', 7, 1); px(x, y - 3, '#FFFFFF', 1, 7); px(x - 1, y - 1, '#FFFFFF', 3, 3); } } drift(16, ['#FFFFFF', 'rgba(255,255,255,.45)'], -2, 5, [70, 10, 110, 190], 1)(px, s); },
    center: (px, s) => { if (frIsDark()) { for (const R of [30, 26]) for (let j = -R; j <= R; j++) { const a = Math.round(Math.sqrt(R * R - j * j)); px(156 - a, 116 + j, 'rgba(255,190,205,.1)', a * 2, 1); } px(151, 104, '#FFF4F2', 10, 25); px(143, 112, '#FFF4F2', 26, 10); } const q = wrap(s * 26, 60); for (let x = 0; x < 20; x++) { const y = x > 7 && x < 13 ? [0, -4, 3, -1, 0][x - 8] : 0; px(57 + x, 189 + y, q > x && q < x + 34 ? '#1E9E6A' : '#A6E0C6'); } for (let i = 0; i < 6; i++) px(26 + i * 12, 210, Math.floor(s * 3) % 6 === i ? '#FFFFFF' : '#5D6A82', 3, 2); },
  };
})();
// Paints the indoor backdrops of a page that was just drawn, and keeps what is in them moving.
function frIndoorRun(v) {
  const start = (el) => {
    const hall = el.dataset.front || frHallKind(el.dataset.r), im = FR_INDOOR.get(el.dataset.r), g = el.getContext('2d'), live = hall ? (q, s) => frHallDraw(v, hall, q, s, !!el.dataset.front) : FR_ALIVE[el.dataset.air], px = (x, y, c, a = 1, b = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), a, b); };
    const draw = (T) => { g.clearRect(0, 0, el.width, el.height); if (im) g.drawImage(im, 0, 0); if (live && motionOK()) live(px, T / 1000); };
    draw(performance.now());
    if (!live || !motionOK()) return;
    let last = 0;
    const loop = (T) => { if (!el.isConnected) return; requestAnimationFrame(loop); if (document.hidden || T - last < 70) return; last = T; draw(T); };
    requestAnimationFrame(loop);
  };
  v.sc.querySelectorAll('canvas.frbg[data-r], canvas[data-front]').forEach(start);
  if (!motionOK()) frHallStill(v);
  v.sc.querySelectorAll('svg.frbg[data-r]').forEach((el) => frIndoorPaint(el.dataset.r, () => {
    if (!el.isConnected) return;
    el.insertAdjacentHTML('afterend', frIndoorTag(el.dataset.r, el.dataset.air));
    start(el.nextElementSibling);
    el.remove();
  }));
}
