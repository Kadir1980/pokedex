/* ---------------- Battle Frontier: the trophy room ----------------
   A cup for every region on top, below it everything that can be opened (unlocks.js), on boards along the wall. What
   is still locked is a dark shape. At the very bottom hang the teams of the Hall of Fame. */
// the picture of one of them, about px high
function frLockPic(x, px = 60) {
  if (x.k === 'p') return art(FR_PARTNERS[x.id].pid);
  if (x.k === 'm') return `<img src="${frPropPic(x.id)}" alt="" style="width:${Math.round(px * 1.28)}px">`;
  return `<i class="frpic" style="background-image:url(${frPic(x.k === 'c' ? `c-${x.id}` : x.id)});width:${px}px;height:${px}px"></i>`;
}
const frLockName = (x) => (x.k === 'p' ? monName(FR_PARTNERS[x.id].pid) : x.k === 'm' ? t('frLockN')[x.id] : x.k === 'b' ? t('frPwr')[x.id][0] : t('frCharmN')[x.id]);
const frLockSays = (x) => (x.k === 'b' ? t('frPwr')[x.id][1] : x.k === 'c' ? t('frCharm')[x.id] : x.k === 'p' ? t('frLockS')[x.id] : t('frMeets')[x.id](frMeetWho(x.id)));
// somebody it happened to, for its sentence
const frMeetWho = (id) => monName(FR_MEETS[id][1].find((pid) => MON.has(pid)) || 25);
const FR_PROP_PICS = new Map();
function frPropPic(id) {
  if (!FR_PROP_PICS.has(id)) FR_PROP_PICS.set(id, frProp(id, FR_LANDS.meadow, 5).toDataURL());
  return FR_PROP_PICS.get(id);
}
// the wall: dark panels, brass lamps, a carpet
function frTrophyWall() {
  if (!FR_INDOOR.has('trophy')) {
    const w = FR_SW, h = 450, cv = frCanvas(w, h), g = cv.getContext('2d'), D = g.createImageData(w, h), d = D.data, C = {}, rgb = (c) => C[c] || (C[c] = frRgb(frHex6(c)));
    const ramp = (cs, k, x, y) => cs[Math.max(0, Math.min(cs.length - 1, Math.floor(k * (cs.length - 1) + FR_BAYER[(x & 3) + ((y & 3) << 2)])))];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const lamp = [32, 97, 162].reduce((a, lx) => Math.max(a, 1 - Math.hypot((x - lx) / 62, (y - 150) / 250)), 0), p = ((x + 1) % 39), q = (x + ((y / 13) | 0) * 7) % 13;
      let c = p < 1 ? '#160E1C' : p < 3 ? '#4B3140' : ramp(['#23182C', '#33222F', '#4A3038', '#69463F', '#8F664B', '#B88A58'], 0.1 + Math.max(0, lamp) * 0.8 + (q === 6 && y % 13 === 6 ? 0.12 : 0), x, y);
      if (y > 418) c = y < 421 ? '#D9A441' : ramp(['#4A1622', '#6B2030', '#8A2C3C'], 0.4 + ((x + y) % 6 < 3 ? 0.15 : 0), x, y);
      const i = (y * w + x) * 4, k = rgb(c); d[i] = k[0]; d[i + 1] = k[1]; d[i + 2] = k[2]; d[i + 3] = 255;
    }
    g.putImageData(D, 0, 0);
    FR_INDOOR.set('trophy', cv);
  }
  return frIndoorTag('trophy', '');
}
function frTrophyView(v) {
  const st = v.state, meta = frMeta(), open = meta.open || [], fresh = st.fresh || (st.fresh = meta.fresh || []), on = FR_LOCKS.find((x) => x.id === st.tro), cup = st.tro && FR_REGIONS.find((r) => r.k === st.tro);
  if (meta.fresh && meta.fresh.length) { meta.fresh = []; store.set('fr.meta', meta); }
  const best = (k) => Math.max(-1, ...(meta.clear[k] || []));
  const it = (x) => `<button class="frtro k-${x.k}${open.includes(x.id) ? '' : ' shut'}${x.id === st.tro ? ' on' : ''}${fresh.includes(x.id) ? ' new' : ''}" data-act="frtro" data-id="${x.id}" data-haptic aria-label="${esc(open.includes(x.id) ? frLockName(x) : `${t('frLockK')[x.k]}: ???`)}"><span>${frLockPic(x)}</span></button>`;
  const shelf = (l) => `<div class="frtroh n${l.length}">${l.map(it).join('')}</div>`, of = (k) => FR_LOCKS.filter((x) => x.k === k);
  const said = on ? (open.includes(on.id) ? [frLockName(on), frLockSays(on)] : ['???', t('frLockH')[on.id]]) : cup ? [frRegName(cup), best(cup.k) >= 0 ? frRankName(best(cup.k)) : t('frCupNo')] : ['', t('frLockHi')];
  frStage(v, null, {
    bg: frTrophyWall(), dark: true, cls: 'troph', t: t('frTroph'), s: `${open.length}/${FR_LOCKS.length}`, back: 'frtrox',
    in: `<div class="frtroh cups">${FR_REGIONS.map((r) => { const b = best(r.k); return `<button class="frcup${b < 0 ? ' shut' : ''}${r.k === st.tro ? ' on' : ''}" data-act="frtro" data-id="${r.k}" aria-label="${esc(frRegName(r))}"><span><i class="frpic" style="background-image:url(${frPic(`cup${Math.max(0, b)}`)})"></i></span></button>`; }).join('')}</div>
      ${shelf(of('p').slice(0, 4))}${shelf(of('p').slice(4))}${shelf(of('m').slice(0, 3))}${shelf(of('m').slice(3))}${shelf(of('b').slice(0, 5))}${shelf([...of('b').slice(5), ...of('c')])}
      ${meta.hof.length ? `<div class="frhofl"><h3>${esc(t('frHof'))}</h3>${meta.hof.map((e) => `<div class="frhofr"><b>${esc(frRegName(frRegion(e.r)))}, ${esc(frRankName(e.rank))}</b><small>${esc(new Date(e.d).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }))}</small><span>${e.team.map(([pid, , sh]) => spr(pid, 50, !!sh)).join('')}</span></div>`).join('')}</div>` : ''}`,
    low: `<div class="frtrot" aria-live="polite">${said[0] ? `<b>${esc(said[0])}</b>` : ''}<span>${esc(said[1])}</span></div>`, exit: ['frtrox', t('back')],
  });
  Object.assign(v.acts, {
    frtrox: () => { st.trophies = 0; st.tro = ''; st.fresh = null; sfx('tap'); frShow(v); },
    frtro: (b) => {
      const id = b.dataset.id, top = v.sc.querySelector('.frin').scrollTop;
      st.tro = st.tro === id ? '' : id;
      sfx(open.includes(id) ? 'tap' : 'miss', { pan: 0 });
      renderInPlace(v);
      v.sc.querySelector('.frin').scrollTop = top;
      const el = v.sc.querySelector(`[data-id="${id}"].on span`);
      if (motionOK() && el) el.animate([{ translate: '0 0' }, { translate: '0 -10px', easing: 'ease-in' }, { translate: '0 0' }], { duration: 260, easing: 'ease-out' });
    },
  });
}
// what a run has opened, at its end: the dark shapes light up one after the other
const frReveal = (ids) => (ids && ids.length ? `<div class="frnews2">${ids.slice(-4).map((id, i) => { const x = FR_LOCKS.find((q) => q.id === id); return x ? `<span class="frnew2 k-${x.k}" style="--i:${i}"><i>${frLockPic(x, 58)}</i><b>${esc(frLockName(x))}</b></span>` : ''; }).join('')}</div>` : '');
// in the middle of a run a line says so, where all such messages go
function frTell(v, run) {
  if (!run || !run.tell || !run.tell.length) return;
  const l = run.tell;
  run.tell = [];
  store.set('fr.run', run);
  if (['over', 'won'].includes(run.phase)) return;
  l.forEach((id) => { const x = FR_LOCKS.find((q) => q.id === id); if (x) frPickup(v, frLockName(x), t('frNewT')); });
}
