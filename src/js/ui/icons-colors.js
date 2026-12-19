const ICON = {
  play: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3.8v12.4a.8.8 0 0 0 1.2.7l10-6.2a.8.8 0 0 0 0-1.4l-10-6.2A.8.8 0 0 0 6 3.8z" fill="currentColor"/></svg>',
  back: '<svg viewBox="0 0 12 20" aria-hidden="true"><path d="M10 2L2 10l8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sort: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5v13M3 13.5l3 3 3-3M14 16.5v-13M11 6.5l3-3 3 3"/></svg>',
  filter: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 6h8.5M15.5 6H17M3 14h1.5M8.5 14H17"/><circle cx="13.5" cy="6" r="2"/><circle cx="6.5" cy="14" r="2"/></svg>',
  x: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6"/></svg>',
  pin: '<svg viewBox="0 0 12 16" aria-hidden="true"><path d="M6 15.2s4.6-4.7 4.6-8.6A4.6 4.6 0 0 0 1.4 6.6c0 3.9 4.6 8.6 4.6 8.6z" fill="currentColor"/><circle cx="6" cy="6.4" r="1.7" style="fill:var(--cell)"/></svg>',
  shiny: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10 3l1.9 5.6L17.5 10.5l-5.6 1.9L10 18l-1.9-5.6L2.5 10.5l5.6-1.9z"/><path d="M18.5 2.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z" opacity=".85"/><path d="M18.5 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" opacity=".7"/></svg>',
  star: '<svg viewBox="0 0 20 20" fill="#fff" aria-hidden="true"><path d="M10 2.4l2.3 4.8 5.2.7-3.8 3.7.9 5.2L10 14.3l-4.6 2.5.9-5.2-3.8-3.7 5.2-.7z"/></svg>',
  swap: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5h9m0 0L9.5 2.5M12 5 9.5 7.5M13 11H4m0 0 2.5-2.5M4 11l2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 8 13" aria-hidden="true"><path d="M1.5 1.5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  down: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 3.5L5 7l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  search: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13 13l5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  close: '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  info: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M10 9v5.2" stroke-linecap="round"/><circle cx="10" cy="6.1" r="1.05" fill="currentColor" stroke="none"/></svg>',
  plus: '<svg viewBox="0 0 20 20" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M10 4v12M4 10h12"/></svg>',
  calc: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><rect x="4" y="2.5" width="12" height="15" rx="2.5"/><path d="M7 6.5h6M7.5 10.5h.01M10 10.5h.01M12.5 10.5h.01M7.5 13.5h.01M10 13.5h.01M12.5 13.5h.01"/></svg>',
  ballw: '<svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7.2"/><path d="M2.8 10h4.6M12.6 10h4.6"/><circle cx="10" cy="10" r="2.4"/></svg>',
  speak: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8v4h3l4 3.5v-11l-4 3.5z"/><path d="M13.5 7.2a4 4 0 0 1 0 5.6M15.6 5a7 7 0 0 1 0 10"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  check: '<svg class="check" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ball: '<svg class="wm" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" stroke-width="8"/><path d="M5 50h30M65 50h30" stroke="currentColor" stroke-width="8"/><circle cx="50" cy="50" r="13" fill="none" stroke="currentColor" stroke-width="8"/></svg>',
  cat: {
    2: '<svg class="cat" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9.5" fill="#E8592B"/><path d="M10 3.6l1.7 3.7 4-1-2.3 3.4 2.3 3.4-4-1L10 16.4l-1.7-3.7-4 1 2.3-3.4L4.3 6.3l4 1z" fill="#FFE3B8"/></svg>',
    3: '<svg class="cat" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9.5" fill="#3B5FC0"/><circle cx="10" cy="10" r="5.6" fill="none" stroke="#D4DEFF" stroke-width="1.7"/><circle cx="10" cy="10" r="2.1" fill="#D4DEFF"/></svg>',
    1: '<svg class="cat" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9.5" fill="#8A868C"/><path d="M10 4a6 6 0 1 0 0 12a3 3 0 0 1 0-6a3 3 0 0 0 0-6z" fill="#F1F1F1"/></svg>',
  },
};
const TCOL = { 1: '#9FA19F', 2: '#FF8000', 3: '#81B9EF', 4: '#9141CB', 5: '#915121', 6: '#AFA981', 7: '#91A119', 8: '#704170', 9: '#60A1B8', 10: '#E62829', 11: '#2980EF', 12: '#3FA129', 13: '#FAC000', 14: '#EF4179', 15: '#3DCEF3', 16: '#5060E1', 17: '#624D4E', 18: '#EF70EF', 19: '#44B8A8', 10001: '#68A090', 0: '#8E8E93' };
const TX = {}, TB = {};
{
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255);
  const lum = (c) => { const f = (v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); const [r, g, b] = c.map(f); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const W = [1, 1, 1], D = rgb('#16161a');
  for (const [id, hex] of Object.entries(TCOL)) {
    const c0 = rgb(hex);
    if (con(c0, D) > con(c0, W)) { TX[id] = '#16161a'; TB[id] = hex; continue; }
    TX[id] = '#fff';
    let c = c0, n = 0;
    while (con(c, W) < 4.5 && n++ < 24) c = c.map((v) => v * 0.95);
    TB[id] = '#' + c.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
  }
}
