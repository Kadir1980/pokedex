// what "save for offline" keeps: everything except pictures and sounds of features that are switched off
// (shiny sheets, other games' own sprites and the cries are fetched the first time they are needed)
function offlinePaths() {
  return Object.keys(FILES.f).filter((p) => {
    if (p === 'index.html' || p === 'sw.js') return false;
    if (/^img\/(sps|ars)-/.test(p)) return shinyArt();
    const era = p.match(/^img\/era-(\w+)\.webp$/);
    if (era) return eraOn() && (era[1] === G.id || (ERA && ERA[G.id] === era[1]));
    if (/^snd\/cry/.test(p)) return false;
    return true;
  });
}
async function saveOffline(onProg) {
  if (offlineBusy || !FILES) return false;
  offlineBusy = true;
  const paths = offlinePaths();
  let done = 0, failed = 0;
  const q = paths.slice();
  const show = () => { if (onProg) onProg(done, paths.length); };
  show();
  try {
    // the offline worker has to be running, otherwise the saved files would never be used
    await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(new Error('sw')), 8000))]);
    const cache = await caches.open('pdx-files');
    const worker = async () => {
      while (q.length) {
        const p = q.shift();
        try {
          const url = new URL(vq(p), location.href).href;
          if (!(await cache.match(url))) await cache.add(url);
        } catch (e) { failed++; }
        done++;
        show();
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
  } catch (e) { failed = failed || 1; }
  offlineBusy = false;
  if (!failed) store.set('offline', FILES.v);
  for (const k in STACKS) for (const v of STACKS[k]) if (v.o.render === renderSettings) v.render();
  return !failed;
}
// after an update, people who saved everything for offline use are offered to save the new files
async function updateNotice() {
  if (!SWMODE || !FILES) return;
  const saved = store.get('offline', '');
  if (!saved || saved === FILES.v || store.get('offlineSkip', '') === FILES.v) return;
  let bytes = 0;
  try {
    const c = await caches.open('pdx-files');
    for (const p of offlinePaths()) {
      if (!(await c.match(new URL(`${p}?v=${FILES.f[p]}`, location.href).href))) bytes += (FILES.s && FILES.s[p]) || 1;
    }
  } catch (e) { return; }
  if (!bytes) { store.set('offline', FILES.v); return; }
  const el = document.createElement('div');
  el.className = 'upd';
  el.setAttribute('role', 'status');
  el.innerHTML = `<div class="grow"><b>${esc(t('updTitle'))}</b><span>${esc(t('updText', kb(bytes)))}</span></div><button class="btn sm" data-u="save">${esc(t('updSave'))}</button><button class="updx" data-u="later" aria-label="${esc(t('updLater'))}">${ICON.close}</button>`;
  $('#app').appendChild(el);
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-u]');
    if (!b) return;
    if (b.dataset.u === 'later') { store.set('offlineSkip', FILES.v); el.remove(); return; }
    b.disabled = true;
    const span = el.querySelector('span');
    const ok = await saveOffline((a, n) => { span.textContent = t('offlineProg', a, n); });
    if (ok) { el.remove(); toast(t('offlineDone')); } else { span.textContent = t('offlineFail'); b.disabled = false; }
  });
}
// Home Screen apps stay open for days: look for a new version now and then, and when the app comes back
let updSeen = '', updLast = 0;
async function checkUpdate() {
  if (!SWMODE || !FILES || document.visibilityState === 'hidden' || Date.now() - updLast < 60000) return;
  updLast = Date.now();
  try {
    const r = await fetch('files.json', { cache: 'no-store' });
    if (!r.ok) return;
    const f = await r.json();
    if (f && f.v && f.v !== FILES.v && f.v !== updSeen) { updSeen = f.v; showReload(); }
    if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then((reg) => reg && reg.update()).catch(() => { /* offline */ });
  } catch (e) { /* offline: try again later */ }
}
function showReload() {
  document.querySelectorAll('.upd').forEach((x) => x.remove());
  const el = document.createElement('div');
  el.className = 'upd';
  el.setAttribute('role', 'status');
  el.innerHTML = `<div class="grow"><b>${esc(t('newVersion'))}</b><span>${esc(t('newVersionSub'))}</span></div><button class="btn sm" data-u="reload">${esc(t('reload'))}</button><button class="updx" data-u="later" aria-label="${esc(t('updLater'))}">${ICON.close}</button>`;
  $('#app').appendChild(el);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-u]');
    if (!b) return;
    if (b.dataset.u === 'later') el.remove();
    else { saveNav(); location.reload(); }
  });
}
