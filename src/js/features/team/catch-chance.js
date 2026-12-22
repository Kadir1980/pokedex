/* catch chance per ball, from the catch rate, HP left and status (Generation 3+ formula; 1-2 approximated) */
const BALLS = [
  ['poke', () => 1, 1], ['great', () => 1.5, 1], ['ultra', () => 2, 1],
  ['net', (c) => (c.types.includes(11) || c.types.includes(7) ? (G.gen >= 7 ? 3.5 : 3) : 0), 3, 'netCond'],
  ['nest', (c) => ((G.gen >= 5 ? 41 : 40) - c.lv) / 10, 3, 'nestCond'],
  ['quick', () => (G.gen >= 5 ? 5 : 4), 4, 'quickCond'],
  ['dusk', () => (G.gen >= 7 ? 3 : 3.5), 4, 'duskCond'],
  ['timer', () => 4, 3, 'timerCond'],
];
function catchP(rate, hpMax, hpCur, ball, status, gen = G.gen) {
  const a = Math.floor(((3 * hpMax - 2 * hpCur) * rate * ball) / (3 * hpMax)) * status;
  if (a >= 255) return 1;
  if (a <= 0) return 0;
  const b = gen >= 5 ? 65536 / Math.pow(255 / a, 3 / 16) : 1048560 / Math.sqrt(Math.sqrt(16711680 / a));
  return Math.min(1, Math.pow(b / 65536, 4));
}
function openCatch(m) {
  const sp = SP[m.sid], es = GD.byPid.get(m.pid) || [], lvs = es.map((e) => e[4]).filter((x) => x != null).sort((a, b) => a - b);
  const c = { lv: lvs.length ? lvs[Math.floor(lvs.length / 2)] : 20, hp: 'full', st: 'none', types: typesOf(m) };
  const body = () => {
    const hpMax = lvStats(m, c.lv).hp, hpCur = { full: hpMax, half: Math.ceil(hpMax / 2), red: Math.max(1, Math.floor(hpMax * 0.15)), one: 1 }[c.hp];
    const status = { none: 1, sleep: G.gen >= 5 ? 2.5 : 2, par: 1.5 }[c.st];
    const rows = BALLS.filter(([, f, gen]) => G.gen >= gen && f(c) > 1 || gen === 1).filter(([k, f, gen]) => gen === 1 || f(c) > 1).map(([k, f, , cond]) => {
      const p = catchP(sp.capture, hpMax, hpCur, Math.max(1, f(c)), status), n = p >= 1 ? 1 : p > 0 ? Math.ceil(Math.log(0.1) / Math.log(1 - p)) : 0;
      return `<div class="calcrow"><span class="grow"><b>${esc(t('ball_' + k))}</b><small>${cond ? esc(t(cond)) + ' · ' : ''}${esc(p >= 1 ? t('sureCatch') : n ? t('ballsFor90', n) : '—')}</small></span><b class="calcpct${p >= 0.5 ? ' ko' : ''}">${p >= 1 ? '100' : pctN(p * 100)} %</b></div>`;
    }).join('');
    const seg = (key, opts) => `<div class="seg" style="margin-top:8px" role="group">${opts.map(([k, l]) => `<button data-c="${key}" data-v="${k}" class="${c[key] === k ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
    return `<div class="calcvs" style="grid-template-columns:auto 1fr;text-align:left"><div>${spr(m.pid, 56)}</div><div style="align-items:flex-start"><b>${esc(monName(m.pid))}</b><small>${esc(t('catchRate'))} ${sp.capture}</small></div></div>
    <div class="pad"><div class="lrow lvline"><span class="grow">${esc(t('level'))}</span><button class="stepper" data-c="lv" data-v="-1" aria-label="−">−</button><b class="lvval">${c.lv}</b><button class="stepper" data-c="lv" data-v="1" aria-label="+">+</button></div>
    ${seg('hp', [['full', t('hpFull')], ['half', t('hpHalf')], ['red', t('hpRed')], ['one', t('hp1')]])}
    ${seg('st', [['none', t('stNone')], ['sleep', t('stSleep')], ['par', t('stPar')]])}</div>
    <h3 class="sh">${esc(t('perBall'))}</h3><div class="card">${rows}</div><p class="note">${esc(t('catchNote'))}</p>`;
  };
  openSheet(t('catchTitle'), body(), (e) => {
    const btn = e.target.closest('[data-c]');
    if (!btn) return;
    if (btn.dataset.c === 'lv') c.lv = clampN(c.lv + +btn.dataset.v, 1, 100);
    else c[btn.dataset.c] = btn.dataset.v;
    $('#sheetBody').innerHTML = body();
  });
}
const pctN = (x) => (x < 1 ? x.toFixed(1) : Math.round(x)).toLocaleString(locale());

