const captures = require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'dodo-island-'));
console.log(captures);
const { chromium } = require('playwright-core'),
  { pathToFileURL } = require('url'),
  assert = require('assert');
(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--enable-unsafe-swiftshader',
      '--disable-background-networking',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
  const page = await b.newPage({ viewport: { width: 1000, height: 620 }, offline: true });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.log('ERROR', e);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 430));
  });
  const run = (s) => page.evaluate(s),
    wait = (t) => page.waitForTimeout(t);
  const shot = async (name) => {
    await wait(500);
    await page.screenshot({ path: captures + '/isle-' + name + '.jpg', quality: 89 });
  };
  const key = async (k) => {
    await page.keyboard.press(k);
    await wait(280);
  };
  const until = (s) => page.waitForFunction(s);
  const state = async () =>
    console.log(
      await run(() => {
        const { S, a, menu, focus } = debugGlade.island;
        return [S.zone, S.progress, S.final, a.mode, menu, focus?.title, debugGlade.state().p];
      }),
    );
  const aim = async () => {
    await wait(390);
    await run(() => {
      const { focus } = debugGlade.island;
      debugGlade.go(focus.x, focus.z + 0.29);
    });
    await wait(440);
  };
  const act = async () => {
    await aim();
    await key('e');
  };
  const choose = async (i) => {
    await page.locator('#storyOptions button').nth(i).click();
    await wait(300);
  };
  const ride = async () => {
    for (let k of ['ArrowLeft', 'ArrowRight', 'ArrowLeft']) {
      const n = await run(() => debugGlade.island.a.round);
      await key(k);
      if (n === 1) await key('ArrowRight');
      if (n === 0) await shot('ride' + (await run(() => debugGlade.island.S.zone)));
      await until('debugGlade.island.a.round>' + n);
    }
  };
  try {
    await page.goto(pathToFileURL(process.cwd() + '/test.html').href);
    await page.waitForSelector('#start:enabled');
    await shot('title');
    await page.click('#islandVisit');
    await shot('map');
    await choose(5);
    await choose(0);
    await choose(2);
    await shot('bamboo');
    await state();
    await act();
    await act();
    await act();
    await state();
    await act();
    await choose(0);
    await shot('ziggy-left');
    await choose(0);
    assert.equal(await run(() => debugGlade.island.S.vine), 1);
    await choose(1);
    await shot('ziggy-right');
    assert.equal(await run(() => debugGlade.island.S.vine), 2);
    await choose(0);
    await shot('ziggy-top');
    await state();
    await act();
    for (let i of [0, 1, 1, 0]) await choose(i);
    await state();
    await run('debugGlade.go(-3.48,1.75)');
    await shot('bridge');
    await page.keyboard.down('ArrowRight');
    await until('debugGlade.state().p[0]>4.98');
    await page.keyboard.up('ArrowRight');
    await act();
    await choose(0);
    await ride();
    await state();
    await choose(1);
    await page.keyboard.down('ArrowLeft');
    await until('debugGlade.state().p[0]<-9.64');
    await page.keyboard.up('ArrowLeft');
    await until('debugGlade.island.focus?.verb==="Take the trail"');
    await act();
    assert.equal(await run(() => debugGlade.island.S.zone), 3);
    await shot('grove');
    await act();
    await act();
    await act();
    await state();
    await act();
    await choose(0);
    await ride();
    await state();
    for (let i = 0; i < 4; i++) await act();
    await until('debugGlade.island.S.progress[3]===3');
    await act();
    await choose(1);
    await until('debugGlade.island.S.progress[3]===4');
    await choose(1);
    await until('debugGlade.island.focus?.verb==="Take the trail"');
    await act();
    assert.equal(await run(() => debugGlade.island.S.zone), 4);
    await shot('beach');
    await act();
    await act();
    await choose(0);
    await act();
    await choose(1);
    for (let i = 0; i < 3; i++) await act();
    await state();
    await act();
    await shot('crab');
    for (let i of [0, 1, 1, 1, 2, 2, 0, 1]) await choose(i);
    await state();
    await act();
    for (let i of [0, 0, 0, 1]) await choose(i);
    await choose(1);
    await until('debugGlade.island.focus?.verb==="Take the trail"');
    await act();
    assert.equal(await run(() => debugGlade.island.S.zone), 5);
    await shot('night');
    await act();
    await act();
    await shot('shadow');
    for (let i of [1, 0, 1, 0, 1]) await choose(i);
    await state();
    for (let i = 0; i < 4; i++) await act();
    await act();
    for (let i of [0, 1, 2, 0]) await choose(i);
    await choose(0);
    await state();
    await act();
    await choose(0);
    await act();
    await choose(0);
    await act();
    await shot('concert');
    for (let i of [0, 0, 0, 0, 1]) await choose(i);
    await until('debugGlade.island.S.final===3');
    await shot('last');
    await choose(0);
    await choose(2);
    await state();
    await page.reload();
    await page.click('#islandVisit');
    await choose(0);
    await state();
    await shot('home');
    await key('j');
    await choose(1);
    await choose(0);
    await act();
    await key('j');
    await choose(1);
    await choose(0);
    assert.equal(await run(() => debugGlade.island.S.jobs[0]), 1);
    await act();
    await choose(0);
    await choose(0);
    await choose(0);
    await act();
    assert.equal(await run(() => debugGlade.island.S.found.length), 1);
    await key('Tab');
    await choose(7);
    await choose(0);
    await choose(1);
    await choose(0);
    await shot('garden');
    assert.equal(await run(() => debugGlade.island.S.garden[0]), 2);
    assert.equal(await run(() => debugGlade.island.S.final), 4);
    assert.equal(errors.length, 0);
    console.log('ISLAND OK');
  } catch (e) {
    try {
      await state();
      await shot('error');
    } catch {}
    throw e;
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
