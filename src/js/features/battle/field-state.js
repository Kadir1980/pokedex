/* ---------------- what lies on the field ---------------- */
// The battle's lasting effects, drawn where they are: entry hazards and screens on the side they belong
// to, the terrain on the ground, Trick Room around the field, the Substitute doll in place of the
// Pokémon. Showdown's log says when each starts and ends; this keeps them in v.state.field.
const FIELD_SIDE = {
  stealthrock: 'rocks', spikes: 'spikes', toxicspikes: 'tspikes', stickyweb: 'web', gmaxsteelsurge: 'steel',
  reflect: 'reflect', lightscreen: 'lscreen', auroraveil: 'veil', tailwind: 'wind', safeguard: 'guard', mist: 'mist',
};
const FIELD_ALL = { electricterrain: 'electric', grassyterrain: 'grassy', mistyterrain: 'misty', psychicterrain: 'psychic', trickroom: 'room', gravity: 'gravity' };
const fieldName = (s) => bid(String(s || '').replace(/^move: /, ''));
function fieldState(v) {
  const st = v.state;
  if (!st.field) st.field = { p1: {}, p2: {}, all: {} };
  return st.field;
}
// one log line about the field: true when it was one
function fieldEvent(v, k, a) {
  const f = fieldState(v);
  if (k === '-sidestart' || k === '-sideend') {
    const side = String(a[0] || '').startsWith('p1') ? 'p1' : 'p2', what = FIELD_SIDE[fieldName(a[1])];
    if (!what) return false;
    if (k === '-sidestart') f[side][what] = Math.min(3, (f[side][what] || 0) + 1);
    else delete f[side][what];
  } else if (k === '-fieldstart' || k === '-fieldend') {
    const what = FIELD_ALL[fieldName(a[0])];
    if (!what) return false;
    if (what === 'room' || what === 'gravity') { if (k === '-fieldstart') f.all[what] = 1; else delete f.all[what]; }
    else if (k === '-fieldstart') f.all.terrain = what;
    else if (f.all.terrain === what) delete f.all.terrain;
  } else if (k === '-swapsideconditions') {
    [f.p1, f.p2] = [f.p2, f.p1];
  } else return false;
  fieldDraw(v);
  return true;
}
function fieldDraw(v) {
  const f = fieldState(v), el = v.sc.querySelector('.bfield');
  if (!el) return;
  el.dataset.terrain = f.all.terrain || '';
  el.classList.toggle('room', !!f.all.room);
  el.classList.toggle('grav', !!f.all.gravity);
  for (const side of ['p1', 'p2']) {
    const box = el.querySelector(`.bground.${side}`);
    if (!box) continue;
    const s = f[side], bits = [];
    // hazards lie on the ground in front of the Pokémon; screens stand in front of it
    if (s.rocks) bits.push('<i class="hz rock" style="--x:18%"></i><i class="hz rock" style="--x:46%"></i><i class="hz rock" style="--x:72%"></i>');
    if (s.steel) bits.push('<i class="hz steel" style="--x:30%"></i><i class="hz steel" style="--x:60%"></i>');
    for (let i = 0; i < (s.spikes || 0); i++) bits.push(`<i class="hz spike" style="--x:${14 + i * 26}%;--y:2px"></i><i class="hz spike" style="--x:${26 + i * 26}%;--y:0px"></i>`);
    for (let i = 0; i < (s.tspikes || 0); i++) bits.push(`<i class="hz tspike" style="--x:${60 + i * 16}%;--y:6px"></i>`);
    if (s.web) bits.push('<i class="hz web"></i>');
    if (s.reflect) bits.push('<i class="wall reflect"></i>');
    if (s.lscreen) bits.push('<i class="wall lscreen"></i>');
    if (s.veil) bits.push('<i class="wall veil"></i>');
    if (s.guard || s.mist) bits.push('<i class="wall guard"></i>');
    if (s.wind) bits.push('<i class="tail"></i>');
    box.innerHTML = bits.join('');
  }
}
// the Substitute: the doll from Black & White (PokéAPI's sprites, like the Pokémon) stands in while it lasts
const SUB_SPRITE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/';
// Like on Showdown, the one standing there slides back and fades, then the other slides forward from behind.
const SUB_BACK = { p1: 'translate(-30px,10px) scale(1.04)', p2: 'translate(24px,-8px) scale(.9)' };
async function fieldSub(v, side, on) {
  const pic = bPic(v, side);
  if (!pic || !!pic.dataset.sub === on || (on && pic.classList.contains('out'))) return;
  const spot = pic.parentElement, back = SUB_BACK[sideOf(side)], moves = motionOK();
  const slide = (el, out) => {
    if (!moves) return Promise.resolve();
    const a = el.animate(out ? [{ transform: 'none', opacity: 1 }, { transform: back, opacity: 0 }] : [{ transform: back, opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 260 * (v.state.fast ? 0.6 : 1), easing: out ? 'ease-in' : 'ease-out', fill: out ? 'forwards' : 'none' });
    return a.finished.catch(() => {}).then(() => a);
  };
  if (on) {
    pic.dataset.sub = '1';
    // the sprite is a small doll in the middle of a 96 px square; CSS shows only the doll, scaled up
    const url = SUB_SPRITE + (sideOf(side) === 'p1' ? 'back/' : '') + 'substitute.png', img = new Image();
    const doll = Object.assign(document.createElement('i'), { className: 'bsub' });
    doll.style.backgroundImage = `url(${url})`;
    doll.style.opacity = '0';
    // offline without the picture: the Pokémon simply stays visible
    img.onerror = () => { doll.remove(); delete pic.dataset.sub; pic.classList.remove('sub'); };
    img.src = url;
    spot.querySelectorAll('.bsub').forEach((x) => x.remove());
    spot.appendChild(doll);
    const a = await slide(pic, true);
    if (!pic.dataset.sub) { a?.cancel(); return; }
    pic.classList.add('sub');
    a?.cancel();
    doll.style.opacity = '';
    await slide(doll, false);
  } else {
    delete pic.dataset.sub;
    const doll = spot.querySelector('.bsub');
    if (doll) { await slide(doll, true); doll.remove(); }
    if (pic.dataset.sub) return;
    pic.classList.remove('sub');
    await slide(pic, false);
  }
}
// a new Pokémon comes out, or this one faints: no doll any more
function fieldSubClear(pic) {
  delete pic.dataset.sub;
  pic.classList.remove('sub');
  pic.parentElement.querySelectorAll('.bsub').forEach((x) => x.remove());
}
