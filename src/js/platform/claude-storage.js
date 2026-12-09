/* ---------------- Claude page storage (only there) ---------------- */
// Ask the Claude page for this person's saved settings: resolves {ref, saved} or null.
function fetchRemote() {
  return (async () => {
    let cl = null;
    for (let i = 0; i < 30 && !cl; i++) {
      if (window.claude && typeof window.claude.use === 'function') cl = window.claude;
      else await new Promise((r) => setTimeout(r, 100));
    }
    if (!cl) return null;
    const [db, user] = await Promise.all([cl.use('db'), cl.use('user')]);
    if (!db || !user) return null;
    const uid = await user.id();
    if (!uid) return null;
    const ref = db.doc('data/users/' + uid + '/settings');
    const snap = await ref.get();
    let saved = null;
    if (snap.exists) { try { saved = JSON.parse((snap.data() || {}).s || 'null'); } catch (e) { saved = null; } }
    return { ref, saved, body: snap.exists ? (snap.data() || {}).s || '' : '' };
  })().catch(() => null);
}
// Saved settings that arrive after the first screen: switch to them once.
async function applyLateRemote(r) {
  if (!r) return;
  remote.ref = r.ref;
  remote.last = r.body;
  if (!r.saved || typeof r.saved !== 'object') { remote.save(); return; }
  if (JSON.stringify(r.saved) === JSON.stringify(store.mem)) return;
  try {
    store.merge(r.saved);
    if (store.get('game', G.id) !== G.id) await loadGame(store.get('game'));
    LANG = store.get('lang', 'en') === 'de' ? 'de' : 'en';
    await ensureDE();
    MC.clear();
    chrome();
    resetStacks();
    restoreNav();
  } catch (e) { /* keep what is on screen */ }
}

