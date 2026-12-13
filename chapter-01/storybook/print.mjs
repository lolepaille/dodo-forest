// Map the painted sheets to independent CSS sprites. The source pixels are
// shared by all controls, including in the self-contained file:// release.
import { readFileSync } from 'node:fs';
const read = (name) => readFileSync(new URL(name, import.meta.url));
const data = (name, type = 'image/webp') =>
  'url(data:' + type + ';base64,' + read(name).toString('base64') + ')';
export function printStyles() {
  let css =
    '/* ' +
    read('Fraunces-LICENSE.txt') +
    ' */\n@font-face{font-family:Forest;font-weight:100 900;font-display:swap;src:' +
    data('Fraunces.woff2', 'font/woff2') +
    ' format("woff2")}';
  css += ':root{';
  function sheet(file, W, H, frames) {
    css += '--' + file + ':' + data(file + '.webp') + ';';
    for (const [name, x, y, w, h] of frames) {
      const pct = (v) => (100 * v).toFixed(5) + '%';
      css +=
        '--' +
        name +
        ':var(--' +
        file +
        ') ' +
        pct(x / (W - w)) +
        ' ' +
        pct(y / (H - h)) +
        '/' +
        pct(W / w) +
        ' ' +
        pct(H / h) +
        ' no-repeat;';
    }
  }
  sheet('Controls', 1536, 1024, [
    ['logo', 79, 3, 519, 254],
    ['scroll', 647, 29, 832, 186],
    ['wood', 45, 258, 594, 158],
    ['banner', 675, 262, 773, 129],
    ['bark', 28, 425, 606, 174],
    ['speechPaper', 657, 391, 840, 207],
    ['peck', 52, 605, 228, 228],
    ['hop', 303, 605, 226, 228],
    ['sound', 551, 606, 225, 226],
    ['stick', 799, 605, 227, 227],
    ['knob', 1070, 647, 149, 150],
    ['coin', 1260, 605, 226, 228],
    ['map', 52, 843, 234, 176],
    ['book', 311, 845, 276, 173],
    ['quill', 613, 833, 176, 189],
    ['fruit', 798, 844, 200, 177],
    ['flower', 1027, 836, 236, 185],
    ['mango', 1285, 840, 203, 180],
  ]);
  sheet(
    'Friends',
    1254,
    1254,
    Array.from({ length: 16 }, (_, i) => [
      'face' + i,
      [16, 322, 629, 937][i % 4],
      [16, 325, 634, 942][i >> 2],
      298,
      298,
    ]),
  );
  const names =
    'water cane conch stars leaf lock seed daisy reeds nest log basket search lily speaker red yellow blue music pink shellPink shellGold shellViolet light check'.split(
      ' ',
    );
  const xs = [8, 264, 510, 744, 994, 1258],
    ys = [8, 257, 508, 743, 979, 1239];
  sheet(
    'Objects',
    1261,
    1247,
    names.map((name, i) => {
      const j = i % 5,
        k = Math.floor(i / 5);
      return [name, xs[j], ys[k], xs[j + 1] - xs[j], ys[k + 1] - ys[k]];
    }),
  );
  return css + '}' + read('theme.css');
}
