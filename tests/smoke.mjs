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

async function page(browser, { game = 'sv', lang = 'de', nav = null, teams = null, dark = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: dark ? 'dark' : 'light', hasTouch: true });
  const p = await ctx.newPage();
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
async function frontierRun(b, rank = 0) {
  const p = await page(b, { game: 'rb', nav: { tab: 'hub', st: { hub: [['page', 'frontier']] } } });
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

// use one move again and again until the battle is over
async function frontierFight(p, v, run, move) {
  await v.locator('[data-act=frfight], [data-act=frmeet]').first().click();
  const b = v.locator('.bmoves button:not([disabled])', { hasText: move });
  await b.first().waitFor({ timeout: 30000 });
  for (let i = 0; i < 60 && (await run()).phase === 'battle'; i++) { if (await b.count()) await b.first().click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(400); }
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
    expect(heal(high) >= 5 && heal(low) < 5, `${heal(low)} healing items on the first floor, ${heal(high)} before the Elite Four`);
    return p;
  }],
  ...[[0, 'a fainted Pokémon is gone for good, on Normal too'], [1, 'a fainted Pokémon is gone for good on Hard']].map(([rank, name]) => [`Battle Frontier: ${name}`, async (b) => {
    const { p, v, run, again } = await frontierRun(b, rank);
    // the first one knocks itself out with Memento, the second one wins
    await again("door('wild'); r.cards = null; const m = r.party[0]; r.party = [{ ...m, u: 91, pid: 92, lv: 20, m: [262], i: 211, b: [] }, { ...m, u: 92, pid: 9, lv: 70, m: [57], b: [] }]; r.n = 92;");
    await v.locator('.frnode.k-wild').first().click();
    await v.locator('[data-act=frfight]').click();
    await v.locator('.bmoves button').first().click({ timeout: 30000 });
    for (let i = 0; i < 40 && (await run()).phase === 'battle'; i++) { const m = v.locator('.bmoves button:not([disabled])', { hasText: 'Surfer' }); if (await m.count()) await m.first().click().catch(() => {}); await p.waitForTimeout(500); }
    const r = await run();
    expect(r.phase === 'after', 'the battle was not won: ' + r.phase);
    expect(r.party.length === 1 && r.party[0].u === 92, 'the fainted Pokémon is still in the team');
    expect(r.lost.length === 1 && r.lost[0].pid === 92 && r.held.includes(211), 'it is not remembered, or its item is gone: ' + JSON.stringify([r.lost, r.held]));
    await v.locator('.frtop', { hasText: 'verloren' }).waitFor();
    expect(/Nebulak ist für immer verloren/.test(await v.innerText()), 'nobody says that it is gone');
    // and nothing brings it back, on no floor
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
  ['Battle Frontier: whoever only watches learns less, and near the level of the Gym Leader nobody learns much', async (b) => {
    const { p, v, run, again } = await frontierRun(b), fine = (m) => Math.cbrt(m.exp); // both grow with the cube of their level
    const win = async (lv) => {
      await again(`r.cards = null; r.queue = []; const w = door('wild'), m = r.party[0]; w.foe = { wild: 1, team: [{ pid: 16, lv: 3, m: [33], iv: 1, nat: 8, ab: 0 }] }; r.party = [[1, 26, 85], [2, 12, 94]].map(([u, pid, mv]) => ({ ...m, u, pid, lv: ${lv}, exp: ${lv} ** 3, hp: 1, m: [mv], b: [], egg: 0 }));`);
      await v.locator('.frnode.k-wild').first().click();
      await v.locator('[data-act=frfight]').waitFor({ timeout: 10000 });
      await frontierFight(p, v, run, 'Donnerblitz');
      const r = await run();
      expect(r.phase !== 'over', 'lost against a Pidgey');
      return [1, 2].map((u) => fine(r.party.find((m) => m.u === u)) - lv);
    };
    const [did, saw] = await win(7), [late] = await win(14);
    expect(did > 0.3 && saw > 0 && saw < did * 0.7, `who fought learned ${did.toFixed(2)} levels, who watched ${saw.toFixed(2)}`);
    expect(late < did * 0.4, `at the level of the Gym Leader you still learn ${late.toFixed(2)} levels, before that ${did.toFixed(2)}`);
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
    const { p, v, run, again } = await frontierRun(b);
    const win = async () => {
      await again("r.cards = null; r.queue = []; const w = door('wild'), m = r.party[0]; w.foe = { wild: 1, team: [{ pid: 16, lv: 4, m: [33], iv: 1, nat: 8, ab: 0 }] }; r.party = [{ ...m, u: 1, pid: 26, lv: 5, exp: 125, hp: 1, m: [85], b: [] }];");
      await v.locator('.frnode.k-wild').first().click();
      await v.locator('[data-act=frfight]').waitFor({ timeout: 10000 });
      await frontierFight(p, v, run, 'Donnerblitz');
      await v.locator('.frmate .frlvup').first().waitFor({ timeout: 15000 });
      expect((await run()).party[0].lv > 5, 'no new level');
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
    const { p, v, run, again } = await frontierRun(b), got = [];
    p.on('request', (q) => { const m = /\/snd\/([^?]+)/.exec(q.url()); if (m) got.push(m[1]); });
    await p.evaluate(() => localStorage.setItem('pdx.bsound', 'true')); // the other tests are quiet
    await p.addInitScript(() => { window.beeps = 0; const f = BaseAudioContext.prototype.createOscillator; BaseAudioContext.prototype.createOscillator = function () { window.beeps++; return f.call(this); }; });
    await again("r.cards = null; const w = door('wild'); w.foe = { wild: 1, team: [{ pid: 16, lv: 2, m: [33], iv: 1, nat: 8, ab: 0 }] }; r.map.mood = { ...r.map.mood, land: 'coast', sky: '', hour: 'day' }; r.party = [{ ...r.party[0], pid: 26, lv: 5, exp: 125, hp: 1, m: [85], b: [] }];");
    await v.locator('.frnode.k-wild').first().click();
    await v.locator('[data-act=frfight]').waitFor({ timeout: 10000 });
    await p.mouse.click(195, 330); // the first touch wakes the sound up
    await p.waitForTimeout(1200);
    expect(got.includes('air/waves.mp3'), 'no waves at the coast: ' + got.filter((x) => x.startsWith('air')).join());
    await frontierFight(p, v, run, 'Donnerblitz');
    await v.locator('.frmate .frlvup').first().waitFor({ timeout: 15000 });
    for (const k of ['ko', 'won', 'levelup', 'found', 'hit1']) expect(got.includes(`${k}.mp3`), `the sound ${k} is never loaded`);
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
  ['Battle Frontier: a battle takes place in the land of the floor, on one screen, and the place is alive', async (b) => {
    const { p, v, again } = await frontierRun(b);
    await again("door('wild'); r.map.at = r.node = N[0].to[0]; N[r.node].foe = { team: [{ pid: 16, lv: 4, m: [33], iv: 10, ab: 0 }] }; r.phase = 'foe'; r.map.mood.sky = '';");
    await v.locator('[data-act=frfight]').waitFor();
    const land = () => v.locator('canvas.frbg').getAttribute('data-k');
    const before = await land();
    expect(before, 'the encounter has no land behind it');
    await v.locator('[data-act=frfight]').click();
    await v.locator('.bmoves button').first().waitFor({ timeout: 30000 });
    expect(await land() === before, 'the battle is somewhere else than the encounter');
    const m = await p.evaluate(() => {
      const V = [...document.querySelectorAll('#tab-hub .view')].pop(), sc = V.querySelector('.scroller'), r = (s) => V.querySelector(s).getBoundingClientRect(), S = sc.getBoundingClientRect(), f = r('.bfield'), me = r('.bpic[data-s=p1]'), foe = r('.bpic[data-s=p2]'), moves = r('.bmoves');
      return { wide: Math.round(f.width - S.width), more: sc.scrollHeight - sc.clientHeight, low: Math.round(moves.bottom - S.bottom), apart: me.top > foe.top && foe.left > me.left, free: Math.round(moves.top - me.bottom), top: Math.round(foe.top - S.top) };
    });
    expect(m.wide === 0 && m.more <= 0 && m.low < 0, 'the battle does not fill one screen: ' + JSON.stringify(m));
    expect(m.apart && m.free >= -4 && m.top >= 0, 'the Pokémon do not stand where they should: ' + JSON.stringify(m));
    const shot = () => p.evaluate(() => { const c = [...document.querySelectorAll('canvas.frbg')].pop(); return c.toDataURL(); });
    const one = await shot();
    await p.waitForTimeout(700);
    expect(one !== await shot(), 'nothing moves behind the battle');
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
    await v.locator('[data-act=frmeet]').click();
    const surf = v.locator('.bmoves button:not([disabled])', { hasText: 'Surfer' });
    await surf.first().waitFor({ timeout: 30000 });
    for (let i = 0; i < 40 && (await run()).phase === 'battle'; i++) { if (await surf.count()) await surf.first().click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(400); }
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
  ['Battle Frontier: every Gym has a hall and a rule of its own', async (b) => {
    const { p, v, again } = await frontierRun(b);
    const boss = (g, name) => p.evaluate(async ([x, n]) => (await (await fetch(`data/game-${x}.json`)).json()).boss.find((q) => q.n === n).id, [g, name]);
    // in front of a Leader whose only Pokémon can do nothing but splash
    const meet = async (r, g, name, foe) => {
      await again(`r.r = '${r}'; r.node = -2; r.phase = 'foe'; r.map.boss = [${JSON.stringify(await boss(g, name))}]; r.map.bi = 0; r.party[0].m = [45, 52]; r.bossFoe = { b: r.map.boss[0], team: [{ pid: ${foe}, lv: 9, m: [150], iv: 10, ab: 0 }] };`);
      await v.locator('[data-act=frfight]').waitFor({ timeout: 20000 });
      const door = await v.innerText();
      await v.locator('[data-act=frfight]').click();
      await v.locator('.bmoves button').first().waitFor({ timeout: 30000 });
      return door;
    };
    const turn = async (n) => { await v.locator('.bmoves button').first().click(); await v.locator('.bturn', { hasText: `Runde ${n}` }).waitFor({ timeout: 30000 }); await v.locator('.bmoves button').first().waitFor({ timeout: 30000 }); };
    const hp = async () => parseInt(await v.locator('.bme .hpt').first().innerText(), 10);
    // Misty: the water rises, and whoever cannot breathe gets hurt
    expect(/Leck/.test(await meet('kanto', 'frlg', 'Misty', 129)), 'nothing at the door hints at the hall');
    expect(await v.locator('canvas[data-front=water]').count() === 1 && await v.locator('canvas.frbg[data-r=hall-water]').count() === 1, 'Misty has no hall of water');
    const full = await hp();
    await turn(2); await turn(3); await turn(4);
    expect(await hp() === full, 'the water hurts at once');
    await turn(5);
    expect(await hp() < full, 'the water does nothing');
    // Whitney: everything hits the same, and the moves say so
    await meet('johto', 'hgss', 'Whitney', 129);
    expect(!/½×/.test(await v.locator('.bmoves').innerText()), 'a move is said to be weak where everything hits the same');
    // Karen: too dark to see how anybody is doing
    await meet('johto', 'hgss', 'Karen', 129);
    expect(await v.locator('.bfield.nohp').count() === 1 && await v.locator('.bme .bhp i').first().evaluate((e) => getComputedStyle(e).visibility) === 'hidden', 'you can see the HP in the dark');
    // the Champion needs no tricks
    await meet('kanto', 'frlg', 'Blue', 129);
    expect(await v.locator('canvas.frbg[data-r=hall-champ]').count() === 1 && await v.locator('canvas[data-front]').count() === 0, 'the Champion has a rule too');
    return p;
  }],
  ['Battle Frontier: a lost run unlocks something, and you can start with it', async (b) => {
    const { p, v, run, again } = await frontierRun(b);
    const meta = () => p.evaluate(() => JSON.parse(localStorage.getItem('pdx.fr.meta')));
    expect(!(await meta()).open || !(await meta()).open.length, 'something is open before anything has happened');
    // lose on the first floor
    await again("r.node = 0; const n = door('trainer'); n.foe = { cls: 0, team: [{ pid: 150, lv: 90, m: [94], iv: 31, ab: 0 }] }; r.map.at = r.node = N[0].to[0]; r.phase = 'foe'; r.party.length = 1;");
    await v.locator('[data-act=frfight]').click();
    const move = v.locator('.bmoves button:not([disabled])').first();
    await move.waitFor({ timeout: 30000 });
    for (let i = 0; i < 40 && (await run()).phase === 'battle'; i++) { if (await move.count()) await move.click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(300); }
    await v.locator('[data-act=frafter]').click();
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
    await v.locator('[data-act=frfight]').click();
    const surf = v.locator('.bmoves button:not([disabled])', { hasText: 'Surfer' });
    await surf.first().waitFor({ timeout: 30000 });
    for (let i = 0; i < 40 && (await run()).phase === 'battle'; i++) { if (await surf.count()) await surf.first().click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(400); }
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
    // a wild battle: its own text, and running keeps the run alive
    await again("const n = r.map.nodes[r.map.at]; r.phase = 'foe'; n.done = 0;");
    await v.locator('[data-act=frfight]').click();
    await v.locator('.bmoves button').first().waitFor({ timeout: 30000 });
    await v.locator('[data-act=blog]').click();
    expect(/Ein wildes .+ erscheint!/.test(await p.locator('#sheetBody').innerText()), 'a wild Pokémon is announced like a trainer');
    await p.locator('#sheetDone').click();
    await p.waitForTimeout(400);
    await v.locator('[data-act=bquit]').click();
    await p.locator('#sheetBody [data-x]').click();
    await v.locator('.frmap').waitFor({ timeout: 5000 });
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
    await v.locator('[data-act=frfight]').click();
    // a win goes on to the loot by itself, without another tap
    for (let i = 0; i < 90 && (await run()).phase === 'battle'; i++) {
      const mv = v.locator('.bmoves button:not([disabled])');
      if (await mv.count()) await mv.first().click({ timeout: 1000 }).catch(() => {});
      else await v.locator('.btext').click({ timeout: 1000 }).catch(() => {});
      await p.waitForTimeout(250);
    }
    await p.locator('#tab-hub .view:not(.bfight) .frstage').last().waitFor({ timeout: 10000 });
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
