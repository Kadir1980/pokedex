/* ---------------- Battle Frontier, the fights: the words ---------------- */
Object.assign(T.en, {
  faGo: 'Fight!', faSpeed: (n) => `Speed ×${n}`, faDrag: 'Drag them where they should start', faBag: 'Bag', faWho: 'For whom?', faMiss: 'Missed', faNone: 'No effect', faStay: 'Somebody has to stay', faHowl: 'Not yet',
  faSt: { brn: 'Burned', psn: 'Poisoned', par: 'Paralysed', slp: 'Asleep', frz: 'Frozen' }, faSplash: 'Splash!', faRep: 'Hurt itself',
  faField: 'The field seen from above', faCard: (n, hp, w) => `${n}, ${hp} HP, ${w}`, faW: { field: 'fighting, tap to call back', bench: 'waiting, tap to send in', gone: 'fainted' },
  faLast: ['It is not over yet.', 'This one has never let me down.', 'Now it gets serious.', 'You wanted to see this.', 'All or nothing.', 'Do not look away now.', 'One is enough.'],
  faOnly: (n) => `Only ${n} is left!`,
});
Object.assign(T.de, {
  faGo: 'Kampf!', faSpeed: (n) => `Tempo ×${n}`, faDrag: 'Zieh sie dorthin, wo sie starten sollen', faBag: 'Beutel', faWho: 'Für wen?', faMiss: 'Verfehlt', faNone: 'Keine Wirkung', faStay: 'Jemand muss bleiben', faHowl: 'Noch nicht',
  faSt: { brn: 'Verbrannt', psn: 'Vergiftet', par: 'Paralysiert', slp: 'Schläft', frz: 'Eingefroren' }, faSplash: 'Platsch!', faRep: 'Hat sich verletzt',
  faField: 'Das Feld von oben', faCard: (n, hp, w) => `${n}, ${hp} KP, ${w}`, faW: { field: 'kämpft, antippen zum Zurückrufen', bench: 'wartet, antippen zum Einwechseln', gone: 'kampfunfähig' },
  faLast: ['Noch ist es nicht vorbei.', 'Auf dieses hier war immer Verlass.', 'Jetzt wird es ernst.', 'Das wolltest du doch sehen.', 'Alles oder nichts.', 'Jetzt bloß nicht wegschauen.', 'Eins reicht.'],
  faOnly: (n) => `Nur ${n} steht noch!`,
});
