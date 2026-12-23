/* ---------------- Battle Frontier: what a run leaves behind ----------------
   Most runs end early, so what happens in them opens something for the next ones: a partner to start with, an
   encounter, a boon or a charm. Only things made for this are ever locked. What was reached is counted in `fr.meta`:
   n the numbers, open the ids, fresh those nobody has looked at in the trophy room yet. */
// k: p partner, m encounter (FR_MEETS), b boon (FR_POWERS), c charm (FR_CHARMS); when: reached, from the numbers
const FR_LOCKS = [
  { id: 'pika', k: 'p', when: (n) => n.deep >= 2 }, { id: 'karp', k: 'p', when: (n) => n.first >= 1 },
  { id: 'eevee', k: 'p', when: (n) => n.evo >= 10 }, { id: 'togepi', k: 'p', when: (n) => n.hatch >= 1 },
  { id: 'gastly', k: 'p', when: (n) => n.given >= 1 }, { id: 'larvi', k: 'p', when: (n) => n.deep >= 5 },
  { id: 'ditto', k: 'p', when: (n) => n.fool >= 1 }, { id: 'shed', k: 'p', when: (n) => n.fell >= 30 },
  { id: 'tv', k: 'm', when: (n) => n.lost >= 3 }, { id: 'train', k: 'm', when: (n) => n.deep >= 3 }, { id: 'road', k: 'm', when: (n) => n.clean >= 1 },
  { id: 'song', k: 'm', when: (n) => n.friend >= 10 }, { id: 'mirror', k: 'm', when: (n) => n.last >= 1 }, { id: 'crater', k: 'm', when: (n) => n.deep >= 6 },
  { id: 'avenger', k: 'b', when: (n) => n.two >= 1 }, { id: 'loner', k: 'b', when: (n) => n.solo >= 1 }, { id: 'tycoon', k: 'b', when: (n) => n.rich >= 10000 },
  { id: 'nightowl', k: 'b', when: (n) => n.night >= 10 }, { id: 'veteran', k: 'b', when: (n) => n.ko >= 15 }, { id: 'joker', k: 'b', when: (n) => n.luck >= 1 },
  { id: 'atlas', k: 'c', when: (n) => n.cave >= 1 }, { id: 'card', k: 'c', when: (n) => n.nurse >= 10 }, { id: 'ticket', k: 'c', when: (n) => n.buy >= 15 }, { id: 'flute', k: 'c', when: (n) => (n.halls || []).length >= 8 },
];
// partners: what they bring along; no: regions whose games do not know them
const FR_PARTNERS = {
  pika: { pid: 25, m: [84, 45], i: 213 }, karp: { pid: 129, m: [150, 33], b: ['scholar'] }, eevee: { pid: 133, m: [33, 45], b: ['whole'] }, togepi: { pid: 175, m: [118, 45], b: ['lucky'], no: ['paldea'] },
  gastly: { pid: 92, m: [122, 123, 95], b: ['leech'] }, larvi: { pid: 246, m: [44, 43] }, ditto: { pid: 132, m: [144], b: ['giant'] }, shed: { pid: 292, m: [10, 106], i: 252, no: ['paldea'] },
};
const frOpened = () => frMeta().open || [];
// something made for this that nobody has opened yet
const frLocked = (k, id) => FR_LOCKS.some((x) => x.k === k && x.id === id) && !frOpened().includes(id);
// who can go first in a region: its three starters by their number, then the partners you know by their id
const frFirsts = (rk) => [0, 1, 2, ...FR_LOCKS.filter((x) => x.k === 'p' && !(FR_PARTNERS[x.id].no || []).includes(rk) && !frLocked('p', x.id)).map((x) => x.id)];
const frFirstPid = (R, s) => (FR_PARTNERS[s] ? FR_PARTNERS[s].pid : (STARTERS[R.g] || STARTERS.frlg)[s]);
// the numbers of somebody who played before there was anything to open
const frOldNumbers = (m) => ({ deep: Math.min(FR_FLOORS, Math.max(0, ...Object.values(m.best))), lost: Math.max(0, m.runs - m.wins - (frRun() ? 1 : 0)) });
function frNumbers(f) { const m = frMeta(); m.n = m.n || frOldNumbers(m); f(m.n); store.set('fr.meta', m); }
// one more of something (see FR_LOCKS)
const frCount = (what, by = 1) => frNumbers((n) => { n[what] = (n[what] || 0) + by; });
// opens what has been reached; returns the new ids
function frDeeds(run) {
  const m = frMeta(), was = JSON.stringify([m.n, m.open]), n = m.n = m.n || frOldNumbers(m);
  m.open = m.open || [];
  if (run) {
    n.deep = Math.max(n.deep || 0, run.floor + 1);
    n.rich = Math.max(n.rich || 0, run.money || 0);
    n.ko = Math.max(n.ko || 0, ...run.party.map((x) => x.ko || 0));
  }
  const neu = FR_LOCKS.filter((x) => !m.open.includes(x.id) && x.when(n)).map((x) => x.id);
  m.open.push(...neu);
  if (neu.length) m.fresh = [...(m.fresh || []), ...neu];
  if (JSON.stringify([n, m.open]) !== was) store.set('fr.meta', m);
  return neu;
}
// what a won battle counts for
function frDeedsWon(run, foe, kind, used, fought, fell) {
  frNumbers((n) => {
    const up = (k) => { n[k] = (n[k] || 0) + 1; }, b = foe.b ? frBoss(frRegion(run.r), foe.b) : null;
    if (kind === 'elite' && run.flawless) up('clean');
    if (kind === 'boss' && used.size === 1) up('solo');
    if (fell >= 2) up('two');
    if (fought.length > 1 && fought.length - fell === 1) up('last');
    if (frLate(run)) up('night');
    if (foe.meet && (frRoom(run).meet || {}).tw === 'fake') up('fool');
    if (kind === 'boss' && b && frRuleOf(b)) n.halls = [...new Set([...(n.halls || []), frRuleOf(b)])];
  });
}
