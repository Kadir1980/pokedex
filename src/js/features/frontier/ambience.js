/* ---------------- Battle Frontier: the sound of a place ----------------
   Field recordings (snd/air, see About): birds, crickets, waves, wind, rain, a fire, a stream, people talking. Quiet, a
   place at a time; it follows the sound switch, fades from one place to the next and stops when you leave the mode. */
const FR_AMB = { key: '', out: null, timer: 0, buf: new Map() };
// place: [recording, volume, speed (slower is also deeper)]; what is not here is silent
const FR_AIR_SND = {
  meadow: [['birds', 1, 1]], blossom: [['birds', 0.9, 1.04]], autumn: [['wind', 0.5, 0.9], ['birds', 0.35, 0.94]], snow: [['wind', 0.9, 1]], coast: [['waves', 1, 1]], canyon: [['wind', 0.7, 0.8]],
  volcano: [['fire', 0.9, 0.85], ['wind', 0.4, 0.6]], murk: [['night', 0.5, 0.86], ['wind', 0.3, 0.6]], league: [['wind', 0.6, 0.9]], rain: [['rain', 1, 1]], blizzard: [['wind', 1.3, 1.12]], night: [['night', 0.7, 1]], stream: [['stream', 0.8, 1]],
  vault: [['wind', 0.4, 0.55]], thorns: [['wind', 0.6, 0.5]], spikes: [['wind', 0.6, 0.6]], shadow: [['wind', 0.6, 0.45]], shrine: [['night', 0.5, 1]], table: [['people', 0.4, 0.95]], neon: [['people', 0.6, 1]], store: [['people', 0.5, 1]], center: [['people', 0.22, 1]], gym: [['people', 0.8, 0.82]],
  'hall-champ': [['people', 0.9, 1]], 'hall-normal': [['people', 0.45, 1]], 'hall-fighting': [['people', 1, 1.06]], 'hall-flying': [['wind', 1.1, 1.1]], 'hall-poison': [['stream', 0.6, 0.6]], 'hall-ground': [['wind', 0.5, 0.75]],
  'hall-rock': [['wind', 1, 0.7]], 'hall-bug': [['night', 0.8, 1.2], ['birds', 0.25, 0.9]], 'hall-ghost': [['wind', 0.6, 0.45]], 'hall-steel': [['wind', 0.35, 0.4]], 'hall-fire': [['fire', 1.1, 0.8]], 'hall-water': [['stream', 0.6, 0.95], ['waves', 0.4, 1.1]],
  'hall-grass': [['birds', 1, 1]], 'hall-electric': [['fire', 0.4, 1.7]], 'hall-psychic': [['wind', 0.5, 0.5]], 'hall-ice': [['wind', 0.8, 1.15]], 'hall-dragon': [['fire', 0.6, 0.6], ['wind', 0.4, 0.45]], 'hall-dark': [['night', 0.6, 0.9]], 'hall-fairy': [['birds', 0.4, 1.25], ['people', 0.2, 1.1]],
};
// fetched when a place needs it; only the last few stay in memory, since a decoded one is large
function frAir(name) {
  const B = FR_AMB.buf, c = SND.ctx, old = B.get(name);
  if (old) { B.delete(name); B.set(name, old); return old; }
  const p = fetch(vq(`snd/air/${name}.mp3`)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status)))).then((ab) => new Promise((res, rej) => c.decodeAudioData(ab, res, rej)));
  B.set(name, p);
  p.catch(() => B.delete(name));
  while (B.size > 3) B.delete(B.keys().next().value);
  return p;
}
function frHush(sec = 0.8) {
  const o = FR_AMB.out, c = SND.ctx;
  clearInterval(FR_AMB.timer);
  FR_AMB.key = '';
  FR_AMB.out = null;
  if (!o || !c) return;
  o.gain.cancelScheduledValues(c.currentTime);
  o.gain.setTargetAtTime(0, c.currentTime, sec / 4);
  setTimeout(() => { o.all.forEach((x) => { try { x.stop(); } catch (e) { /* already silent */ } }); o.disconnect(); }, sec * 1000 + 200);
}
// what a page sounds like: a room by what moves in it, everything else by the land, its weather and the hour
function frAirKey(v) {
  const run = frRun(), room = v.sc.querySelector('.frbg[data-r]'), A = v.sc.querySelector('.fa') && v.state.fa;
  if (A && A.hall) return `hall-${A.hall}`;
  if (room) return room.dataset.air || (v.sc.querySelector('.r-mart') ? 'store' : '');
  if (v.sc.querySelector('.r-pool')) return 'stream';
  const M = frMoodNow(run);
  if (['rain', 'blizzard'].includes(M.sky)) return M.sky;
  return ['night', 'dusk'].includes(M.hour) && ['meadow', 'blossom', 'autumn', 'canyon'].includes(M.land) ? 'night' : M.land;
}
// called whenever a page of the mode was drawn
function frAmbience(v) {
  const c = SND.ctx, key = frAirKey(v), low = !!v.sc.querySelector('.fa');
  FR_AMB.want = v;
  if (!sndOn() || !c || c.state !== 'running') { if (FR_AMB.out) frHush(0.3); return; }
  const vol = low ? 0.1 : 0.2; // quieter while you fight
  if (key === FR_AMB.key && FR_AMB.out) { FR_AMB.out.gain.setTargetAtTime(vol, c.currentTime, 0.3); return; }
  frHush();
  const conf = FR_AIR_SND[key];
  if (!conf) return;
  const out = c.createGain(), lanes = conf.map(([name, gain, rate]) => ({ gain, rate, buf: null, next: 0, name }));
  out.gain.value = 0;
  out.all = [];
  out.connect(SND.out);
  out.gain.setTargetAtTime(vol, c.currentTime, 0.7);
  Object.assign(FR_AMB, { key, out });
  // a recording runs into its own beginning: the next round fades in while the last one fades out
  const FADE = 3, turn = () => {
    for (const L of lanes) {
      if (!L.buf || c.currentTime < L.next - 0.6) continue;
      const s = c.createBufferSource(), g = c.createGain(), first = !L.next, off = first ? Math.random() * L.buf.duration * 0.4 : 0.05, len = (L.buf.duration - off - 0.1) / L.rate, at = Math.max(c.currentTime + 0.02, L.next);
      s.buffer = L.buf;
      s.playbackRate.value = L.rate;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(L.gain, at + (first ? 0.4 : FADE));
      g.gain.setValueAtTime(L.gain, at + len - FADE);
      g.gain.linearRampToValueAtTime(0, at + len);
      s.connect(g).connect(out);
      s.start(at, off);
      s.stop(at + len + 0.05);
      s.onended = () => { g.disconnect(); out.all = out.all.filter((x) => x !== s); };
      out.all.push(s);
      L.next = at + len - FADE;
    }
  };
  lanes.forEach((L) => frAir(L.name).then((b) => { L.buf = b; if (FR_AMB.out === out) turn(); }).catch(() => { /* this place stays silent */ }));
  FR_AMB.timer = setInterval(() => {
    const w = FR_AMB.want;
    if (!sndOn() || !w || !w.el.isConnected || !shownNow(w.el) || !w.sc.querySelector('.frstage, .fa')) return frHush();
    if (document.hidden || c.state !== 'running') return;
    turn();
  }, 250);
}
// the first tap wakes the sound up; the place you are in starts to be heard then
function frWake(v) {
  if (v.state.woke) return;
  v.state.woke = 1;
  v.el.addEventListener('click', () => { if (!sndOn() || FR_AMB.out) return; sndInit(); const c = SND.ctx; if (c) (c.state === 'running' ? Promise.resolve() : c.resume()).then(() => { if (v.el.isConnected && v.sc.querySelector('.frstage, .fa')) frAmbience(v); }).catch(() => {}); });
}
