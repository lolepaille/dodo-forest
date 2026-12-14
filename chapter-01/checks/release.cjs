const captures = require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'dodo-checks-'));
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
  try {
    const page = await b.newPage({ viewport: { width: 390, height: 844 }, offline: true, hasTouch: true });
    page.setDefaultTimeout(18000);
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
        await wait(550);
        await page.screenshot({ path: captures + '/falls-' + name + '.jpg', quality: 91 });
      };
    const tap = async (id) => {
      await wait(300);
      await page.tap('#' + id);
    };
    const slot = 'dodo-forest-adventure-v1',
      original = 'dodo-forest-ch1-preview-01',
      visit = 'dodo-forest-falls-visit-v1';
    const get = (k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), k);
    const save = async (k, v) => {
      await page.evaluate(([key, v]) => localStorage.setItem(key, JSON.stringify(v)), [k, v]);
      await page.reload();
    };
    const legacy = { step: 9, theme: 1, seq: 1, hiddenFound: true };
    await page.goto(pathToFileURL(process.cwd() + '/../offline/index.html').href);
    await page.waitForSelector('#start:enabled');
    assert.equal(await run(() => typeof window.debugGlade), 'undefined');
    await shot('phone-title');
    const preview = 'dodo-forest-map-visit-v1';
    await tap('islandVisit');
    await shot('island-map');
    await page.tap('#atlas [aria-label="Moonlight Mountain"]');
    await page.waitForSelector('#storyName:text("Three sounds")');
    await page.tap('#storyOptions button');
    await page.tap('#atlas [aria-label="Mango Grove"]');
    assert.equal((await get(preview)).island.zone, 3);
    await shot('island-grove');
    await page.setViewportSize({ width: 844, height: 390 });
    await tap('chart');
    await shot('island-wide');
    const pick = async (i) => page.locator('#storyOptions button').nth(i).tap();
    await pick(7);
    await pick(1);
    await pick(1);
    await pick(1);
    assert.deepEqual((await get(preview)).island.garden, [0, 2, 0]);
    assert.equal(await get(slot), null);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await tap('visit');
    await shot('phone');
    assert.equal((await get(visit)).step, 9);
    assert.equal(await get(slot), null);
    await save(original, legacy);
    await tap('start');
    assert.equal((await get(slot)).theme, 1);
    assert.deepEqual(await get(original), legacy);
    console.log('Legacy and side visit OK');
    await save(slot, { ...legacy, step: 12, bank: 'east', turns: [2, 1] });
    await tap('start');
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() => document.querySelector('#help').textContent.includes('Fit the twig'));
    await page.keyboard.up('ArrowUp');
    await tap('peck');
    await page.waitForSelector('#pipeA:visible');
    await shot('phone-board');
    await tap('pipeA');
    await tap('pipeA');
    await page.setViewportSize({ width: 844, height: 390 });
    await shot('phone-wide');
    await tap('pipeB');
    await tap('pipeB');
    await tap('pipeB');
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem('dodo-forest-adventure-v1')).step === 13,
    );
    console.log('Touch board OK');
    await wait(1230);
    await shot('phone-full');
    await page.reload();
    await tap('start');
    await tap('jump');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('dodo-forest-adventure-v1')).pad === 3);
    await shot('phone-hop');
    console.log('Touch leap OK');
    await save(slot, { ...legacy, step: 13, bank: 'west' });
    await tap('start');
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(() => document.querySelector('#help').textContent.includes('Choose a dive'));
    await page.keyboard.up('ArrowRight');
    await tap('peck');
    await tap('giant');
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem('dodo-forest-adventure-v1')).step === 14,
    );
    assert.deepEqual(await get(original), legacy);
    console.log('Giant dive OK');
    await save(slot, { ...legacy, step: 16, bank: 'home' });
    await tap('start');
    await tap('chart');
    await pick(4);
    assert.equal((await get(slot)).island.zone, 4);
    await page.reload();
    await tap('start');
    await page.waitForSelector('#task:text("Which way is wet")');
    await shot('island-resume');
    assert.deepEqual((await get(preview)).island.garden, [0, 2, 0]);
    console.log('Island map, garden, independent saves and resume OK');
    assert.equal(errors.length, 0);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
