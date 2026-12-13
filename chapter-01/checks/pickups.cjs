// Use a temporary browser profile. Enter individual chapters with the QA build only.
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const out = mkdtempSync(join(tmpdir(), 'dodo-pickups-'));
console.log(out);
(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
  });
  try {
    const page = await b.newPage({ viewport: { width: 1060, height: 665 }, offline: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL(join(process.cwd(), 'test.html')).href);
    await page.waitForSelector('#start:enabled');
    await page.click('#islandVisit');
    const run = (fn) => page.evaluate(fn);
    const shoot = async (name, ms = 650) => {
      await page.waitForTimeout(ms);
      await page.screenshot({ path: join(out, name + '.jpg'), quality: 94 });
    };
    await run(() => debugGlade.island.travel(0));
    const enter = async (step, x, z) =>
      page.evaluate(
        ([step, x, z]) => {
          debugGlade.enter(step);
          debugGlade.go(x, z);
        },
        [step, x, z],
      );
    await enter(0, -6.63, 0.4);
    await shoot('hanging');
    await enter(1, -6.61, 1.67);
    await shoot('dropped', 880);
    for (const [step, name, x, z] of [
      [2, 'bananas', -5.9, 2.65],
      [6, 'reeds', 6.5, 2.7],
      [12, 'twig', 30.4, 2.45],
      [15, 'feather', 15.25, 2.45],
    ]) {
      await enter(step, x, z);
      await shoot(name);
      for (const key of ['ArrowLeft', 'ArrowRight']) {
        await page.keyboard.down(key);
        await page.waitForTimeout(255);
        await page.keyboard.up(key);
        await shoot(name + '-' + key, 290);
        const state = await run(() => {
          const g = debugGlade;
          const o = [
            g.fruit,
            g.reed,
            g.state().step === 12 ? g.world.getObjectByName('Peg') : null,
            g.feather,
          ].find((o) => o?.visible);
          return o
            ? [o.name, o.position.distanceTo(g.hero.position), o.position.x - g.hero.position.x]
            : null;
        });
        assert(
          state && state[1] < 1.75 && state[2] * (key === 'ArrowLeft' ? -1 : 1) > 0.08,
          JSON.stringify(state),
        );
      }
    }
    await run(() => {
      debugGlade.enter(16);
      const i = debugGlade.island;
      i.S.progress = [4, 4, 4, 0, 4, 4];
      i.travel(3);
      debugGlade.go(-7.65, 2.98);
    });
    await shoot('mango');
    for (const n of [1, 2, 3]) {
      await page.evaluate((n) => {
        debugGlade.island.S.nudges = n;
      }, n);
      await page.waitForTimeout(700);
      const low = await run(() => {
        const mesh = debugGlade.world
          .getObjectsByProperty('name', 'Mango')
          .find((o) => o.visible && o.scale.x > 1.4);
        const pos = mesh.geometry.attributes.position,
          v = mesh.position.clone();
        let low = Infinity;
        for (let i = 0; i < pos.count; i++)
          low = Math.min(low, v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).y);
        return low;
      });
      console.log('Mango bottom', n, low);
      assert(Math.abs(low) < 0.008);
    }
    await run(() => {
      debugGlade.island.S.progress[3] = 2;
      debugGlade.go(2.77, 1.77);
    });
    await shoot('basket');
    await run(() => {
      debugGlade.island.travel(4);
      debugGlade.go(-0.65, 1.79);
      debugGlade.island.update(true);
      debugGlade.island.act();
    });
    await shoot('shells');
    await page.keyboard.press('Escape');
    await run(() => {
      const i = debugGlade.island;
      i.S.progress[4] = 3;
      debugGlade.go(5.58, 0.48);
      i.update(true);
      i.act();
    });
    await shoot('conch');
    await page.locator('#storyOptions button').first().click();
    await shoot('mouth');
    await page.keyboard.press('Escape');
    await run(() => {
      debugGlade.island.travel(5);
      debugGlade.go(6.2, 1.6);
    });
    await shoot('crystals');
    await run(() => {
      const i = debugGlade.island;
      i.S.stamps = Array.from({ length: 12 }, (_, i) => i);
      i.travel(0);
      debugGlade.go(0, 1.42);
    });
    await shoot('hibiscus');
    assert.deepEqual(errors, []);
    console.log('PICKUPS OK');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
