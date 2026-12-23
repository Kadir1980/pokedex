/* ---------------- battle sounds ---------------- */
// Recorded instruments (VSCO 2) playing short pieces of our own, and recorded effects (Kenney, lentikula and others), all
// CC0, in snd/; see About and tools/sounds. Nothing is made by the browser.
// They are fetched once while you pick an opponent and kept for offline use like the rest of the app.
const SND = { ctx: null, out: null, buf: {}, loading: null };
const SND_FILES = ['throw', 'whoosh', 'pop', 'sparkle', 'recall', 'down', 'buff', 'heal', 'change', 'hit1', 'hit2', 'hit3', 'hith1', 'hith2', 'hith3', 'boom', 'blast', 'crack', 'thud', 'rock', 'metal', 'slash', 'slime', 'fire', 'water', 'elec', 'ice', 'grass', 'earth', 'wind', 'psychic', 'fairy', 'rain', 'sun', 'sand', 'snow', 'ping', 'ding', 'click', 'toggle', 'start', 'win', 'lose', 'found', 'levelup', 'won', 'badge', 'setoff', 'secret', 'curse', 'ko', 'fell'];
const sndOn = () => store.get('bsound', true) !== false;
function sndCtx() {
  if (SND.ctx) return SND.ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* mixes with your music and follows the silent switch */ }
  try {
    SND.ctx = new AC();
    SND.out = sndChain(SND.ctx);
  } catch (e) { SND.ctx = null; }
  return SND.ctx;
}
// master volume, then a limiter so sounds that play together don't distort
function sndChain(c) {
  const out = c.createGain(), lim = c.createDynamicsCompressor();
  out.gain.value = 1.5;
  lim.threshold.value = -2;
  lim.knee.value = 0;
  lim.ratio.value = 20;
  lim.attack.value = 0.002;
  lim.release.value = 0.15;
  out.connect(lim);
  lim.connect(c.destination);
  return out;
}
function sndLoad() {
  if (!sndOn() || SND.loading) return SND.loading;
  const c = sndCtx();
  if (!c) return null;
  SND.loading = Promise.all(SND_FILES.map((k) => fetch(vq(`snd/${k}.mp3`))
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
    .then((ab) => new Promise((res, rej) => c.decodeAudioData(ab, res, rej)))
    .then((b) => { SND.buf[k] = b; })
    .catch(() => { /* that one stays silent */ })));
  return SND.loading;
}
// call it from a tap: iPhones only play sound after a touch
function sndInit() {
  if (!sndOn()) return;
  const c = sndCtx();
  if (!c) return;
  sndLoad();
  if (c.state !== 'running') c.resume().catch(() => {});
}
// one sound: volume, speed (which also changes the pitch), left or right, delay; a little variation so repeats don't sound copied
function play(key, { gain = 1, rate = 1, pan = 0, delay = 0, vary = 0.03 } = {}) {
  const c = SND.ctx, b = SND.buf[key];
  if (!c || !b) return;
  const s = c.createBufferSource(), g = c.createGain();
  s.buffer = b;
  s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * vary);
  g.gain.value = gain;
  s.connect(g);
  let node = g;
  if (pan && c.createStereoPanner) {
    const p = c.createStereoPanner();
    p.pan.value = pan;
    g.connect(p);
    node = p;
  }
  node.connect(SND.out);
  s.start(c.currentTime + 0.005 + delay);
}
const anyOf = (...k) => k[Math.floor(Math.random() * k.length)];
// how a move of each type sounds when it lands: [sound, speed, volume]
const TYPE_SND = {
  1: ['blast', 1.15, 0.5], 2: ['blast', 0.95, 0.65], 3: ['wind', 1, 0.8], 4: ['slime', 0.9, 0.85], 5: ['earth', 0.95, 0.85], 6: ['rock', 1, 0.8],
  7: ['grass', 1.3, 0.7], 8: ['psychic', 0.7, 0.8], 9: ['metal', 1.05, 0.7], 10: ['fire', 1, 0.85], 11: ['water', 1, 0.85], 12: ['grass', 1, 0.85],
  13: ['elec', 1, 0.8], 14: ['psychic', 0.95, 0.8], 15: ['ice', 1, 0.85], 16: ['fire', 0.72, 0.9], 17: ['earth', 0.75, 0.8], 18: ['fairy', 1.1, 0.8],
};
const STATUS_SND = { par: ['elec', 1.1, 0.5], psn: ['slime', 1, 0.75], tox: ['slime', 0.9, 0.8], brn: ['fire', 1.1, 0.55], slp: ['ding', 0.7, 0.5], frz: ['ice', 1, 0.6] };
const WEATHER_SND = { rain: ['rain', 1], sun: ['sun', 1], sand: ['sand', 1], snow: ['snow', 1], wind: ['sand', 1.15] };
const SFX = {
  tap: () => play('click', { gain: 0.35, vary: 0.05 }),
  toggle: (o) => play('toggle', { gain: 0.4, rate: o.on ? 1.1 : 0.9, vary: 0 }),
  ability: (o) => play('ping', { gain: 0.24, pan: o.pan }),
  throw: (o) => play('throw', { gain: 0.5, pan: o.pan }),
  open: (o) => { play('pop', { gain: 0.6, pan: o.pan }); play('sparkle', { gain: 0.26, pan: o.pan, delay: 0.03, vary: 0 }); },
  recall: (o) => play('recall', { gain: 0.36, pan: o.pan, vary: 0 }),
  swoosh: (o) => play(o.slash ? 'slash' : 'whoosh', { gain: o.slash ? 0.5 : 0.4, rate: o.slash ? 1 : 1.15, pan: o.pan }),
  shot: (o) => play('whoosh', { gain: 0.28, rate: 1.45, pan: o.pan }),
  impact: (o) => {
    const s = TYPE_SND[o.type] || TYPE_SND[1];
    play(s[0], { gain: s[2] * 0.85 * (o.k || 1), rate: s[1], pan: o.pan });
    if (o.big) play('boom', { gain: 0.4, pan: o.pan });
  },
  buff: (o) => play('buff', { gain: 0.32, pan: o.pan, vary: 0 }),
  hit: (o) => {
    if (o.kind === 'weak') { play(anyOf('hit1', 'hit2', 'hit3'), { gain: 0.26, rate: 1.2, pan: o.pan }); return; }
    const heavy = o.kind === 'se' || o.kind === 'crit';
    play(heavy ? anyOf('hith1', 'hith2', 'hith3') : anyOf('hit1', 'hit2', 'hit3'), { gain: heavy ? 0.62 : 0.46, pan: o.pan });
    if (o.kind === 'se') play('boom', { gain: 0.36, pan: o.pan });
    if (o.kind === 'crit') play('crack', { gain: 0.6, pan: o.pan, delay: 0.01 });
  },
  miss: (o) => play('whoosh', { gain: 0.38, rate: 0.95, pan: o.pan }),
  // one of theirs goes down lightly, one of yours does not
  faint: (o) => play(o.pan < 0 ? 'fell' : 'ko', { gain: o.pan < 0 ? 0.5 : 0.48, pan: (o.pan || 0) / 2, vary: 0 }),
  up: (o) => play('buff', { gain: 0.32, pan: o.pan, vary: 0 }),
  down: (o) => play('down', { gain: 0.34, pan: o.pan, vary: 0 }),
  heal: (o) => play('heal', { gain: 0.42, pan: o.pan, vary: 0 }),
  status: (o) => { const s = STATUS_SND[o.s]; if (s) play(s[0], { gain: s[2] * 0.85, rate: s[1], pan: o.pan }); },
  change: (o) => { play('change', { gain: 0.48, pan: o.pan, vary: 0 }); if (o.big) play('boom', { gain: 0.4, pan: o.pan, delay: 1.2 }); },
  weather: (o) => { const w = WEATHER_SND[o.w]; if (w) play(w[0], { gain: 0.36, rate: w[1] }); },
  start: () => play('start', { gain: 0.5, vary: 0 }),
  win: (o) => play(o.wild ? 'won' : 'win', { gain: o.wild ? 0.44 : 0.5, vary: 0 }),
  lose: () => play('lose', { gain: 0.46, vary: 0 }),
  // Battle Frontier: something for you, a new level, a badge, a new floor, a door nobody saw, bad luck
  found: () => play('found', { gain: 0.42, vary: 0 }),
  level: (o) => play('levelup', { gain: 0.42, vary: 0, delay: o.delay || 0 }),
  badge: () => play('badge', { gain: 0.5, vary: 0 }),
  setoff: () => play('setoff', { gain: 0.46, vary: 0 }),
  secret: () => play('secret', { gain: 0.44, vary: 0 }),
  curse: () => play('curse', { gain: 0.5, vary: 0 }),
  hall: (o) => play(o.snd[0], { gain: o.snd[1], pan: o.pan }),
};
function sfx(name, o) {
  if (!sndOn() || !SND.ctx || SND.ctx.state !== 'running' || !SFX[name]) return;
  try { SFX[name](o || {}); } catch (e) { /* sounds are an extra */ }
}
const shownNow = (el) => el.isConnected && el.getClientRects().length > 0 && !el.classList.contains('gone') && !el.classList.contains('behind');
document.addEventListener('visibilitychange', () => {
  if (!SND.ctx) return;
  if (document.hidden) SND.ctx.suspend().catch(() => {});
  else if (sndOn()) SND.ctx.resume().catch(() => {});
});
const SPK_ON = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.5h3l4-3.5v12l-4-3.5H3z" fill="currentColor"/><path d="M13 7a4 4 0 010 6M15.2 5a7 7 0 010 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const SPK_OFF = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.5h3l4-3.5v12l-4-3.5H3z" fill="currentColor"/><path d="M13 7.5l5 5M18 7.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
// sides of the field for left/right sound: the opponent stands on the right
const sidePan = (side) => (String(side).startsWith('p1') ? -0.25 : 0.25);
// moves that slice rather than hit
const SLASHY = /slash|cut|claw|blade|scissor|razor|sword|fury|cross chop/i;
// physical moves of these types get a touch of their element on contact (Fire Punch, Ice Fang, Rock Slide…)
const ELEMENT_TOUCH = new Set([3, 4, 5, 6, 9, 10, 11, 12, 13, 15]);

