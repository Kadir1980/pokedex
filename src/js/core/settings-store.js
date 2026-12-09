/* ---------------- saved settings ---------------- */
// localStorage keeps settings on the phone; on the Claude page they are also kept in its per-person storage,
// because that page's own browser storage can be cleared when the app closes.
const remote = {
  ref: null, timer: 0, due: 0, busy: false, dirty: false, last: '',
  save(k) {
    if (!this.ref) return;
    const due = Date.now() + (k === 'nav' ? 5000 : 1200); // screen changes are written less often
    if (this.timer && this.due <= due) return;
    clearTimeout(this.timer);
    this.due = due;
    this.timer = setTimeout(() => { this.timer = 0; this.flush(); }, due - Date.now());
  },
  async flush() {
    if (!this.ref) return;
    if (this.busy) { this.dirty = true; return; }
    const body = JSON.stringify(store.mem);
    if (body === this.last) return;
    this.busy = true;
    try { await this.ref.set({ s: body }); this.last = body; } catch (e) { if (e && ['invalid_argument', 'revoked', 'not_granted', 'capability_disabled', 'capability_removed'].includes(e.code)) this.ref = null; }
    this.busy = false;
    if (this.dirty) { this.dirty = false; this.save(); }
  },
};
const store = {
  mem: {},
  init() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('pdx.')) { try { this.mem[k.slice(4)] = JSON.parse(localStorage.getItem(k)); } catch (e) { /* skip */ } }
      }
    } catch (e) { /* storage unavailable */ }
  },
  get(k, d) { return k in this.mem ? this.mem[k] : d; },
  set(k, v) {
    this.mem[k] = v;
    try { localStorage.setItem('pdx.' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ }
    remote.save(k);
  },
  merge(saved) {
    for (const k in saved) {
      this.mem[k] = saved[k];
      try { localStorage.setItem('pdx.' + k, JSON.stringify(saved[k])); } catch (e) { /* storage unavailable */ }
    }
  },
};
store.init();

