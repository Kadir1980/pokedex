/* ---------------- Battle Frontier: doors ----------------
   What happens between the map and a room, in big pixels like on a Game Boy: the picture closes around you when you walk
   into a house and opens around you when you come out; whoever wants to fight makes the screen flash and stripes run in. */
const FR_FIGHTS = ['wild', 'trainer', 'elite', 'alpha', 'boss'];
const frDoorKind = (k) => (FR_FIGHTS.includes(k) ? 'fight' : 'iris');
// where a room of the map is, in parts of the screen: the one you are in, or i
function frDoorAt(v, i) {
  const run = frRun(), el = run && run.map && v.sc.querySelector(`.frnode[data-i="${i == null ? run.map.at : i}"]`), a = v.el.getBoundingClientRect();
  if (!el || !a.width) return [0.5, 0.5];
  const b = el.getBoundingClientRect();
  return [(b.left + b.width / 2 - a.left) / a.width, Math.max(0.1, Math.min(0.9, (b.top + b.height * 0.7 - a.top) / a.height))];
}
// covers (dir 1) or uncovers (dir -1) the screen; done when it is, or shortly after its time when the page is not drawn
function frDoor2(v, kind, dir, [ax, ay]) {
  v.el.querySelectorAll('.frdoor').forEach((x) => x.remove());
  const cv = document.createElement('canvas'), w = 96, h = Math.max(1, Math.round((w * v.el.offsetHeight) / Math.max(1, v.el.offsetWidth))), g = cv.getContext('2d'), C = '#0B0A14', flash = kind === 'fight' && dir > 0 ? 210 : 0, ms = kind === 'fight' ? (dir > 0 ? 260 : 240) : dir > 0 ? 260 : 360;
  cv.className = `frdoor${dir > 0 ? ' shut' : ''}`;
  cv.width = w;
  cv.height = h;
  cv.setAttribute('aria-hidden', 'true');
  const X = ax * w, Y = ay * h, far = Math.hypot(Math.max(X, w - X), Math.max(Y, h - Y)) + 2;
  const draw = (T) => {
    g.clearRect(0, 0, w, h);
    if (T < flash) { if (T % 105 < 58) { g.fillStyle = 'rgba(255,255,255,.42)'; g.fillRect(0, 0, w, h); } return; }
    const u = Math.min(1, (T - flash) / ms), k = dir > 0 ? u : 1 - u;
    g.fillStyle = C;
    if (kind === 'fight') {
      const n = 9, b = Math.ceil(h / n);
      for (let i = 0; i < n; i++) for (let y = 0; y < b; y++) { const e = Math.round((k * 1.35 - Math.abs(y - b / 2) / b * 0.5) * w); if (e > 0) g.fillRect(i % 2 ? w - e : 0, i * b + y, e, 1); }
    } else {
      const r = far * (1 - k) ** 1.4;
      for (let y = 0; y < h; y++) { const d = y + 0.5 - Y, s = Math.abs(d) < r ? Math.round(Math.sqrt(r * r - d * d)) : 0; if (!s) g.fillRect(0, y, w, 1); else { g.fillRect(0, y, Math.max(0, Math.round(X) - s), 1); g.fillRect(Math.round(X) + s, y, w, 1); } }
    }
  };
  draw(0);
  v.el.appendChild(cv);
  return new Promise((ok) => {
    const t0 = performance.now(), end = flash + ms;
    let over = false;
    const stop = () => { if (over) return; over = true; if (dir < 0) cv.remove(); else draw(end); ok(); };
    const step = (T) => { if (over) return; if (T - t0 >= end) return stop(); draw(Math.max(0, T - t0)); requestAnimationFrame(step); };
    requestAnimationFrame(step);
    setTimeout(stop, end + 140);
  });
}
// closes the map before the next page is drawn; frShow opens it again
async function frClose(v, kind, i) {
  if (!motionOK()) return;
  sfx(kind === 'fight' ? 'throw' : 'tap', { pan: 0 });
  await frDoor2(v, kind, 1, frDoorAt(v, i));
  v.state.door = kind;
}
