/* ---------------- small renderers ---------------- */
function apos(i, per, cols) {
  const s = Math.floor(i / per), n = i % per;
  const rows = Math.ceil(Math.min(per, NMON - s * per) / cols);
  const c = n % cols, r = Math.floor(n / cols);
  return [s, ((c * 100) / (cols - 1)).toFixed(3), rows > 1 ? ((r * 100) / (rows - 1)).toFixed(3) : '0'];
}
/* "game sprites": each Generation 1-5 game's own sprites, one sheet per game (data/era.json, img/era-<game>.webp) */
let ERA = null, ERA_P = null, ERA_POS = null;
const eraOn = () => !!store.get('eraSprites', false);
function eraLoad() {
  if (ERA || ERA_P) return ERA_P;
  ERA_P = getJSON(vq('data/era.json')).then((d) => {
    ERA = d;
    let css = '';
    for (const [g, e] of Object.entries(d)) if (Array.isArray(e)) css += `.spr.era.eg-${g}{background-image:url(${vq(`img/era-${g}.webp`)});background-size:${e[1] * 100}% ${e[2] * 100}%}`;
    const st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
    rerenderAll();
  }, () => { ERA_P = null; });
  return ERA_P;
}
function eraPos(pid) {
  if (!ERA || !eraOn()) return null;
  const gid = typeof ERA[G.id] === 'string' ? ERA[G.id] : G.id, e = ERA[gid];
  if (!Array.isArray(e)) return null;
  if (!ERA_POS || ERA_POS.gid !== gid) { ERA_POS = new Map(e[3].map((p, i) => [p, i])); ERA_POS.gid = gid; }
  const i = ERA_POS.get(pid);
  if (i == null) return null;
  const [, cols, rows] = e;
  return [gid, (((i % cols) * 100) / (cols - 1)).toFixed(3), rows > 1 ? ((Math.floor(i / cols) * 100) / (rows - 1)).toFixed(3) : 0];
}
function spr(pid, size = 54, shiny = false) {
  const ep = !shiny && eraPos(pid);
  if (ep) return `<i class="spr era px eg-${ep[0]}" style="width:${size}px;height:${size}px;background-position:${ep[1]}% ${ep[2]}%" aria-hidden="true"></i>`;
  const m = MON.get(pid) || MON.get(1);
  const [s, x, y] = apos(m.idx, SPP, SPC);
  return `<i class="spr s${s}${m.px ? ' px' : ''}${shiny ? ' shy' : ''}" style="width:${size}px;height:${size}px;background-position:${x}% ${y}%" aria-hidden="true"></i>`;
}
function art(pid, shiny = false) {
  const m = MON.get(pid);
  const [s, x, y] = apos(m.idx, ARP, ARC);
  return `<i class="art a${s}${shiny ? ' shy' : ''}" style="background-position:${x}% ${y}%" role="img" aria-label="${esc(monName(pid) + (shiny ? ' · ' + t('shinyWord') : ''))}"></i>`;
}
const shinyArt = () => !!store.get('shinyArt', false);
// cries from the PokéAPI cries collection: the old 8-bit cry in Generation 1-5 games, today's cry elsewhere (now: always)
let CRY = null;
function playCry(pid, now) {
  const m = MON.get(pid), base = SP[m.sid].forms[0], old = !now && G.gen <= 5 && G.id !== CHAMP;
  const urls = [...(old ? [`snd/cryo/${pid}.mp3`, `snd/cryo/${base}.mp3`] : []), `snd/cry/${pid}.mp3`, `snd/cry/${base}.mp3`].filter((u, i, a) => a.indexOf(u) === i);
  if (CRY) { try { CRY.pause(); } catch (e) { /* already stopped */ } }
  const at = (i) => {
    if (i >= urls.length) { toast(t('noCry')); return; }
    const a = new Audio(vq(urls[i]));
    a.addEventListener('error', () => { if (CRY === a) at(i + 1); }, { once: true });
    CRY = a;
    a.play().catch(() => { /* the error handler moves on */ });
  };
  at(0);
}
const tvars = (tid) => `--tb:${TB[tid] || TB[0]};--tx:${TX[tid] || '#fff'};--tc:${TCOL[tid] || TCOL[0]}`;
const pill = (tid, cls = '') => `<span class="tp ${cls}" style="${tvars(tid)}">${esc(tname(tid))}</span>`;
const pills = (ts, cls = '') => `<span class="tps">${ts.map((x) => pill(x, cls)).join('')}</span>`;
const cat = (c) => ICON.cat[c] || '';
// one short line under a section; the full explanation opens in a sheet
const noteI = (short, full) => `<p class="note ni"><span>${esc(short)}</span><button class="ibtn" data-info="${esc(full)}" aria-label="${esc(t('moreInfo'))}">${ICON.info}</button></p>`;
const dots = (g) => `<span class="dots">${g.vers.map((v) => `<i style="--vc:${v[2]}"></i>`).join('')}</span>`;
const gamePill = () => `<button class="gp" data-act="game" aria-label="${esc(t('changeGame', gameName(G)))}">${dots(G)}${esc(gameShort(G))}${ICON.down}</button>`;
function verBadge(mask) {
  const vs = G.vers;
  if (vs.length < 2 || !mask || mask === (1 << vs.length) - 1) return '';
  return vs.filter((v, i) => mask & (1 << i)).map((v) => `<span class="vb" style="--vc:${v[2]}">${esc(verName(v))}</span>`).join('');
}
const multTxt = (x) => (x === 0.25 ? '¼×' : x === 0.5 ? '½×' : x + '×');
function dexNum(sid) {
  for (const d of G.dex) {
    const hit = (C.dex[d[0]] || []).find((r) => r[1] === sid);
    if (hit) return [dexName(d), hit[0]];
  }
  return null;
}
// grey placeholder rows in the shape of a list while it loads; label is read out by screen readers
const skeleton = (n, label) => `<h3 class="sh" aria-hidden="true">&nbsp;</h3><div class="card skel" role="status" aria-label="${esc(label || t('loading'))}">${'<div class="lrow"><i class="sk-ic"></i><span class="grow"><i class="sk-l"></i><i class="sk-s"></i></span></div>'.repeat(n)}</div>`;
let toastT;
function toast(msg, ms = 1800) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastT);
  if (ms) toastT = setTimeout(() => el.classList.remove('on'), ms);
}
const kb = (n) => (n > 1048576 ? num1(n / 1048576) + ' MB' : Math.round(n / 1024) + ' KB');

