// reads the Pokédex entry aloud, like the anime's Pokédex: name, category, then the entry
function speakEntry(m) {
  const ss = window.speechSynthesis;
  if (!ss) return;
  if (ss.speaking) { ss.cancel(); return; }
  const fl = flavorOf(m.sid);
  if (!fl.length) return;
  const u = new SpeechSynthesisUtterance(`${monName(m.pid)}. ${genus(m.sid)}. ${fl[0][1]}`);
  u.lang = LANG === 'de' ? 'de-DE' : 'en-US';
  const voice = ss.getVoices().find((x) => x.lang && x.lang.toLowerCase().startsWith(LANG));
  if (voice) u.voice = voice;
  u.rate = 0.95;
  ss.speak(u);
}

