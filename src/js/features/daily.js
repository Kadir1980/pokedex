/* ---------------- Daily Pokémon: one Pokémon a day, the same for everyone, six guesses ---------------- */
// Each wrong guess is compared with the answer (types, generation, height, weight) and opens one more hint.
const DAILY_TRIES = 6;
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1, 2)}-${pad(d.getDate(), 2)}`;
const dayBefore = (k) => { const [y, m, d] = k.split('-').map(Number); return dayKey(new Date(y, m - 1, d - 1)); };
function dailySid(k = dayKey()) {
  const pool = [];
  for (let sid = 1; sid < SP.length; sid++) if (SP[sid] && SP[sid].forms && SP[sid].forms.length && MON.has(SP[sid].forms[0])) pool.push(sid);
  let h = 2166136261; // FNV-1a over the date, so every phone picks the same Pokémon
  for (const ch of 'pokedex-daily:' + k) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return pool[h % pool.length];
}
function dailyState() {
  const k = dayKey(), s = store.get('daily', null);
  return s && s.d === k ? s : { d: k, g: [], done: '' };
}
const dailyStreak = () => store.get('dailystreak', { last: '', n: 0, best: 0 });
// the streak only counts while you keep playing: a missed day shows as 0
const dailyStreakNow = () => { const s = dailyStreak(); return s.last === dayKey() || s.last === dayBefore(dayKey()) ? s.n : 0; };
function dailyFinish(st, ok) {
  st.done = ok ? 'ok' : 'fail';
  const s = dailyStreak(), k = st.d;
  if (s.last !== k) {
    s.n = ok ? (s.last === dayBefore(k) ? s.n + 1 : 1) : 0;
    s.best = Math.max(s.best || 0, s.n);
    s.last = k;
    s.played = (s.played || 0) + 1;
    s.won = (s.won || 0) + (ok ? 1 : 0);
    store.set('dailystreak', s);
  }
}
function viewDaily() { return View({ title: '', back: true, render: renderDaily, route: ['page', 'daily'] }); }
function dailyRow(sid, ans) {
  const g = MON.get(SP[sid].forms[0]), a = MON.get(SP[ans].forms[0]);
  const gt = g.types.filter(Boolean), at = a.types.filter(Boolean);
  const cmp = (x, y) => (x === y ? 'dok' : x < y ? 'dup' : 'ddn');
  const arrow = (c) => (c === 'dup' ? '↑' : c === 'ddn' ? '↓' : '✓');
  const cell = (c, label, aria) => `<span class="dc ${c}" aria-label="${esc(aria)}">${esc(label)} <em>${arrow(c)}</em></span>`;
  const types = gt.map((x) => `<span class="dt${at.includes(x) ? ' hit' : ''}" aria-label="${esc(tname(x) + ': ' + t(at.includes(x) ? 'dailyYes' : 'dailyNo'))}">${pill(x, 'xs')}<em>${at.includes(x) ? '✓' : '✗'}</em></span>`).join('');
  const cg = cmp(genOf(sid), genOf(ans)), ch = cmp(g.h, a.h), cw = cmp(g.w, a.w);
  const dir = (c) => t(c === 'dok' ? 'dailySame' : c === 'dup' ? 'dailyHigher' : 'dailyLower');
  return `<div class="dg">${spr(g.pid, 44)}<div class="grow"><b>${esc(spName(sid))}</b><div class="dcs">${types}${cell(cg, t('dailyGen', genOf(sid)), `${t('quizGen')} ${genOf(sid)}: ${dir(cg)}`)}${cell(ch, `${num1(g.h / 10)} m`, `${num1(g.h / 10)} m: ${dir(ch)}`)}${cell(cw, `${num1(g.w / 10)} kg`, `${num1(g.w / 10)} kg: ${dir(cw)}`)}</div></div></div>`;
}
function dailyShare(st) {
  const lines = st.g.map((sid) => (sid === dailySid(st.d) ? '🟩' : '⬛')).join('');
  return t('dailyShareText', st.d, st.done === 'ok' ? st.g.length : 'X', DAILY_TRIES, lines);
}
function renderDaily(v) {
  v.title(t('dailyTitle'));
  clearInterval(v.timer);
  const st = dailyState(), ans = dailySid(st.d), pid = SP[ans].forms[0], done = !!st.done;
  const wrong = st.g.filter((x) => x !== ans).length, hints = quizHints(pid).slice(0, Math.min(wrong, 5) + (done ? 5 : 0));
  const s = dailyStreak(), now = dailyStreakNow();
  const left = () => { const n = new Date(), end = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); const m = Math.max(1, Math.ceil((end - n) / 60000)); return t('dailyNext', Math.floor(m / 60), m % 60); };
  const res = done ? `<div class="qres ${st.done === 'ok' ? 'ok' : 'gave'}"><b>${esc(st.done === 'ok' ? t('dailyWon', st.g.length) : t('quizWas'))}</b><span class="qnm">${esc(monName(pid))}</span></div>
    <div class="pad qbtns"><button class="btn" data-act="share">${esc(t('dailyShare'))}</button><button class="btn sec" data-pid="${pid}">${esc(t('quizOpen'))}</button></div>
    <p class="note dnext">${esc(left())}</p>` : '';
  v.sc.innerHTML = `<div class="qtop"><span>${esc(t('dailyStreak'))} <b>${now}</b></span><span>${esc(t('quizBest'))} <b>${s.best || 0}</b></span><span>${esc(t('dailyTry'))} <b>${Math.min(st.g.length + (done ? 0 : 1), DAILY_TRIES)}/${DAILY_TRIES}</b></span></div>
    <div class="qstage${done ? ' open' : ''}">${quizArt(pid, !done)}</div>
    ${res}
    ${done ? '' : `<div class="pad qguess"><label class="search">${ICON.search}<input type="search" placeholder="${esc(t('quizGuess'))}" aria-label="${esc(t('quizGuess'))}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></label><div class="qsug"></div></div>`}
    ${st.g.length ? `<h3 class="sh">${esc(t('dailyGuesses'))}<b>${st.g.length}</b></h3><div class="card dgs">${st.g.slice().reverse().map((x) => dailyRow(x, ans)).join('')}</div>` : `<p class="note">${esc(t('dailyIntro', DAILY_TRIES))}</p>`}
    ${hints.length ? `<h3 class="sh">${esc(t('dailyHints'))}</h3><div class="card qhints">${hints.map(([k, val]) => `<div class="qh"><span>${esc(k)}</span><div>${val}</div></div>`).join('')}</div>` : ''}`;
  v.acts = {
    guess: (b) => {
      const sid = +b.dataset.s, cur = dailyState();
      if (cur.done || cur.g.includes(sid)) { if (cur.g.includes(sid)) toast(t('dailyAgain', spName(sid)), 1200); return; }
      cur.g.push(sid);
      if (sid === ans) dailyFinish(cur, true);
      else if (cur.g.length >= DAILY_TRIES) dailyFinish(cur, false);
      store.set('daily', cur);
      if (document.activeElement) document.activeElement.blur();
      v.render();
      if (!cur.done) toast(t('quizNot', spName(sid)), 1000);
    },
    share: async () => {
      const text = dailyShare(dailyState());
      if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(text); toast(t('dailyCopied')); } catch (e) { openSheet(t('dailyShare'), `<div class="card"><p class="txt" style="white-space:pre-wrap">${esc(text)}</p></div>`); }
    },
  };
  if (done) return;
  const inp = v.sc.querySelector('.qguess input'), sug = v.sc.querySelector('.qsug');
  inp.addEventListener('input', () => { sug.innerHTML = speciesMatch(inp.value).map((sid) => `<button class="chip" data-act="guess" data-s="${sid}">${esc(spName(sid))}</button>`).join(''); });
  inp.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; const m2 = speciesMatch(inp.value); if (m2.length) v.acts.guess({ dataset: { s: m2[0] } }); });
}
