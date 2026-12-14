const captures = require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'dodo-wildlife-'));
console.log(captures);
const { chromium } = require('playwright-core'),
  { pathToFileURL } = require('url'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
      offline: true,
      hasTouch: true,
    });
    const errors = [];
    page.on('pageerror', (e) => {
      console.error(e);
      errors.push(e.message);
    });
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 130));
    });
    page.setDefaultTimeout(15000);
    const get = (key) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
    const slot = 'dodo-forest-adventure-v1',
      preview = 'dodo-forest-map-visit-v1';
    const tap = (id) => page.tap('#' + id);
    const shot = async (name) => {
      await page.waitForTimeout(340);
      await page.screenshot({ path: captures + '/falls-' + name + '.jpg', quality: 92 });
    };
    const ready = (i) => page.waitForSelector('#friends[open][data-page="' + i + '"][data-ready=true]');
    const fit = async () =>
      assert(
        await page.evaluate(() => {
          const b = document.querySelector('#friends'),
            stage = document.querySelector('#turntable').getBoundingClientRect();
          return (
            stage.height > 86 &&
            stage.width > 100 &&
            b.scrollHeight <= b.clientHeight + 1 &&
            b.scrollWidth <= b.clientWidth + 1
          );
        }),
        'All of the animal and its answers should fit',
      );
    const pad = async (i) => {
      for (const pressed of [true, false]) {
        await page.evaluate(
          ([i, pressed]) => {
            testPad.buttons[i].pressed = pressed;
            return new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
            );
          },
          [i, pressed],
        );
      }
    };
    await page.addInitScript(() => {
      window.testPad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0] };
      Object.defineProperty(navigator, 'getGamepads', { value: () => [testPad] });
    });
    await page.goto(pathToFileURL(process.cwd() + '/../offline/index.html').href);
    await page.waitForSelector('#start:enabled');
    await tap('browse');
    await ready(0);
    await tap('pickB');
    await fit();
    await tap('return');
    assert.equal(await get(slot), null);
    await tap('islandVisit');
    await page.locator('#storyOptions button').nth(2).tap();
    await page.waitForSelector('#meet:visible');
    await shot('invitation');
    await page.keyboard.press('f');
    await ready(5);
    await fit();
    await shot('ziggy');
    await tap('pickA');
    assert.match(await page.innerText('#animalHint'), /petals/);
    assert.deepEqual((await get(preview)).stamps, []);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#again:visible');
    assert.deepEqual((await get(preview)).stamps, [5]);
    await shot('nectar');
    await tap('again');
    await tap('pickB');
    assert.deepEqual((await get(preview)).stamps, [5]);
    await tap('return');
    await page.reload();
    await tap('islandVisit');
    await page.locator('#storyOptions button').nth(6).tap();
    await page.getByText('Animals of Mauritius', { exact: false }).tap();
    await ready(0);
    await page.setViewportSize({ width: 375, height: 667 });
    await shot('phone');
    await fit();
    await tap('pickB');
    await fit();
    await shot('phone-answer');
    await page.setViewportSize({ width: 667, height: 375 });
    await tap('after');
    await ready(1);
    await fit();
    await tap('pickA');
    await shot('wide');
    await fit();
    await tap('return');
    await page.waitForSelector('#storyOptions button:text("3 / 12")');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#meet:visible');
    await pad(3);
    await ready(5);
    await page.waitForSelector('#again:visible');
    await pad(5);
    await ready(6);
    await pad(0);
    await page.waitForSelector('#again:visible');
    await pad(1);
    await page.waitForSelector('#friends:not([open])', { state: 'attached' });
    await page.keyboard.press('f');
    await ready(5);
    const correct = [1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0];
    for (let n = 0; n < 12; n++) {
      const i = (5 + n) % 12;
      await ready(i);
      await fit();
      if (await page.isVisible('#again')) await tap('again');
      await tap(correct[i] ? 'pickB' : 'pickA');
      await page.waitForSelector('#again:visible');
      await fit();
      if (i === 10) await shot('dragonfly');
      if (n < 11) await tap('after');
    }
    assert.equal((await get(preview)).stamps.length, 12);
    assert.equal(await get(slot), null);
    await tap('return');
    await page.reload();
    await tap('islandVisit');
    await page.locator('#storyOptions button').nth(0).tap();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForSelector('#meet:visible');
    await shot('flowers');
    assert.equal((await get(preview)).stamps.length, 12);
    // Load a late checkpoint with the discoveries we earned and play the final choice.
    await page.evaluate((key) => {
      const state = JSON.parse(localStorage.getItem(key));
      Object.assign(state.island, { progress: [4, 4, 4, 4, 4, 4], final: 3 });
      localStorage.setItem(key, JSON.stringify(state));
    }, preview);
    await page.reload();
    await tap('islandVisit');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#meet:visible');
    await page.keyboard.down('ArrowRight');
    await page.keyboard.down('ArrowUp');
    await page.waitForSelector('#help:text("bedtime tune")');
    await page.keyboard.up('ArrowRight');
    await page.keyboard.up('ArrowUp');
    await page.keyboard.press('e');
    await page.locator('#storyOptions button').nth(1).tap();
    await page.waitForSelector('#storyLine:text("pollen")');
    await shot('bedtime');
    await page.evaluate(
      (key) => localStorage.setItem(key, JSON.stringify({ step: 3, seq: 0, theme: 0, hiddenFound: false })),
      slot,
    );
    await page.reload();
    await tap('start');
    await page.keyboard.press('f');
    await ready(1);
    await tap('pickA');
    assert.deepEqual((await get(slot)).stamps, [1]);
    assert.equal((await get(preview)).stamps.length, 12);
    assert.deepEqual(errors, []);
    console.log('WILDLIFE OK');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
