// Drive the browser frame clock explicitly so even slow software WebGL runs
// sample the exact same take-off, flip, splash and return poses.
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const out = mkdtempSync(join(tmpdir(), 'dodo-dives-'));
console.log(out);
(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1152, height: 720 }, offline: true });
    const errors = [];
    page.on('pageerror', (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    await page.addInitScript(() => {
      let clock = 0,
        queue = [];
      window.requestAnimationFrame = (cb) => queue.push(cb);
      window.drawFrame = (ms) => {
        clock += ms;
        const frame = queue;
        queue = [];
        frame.forEach((cb) => cb(clock));
      };
    });
    await page.goto(pathToFileURL(join(process.cwd(), 'test.html')).href);
    await page.waitForFunction(() => !document.querySelector('#start').disabled, null, { polling: 100 });
    const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 94 });
    const bells = await page.evaluate(() => {
      document.querySelector('#visit').click();
      const g = debugGlade;
      g.enter(4);
      g.go(7.1, 0.56);
      drawFrame(40);
      return [0, 1, 2].map((i) => {
        const m = g.scene.getObjectByName('Bell' + i);
        m.geometry.computeBoundingBox();
        return [m.position.x, m.geometry.boundingBox.min.y, m.geometry.index.count / 3];
      });
    });
    bells.forEach(([x, y, tris], i) => {
      assert.equal(x, 6 + 2 * i);
      assert.equal(y, 0);
      assert(tris > 2000);
    });
    await shot('mushrooms');
    for (const choice of ['little', 'giant', 'portrait']) {
      if (choice === 'portrait') await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate((choice) => {
        const g = debugGlade;
        g.enter(13);
        g.go(18.16, 1.55);
        g.act();
        drawFrame(20);
        document.querySelector(choice === 'little' ? '#little' : '#giant').click();
        drawFrame(0);
      }, choice);
      let prev = 0;
      for (const ms of [
        125, 410, 560, 770, 1010, 1260, 1280, 1510, 1950, 2600, 3300, 3990, 4550, 4900, 5480, 5750,
      ]) {
        const pose = await page.evaluate((delta) => {
          drawFrame(delta);
          const g = debugGlade,
            turn = g.scene.getObjectByName('DiveTurn'),
            root = turn.parent;
          const skin = turn.getObjectByName('BubblesSkin');
          const point = root.position.clone();
          let edge = 0;
          for (let i = 0; i < skin.geometry.attributes.position.count; i += 7) {
            skin.getVertexPosition(i, point).applyMatrix4(skin.matrixWorld).project(g.cam);
            edge = Math.max(edge, Math.abs(point.x), Math.abs(point.y));
          }
          return {
            edge,
            x: root.position.x,
            y: root.position.y,
            scale: turn.scale.y,
            spin: turn.rotation.x,
            arm: turn.getObjectByName('ArmLeft').rotation.x,
            foot: turn.getObjectByName('FootRight').rotation.x,
            game: g.state().game,
            splash: g.falls.splashed,
          };
        }, ms - prev);
        prev = ms;
        if ([125, 410, 560, 770, 1010, 1510, 1950, 4900, 5480, 5750].includes(ms))
          await shot(choice + '-' + ms);
        const msg = choice + ' ' + ms + ' ' + JSON.stringify(pose);
        if (ms < 3800) assert(pose.edge < 1, msg);
        if (ms === 125) assert(pose.scale < 0.8, msg);
        if (ms === 410) assert(pose.foot > 0.35, msg);
        if (ms === 770) assert(choice === 'little' ? pose.arm < -0.6 : pose.spin > Math.PI - 0.4, msg);
        if (ms === 1010) assert(pose.arm < -0.6, msg);
        if (ms === 1260 || ms === 1280) assert.equal(pose.splash, ms === 1280, msg);
        if (ms === 1510) assert(pose.y < -0.9, msg);
        if (ms === 4900) assert(pose.y > 1.9 && pose.foot > 0.35, msg);
        if (ms === 5480) assert(pose.scale < 0.85, msg);
        if (ms === 5750)
          assert(
            pose.x === 19.14 && pose.y === 0.64 && pose.scale === 1 && pose.arm === 0 && pose.foot === 0,
            msg,
          );
      }
    }
    assert.deepEqual(errors, []);
    console.log('DIVES OK');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
