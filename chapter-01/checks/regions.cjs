const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict'),
  fs = require('node:fs');
const out = process.argv[2] || fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(), 'dodo-regions-'));
fs.mkdirSync(out, { recursive: true });
console.log(out);
(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
  });
  try {
    const p = await b.newPage({ offline: true, viewport: { width: 1080, height: 670 } });
    const errors = [],
      stats = {};
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text().slice(0, 600));
        console.error(errors.at(-1));
      }
    });
    await p.goto(pathToFileURL(process.cwd() + '/test.html').href);
    await p.waitForSelector('#islandVisit:enabled');
    await p.click('#islandVisit');
    const shot = async (name, j, x, z) => {
      await p.evaluate(
        ([j, x, z]) => {
          const g = debugGlade,
            i = g.island;
          i.S.progress.splice(2, 4, ...[2, 3, 4, 5].map((k) => (j === 0 || k < j ? 4 : 0)));
          i.S.final = j === 0 ? 2 : 0;
          i.travel(j);
          if (x !== null) g.go(x, z);
          g.advance(4);
        },
        [j, x ?? null, z],
      );
      await p.waitForTimeout(550);
      stats[name] = await p.evaluate(() => {
        const d = debugGlade,
          s = d.state();
        return {
          zone: d.island.S.zone,
          calls: s.calls,
          tri: s.tri,
          eye: d.cam.position.toArray(),
          target: s.p,
        };
      });
      assert.equal(stats[name].zone, j);
      await p.screenshot({ path: out + '/' + name + '.jpg', quality: 92 });
      console.log(name, stats[name].tri);
    };
    for (const args of [
      ['valley', 2],
      ['bridge', 2, -2.45, 1.96],
      ['grove', 3],
      ['orchard', 3, 0, 2.31],
      ['lift', 3, 5.2, 2],
      ['lagoon', 4],
      ['shore', 4, 0, 1.9],
      ['mountain', 5],
      ['ridge', 5, 1, 2.5],
      ['cave', 5, 7.5, 1.42],
      ['concert', 0, 0, 2.4],
    ])
      await shot(...args);
    await p.setViewportSize({ width: 390, height: 844 });
    for (const [i, n] of ['valley', 'grove', 'lagoon', 'mountain', 'concert'].entries())
      await shot(n + '-phone', [2, 3, 4, 5, 0][i]);
    assert.deepEqual(errors, []);
    fs.writeFileSync(out + '/stats.json', JSON.stringify(stats, null, 2));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
