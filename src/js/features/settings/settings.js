/* ---------------- more ---------------- */
const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
let offlineBusy = false;
function viewSettings() { return View({ title: '', back: true, large: true, render: renderSettings, route: ['page', 'settings'] }); }
function renderSettings(v) {
  v.title(t('settings'));
  const it = (go, color, icon, title, sub) => `<button class="lrow" data-go="${go}"><span class="ic" style="background:${color}">${icon}</span><span class="grow">${esc(title)}<small>${esc(sub)}</small></span>${ICON.chev}</button>`;
  const off = store.get('offline', '');
  const offSub = offlineBusy ? '…' : !FILES ? t('offlineSub') : off === FILES.v ? t('offlineSaved') : off ? t('offlineUpdate') : t('offlineSub');
  v.sc.innerHTML = `<div class="lt"><h2>${esc(t('settings'))}</h2></div>
  <div class="list">
    <div class="lrow"><span class="ic" style="background:#2F6BD6"><svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.6"><circle cx="10" cy="10" r="7.5"/><path d="M2.5 10h15M10 2.5c2.2 2.3 2.2 12.7 0 15M10 2.5c-2.2 2.3-2.2 12.7 0 15"/></svg></span><span class="grow">${esc(t('language'))}</span><div class="seg mini" role="group" aria-label="${esc(t('language'))}"><button data-act="lang" data-l="en" class="${LANG === 'en' ? 'on' : ''}">English</button><button data-act="lang" data-l="de" class="${LANG === 'de' ? 'on' : ''}">Deutsch</button></div></div>
    <button class="lrow" data-act="game"><span class="ic" style="background:none">${dots(G)}</span><span class="grow">${esc(t('game'))}<small>${esc(gameName(G))}</small></span>${ICON.chev}</button>
    ${SWMODE && FILES ? `<button class="lrow" data-act="offline"><span class="ic" style="background:#34A853"><svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3v10M6 9l4 4 4-4M4 16h12"/></svg></span><span class="grow">${esc(t('offline'))}<small class="offsub">${esc(offSub)}</small></span>${off === FILES.v ? ICON.check : ''}</button>` : ''}
    ${!standalone() && !IN_CLAUDE ? `<div class="lrow"><span class="ic" style="background:#636366"><svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 12V3M6.5 6.5L10 3l3.5 3.5M5 9H4v8h12V9h-1"/></svg></span><span class="grow">${esc(t('install'))}<small>${esc(t('installSub'))}</small></span></div>` : ''}
    <button class="lrow" data-act="runon" role="switch" aria-checked="${runOn()}"><span class="ic" style="background:#C2410C"><svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17V3.5M5 4h9l-2 3 2 3H5"/></svg></span><span class="grow">${esc(t('runTitle'))}<small>${esc(t('runOnSub'))}</small></span><span class="sw${runOn() ? ' on' : ''}" aria-hidden="true"></span></button>
    <button class="lrow" data-act="livedex" role="switch" aria-checked="${liveDex()}"><span class="ic" style="background:#1f9d55"><svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10.5l3.2 3.2L15 6.5"/></svg></span><span class="grow">${esc(t('liveDex'))}<small>${esc(t('liveDexSub'))}</small></span><span class="sw${liveDex() ? ' on' : ''}" aria-hidden="true"></span></button>
    <button class="lrow" data-act="era" role="switch" aria-checked="${eraOn()}"><span class="ic" style="background:#6D5BD0"><svg viewBox="0 0 20 20" fill="#fff" aria-hidden="true"><path d="M4 4h4v4H4zM8 8h4v4H8zM12 4h4v4h-4zM4 12h4v4H4zM12 12h4v4h-4z"/></svg></span><span class="grow">${esc(t('eraSprites'))}<small>${esc(t('eraSpritesSub'))}</small></span><span class="sw${eraOn() ? ' on' : ''}" aria-hidden="true"></span></button>
    <button class="lrow" data-act="bsound" role="switch" aria-checked="${sndOn()}"><span class="ic" style="background:#E5345C"><svg viewBox="0 0 20 20" fill="#fff" stroke="#fff" stroke-width="1.6" stroke-linecap="round"><path d="M3 7.5h3l4-3.5v12l-4-3.5H3z" stroke="none"/><path d="M13 7a4 4 0 010 6M15.2 5a7 7 0 010 10" fill="none"/></svg></span><span class="grow">${esc(t('bSound'))}<small>${esc(t('bSoundSub'))}</small></span><span class="sw${sndOn() ? ' on' : ''}" aria-hidden="true"></span></button>
    <button class="lrow" data-act="haptics" role="switch" aria-checked="${hapticsOn()}"><span class="ic" style="background:#0A84FF"><svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="3" width="7" height="14" rx="1.8"/><path d="M3.5 7.5v5M16.5 7.5v5"/></svg></span><span class="grow">${esc(t('haptics'))}<small>${esc(t('hapticsSub'))}</small></span><span class="sw${hapticsOn() ? ' on' : ''}" aria-hidden="true"></span></button>
  </div>
  <div class="list" style="margin-top:24px">
    <button class="lrow" data-act="backup"><span class="ic" style="background:#30B0C7"><svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13V3M6.5 6.5L10 3l3.5 3.5M4 11v5h12v-5"/></svg></span><span class="grow">${esc(t('backupTeams'))}<small>${esc(t('backupTeamsSub'))}</small></span>${ICON.chev}</button>
    <button class="lrow" data-act="restore"><span class="ic" style="background:#30B0C7"><svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3v10M6.5 9.5L10 13l3.5-3.5M4 11v5h12v-5"/></svg></span><span class="grow">${esc(t('restoreTeams'))}<small>${esc(t('restoreTeamsSub'))}</small></span>${ICON.chev}</button>
  </div>
  <div class="list" style="margin-top:24px">
    ${it('about', '#636366', '<svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><circle cx="10" cy="10" r="7.5"/><path d="M10 9v5M10 6.2v.1"/></svg>', t('about'), t('aboutSub'))}
  </div>`;
  v.acts = {
    lang: (b) => setLang(b.dataset.l),
    livedex: () => { store.set('livedex', !liveDex()); rerenderAll(); },
    era: () => { const on = !eraOn(); store.set('eraSprites', on); if (on) eraLoad(); rerenderAll(); },
    runon: () => { store.set('runon', !runOn()); rerenderAll(); },
    haptics: () => { store.set('haptics', !hapticsOn()); v.render(); },
    backup: () => backupTeams(),
    restore: () => restoreTeams(),
    bsound: () => { const on = !sndOn(); store.set('bsound', on); if (on) { sndInit(); sfx('toggle', { on: true }); } v.render(); },
    offline: (row) => {
      const sub = row.querySelector('.offsub');
      saveOffline((a, n) => { sub.textContent = t('offlineProg', a, n); }).then((ok) => { if (ok) { toast(t('offlineDone')); document.querySelectorAll('.upd').forEach((x) => x.remove()); } else toast(t('offlineFail'), 3500); });
    },
  };
}
