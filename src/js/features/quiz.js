/* ---------------- who's that Pokémon? ---------------- */
// 30 seconds per Pokémon, a new hint every 5 seconds; the faster the answer, the more points
const QUIZ_MS = 30000, HINT_MS = 5000;
const GEN_END = [151, 251, 386, 493, 649, 721, 809, 905, 1025];
const genOf = (sid) => { const k = GEN_END.findIndex((n) => sid <= n); return k < 0 ? 9 : k + 1; };
function quizPool() {
  const out = new Set();
  if (store.get('quizpool', 'game') === 'game') for (const d of G.dex) for (const [, sid] of C.dex[d[0]] || []) if (SP[sid]) out.add(sid);
  if (!out.size) for (let sid = 1; sid < SP.length; sid++) if (SP[sid] && SP[sid].forms && SP[sid].forms.length) out.add(sid);
  return [...out];
}
function quizArt(pid, hidden) {
  const m = MON.get(pid), [sh, x, y] = apos(m.idx, ARP, ARC);
  return `<i class="art a${sh}${hidden ? ' sil' : ''}" style="background-position:${x}% ${y}%" role="img" aria-label="${esc(hidden ? t('quizHidden') : monName(pid))}"></i>`;
}
function quizHints(pid) {
  const m = MON.get(pid), sid = m.sid, nm = monName(pid);
  const names = [nm, SP[sid].name, spName(sid)].filter(Boolean).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const fl = flavorOf(sid), entry = fl.length ? fl[0][1].replace(new RegExp(names.join('|'), 'gi'), '???') : '';
  const letters = [...nm].map((ch, k) => (k === 0 ? ch : /[\s.-]/.test(ch) ? ch : '_')).join(' ');
  return [
    [t('quizType'), pills(typesOf(m), 'sm')],
    [t('quizGen'), esc(`${genOf(sid)} · ${t('regions')[genOf(sid) - 1]}`)],
    [t('quizCat'), esc(`${genus(sid)} · ${num1(m.h / 10)} m · ${num1(m.w / 10)} kg`)],
    [t('quizName'), `<span class="qlet">${esc(letters)}</span> <small>${esc(t('quizLetters', [...nm].filter((ch) => /\S/.test(ch)).length))}</small>`],
    entry ? [t('quizEntry'), esc(entry)] : [t('ability'), esc(abilOf(m).map((x) => abilName(x.a)).join(', '))],
  ];
}
// name search over every species, so the list does not give away which ones can come up
function speciesMatch(q) {
  const n = norm(q);
  if (!n) return [];
  const hit = [];
  for (let sid = 1; sid < SP.length && hit.length < 30; sid++) {
    if (!SP[sid]) continue;
    const a = norm(spName(sid)), b = norm(SP[sid].name);
    if (a.startsWith(n) || b.startsWith(n)) hit.push([0, sid]);
    else if (n.length > 2 && (a.includes(n) || b.includes(n))) hit.push([1, sid]);
  }
  return hit.sort((x, y) => x[0] - y[0] || spName(x[1]).localeCompare(spName(y[1]), locale())).slice(0, 5).map((x) => x[1]);
}
function viewQuiz() { return View({ title: '', back: true, render: renderQuiz, route: ['page', 'quiz'], state: { phase: 'intro', score: 0, streak: 0, recent: [] } }); }
function renderQuiz(v) {
  const st = v.state;
  v.title(t('quiz'));
  clearInterval(v.timer);
  const best = store.get('quizbest', 0);
  const top = `<div class="qtop"><span>${esc(t('quizScore'))} <b>${st.score}</b></span><span>${esc(t('quizStreak'))} <b>${st.streak}</b></span><span>${esc(t('quizBest'))} <b>${best}</b></span></div>`;
  const pool = store.get('quizpool', 'game');
  if (st.phase === 'intro') {
    v.sc.innerHTML = `<div class="lt"><h2 style="font-size:30px">${esc(t('quiz'))}</h2></div><p class="note" style="margin-top:0">${esc(t('quizIntro'))}</p>
      <div class="pad"><div class="seg" role="group" aria-label="${esc(t('quizPool'))}"><button data-act="pool" data-p="game" class="${pool === 'game' ? 'on' : ''}">${esc(t('quizPoolGame', gameShort(G)))}</button><button data-act="pool" data-p="all" class="${pool === 'all' ? 'on' : ''}">${esc(t('quizPoolAll'))}</button></div>
      <button class="btn" style="width:100%;margin-top:16px" data-act="go">${esc(t('quizStart'))}</button></div>${best ? `<p class="note">${esc(t('quizBestNote', best))}</p>` : ''}`;
    v.acts = {
      pool: (b) => { store.set('quizpool', b.dataset.p); v.render(); },
      go: () => quizNext(v),
    };
    return;
  }
  const pid = st.pid, hints = quizHints(pid), done = st.phase === 'done';
  const left = Math.max(0, QUIZ_MS - st.t);
  v.sc.innerHTML = `${top}<div class="qstage${done ? ' open' : ''}">${quizArt(pid, !done)}</div>
    ${done ? `<div class="qres ${st.result}"><b>${esc(st.result === 'ok' ? t('quizRight') : st.result === 'time' ? t('quizTimeUp') : t('quizWas'))}</b><span class="qnm">${esc(monName(pid))}</span>${st.result === 'ok' ? `<span class="qpts">${esc(t('quizPts', st.pts))}</span>` : ''}</div>
      <div class="pad qbtns"><button class="btn" data-act="next">${esc(t('quizNext'))}</button><button class="btn sec" data-pid="${pid}">${esc(t('quizOpen'))}</button></div>`
    : `<div class="qtime" role="timer" aria-label="${esc(t('quizLeft', Math.ceil(left / 1000)))}"><i style="width:${(left / QUIZ_MS) * 100}%"></i></div><div class="qsec"><span>${Math.ceil(left / 1000)} s</span><span class="qnext"></span></div>
      <div class="pad qguess"><label class="search">${ICON.search}<input type="search" placeholder="${esc(t('quizGuess'))}" aria-label="${esc(t('quizGuess'))}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></label><div class="qsug"></div>${st.wrong.length ? `<div class="qwrong">${st.wrong.map((x) => `<s>${esc(spName(x))}</s>`).join('')}</div>` : ''}</div>`}
    <div class="card qhints">${hints.map(([k, val], i) => `<div class="qh"${done || st.t >= (i + 1) * HINT_MS ? '' : ' hidden'}><span>${esc(k)}</span><div>${val}</div></div>`).join('')}${done ? '' : `<p class="qwait"${st.t >= HINT_MS ? ' hidden' : ''}>${esc(t('quizFirstHint'))}</p>`}</div>
    ${done ? '' : `<div class="pad" style="margin-top:12px"><button class="btn sec" style="width:100%" data-act="giveup">${esc(t('quizGiveUp'))}</button></div>`}`;
  v.acts = {
    next: () => quizNext(v),
    giveup: () => quizEnd(v, 'gave'),
    guess: (b) => quizGuess(v, +b.dataset.s),
  };
  if (done) return;
  const inp = v.sc.querySelector('.qguess input'), sug = v.sc.querySelector('.qsug');
  const match = speciesMatch;
  inp.addEventListener('input', () => { sug.innerHTML = match(inp.value).map((sid) => `<button class="chip" data-act="guess" data-s="${sid}">${esc(spName(sid))}</button>`).join(''); });
  inp.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; const m2 = match(inp.value); if (m2.length) quizGuess(v, m2[0]); });
  // the clock only runs while this page is on screen
  let last = performance.now();
  const tabOf = () => Object.keys(STACKS).find((k) => STACKS[k].includes(v));
  v.timer = setInterval(() => {
    const now = performance.now(), dt = now - last;
    last = now;
    if (!v.el.isConnected || st.phase !== 'play') { clearInterval(v.timer); return; }
    if (document.hidden || tabOf() !== TAB || STACKS[TAB][STACKS[TAB].length - 1] !== v) return;
    st.t += dt;
    const rest = Math.max(0, QUIZ_MS - st.t);
    const bar = v.sc.querySelector('.qtime i');
    if (bar) { bar.style.width = (rest / QUIZ_MS) * 100 + '%'; bar.parentNode.classList.toggle('low', rest < 10000); }
    const sec = v.sc.querySelector('.qsec span');
    if (sec) sec.textContent = Math.ceil(rest / 1000) + ' s';
    const nx = v.sc.querySelector('.qnext'), k = Math.floor(st.t / HINT_MS);
    if (nx) nx.textContent = k < 5 ? t('quizHintIn', Math.ceil(((k + 1) * HINT_MS - st.t) / 1000)) : '';
    v.sc.querySelectorAll('.qh').forEach((el, i) => { if (el.hidden && st.t >= (i + 1) * HINT_MS) { el.hidden = false; el.classList.add('new'); } });
    const w = v.sc.querySelector('.qwait');
    if (w && st.t >= HINT_MS) w.hidden = true;
    if (rest <= 0) quizEnd(v, 'time');
  }, 200);
}
function quizNext(v) {
  const st = v.state, pool = quizPool().filter((x) => !st.recent.includes(x));
  const sid = pool[Math.floor(Math.random() * pool.length)] || 25;
  st.recent = [sid, ...st.recent].slice(0, 30);
  Object.assign(st, { phase: 'play', pid: SP[sid].forms[0], t: 0, wrong: [], result: '', pts: 0 });
  v.render();
  v.sc.scrollTop = 0;
}
function quizGuess(v, sid) {
  const st = v.state;
  if (st.phase !== 'play') return;
  if (sid === MON.get(st.pid).sid) {
    st.pts = Math.max(1, Math.ceil((QUIZ_MS - st.t) / 1000));
    st.score += st.pts;
    st.streak++;
    if (st.streak > store.get('quizbest', 0)) store.set('quizbest', st.streak);
    quizEnd(v, 'ok');
    return;
  }
  if (!st.wrong.includes(sid)) st.wrong.push(sid);
  toast(t('quizNot', spName(sid)), 1200);
  v.render();
  const inp = v.sc.querySelector('.qguess input');
  if (inp) { inp.focus(); inp.closest('.search').classList.add('shake'); }
}
function quizEnd(v, result) {
  const st = v.state;
  if (st.phase !== 'play') return;
  clearInterval(v.timer);
  if (result !== 'ok') st.streak = 0;
  st.phase = 'done';
  st.result = result;
  if (document.activeElement) document.activeElement.blur();
  v.render();
}

