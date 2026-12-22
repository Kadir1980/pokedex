/* ---------------- Battle Frontier: the sound of a place ----------------
   Wind, waves, rain, birds by day and crickets at night, a humming machine: made by the browser, no files. It is quiet,
   follows the sound switch, fades from one place to the next and stops when you leave the mode. */
const FR_AMB = { key: '', out: null, timer: 0, noise: null };
// steady: [filter, frequency, sharpness, volume, swell per second, how much it swells]; now and then: [sound, average seconds]
const FR_AIR_SND = {
  meadow: [[['lowpass', 320, 0.4, 0.05, 0.11, 0.6]], [['bird', 3.2]]], blossom: [[['lowpass', 340, 0.4, 0.045, 0.09, 0.6]], [['bird', 3.6], ['chime', 7]]],
  autumn: [[['bandpass', 520, 0.6, 0.045, 0.13, 0.8]], [['bird', 9], ['rustle', 4]]], snow: [[['bandpass', 640, 4, 0.075, 0.08, 0.85], ['lowpass', 240, 0.5, 0.04, 0.1, 0.6]], []],
  coast: [[['lowpass', 620, 0.3, 0.1, 0.13, 0.92]], [['gull', 9]]], canyon: [[['bandpass', 300, 2, 0.09, 0.07, 0.8]], [['rustle', 8]]],
  volcano: [[['lowpass', 189, 0.8, 0.21, 0.2, 0.5]], [['crackle', 0.5]]], murk: [[['lowpass', 210, 1.4, 0.09, 0.06, 0.7]], [['frog', 4], ['owl', 12]]], league: [[['bandpass', 420, 2, 0.05, 0.06, 0.8]], [['chime', 4]]],
  rain: [[['highpass', 1700, 0.3, 0.032, 0.2, 0.25], ['lowpass', 480, 0.3, 0.05, 0.1, 0.4]], [['thunder', 17]]], blizzard: [[['bandpass', 760, 3, 0.12, 0.17, 0.75]], []],
  vault: [[['lowpass', 273, 1, 0.056, 0.05, 0.5]], [['drip', 2.6]]], books: [[['lowpass', 378, 0.6, 0.025, 0.05, 0.4]], [['tick', 1]]], thorns: [[['lowpass', 231, 1.6, 0.098, 0.1, 0.8]], [['heart', 1.6]]],
  spikes: [[['lowpass', 210, 1.4, 0.112, 0.13, 0.7]], [['drip', 5]]], table: [[['lowpass', 336, 0.6, 0.025, 0.07, 0.5]], [['tick', 4]]], neon: [[['bandpass', 120, 9, 0.16, 0.5, 0.1]], [['blip', 0.9]]],
  lab: [[['bandpass', 100, 8, 0.13, 0.3, 0.2]], [['bubble', 0.7]]], shadow: [[['lowpass', 200, 2.5, 0.154, 0.12, 0.8], ['bandpass', 900, 5, 0.016, 0.21, 0.95]], [['heart', 2.2]]], light: [[], [['chime', 1.5]]],
  night: [[['lowpass', 240, 0.5, 0.035, 0.08, 0.6]], [['cricket', 0.9]]], shrine: [[['lowpass', 260, 0.5, 0.035, 0.08, 0.6]], [['cricket', 1.1], ['bell', 11]]], gold: [[], [['chime', 1]]],
  gym: [[['bandpass', 520, 0.8, 0.06, 0.23, 0.45], ['bandpass', 1150, 1.2, 0.016, 0.37, 0.6]], []], center: [[['bandpass', 110, 8, 0.06, 0.2, 0.2]], [['beep', 2.3]]], store: [[['bandpass', 118, 9, 0.07, 0.3, 0.15]], []],
};
// one tone that glides from a to b: [start, from Hz, to Hz, length, volume, wave]
function frTones(c, out, list) {
  const now = c.currentTime + 0.02;
  for (const [at, a, b, len, vol, wave = 'sine'] of list) {
    const o = c.createOscillator(), g = c.createGain(), t = now + at;
    o.type = wave;
    o.frequency.setValueAtTime(a, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + len);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, len * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + len + 0.05);
  }
}
function frNoiseHit(c, out, type, f, q, len, vol, rise = 0.01) {
  const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + 0.02;
  s.buffer = FR_AMB.noise; s.loop = true;
  b.type = type; b.frequency.value = f; b.Q.value = q;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + rise); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(b).connect(g).connect(out);
  s.start(t, Math.random()); s.stop(t + len + 0.05);
}
const FR_CALLS = {
  bird: (c, o) => { const f = 2300 + Math.random() * 1500, n = 2 + ((Math.random() * 4) | 0), up = Math.random() < 0.5; frTones(c, o, Array.from({ length: n }, (_, i) => [i * (0.09 + Math.random() * 0.05), f * (up ? 1 : 1.25), f * (up ? 1.3 : 0.95), 0.08, 0.022])); },
  gull: (c, o) => frTones(c, o, [0, 0.42, 0.78].map((t) => [t, 1250, 820, 0.3, 0.016, 'triangle'])),
  owl: (c, o) => frTones(c, o, [[0, 330, 300, 0.28, 0.04], [0.5, 330, 290, 0.5, 0.05]]),
  frog: (c, o) => frTones(c, o, Array.from({ length: 5 }, (_, i) => [i * 0.07, 170, 120, 0.05, 0.03, 'square'])),
  cricket: (c, o) => { const f = 4100 + Math.random() * 500; frTones(c, o, Array.from({ length: 4 }, (_, i) => [i * 0.055, f, f, 0.035, 0.009, 'triangle'])); },
  chime: (c, o) => { const f = [523, 587, 659, 784, 880, 1047][(Math.random() * 6) | 0]; frTones(c, o, [[0, f, f, 2.6, 0.022], [0.01, f * 2.01, f * 2.01, 1.6, 0.009]]); },
  bell: (c, o) => frTones(c, o, [[0, 196, 195, 4.5, 0.06], [0, 392, 391, 3, 0.03], [0, 591, 590, 2, 0.015]]),
  drip: (c, o) => { const f = 900 + Math.random() * 700; frTones(c, o, [[0, f, f * 1.5, 0.07, 0.04], [0.19, f, f * 1.5, 0.06, 0.013], [0.36, f, f * 1.5, 0.05, 0.005]]); },
  bubble: (c, o) => { const f = 260 + Math.random() * 300; frTones(c, o, [[0, f, f * 1.9, 0.09, 0.03]]); },
  blip: (c, o) => { const f = [440, 523, 659, 784, 988][(Math.random() * 5) | 0]; frTones(c, o, [[0, f, f, 0.07, 0.01, 'square'], [0.09, f * 1.25, f * 1.25, 0.09, 0.008, 'square']]); },
  beep: (c, o) => frTones(c, o, [[0, 988, 988, 0.09, 0.012]]),
  tick: (c, o) => frNoiseHit(c, o, 'bandpass', 2600, 9, 0.03, 0.09, 0.002),
  heart: (c, o) => frTones(c, o, [[0, 120, 62, 0.16, 0.1, 'triangle'], [0.24, 108, 56, 0.2, 0.07, 'triangle']]),
  crackle: (c, o) => frNoiseHit(c, o, 'highpass', 1800 + Math.random() * 2000, 1, 0.03, 0.05 + Math.random() * 0.05, 0.002),
  rustle: (c, o) => frNoiseHit(c, o, 'bandpass', 2200, 0.7, 0.9, 0.02, 0.35),
  thunder: (c, o) => { frNoiseHit(c, o, 'lowpass', 260, 0.7, 3.6, 0.3, 0.12); setTimeout(() => { if (FR_AMB.out === o) frNoiseHit(c, o, 'lowpass', 180, 0.7, 2.8, 0.22, 0.4); }, 700); },
};
function frHush(sec = 0.8) {
  const o = FR_AMB.out, c = SND.ctx;
  clearInterval(FR_AMB.timer);
  FR_AMB.key = '';
  FR_AMB.out = null;
  if (!o || !c) return;
  o.gain.cancelScheduledValues(c.currentTime);
  o.gain.setTargetAtTime(0, c.currentTime, sec / 4);
  setTimeout(() => { o.stopAll(); o.disconnect(); }, sec * 1000 + 200);
}
// what a page sounds like: a room by what moves in it, everything else by the land, its weather and the hour
function frAirKey(v) {
  const run = frRun(), room = v.sc.querySelector('.frbg[data-r]');
  if (room) return room.dataset.air || (v.sc.querySelector('.r-mart') ? 'store' : '');
  const M = frMoodNow(run);
  if (['rain', 'blizzard'].includes(M.sky)) return M.sky;
  return ['night', 'dusk'].includes(M.hour) && ['meadow', 'blossom', 'autumn', 'canyon'].includes(M.land) ? 'night' : M.land;
}
// called whenever a page of the mode was drawn
function frAmbience(v) {
  const c = SND.ctx, key = frAirKey(v), low = !!v.sc.querySelector('.frcam');
  FR_AMB.want = v;
  if (!sndOn() || !c || c.state !== 'running') { if (FR_AMB.out) frHush(0.3); return; }
  const vol = low ? 1 : 2.3; // quieter while you fight
  if (key === FR_AMB.key && FR_AMB.out) { FR_AMB.out.gain.setTargetAtTime(vol, c.currentTime, 0.3); return; }
  frHush();
  const conf = FR_AIR_SND[key];
  if (!conf) return;
  if (!FR_AMB.noise) { const b = FR_AMB.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const out = c.createGain(), all = [];
  out.gain.value = 0;
  out.connect(SND.out);
  for (const [type, f, q, g0, rate, deep] of conf[0]) {
    const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), o = c.createOscillator(), k = c.createGain();
    s.buffer = FR_AMB.noise; s.loop = true;
    b.type = type; b.frequency.value = f; b.Q.value = q;
    g.gain.value = g0 * (1 - deep / 2);
    o.frequency.value = rate; k.gain.value = (g0 * deep) / 2;
    o.connect(k).connect(g.gain);
    s.connect(b).connect(g).connect(out);
    s.start(0, Math.random() * 2); o.start();
    all.push(s, o);
  }
  out.stopAll = () => all.forEach((x) => { try { x.stop(); } catch (e) { /* already silent */ } });
  out.gain.setTargetAtTime(vol, c.currentTime, 0.5);
  Object.assign(FR_AMB, { key, out });
  let last = 0;
  FR_AMB.timer = setInterval(() => {
    const w = FR_AMB.want;
    if (!sndOn() || !w || !w.el.isConnected || !shownNow(w.el) || !w.sc.querySelector('.frstage, .frcam')) return frHush();
    if (document.hidden || c.state !== 'running') return;
    // a clock and a heart keep time, everything else comes when it likes
    for (const [k, sec] of conf[1]) { const even = k === 'tick' && sec === 1 || k === 'heart' || k === 'beep'; if (even ? Math.floor(c.currentTime / sec) !== Math.floor(last / sec) : Math.random() < 0.25 / sec) FR_CALLS[k](c, out); }
    last = c.currentTime;
  }, 250);
}
// the first tap wakes the sound up; the place you are in starts to be heard then
function frWake(v) {
  if (v.state.woke) return;
  v.state.woke = 1;
  v.el.addEventListener('click', () => { if (!sndOn() || FR_AMB.out) return; sndInit(); const c = SND.ctx; if (c) (c.state === 'running' ? Promise.resolve() : c.resume()).then(() => { if (v.el.isConnected && v.sc.querySelector('.frstage')) frAmbience(v); }).catch(() => {}); });
}
