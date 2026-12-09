/* ---------------- haptics ---------------- */
// A light tick on the taps that change something: switches, segmented controls, tabs, picking
// from a sheet. Safari on iOS 18+ has no vibration API but ticks when a switch is toggled, so a
// hidden <input type="checkbox" switch> is toggled from inside the tap; elsewhere navigator.vibrate.
const hapticsOn = () => store.get('haptics', true);
let hapticEl = null;
function haptic() {
  if (!hapticsOn()) return;
  if (navigator.vibrate && !/iP(hone|ad|od)/.test(navigator.userAgent)) { try { navigator.vibrate(8); } catch (e) { /* not allowed */ } return; }
  if (!hapticEl) {
    hapticEl = document.createElement('label');
    hapticEl.setAttribute('aria-hidden', 'true');
    hapticEl.style.cssText = 'position:fixed;left:-100px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
    hapticEl.innerHTML = '<input type="checkbox" switch tabindex="-1">';
    hapticEl.addEventListener('click', (e) => e.stopPropagation());
    document.body.appendChild(hapticEl);
  }
  hapticEl.click();
}
// taps that tick: they must run inside the tap itself, so this listens before the app's handlers
const HAPTIC_TAPS = '[role=switch], .seg button, .tabbar button, #sheetBody [data-x], #sheetBody [data-q], #sheetBody .row, [data-haptic]';
document.addEventListener('click', (e) => {
  if (!e.isTrusted || !e.target.closest) return;
  const el = e.target.closest(HAPTIC_TAPS);
  if (el && !el.disabled && !el.closest('[aria-hidden=true]')) haptic();
}, true);
