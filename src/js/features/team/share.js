// a team travels in the link's hash: game, name and each member's settings
const b64e = (str) => btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = (str) => decodeURIComponent(escape(atob(str.replace(/-/g, '+').replace(/_/g, '/'))));
function teamLink(tm) {
  const data = { g: tm.game, n: tm.name, m: tm.mons.map((mb) => [mb.pid, mb.lv, mb.nat || '', mb.ab || 0, mb.item || 0, mb.mv, mb.iv, mb.ev, mb.shiny ? 1 : 0]) };
  return location.origin + location.pathname + '#t=' + b64e(JSON.stringify(data));
}
async function shareTeam(tm) {
  const url = teamLink(tm);
  if (navigator.share) { try { await navigator.share({ title: tm.name, text: t('shareText', tm.name, gameName(gameById(tm.game))), url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast(t('linkCopied')); } catch (e) { openSheet(t('shareTeam'), `<div class="pad"><textarea class="ta" rows="5" readonly>${esc(url)}</textarea></div>`); }
}
// a shared link opens with an offer to add the team
function checkSharedTeam() {
  const m = location.hash.match(/^#t=([\w-]+)$/);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  let d = null;
  try { d = JSON.parse(b64d(m[1])); } catch (e) { return; }
  const g = d && gameById(d.g);
  if (!g || !Array.isArray(d.m)) return;
  const mons = d.m.filter((x) => Array.isArray(x) && MON.has(+x[0])).slice(0, 6).map(([pid, lv, nat, ab, item, mvs, iv, ev, shiny]) => ({ pid: +pid, lv: clampN(lv, 1, 100), nat: String(nat || ''), ab: +ab || 0, item: +item || 0, mv: (mvs || []).map(Number).filter((x) => MOVE.has(x)).slice(0, 4), iv: (iv || []).map(Number).slice(0, 6), ev: (ev || []).map(Number).slice(0, 6), ...(shiny ? { shiny: true } : {}) }));
  if (!mons.length) return;
  mons.forEach((mb) => { if (mb.iv.length !== 6) mb.iv = Array(6).fill(31); if (mb.ev.length !== 6) mb.ev = Array(6).fill(0); });
  const name = String(d.n || t('teamName', 1)).slice(0, 40);
  openSheet(t('sharedTitle'), `<p class="note" style="margin:0 var(--gy) 12px var(--gx);font-size:15px">${esc(t('sharedQ', name, gameName(g)))}</p><div class="card" style="padding:10px 12px">${mons.map((mb) => spr(mb.pid, 48, mb.shiny)).join('')}</div><div class="pad" style="margin-top:14px"><button class="btn" style="width:100%" data-x="add">${esc(t('sharedAdd'))}</button></div>`, async (e) => {
    if (!e.target.closest('[data-x]')) return;
    const arr = teams(), tm = { id: 't' + Date.now().toString(36), name, game: g.id, mons };
    arr.push(tm);
    saveTeams(arr);
    closeSheet();
    if (g.id !== G.id) await setGame(g.id);
    setTab('team');
    push(viewTeam(tm.id), 'team');
  });
}
async function openExport(tm) {
  try { await ensureItems(); } catch (e) { /* export without items */ }
  const txt = teamText(tm);
  openSheet(t('exportTeam'), `<div class="pad"><textarea class="ta" readonly rows="14">${esc(txt)}</textarea><button class="btn" style="width:100%;margin-top:10px" data-x="copy">${esc(t('copy'))}</button><p class="note" style="margin:8px 0 0">${esc(t('exportHint'))}</p></div>`, async (e) => {
    if (!e.target.closest('[data-x="copy"]')) return;
    const ta = $('#sheetBody textarea');
    try { await navigator.clipboard.writeText(txt); toast(t('copied')); } catch (err) { ta.focus(); ta.select(); toast(t('copyManual'), 2500); }
  });
}
function openImport(intoTeam, onNew) {
  openSheet(t('importTeam'), `<div class="pad"><textarea class="ta" rows="12" placeholder="${esc('Pikachu @ Light Ball\nAbility: Static\nLevel: 50\n- Thunderbolt')}"></textarea><button class="btn" style="width:100%;margin-top:10px" data-x="go">${esc(t('importBtn'))}</button><p class="note" style="margin:8px 0 0">${esc(t('importHint'))}</p></div>`, async (e) => {
    if (!e.target.closest('[data-x="go"]')) return;
    try { await ensureItems(); } catch (err) { /* import without items */ }
    const { mons, skipped } = parseTeamText($('#sheetBody textarea').value);
    if (!mons.length) { toast(skipped ? t('importSkipped', skipped) : t('importFail'), 3000); return; }
    const arr = teams();
    let tm = intoTeam ? arr.find((x) => x.id === intoTeam) : null;
    if (!tm) {
      tm = { id: 't' + Date.now().toString(36), name: t('importedName'), game: G.id, mons: [] };
      arr.push(tm);
    }
    tm.mons = tm.mons.concat(mons).slice(0, 6);
    saveTeams(arr);
    closeSheet();
    toast(t('imported', mons.length) + (skipped ? ' · ' + t('importSkipped', skipped) : ''), skipped ? 3500 : 1800);
    if (intoTeam) rerenderAll(); else if (onNew) onNew(tm); else push(viewTeam(tm.id));
  });
}
function openRename(tm, done) {
  openSheet(t('rename'), `<div class="pad"><input class="tinput" type="text" maxlength="40" value="${esc(tm.name)}" aria-label="${esc(t('rename'))}"><button class="btn" style="width:100%;margin-top:10px" data-x="ok">${esc(t('done'))}</button></div>`, (e) => {
    if (!e.target.closest('[data-x="ok"]')) return;
    const name = $('#sheetBody input').value.trim();
    if (name) { tm.name = name; saveTeams(); }
    closeSheet();
    done();
  }, (body) => { const i = body.querySelector('input'); i.focus(); i.select(); });
}
function openDelete(tm, done) {
  openSheet(t('deleteTeam'), `<div class="pad"><p class="txt" style="padding:4px 2px 12px">${esc(t('confirmDelete', tm.name))}</p><button class="btn danger" style="width:100%" data-x="del">${esc(t('deleteTeam'))}</button></div>`, (e) => {
    if (!e.target.closest('[data-x="del"]')) return;
    saveTeams(teams().filter((x) => x.id !== tm.id));
    closeSheet();
    done();
  });
}

