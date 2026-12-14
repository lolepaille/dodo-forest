import { printStyles } from './storybook/print.mjs';
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const base = '../voice-planning/takes-01/';
const lines = JSON.parse(readFileSync(base + 'timing.json')).slice(0, 10);
const files = readdirSync(base)
  .filter((x) => x.endsWith('.mp3'))
  .sort();
lines.forEach((r, i) => {
  if (!files[i].includes(r.Voice)) throw Error(r.Voice);
  r.src = 'data:audio/mpeg;base64,' + readFileSync(base + files[i]).toString('base64');
});
const result = await build({
  absWorkingDir: process.cwd(),
  entryPoints: ['glade.js'],
  write: false,
  bundle: true,
  format: 'iife',
  target: 'chrome110',
  minify: true,
  loader: { '.glb': 'binary', '.png': 'dataurl', '.webp': 'dataurl' },
  define: { LINES: JSON.stringify(lines), QA: String(process.argv.includes('--qa')) },
});
mkdirSync('../offline',{recursive:true});
writeFileSync(
  process.argv.includes('--qa') ? 'test.html' : '../offline/index.html',
  readFileSync('page.html', 'utf8').replace('/*STORYBOOK*/', printStyles).replace('/*GAME*/', () =>
    result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'),
  ),
);
