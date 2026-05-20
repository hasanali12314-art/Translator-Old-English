/**
 * Minify copied public JS in dist/ after build.
 * Run after astro build: node scripts/minify-dist-js.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { transformSync } from 'esbuild';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const JS_FILES = ['translator.js', 'tool-modes.js', 'tool-page.js', 'home-locale.js', 'sentence-case.js', 'speech-input.js'];

if (!fs.existsSync(dist)) {
  console.error('dist/ not found — run astro build first');
  process.exit(1);
}

let count = 0;
for (const file of JS_FILES) {
  const filePath = path.join(dist, file);
  if (!fs.existsSync(filePath)) continue;
  const source = fs.readFileSync(filePath, 'utf8');
  const { code } = transformSync(source, { minify: true, target: 'es2020' });
  fs.writeFileSync(filePath, code);
  count++;
}

console.log(`Minified ${count} JS file(s) in dist/`);
