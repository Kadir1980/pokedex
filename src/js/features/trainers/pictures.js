/* ---------------- trainer pictures ---------------- */
// in-game sprites of Generations 1-5 from the Smogon sprite repository; trainers without one show their ace Pokémon
let TPICS = null, TPICS_P = null;
function ensureTrainerPics() {
  if (!TPICS_P) {
    TPICS_P = getJSON(vq('data/trainers.json')).then((d) => {
      const st = document.createElement('style');
      st.textContent = `.tpic,.tfull{background-image:url(${vq('img/trainers.webp')})}`;
      document.head.appendChild(st);
      TPICS = d;
    }).catch((e) => { TPICS_P = null; throw e; });
  }
  return TPICS_P;
}
function needTrainerPics(v) {
  if (TPICS || v.tpWait) return;
  v.tpWait = true;
  ensureTrainerPics().then(() => { if (v.el.isConnected) { const y = v.sc.scrollTop; v.render(); v.sc.scrollTop = y; } }).catch(() => { /* letters stay */ }).finally(() => { v.tpWait = false; });
}
function picIndex(b, starter) {
  const g = TPICS && TPICS.g[b.g || G.id], list = g && g[b.n];
  if (!list || !list.length) return -1;
  if (list.length === 3) { const k = ['grass', 'fire', 'water'].indexOf(starter || store.get('starter.' + (b.g || G.id), 'grass')); return list[k >= 0 ? k : 0]; }
  return list[0];
}
const picCell = (i) => [(i % TPICS.cols) * TPICS.cell, Math.floor(i / TPICS.cols) * TPICS.cell];
// square tile with the trainer's head and shoulders
function trainerAv(b, size, team, starter) {
  const i = picIndex(b, starter);
  const cls = `tav${b.t ? '' : ' plain'}`, style = `width:${size}px;height:${size}px;${b.t ? tvars(b.t) : ''}`;
  if (i < 0) {
    const tm = team || bossTeam(b, starter);
    const ace = tm.length ? tm.reduce((a, p) => (p[1] >= a[1] ? p : a), tm[0]) : null;
    return `<span class="${cls}" style="${style}" aria-hidden="true">${ace ? spr(ace[0], size) : ''}</span>`;
  }
  const [x, y, w, h] = TPICS.s[i], [cx, cy] = picCell(i);
  const side = Math.min(TPICS.cell, h, Math.max(w, Math.round(h * 0.56)));
  const k = size / side, ox = cx + x + w / 2 - side / 2, oy = cy + y;
  return `<span class="${cls}" style="${style}" aria-hidden="true"><i class="tpic" style="background-size:${(TPICS.w * k).toFixed(1)}px ${(TPICS.h * k).toFixed(1)}px;background-position:${(-ox * k).toFixed(1)}px ${(-oy * k).toFixed(1)}px"></i></span>`;
}
function trainerFull(b, starter) {
  const i = picIndex(b, starter);
  if (i < 0) return '';
  const [x, y, w, h] = TPICS.s[i], [cx, cy] = picCell(i), k = h <= 64 ? 2 : 1.5;
  return `<i class="tfull" style="width:${w * k}px;height:${h * k}px;background-size:${TPICS.w * k}px ${TPICS.h * k}px;background-position:${-(cx + x) * k}px ${-(cy + y) * k}px" aria-hidden="true"></i>`;
}

