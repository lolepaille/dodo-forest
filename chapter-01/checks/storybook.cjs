const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const { join } = require('node:path');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const assert = require('node:assert/strict');
const dir = mkdtempSync(join(tmpdir(), 'dodo-storybook-'));
console.log(dir);
(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
  });
  try {
    const page = await browser.newPage({ hasTouch: true, offline: true, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      localStorage.setItem('dodo-forest-adventure-v1', JSON.stringify({ step: 4, theme: 0, seq: 1 }));
      localStorage.setItem('dodo-forest-map-visit-v1', JSON.stringify({ step: 16, theme: 1, seq: 0 }));
    });
    await page.goto(pathToFileURL(join(process.cwd(), 'test.html')).href);
    await page.waitForSelector('#start:enabled');
    await page.evaluate(() => document.fonts.ready);
    const dimensions = [
      [390, 844],
      [844, 390],
      [568, 320],
      [320, 568],
      [768, 1024],
      [1280, 720],
    ];
    const layout = async (name, selector) => {
      for (const [width, height] of dimensions) {
        await page.setViewportSize({ width, height });
        const result = await page.evaluate((selector) => {
          const buttons = [...document.querySelectorAll(selector)].filter((b) => b.offsetWidth);
          const issues = [];
          const id = (b) => b.id || b.textContent;
          for (const [i, b] of buttons.entries()) {
            const r = b.getBoundingClientRect();
            if (r.top < 0 || r.bottom > innerHeight + 1 || r.left < 0 || r.right > innerWidth + 1)
              issues.push('clipped ' + id(b));
            for (const other of buttons.slice(i + 1)) {
              const o = other.getBoundingClientRect();
              if (
                Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 2 &&
                Math.min(r.right, o.right) - Math.max(r.left, o.left) > 2
              )
                issues.push('overlap ' + id(b) + ' and ' + id(other));
            }
          }
          if (!document.fonts.check('18px Forest')) issues.push('font');
          if (/\p{Extended_Pictographic}/u.test(document.body.innerText)) issues.push('unpainted icon');
          return issues;
        }, selector);
        errors.push(...result.map((issue) => [name, width, issue]));
        if (result.length || [390, 844].includes(width))
          await page.screenshot({ path: join(dir, name + width + '.jpg'), quality: 92 });
      }
    };
    await layout('resume', '#title button,.wordmark');
    await page.tap('#start');
    await page.waitForSelector('#task .paint.red');
    await layout('notes', '#mute,#task,#stick,#peck,#jump,#help');
    await page.tap('#mute');
    assert.equal(await page.getAttribute('#mute', 'aria-pressed'), 'true');
    await page.tap('#mute');
    assert.equal(await page.getAttribute('#mute', 'aria-pressed'), 'false');
    await page.evaluate(() => {
      const g = debugGlade;
      g.enter(16);
      g.island.travel(3);
      g.go(-7.6, 2.98);
    });
    await page.waitForSelector('#chart:visible');
    await page.waitForSelector('#meet .face2');
    await layout('grove', '#mute,#meet,#task,#chart,#stick,#peck,#jump,#help');
    assert.deepEqual(errors, []);
    console.log('STORYBOOK OK');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
