/* breeding: partners, hatching, who passes an egg move, and each generation's rules */
const NO_BREED = new Set(['rb', 'y', 'lgpe', 'pla', 'za', 'champions']);
const STEPS_PER_CYCLE = { gs: 256, c: 256, rs: 256, e: 256, frlg: 256, dp: 255, pt: 255, hgss: 255, bw: 257, b2w2: 257, xy: 257, oras: 257, sm: 257, usum: 257, swsh: 257 };
const EGG_PAR = new Map();
// Pokémon sharing an egg group that learn the move by level-up in this game: the parents to breed it from
function eggParents(sid, id) {
  const key = G.id + ':' + sid + ':' + id;
  if (EGG_PAR.has(key)) return EGG_PAR.get(key);
  // a baby (Pichu) is bred from its evolved form, so use that one's egg groups
  let gs = SP[sid].egg;
  if (gs.includes(15)) { const e = (INF.evo[SP[sid].chain] || []).find((x) => x[0] === SP[sid].forms[0] && MON.has(x[1])); if (e) gs = SP[MON.get(e[1]).sid].egg; }
  const groups = gs.filter((g) => g !== 13 && g !== 15), out = [];
  if (groups.length) for (const s of SP) {
    if (!s || s.sid === sid || !inGame(s.sid) || !s.egg.some((g) => groups.includes(g))) continue;
    const lf = learnFor(MON.get(s.forms[0]));
    const hit = lf && lf.L[0].find((x) => x[1] === id);
    if (hit) out.push([s.forms[0], hit[0]]);
  }
  out.sort((a, b) => a[1] - b[1]);
  EGG_PAR.set(key, out);
  return out;
}
const eggFromTxt = (sid, id) => {
  const ps = eggParents(sid, id);
  if (!ps.length) return t('eggChain');
  return t('eggFrom', ps.slice(0, 2).map(([p, lv]) => `${monName(p)}${lv > 1 ? ' ' + lv : ''}`).join(', ') + (ps.length > 2 ? ` +${ps.length - 2}` : ''));
};
function breedCard(m) {
  if (NO_BREED.has(G.id)) return shinyRow(m) ? `<div class="list" style="margin-top:12px">${shinyRow(m)}</div>` : '';
  const sp = SP[m.sid], egg = sp.egg;
  let partner;
  if (egg.includes(13)) partner = `<b>${esc(t('breedDitto'))}</b>`;
  else if (egg.includes(15)) partner = `<b>${esc((INF.evo[sp.chain] || []).some((e) => e[0] === sp.forms[0]) ? t('breedEvolveFirst') : t('breedNever'))}</b>`;
  else if (sp.gender < 0) partner = `<b>${esc(t('breedOnlyDitto'))}</b>`;
  else partner = `<button class="linkbtn" data-act="partners">${esc(egg.map(eggName).join(', '))}</button>`;
  const per = STEPS_PER_CYCLE[G.id], cyc = sp.hatch;
  const hatch = cyc == null ? '—' : per ? t('hatchSteps', (cyc * per).toLocaleString(locale()), cyc) : t('hatchCycles', cyc);
  return `<h3 class="sh">${esc(t('breeding'))}</h3><div class="card kv">
    <div class="w"><span>${esc(t('breedsWith'))}</span>${partner}</div>
    <div class="w"><span>${esc(t('hatchesAfter'))}</span><b>${esc(hatch)}</b>${cyc != null && G.gen >= 3 ? `<small class="kvs">${esc(t('flameBody'))}</small>` : ''}</div></div>
    <div class="list" style="margin-top:12px"><button class="lrow" data-act="breedrules"><span class="ic" style="background:#E07A2E">${ICON.egg || ICON.ballw}</span><span class="grow">${esc(t('breedRules', gameName(G)))}<small>${esc(t('breedRulesSub'))}</small></span>${ICON.chev}</button>${shinyRow(m)}</div>`;
}
const shinyRow = (m) => (G.gen < 2 || G.id === 'champions' ? '' : `<button class="lrow" data-act="shinyguide"><span class="ic" style="background:#C98A0C">${ICON.shiny}</span><span class="grow">${esc(t('shTitle', gameName(G)))}<small>${esc(m && hunts()[m.sid] ? t('huntOn', hunts()[m.sid].n.toLocaleString(locale())) : t('shSub'))}</small></span>${ICON.chev}</button>`);
function openPartners(m) {
  const sp = SP[m.sid], groups = sp.egg, seen = new Set();
  const rows = [];
  for (const s of SP) {
    if (!s || s.sid === m.sid || !inGame(s.sid) || s.gender < 0 && !s.egg.includes(13)) continue;
    if (!(s.egg.includes(13) || s.egg.some((g) => groups.includes(g)))) continue;
    if (seen.has(s.sid)) continue;
    seen.add(s.sid);
    rows.push(s);
  }
  rows.sort((a, b) => (b.egg.includes(13) ? 1 : 0) - (a.egg.includes(13) ? 1 : 0) || a.sid - b.sid);
  openSheet(t('partnersTitle', monName(m.pid)), `<p class="note" style="margin:0 0 10px">${esc(t('partnersNote', groups.map(eggName).join(', '), rows.length))}</p><div class="card">${rows.map((s) => `<button class="lrow" data-pid="${s.forms[0]}">${spr(s.forms[0], 40)}<span class="grow">${esc(monName(s.forms[0]))}<small>${esc(s.egg.map(eggName).join(', '))}</small></span></button>`).join('')}</div>`, (b) => { if (b.dataset.pid) { closeSheet(); push(viewMon(+b.dataset.pid)); } });
}
function openBreedRules() {
  const gen = G.gen, id = G.id, R = t('br');
  const where = { gs: R.dcRoute34, c: R.dcRoute34, hgss: R.dcRoute34, rs: R.dcRoute117, e: R.dcRoute117, oras: R.dcRoute117, frlg: R.dcFour, dp: R.dcSolaceon, pt: R.dcSolaceon, bdsp: R.dcSolaceon, bw: R.dcRoute3, b2w2: R.dcRoute3, xy: R.dcRoute7, sm: R.dcPaniola, usum: R.dcPaniola, swsh: R.dcGalar, sv: R.picnic }[id];
  const list = [where, R.species];
  if (gen <= 5) list.push(R.eggFather);
  else list.push(R.eggBoth);
  if (gen === 2 || gen === 3 || gen === 4 || gen === 5) list.push(R.tmFather);
  if (gen >= 3 && gen <= 5) list.push(R.ivs3);
  if (gen >= 6) list.push(R.knot);
  if ((id === 'pt' || id === 'hgss') || gen === 5) list.push(R.power);
  if (id === 'e' || gen === 4 || id === 'bw') list.push(R.everHalf);
  if (id === 'b2w2' || gen >= 6) list.push(R.everAll);
  if (gen === 5) list.push(R.haBw);
  if (gen >= 6) list.push(R.haNew);
  if (gen === 6) list.push(R.ball6);
  if (gen >= 7) list.push(R.ball7);
  if (id === 'swsh') list.push(R.nursery);
  if (id === 'sv') list.push(R.mirror);
  if (gen >= 3) list.push(R.flame);
  if (gen >= 4) list.push(R.masuda);
  openSheet(t('breedRules', gameName(G)), `<div class="card"><ul class="brl">${list.filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`);
}
