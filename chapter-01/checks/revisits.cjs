const { chromium } = require('playwright-core');
const { pathToFileURL } = require('url');
const assert = require('assert/strict');
(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
  });
  const errors = [];
  try {
    const page = await b.newPage({ viewport: { width: 920, height: 600 }, offline: true });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL(process.cwd() + '/test.html').href);
    await page.click('#islandVisit');
    const result = await page.evaluate(() => {
      const { island: i, go } = debugGlade,
        { S } = i;
      const check = (ok, why) => {
        if (!ok) throw Error(why);
      };
      const select = (n) => {
        const button = document.querySelectorAll('#storyOptions button')[n];
        check(
          button && !button.disabled,
          'Choice ' + n + ' unavailable on ' + document.getElementById('storyName').textContent,
        );
        button.click();
      };
      const arrive = () => {
        i.update(true);
        const { x, z } = i.focus;
        go(x, z);
        i.update(true);
        check(i.act(), 'Missing action');
      };
      // Test the mountain gate at every prefix of all six paths.
      for (const order of [
        [2, 3, 4],
        [2, 4, 3],
        [3, 2, 4],
        [3, 4, 2],
        [4, 2, 3],
        [4, 3, 2],
      ]) {
        i.travel(0);
        S.progress = [4, 4, 0, 0, 0, 0];
        for (const j of order) {
          i.atlas();
          select(5);
          check(i.menu === 'card' && S.zone !== 5, 'Mountain unlocked early');
          select(0);
          select(j);
          check(S.zone === j, 'Map route');
          S.progress[j] = 4;
        }
        i.atlas();
        select(5);
        check(S.zone === 5, 'Mountain locked after all three sounds');
      }
      Object.assign(S, {
        boards: 4,
        final: 4,
        played: 1,
        band: [2, 1, 3, 0],
        order: [2, 1, 3, 0],
        garden: [2, 1, 2],
      });
      S.progress[5] = 4;
      i.travel(0);
      go(2.6, -0.92);
      i.update(true);
      check(i.focus.verb === 'Play the water song', 'Water song');
      i.act();
      go(0, -0.39);
      i.update(true);
      i.act();
      select(1);
      check(i.dump().final === 4 && i.dump().band.join() === '2,1,3,0', 'Partial replay changed save');
      i.key('Escape');
      check(S.final === 4 && !i.menu && S.band.join() === '2,1,3,0', 'Cancelling a repeat');
      for (let j = 0; j < 6; j++) {
        i.travel(j);
        for (let k = 0; k < 9; k++) {
          i.journal();
          select(0);
          select(k);
          arrive();
          check(S.found.includes(j * 9 + k), 'Feather ' + j + ',' + k);
        }
        for (let k = 0; k < 5; k++) {
          i.journal();
          select(1);
          select(k);
          for (let leg = 0; leg < 4 && S.job !== -1; leg++) arrive();
          check(S.job === -1 && i.menu === 'card' && S.jobs[j * 5 + k] >= 2, 'Favour ' + j + ',' + k);
          select(0);
        }
      }
      check(S.garden.join() === '2,1,2', 'Watering replaced flowers');
      return [S.found.length, Object.keys(S.jobs).length, document.getElementById('storyLine').textContent];
    });
    assert.deepEqual(result.slice(0, 2), [54, 30]);
    assert.match(result[2], /30 \/ 30 favours/);
    await page.reload();
    await page.click('#islandVisit');
    await page.locator('#storyOptions button').nth(6).click();
    assert.match(await page.innerText('#storyLine'), /54 \/ 54 discoveries.*30 \/ 30 favours/);
    assert.deepEqual(errors, []);
    console.log(
      'Six gate orders, cancelled concert, water song, 54 discoveries, 30 favours and reload passed',
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
