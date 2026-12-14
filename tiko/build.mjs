import { build } from 'esbuild';
import { printStyles } from '../chapter-01/storybook/print.mjs';
import { readFileSync, writeFileSync, renameSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const result = await build({
  absWorkingDir: process.cwd(),
  entryPoints: ['game.js'],
  bundle: true,
  format: 'iife',
  write: false,
  minify: true,
  target: 'chrome110',
  loader: { '.glb': 'binary' },
});
const paint = (n) =>
  'url(data:image/png;base64,' +
  readFileSync('../concept/Tiko and the Flying Dodo/' + n + '.png').toString('base64') +
  ')';
// A reload during a build should always see a complete chapter.
mkdirSync('../offline', { recursive: true });
const target = '../offline/tiko.html';
const pending = target + '.' + process.pid + '.tmp';
writeFileSync(
  pending,
  readFileSync('page.html', 'utf8')
    .replace('/*ART*/', () => printStyles().split('/* Storybook materials')[0])
    .replace('var(--village)', () => paint('02 The Impossible Shadow'))
    .replace(
      'var(--port)',
      () => 'url(data:image/webp;base64,' + readFileSync('art/Cover.webp').toString('base64') + ')',
    )
    .replace(
      'var(--harbour)',
      () => 'url(data:image/webp;base64,' + readFileSync('art/HarbourCover.webp').toString('base64') + ')',
    )
    .replace('var(--room)', () => paint("04 Tiko's Workshop"))
    .replace('/*JS*/', () => result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')),
);
renameSync(pending, target);
