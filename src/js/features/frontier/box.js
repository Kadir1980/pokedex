/* ---------------- Battle Frontier: the box ----------------
   The team is only as large as the one that waits at the end of the floor. Everybody else rests out in the grass, until
   somebody takes them along. You touch one of them and see who it is, then you touch the place they should go to. */
// places in the grass, the back row first: how far from the middle and how far up, in units of the stage
function frCampAt(n) {
  const rows = n < 4 ? [n] : n < 8 ? [n >> 1, n - (n >> 1)] : [Math.floor(n * 0.3), Math.floor(n * 0.33), n - Math.floor(n * 0.3) - Math.floor(n * 0.33)], out = [];
  rows.forEach((c, r) => { const back = rows.length - 1 - r; for (let i = 0; i < c; i++) out.push([(i - (c - 1) / 2) * Math.min(108 - back * 12, 350 / c) + (r % 2 ? 9 : -6), back * 74 + ((i * 37 + r * 13) % 13) - 6, back]); });
  return out;
}
// who: standing in the grass, picked: the one you touched
const frCampHtml = (run, who, picked) => { const at = frCampAt(who.length); return `<div class="frcamp">${who.map((m, i) => `<button class="frmate k${at[i][2]}${m.u === picked ? ' on' : ''}${m.egg ? ' egg' : ''}" data-act="frboxm" data-u="${m.u}" style="--x:${at[i][0].toFixed(0)};--y:${at[i][1].toFixed(0)};--d:${(i * 0.37) % 2}s" aria-pressed="${m.u === picked}" aria-label="${esc(`${frName(m)}${m.egg ? '' : `, Lv. ${m.lv}`}`)}" data-haptic>${m.egg ? FR_EGG : spr(m.pid, 64, m.shiny)}${m.egg ? '' : `<small>${m.lv}</small>${m.hp < 0.995 ? frHpBar(m.hp) : ''}`}</button>`).join('')}</div>`; };
// before a floor (phase box) you have to choose; from the map and in the Center you may
function frBoxView(v, run) {
  const st = v.state, must = run.phase === 'box', free = must || frCanSwap(run), box = frBoxed(run), room = frRoomFor(run), over = run.party.length > frCap(run);
  const mine = run.party.find((m) => m.u === st.pick), theirs = box.find((m) => m.u === st.pick), m = mine || theirs;
  if (!m) st.pick = 0;
  const lone = mine && !mine.egg && frAlive(run).length < 2, down = mine && free && !lone, up = theirs && room;
  const about = m && !m.egg ? `Lv. ${m.lv} ${frPillsOf(run, m)}<span class="frknows">${m.m.map((id) => esc(moveName(id))).join(', ')}</span>` : '';
  frStage(v, run, { bg: frField(run), dark: frLate(run), cls: 'box', back: must ? 'none' : 'frboxout', t: m ? frName(m) : t('frBox'), sh: m ? about : `${esc(over ? t('frBoxOver') : box.length ? '' : t('frBoxNone'))}<br><span class="frteamb" role="img" aria-label="${frCap(run)} Pokémon">${itemIcon(FR_IT.ball, 30).repeat(frCap(run))}</span>`,
    in: frCampHtml(run, box, st.pick), line: { act: 'frboxt', free: 1, on: st.pick, call: !!theirs && (free || room) },
    exit: must ? null : ['frboxout', t('frBoxShut')], main: down ? ['frboxgo', t('frBoxIn')] : up ? ['frboxgo', t('frBoxTake')] : must ? ['frboxout', t('frFloorGo'), over || !frAlive(run).length] : null });
  const show = (u, snd) => { frSave(run); st.pick = 0; sfx(snd, { pan: 0 }); renderInPlace(v); const el = v.sc.querySelector(`.frmate[data-u="${u}"] .spr, .frmate[data-u="${u}"] svg`); if (el && motionOK()) el.animate([{ transform: 'scale(.2)', filter: 'brightness(4) saturate(0)', opacity: 0.4 }, { transform: 'scale(1.12)', filter: 'brightness(1.5)', opacity: 1, offset: 0.65 }, { transform: 'none', filter: 'none' }], { duration: 380, easing: 'ease-out' }); };
  const pick = (u) => { st.pick = st.pick === u ? 0 : u; sfx('tap'); renderInPlace(v); };
  const no = (b) => { sfx('miss', { pan: 0 }); if (motionOK()) b.animate([0, -6, 5, -3, 0].map((d) => ({ translate: `${d}px 0` })), { duration: 280 }); };
  const swap = (a, z) => {
    if (!free) return false;
    const i = run.party.findIndex((x) => x.u === a), j = box.findIndex((x) => x.u === z), x = run.party[i], y = box[j];
    if (!x || !y || (!run.party.some((q) => q !== x && !q.egg && q.hp > 0) && (y.egg || y.hp <= 0))) return false; // somebody has to walk
    run.party[i] = y;
    box[j] = x;
    return true;
  };
  Object.assign(v.acts, {
    frboxm: (b) => { const u = +b.dataset.u; if (!mine) return pick(u); if (swap(st.pick, u)) show(u, 'open'); else no(b); },
    frboxt: (b) => { const u = +b.dataset.u; if (!theirs) return pick(u); if (swap(u, st.pick)) show(st.pick, 'open'); else no(b); },
    // an empty place in the team, or the button: the one you touched goes over to the other side
    frboxgo: () => { const u = st.pick; if (theirs ? frFromBox(run, u) : free && frToBox(run, u)) show(u, theirs ? 'open' : 'recall'); },
    frboxout: () => { st.pick = 0; st.box = 0; if (must) run.phase = 'map'; sfx('tap'); frGo(v, run); },
  });
}
// the way to the box from the map: a small PC with the number of those who wait
const frBoxBtn = (run) => (frBoxed(run).length ? `<button class="frboxb" data-act="frbox" aria-label="${esc(`${t('frBox')}, ${frBoxed(run).length}`)}" data-haptic>${frPicI('pc', 1)}<b>${frBoxed(run).length}</b></button>` : '');
