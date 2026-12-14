const captures = require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'dodo-checks-'));
const { chromium } = require('playwright-core'),
  { pathToFileURL } = require('url'),
  assert = require('assert');
(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
  });
  try {
    const page = await b.newPage({ viewport: { width: 1520, height: 800 }, offline: true });
    await page.addInitScript(() => {
      const pad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0] };
      window.held = pad.buttons;
      Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] });
    });
    const snap = async (name) => page.screenshot({ path: captures + '/falls-' + name + '.jpg', quality: 92 });
    const wait = (t) => page.waitForTimeout(t);
    const button = async (i) => {
      await page.evaluate((i) => (held[i].pressed = true), i);
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
      );
      await wait(170);
      await page.evaluate((i) => (held[i].pressed = false), i);
      await wait(300);
    };
    const slot = 'dodo-forest-adventure-v1';
    const load = async (state) => {
      await page.evaluate(
        ([key, s]) => localStorage.setItem(key, JSON.stringify({ theme: 1, seq: 1, ...s })),
        [slot, state],
      );
      await page.reload();
      await page.waitForSelector('#start:enabled');
      await button(0);
    };
    await page.goto(pathToFileURL(process.cwd() + '/../offline/index.html').href);
    await load({ step: 12, bank: 'east', turns: [2, 1] });
    await page.evaluate(() => (held[12].pressed = true));
    await page.waitForFunction(
      () => document.querySelector('#help').textContent.includes('Fit the twig'),
      null,
      { timeout: 7000 },
    );
    await page.evaluate(() => (held[12].pressed = false));
    await button(1);
    await page.waitForSelector('#pipeA:visible', { timeout: 5000 });
    await button(1);
    await button(1);
    await button(15);
    await snap('Waterworks');
    await button(1);
    await button(1);
    await button(1);
    await wait(1100);
    await snap('Whispering Falls');
    assert.equal(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).step, slot), 13);
    await load({ step: 13, bank: 'east', pad: 2, direction: -1, front: true });
    await snap('Lily Pad Leap');
    await button(0);
    await wait(600);
    assert.equal(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).pad, slot), 1);
    await load({ step: 16, bank: 'home' });
    await button(2);
    await page.waitForSelector('#atlas:visible');
    await button(15);
    await button(0);
    assert.equal(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).island.zone, slot), 3);
    await button(2);
    await button(9);
    assert.equal(await page.isVisible('#atlas'), false);
    console.log('Gamepad input simulation passed');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.log(e);
  process.exit(1);
});
