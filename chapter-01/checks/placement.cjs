const { chromium } = require('playwright-core');
const { pathToFileURL } = require('url');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, offline: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL(process.cwd() + '/test.html').href);
    await page.click('#islandVisit');
    const run = (fn) => page.evaluate(fn);
    const frames = () =>
      run(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
      );
    page.setDefaultTimeout(6000);
    const interact = async () => {
      await run(() => {
        const i = debugGlade.island;
        i.update(true);
        debugGlade.go(i.focus.x, i.focus.z + 0.29);
      });
      await frames();
      // Each peck has a 280 ms recovery, even when the test jumps to the next goal.
      await page.waitForTimeout(350);
      await page.keyboard.press('e');
      await frames();
    };
    const pick = (i) => page.locator('#storyOptions button').nth(i).click();
    await run(() => {
      debugGlade.island.travel(4);
    });
    await frames();
    await interact();
    await interact();
    await pick(0);
    await interact();
    await pick(1);
    for (let i = 0; i < 3; i++) {
      assert.equal(await run(() => debugGlade.island.S.turtle), i);
      // Approach from between two turtles. Didi must stay outside their row.
      const distance = await page.evaluate((n) => {
        const x = -7.6 + Math.max(0, n - 1.63) * 0.72,
          z = 3.68 - 1.98 * n;
        debugGlade.go(x + 0.31, z + 0.21);
        debugGlade.island.walk(0, 0, 0);
        const p = debugGlade.state().p;
        return Math.hypot(p[0] - x - 0.31, p[2] - z);
      }, i);
      assert(distance >= 0.91);
      await interact();
      await page.waitForFunction((n) => debugGlade.island.S.turtle === n, i + 1, { timeout: 4000 });
      await page.waitForTimeout(1150);
    }
    await interact();
    assert.deepEqual(await run(() => [debugGlade.hero.visible, debugGlade.shade.visible]), [false, false]);
    for (const ix of [0, 1, 1, 1, 2, 2, 0, 1]) await pick(ix);
    await frames();
    assert(await run(() => debugGlade.hero.visible));
    await interact();
    assert.equal(await run(() => debugGlade.hero.visible), false);
    for (const ix of [0, 0, 0, 1]) await pick(ix);
    await frames();
    assert.equal(await run(() => debugGlade.island.S.progress[4]), 4);
    assert(await run(() => debugGlade.hero.visible));
    assert.deepEqual(errors, []);
    console.log('PLACEMENT OK');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
