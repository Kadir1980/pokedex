// Clicks through the app in a phone-sized Chromium and fails on any script error or a screen that
// doesn't show what it should. Runs in GitHub Actions ("App tests") on every pull request.
//
//   python3 -m http.server 8765 &            (in the repo root)
//   node tests/smoke.mjs [http://localhost:8765/index.html]
//
// Needs the playwright package with Chromium (npm i playwright && npx playwright install chromium).
import playwright from 'playwright';

const { chromium } = playwright;

const URL = process.argv[2] || 'http://localhost:8765/index.html';
const results = [];
let failed = 0;

// inside: p.evaluate can look at what the app keeps to itself, through window.inside(code)
async function page(browser, { game = 'sv', lang = 'de', nav = null, teams = null, dark = false, inside = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: dark ? 'dark' : 'light', hasTouch: true, serviceWorkers: inside ? 'block' : 'allow' });
  const p = await ctx.newPage();
  if (inside) await p.route(/\/(index\.html)?(\?[^/]*)?$/, async (route) => { const a = await route.fetch(), h = await a.text(), i = h.lastIndexOf('}', h.lastIndexOf('</script>')); await route.fulfill({ response: a, body: `${h.slice(0, i)}\nwindow.inside = (c) => eval(c);\n${h.slice(i)}` }); });
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) p.errors.push(m.text()); });
  await p.goto(URL);
  await p.evaluate(([g, l, n, tm]) => {
    localStorage.clear();
    localStorage.setItem('pdx.game', JSON.stringify(g));
    localStorage.setItem('pdx.lang', JSON.stringify(l));
    localStorage.setItem('pdx.bsound', 'false');
    localStorage.setItem('pdx.bspeed', '3');
    if (n) localStorage.setItem('pdx.nav', JSON.stringify(n));
    if (tm) localStorage.setItem('pdx.teams', JSON.stringify(tm));
  }, [game, lang, nav, teams]);
  await p.reload();
  await p.waitForSelector('#splash', { state: 'detached', timeout: 30000 });
  await p.waitForTimeout(600);
  return p;
}
const top = (p, tab) => p.locator(`#tab-${tab} .view`).last();
const textOf = async (p, tab) => (await top(p, tab).innerText()).replace(/\s+/g, ' ');

async function test(name, fn, browser) {
  let p = null;
  try {
    p = await fn(browser);
    if (p && p.errors && p.errors.length) throw new Error('script errors: ' + p.errors.join(' | '));
    results.push(['ok', name]);
  } catch (e) {
    failed++;
    results.push(['FAIL', name, String(e && e.message || e).slice(0, 400)]);
  } finally {
    if (p) await p.context().close();
  }
}
function expect(cond, msg) { if (!cond) throw new Error(msg); }
// the Check tab folds its findings per Pokémon: open all groups
async function openAll(v) {
  const b = v.locator('[data-act=ckgrp][data-g=all]');
  await b.waitFor({ timeout: 15000 });
  if (/aufklappen|Open all/.test(await b.innerText())) { await b.click(); await v.page().waitForTimeout(300); }
}

const TEAM = [{ id: 'tA', name: 'Test', game: 'sv', mons: [
  { pid: 248, lv: 60, nat: 'Adamant', ab: 45, item: 234, mv: [446, 444, 157, 89], iv: Array(6).fill(31), ev: [0, 252, 0, 0, 4, 252] },
  { pid: 94, lv: 60, nat: 'Timid', ab: 130, item: 270, mv: [247, 95, 261, 92], iv: Array(6).fill(31), ev: [0, 0, 0, 252, 4, 252] }] }];

// Battle Frontier: a started run in Kanto; again(code) changes the saved run `r` and opens the app on it.
// `door(kind)` in that code turns a room next door into one of that kind.
async function frontierRun(b, rank = 0, more = {}) {
  const p = await page(b, { ...more, game: 'rb', nav: { tab: 'hub', st: { hub: [['page', 'frontier']] } } });
  await p.evaluate((k) => { localStorage.setItem('pdx.fr.meta', '{"rank":3}'); localStorage.setItem('pdx.fr.rank', k); }, String(rank));
  await p.reload();
  await p.waitForSelector('#splash', { state: 'detached' });
  const v = top(p, 'hub'), run = () => p.evaluate(() => JSON.parse(localStorage.getItem('pdx.fr.run')));
  const again = async (f) => {
    await p.evaluate((src) => {
      const r = JSON.parse(localStorage.getItem('pdx.fr.run')), N = r.map.nodes;
      const door = (k) => { N.forEach((x) => { if (x.k === k) x.k = 'event'; }); const n = N[N[0].to[0]], { x, y, px, py, w, to, d } = n; for (const q of Object.keys(n)) delete n[q]; Object.assign(n, { x, y, px, py, w, to, d, k }); r.map.at = r.map.prev = r.node = 0; r.phase = 'map'; r.sign = ''; r.queue = []; return n; };
      new Function('r', 'door', 'N', src)(r, door, N);
      localStorage.setItem('pdx.fr.run', JSON.stringify(r));
    }, f);
    await p.reload();
    await p.waitForSelector('#splash', { state: 'detached' });
  };
  await v.locator('[data-act=frstart]').click();
  await v.locator('[data-act=frgo], [data-act=frcard]').first().waitFor({ timeout: 20000 });
  return { p, v, run, again };
}

// start the fight on the page and wait: it runs by itself, and the page after it comes by itself
async function frontierFight(p, v, run) {
  await v.locator('[data-act=frfight], [data-act=frmeet]').first().click();
  await v.locator('.fa').waitFor({ timeout: 30000 });
  const go = v.locator('[data-act=fago]');
  if (await go.count()) await go.click();
  for (let i = 0; i < 400 && (await run()).phase === 'battle'; i++) await p.waitForTimeout(250);
  await v.locator('.fa').waitFor({ state: 'detached', timeout: 15000 });
}

// the rules of these fights without the pictures. The code gets who(pid, level, moves), make(mine, foes, more), which returns a
// fight F, and go(F, seconds, each), which lets it run and returns everything that happened
async function frontierRules(b, code) {
  const p = await page(b, { game: 'rb', lang: 'en', inside: true });
  return [p, await p.evaluate((src) => window.inside(`(async () => {
    await Promise.all([ensureItems(), faNeed()]);
    await frLoad(frRegion('paldea'));
    const run = { r: 'paldea', party: [], rank: 0, floor: 3, bag: {}, charms: [], sign: '', st: { w: 0 }, lost: [] };
    const who = (pid, lv, m, more = {}) => ({ ...faSpec(run, { pid, lv, m, nat: 1, b: [] }, { iv: 15 }), ab: '', ...more });
    const make = (mine, foes, more = {}) => faMake({ mine, foes, h: 300, gen: 9, max: [3, 3], ...more });
    const go = (F, sec, each) => { const all = F.ev.splice(0); if (!F.open) faOpen(F); for (let i = 0; i < sec * 60 && !F.over; i++) { faStep(F, 1 / 60); all.push(...F.ev.splice(0)); if (each) each(F); } return all; };
    ${src}
  })()`), code)];
}

const tests = [
  ['start page in German and English, light and dark', async (b) => {
    for (const [lang, dark, word] of [['de', false, 'Start'], ['en', true, 'Home']]) {
      const p = await page(b, { lang, dark });
      expect((await textOf(p, 'hub')).includes(word), `start page has no "${word}"`);
      expect(await p.locator('#tab-hub .tile').count() >= 5, 'start page tiles missing');
      if (p.errors.length) return p;
      await p.context().close();
    }
    return null;
  }],
  ['every tab opens', async (b) => {
    const p = await page(b);
    for (const tab of ['dex', 'team', 'hub']) {
      await p.click(`.tabbar button[data-tab=${tab}]`);
      await p.waitForTimeout(300);
      expect(await p.locator(`#tab-${tab}`).isVisible(), `tab ${tab} not shown`);
    }
    return p;
  }],
  ['Pokédex search and a Pokémon page', async (b) => {
    const p = await page(b);
    await p.click('.tabbar button[data-tab=dex]');
    await p.locator('#tab-dex input[type=search]').first().fill('pika');
    await p.waitForTimeout(500);
    await p.locator('#tab-dex .row:visible').first().click();
    await p.waitForTimeout(900);
    expect((await textOf(p, 'dex')).includes('Pikachu'), 'Pikachu page did not open');
    return p;
  }],
  ['item page lists where to find it', async (b) => {
    const p = await page(b, { nav: { tab: 'hub', st: { hub: [['item', 230]] } } });
    await p.waitForTimeout(1500);
    const txt = await textOf(p, 'hub');
    expect(txt.includes('Muschelglocke'), 'Shell Bell page did not open');
    expect(txt.includes('Fundorte') || txt.includes('Wo zu finden'), 'no locations section');
    return p;
  }],
  ['move and ability pages', async (b) => {
    const p = await page(b, { lang: 'en', nav: { tab: 'hub', st: { hub: [['move', 85]] } } });
    expect((await textOf(p, 'hub')).includes('Thunderbolt'), 'move page did not open');
    return p;
  }],
  ['team builder: add a Pokémon, search stays at the top', async (b) => {
    const p = await page(b);
    await p.click('.tabbar button[data-tab=team]');
    await p.locator('#tab-team button:visible', { hasText: 'Neues Team' }).first().click();
    await p.waitForTimeout(500);
    await p.locator('#tab-team .slot:visible, #tab-team .addbtn:visible').first().click();
    await p.waitForTimeout(500);
    const card = p.locator('#sheet .card2');
    const top0 = (await card.boundingBox()).y;
    await p.fill('#sheetBody input[type=search]', 'pikachu');
    await p.waitForTimeout(200);
    expect(Math.abs((await card.boundingBox()).y - top0) < 2, 'sheet moved while typing');
    await p.locator('#sheetBody .row:visible').first().click();
    await p.waitForTimeout(700);
    expect((await p.evaluate(() => localStorage.getItem('pdx.teams'))).includes('"pid":25'), 'Pikachu not saved in the team');
    return p;
  }],
  ['team check: a shared move goes to whoever suits it, and a suggestion swaps in', async (b) => {
    const M = (pid, mv) => ({ pid, lv: 50, nat: 'Hardy', ab: 0, item: 0, mv, iv: Array(6).fill(31), ev: Array(6).fill(0) });
    const teams = [{ id: 'tH', name: 'Check', game: 'hgss', mons: [M(6, [19, 53, 337, 163]), M(130, [19, 127, 57, 423]), M(131, [57, 58, 34])] }];
    const p = await page(b, { game: 'hgss', teams, nav: { tab: 'team', st: { team: [['team', 'tH']] } } });
    const v = top(p, 'team');
    await openAll(v);
    await v.locator('.card.ck').first().waitFor({ timeout: 10000 });
    const txt = (await v.innerText()).replace(/\s+/g, ' ');
    expect(/Glurak und Garados haben beide Fliegen/.test(txt), 'shared Fly not found: ' + txt.slice(0, 300));
    expect(/Passt besser zu Garados/.test(txt), 'Fly should suit Gyarados (Attack)');
    expect(/Stärke \d+/.test(await v.locator('.ckwhy').first().innerText()), 'no reason under a suggested move');
    const btn = v.locator('[data-act=ckswap][data-i="0"][data-from="19"]').first();
    const to = +(await btn.getAttribute('data-to'));
    await btn.click();
    await p.waitForTimeout(300);
    const mv = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.teams'))[0].mons[0].mv);
    expect(!mv.includes(19) && mv.includes(to), 'swap did not happen: ' + JSON.stringify(mv));
    expect(!/Glurak und Garados haben beide Fliegen/.test(await v.innerText()), 'the card should be gone after the swap');
    // a role chosen by hand is kept and shown
    await v.locator('[data-act=ckrole]').nth(2).click();
    await p.locator('#sheetBody [data-r=sweep]').click();
    await p.waitForTimeout(300);
    expect(await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.teams'))[0].mons[2].role) === 'sweep', 'chosen role not saved');
    expect(/Sweeper/.test(await v.locator('[data-act=ckrole]').nth(2).innerText()), 'chosen role not shown');
    return p;
  }],
  ['team check: from four Tackles each to a balanced team by following the suggestions', async (b) => {
    const team = [908, 911, 914, 445, 282, 823].map((pid) => ({ pid, lv: 50, nat: 'Hardy', ab: 0, item: 0, mv: [33, 33, 33, 33], iv: Array(6).fill(31), ev: Array(6).fill(0) }));
    const p = await page(b, { teams: [{ id: 'tK', name: 'Tackle', game: 'sv', mons: team }], nav: { tab: 'team', st: { team: [['team', 'tK']] } } });
    const v = top(p, 'team');
    await openAll(v);
    let n = 0;
    for (; n < 50 && await v.locator('[data-act=ckswap]').count(); n++) { await v.locator('[data-act=ckswap]').first().click(); await p.waitForTimeout(80); }
    expect(n < 50, 'the suggestions go round in circles');
    const mons = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.teams'))[0].mons);
    expect(!mons.some((m) => m.mv.includes(33)), 'Tackle left: ' + JSON.stringify(mons.map((m) => m.mv)));
    expect(mons.every((m) => new Set(m.mv).size === 4), 'a member ended with a move twice');
    expect(mons.some((m) => m.mv.includes(14) || m.mv.includes(349)), 'no sweeper got a set-up move');
    expect((await v.locator('.ckrk').allInnerTexts()).includes('Sweeper'), 'roles card missing');
    await p.locator('[data-act=tt][data-k=cov]').click();
    await p.waitForTimeout(300);
    expect(!(await v.locator('.covcell.gap').count()), 'types left that nobody hits super effectively');
    return p;
  }],
  ['team check: improve all in one tap, and undo it', async (b) => {
    const team = [908, 911, 914, 445, 282, 823].map((pid) => ({ pid, lv: 50, nat: 'Hardy', ab: 0, item: 0, mv: [33, 33, 33, 33], iv: Array(6).fill(31), ev: Array(6).fill(0) }));
    const p = await page(b, { teams: [{ id: 'tO', name: 'Opt', game: 'sv', mons: team }], nav: { tab: 'team', st: { team: [['team', 'tO']] } } });
    const v = top(p, 'team');
    await v.locator('[data-act=ckopt]').click();
    await p.waitForTimeout(500);
    const mons = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.teams'))[0].mons);
    expect(!mons.some((m) => m.mv.includes(33)), 'Tackle left: ' + JSON.stringify(mons.map((m) => m.mv)));
    expect(mons.every((m) => m.item && m.ev.some(Boolean)), 'items or EVs missing after improving');
    expect(mons.map((m) => m.pid).join() === team.map((m) => m.pid).join(), 'Improve all swapped a Pokémon');
    expect(/Änderungen gemacht/.test(await v.locator('.cklog summary').innerText()), 'no list of changes');
    await v.locator('[data-act=ckundo]').click();
    await p.waitForTimeout(400);
    const back = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.teams'))[0].mons);
    expect(back.every((m) => m.mv.every((x) => x === 33) && !m.item), 'undo did not restore the team');
    // a single change can be undone too
    await openAll(v);
    await v.locator('.ckgb [data-act=ckswap]').first().click();
    await p.waitForTimeout(300);
    await v.locator('[data-act=ckundo]').click();
    await p.waitForTimeout(300);
    expect(await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.teams'))[0].mons.every((m) => m.mv.every((x) => x === 33))), 'single change not undone');
    return p;
  }],
  ['team check: moves with a job stay (pivots, hazard removal, priority, Explosion)', async (b) => {
    const M = (pid, mv, nat, ev) => ({ pid, lv: 100, nat, ab: 0, item: 0, mv, iv: Array(6).fill(31), ev });
    const sv = [M(984, [838, 861, 282, 229], 'Jolly', [0, 252, 4, 0, 0, 252]), M(887, [434, 247, 53, 369], 'Timid', [0, 0, 0, 252, 4, 252]),
      M(823, [413, 355, 432, 369], 'Impish', [252, 0, 168, 0, 88, 0]), M(983, [14, 869, 389, 442], 'Adamant', [252, 252, 0, 0, 4, 0])];
    const rb = [M(103, [94, 79, 78, 153], 'Hardy', Array(6).fill(0)), M(113, [58, 85, 135, 86], 'Hardy', Array(6).fill(0)), M(143, [34, 115, 156, 120], 'Hardy', Array(6).fill(0))];
    const p = await page(b, { teams: [{ id: 'tJ', name: 'Job', game: 'sv', mons: sv }, { id: 'tK', name: 'RB', game: 'rb', mons: rb }], nav: { tab: 'team', st: { team: [['team', 'tJ']] } } });
    const v = top(p, 'team');
    const btn = v.locator('[data-act=ckopt]');
    await btn.waitFor({ timeout: 15000 }).catch(() => {});
    if (await btn.count()) { await btn.click(); await p.waitForTimeout(500); }
    const after = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.teams'))[0].mons.map((m) => m.mv));
    for (const [k, id] of [[0, 229], [0, 282], [1, 369], [1, 247], [2, 369], [2, 432], [3, 869], [3, 389]]) expect(after[k].includes(id), `move ${id} of member ${k} was replaced: ${JSON.stringify(after)}`);
    // Gen 1: Explosion, Chansey's Ice Beam and Snorlax's Body Slam stay; the stat is called Special
    await p.evaluate(() => { localStorage.setItem('pdx.game', '"rb"'); localStorage.setItem('pdx.nav', JSON.stringify({ tab: 'team', st: { team: [['team', 'tK']] } })); });
    await p.reload();
    await p.waitForSelector('#splash', { state: 'detached' });
    const w = top(p, 'team');
    await openAll(w);
    const txt = await w.innerText();
    expect(!/Sp\.-Angr\./.test(txt), 'Gen 1 shows Sp. Atk instead of Special');
    expect(!/Chaneira hat keine Attacke seines Typs/.test(txt), 'Chansey is told to use a Normal move');
    const b2 = w.locator('[data-act=ckopt]');
    if (await b2.count()) { await b2.click(); await p.waitForTimeout(500); }
    const rb2 = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.teams'))[1].mons.map((m) => m.mv));
    expect(rb2[0].includes(153) && rb2[1].includes(58) && rb2[2].includes(34), 'Explosion, Ice Beam or Body Slam replaced: ' + JSON.stringify(rb2));
    return p;
  }],
  ['team check: one playthrough team per game keeps its HMs and natures, the others are competitive', async (b) => {
    const M = (pid, lv, mv) => ({ pid, lv, nat: 'Modest', ab: 0, item: 0, mv, iv: Array(6).fill(31), ev: Array(6).fill(0) });
    const run = [M(156, 28, [52, 98, 172, 108]), M(130, 28, [44, 82, 43, 57]), M(181, 30, [84, 86, 178, 70]), M(153, 24, [75, 77, 15, 29])];
    const comp = run.map((mb) => ({ ...mb, mv: mb.mv.slice() }));
    const p = await page(b, { game: 'hgss', teams: [{ id: 'tP', name: 'Run', game: 'hgss', mons: run }, { id: 'tC', name: 'Comp', game: 'hgss', mons: comp }], nav: { tab: 'team', st: { team: [['team', 'tP']] } } });
    let v = top(p, 'team');
    await v.locator('[data-act=ckplay]').click();
    await p.waitForTimeout(400);
    expect(/Dein Durchlauf-Team/.test(await v.locator('.ckrun').innerText()), 'team not marked as the playthrough team');
    await v.locator('[data-act=ckopt]').click();
    await p.waitForTimeout(600);
    const after = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.teams'))[0].mons);
    expect(after[1].mv.includes(57) && after[2].mv.includes(70) && after[3].mv.includes(15), 'an HM move was replaced: ' + JSON.stringify(after.map((m) => m.mv)));
    expect(after.every((m) => m.nat === 'Modest'), 'a nature was changed in a playthrough');
    // the other team of the same game is competitive
    await p.evaluate(() => localStorage.setItem('pdx.nav', JSON.stringify({ tab: 'team', st: { team: [['team', 'tC']] } })));
    await p.reload();
    await p.waitForSelector('#splash', { state: 'detached' });
    v = top(p, 'team');
    await v.locator('.ckrun').waitFor({ timeout: 10000 });
    expect(/Wettkampf-Team/.test(await v.locator('.ckrun').innerText()) && /„Run“/.test(await v.locator('.ckrun').innerText()), 'second team is not competitive');
    return p;
  }],
  ['team check: three of a type offers a Pokémon in place of the one that fits worst', async (b) => {
    const M = (pid, mv) => ({ pid, lv: 50, nat: 'Hardy', ab: 0, item: 0, mv, iv: Array(6).fill(31), ev: Array(6).fill(0) });
    const mons = [M(998, [556, 862, 89, 349]), M(975, [556, 710, 484, 187]), M(873, [58, 405, 483, 202]), M(130, [127, 349, 89, 423]), M(445, [89, 337, 444, 14]), M(1000, [874, 247, 417, 105])];
    const p = await page(b, { teams: [{ id: 'tI', name: 'Eis', game: 'sv', mons }], nav: { tab: 'team', st: { team: [['team', 'tI']] } } });
    const v = top(p, 'team');
    await openAll(v);
    const card = v.locator('.card.ck', { hasText: '3 Pokémon vom Typ Eis' });
    expect(/könnte Platz machen für/.test(await card.innerText()), 'no swap offered for three Ice types');
    const chip = card.locator('[data-act=ckswapmon]').first(), r = +(await chip.getAttribute('data-r')), to = +(await chip.getAttribute('data-cp'));
    await chip.click();
    await p.waitForTimeout(400);
    const after = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.teams'))[0].mons);
    expect(after[r].pid === to && after[r].mv.filter(Boolean).length > 0, 'the new Pokémon did not take the place: ' + JSON.stringify(after[r]));
    await v.locator('[data-act=ckundo]').click();
    await p.waitForTimeout(300);
    expect(await p.evaluate(([k, pid]) => JSON.parse(localStorage.getItem('pdx.teams'))[0].mons[k].pid === pid, [r, mons[r].pid]), 'undo did not bring the Pokémon back');
    return p;
  }],
  ['battle page: the opponent plays smart or like the games', async (b) => {
    const p = await page(b, { game: 'hgss', nav: { tab: 'hub', st: { hub: [['page', 'battle']] } } });
    const v = top(p, 'hub');
    await v.locator('[data-act=bai][data-a=smart].on').waitFor({ timeout: 15000 });
    expect(/Wechselt aus schlechten Duellen/.test(await v.innerText()), 'no explanation of the smart opponent');
    await v.locator('[data-act=bai][data-a=game]').click();
    await p.waitForTimeout(300);
    expect(await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.bai'))) === 'game', 'the choice is not saved');
    expect(/nur, wenn ein Pokémon besiegt ist/.test(await v.innerText()), 'no explanation of the game-style opponent');
    return p;
  }],
  ['the last screen comes back after a short break, Home after a long one', async (b) => {
    const p = await page(b, { nav: { tab: 'dex', st: { dex: [['mon', 6]] } } });
    await p.clock.install();
    const vis = (v) => p.evaluate((v) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    const where = async () => [await p.locator('#tab-dex .view').count(), !(await p.locator('#tab-hub').isHidden())];
    expect((await where()).join() === '2,false', 'the Pokémon page was not restored');
    await vis('hidden'); await p.clock.fastForward('05:00'); await vis('visible'); await p.waitForTimeout(200);
    expect((await where()).join() === '2,false', 'left the Pokémon page after 5 minutes away');
    await vis('hidden'); await p.clock.fastForward('02:00:00'); await vis('visible'); await p.waitForTimeout(300);
    expect((await where()).join() === '1,true', 'not back at Home after 2 hours away');
    // opened again after a long time: Home too
    await p.evaluate(() => localStorage.setItem('pdx.nav', JSON.stringify({ tab: 'dex', st: { dex: [['mon', 6]] } })));
    await p.addInitScript(() => localStorage.setItem('pdx.seen', String(Date.now() - 3 * 3600e3)));
    await p.reload();
    await p.waitForSelector('#splash', { state: 'detached' });
    expect((await where()).join() === '1,true', 'not at Home when opened after 3 hours');
    return p;
  }],
  ['Random challenge: a random level 100 team, a new one per tap, a fight against Red, and Cynthia as another legend', async (b) => {
    const p = await page(b, { nav: { tab: 'hub', st: { hub: [['page', 'redch']] } } });
    const v = top(p, 'hub');
    await v.locator('.rcteam .lrow').nth(5).waitFor({ timeout: 15000 });
    await v.locator('.bcard.foe .lvb').waitFor({ timeout: 15000 });
    const before = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.redch.cur')).team.map((x) => x.pid));
    expect(before.length === 6 && new Set(before).size === 6, 'not six different Pokémon: ' + before);
    await v.locator('[data-act=rclead][data-i="2"]').click();
    await p.waitForTimeout(300);
    expect(await p.evaluate((pid) => JSON.parse(localStorage.getItem('pdx.redch.cur')).team[0].pid === pid, before[2]), 'the chosen Pokémon does not lead');
    await v.locator('[data-act=rcnew]').click();
    await p.waitForTimeout(500);
    const after = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.redch.cur')).team.map((x) => x.pid));
    expect(after.join() !== before.join(), 'no new team');
    expect(/Gegen Rot kämpfen/.test(await v.locator('[data-act=rcgo]').innerText()), 'Red is not the default');
    // another legendary fight: its own team, from its own generation
    await v.locator('[data-act=rcfoe]').click();
    await p.locator('#sheetBody [data-k=cynthia]').click();
    await v.locator('[data-act=rcgo]:not([disabled])').waitFor({ timeout: 20000 });
    expect(/Gegen Cynthia kämpfen/.test(await v.locator('[data-act=rcgo]').innerText()), 'Cynthia not picked');
    const cyn = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.redch.cur.cynthia')).team.map((x) => x.pid));
    expect(cyn.length === 6, 'no team for Cynthia');
    await v.locator('[data-act=rcgo]').click();
    await v.locator('.bctl button').first().waitFor({ timeout: 30000 });
    expect(/Lv\. 100/.test(await v.innerText()), 'not a level 100 battle');
    return p;
  }],
  ['team check: items that fit the moves, and an item swap', async (b) => {
    const M = (pid, mv, item) => ({ pid, lv: 50, nat: 'Hardy', ab: 0, item, mv, iv: Array(6).fill(31), ev: Array(6).fill(0) });
    const teams = [{ id: 'tI', name: 'Items', game: 'sv', mons: [M(282, [585, 94, 85, 412], 197), M(445, [89, 337, 444, 14], 264)] }];
    const p = await page(b, { teams, nav: { tab: 'team', st: { team: [['team', 'tI']] } } });
    const v = top(p, 'team');
    await openAll(v);
    await v.locator('[data-act=ckitem]').first().waitFor({ timeout: 15000 });
    const txt = (await v.innerText()).replace(/\s+/g, ' ');
    expect(/Wahlband passt nicht zu den Attacken von Guardevoir/.test(txt), 'Choice Band on a special attacker not found');
    expect(/Wahlschal sperrt Knakrack auf eine Attacke/.test(txt), 'Choice Scarf with Swords Dance not found');
    await v.locator('[data-act=ckitem][data-i="0"][data-to="274"]').first().click();
    await p.waitForTimeout(300);
    expect(await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.teams'))[0].mons[0].item) === 274, 'Choice Specs not given');
    expect(!/Wahlband passt nicht/.test(await v.innerText()), 'the card should be gone after the swap');
    // untrained: a nature and EVs to apply
    await v.locator('[data-act=ckspread][data-i="0"]').first().click();
    await p.waitForTimeout(300);
    const g = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.teams'))[0].mons[0]);
    expect(g.ev.reduce((a, x) => a + x, 0) > 0 && g.nat !== 'Hardy', 'spread not applied: ' + JSON.stringify(g.ev));
    return p;
  }],
  ['team check in Champions: meta threats with counters that join the team', async (b) => {
    const M = (pid, mv) => ({ pid, lv: 50, nat: 'Hardy', ab: 0, item: 0, mv, iv: Array(6).fill(31), ev: Array(6).fill(0) });
    const mons = [M(445, [89, 337, 444, 14]), M(130, [127, 89, 349, 242]), M(282, [585, 94, 85, 412]), M(823, [413, 442, 89, 355]), M(887, [434, 247, 85, 53]), M(563, [247, 261, 506, 188])];
    const p = await page(b, { game: 'champions', teams: [{ id: 'tM', name: 'Meta', game: 'champions', mons }], nav: { tab: 'team', st: { team: [['team', 'tM']] } } });
    const v = top(p, 'team');
    await v.locator('.ckcov').waitFor({ timeout: 20000 });
    // the meta threats come last, after the team's own findings
    expect(await v.evaluate((el) => { const c = el.querySelector('.ckcov'), f = [...el.querySelectorAll('.card.ck:not(.ckthreat)')].pop(); return !f || !!(f.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING); }), 'meta threats are not at the bottom');
    if (!(await v.locator('[data-act=ckmeta]').count())) return p; // a team that answers the whole meta has nothing to counter
    const before = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.teams'))[0].mons.map((m) => m.pid).join());
    await v.locator('[data-act=ckmeta]').first().click();
    await p.waitForTimeout(500);
    const after = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.teams'))[0].mons.map((m) => m.pid).join());
    expect(before !== after, 'the counter did not join the team');
    return p;
  }],
  ['team check in Champions: Doubles asks for Protect and warns about hitting the partner', async (b) => {
    const M = (pid, mv) => ({ pid, lv: 50, nat: 'Hardy', ab: 0, item: 0, mv, iv: Array(6).fill(31), ev: Array(6).fill(0) });
    const mons = [M(445, [89, 337, 157, 14]), M(727, [394, 663, 369, 282]), M(94, [247, 188, 411, 85]), M(184, [583, 453, 710, 8])];
    const p = await page(b, { game: 'champions', teams: [{ id: 'tD', name: 'VGC', game: 'champions', mons }], nav: { tab: 'team', st: { team: [['team', 'tD']] } } });
    const v = top(p, 'team');
    await openAll(v);
    let txt = await v.innerText();
    expect(/Nur 0 von 4 haben Schutzschild/.test(txt), 'no Protect card in Doubles');
    expect(/Erdbeben von Knakrack trifft auch den Partner/.test(txt), 'no warning that Earthquake hits the partner');
    await v.locator('.ckfmt [data-f=bss]').click();
    await p.waitForTimeout(400);
    txt = await v.innerText();
    expect(!/Schutzschild Runden/.test(txt) && !/trifft auch den Partner/.test(txt), 'Doubles cards shown in Singles');
    // the meta test runs in the format picked here: Doubles for VGC
    await v.locator('.ckfmt [data-f=vgc]').click();
    await p.waitForTimeout(300);
    await p.addInitScript(() => { const pm = Worker.prototype.postMessage; Worker.prototype.postMessage = function (m) { if (m && m.format) (window.__fmt = window.__fmt || []).push(m.format); return pm.apply(this, arguments); }; });
    await p.reload();
    await p.waitForSelector('#splash', { state: 'detached' });
    const mt = top(p, 'team').locator('[data-act=ckmt]');
    await mt.first().waitFor({ timeout: 15000 });
    await mt.first().click();
    await p.waitForFunction(() => (window.__fmt || []).length, null, { timeout: 30000 });
    const fmt = await p.evaluate(() => window.__fmt);
    expect(fmt.every((f) => /doubles/.test(f)), 'the Champions meta test is not Doubles: ' + fmt.join());
    // the battle page starts Champions teams in Doubles
    await p.evaluate(() => { localStorage.setItem('pdx.nav', JSON.stringify({ tab: 'hub', st: { hub: [['page', 'battle']] } })); });
    await p.reload();
    await p.waitForSelector('#splash', { state: 'detached' });
    await top(p, 'hub').locator('[data-act=bfmt][data-d="1"].on').waitFor({ timeout: 15000 });
    return p;
  }],
  ['team check: a Pokémon without moves gets moves for its free slots', async (b) => {
    const teams = [{ id: 'tE', name: 'Leer', game: 'sv', mons: [{ pid: 445, lv: 50, nat: 'Hardy', ab: 0, item: 0, mv: [], iv: Array(6).fill(31), ev: Array(6).fill(0) }] }];
    const p = await page(b, { teams, nav: { tab: 'team', st: { team: [['team', 'tE']] } } });
    const v = top(p, 'team');
    await v.locator('.card.ck').first().waitFor({ timeout: 10000 });
    expect(/Knakrack hat 4 freie Attacken-Plätze/.test(await v.innerText()), 'free slots not found');
    for (let k = 0; k < 4; k++) { await v.locator('[data-act=ckswap][data-from=""]').first().click(); await p.waitForTimeout(250); }
    const mv = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.teams'))[0].mons[0].mv);
    expect(mv.filter(Boolean).length === 4 && new Set(mv).size === 4, 'slots not filled: ' + JSON.stringify(mv));
    return p;
  }],
  ['team check during a run: only what you can have by now', async (b) => {
    const teams = [{ id: 'tQ', name: 'Run', game: 'hgss', mons: [{ pid: 156, lv: 14, nat: 'Hardy', ab: 0, item: 0, mv: [], iv: Array(6).fill(31), ev: Array(6).fill(0) }] }];
    const p = await page(b, { game: 'hgss', teams, nav: { tab: 'team', st: { team: [['team', 'tQ']] } } });
    await p.evaluate(() => { localStorage.setItem('pdx.run', JSON.stringify({ hgss: { step: 2, t0: Date.now(), x: {} } })); });
    await p.reload();
    await p.waitForSelector('#splash', { state: 'detached' });
    const v = top(p, 'team');
    await v.locator('.ckrun').waitFor({ timeout: 10000 });
    await openAll(v);
    await v.locator('[data-act=ckswap]').first().waitFor();
    const to = await v.locator('[data-act=ckswap]').evaluateAll((bs) => bs.map((x) => +x.dataset.to));
    expect(!to.includes(126) && !to.includes(411), 'Fire Blast or Focus Blast offered at the start of a run: ' + to);
    await v.locator('[data-act=ckrun]').click();
    await p.waitForTimeout(400);
    const all = await v.locator('[data-act=ckswap]').evaluateAll((bs) => bs.map((x) => +x.dataset.to));
    expect(all.includes(126), 'Fire Blast missing with everything shown: ' + all);
    return p;
  }],
  ['team check: abilities and Tera Types', async (b) => {
    const M = (pid, mv, ab) => ({ pid, lv: 50, nat: 'Adamant', ab, item: 0, mv, iv: Array(6).fill(31), ev: [0, 252, 0, 0, 4, 252] });
    const teams = [{ id: 'tT', name: 'Tera', game: 'sv', mons: [M(212, [418, 369, 14, 282], 0), M(184, [453, 583, 276, 389], 47)] }];
    const p = await page(b, { teams, nav: { tab: 'team', st: { team: [['team', 'tT']] } } });
    const v = top(p, 'team');
    await openAll(v);
    await v.locator('[data-act=ckab]').first().waitFor({ timeout: 15000 });
    expect(/Kraftkoloss passt besser zu Azumarill als Speckschicht/.test(await v.innerText()), 'Huge Power not suggested');
    await v.locator('[data-act=ckab][data-i="1"][data-to="37"]').first().click();
    await v.locator('[data-act=cktera][data-i="0"]').first().click();
    await p.waitForTimeout(300);
    const mons = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.teams'))[0].mons);
    expect(mons[1].ab === 37 && mons[0].tera > 0, 'ability or Tera not set: ' + JSON.stringify(mons.map((m) => [m.ab, m.tera])));
    return p;
  }],
  ['team check without a run: progress estimated from the level', async (b) => {
    const teams = [{ id: 'tU', name: 'Team 1', game: 'usum', mons: [{ pid: 725, lv: 6, nat: 'Hardy', ab: 0, item: 0, mv: [10, 45, 52], iv: Array(6).fill(31), ev: Array(6).fill(0) }] }];
    const p = await page(b, { game: 'usum', teams, nav: { tab: 'team', st: { team: [['team', 'tU']] } } });
    const v = top(p, 'team');
    await v.locator('.ckrun').waitFor({ timeout: 10000 });
    expect(/Level 6/.test(await v.locator('.ckrun').innerText()), 'no level estimate shown');
    await openAll(v);
    const to = await v.locator('[data-act=ckswap]').evaluateAll((bs) => bs.map((x) => +x.dataset.to));
    expect(!to.includes(200), 'Outrage offered at level 6: ' + to);
    const sug = await v.locator('.sugrow [data-act=addsug]').evaluateAll((bs) => bs.map((x) => +x.dataset.p));
    expect(!sug.includes(473), 'Mamoswine suggested at level 6');
    return p;
  }],
  ['team check: the meta test plays meta teams and sums up', async (b) => {
    const M = (pid, mv) => ({ pid, lv: 50, nat: 'Adamant', ab: 0, item: 0, mv, iv: Array(6).fill(31), ev: [4, 252, 0, 0, 0, 252] });
    const teams = [{ id: 'tX', name: 'Meta', game: 'sv', mons: [M(445, [89, 337, 444, 14]), M(130, [127, 89, 349, 242]), M(823, [413, 442, 89, 355])] }];
    const p = await page(b, { teams, nav: { tab: 'team', st: { team: [['team', 'tX']] } } });
    const v = top(p, 'team');
    await v.locator('[data-act=ckmt]').click();
    await v.locator('.mtsum').waitFor({ timeout: 240000 });
    expect(await v.locator('.bcmp .bsrow').count() >= 2, 'matchups missing');
    expect(await v.locator('.bsper').first().locator('.bsrow').count() === 3, 'numbers per Pokémon missing');
    // kept after a reload, and a second test shows the difference to the first
    await p.reload();
    await p.waitForSelector('#splash', { state: 'detached' });
    const v2 = top(p, 'team');
    await v2.locator('.mtsum').waitFor({ timeout: 15000 });
    await v2.locator('[data-act=ckmt]').click();
    await v2.locator('.mtprev').waitFor({ timeout: 240000 });
    expect(/Test davor/.test(await v2.locator('.mtprev').innerText()), 'no comparison with the test before');
    return p;
  }],
  ['settings, team backup and restore', async (b) => {
    const p = await page(b, { teams: TEAM, nav: { tab: 'hub', st: { hub: [['page', 'settings']] } } });
    expect((await textOf(p, 'hub')).includes('Einstellungen'), 'settings did not open');
    if (!(await p.locator('[data-act=backup]').count())) return p; // older versions have no backup
    const [dl] = await Promise.all([p.waitForEvent('download'), p.locator('[data-act=backup]').click()]);
    const file = await dl.path();
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[data-act=restore]').click()]);
    await fc.setFiles(file);
    await p.waitForTimeout(400);
    expect((await p.textContent('#toast')).length > 0, 'no message after restoring');
    return p;
  }],
  ['shared team link opens and escapes its text', async (b) => {
    const data = { g: 'sv', n: '<img src=x onerror=alert(1)>', m: [[25, 50, 'Timid', 0, 0, [85], Array(6).fill(31), Array(6).fill(0), 0]] };
    const hash = Buffer.from(JSON.stringify(data)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const p = await page(b);
    let dialog = false;
    p.on('dialog', (d) => { dialog = true; d.dismiss(); });
    await p.goto(URL + '?shared=1#t=' + hash); // a new page load: the link is read at start-up
    await p.waitForSelector('#splash', { state: 'detached', timeout: 30000 });
    await p.waitForTimeout(800);
    expect(!(await p.locator('#sheet').isHidden()), 'shared team sheet did not open');
    expect(!dialog && !(await p.locator('img[src="x"]').count()), 'team name was not escaped');
    return p;
  }],
  ['my run with all battles: story path and the optional ones after the credits', async (b) => {
    const p = await page(b, { game: 'hgss', nav: { tab: 'hub', st: { hub: [['page', 'run']] } } });
    await p.evaluate(() => localStorage.setItem('pdx.run', JSON.stringify({ hgss: { step: 12, rules: { all: true } } })));
    await p.reload();
    await p.waitForSelector('#splash', { state: 'detached', timeout: 30000 });
    await p.locator('.strow.cur').waitFor({ timeout: 10000 });
    expect(await p.locator('.pcard', { hasText: 'Rot' }).count() === 1, 'Red missing from the battles after the credits');
    // ticking off an optional battle leaves the story where it is
    await p.locator('.pcard', { hasText: 'Rot' }).click();
    await p.locator('.beatbtn').click();
    const run = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.run')).hgss);
    expect(run.step === 12 && Object.keys(run.x).length === 1, 'an optional battle moved the story: ' + JSON.stringify(run));
    return p;
  }],
  ['the best of 100 simulated battles can be watched again', async (b) => {
    const p = await page(b, { teams: TEAM, nav: { tab: 'hub', st: { hub: [['page', 'battle']] } } });
    await p.locator('[data-act=bsim]').click();
    await p.locator('[data-act=bbest]').waitFor({ timeout: 180000 });
    await p.locator('[data-act=bbest]').click();
    await p.locator('.bturn', { hasText: 'Wiederholung' }).waitFor({ timeout: 40000 });
    expect(!(await p.locator('[data-act=bmove]').count()), 'a replay must not offer moves');
    await p.locator('[data-act=bagain]').waitFor({ timeout: 300000 });
    return p;
  }],
  ['team against team: a saved team as opponent, numbers per Pokémon, all my teams ranked', async (b) => {
    const M = (pid, mv) => ({ pid, lv: 50, nat: 'Hardy', ab: 0, item: 0, mv, iv: Array(6).fill(31), ev: Array(6).fill(0) });
    const teams = [TEAM[0], { id: 'tB', name: 'Zwei', game: 'sv', mons: [M(25, [85, 98]), M(52, [6, 10])] }, { id: 'tF', name: 'Freund', game: 'sv', mons: [M(887, [434, 247]), M(911, [126, 247])] }];
    const p = await page(b, { teams, nav: { tab: 'hub', st: { hub: [['page', 'battle']] } } });
    const v = top(p, 'hub');
    await v.locator('[data-act=bfoe]').click();
    await p.locator('#sheetBody [data-team="tF"]').click();
    await p.waitForTimeout(400);
    expect(/Freund/.test(await v.locator('.bcard.foe').innerText()), 'the team is not the opponent');
    await v.locator('[data-act=bsim]').click();
    await v.locator('.bsper').nth(1).waitFor({ timeout: 180000 });
    expect(await v.locator('.bsper .bsrow').count() === 4, 'numbers per Pokémon missing');
    await v.locator('[data-act=bcmp]').click();
    await v.locator('.bcmp .bcpct').nth(1).waitFor({ timeout: 300000 });
    await v.locator('[data-act=bstart]').click();
    await v.locator('[data-act=bmove]').first().waitFor({ timeout: 40000 });
    return p;
  }],
  ['a Doubles battle: two Pokémon a side, a target per move, played to the end', async (b) => {
    const M = (pid, mv) => ({ pid, lv: 50, nat: 'Hardy', ab: 0, item: 0, mv, iv: Array(6).fill(31), ev: Array(6).fill(0) });
    const teams = [{ id: 'tD', name: 'Doppel', game: 'sv', mons: [M(445, [89, 157, 182, 337]), M(6, [257, 53, 182, 403]), M(130, [127, 157, 182, 58]), M(25, [85, 98, 182, 86])] },
      { id: 'tE', name: 'Gegner', game: 'sv', mons: [M(9, [57, 58, 182, 89]), M(3, [202, 188, 182, 79]), M(68, [238, 157, 182, 7]), M(65, [94, 247, 182, 85])] }];
    const p = await page(b, { teams, nav: { tab: 'hub', st: { hub: [['page', 'battle']] } } });
    const v = top(p, 'hub');
    await v.locator('[data-act=bfoe]').click();
    await p.locator('#sheetBody [data-team="tE"]').click();
    await p.waitForTimeout(400);
    await v.locator('[data-act=bfmt][data-d="1"]').click();
    await p.waitForTimeout(300);
    expect(/Zwei Pokémon auf jeder Seite/.test(await v.innerText()), 'no explanation of Doubles');
    await v.locator('[data-act=bstart]').click();
    await p.locator('[data-act=bmove]').first().waitFor({ timeout: 40000 });
    expect(await p.locator('.bfield.dbl .bpic:not(.out)').count() === 4, 'not four Pokémon on the field');
    expect(await p.locator('.bfield.dbl .binfo:not(.off)').count() === 4, 'not four name cards');
    let targets = 0;
    for (let i = 0; i < 900 && !(await p.locator('[data-act=bagain]').count()); i++) {
      const tg = p.locator('[data-act=btgt]'), mv = p.locator('[data-act=bmove]:not([disabled])'), sw = p.locator('[data-act=bsw]:not([disabled])');
      if (await tg.count()) { targets++; await tg.nth(i % (await tg.count())).click().catch(() => {}); }
      else if (await mv.count()) { const n = await mv.count(); await mv.nth(i % n).click().catch(() => {}); }
      else if (await sw.count()) await sw.first().click().catch(() => {});
      await p.waitForTimeout(200);
    }
    expect(targets > 0, 'never asked for a target');
    expect(await p.locator('[data-act=bagain]').count(), 'Doubles battle did not finish');
    return p;
  }],
  ['not caught here: another form, an Egg with an incense, or a trade in the counters', async (b) => {
    let p = await page(b, { game: 'sv', nav: { tab: 'hub', st: { hub: [['mon', 128]] } } });
    let v = top(p, 'hub');
    await v.locator('[data-act=tab][data-k=where]').click();
    await p.waitForTimeout(500);
    expect(/Tauros wird in .+ nicht gefangen, .+Tauros.+ aber schon/.test(await v.innerText()), 'no hint at Paldean Tauros');
    await v.locator('.empty [data-act=form]').click();
    await p.waitForTimeout(500);
    expect(await v.locator('.empty').count() === 0, 'the Paldean form has no places');
    await p.context().close();
    p = await page(b, { game: 'hgss', nav: { tab: 'hub', st: { hub: [['mon', 440]] } } });
    v = top(p, 'hub');
    await v.locator('[data-act=tab][data-k=where]').click();
    await p.waitForTimeout(500);
    expect(/schlüpft aus einem Ei, wenn Chaneira beim Züchten Glücksrauch trägt/.test(await v.innerText()), 'no Egg and incense hint for Happiny');
    // Whitney: the Machop you trade for at the department store is a trade, not "Lv. 1-100"
    await p.evaluate(() => localStorage.setItem('pdx.nav', JSON.stringify({ tab: 'hub', st: { hub: [['boss', 6]] } })));
    await p.reload();
    await p.waitForSelector('#splash', { state: 'detached' });
    await p.waitForTimeout(1500);
    const txt = await top(p, 'hub').innerText();
    expect(!/Lv\. 1–100/.test(txt), 'a trade shown as Lv. 1-100');
    return p;
  }],
  ['deep pages give up their content and get it back on the way out', async (b) => {
    const pids = [1, 4, 7, 25, 6, 150, 133, 143, 94];
    const p = await page(b, { nav: { tab: 'hub', st: { hub: pids.map((x) => ['mon', x]) } } });
    await p.waitForTimeout(800);
    const views = await p.locator('#tab-hub .view').count();
    expect(views === pids.length + 1, 'not every page is in the stack: ' + views);
    const empty = await p.evaluate(() => [...document.querySelectorAll('#tab-hub .view')].filter((el) => el.innerText.trim().length < 5).length);
    expect(empty >= 3, 'deep pages kept their content: ' + empty);
    for (let i = 0; i < pids.length - 1; i++) { await p.locator('#tab-hub .view').last().locator('.nav-back').click(); await p.waitForTimeout(450); }
    const txt = await top(p, 'hub').innerText();
    expect(/Bisasam/.test(txt), 'the first page did not come back: ' + txt.slice(0, 80));
    return p;
  }],
  ['a #mon= link opens that Pokémon in the Pokédex tab', async (b) => {
    const p = await page(b, {});
    await p.goto(URL + '#mon=25');
    await p.waitForSelector('#splash', { state: 'detached' });
    await p.waitForTimeout(800);
    expect(/Pikachu/.test(await top(p, 'dex').innerText()), 'the linked Pokémon did not open');
    expect(!/#mon=/.test(p.url()), 'the link stays in the address');
    return p;
  }],
  ['team slots: + levels up and asks about a new move, then an evolution', async (b) => {
    const M = (pid, lv, mv) => ({ pid, lv, nat: 'Hardy', ab: 0, item: 0, mv, iv: Array(6).fill(31), ev: Array(6).fill(0) });
    const p = await page(b, { game: 'hgss', teams: [{ id: 'tL', name: 'Johto', game: 'hgss', mons: [M(155, 12, [33, 43, 108, 52])] }], nav: { tab: 'team', st: { team: [['team', 'tL']] } } });
    const v = top(p, 'team');
    await v.locator('[data-act=lvup][data-i="0"]').click();
    await p.waitForTimeout(600);
    expect(/Ruckzuckhieb/.test(await p.locator('#sheet').innerText()), 'no question about Quick Attack at 13');
    await p.locator('#sheetBody [data-act=lvlearn][data-k="1"]').click();
    await p.waitForTimeout(800);
    await v.locator('[data-act=lvup][data-i="0"]').click();
    await p.waitForTimeout(600);
    expect(/Igelavar/.test(await p.locator('#sheet').innerText()), 'no evolution question at 14');
    await p.locator('#sheetBody [data-act=lvevo]').click();
    await p.waitForTimeout(800);
    const mb = await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.teams'))[0].mons[0]);
    expect(mb.pid === 156 && mb.lv === 14 && mb.mv.join() === '33,98,108,52', 'not saved: ' + JSON.stringify(mb));
    await v.locator('[data-act=lvdn][data-i="0"]').click();
    await p.waitForTimeout(300);
    expect(/Lv\. 13/.test(await v.locator('.lvstep').first().innerText()), 'minus did not lower the level');
    return p;
  }],
  ['a battle plays to the end, in German', async (b) => {
    const p = await page(b, { teams: TEAM, nav: { tab: 'hub', st: { hub: [['page', 'battle']] } } });
    await p.locator('[data-act=bstart]').first().click();
    await p.locator('[data-act=bmove]').first().waitFor({ timeout: 40000 });
    // hazards, screens and terrain have their places on the field
    expect(await p.locator('.bfield .bground.p1').count() && await p.locator('.bfield .bground.p2').count(), 'field state layers missing');
    for (let i = 0; i < 600 && !(await p.locator('[data-act=bagain]').count()); i++) {
      const mv = p.locator('[data-act=bmove]:not([disabled])'), sw = p.locator('[data-act=bsw]:not([disabled])');
      const n = await mv.count();
      if (n) await mv.nth(i % n).click().catch(() => {}); // vary the moves: a status move alone would never end it
      else if (await sw.count()) await sw.first().click().catch(() => {});
      await p.waitForTimeout(250);
    }
    expect(await p.locator('[data-act=bagain]').count(), 'battle did not finish');
    await p.locator('[data-act=blog]').first().click();
    await p.waitForTimeout(400);
    const log = await p.locator('#sheetBody .blog').innerText();
    const german = await p.evaluate(() => fetch('data/battle-text-de.json').then((r) => r.ok, () => false));
    if (!german) return p; // older versions have English battle text
    expect(/setzt .+ ein!/.test(log), 'battle log is not German');
    expect(!/ used .+!/.test(log), 'English lines left in the battle log');
    return p;
  }],
  ['Pokédex sorts by a base stat, strongest first', async (b) => {
    const p = await page(b, { lang: 'en', nav: { tab: 'dex', st: {} } });
    const v = top(p, 'dex');
    await v.locator('[data-act=sort]').click();
    await p.locator('#sheetBody [data-k="5"]').click();
    await p.waitForTimeout(300);
    const vals = await v.locator('.row .sval').evaluateAll((e) => e.slice(0, 30).map((x) => +x.textContent));
    expect(vals.length === 30 && vals.every((x, i) => !i || x <= vals[i - 1]), 'not sorted by Speed: ' + vals.join(','));
    const names = await v.locator('.row .nm').evaluateAll((e) => e.map((x) => x.textContent));
    expect(new Set(names).size === names.length, 'a Pokémon is listed twice');
    expect((await textOf(p, 'dex')).includes('Sorted by Speed'), 'no sort chip');
    await v.locator('[data-act=unsort]').click();
    await p.waitForTimeout(300);
    expect(await v.locator('.row .sval').count() === 0, 'sorting did not reset');
    return p;
  }],
  ['shiny hunt: count on the Pokémon page and on Home, then found', async (b) => {
    const p = await page(b, { lang: 'en', nav: { tab: 'dex', st: { dex: [['mon', 25]] } } });
    await top(p, 'dex').locator('[data-act=shinyguide]').click();
    await p.locator('#sheetBody [data-h=start]').click();
    for (let i = 0; i < 3; i++) await p.locator('#sheetBody [data-h=up]').click();
    await p.locator('#sheetBody [data-h=dn]').click();
    expect((await p.locator('#sheetBody .hcnt b').innerText()) === '2', 'counter is not 2');
    await p.locator('#sheetBody [data-h=method]').click();
    await p.locator('#sheetBody [data-i="1"]').click();
    expect((await p.locator('#sheetBody .hunt').innerText()).includes('1 in 1,365'), 'method odds not shown');
    await p.evaluate(() => closeSheet());
    await p.waitForTimeout(400);
    await p.click('.tabbar button[data-tab=hub]');
    const h = top(p, 'hub');
    await h.locator('[data-act=hplus]').click();
    expect((await h.locator('.hhunt .hn').innerText()) === '3', 'Home +1 did not count');
    await h.locator('[data-act=hunt]').click();
    await p.locator('#sheetBody [data-h=found]').click();
    expect((await p.locator('#sheetBody .hdone').innerText()).includes('3'), 'no found note');
    const st = await p.evaluate(() => [JSON.parse(localStorage.getItem('pdx.dexmarks')).sv[25], localStorage.getItem('pdx.hunts')]);
    expect(st[0] === 2 && st[1] === '{}', 'not marked shiny or hunt left over: ' + st);
    return p;
  }],
  ['compare two Pokémon from the Stats tab, swap and reopen after a reload', async (b) => {
    const p = await page(b, { lang: 'en', nav: { tab: 'dex', st: { dex: [['mon', 25]] } } });
    await p.evaluate(() => localStorage.setItem('pdx.montab', '"stats"'));
    await p.reload(); await p.waitForSelector('#splash', { state: 'detached' });
    await top(p, 'dex').locator('[data-act=vsmon]').click();
    await p.locator('#sheetBody input').fill('gyarados');
    await p.locator('#sheetBody .row:visible').first().click();
    await p.waitForTimeout(400);
    let txt = await textOf(p, 'dex');
    expect(/Pikachu is faster: 156 against 146/.test(txt), 'speed line wrong: ' + txt.slice(0, 300));
    expect(/Electric moves on Gyarados 4×/.test(txt), 'type line wrong');
    await top(p, 'dex').locator('[data-act=swap]').click();
    expect((await top(p, 'dex').locator('.vsm b').first().innerText()) === 'Gyarados', 'swap did not swap');
    await p.reload(); await p.waitForSelector('#splash', { state: 'detached' }); await p.waitForTimeout(500);
    txt = await textOf(p, 'dex');
    expect(txt.includes('Compare') && txt.indexOf('Gyarados') < txt.indexOf('Pikachu'), 'compare page not restored');
    return p;
  }],
  ['recently viewed Pokémon show above the Pokédex list, newest first', async (b) => {
    const p = await page(b, { lang: 'en', nav: { tab: 'dex', st: {} } });
    for (const n of ['pikachu', 'eevee', 'pikachu']) {
      await top(p, 'dex').locator('input[type=search]').fill(n);
      await p.waitForTimeout(250);
      await top(p, 'dex').locator('.row').first().click();
      await p.waitForTimeout(350);
      await top(p, 'dex').locator('.nav button').first().click();
      await p.waitForTimeout(350);
    }
    await top(p, 'dex').locator('input[type=search]').fill('');
    await p.waitForTimeout(300);
    const names = await top(p, 'dex').locator('.rcm').allInnerTexts();
    expect(names.join() === 'Pikachu,Eevee', 'recent row is ' + names.join());
    await top(p, 'dex').locator('[data-act=clearrecent]').click();
    expect(await top(p, 'dex').locator('.rcm').count() === 0, 'clear did not clear');
    return p;
  }],
  ['Daily Pokémon: wrong guesses compare and give hints, six misses reveal it, Home shows the result', async (b) => {
    const p = await page(b, { lang: 'en', nav: { tab: 'hub', st: { hub: [['page', 'daily']] } } });
    await p.clock.setFixedTime(new Date('2026-12-19T13:00:00'));
    await p.reload(); await p.waitForSelector('#splash', { state: 'detached' }); await p.waitForTimeout(500);
    const v = top(p, 'hub');
    const guess = async (n) => { await v.locator('.qguess input').fill(n); await p.waitForTimeout(150); await v.locator('.qsug .chip').first().click(); await p.waitForTimeout(250); };
    await guess('pikachu');
    expect(await v.locator('.dg').count() === 1 && await v.locator('.qh').count() === 1, 'no comparison row or hint after a wrong guess');
    for (const n of ['garchomp', 'eevee', 'snorlax', 'magikarp', 'ditto']) if (await v.locator('.qguess input').count()) await guess(n);
    expect(await v.locator('.qnm').count() === 1, 'answer not revealed after six guesses');
    const ans = await v.locator('.qnm').innerText();
    expect(ans === 'Trapinch', 'the Pokémon of 2026-12-19 changed: ' + ans);
    await v.locator('.nav button').first().click();
    await p.waitForTimeout(400);
    expect(/Daily Pokémon/.test(await textOf(p, 'hub')), 'no Daily row on Home');
    return p;
  }],
  ['Battle Frontier: a Pokémon Center asks first and heals once per floor', async (b) => {
    const { p, v, run, again } = await frontierRun(b);
    await again("door('center'); r.party[0].hp = 0.4;");
    await v.locator('.frnode.k-center').click();
    await v.locator('[data-act=frheal]').waitFor();
    expect((await run()).party[0].hp === 0.4, 'the Center healed without asking');
    await v.locator('[data-act=frleave]').click();
    await v.locator('.frmap').waitFor();
    expect((await run()).party[0].hp === 0.4, 'leaving the Center healed the team');
    await v.locator('.frnode.k-center').click();
    await v.locator('[data-act=frheal]').click();
    expect((await run()).party[0].hp === 1, 'the Center did not heal');
    await v.locator('[data-act=frleave]').click();
    await v.locator('.frmap').waitFor();
    await again('r.party[0].hp = 0.4;');
    await v.locator('.frnode.k-start').click();
    await p.waitForTimeout(900);
    await v.locator('.frnode.k-center').click();
    await p.waitForTimeout(900);
    expect(await v.locator('[data-act=frheal]').count() === 0 && (await run()).party[0].hp === 0.4, 'the Center can be used twice on one floor');
    return p;
  }],
  ['Battle Frontier: a Poké Mart has a limited stock, and more of it on higher floors', async (b) => {
    const { p, v, run, again } = await frontierRun(b);
    const shop = async (floor) => {
      await again(`r.floor = ${floor}; r.money = 99999; door('mart');`);
      await v.locator('.frnode.k-mart').click();
      await v.locator('.frboard').first().waitFor();
      const r = await run();
      return r.map.nodes[r.map.at].shop;
    };
    const pieces = (l) => l.reduce((a, x) => a + x.n, 0), heal = (l) => l.filter((x) => ['potion', 'super', 'hyper', 'max'].includes(x.k)).reduce((a, x) => a + x.n, 0);
    const low = await shop(0), good = v.locator('.frboard [data-act=frgood]').first(), n = low[0].n;
    const had = (await run()).bag[low[0].k] || 0;
    expect(n > 0 && low.every((x) => x.n > 0 && x.n < 10), 'the stock is not limited: ' + JSON.stringify(low));
    await good.click();
    expect((await run()).money === 99999, 'looking at something already buys it');
    for (let i = 0; i < n; i++) await v.locator('[data-act=frbuy]').click();
    expect(await v.locator('[data-act=frbuy]').isDisabled(), 'the shelf never gets empty');
    expect((await run()).bag[low[0].k] === had + n, 'not everything arrived in the bag');
    const mid = await shop(4), high = await shop(8);
    expect(pieces(low) < pieces(mid) && pieces(mid) < pieces(high), `the stock does not grow: ${[low, mid, high].map(pieces)}`);
    // the first four floors hardly sell any medicine: nobody should be able to heal up before every fight
    const early = [heal(low), heal(await shop(1)), heal(await shop(2)), heal(await shop(3))];
    expect(early[0] === 1 && early.every((x, i) => x <= 3 && x >= (early[i - 1] || 0)) && heal(mid) === 5, `medicine on the first floors: ${early}, on the fifth ${heal(mid)}`);
    expect(heal(high) >= 5 && heal(low) < 5, `${heal(low)} healing items on the first floor, ${heal(high)} before the Elite Four`);
    return p;
  }],
  ...[[0, 'on Normal whoever faints sits out until a Center'], [1, 'a fainted Pokémon is gone for good on Hard']].map(([rank, name]) => [`Battle Frontier: ${name}`, async (b) => {
    const { p, v, run, again } = await frontierRun(b, rank);
    // Shuckle washes the small one away and falls to the big one
    await again("const w = door('wild'), m = r.party[0]; r.cards = null; w.foe = { wild: 1, team: [{ pid: 213, lv: 40, m: [57], iv: 10, nat: 1, ab: 0 }] }; r.party = [{ ...m, u: 91, pid: 92, lv: 5, hp: 0.02, m: [122], i: 211, b: [] }, { ...m, u: 92, pid: 9, lv: 70, m: [55], b: [] }]; r.n = 92;");
    await v.locator('.frnode.k-wild').first().click();
    await v.locator('[data-act=frfight]').waitFor({ timeout: 10000 });
    await frontierFight(p, v, run);
    const r = await run();
    expect(r.phase !== 'over', 'the battle was not won: ' + r.phase);
    if (rank) {
      expect(r.party.length === 1 && r.party[0].u === 92, 'the fainted Pokémon is still in the team');
      expect(r.lost.length === 1 && r.lost[0].pid === 92 && r.held.includes(211), 'it is not remembered, or its item is gone: ' + JSON.stringify([r.lost, r.held]));
      await v.locator('.frtop', { hasText: 'verloren' }).waitFor();
      expect(/Nebulak ist für immer verloren/.test(await v.innerText()), 'nobody says that it is gone');
    } else {
      const f = r.party.find((m) => m.u === 91);
      expect(r.party.length === 2 && f && f.hp === 0 && !(r.lost || []).length, 'it did not faint, or it is gone: ' + JSON.stringify([r.party.map((m) => [m.u, m.hp]), r.lost]));
      // the next fight is without it
      await again("const w = door('wild'); w.foe = { wild: 1, team: [{ pid: 16, lv: 3, m: [33], iv: 1, nat: 8, ab: 0 }] };");
      await v.locator('.frnode.k-wild').first().click();
      await v.locator('[data-act=frfight]').click();
      await v.locator('.fa').waitFor({ timeout: 30000 });
      expect(await v.locator('.facard').count() === 1, 'a fainted Pokémon fights');
      // a Center brings it back
      await again("door('center');");
      await v.locator('.frnode.k-center').click();
      await v.locator('[data-act=frheal]').click();
      expect((await run()).party.every((m) => m.hp === 1), 'the Center does not bring it back');
    }
    // no Mart does
    for (const f of [0, 4, 8]) {
      await again(`r.floor = ${f}; door('mart');`);
      await v.locator('.frnode.k-mart').first().click();
      await v.locator('.frboard').first().waitFor();
      const m = await run();
      expect(!m.map.nodes[m.map.at].shop.some((x) => /^(revive|maxrev)$/.test(x.k)), 'the Mart sells Revives');
    }
    return p;
  }]),
  ['Battle Frontier: a run starts at once, with next to nothing', async (b) => {
    const { p, v, run } = await frontierRun(b);
    const r = await run(), n = Object.values(r.bag).reduce((a, x) => a + x, 0);
    expect(r.phase === 'floor' && !r.cards && await v.locator('[data-act=frcard]').count() === 0, 'you choose a gift at the start: ' + r.phase);
    expect(r.party.length === 1 && n <= 3 && !r.held.length && !r.orbs.length, 'the bag is full before the first step: ' + JSON.stringify([r.bag, r.held, r.orbs]));
    // a run saved at its old gift goes on, and Revives leave the bag
    await p.evaluate(() => { const x = JSON.parse(localStorage.getItem('pdx.fr.run')); x.phase = 'gift'; x.cards = [{ k: 'bag', it: 'ball', n: 3 }]; delete x.box; x.bag.revive = 2; x.bag.maxrev = 1; localStorage.setItem('pdx.fr.run', JSON.stringify(x)); });
    await p.reload();
    await v.locator('[data-act=frgo]').waitFor({ timeout: 20000 });
    const o = await run();
    expect(!o.bag.revive && !o.bag.maxrev && !o.cards, 'an old run keeps its Revives or its gift: ' + JSON.stringify(o.bag));
    return p;
  }],
  ['Battle Frontier: the team is as large as the one at the end of the floor, the others wait in the box', async (b) => {
    const { p, v, run, again } = await frontierRun(b), us = (l) => (l || []).map((m) => m.u).sort().join();
    // Brock has two Pokémon, so the third one is one too many: whoever you tap makes room and goes into the box
    const three = "r.cards = null; r.queue = []; const m = r.party[0]; r.party = [{ ...m, u: 1 }, { ...m, u: 2, pid: 16, m: [33] }]; r.box = []; r.n = 9; const third = { ...m, u: 3, pid: 19, m: [33] };";
    await again(`${three} r.phase = 'map'; r.queue = [{ k: 'full', mon: third }];`);
    await v.locator('[data-act=frout][data-u="2"]').click();
    await v.locator('.frmap').waitFor({ timeout: 10000 });
    let r = await run();
    expect(us(r.party) === '1,3' && us(r.box) === '2', 'swapping went wrong: team ' + us(r.party) + ', box ' + us(r.box));
    // or it goes into the box itself
    await again(`${three} r.phase = 'map'; r.queue = [{ k: 'full', mon: third }];`);
    await v.locator('[data-act=frnofull]').click();
    await v.locator('.frmap').waitFor({ timeout: 10000 });
    r = await run();
    expect(us(r.party) === '1,2' && us(r.box) === '3', 'the third one did not go into the box: ' + us(r.box));
    // out on the road everybody can change places, the small PC on the map leads to the box
    await again(`${three} r.box = [third]; r.phase = 'map'; const a = N[0].to[0]; N[a].v = N[a].done = 1; N[a].k = 'event'; r.map.at = r.map.prev = r.node = a;`);
    await v.locator('[data-act=frbox]').click();
    await v.locator('[data-act=frboxm][data-u="3"]').click();
    await v.locator('[data-act=frboxt][data-u="2"]').click();
    await p.waitForTimeout(400);
    r = await run();
    expect(us(r.party) === '1,3' && us(r.box) === '2', 'no swap on the road: team ' + us(r.party) + ', box ' + us(r.box));
    await v.locator('[data-act=frboxout]').click();
    await v.locator('.frmap').waitFor({ timeout: 5000 });
    await again(`${three} r.party.pop(); r.box = [third]; r.phase = 'map'; const a = N[0].to[0]; N[a].v = N[a].done = 1; N[a].k = 'event'; r.map.at = r.map.prev = r.node = a;`);
    await v.locator('[data-act=frbox]').click();
    await v.locator('[data-act=frboxm][data-u="3"]').click();
    await v.locator('.btn[data-act=frboxgo]').click();
    await p.waitForTimeout(400);
    r = await run();
    expect(us(r.party) === '1,3' && !r.box.length, 'nobody came out of the box for the empty place: ' + us(r.party));
    // in a Center they can change places
    await again(`${three} r.box = [third]; door('center');`);
    await v.locator('.frnode.k-center').click();
    await v.locator('[data-act=frpc]').click();
    await v.locator('[data-act=frboxm][data-u="3"]').click();
    await v.locator('[data-act=frboxt][data-u="1"]').click();
    await p.waitForTimeout(400);
    r = await run();
    expect(us(r.party) === '2,3' && us(r.box) === '1', 'no swap in the Center: ' + us(r.party));
    await v.locator('[data-act=frboxout]').click();
    await v.locator('[data-act=frheal]').waitFor({ timeout: 5000 });
    // a floor with a smaller team at its end: somebody has to stay behind before you set off
    await again(`${three} r.party.push(third); r.phase = 'floor';`);
    await v.locator('[data-act=frgo]').click();
    await v.locator('[data-act=frboxt]').first().waitFor({ timeout: 5000 });
    expect(await v.locator('[data-act=frboxout]').isDisabled(), 'three set off where only two can');
    await v.locator('[data-act=frboxt][data-u="1"]').click();
    await v.locator('.btn[data-act=frboxgo]').click();
    await v.locator('[data-act=frboxout]').click();
    await v.locator('.frmap').waitFor({ timeout: 10000 });
    r = await run();
    expect(us(r.party) === '2,3' && us(r.box) === '1' && r.phase === 'map', 'the wrong ones set off: ' + us(r.party));
    return p;
  }],
  ['Battle Frontier: levels are luck, not a wage', async (b) => {
    const p = await page(b, { game: 'rb', lang: 'en', inside: true });
    const o = await p.evaluate(() => window.inside(`(async () => {
      await Promise.all([ensureItems(), faNeed()]);
      await frLoad(frRegion('kanto'));
      const o = { none: 0, fights: 0, two: 0, most: 0, end: 0, there: 0, past: 0, ko: 0, fought: 0, saw: 0 }, N = 900; let top = 0;
      for (let k = 0; k < N; k++) {
        // a whole first floor: the starter fights, one that joined fights along, a third one only watches
        const run = frStart('kanto', 0, 1), me = run.party[0];
        run.sign = ''; run.charms = [];
        const mate = frMon(run, 16, 5, 'x'), other = frMon(run, 16, 5, 'x');
        run.party.push(mate, other);
        let n = 0;
        for (const x of run.map.nodes) if (['wild', 'meet', 'alpha', 'trainer', 'elite'].includes(x.k)) {
          const was = me.lv, up = frGrant(run, x.k, new Set([me.u, mate.u]), { [me.u]: 2 });
          n++; o.fights++;
          if (!up.some((l) => l[0] !== other.u)) o.none++;
          o.most = Math.max(o.most, me.lv - was);
          if (n === 2) o.two += me.lv;
        }
        top = frTopLv(run); o.end += me.lv; o.there += me.lv >= frTopLv(run); o.past += me.lv > frTopLv(run);
        o.ko += me.lv - 5; o.fought += mate.lv - 5; o.saw += other.lv - 5;
      }
      for (const k of ['two', 'end', 'ko', 'fought', 'saw']) o[k] /= N;
      o.none /= o.fights; o.there /= N; o.past /= N; o.top = top;
      return o;
    })()`));
    const said = JSON.stringify(o);
    expect(o.two < 8, 'two fights already make you strong: ' + said);
    expect(o.none > 0.24 && o.most >= 3 && o.most <= 7, 'every fight brings a level, or never several at once: ' + said);
    expect(o.end < o.top - 1.5 && o.there > 0.04 && o.there < 0.4 && o.past > 0.01, 'a whole floor is worth the level of the Gym Leader, or nobody ever gets there by luck: ' + said);
    expect(o.ko > o.fought * 1.1 && o.fought > o.saw * 1.5, 'it makes no difference who fights: ' + said);
    return p;
  }],
  ['Battle Frontier: whoever waits in the box keeps up, and shows what it learned when it comes out', async (b) => {
    const p = await page(b, { game: 'rb', lang: 'en', inside: true });
    const o = await p.evaluate(() => window.inside(`(async () => {
      await Promise.all([ensureItems(), faNeed()]);
      await frLoad(frRegion('kanto'));
      const o = { worst: 99, gap: 0, n: 0, quiet: true, came: '' };
      for (let k = 0; k < 40; k++) {
        // three fight through eight floors, a Pidgey waits in the box all the time
        const run = frStart('kanto', 0, 1); run.sign = ''; run.charms = [];
        run.party.push(frMon(run, 16, 5, 'x'), frMon(run, 19, 5, 'x'));
        const bird = frMon(run, 16, 5, 'x'); run.box = [bird];
        for (let f = 0; f < 8; f++) {
          run.floor = f; if (f) frMakeMap(run); run.sign = '';
          for (const x of run.map.nodes) if (['wild', 'meet', 'alpha', 'trainer', 'elite'].includes(x.k)) { run.queue = []; const up = frGrant(run, x.k, new Set(run.party.map((m) => m.u)), {}); if (run.queue.some((q) => q.u === bird.u) || up.some((l) => l[0] === bird.u)) o.quiet = false; }
          const team = run.party.reduce((a, m) => a + m.lv, 0) / 3;
          o.worst = Math.min(o.worst, bird.lv - team); o.gap += bird.lv - team; o.n++;
        }
        // out of the box: what it missed comes now, not a dozen questions
        run.queue = []; run.party.pop(); frFromBox(run, bird.u); frSettle(run);
        const q = run.queue.filter((y) => y.u === bird.u);
        o.came = q.map((y) => y.k).join(); o.asks = Math.max(o.asks || 0, q.filter((y) => y.k === 'move').length);
        if (!q.some((y) => y.k === 'evo')) o.noevo = bird.lv;
      }
      o.gap /= o.n;
      return o;
    })()`));
    const said = JSON.stringify(o);
    expect(o.worst >= -5 && o.gap > -3 && o.gap < 1, 'whoever waits in the box falls behind: ' + said);
    expect(o.quiet, 'the box interrupts with news: ' + said);
    expect(!o.noevo && o.asks <= 2, 'it does not evolve when it comes out, or asks too much: ' + said);
    return p;
  }],
  ['Battle Frontier: tapping twice gives only one away', async (b) => {
    const { p, v, run, again } = await frontierRun(b);
    await again("const n = door('event'), m = r.party[0]; r.cards = null; n.ev = { k: 'trade', mon: { pid: 100 } }; r.party = [{ ...m, u: 1 }, { ...m, u: 2, pid: 16, m: [33] }]; r.n = 9;");
    await v.locator('.frnode.k-event').first().click();
    await v.locator('[data-act=frdo]').click();
    await p.locator('#sheetBody [data-u="2"]').waitFor();
    await p.locator('#sheetBody').evaluate((e) => { const [a, z] = e.querySelectorAll('[data-u]'); z.click(); z.click(); a.click(); });
    await p.waitForTimeout(700);
    const r = await run();
    expect(r.party.length === 2 && r.party.some((m) => m.u === 1) && !r.party.some((m) => m.u === 2), 'not exactly one was given away: ' + JSON.stringify(r.party.map((m) => [m.u, m.pid])));
    return p;
  }],
  ['Battle Frontier: nothing in the mode tells a level', async (b) => {
    const { p, v, run, again } = await frontierRun(b), bad = [];
    const look = async (where) => {
      const h = await p.evaluate(() => { const V = [...document.querySelectorAll('#tab-hub .view')].pop(), S = document.querySelector('#sheet'); return V.innerHTML + (S.hidden ? '' : S.innerHTML); });
      if (/\bLv\b|Level/.test(h)) bad.push(`${where}: ${(/.{0,30}(\bLv\b|Level).{0,20}/.exec(h) || [''])[0]}`);
    };
    const team = "const m = r.party[0]; r.cards = null; r.queue = []; r.party = [{ ...m, u: 1, pid: 26, lv: 9, exp: 729, m: [85], b: [], hp: 0.5 }, { ...m, u: 2, pid: 16, lv: 7, m: [33], b: [] }]; r.box = [{ ...m, u: 3, pid: 19, lv: 7, m: [33], b: [] }]; r.n = 9; r.bag = { potion: 1, candy: 1, ball: 1 };";
    await again(`${team} r.phase = 'map'; const a = N[0].to[0]; N[a].v = N[a].done = 1; N[a].k = 'event'; r.map.at = r.map.prev = r.node = a;`);
    await look('map');
    await v.locator('.frmate').first().click(); await p.locator('#sheetBody .frms').waitFor(); await look('sheet of a Pokémon');
    await p.locator('#sheetDone').click(); await p.waitForTimeout(400);
    await v.locator('[data-act=frbag]').click(); await p.waitForTimeout(400); await look('bag'); await p.locator('#sheetDone').click(); await p.waitForTimeout(400);
    await v.locator('[data-act=frbox]').click(); await v.locator('[data-act=frboxm]').first().click(); await look('box');
    await again(`${team} const w = door('wild'); w.foe = { wild: 1, team: [{ pid: 19, lv: 4, m: [33], iv: 1, nat: 8, ab: 0, shiny: 1 }] };`);
    await v.locator('.frnode.k-wild').first().click(); await v.locator('[data-act=frfight]').waitFor({ timeout: 10000 }); await look('wild');
    await v.locator('[data-act=frthrow]').click(); await v.locator('.frballs').waitFor(); await look('catching');
    await again(`${team} r.party[0].dry = r.party[1].dry = 99; const w = door('trainer'); w.foe = { cls: 0, team: [{ pid: 19, lv: 4, m: [33], iv: 1, nat: 8, ab: 0 }] };`);
    await v.locator('.frnode.k-trainer').first().click(); await v.locator('[data-act=frfight]').waitFor({ timeout: 10000 }); await look('trainer');
    await frontierFight(p, v, run);
    await v.locator('.frmate .frlvup').first().waitFor({ timeout: 15000 }); await look('after the fight');
    await again(`${team} r.phase = 'map'; r.queue = [{ k: 'full', mon: { ...m, u: 4, pid: 50, lv: 8, m: [10], b: [] } }];`);
    await v.locator('[data-act=frnofull]').waitFor(); await look('somebody new');
    expect(!bad.length, bad.join(' | '));
    expect(!(await v.locator('.frmate small').count()), 'there is still a number under the team');
    return p;
  }],
  ['Battle Frontier: a book only helps somebody who can learn what it says', async (b) => {
    const { p, v, again } = await frontierRun(b);
    await again("r.cards = null; r.phase = 'map'; r.orbs = ['m57']; const m = r.party[0]; r.party = [{ ...m, u: 1, pid: 6 }, { ...m, u: 2, pid: 9, m: [33] }];"); // Surf
    await v.locator('[data-act=frorbs]').click();
    await p.locator('#sheetBody [data-u="2"]').waitFor();
    expect(await p.locator('#sheetBody [data-u="1"]').isDisabled(), 'Charizard can learn Surf');
    expect(await p.locator('#sheetBody [data-u="2"]').isEnabled(), 'Blastoise can not learn Surf');
    return p;
  }],
  ['Battle Frontier: two wait for you from the fifth floor on, and special rooms are special', async (b) => {
    const { p, v, run, again } = await frontierRun(b), special = ['treasure', 'curse', 'sacrifice', 'dice', 'arcade', 'library', 'lab', 'alpha'];
    const floor = async (f) => {
      await again(`r.cards = null; r.queue = []; r.deal = null; r.floor = ${f - 1}; r.phase = 'map'; r.map.beat = 1;`);
      await v.locator('[data-act=frdown]').click();
      await v.locator('[data-act=frgo]').waitFor();
      return (await run()).map.nodes;
    };
    const first = (await run()).map.nodes.length;
    for (const f of [4, 6]) {
      const all = await floor(f), m = all.filter((n) => n.k === 'meet');
      expect(all.length > first, `floor ${f + 1} has ${all.length} rooms, the first one ${first}`);
      expect(m.length === 2 && m[0].meet.pid !== m[1].meet.pid, `${m.length} encounters on floor ${f + 1}`);
    }
    expect((await floor(2)).filter((n) => n.k === 'meet').length === 1, 'not one encounter on floor 3');
    const n = [];
    for (let i = 0; i < 14; i++) n.push((await floor(1 + (i % 7))).filter((x) => special.includes(x.k)).length);
    expect(n.includes(0) && Math.max(...n) <= 2 && n.reduce((a, x) => a + x, 0) / n.length < 1.2, 'special rooms per floor: ' + n.join(' '));
    return p;
  }],
  ['Battle Frontier: a new level keeps showing after the fight, without moving when motion is reduced', async (b) => {
    const { p, v, run, again } = await frontierRun(b, 0, { inside: true });
    const win = async () => {
      await again("r.cards = null; r.queue = []; const w = door('wild'), m = r.party[0]; w.foe = { wild: 1, team: [{ pid: 16, lv: 4, m: [33], iv: 1, nat: 8, ab: 0 }] }; r.party = [{ ...m, u: 1, pid: 26, lv: 5, exp: 125, hp: 1, m: [85], b: [] }];");
      await v.locator('.frnode.k-wild').first().click();
      await v.locator('[data-act=frfight]').waitFor({ timeout: 10000 });
      await p.evaluate(() => window.inside('FR_JUMP.splice(0, 9, [3, 1]); frRun().party[0].dry = 99;')); // after so many fights without one it is certain
      await frontierFight(p, v, run);
      await v.locator('.frmate .frlvup').first().waitFor({ timeout: 15000 });
      expect((await run()).party[0].lv === 8, 'not three new levels: ' + (await run()).party[0].lv);
      expect(/klick/.test(await v.locator('.frtop').innerText()) && await v.locator('.frspurt').count() === 1, 'three levels at once are nothing special');
      await p.waitForTimeout(3500);
      return v.locator('.frmate .frlvup').first().evaluate((el) => el.getAnimations({ subtree: true }).filter((a) => a.effect.getTiming().iterations === Infinity).length);
    };
    expect(await win() > 0, 'the new level does not keep moving');
    await v.locator('[data-act=frnext]').click();
    await v.locator('.frmap').waitFor({ timeout: 10000 });
    await p.emulateMedia({ reducedMotion: 'reduce' });
    expect(await win() === 0, 'it moves although motion is reduced');
    return p;
  }],
  ['Battle Frontier: it sounds of recordings, and Pokémon have their voices of today', async (b) => {
    const { p, v, run, again } = await frontierRun(b, 0, { inside: true }), got = [];
    p.on('request', (q) => { const m = /\/snd\/([^?]+)/.exec(q.url()); if (m) got.push(m[1]); });
    await p.evaluate(() => localStorage.setItem('pdx.bsound', 'true')); // the other tests are quiet
    await p.addInitScript(() => { window.beeps = 0; const f = BaseAudioContext.prototype.createOscillator; BaseAudioContext.prototype.createOscillator = function () { window.beeps++; return f.call(this); }; });
    await again("r.cards = null; const w = door('wild'); w.foe = { wild: 1, team: [{ pid: 16, lv: 2, m: [33], iv: 1, nat: 8, ab: 0 }] }; r.map.mood = { ...r.map.mood, land: 'coast', sky: '', hour: 'day' }; r.party = [{ ...r.party[0], pid: 26, lv: 5, exp: 125, hp: 1, m: [85], b: [] }];");
    await v.locator('.frnode.k-wild').first().click();
    await v.locator('[data-act=frfight]').waitFor({ timeout: 10000 });
    await p.mouse.click(195, 330); // the first touch wakes the sound up
    await p.waitForTimeout(1200);
    expect(got.includes('air/waves.mp3'), 'no waves at the coast: ' + got.filter((x) => x.startsWith('air')).join());
    await v.locator('[data-act=frfight]').click();
    await v.locator('.fa').waitFor({ timeout: 30000 });
    await p.waitForTimeout(700);
    expect(await p.evaluate(() => window.inside('FR_AMB.key')) === 'coast', 'the coast falls silent when they fight');
    await p.evaluate(() => window.inside('frRun().party[0].dry = 99;')); // so that a new level is certain
    for (let i = 0; i < 200 && (await run()).phase === 'battle'; i++) await p.waitForTimeout(250);
    await v.locator('.frmate .frlvup').first().waitFor({ timeout: 15000 });
    for (const k of ['ko', 'won', 'levelup', 'found', 'pop']) expect(got.includes(`${k}.mp3`), `the sound ${k} is never loaded`);
    expect(got.some((x) => /^hith?\d\.mp3$/.test(x)), 'no hit is heard');
    expect(got.some((x) => x.startsWith('cry/')) && !got.some((x) => x.startsWith('cryo/')), 'an old 8-bit cry: ' + got.filter((x) => x.startsWith('cry')).join());
    expect(await p.evaluate(() => window.beeps) === 0, 'the browser makes sounds of its own');
    return p;
  }],
  ['Battle Frontier: the sacrifice room can end a run', async (b) => {
    const { p, v, run, again } = await frontierRun(b);
    await again("door('sacrifice'); r.party[0].hp = 0.1;");
    await v.locator('.frnode.k-sacrifice').click();
    await v.locator('[data-act=frgive]').waitFor();
    expect(!/%/.test(await v.innerText()), 'the room gives its price away');
    await v.locator('[data-act=frgive]').click();
    await v.locator('[data-act=fragain]').waitFor({ timeout: 5000 });
    expect((await run()).phase === 'over' && /Stacheln/.test(await v.innerText()), 'the last Pokémon gave its life, but the run goes on');
    return p;
  }],
  ['Battle Frontier: a trainer shows Poké Balls, not the team', async (b) => {
    const { p, v, run, again } = await frontierRun(b);
    await again("door('trainer');");
    await v.locator('.frnode.k-trainer').first().click();
    await v.locator('[data-act=frfight]').waitFor();
    const r = await run(), n = r.map.nodes[r.map.at].foe.team.length;
    expect(await v.locator('.frteamb .iti').count() === n, 'not one ball for each Pokémon');
    expect(await v.locator('.fropp .spr, .fropp .art').count() === 0, 'the team is given away before the battle');
    return p;
  }],
  ['Battle Frontier: the Gym Leader is locked until the rival is beaten', async (b) => {
    const { p, v, run, again } = await frontierRun(b);
    const next = "const g = N.find((n) => n.k === 'boss').to[0]; N[g].v = N[g].done = 1; r.map.at = r.map.prev = r.node = g; r.phase = 'map'; r.sign = ''; r.queue = [];";
    await again(next + " if (N[g].k === 'elite') { N[g].k = 'wild'; N.find((n) => n.k === 'trainer').k = 'elite'; }");
    expect((await run()).map.nodes.some((n) => n.k === 'elite' && !n.done), 'no rival on the first floor');
    await v.locator('.frnode.k-boss.shut').click();
    await p.waitForTimeout(700);
    expect((await run()).phase === 'map' && await v.locator('.frmap').count() === 1, 'the Gym Leader lets you in before the rival');
    expect(/wartet noch auf dich/.test(await v.innerText()), 'nothing says why the door stays shut');
    await again("N.filter((n) => n.k === 'elite').forEach((n) => { n.v = n.done = 1; });");
    expect(await v.locator('.frnode.k-boss.shut').count() === 0, 'still locked after the rival');
    await v.locator('.frnode.k-boss').click();
    await v.locator('[data-act=frturn]').waitFor({ timeout: 5000 });
    return p;
  }],
  ['Battle Frontier: the map is a long way to scroll, with big rooms and you in view', async (b) => {
    const { p, v, run, again } = await frontierRun(b);
    await again("N.forEach((n) => { if (n.k !== 'boss') n.v = n.done = 1; }); r.map.secret = 1; r.map.at = r.map.prev = r.node = 3; r.phase = 'map'; r.sign = ''; r.queue = [];");
    await p.waitForTimeout(500);
    const m = await p.evaluate(() => {
      const V = [...document.querySelectorAll('#tab-hub .view')].pop(), sc = V.querySelector('.scroller'), box = (el) => el.getBoundingClientRect(), all = [...V.querySelectorAll('.frnode')].map(box), here = box(V.querySelector('.frnode.here'));
      const N = JSON.parse(localStorage.getItem('pdx.fr.run')).map.nodes, at = N.map((n) => [n.px * 3.9, n.py]);
      let way = 1e9, any = 1e9;
      at.forEach((a, i) => at.forEach((z, j) => { if (j <= i) return; const d = Math.hypot(a[0] - z[0], a[1] - z[1]); any = Math.min(any, d); if (N[i].to.includes(j)) way = Math.min(way, d); }));
      return { screens: sc.scrollHeight / sc.clientHeight, room: Math.min(...all.map((r) => Math.min(r.width, r.height))), rooms: all.length, of: N.length, way, any, you: (here.bottom - 20 - box(sc).top) / sc.clientHeight, wide: sc.scrollWidth - sc.clientWidth, land: box(V.querySelector('.frmap canvas')).height / box(V.querySelector('.frmap')).height };
    });
    expect(m.rooms === m.of && m.screens > 1.3 && m.wide <= 0 && Math.abs(m.land - 1) < 0.01, 'the map does not go on below the screen: ' + JSON.stringify(m));
    expect(m.room >= 80 && m.way >= 112 && m.any >= 112, 'rooms too small or too close: ' + JSON.stringify(m));
    expect(m.you > 0.15 && m.you < 0.85, 'you are not in view: ' + JSON.stringify(m));
    // the lead walks to another room and the page goes with it
    const all = (await run()).map.nodes, far = all.map((n, i) => i).filter((i) => i !== 3 && all[i].k !== 'boss').sort((x, y) => Math.abs(all[y].py - all[3].py) - Math.abs(all[x].py - all[3].py))[0], y0 = await p.evaluate(() => document.querySelector('.scroller:has(.frmap)').scrollTop);
    await v.locator(`.frnode[data-i="${far}"]`).dispatchEvent('click');
    await v.locator(`.frnode.here[data-i="${far}"]`).waitFor({ timeout: 15000 });
    expect((await run()).map.at === far && await p.evaluate(() => document.querySelector('.scroller:has(.frmap)').scrollTop) !== y0, 'the page did not follow the walk');
    return p;
  }],
  ['Battle Frontier: the ground of rooms you have not been in glows, that of the others does not', async (b) => {
    const { p, v, again } = await frontierRun(b, 0, { inside: true });
    await p.emulateMedia({ reducedMotion: 'reduce' }); // then the picture stands still and can be compared with itself
    // two rooms in, and back at the entrance: what lies behind the first rooms is open, but not next door. One of them is tall grass
    await again(`Object.assign(r.map.mood, { land: 'meadow', sky: '', hour: 'day' }); r.sign = ''; r.queue = []; r.phase = 'map';
      const M = r.map.nodes, near = M[0].to, on = near.flatMap((i) => M[i].to).filter((i) => i && !near.includes(i) && M[i].k !== 'boss');
      near.forEach((i) => { M[i].v = M[i].done = 1; M[i].k = 'event'; }); if (on.length) M[on[0]].k = 'wild'; r.map.at = r.map.prev = r.node = 0;`);
    await v.locator('.frmap').waitFor();
    await p.waitForTimeout(900);
    // the same map once more without the light: what is different is the light
    const all = await p.evaluate(() => window.inside(`(async () => {
      const V = STACKS.hub[STACKS.hub.length - 1], st = V.state, run = frRun(), N = run.map.nodes, W = frWorld(run, st.live.el.width * FR_PX), pic = () => { const c = V.state.live.el; return c.getContext('2d').getImageData(0, 0, c.width, c.height); };
      const lit = pic(), was = frGlade, none = document.createElement('canvas'); none.width = none.height = 2;
      frGlade = () => none; V.render(); await new Promise((r) => setTimeout(r, 900));
      const dark = pic(); frGlade = was;
      return frKnown(run).map((i) => {
        const l = []; for (let q = 0; q < 40; q++) { const x = Math.round(W.rooms[i].x + Math.cos(q / 6.37) * 20), y = Math.round(W.rooms[i].y + 1 + Math.sin(q / 6.37) * 7) - st.mapTop, o = (y * lit.width + x) * 4, a = lit.data, n = dark.data; if (a[o + 3]) l.push(a[o] - n[o] + a[o + 1] - n[o + 1] - (a[o + 2] - n[o + 2])); }
        l.sort((x, y) => x - y); return { k: N[i].k, v: N[i].v ? 1 : 0, next: N[run.map.at].to.includes(i), by: l[l.length >> 1] };
      });
    })()`));
    const fresh = all.filter((x) => !x.v && x.k !== 'boss'), been = all.filter((x) => x.v);
    expect(fresh.some((x) => !x.next), 'nothing open that is not next door: ' + JSON.stringify(all));
    expect(fresh.every((x) => x.by > 20 && x.by < 230), 'an open room does not glow, or far too much: ' + JSON.stringify(all));
    expect(been.length > 1 && been.every((x) => Math.abs(x.by) < 5), 'rooms you know glow as well: ' + JSON.stringify(all));
    return p;
  }],
  ['Battle Frontier: the map stays as it is on a computer with visible scrollbars', async () => {
    const own = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
    try {
      const { p, v, again } = await frontierRun(own);
      await again("N.forEach((n) => { if (n.k !== 'boss') n.v = n.done = 1; }); r.map.secret = 1; r.map.at = r.map.prev = r.node = 3; r.phase = 'map'; r.sign = ''; r.queue = [];");
      await v.locator('.frmap').waitFor();
      await p.waitForTimeout(1200);
      const n = await p.evaluate(async () => { let k = 0; new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((x) => { if (x.nodeType === 1 && (x.matches('.frmap') || x.querySelector('.frmap'))) k++; }))).observe(document.querySelector('#tab-hub'), { childList: true, subtree: true }); await new Promise((r) => setTimeout(r, 2000)); return k; });
      expect(n === 0, `the map draws itself again and again: ${n} times in two seconds`);
      if (p.errors.length) throw new Error(p.errors.join(' | '));
    } finally { await own.close(); }
    return null;
  }],
  ['Battle Frontier: every run has another map, and the land moves unless motion is reduced', async (b) => {
    const one = await frontierRun(b), a = await one.run();
    const shot = (p) => p.evaluate(() => { const c = document.querySelector('.frmap canvas'), g = c.getContext('2d'), y = Math.round(document.querySelector('.scroller:has(.frmap)').scrollTop / 2); return [...g.getImageData(0, y, c.width, 380).data].filter((_, i) => i % 4 < 3).join(); });
    await one.again("r.phase = 'map'; r.queue = []; r.sign = '';");
    await one.p.waitForTimeout(3500);
    const s1 = await shot(one.p);
    expect(new Set(s1.split(',')).size > 60, 'the land is not painted');
    await one.p.waitForTimeout(700);
    expect(s1 !== await shot(one.p), 'nothing moves');
    await one.p.emulateMedia({ reducedMotion: 'reduce' });
    await one.p.reload(); await one.p.waitForSelector('#splash', { state: 'detached' });
    await one.v.locator('.frmap').waitFor();
    await one.p.waitForTimeout(900);
    const s2 = await shot(one.p);
    await one.p.waitForTimeout(700);
    expect(s2 === await shot(one.p), 'the land moves although motion is reduced');
    const two = await frontierRun(b), z = await two.run(), map = (r) => JSON.stringify(r.map.nodes.map((n) => [n.x, n.y, n.k]));
    expect(map(a) !== map(z) && a.map.mood.seed !== z.map.mood.seed, 'two runs have the same first floor');
    await two.p.context().close();
    return one.p;
  }],
  ['Battle Frontier: a run from before the painted map goes on, wherever it was saved', async (b) => {
    const { p, v, run, again } = await frontierRun(b), errs = [];
    p.on('pageerror', (e) => errs.push(String(e)));
    for (const phase of ['floor', 'foe', 'map']) {
      await again(`${phase === 'foe' ? "door('wild'); r.map.at = r.node = N[0].to[0]; N[r.node].foe = { team: [{ pid: 16, lv: 4, m: [33], iv: 10, ab: 0 }] };" : ''} delete r.map.lay; delete r.map.mood; r.queue = []; r.phase = '${phase}';`);
      await v.locator({ floor: '[data-act=frgo]', foe: '[data-act=frfight]', map: '.frmap' }[phase]).waitFor({ timeout: 10000 });
      await p.waitForTimeout(900);
      const m = (await run()).map;
      expect(!errs.length && m.lay === 2 && m.mood && m.mood.land, `an old run saved at "${phase}" was not brought up to date: ` + errs[0]);
    }
    return p;
  }],
  ['Battle Frontier: a fight takes place in the land of the floor, on one screen, and the place is alive', async (b) => {
    const { p, v, again } = await frontierRun(b), light = {};
    const shot = () => p.evaluate(() => [...document.querySelectorAll('.fac')].pop().toDataURL());
    for (const land of ['snow', 'volcano']) {
      await again(`door('trainer').foe = { cls: 0, team: [{ pid: 213, lv: 4, m: [150], iv: 10, ab: 0 }] }; r.cards = null; Object.assign(r.map.mood, { land: '${land}', sky: '', hour: 'day' }); r.map.at = r.node = N[0].to[0]; r.phase = 'foe';`);
      await v.locator('[data-act=frfight]').click();
      await v.locator('[data-act=fago]').waitFor({ timeout: 30000 });
      await p.waitForTimeout(900);
      light[land] = await p.evaluate(() => { const c = [...document.querySelectorAll('.fac')].pop(), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] + d[i + 1] + d[i + 2]; return n / (d.length / 4) / 3; });
    }
    expect(light.snow > light.volcano + 60, 'snow and a volcano look alike: ' + JSON.stringify(light));
    const m = await p.evaluate(() => {
      const V = [...document.querySelectorAll('#tab-hub .view')].pop(), sc = V.querySelector('.scroller'), r = (s) => V.querySelector(s).getBoundingClientRect(), S = sc.getBoundingClientRect(), f = r('.fac'), bar = r('.fabar'), go = r('[data-act=fago]');
      return { wide: Math.round(f.width - S.width), more: sc.scrollHeight - sc.clientHeight, low: Math.round(bar.bottom - S.bottom), above: Math.round(bar.top - go.bottom), card: Math.round(r('.facard').width) };
    });
    expect(m.wide === 0 && m.more <= 0 && m.low <= 0 && m.above >= 0 && m.card >= 44, 'the fight does not fill one screen: ' + JSON.stringify(m));
    const one = await shot();
    await p.waitForTimeout(700);
    expect(one !== await shot(), 'nothing moves');
    return p;
  }],
  ['Battle Frontier: they fight by themselves, three at a time; you drag, point, call back, send in and heal', async (b) => {
    const { p, v, run, again } = await frontierRun(b, 0, { inside: true }), A = 'STACKS.hub[STACKS.hub.length - 1].state.fa', F = (c) => p.evaluate((x) => window.inside(x), `(() => { const A = ${A}, F = A.F, U = F.units, mine = U.filter((u) => !u.side); return ${c}; })()`);
    const at = (c) => F(`(() => { const u = ${c}, r = A.cv.getBoundingClientRect(); return { x: r.left + A.sx(u.x), y: r.top + A.sy(u.y) - 8, n: u.n, ux: u.x, uy: u.y }; })()`);
    await again("const n = door('trainer'), m = r.party[0]; r.cards = null; r.bag = { potion: 2 }; n.foe = { cls: 0, team: [213, 213, 213, 213].map((pid) => ({ pid, lv: 12, m: [33], iv: 10, nat: 1, ab: 0 })) }; r.party = [[6, 53], [9, 57], [3, 22], [26, 85], [65, 94]].map(([pid, mv], i) => ({ ...m, u: i + 1, pid, lv: 16, exp: 4096, hp: i ? 1 : 0.5, m: [mv], b: [] })); r.n = 9;");
    await v.locator('.frnode.k-trainer').first().click();
    await v.locator('[data-act=frfight]').click();
    await v.locator('[data-act=fago]').waitFor({ timeout: 30000 });
    await p.waitForTimeout(800);
    expect(await v.locator('.facard').count() === 5 && await v.locator('.facard.field').count() === 3 && await v.locator('.faballs i').count() === 4, 'not three of five on the field, or not four balls');
    // before it starts: drag one, and swap one for somebody on the bench
    const a = await at('mine[0]');
    await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x + 40, a.y + 50, { steps: 4 }); await p.mouse.up();
    const z = await at('mine[0]');
    expect(z.ux > a.ux + 10 && z.uy > a.uy + 10, 'dragging does not move it: ' + JSON.stringify([a, z]));
    await v.locator('.facard').nth(3).click();
    expect(await F("mine.map((u) => (u.where === 'field' ? 1 : 0)).join('')") === '11010', 'no swap before the start');
    await v.locator('[data-act=fago]').click();
    await p.waitForFunction((x) => window.inside(x), `(() => { const F = ${A}.F; return F.live[1].length === 3; })()`, { timeout: 8000 });
    expect(await F('F.live[0].length') === 3, 'not three against three');
    // the bag: time nearly stands still, a potion goes to whoever you touch
    await v.locator('[data-act=fabag]').click();
    await p.waitForTimeout(500);
    const t0 = await F('F.t'); await p.waitForTimeout(1000); const t1 = await F('F.t');
    expect(t1 - t0 < 0.3 && t1 > t0, `time runs on while the bag is open: ${t1 - t0}`);
    await v.locator('[data-act=faitem]').first().click();
    const hp = await F('mine[0].hp');
    await v.locator('.facard').first().click();
    expect(await F('mine[0].hp') > hp && (await run()).bag.potion === 1 && !(await v.locator('.fatray.on').count()), 'the potion did not arrive: ' + JSON.stringify([hp, await F('mine[0].hp'), (await run()).bag]));
    // the next one has to wait three seconds of the fight, and the bag shows it
    const open = await F('[F.usedAt > 0, (F.usedAt = F.t, A.bagEl.click(), A.open), (F.usedAt = F.t - 3.01, A.bagEl.click(), A.open), (A.bagEl.click(), A.open), (F.usedAt = F.t, 0)]');
    expect(JSON.stringify(open) === '[true,false,true,false,0]', 'the bag opens again at once, or never: ' + JSON.stringify(open));
    await v.locator('.fabagb.rest').waitFor({ timeout: 5000 });
    // pointing at a foe is a wish, touching it again takes it back
    const foe = await at('F.live[1][0]');
    await p.touchscreen.tap(foe.x, foe.y);
    expect(await F('F.focus && F.focus.n') === foe.n, 'touching a foe does not point at it');
    // calling back by touching it, sending in with the picture below
    const who = await at("F.live[0].find((u) => !(F.big && F.big.u === u))");
    await v.locator(`.facard[data-n="${who.n}"]`).click();
    expect(['leaving', 'bench'].includes(await F(`U[${who.n}].where`)), 'calling back does nothing: ' + await F(`U[${who.n}].where`));
    const rest = await F("mine.filter((u) => u.where === 'bench' && u.hp > 0 && F.next !== u).map((u) => u.n)[0]");
    await v.locator(`.facard[data-n="${rest}"]`).click();
    await p.waitForFunction((x) => window.inside(x), `['ball', 'field'].includes((${A} || { F: { units: [] } }).F.units[${rest}].where)`, { timeout: 5000 });
    // and without a hand on it, it comes to an end
    for (let i = 0; i < 200 && (await run()).phase === 'battle'; i++) await p.waitForTimeout(250);
    expect(['after', 'map', 'evo', 'learn'].includes((await run()).phase), 'the fight was not won: ' + (await run()).phase);
    return p;
  }],
  ['Battle Frontier: a fight can run at two or three times the speed, and the next one remembers it', async (b) => {
    const { p, v, again } = await frontierRun(b, 0, { inside: true }), F = (c) => p.evaluate((x) => window.inside(x), `(() => { const A = STACKS.hub[STACKS.hub.length - 1].state.fa, F = A.F; return ${c}; })()`);
    const start = async () => {
      await again("const w = door('wild'), m = r.party[0]; r.cards = null; r.bag = { potion: 1 }; w.foe = { wild: 1, team: [{ pid: 213, lv: 60, m: [150], iv: 10, nat: 1, ab: 0 }] }; r.party = [{ ...m, u: 1, pid: 113, lv: 40, exp: 51200, hp: 0.9, m: [45], b: [] }];");
      await v.locator('.frnode.k-wild').first().click();
      await v.locator('[data-act=frfight]').click();
      await v.locator('.fa:not(.pre)').waitFor({ timeout: 30000 });
      await p.waitForTimeout(700);
    };
    // how much of the fight goes by in a second while nothing big happens
    const pace = async () => { await F('(F.bigAt = 1e9, F.big = null, 1)'); await p.waitForTimeout(500); const [a, t] = await F('[F.t, performance.now()]'); await p.waitForTimeout(1200); const [c, z] = await F('[F.t, performance.now()]'); return (c - a) / ((z - t) / 1000); };
    await start();
    const b1 = v.locator('[data-act=faspeed]'), one = await pace();
    expect(one > 0.75 && one < 1.1 && /1/.test(await b1.getAttribute('aria-label')), 'a fight does not start at its own speed: ' + one);
    const box = await b1.boundingBox();
    expect(box.width >= 44 && box.height >= 44, 'the button is too small to hit: ' + JSON.stringify(box));
    await b1.click(); const two = await pace();
    await b1.click(); const three = await pace();
    expect(two > one * 1.6 && two < one * 2.4 && three > one * 2.4 && three < one * 3.5, 'not two and three times as fast: ' + [one, two, three].map((x) => x.toFixed(2)));
    // the bag still gives you time
    await v.locator('[data-act=fabag]').click();
    expect(await pace() < 0.15, 'time runs while the bag is open');
    await v.locator('[data-act=fabag]').click();
    // the next fight goes on like this, and a third tap is back to normal
    await start();
    expect(/3/.test(await b1.getAttribute('aria-label')), 'the next fight has forgotten it');
    await b1.click();
    expect(/1/.test(await b1.getAttribute('aria-label')) && await pace() < 1.2, 'a third tap is not back to normal');
    return p;
  }],
  ['Battle Frontier: closing the app in the middle of a fight does not undo it, and you can run from a wild one', async (b) => {
    const { p, v, run, again } = await frontierRun(b);
    await again("const w = door('wild'), m = r.party[0]; r.cards = null; w.foe = { wild: 1, team: [{ pid: 213, lv: 50, m: [150], iv: 10, nat: 1, ab: 0 }] }; r.party = [{ ...m, u: 1, pid: 9, lv: 40, exp: 64000, hp: 1, m: [55], b: [] }];");
    await v.locator('.frnode.k-wild').first().click();
    await v.locator('[data-act=frfight]').click();
    await v.locator('.fa').waitFor({ timeout: 30000 });
    for (let i = 0; i < 60 && !((await run()).live && (await run()).live.f[0] < 0.9); i++) await p.waitForTimeout(250);
    const hurt = (await run()).live.f[0];
    expect(hurt < 0.9 && hurt > 0, 'nothing is kept while they fight: ' + hurt);
    await p.reload();
    await p.waitForSelector('#splash', { state: 'detached' });
    await v.locator('[data-act=frfight]').waitFor({ timeout: 20000 });
    expect(/mittendrin/.test(await v.innerText()), 'nothing says that you were in the middle of it');
    await v.locator('[data-act=frfight]').click();
    await v.locator('.fa').waitFor({ timeout: 30000 });
    await p.waitForTimeout(3600);
    const now = (await run()).live;
    expect(!now || now.f[0] <= hurt + 0.001, `closing the app healed it: ${hurt} before, ${now && now.f[0]} after`);
    if ((await run()).phase === 'battle') {
      await v.locator('.nav-back').click();
      await p.locator('#sheetBody [data-x]').click();
      await v.locator('.frmap').waitFor({ timeout: 10000 });
      const r = await run();
      expect(r.phase === 'map' && !r.live && r.party.length === 1, 'running away went wrong: ' + JSON.stringify([r.phase, r.live, r.party.length]));
    }
    return p;
  }],
  ['Battle Frontier: while a fight is getting ready, a second tap changes nothing', async (b) => {
    const { p, v, run, again } = await frontierRun(b, 0, { inside: true }); // without the offline worker, so the delay below counts
    await again("const n = door('trainer'); r.cards = null; n.foe = { cls: 0, team: [{ pid: 213, lv: 5, m: [33], iv: 10, ab: 0 }] };");
    await v.locator('.frnode.k-trainer').first().click();
    await v.locator('[data-act=frturn]').waitFor({ timeout: 10000 });
    await p.waitForTimeout(700);
    await p.emulateMedia({ reducedMotion: 'reduce' }); // then no closing picture lies over the page
    await p.route('**/img/walk/**', async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.continue(); }); // a slow connection
    const [x, y] = await v.locator('[data-act=frturn]').evaluate((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await v.locator('[data-act=frfight]').click();
    await p.touchscreen.tap(x, y);
    await v.locator('.fa').waitFor({ timeout: 15000 });
    expect((await run()).phase === 'battle', 'the way back still worked: ' + (await run()).phase);
    await p.waitForTimeout(800);
    await v.locator('[data-act=fago]').click();
    await p.waitForTimeout(400);
    expect(!(await v.locator('.fa.pre').count()), 'the fight does not start');
    return p;
  }],
  ['Battle Frontier: everybody can fight everybody in every hall', async (b) => {
    const [p, bad] = await frontierRules(b, `
      const R = frRegion('paldea'), pids = [...MON.keys()].filter((x) => x <= R.max && frLearn(R, x).length), any = (l) => l[Math.floor(Math.random() * l.length)], out = [], mv = [...MOVE.values()].filter((m) => m.gen <= 9 && FA_MV[m.id] && m.id < 10000).map((m) => m.id), ABS = [...ABIL.values()].map((a) => bid(a.name));
      for (const hall of ['', ...Object.keys(FA_HALL)]) for (let k = 0; k < 6; k++) {
        const team = () => Array.from({ length: 4 }, () => who(any(pids), 40, k % 2 ? [any(mv), any(mv), any(mv), any(mv)] : null, { ab: any(ABS) })), a = team(), c = team();
        try { const F = make(a, c, { hall, pool: FA_METRO(R) }); go(F, 200, () => { for (const u of F.units) if (!(u.hp >= 0) || !isFinite(u.x + u.y)) throw new Error('not a number: ' + MON.get(u.pid).name + ' ' + u.m.map((m) => m.id)); }); if (!F.over) out.push(hall + ' never ends'); } catch (e) { out.push(hall + ': ' + e.message); }
      }
      return out;`);
    expect(!bad.length, bad.slice(0, 4).join(' | '));
    return p;
  }],
  ['Battle Frontier: they go for whom they are good against, and the last one does not give up', async (b) => {
    const [p, o] = await frontierRules(b, `
      const o = {};
      // Charizard between Vaporeon and Venusaur, Blastoise between Arcanine and Venusaur
      const aim = (pid, mv, l) => { let n = 0; for (let k = 0; k < 10; k++) { const F = make([who(pid, 40, [mv])], l.map((x) => who(x, 40, [150])), { max: [1, 2] }); go(F, 0.8); if (F.units[0].target === F.units[2]) n++; } return n; };
      o.fire = aim(6, 53, [134, 3]); o.water = aim(9, 57, [3, 59]);
      // of a team of four three are out there, and the last one hits harder
      const F = make([who(143, 60, [34]), who(143, 60, [34]), who(143, 60, [34])], [who(129, 20, [33]), who(129, 20, [33]), who(129, 20, [33]), who(282, 60, [94], { it: 'gardevoirite', mega: who(10051, 60, [94]) })], { sigs: [1, 1] });
      let most = 0;
      const ev = go(F, 60, () => { most = Math.max(most, F.live[1].length); }), l = ev.findIndex((e) => e.k === 'lone'), g = ev.findIndex((e) => e.k === 'mega');
      o.most = most; o.lone = l >= 0 && ev[l].u.i === 3; o.mega = g >= 0 && g < l && F.units[6].pid === 10051; o.over = F.over;
      // Wonder Guard: what does not work does nothing, and nobody gets around it with a desperate blow while the fight goes on
      const W = make([who(143, 40, [34], { ab: 'wonderguard' })], [who(19, 40, [33]), who(20, 40, [33, 98]), who(52, 40, [10])], { max: [1, 3] });
      go(W, 14); o.wonder = W.units[0].hp / W.units[0].max;
      // one potion at a time: the next one works three seconds later
      const P = make([who(143, 40, [34], { hp: 0.3 })], [who(213, 40, [45])], { max: [1, 1], bag: { potion: 3 }, heals: { potion: 20 } }); go(P, 1);
      const first = faUse(P, 'potion', P.units[0]), second = faUse(P, 'potion', P.units[0]); go(P, 2.8); const third = faUse(P, 'potion', P.units[0]); go(P, 0.4); const fourth = faUse(P, 'potion', P.units[0]);
      o.rest = [first, second, third, fourth, P.bag.potion].join();
      // but two who cannot hurt each other come to an end all the same
      const N = make([who(92, 40, [122])], [who(19, 40, [33])], { max: [1, 1] }); go(N, 120); o.stuck = N.over;
      return o;`);
    expect(o.fire >= 8 && o.water >= 8, 'they do not care about types: ' + JSON.stringify(o));
    expect(o.rest === 'true,false,false,true,1', 'potions can be used one right after the other: ' + o.rest);
    expect(o.wonder === 1 && o.stuck, 'Wonder Guard lets something through, or a fight never ends: ' + JSON.stringify(o));
    expect(o.most === 3 && o.lone && o.mega, 'more than three at once, or nothing happens when only one is left: ' + JSON.stringify(o));
    return p;
  }],
  ['Battle Frontier: the secret cave gives its reward once', async (b) => {
    const { p, v, run, again } = await frontierRun(b);
    await again("door('secret'); r.map.secret = 1; r.orbs = []; r.held = []; r.tms = []; r.charms = [];");
    await v.locator('.frnode.k-secret').click();
    await v.locator('[data-act=frcard]').first().waitFor({ timeout: 10000 });
    expect(await v.locator('[data-act=frcard]').count() === 3, 'the cave does not offer three things');
    await v.locator('[data-act=frcard]').first().click();
    await v.locator('.frmap').waitFor({ timeout: 10000 });
    await p.waitForTimeout(500);
    if (await p.locator('#sheet').isVisible()) await p.locator('#sheetDone').click();
    const r = await run(), i = r.map.nodes.findIndex((n) => n.k === 'secret');
    expect(r.map.at === i && r.map.nodes[i].v === 1 && r.map.nodes[i].done === 1, 'you do not stand in the cave afterwards: ' + JSON.stringify([r.map.at, r.map.nodes[i]]));
    // away and back again: nothing there any more
    await v.locator('.frnode.k-start').click();
    await v.locator('.frnode.here.k-start').waitFor({ timeout: 10000 });
    await v.locator('.frnode.k-secret').click();
    await v.locator('.frnode.here.k-secret').waitFor({ timeout: 10000 });
    await p.waitForTimeout(400);
    expect((await run()).phase === 'map' && await v.locator('[data-act=frcard]').count() === 0, 'the cave gives its reward again');
    return p;
  }],
  ['Battle Frontier: Back leads out of a room, not out of the mode, and messages wait for each other', async (b) => {
    const { p, v, run, again } = await frontierRun(b), back = v.locator('.nav-back');
    // a Center: Back is the way to the map
    await again("door('center');");
    await v.locator('.frnode.k-center').click();
    await v.locator('[data-act=frheal]').waitFor();
    expect(await back.innerText() === 'Karte' && await v.locator('.frexit').count() === 1, 'Back does not say where it leads: ' + await back.innerText());
    await back.click();
    await v.locator('.frmap').waitFor({ timeout: 5000 });
    // a trainer: they wait, and the way past them stays closed
    await again("door('trainer'); r.map.nodes[r.map.nodes[0].to[0]].foe = { cls: 0, team: [{ pid: 16, lv: 4, m: [33], iv: 10, ab: 0 }] };");
    const at = (await run()).map.nodes[0].to[0];
    await v.locator(`.frnode[data-i="${at}"]`).click();
    await v.locator('[data-act=frfight]').waitFor();
    await back.click();
    await v.locator('.frmap').waitFor({ timeout: 5000 });
    const r = await run();
    expect(r.map.at === 0 && !r.map.nodes[at].v && !r.map.nodes[at].done && r.map.nodes[at].foe, 'turning back from a trainer went wrong: ' + JSON.stringify(r.map.nodes[at]));
    // while you have to choose there is no way back
    await again("const n = r.map.nodes[r.map.nodes[0].to[0]]; r.phase = 'reward'; r.cards = [{ k: 'bag', it: 'ball', n: 1 }, { k: 'money', n: 500 }]; r.after = null;");
    await v.locator('[data-act=frcard]').first().waitFor();
    expect(!(await back.isVisible()), 'Back is there although you have to choose');
    // everything seen: the thing you take and the secret door are two messages, one after the other
    await again("N.forEach((n) => { if (n.k !== 'boss') n.v = n.done = 1; }); r.map.secret = 0; r.phase = 'reward'; r.cards = [{ k: 'bag', it: 'ball', n: 1 }]; r.after = null;");
    await v.locator('[data-act=frcard]').first().click();
    let most = 0;
    const said = new Set();
    for (let i = 0; i < 30; i++) { const l = await v.locator('.frpickup').allInnerTexts(); most = Math.max(most, l.length); l.forEach((x) => said.add(x)); await p.waitForTimeout(120); }
    expect(most === 1 && [...said].some((x) => /Pokéball/.test(x)) && [...said].some((x) => /Geheimer Raum/.test(x)), `messages lie on top of each other or one is missing: ${most}, ${[...said].join(' / ')}`);
    // on the map Back leaves the mode
    await back.click();
    await p.locator('.frban').waitFor({ timeout: 5000 });
    return p;
  }],
  ['Battle Frontier: whoever trains first meets a stronger rival, and balls are rare', async (b) => {
    const { p, v, run, again } = await frontierRun(b);
    // the same rival, first for a beginner, then for a team that has been everywhere else
    const meet = async (lv) => {
      await again(`const i = N.findIndex((n) => n.k === 'elite'), at = N[i].to[0]; N[i].foe = null; N[i].v = N[i].done = 0; if (at) { N[at].v = N[at].done = 1; } r.map.at = r.map.prev = r.node = at; r.phase = 'map'; r.sign = ''; r.queue = []; r.party.forEach((m) => { m.lv = ${lv}; m.exp = ${lv} ** 3; m.hp = 1; });`);
      await v.locator('.frnode.k-elite').click();
      await v.locator('[data-act=frfight]').waitFor({ timeout: 10000 });
      const r = await run();
      return Math.max(...r.map.nodes[r.map.at].foe.team.map((x) => x.lv));
    };
    const soft = await meet(5), hard = await meet(12);
    expect(soft < hard && hard >= 11, `the rival is Lv. ${soft} for a beginner and Lv. ${hard} for a team at Lv. 12`);
    const r = await run();
    expect(r.bag.ball === 1, 'a run starts with ' + r.bag.ball + ' balls');
    await again("door('mart');");
    await v.locator('.frnode.k-mart').click();
    await v.locator('.frgood').first().waitFor();
    const shop = (await run()).map.nodes.find((n) => n.k === 'mart').shop.filter((x) => ['ball', 'great', 'ultra'].includes(x.k)).reduce((a, x) => a + x.n, 0);
    expect(!shop, `the first Mart has ${shop} balls, which can only be found`);
    return p;
  }],
  ['Battle Frontier: somebody waits on every floor, tests you and comes along', async (b) => {
    const { p, v, run, again } = await frontierRun(b);
    const all = (await run()).map.nodes.filter((n) => n.k === 'meet');
    expect(all.length === 1 && all[0].meet.pid, `${all.length} encounters on the first floor`);
    // a floor from before there were encounters gets one
    await again("r.cards = null; r.phase = 'map'; delete r.met; N.forEach((n) => { if (n.k === 'meet') { n.k = 'wild'; delete n.meet; } });");
    await v.locator('.frmap').waitFor({ timeout: 10000 });
    expect((await run()).map.nodes.filter((n) => n.k === 'meet' && n.meet.pid).length === 1, 'an old run gets no encounter');
    await again("r.cards = null; door('meet').meet = { id: 'bins', pid: 52, tw: '', big: 0 };");
    await v.locator('.frnode.k-meet').click();
    await v.locator('[data-act=frmeet]').waitFor({ timeout: 10000 });
    expect(/Mülltonnen.*Mauzi/s.test(await v.innerText()), 'the encounter has no story: ' + (await v.innerText()).slice(0, 200));
    // walking on leaves it there
    await v.locator('[data-act=frleave]').click();
    await v.locator('.frnode.k-meet').click();
    await v.locator('[data-act=frmeet]').waitFor({ timeout: 10000 });
    await again('r.party[0] = { ...r.party[0], pid: 9, lv: 70, m: [57], b: [] };');
    const before = await run();
    await frontierFight(p, v, run);
    // its ball is free, nearly always holds, and it never runs away
    const ball = v.locator('[data-act=frball][data-k=friend]:not([disabled])');
    for (let i = 0; i < 12 && (await run()).party.length === before.party.length; i++) { await ball.waitFor({ timeout: 15000 }); await ball.dispatchEvent('click'); await p.waitForTimeout(3000); }
    await v.locator('.frmap').waitFor({ timeout: 10000 });
    const r = await run(), who = r.party[r.party.length - 1];
    expect(r.party.length === before.party.length + 1 && who.pid === 52 && who.lv === before.map.nodes[before.map.at].meet.lv, 'it did not join: ' + JSON.stringify(r.party.map((m) => [m.pid, m.lv])));
    expect(JSON.stringify(r.bag) === JSON.stringify(before.bag), 'the Friend Ball came out of the bag');
    expect(r.map.nodes[r.map.at].k === 'meet' && r.map.nodes[r.map.at].done, 'it could be met again');
    return p;
  }],
  ['Battle Frontier: a Pokémon is as large in a scene as it is in life', async (b) => {
    const { p, v, again } = await frontierRun(b);
    await again("door('wild'); r.cards = null;");
    await v.locator('.frnode.k-wild').first().click();
    await v.locator('[data-act=frfight]').waitFor({ timeout: 10000 });
    const wide = async (pid) => {
      await again(`const f = r.map.nodes[r.map.at].foe; delete f.alpha; f.team = [{ ...f.team[0], pid: ${pid} }];`);
      return v.locator('.fropp .art').evaluate((e) => e.offsetWidth);
    };
    const small = await wide(50), large = await wide(95);
    expect(small < 90 && large > 1.8 * small, `Diglett is ${small} px wide and Onix ${large} px`);
    return p;
  }],
  ['Battle Frontier: every boon has a picture of its own', async (b) => {
    const { p, v, again } = await frontierRun(b);
    const look = async (id) => {
      await again(`const n = door('treasure'); n.sp = { k: 'treasure', id: '${id}' }; r.map.at = r.node = N.indexOf(n); n.v = 1; r.cards = null; r.orbs = []; r.phase = 'special';`);
      const o = v.locator('[data-act=frtake] .frorb');
      await o.waitFor({ timeout: 10000 });
      return [await o.locator('i').first().evaluate((e) => getComputedStyle(e).backgroundImage), await o.locator('.who').count()];
    };
    const [glass, a] = await look('glass'), [giant, c] = await look('giant'), [guard, d] = await look('a25');
    expect([glass, giant, guard].every((x) => x.startsWith('url("data:image/png')) && new Set([glass, giant, guard]).size === 3, 'two boons look the same, or have no picture');
    expect(!a && !c && d === 1, 'an ability does not show the Pokémon known for it');
    return p;
  }],
  ['Battle Frontier: indoor rooms are pixel pictures too, and something moves in them', async (b) => {
    const { p, v, again } = await frontierRun(b);
    const room = v.locator('canvas.frbg[data-r]'), look = () => room.evaluate((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (Math.imul(h, 31) + d[i] + d[i + 1] * 7 + d[i + 2] * 13) | 0; return h; });
    const enter = async () => { await again("door('center'); r.cards = null;"); await v.locator('.frnode.k-center').click(); await room.waitFor({ timeout: 10000 }); };
    await enter();
    expect(!await v.locator('svg.frbg').count(), 'the smooth backdrop is still there');
    const a = await look();
    await p.waitForTimeout(700);
    expect(a !== await look(), 'nothing moves in the Pokémon Center');
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await enter();
    const c = await look();
    await p.waitForTimeout(700);
    expect(c === await look(), 'it moves although motion is reduced');
    return p;
  }],
  ['Battle Frontier: every Gym has a hall of its own, seen from above, that hints at its rule', async (b) => {
    const { p, v, again } = await frontierRun(b), seen = {};
    const boss = (g, name) => p.evaluate(async ([x, n]) => (await (await fetch(`data/game-${x}.json`)).json()).boss.find((q) => q.n === n).id, [g, name]);
    // in front of a Leader whose only Pokémon can do nothing but splash
    for (const [r, g, name, word] of [['kanto', 'frlg', 'Misty', /Leck/], ['johto', 'hgss', 'Karen', /./], ['kanto', 'frlg', 'Blue', null]]) {
      await again(`r.r = '${r}'; r.node = -2; r.phase = 'foe'; r.map.boss = [${JSON.stringify(await boss(g, name))}]; r.map.bi = 0; r.bossFoe = { b: r.map.boss[0], team: [{ pid: 129, lv: 9, m: [150], iv: 10, ab: 0 }] };`);
      await v.locator('[data-act=frfight]').waitFor({ timeout: 20000 });
      if (word) expect(word.test(await v.innerText()), `nothing at ${name}'s door hints at the hall`);
      await v.locator('[data-act=frfight]').click();
      await v.locator('[data-act=fago]').waitFor({ timeout: 30000 });
      await p.waitForTimeout(700);
      expect(!!(await v.locator('.fasay.on').count()) === !!word, `${name}: a hall says something when you come in, the Champion's does not`);
      seen[name] = await p.evaluate(() => { const c = [...document.querySelectorAll('.fac')].pop(), d = c.getContext('2d').getImageData(0, c.height * 0.4, c.width, c.height * 0.2).data; const n = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (const k of [0, 1, 2]) n[k] += d[i + k]; return n.map((x) => Math.round(x / (d.length / 4))); });
    }
    const far = (a, z) => Math.hypot(...seen[a].map((x, i) => x - seen[z][i]));
    expect(far('Misty', 'Karen') > 25 && far('Misty', 'Blue') > 25 && far('Karen', 'Blue') > 12, 'the halls look alike: ' + JSON.stringify(seen));
    return p;
  }],
  ['Battle Frontier: the rule of every hall works', async (b) => {
    const [p, o] = await frontierRules(b, `
      const o = {}, calm = { force: 0 };
      // two who can hardly hurt each other, held where the test wants them
      const pair = (hall, a = [143, 40, [45]], c = [143, 40, [45]], more = {}) => make([who(...a)], [who(...c)], { hall, max: [1, 1], ...more });
      const hold = (F, x, y, X = 97, Y = 100) => { const [u, v] = F.units; u.x = x; u.y = y; u.vx = u.vy = 0; v.x = X; v.y = Y; v.vx = v.vy = 0; };
      const stung = (ev, u, ty) => ev.filter((e) => e.k === 'hurt' && e.u === u && e.x.hall && (!ty || e.x.m.t === ty)).length;
      { const F = pair('normal', [26, 40, [85]], [50, 40, [45]]), G = pair('', [26, 40, [85]], [50, 40, [45]]); o.normal = faEff(F, F.units[0], F.units[0].m[0], F.units[1]) === 1 && faEff(G, G.units[0], G.units[0].m[0], G.units[1]) === 0; }
      { const F = pair('fighting'); go(F, 1, () => hold(F, 97, 162)); o.fighting = F.belt.on === F.units[0] && FA_HALL.fighting.force(F, F.units[0]) > 1.2 && FA_HALL.fighting.force(F, F.units[1]) === 1; }
      { const F = pair('flying', [16, 40, [45]]); go(F, 4, () => hold(F, 40, 220)); o.flying = FA_HALL.flying.quick(F, F.units[0]) > 1.15 && Math.abs(F.wind) > 0.8; }
      { const F = pair('poison'); go(F, 12, () => hold(F, F.pools[0] ? F.pools[0].x : 40, F.pools[0] ? F.pools[0].y : 220)); o.poison = F.units[0].st === 'psn'; }
      { const F = pair('ground'), ev = go(F, 9, () => hold(F, F.pit ? F.pit.x : 97, F.pit ? F.pit.y : 200)); o.ground = stung(ev, F.units[0], 5) > 1; }
      { const F = pair('rock'), ev = go(F, 40, () => { const q = F.rocks.find((x) => x.fall > 0); hold(F, q ? q.x : 40, q ? q.y : 220); }); o.rock = stung(ev, F.units[0], 6) > 1 && ev.some((e) => e.k === 'rock'); }
      { const F = pair('bug', [6, 40, [45]], [213, 40, [45]]), ev = go(F, 6, () => { F.swarm.on = F.units[0]; hold(F, F.swarm.x, F.swarm.y + 8); }); o.bug = stung(ev, F.units[0], 7) > 2 && !stung(ev, F.units[1]); }
      { const F = make([who(143, 70, [34])], [who(129, 5, [33]), who(213, 60, [45])], { hall: 'ghost', max: [1, 3] }), ev = go(F, 14); o.ghost = stung(ev, F.units[0], 8) > 1; }
      { const F = pair('steel', [143, 40, [34]], [143, 40, [34]]); let first = 0; go(F, 12, () => { const u = F.units[1]; if (!first && u.arm < u.armMax) first = u.arm > 0 ? (u.hp === u.max ? 1 : -1) : 0; }); o.steel = first === 1; }
      { const F = pair('fire'), ev = go(F, 12, () => hold(F, F.wall ? F.wall.x : 97, F.wall ? F.wall.y : 200)); o.fire = stung(ev, F.units[0], 10) > 1; }
      { const F = pair('water', [143, 40, [45]], [9, 40, [45]]), ev = go(F, 28, () => hold(F, 97, 230)); o.water = stung(ev, F.units[0], 11) > 1 && !stung(ev, F.units[1]); }
      { const F = pair('grass'); let up = 0; F.units[0].hp = F.units[0].max * 0.4; const ev = go(F, 8, () => { const f = F.flowers[0]; hold(F, f ? f.x : 40, f ? f.y : 220); }); o.grass = ev.some((e) => e.k === 'pick' && e.u === F.units[0]) && F.units[0].hp > F.units[0].max * 0.5; }
      { const F = pair('electric'), ev = go(F, 10, () => hold(F, 40, 230, 150, 100)); o.electric = ev.some((e) => e.k === 'zap') && F.units.some((u) => u.st === 'par') ; }
      { const F = pair('psychic', [143, 40, [45]], [101, 40, [45]]), q = (u) => { u.qAt = -9; return faQuick(F, u, FA_HALL.psychic); }; go(F, 1, () => hold(F, 40, 230)); const a = q(F.units[0]) < q(F.units[1]); go(F, 5, () => hold(F, 40, 230)); o.psychic = a && q(F.units[0]) > q(F.units[1]); }
      { const F = pair('ice'), ev = go(F, 3, () => { const u = F.units[0]; hold(F, u.x, 200); u.vx = 160; }); o.ice = stung(ev, F.units[0], 15) > 0 && FA_HALL.ice.grip(F, F.units[0]) < 2; }
      { const F = pair('dragon'); const a = FA_HALL.dragon.force(F); go(F, 21, () => hold(F, 40, 230)); o.dragon = a === 1 && FA_HALL.dragon.force(F) > 1.3; }
      { const F = pair('dark'), [u, v] = F.units; hold(F, 97, 200, 97, 100); v.dir = 0; const front = FA_HALL.dark.crit(F, u, v); v.dir = 4; o.dark = front !== FA_HALL.dark.crit(F, u, v); }
      { const F = pair('fairy'), u = F.units[0]; u.hp = u.max * 0.2; const ev = go(F, 7, () => hold(F, 40, 230)); o.fairy = ev.some((e) => e.k === 'hall' && e.x === 'wish' && e.u === u) && u.hp > u.max * 0.4; }
      return o;`);
    const bad = Object.keys(o).filter((k) => !o[k]);
    expect(Object.keys(o).length === 18 && !bad.length, 'these halls do nothing: ' + bad.join());
    return p;
  }],
  ['Battle Frontier: a lost run unlocks something, and you can start with it', async (b) => {
    const { p, v, run, again } = await frontierRun(b);
    const meta = () => p.evaluate(() => JSON.parse(localStorage.getItem('pdx.fr.meta')));
    expect(!(await meta()).open || !(await meta()).open.length, 'something is open before anything has happened');
    // lose on the first floor
    await again("r.node = 0; const n = door('trainer'); n.foe = { cls: 0, team: [{ pid: 150, lv: 90, m: [94], iv: 31, ab: 0 }] }; r.map.at = r.node = N[0].to[0]; r.phase = 'foe'; r.party.length = 1;");
    await frontierFight(p, v, run);
    expect((await run()).phase === 'over', 'a beginner beats Mewtwo');
    await v.locator('[data-act=fragain]').waitFor({ timeout: 20000 });
    expect((await meta()).open.includes('karp'), 'losing on the first floor opens nothing: ' + JSON.stringify((await meta()).open));
    expect(/Karpador/.test(await v.locator('.frnews2').innerText()), 'the end of the run does not show what is new');
    await v.locator('[data-act=fragain]').click();
    // the trophy room: what is open has a name, everything else is a dark shape with a hint
    await v.locator('[data-act=frtroph]').click();
    await v.locator('.frtro').first().waitFor();
    expect(await v.locator('.frtro').count() === 24 && await v.locator('.frtro.shut').count() === 23, 'not 24 trophies with one of them open');
    expect(/1\/24/.test(await v.innerText()), 'the count is missing');
    await v.locator('.frtro.shut').first().click();
    expect(/\?\?\?/.test(await v.locator('.frtrot').innerText()), 'a locked one tells its name');
    await v.locator('.frtro[data-id=karp]').click();
    expect(/Karpador/.test(await v.locator('.frtrot').innerText()), 'an open one has no name');
    const dark = await v.locator('.frtro.shut').first().evaluate((e) => getComputedStyle(e.querySelector('span')).filter);
    expect(/brightness\(0\)/.test(dark), 'locked ones are not dark: ' + dark);
    await v.locator('[data-act=frtrox]').click();
    // start with it
    for (let i = 0; i < 4 && !/Karpador/.test(await v.locator('.frstarts b').innerText()); i++) await v.locator('.frst.p1').click();
    expect(/Karpador/.test(await v.locator('.frstarts b').innerText()), 'Magikarp is not among the starters');
    await v.locator('[data-act=frstart]').click();
    await v.locator('[data-act=frgo], [data-act=frcard]').first().waitFor({ timeout: 20000 });
    const r = await run();
    expect(r.party.length === 1 && r.party[0].pid === 129 && r.party[0].m.includes(33), 'the run does not start with a Magikarp that can hit: ' + JSON.stringify(r.party));
    return p;
  }],
  ['Battle Frontier: earlier runs count for the unlocks, and what happens in a run is told at once', async (b) => {
    const p = await page(b, { game: 'rb', nav: { tab: 'hub', st: { hub: [['page', 'frontier']] } } });
    await p.evaluate(() => localStorage.setItem('pdx.fr.meta', '{"rank":0,"best":{"kanto":6},"runs":5,"wins":0}'));
    await p.reload();
    await p.waitForSelector('#splash', { state: 'detached' });
    const v = top(p, 'hub'), open = async () => (await p.evaluate(() => JSON.parse(localStorage.getItem('pdx.fr.meta')))).open || [];
    await v.locator('[data-act=frtroph]').waitFor();
    for (const id of ['pika', 'train', 'larvi', 'crater', 'tv']) expect((await open()).includes(id), `${id} is not open after five runs up to floor 6: ` + (await open()).join());
    await v.locator('[data-act=frstart]').click();
    await v.locator('[data-act=frgo], [data-act=frcard]').first().waitFor({ timeout: 20000 });
    // the good customer: the fifteenth thing from a Mart
    await p.evaluate(() => {
      const m = JSON.parse(localStorage.getItem('pdx.fr.meta')), r = JSON.parse(localStorage.getItem('pdx.fr.run')), N = r.map.nodes, n = N[N[0].to[0]];
      m.n.buy = 14; localStorage.setItem('pdx.fr.meta', JSON.stringify(m));
      Object.assign(n, { k: 'mart', shop: [{ k: 'potion', n: 2, p: 100 }] }); delete n.foe; delete n.meet; delete n.ev; delete n.sp;
      r.map.at = r.node = N[0].to[0]; r.phase = 'mart'; r.money = 5000; r.queue = [];
      localStorage.setItem('pdx.fr.run', JSON.stringify(r));
    });
    await p.reload();
    await p.waitForSelector('#splash', { state: 'detached' });
    await v.locator('[data-act=frgood]').first().click();
    await v.locator('[data-act=frbuy]').click();
    await v.locator('.frpickup', { hasText: 'Gutschein' }).waitFor({ timeout: 8000 });
    expect((await open()).includes('ticket'), 'the fifteenth thing opens nothing');
    return p;
  }],
  ['Battle Frontier: the picture closes when you walk into a room, unless motion is reduced, and the bag has a sound switch', async (b) => {
    const { p, v, again } = await frontierRun(b);
    const enter = async () => {
      await again("door('center'); r.cards = null;");
      await v.evaluate((el) => { window.__doors = 0; new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList && n.classList.contains('frdoor')) window.__doors++; }))).observe(el, { childList: true }); });
      await v.locator('.frnode.k-center').click();
      await v.locator('.r-hall').waitFor({ timeout: 10000 });
      await p.waitForTimeout(700);
      expect(!await v.locator('.frdoor').count(), 'the door stays closed');
      return p.evaluate(() => window.__doors);
    };
    expect(await enter() === 2, 'no door closed and opened again');
    await p.emulateMedia({ reducedMotion: 'reduce' });
    expect(await enter() === 0, 'there is a door although motion is reduced');
    const on = () => p.evaluate(() => localStorage.getItem('pdx.bsound') !== 'false'), was = await on();
    await v.locator('[data-act=frbag]').click();
    await p.locator('#sheetBody .frsnd').click();
    expect(await on() !== was && await p.locator('#sheetBody .frsnd').getAttribute('aria-pressed') === String(!was), 'the sound switch does nothing');
    return p;
  }],
  ['Battle Frontier: an ordinary wild Pokémon stays wild, and the walk goes on by itself', async (b) => {
    const { p, v, run, again } = await frontierRun(b);
    await again("door('wild'); r.cards = null; r.party[0] = { ...r.party[0], pid: 9, lv: 70, m: [57], b: [] };");
    await v.locator('.frnode.k-wild').first().click();
    await v.locator('[data-act=frfight]').waitFor({ timeout: 10000 });
    await again('const f = r.map.nodes[r.map.at].foe; f.team[0].shiny = 0; delete f.alpha;');
    const was = await run();
    await frontierFight(p, v, run);
    const w = (await run()).after; // levels are luck: when one came, the page waits for a tap so that it is seen
    if (w && w.lv.length) await v.locator('[data-act=frnext]').click();
    await v.locator('.frmap').waitFor({ timeout: 15000 });
    const r = await run();
    expect(r.party.length === was.party.length, 'an ordinary wild Pokémon joined');
    return p;
  }],
  ['Battle Frontier: floor, map, catching, running, boons, a dark deal, a Gym Leader and the next floor', async (b) => {
    const p = await page(b, { game: 'rb', nav: { tab: 'hub', st: { hub: [['page', 'frontier']] } } });
    const v = top(p, 'hub'), run = () => p.evaluate(() => JSON.parse(localStorage.getItem('pdx.fr.run')));
    // change the saved run and open the app again on it
    const again = async (f) => {
      await p.evaluate((src) => { const r = JSON.parse(localStorage.getItem('pdx.fr.run')); new Function('r', src)(r); localStorage.setItem('pdx.fr.run', JSON.stringify(r)); }, f);
      await p.reload();
      await p.waitForSelector('#splash', { state: 'detached' });
    };
    expect(await v.locator('.frreg').count() === 8 && await v.locator('.frst').count() === 3, 'not eight regions and three starters');
    expect(/Einall/.test(await v.innerText()), 'Unova is not Einall in German');
    await v.locator('[data-act=frst][data-i="1"]').click();
    await v.locator('[data-act=frstart]').click();
    await v.locator('[data-act=frgo]').waitFor({ timeout: 20000 });
    const r0 = await run();
    expect(r0.party.length === 1 && r0.party[0].pid === 4 && r0.party[0].lv === 5 && r0.floor === 0, 'does not start with Charmander at Lv. 5');
    expect(/Route 1/.test(await v.innerText()) && !/Rocko/.test(await v.innerText()), 'the first floor is not Route 1, or it tells who waits at its end');
    await v.locator('[data-act=frgo]').click();
    const seen = await v.locator('.frnode').count();
    expect(seen > 1 && seen < r0.map.nodes.length, `the map shows ${seen} of ${r0.map.nodes.length} rooms, not just those next door`);
    // whoever waits next door moves further in, so there is a wild one
    await again("const N = r.map.nodes, i = N[0].to[0]; if (N[i].k === 'meet') { const far = N.find((n, x) => x && x !== i && !['boss', 'elite'].includes(n.k)); far.k = 'meet'; far.meet = N[i].meet; delete N[i].meet; } N[i].k = 'wild';");
    await v.locator('.frnode.can.k-wild').first().click();
    await v.locator('[data-act=frfight]').waitFor({ timeout: 5000 });
    expect(/Ein wildes /.test(await v.innerText()), 'the first room has no wild Pokémon');
    // an ordinary one stays wild, a shiny one can be caught, and a Master Ball always holds
    const n0 = (await run()).party.length;
    await again('r.bag.master = 1; const f = r.map.nodes[r.map.at].foe; f.team[0].shiny = 0; delete f.alpha;');
    await v.locator('[data-act=frfight]').waitFor();
    expect(!await v.locator('[data-act=frthrow]').count(), 'an ordinary wild Pokémon can be caught');
    await again('r.map.nodes[r.map.at].foe.team[0].shiny = 1;');
    await v.locator('[data-act=frthrow]').click();
    await v.locator('[data-act=frball][data-k=master]').click();
    await v.locator('.frmap').waitFor({ timeout: 10000 });
    const r1 = await run();
    expect(r1.party.length === n0 + 1 && !r1.bag.master && r1.st.caught === 1, 'not caught with a Master Ball: ' + JSON.stringify([r1.party.length, r1.bag, r1.st]));
    // running keeps the run alive
    await again("const n = r.map.nodes[r.map.at]; r.phase = 'foe'; n.done = 0;");
    await v.locator('[data-act=frfight]').click();
    await v.locator('.fa').waitFor({ timeout: 30000 });
    await v.locator('.nav-back').click();
    await p.locator('#sheetBody [data-x]').click();
    await v.locator('.frmap').waitFor({ timeout: 10000 });
    // a treasure room: Wonder Guard goes to the lead, which then has it in battle
    await again("const n = r.map.nodes[r.map.at]; n.k = 'treasure'; n.sp = { k: 'treasure', id: 'a25' }; n.foe = null; n.done = 0; r.orbs = []; r.phase = 'special'; r.queue = [];");
    expect(await v.locator('[data-act=frtake]').getAttribute('aria-label') === 'Wunderwache', 'the treasure does not show its boon');
    await v.locator('[data-act=frtake]').click();
    await p.locator('#sheetBody [data-u]').first().click();
    await p.waitForTimeout(500);
    const r3 = await run();
    expect(r3.party[0].b.includes('a25') && !r3.orbs.length && r3.phase === 'map', 'the boon did not arrive: ' + JSON.stringify([r3.party[0].b, r3.orbs, r3.phase]));
    // a dark deal: the boon and its price
    await again("r.phase = 'deal'; r.deal = { k: 'dark', offers: [{ id: 'colossus', pay: 'heart' }, { id: 'phoenix', pay: 'purse' }, { id: 'glass', pay: 'curse' }] };");
    await v.locator('[data-act=frdeal]').first().click();
    await p.locator('#sheetBody [data-u]').first().click();
    await p.waitForTimeout(400);
    const r4 = await run();
    expect(r4.party[0].b.includes('colossus') && r4.party[0].b.includes('xheart') && r4.pact === 1, 'the deal did not go through: ' + JSON.stringify(r4.party[0].b));
    // a strong team in front of the Gym Leader's door: beat Brock, take a reward, go on to floor 2
    await again("r.phase = 'map'; r.deal = null; r.queue = []; r.orbs = []; const N = r.map.nodes, b = N.findIndex((n) => n.k === 'boss'); r.map.at = r.map.prev = r.node = N[b].to[0]; N[r.map.at].v = N[r.map.at].done = 1; N.filter((n) => n.k === 'elite').forEach((n) => { n.v = n.done = 1; }); r.party = [r.party.find((m) => m.pid === 4)]; Object.assign(r.party[0], { lv: 60, hp: 1, m: [57, 55, 61, 127], i: 0 });");
    expect(await v.locator('.frnode.k-boss').getAttribute('aria-label') === 'Rocko', 'the Gym Leader is not on the map next door');
    await v.locator('.frnode.k-boss').click();
    await v.locator('[data-act=frturn]').click();
    await v.locator('.frnode.k-boss').click();
    // a win goes on to the loot by itself, without another tap
    await frontierFight(p, v, run);
    await v.locator('.frstage').last().waitFor({ timeout: 10000 });
    for (let i = 0; i < 6 && !(await v.locator('[data-act=frcard]').count()); i++) { // evolutions and moves come first
      await v.locator('[data-act=frevono], [data-act=frnomove]').first().click({ timeout: 1000 }).catch(() => {});
      await p.waitForTimeout(400);
    }
    expect(/Orden von Rocko/.test(await v.innerText()), 'no badge from Brock');
    await v.locator('[data-act=frcard]').first().click();
    await p.waitForTimeout(700);
    if (await p.locator('#sheet').isVisible()) await p.locator('#sheetDone').click();
    if (await v.locator('[data-act=frleave]').count()) await v.locator('[data-act=frleave]').click(); // a deal: walk away
    await v.locator('[data-act=frdown]').click();
    await v.locator('[data-act=frgo]').waitFor();
    const r2 = await run();
    expect(r2.floor === 1 && r2.badges.length === 1 && r2.phase === 'floor' && JSON.stringify(r2.map.nodes) !== JSON.stringify(r0.map.nodes), 'not on a new floor 2 after Brock: ' + [r2.floor, r2.phase]);
    await v.locator('.nav button').first().click();
    await p.waitForTimeout(500);
    expect(/Etage 2 in Kanto/.test(await textOf(p, 'hub')), 'the start page does not show the run');
    return p;
  }],
  ['About names everybody who drew the walking Pokémon', async (b) => {
    const p = await page(b, { lang: 'en', nav: { tab: 'hub', st: { hub: [['page', 'about']] } } }), v = top(p, 'hub');
    const all = await p.evaluate(async () => (await fetch('data/walk-credits.json')).json());
    await v.locator('.about', { hasText: all[all.length - 1] }).waitFor({ timeout: 10000 });
    const said = await v.innerText();
    expect(all.length > 100 && all.every((x) => said.includes(x)) && await v.locator('a[href*="by-nc/4.0"]').count() === 1, 'somebody is missing, or the licence');
    return p;
  }],
  ['shiny artwork sits exactly where the normal artwork does', async (b) => {
    const p = await page(b, { lang: 'en', nav: { tab: 'dex', st: { dex: [['mon', 6]] } } });
    const v = top(p, 'dex'), box = async () => JSON.stringify(await v.locator('.hero .art').first().boundingBox());
    const normal = await box();
    await v.locator('[data-act=shiny]').click();
    await p.waitForTimeout(300);
    expect((await v.locator('.hero .art').first().getAttribute('class')).includes('shy'), 'shiny art not shown');
    expect((await box()) === normal, 'shiny art moved: ' + normal + ' -> ' + (await box()));
    return p;
  }],
  ['every game loads', async (b) => {
    const p = await page(b);
    const games = ['rb', 'y', 'gs', 'c', 'rs', 'e', 'frlg', 'dp', 'pt', 'hgss', 'bw', 'b2w2', 'xy', 'oras', 'sm', 'usum', 'lgpe', 'swsh', 'bdsp', 'pla', 'sv', 'za'];
    for (const g of games) {
      await p.evaluate((x) => { localStorage.setItem('pdx.game', JSON.stringify(x)); localStorage.removeItem('pdx.nav'); }, g);
      await p.reload();
      await p.waitForSelector('#splash', { state: 'detached', timeout: 30000 });
      await p.locator('#tab-hub .tile').nth(3).waitFor({ timeout: 20000 }).catch(() => {});
      expect(await p.locator('#tab-hub .tile').count() >= 4, `game ${g}: start page did not load`); // Legends games have fewer tools
      if (p.errors.length) throw new Error(`game ${g}: ` + p.errors.join(' | '));
    }
    return p;
  }],
];

const browser = await chromium.launch();
for (const [name, fn] of tests) await test(name, fn, browser);
await browser.close();
for (const [s, name, why] of results) console.log(`${s.padEnd(4)} ${name}${why ? '\n     ' + why : ''}`);
console.log(`\n${results.length - failed} of ${results.length} passed`);
process.exit(failed ? 1 : 0);
