/* ---------------- Battle Frontier: the places ----------------
   Every room of a run is a place that fills the page. The backdrops are drawn here (390 x 750, kept at the bottom edge;
   the arena and the night sky go on to 900, because a battle looks further down);
   what stands in them is placed in the same units with --u in frontier.css. Under the open sky you see the land of the
   floor, at its hour and in its weather. */
// They are drawn as shapes here; indoor.js turns them into pixels and moves what is in them (air).
const frBg = (s, air = '') => frBgTag(s, air);
const frGrad = (id, stops, dir = 'x2="0" y2="1"') => `<linearGradient id="${id}" ${dir}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`;
const frRad = (id, stops, at = 'cx=".5" cy=".5" r=".5"') => `<radialGradient id="${id}" ${at}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('')}</radialGradient>`;
// how the floor looks: its land, hour and sky; before a run it is a sunny meadow
// what an encounter needs for its story: a lamp and a telescope need the night
const FR_MEET_AIR = { lamp: { hour: 'night', sky: '' }, hill: { hour: 'night', sky: '' }, leaf: { sky: 'rain' } };
const frMoodNow = (run) => {
  const M = (run && run.map && run.map.mood) || { land: 'meadow', hour: 'day', sky: '', seed: 5, wet: 0.5, dense: 0.5, high: 0.5 }, n = run && run.map && run.phase !== 'map' && run.map.nodes && run.map.nodes[run.map.at];
  return n && n.k === 'meet' && n.meet && FR_MEET_AIR[n.meet.id] ? { ...M, ...FR_MEET_AIR[n.meet.id] } : M;
};
// where the sky is dark enough for light text: late, and always under a volcano
const frLate = (run) => (run && run.sign === 'blood') || frIsDark() || frMoodNow(run).land === 'volcano' || ['dusk', 'night'].includes(frMoodNow(run).hour);
// open country, painted like the map (scene.js); duel: two places to stand, like in a battle
const frFieldO = (run, o) => ({ duel: !!o.duel, bare: !!o.bare, pool: !!o.pool, prop: o.prop || (o.duel && run && run.map && frRoom(run).k === 'meet' ? frRoom(run).meet.id + (frRoom(run).meet.id === 'poster' ? `:${frRoom(run).meet.pid}` : '') : ''), sign: run ? run.sign : '', night: frIsDark() });
function frField(run, o = {}) {
  const S = frScene(frMoodNow(run), frFieldO(run, o));
  return `<canvas class="frbg" width="${FR_SW}" height="${FR_SH}" data-k="${S.key}" aria-hidden="true"></canvas>`;
}
// a Gym: the court of the Leader's type under the lights
function frArena(ty) {
  const c = TCOL[ty] || TCOL[0];
  return frBg(`<defs>${frGrad('frwall', [[0, '#0D1020'], [1, `color-mix(in srgb,${c} 58%,#10131F)`]])}${frGrad('frcourt', [[0, `color-mix(in srgb,${c} 80%,#fff)`], [1, `color-mix(in srgb,${c} 72%,#000)`]])}${frGrad('frbeam', [[0, '#fff', 0.5], [1, '#fff', 0]])}</defs>
    <rect width="390" height="400" fill="url(#frwall)"/>
    <g fill="#fff" opacity=".07"><rect x="22" y="60" width="10" height="330"/><rect x="94" y="60" width="10" height="330"/><rect x="166" y="60" width="10" height="330"/><rect x="238" y="60" width="10" height="330"/><rect x="310" y="60" width="10" height="330"/></g>
    <path d="M0 330c60-14 330-14 390 0v66H0z" fill="#090B16" opacity=".55"/><g fill="#fff" opacity=".2">${Array.from({ length: 26 }, (_, i) => `<circle cx="${8 + i * 15}" cy="${341 - Math.sin((i / 25) * Math.PI) * 7 + (i % 3) * 4}" r="4.6"/>`).join('')}</g>
    <rect y="372" width="390" height="528" fill="url(#frcourt)"/>
    <g fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="5"><path d="M44 392H346L521 910M44 392L-131 910"/><path d="M-12 492H402"/><ellipse cx="195" cy="492" rx="76" ry="25"/></g><ellipse cx="195" cy="492" rx="25" ry="8.5" fill="#fff" opacity=".7"/>
    <path d="M250 0h46l92 430H172z" fill="url(#frbeam)" opacity=".55"/><path d="M60 0h34l70 600H-46z" fill="url(#frbeam)" opacity=".3"/>
    <ellipse cx="274" cy="424" rx="106" ry="20" fill="#fff" opacity=".26"/><ellipse cx="98" cy="574" rx="126" ry="26" fill="#fff" opacity=".2"/>`, 'gym');
}
// Pokémon Center: a counter with the healing machine
const frHall = () => frBg(`<defs>${frGrad('frpink', [[0, '#FBD3DC'], [1, '#FCE9EC']])}${frGrad('frtile', [[0, '#F7EDE6'], [1, '#E7CFC6']])}</defs>
    <rect width="390" height="520" fill="url(#frpink)"/><g fill="#fff" opacity=".4"><rect x="0" y="70" width="64" height="300"/><rect x="128" y="70" width="64" height="300"/><rect x="256" y="70" width="64" height="300"/></g>
    <rect y="366" width="390" height="16" fill="#E98DA2"/><rect y="382" width="390" height="368" fill="url(#frtile)"/>
    <g stroke="#D9B7AC" stroke-width="2" opacity=".7"><path d="M0 604H390M0 668H390M-40 750L70 540M90 750L148 540M300 750L242 540M430 750L320 540"/></g>
    <path d="M0 470H300c26 0 40 12 40 34v96H0z" fill="#E5708B"/><path d="M0 452H306c30 0 46 14 46 34v14c0-20-16-32-46-32H0z" fill="#FFF7F4"/><path d="M0 560H340v14H0z" fill="#C9536F"/>
    <g transform="translate(40 392)"><rect x="0" y="22" width="188" height="42" rx="12" fill="#7D8AA0"/><rect x="0" y="54" width="188" height="12" rx="6" fill="#56627A"/><rect x="66" y="-34" width="56" height="58" rx="10" fill="#93A0B6"/><rect x="74" y="-26" width="40" height="26" rx="5" fill="#CFF5E4"/></g>
    <g transform="translate(312 232) scale(.86)"><circle r="54" fill="#fff"/><circle r="45" fill="#E5486D"/><path d="M-11-29h22v18h18v22h-18v18h-22v-18h-18v-22h18z" fill="#fff"/></g>`, 'center');
// Poké Mart: the wall behind the shelves
const frStore = () => frBg(`<defs>${frGrad('frblue', [[0, '#1C6F9C'], [1, '#2D8DBA']])}</defs><rect width="390" height="750" fill="url(#frblue)"/>
    <g fill="#fff" opacity=".06">${Array.from({ length: 7 }, (_, i) => `<rect x="${i * 62 - 8}" width="31" height="750"/>`).join('')}</g><rect y="640" width="390" height="110" fill="#17506F"/><rect y="632" width="390" height="12" fill="#F4F8FA"/>`);
// a stone chamber with light from above
const frVault = () => frBg(`<defs>${frGrad('frrock', [[0, '#1B1420'], [0.6, '#4A3340'], [1, '#2A1C26']])}${frGrad('frray', [[0, '#FFE9A8', 0.75], [1, '#FFD873', 0.06]])}${frRad('frpool', [[0, '#FFE6A0', 0.9], [1, '#FFD873', 0]])}</defs>
    <rect width="390" height="750" fill="url(#frrock)"/><g fill="#000" opacity=".2"><path d="M0 90h92v44H0zM98 90h120v44H98zM224 90h166v44H224zM0 140h50v46H0zM56 140h130v46H56zM192 140h110v46H192zM308 140h82v46h-82zM0 192h110v46H0zM116 192h92v46h-92zM214 192h130v46H214zM350 192h40v46h-40zM0 244h64v46H0zM70 244h126v46H70zM202 244h90v46h-90zM298 244h92v46h-92zM0 296h120v46H0zM126 296h84v46h-84zM216 296h120v46H216zM342 296h48v46h-48z"/></g>
    <path d="M0 520C80 500 310 500 390 520v230H0z" fill="#3A2832"/><path d="M168 0h54l86 560H82z" fill="url(#frray)"/><ellipse cx="195" cy="566" rx="150" ry="36" fill="url(#frpool)"/>
    <path d="M136 560l14-86h90l14 86z" fill="#8F7467"/><path d="M126 462h138v18H126zM122 552h146v20H122z" fill="#B7998A"/><g fill="#0E0910"><path d="M0 0h42c-14 70-10 180 6 260 10 60-20 120-12 210L0 520zM390 0h-46c16 90 6 170-4 250-8 60 22 130 12 220l38 50z"/></g>`, 'vault');
// rows of old books
const frShelves = () => { const C = ['#7C3A2E', '#2F5D57', '#A9772C', '#3C4A78', '#6E2F4F', '#51653A', '#8A5530']; return frBg(`<defs>${frGrad('frwood', [[0, '#3B2417'], [1, '#22130C']])}${frRad('frlamp', [[0, '#FFC871', 0.6], [1, '#FFC871', 0]])}</defs><rect width="390" height="750" fill="url(#frwood)"/>
    ${[96, 200, 304].map((y, r) => { let x = 10, s = ''; for (let i = 0; x < 376; i++) { const w = 13 + ((i * 7 + r * 5) % 13), h = 62 + ((i * 11 + r * 17) % 24); if ((i + r * 3) % 11 !== 7) s += `<rect x="${x}" y="${y + 88 - h}" width="${w}" height="${h}" rx="2" fill="${C[(i * 3 + r) % 7]}"/><rect x="${x}" y="${y + 88 - h + 10}" width="${w}" height="4" fill="#E8C878" opacity=".55"/>`; x += w + 2; } return `${s}<rect x="0" y="${y + 88}" width="390" height="12" fill="#6B4327"/>`; }).join('')}
    <path d="M0 470h390v280H0z" fill="#5A3620"/><path d="M0 456h390v22H0z" fill="#8A5A36"/><circle cx="195" cy="440" r="290" fill="url(#frlamp)"/>`, 'books'); };
// a black hallway full of thorns
const frThorns = (open) => { const v = (d, k = 1) => `<path d="${d}" fill="none" stroke="#1A0713" stroke-width="${15 * k}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#4B1430" stroke-width="${7 * k}" stroke-linecap="round" stroke-dasharray="1 25"/>`;
  return frBg(`<defs>${frRad('frmaw', [[0, '#A8283F'], [0.55, '#4A0F2A'], [1, '#160510']], 'cx=".5" cy=".46" r=".62"')}</defs><rect width="390" height="750" fill="url(#frmaw)"/>
    <path d="M98 600V300a97 97 0 01194 0v300z" fill="#0A0208"/><path d="M84 604V300a111 111 0 01222 0v304" fill="none" stroke="#3A1A2C" stroke-width="22"/><path d="M0 600h390v150H0z" fill="#1A0812"/>
    ${open ? v('M-10 200C60 240 40 380 70 470S20 640 40 760') + v('M400 160C330 230 360 360 318 460S380 640 350 760') : v('M-10 180C90 240 300 210 400 330') + v('M-10 330C120 300 210 420 400 400') + v('M-20 470C100 420 240 540 410 500') + v('M60 160C120 290 90 430 150 620') + v('M330 170C260 300 320 440 250 620', 1.1)}`, 'thorns'); };
// iron spikes under a red light
const frPit = () => frBg(`<defs>${frRad('frred', [[0, '#B8323C'], [0.6, '#4C1220'], [1, '#17070E']], 'cx=".5" cy=".35" r=".75"')}${frGrad('friron', [[0, '#F1F3F7'], [0.5, '#B9C0CC'], [1, '#5C6474']], 'x2="1" y2="0"')}</defs><rect width="390" height="750" fill="url(#frred)"/>
    <path d="M0 0h390v70C330 96 300 60 250 84S150 66 96 90 30 70 0 92z" fill="#12050B"/>
    <g fill="#8E97A8" opacity=".5">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 48 - 22} 520l22-96 22 96z"/>`).join('')}</g>
    <g fill="url(#friron)">${Array.from({ length: 7 }, (_, i) => `<path d="M${i * 64 - 28} 640l32-${i % 2 ? 168 : 196} 32 168z"/>`).join('')}</g><path d="M0 610h390v140H0z" fill="#1C0A12"/><path d="M0 606h390v10H0z" fill="#5C6474"/>`, 'spikes');
// green felt with a golden rim
const frFelt = () => frBg(`<defs>${frRad('frfelt', [[0, '#2F8F62'], [1, '#0E4530']], 'cx=".5" cy=".45" r=".7"')}</defs><rect width="390" height="750" fill="#3A1D12"/><ellipse cx="195" cy="396" rx="324" ry="276" fill="#C79A3C"/><ellipse cx="195" cy="396" rx="308" ry="260" fill="url(#frfelt)"/>
    <ellipse cx="195" cy="404" rx="186" ry="150" fill="none" stroke="#E9CE86" stroke-opacity=".55" stroke-width="3"/><g fill="#E9CE86" opacity=".5"><path d="M195 178l13 18-13 18-13-18zM195 588l13 18-13 18-13-18z"/></g>`, 'table');
// a dark hall with neon
const frNeon = () => frBg(`<defs>${frGrad('frnight', [[0, '#150A2C'], [1, '#3A1556']])}</defs><rect width="390" height="750" fill="url(#frnight)"/>
    <g fill="none" stroke-linecap="round"><path d="M-10 150C80 90 120 210 200 140S330 80 400 150" stroke="#FF4FA3" stroke-width="5"/><path d="M-10 172C80 112 120 232 200 162S330 102 400 172" stroke="#40E0FF" stroke-width="3" opacity=".8"/></g>
    <g fill="#241041"><rect x="-16" y="262" width="74" height="330" rx="12"/><rect x="332" y="262" width="74" height="330" rx="12"/></g><g fill="#FFD15A" opacity=".85"><rect x="0" y="290" width="42" height="54" rx="6"/><rect x="348" y="290" width="42" height="54" rx="6"/></g>
    <path d="M0 590h390v160H0z" fill="#1A0B30"/><g stroke="#FF4FA3" stroke-width="2" opacity=".4"><path d="M0 590H390M0 630H390M0 684H390M195 590V750M120 590L20 750M270 590L370 750M50 590L-120 750M340 590L510 750"/></g>`, 'neon');
// tubes and a cold light
const frLabBg = () => frBg(`<defs>${frGrad('frcold', [[0, '#0A2A33'], [1, '#12525A']])}${frRad('frglowl', [[0, '#7CF5D6', 0.7], [1, '#7CF5D6', 0]])}</defs><rect width="390" height="750" fill="url(#frcold)"/>
    ${[[-14, 0.7], [320, 0.7]].map(([x, a]) => `<g transform="translate(${x} 170)" opacity="${a}"><rect width="84" height="300" rx="30" fill="#0B3A42"/><rect x="8" y="30" width="68" height="240" rx="24" fill="#2BA68F" opacity=".45"/><circle cx="34" cy="190" r="6" fill="#BFFFEF" opacity=".7"/><circle cx="50" cy="130" r="4" fill="#BFFFEF" opacity=".7"/><rect x="-6" y="286" width="96" height="26" rx="8" fill="#0A2D35"/></g>`).join('')}
    <circle cx="195" cy="390" r="190" fill="url(#frglowl)"/><path d="M0 548h390v202H0z" fill="#0A2D35"/><path d="M0 540h390v12H0z" fill="#59C9B4"/><g stroke="#59C9B4" stroke-width="3" fill="none" opacity=".5"><path d="M0 120h120v60h40M390 100H280v70h-50"/></g>`, 'lab');
// where the shadow and the light speak to you
const frVoid = () => frBg(`<defs>${frRad('frvoid', [[0, '#8E1230'], [0.42, '#35081C'], [1, '#080209']], 'cx=".5" cy=".36" r=".62"')}</defs><rect width="390" height="750" fill="url(#frvoid)"/><g fill="#050106"><path d="M0 750V470c40 40 60-30 96 18s70-34 110 6 74-46 108-2 50-20 76-14v272z"/></g><g fill="#B8193C" opacity=".35"><circle cx="60" cy="210" r="3"/><circle cx="330" cy="170" r="4"/><circle cx="96" cy="330" r="2.5"/><circle cx="300" cy="350" r="3"/><circle cx="200" cy="90" r="2.5"/></g>`, 'shadow');
// in dark mode it is the last light of the evening
const frHeaven = (eve = frIsDark()) => frBg(`<defs>${frRad('frsol', eve ? [[0, '#FFE2A8'], [0.3, '#C987B4'], [0.62, '#5C4694'], [1, '#231D52']] : [[0, '#fff'], [0.45, '#FFF2C9'], [1, '#F3C878']], 'cx=".5" cy=".36" r=".75"')}</defs><rect width="390" height="750" fill="url(#frsol)"/><g fill="${eve ? '#FFD9A0' : '#fff'}" opacity="${eve ? 0.2 : 0.42}">${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30 + 8} 195 270)" d="M195 270L168-260h54z"/>`).join('')}</g>
    <g fill="${eve ? '#4F4488' : '#fff'}" opacity=".9"><ellipse cx="60" cy="640" rx="150" ry="60"/><ellipse cx="250" cy="664" rx="190" ry="66"/><ellipse cx="380" cy="620" rx="120" ry="56"/><rect y="660" width="390" height="90"/></g>`, 'light');
// a night sky for what is older than the floor
const frDusk = (extra = '', air = 'night') => frBg(`<defs>${frGrad('frdusk', [[0, '#0C0F2E'], [0.7, '#4B3F8A'], [1, '#8A6BB0']])}${frRad('frhalo', [[0, '#B9A6FF', 0.8], [1, '#B9A6FF', 0]])}</defs><rect width="390" height="560" fill="url(#frdusk)"/><g fill="#fff">${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 97 + 31) % 390}" cy="${(i * 61 + 23) % 330}" r="${i % 5 ? 1 : 1.8}" opacity=".7"/>`).join('')}</g>
    <circle cx="216" cy="370" r="210" fill="url(#frhalo)"/><path d="M0 470C70 420 130 450 196 440s130-30 194 10v300H0z" fill="#1C1B42"/><path d="M0 560c90-34 280-34 390 0v190H0z" fill="#12122E"/><rect y="740" width="390" height="160" fill="#12122E"/>${extra}`, air);
// a hot pool between the rocks, in front of open country
const frPool = (run) => frField(run, { bare: 1, pool: 1 });
// an old shrine on a hill at night
const frShrineBg = () => frDusk('<g transform="translate(150 306)"><path d="M-60 150h180v16H-60zM-46 134h152v18H-46z" fill="#8A90A6"/><path d="M-26 134V62h17v72zM69 134V62h17v72z" fill="#C23B2B"/><path d="M4 134V84h52v50z" fill="#171A2E"/><path d="M-64 66C-30 60 6 34 30 0c24 34 60 60 94 66l-8 18H-56z" fill="#3B4468"/><path d="M-64 66C-30 60 6 34 30 0c6 9 13 17 20 25C20 52-30 72-56 84z" fill="#4F5A86"/><circle cx="30" cy="108" r="9" fill="#FFD66B"/><circle cx="30" cy="108" r="24" fill="#FFD66B" opacity=".25"/></g>', 'shrine');
// the Hall of Fame: gold on black
const frGold = () => frBg(`<defs>${frRad('frau', [[0, '#8A6417'], [0.5, '#33240A'], [1, '#0E0A05']], 'cx=".5" cy=".3" r=".8"')}</defs><rect width="390" height="750" fill="url(#frau)"/><g fill="#FFD66B" opacity=".1">${Array.from({ length: 9 }, (_, i) => `<path transform="rotate(${i * 40} 195 210)" d="M195 210L160-420h70z"/>`).join('')}</g><path d="M0 640h390v110H0z" fill="#1A1206"/><path d="M40 596h310v50H40z" fill="#5A4212"/><path d="M40 590h310v10H40z" fill="#C99A2E"/>`, 'gold');
