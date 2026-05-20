/**
 * Preload stylesheets (blocking load) to reduce render delay without CLS from async CSS.
 * Run after astro build: node scripts/async-css.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const ASYNC_LINK =
  '<link rel="preload" as="style" href="$1"><link rel="stylesheet" href="$1">';

function patchHtml(html) {
  return html.replace(
    /<link rel="stylesheet" href="(\/_astro\/[^"]+\.css)">/g,
    ASYNC_LINK
  );
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.html')) {
      const raw = fs.readFileSync(full, 'utf8');
      const next = patchHtml(raw);
      if (next !== raw) fs.writeFileSync(full, next);
    }
  }
}

if (!fs.existsSync(dist)) {
  console.error('dist/ not found — run astro build first');
  process.exit(1);
}

walk(dist);
console.log('Applied CSS preload hints to dist/**/*.html');
