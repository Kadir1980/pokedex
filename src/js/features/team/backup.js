/* ---------------- team backup ---------------- */
// Teams live only in this browser, so Settings can save them all to a file and add them back
// from one: after a new phone, a deleted Home Screen app, or to move them to another device.
const BACKUP_KIND = 'pokedex-teams';
function cleanTeam(o) {
  if (!o || typeof o !== 'object' || !gameById(o.game) || !Array.isArray(o.mons)) return null;
  const nums = (a, n, hi) => (Array.isArray(a) && a.length === n ? a.map((x) => clampN(x, 0, hi)) : null);
  const mons = o.mons.filter((m) => m && MON.has(+m.pid)).slice(0, 6).map((m) => {
    const mb = { pid: +m.pid, lv: clampN(m.lv, 1, 100), nat: natureOf(String(m.nat || '')) ? String(m.nat) : '', ab: clampN(m.ab, 0, 9999), item: clampN(m.item, 0, 99999),
      mv: (Array.isArray(m.mv) ? m.mv : []).map((x) => clampN(x, 0, 9999)).filter(Boolean).slice(0, 4),
      iv: nums(m.iv, 6, 31) || Array(6).fill(31), ev: nums(m.ev, 6, 65535) || Array(6).fill(0) };
    if (m.shiny) mb.shiny = true;
    return mb;
  });
  const tm = { id: /^[\w-]{1,40}$/.test(o.id || '') ? o.id : 't' + Date.now().toString(36), name: String(o.name || t('teamName', 1)).slice(0, 40), game: o.game, mons };
  if (typeof o.vsKey === 'string') tm.vsKey = o.vsKey.slice(0, 80);
  return tm;
}
async function backupTeams() {
  const arr = teams();
  if (!arr.length) return toast(t('backupEmpty'));
  const day = new Date().toISOString().slice(0, 10);
  const file = new File([JSON.stringify({ kind: BACKUP_KIND, v: 1, saved: new Date().toISOString(), teams: arr }, null, 1)], `pokedex-teams-${day}.json`, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: t('backupTeams') }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast(t('backupDone'));
}
function restoreTeams() {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.json,application/json';
  inp.addEventListener('change', async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    let d = null;
    try { d = JSON.parse(await f.text()); } catch (e) { /* not JSON */ }
    const list = d && d.kind === BACKUP_KIND && Array.isArray(d.teams) ? d.teams : Array.isArray(d) ? d : null;
    if (!list) return toast(t('restoreBad'), 3500);
    const arr = teams(), have = new Map(arr.map((x) => [x.id, JSON.stringify(x)]));
    let added = 0;
    list.slice(0, 500).forEach((o, i) => {
      const tm = cleanTeam(o);
      if (!tm || !tm.mons.length) return;
      if (have.get(tm.id) === JSON.stringify(tm)) return; // already here, unchanged
      if (have.has(tm.id)) tm.id = 't' + Date.now().toString(36) + i;
      arr.push(tm);
      have.set(tm.id, JSON.stringify(tm));
      added++;
    });
    if (!added) return toast(t('restoreNone'), 3000);
    saveTeams(arr);
    toast(t('restoreDone', added), 3000);
    rerenderAll();
  });
  inp.click();
}
