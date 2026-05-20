/**
 * Writes security headers to public/_headers, vercel.json, netlify.toml, public/.htaccess
 * Run: node scripts/sync-security-headers.mjs (also runs on npm run build)
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  CONTENT_SECURITY_POLICY,
  SECURITY_HEADERS,
  CACHE_HEADERS,
  CACHE_PATHS,
} from '../config/security-headers.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

function headerLines(headers) {
  return headers.map(({ key, value }) => `  ${key}: ${value}`);
}

function writeNetlifyHeaders() {
  const lines = ['# Auto-generated — node scripts/sync-security-headers.mjs', '/*'];
  lines.push(...headerLines(SECURITY_HEADERS));
  for (const pattern of CACHE_PATHS) {
    lines.push('', pattern);
    lines.push(...headerLines(CACHE_HEADERS));
  }
  fs.writeFileSync(path.join(root, 'public/_headers'), lines.join('\n') + '\n');
}

function vercelSource(pattern) {
  if (pattern === '/_astro/*') return '/_astro/(.*)';
  if (pattern === '/fonts/*') return '/fonts/(.*)';
  return pattern;
}

function writeVercelJson() {
  const vercelPath = path.join(root, 'vercel.json');
  const vercel = JSON.parse(fs.readFileSync(vercelPath, 'utf8'));
  const securityHeaderList = SECURITY_HEADERS.map(({ key, value }) => ({ key, value }));
  const cacheHeaderList = CACHE_HEADERS.map(({ key, value }) => ({ key, value }));
  vercel.headers = [
    { source: '/(.*)', headers: securityHeaderList },
    ...CACHE_PATHS.map((pattern) => ({
      source: vercelSource(pattern),
      headers: cacheHeaderList,
    })),
  ];
  fs.writeFileSync(vercelPath, JSON.stringify(vercel, null, 2) + '\n');
}

function writeNetlifyToml() {
  const tomlPath = path.join(root, 'netlify.toml');
  let toml = fs.readFileSync(tomlPath, 'utf8');
  const base = toml.includes('[[headers]]')
    ? toml.split('[[headers]]')[0].trimEnd()
    : toml.trimEnd();

  const esc = (v) => v.replace(/"/g, '\\"');
  const securityBlock = [
    '[[headers]]',
    '  for = "/*"',
    ...SECURITY_HEADERS.map(({ key, value }) => `  ${key} = "${esc(value)}"`),
  ].join('\n');

  const cacheBlocks = CACHE_PATHS.map((pattern) => [
    '[[headers]]',
    `  for = "${pattern}"`,
    ...CACHE_HEADERS.map(({ key, value }) => `  ${key} = "${esc(value)}"`),
  ].join('\n'));

  fs.writeFileSync(tomlPath, `${base}\n\n${securityBlock}\n\n${cacheBlocks.join('\n\n')}\n`);
}

function writeHtaccess() {
  const htPath = path.join(root, 'public/.htaccess');
  let ht = fs.readFileSync(htPath, 'utf8');
  const marker = '# Security headers (auto-generated)';
  const headerBlock = [
    marker,
    '<IfModule mod_headers.c>',
    ...SECURITY_HEADERS.map(
      ({ key, value }) => `  Header always set ${key} "${value.replace(/"/g, '\\"')}"`
    ),
    ...CACHE_PATHS.flatMap((pattern) => {
      const apachePattern = pattern.replace('*', '.*');
      return [
        `  <FilesMatch "${apachePattern.replace(/^\//, '')}">`,
        ...CACHE_HEADERS.map(
          ({ key, value }) => `    Header set ${key} "${value.replace(/"/g, '\\"')}"`
        ),
        '  </FilesMatch>',
      ];
    }),
    '</IfModule>',
    '',
  ].join('\n');

  if (ht.includes(marker)) {
    ht = ht.replace(
      /# Security headers \(auto-generated\)[\s\S]*?<\/IfModule>\n\n?/,
      headerBlock
    );
  } else {
    ht = headerBlock + ht;
  }
  fs.writeFileSync(htPath, ht);
}

writeNetlifyHeaders();
writeVercelJson();
writeNetlifyToml();
writeHtaccess();
console.log('Synced security headers (CSP + HSTS + …) to _headers, vercel.json, netlify.toml, .htaccess');
