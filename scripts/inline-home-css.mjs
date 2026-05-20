/**
 * Inline the main stylesheet into dist/index.html only (homepage).
 * Removes render-blocking CSS round-trip on the main landing page for desktop PSI.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { transformSync } from 'esbuild';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const htmlPath = path.join(root, 'dist', 'index.html');

if (!fs.existsSync(htmlPath)) {
  console.error('dist/index.html not found');
  process.exit(1);
}

let html = fs.readFileSync(htmlPath, 'utf8');

const linkRe =
  /<link rel="preload" as="style" href="(\/_astro\/[^"]+\.css)">\s*<link rel="stylesheet" href="\1">|<link rel="stylesheet" href="(\/_astro\/[^"]+\.css)">/;
const match = html.match(linkRe);
const cssHref = match?.[1] || match?.[2];

if (!cssHref) {
  console.log('Homepage: no external stylesheet to inline (already inlined or missing)');
  process.exit(0);
}

const cssPath = path.join(root, 'dist', cssHref.replace(/^\//, ''));
const raw = fs.readFileSync(cssPath, 'utf8');
const { code: minified } = transformSync(raw, {
  loader: 'css',
  minify: true,
  target: 'es2020',
});

const styleTag = `<style>${minified}</style>`;
html = html.replace(linkRe, styleTag);
fs.writeFileSync(htmlPath, html);

console.log(`Inlined ${cssHref} (${raw.length} → ${minified.length} bytes) into dist/index.html`);
