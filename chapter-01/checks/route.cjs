const captures = require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'dodo-checks-'));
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
  let pg;
  try {
    const page = (pg = await b.newPage({ viewport: { width: 840, height: 580 }, offline: true }));
    page.setDefaultTimeout(16000);
    const errors = [];
    page.on('pageerror', (e) => {
      errors.push(e.message);
      console.log('ERR', e);
    });
    page.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 350));
    });
    const run = (fn) => page.evaluate(fn),
      wait = (t) => page.waitForTimeout(t),
      shot = async (name) => {
        await wait(500);
        await page.screenshot({ path: captures + '/falls-' + name + '.jpg', quality: 88 });
      };
    const state = async () =>
      console.log(
        await run(() => {
          let { p, game, step, theme } = debugGlade.state();
          return [game, step, theme, p, debugGlade.falls.pad, debugGlade.falls.blooms];
        }),
      );
    const press = (k) => page.keyboard.press(k),
      act = async () => {
        await wait(420);
        await press('e');
      },
      until = (fn) => page.waitForFunction(fn);
    const walk = async (k, fn) => {
      await page.keyboard.down(k);
      await until(fn);
      await page.keyboard.up(k);
    };
    const step = async (n) => {
      await until('debugGlade.state().step===' + n);
      await state();
    };
    await page.goto(pathToFileURL(process.cwd() + '/test.html').href);
    await page.click('#start');
    await page.click('#skip');
    await step(0);
    const beat = async (x, z) => {
      await run('debugGlade.go(' + x + ',' + z + ')');
      await act();
    };
    await beat(-7, 1);
    await step(1);
    await act();
    await step(2);
    await beat(0, 0.09);
    await step(3);
    await beat(8, 0.7);
    await page.click('#skip');
    await step(4);
    for (const list of [
      [6, 10],
      [8, 6, 10],
    ]) {
      await run(() => debugGlade.advance(6));
      for (const x of list) await beat(x, 2.58);
    }
    await step(5);
    await beat(8, 1);
    await step(6);
    await beat(0, 0.1);
    await page.click('#white');
    await step(8);
    for (const p of [
      [0.9, 0.22],
      [3.5, 1.82],
      [6.3, 3.75],
      [9.8, 4.6],
    ]) {
      await run('debugGlade.go(' + p + ')');
      await wait(480);
    }
    await page.click('#skip');
    await step(9);
    await walk('ArrowRight', () => debugGlade.state().p[0] > 18.35);
    await walk('ArrowUp', () => debugGlade.state().p[2] < 2.21);
    await act();
    await step(10);
    await walk('ArrowRight', () => debugGlade.falls.pad === 1);
    await page.reload();
    await page.click('#start');
    await step(10);
    assert.equal(await run(() => debugGlade.falls.pad), 1);
    await press('ArrowDown');
    await wait(260);
    await press('Space');
    await until(() => debugGlade.falls.pad === 2);
    assert.equal(await run(() => debugGlade.falls.front), true);
    await walk('ArrowRight', () => debugGlade.state().step === 11);
    await act();
    await step(12);
    await walk('ArrowUp', () => debugGlade.state().p[2] < 1.25);
    await act();
    await until(() => debugGlade.falls.board);
    await act();
    await act();
    await press('Escape');
    await page.reload();
    await page.click('#start');
    await step(12);
    assert.deepEqual(await run(() => debugGlade.falls.turns), [0, 1]);
    await walk('ArrowUp', () => debugGlade.state().p[2] < 1.25);
    await act();
    await until(() => debugGlade.falls.board);
    await press('ArrowRight');
    await act();
    await act();
    await act();
    await step(13);
    await until(() => debugGlade.state().game === 'play');
    await page.reload();
    await page.click('#start');
    await step(13);
    await walk('ArrowLeft', () => debugGlade.falls.pad === 3);
    await press('ArrowUp');
    await walk('ArrowLeft', () => debugGlade.state().p[0] < 19 && !debugGlade.falls.flight);
    await state();
    assert.equal(await run(() => debugGlade.falls.blooms), 3);
    await act();
    await page.click('#little');
    await step(14);
    await walk('ArrowDown', () => debugGlade.state().p[2] > 3.35);
    await act();
    await step(15);
    await walk('ArrowLeft', () => debugGlade.state().p[0] < 2.95);
    await walk('ArrowUp', () => debugGlade.state().p[2] < 0.22);
    await act();
    await step(16);
    await page.click('#endBrowse');
    await page.click('#return');
    await page.click('#explore');
    await page.waitForSelector('#atlas:visible');
    await page.click('#atlas [aria-label="Coral Lagoon"]');
    await until(() => debugGlade.island.S.zone === 4);
    await page.reload();
    await page.click('#start');
    await until(() => debugGlade.island.S.zone === 4);
    await press('Tab');
    await page.click('#atlas [aria-label="Singing Tree Forest"]');
    assert.equal(await run(() => debugGlade.state().theme), 1);
    await shot('home');
    assert.equal(errors.length, 0);
    console.log('ROUTE OK');
  } catch (e) {
    console.log(await pg.evaluate(() => [debugGlade.state(), debugGlade.falls]));
    throw e;
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
