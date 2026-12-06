/**
 * Shared security headers for Vercel, Netlify, Apache, and static _headers.
 */
/** Google AdSense: the loader script, the ad iframes, and its reporting requests. */
const ADSENSE_SCRIPT_SRC = [
  'https://*.googlesyndication.com',
  'https://*.adtrafficquality.google',
  'https://*.google.com',
  'https://*.googletagservices.com',
  'https://*.googleadservices.com',
].join(' ');
const ADSENSE_FRAME_SRC = [
  'https://*.googlesyndication.com',
  'https://*.doubleclick.net',
  'https://*.google.com',
  'https://*.adtrafficquality.google',
].join(' ');
const ADSENSE_CONNECT_SRC = [
  'https://*.googlesyndication.com',
  'https://*.doubleclick.net',
  'https://*.google.com',
  'https://*.adtrafficquality.google',
].join(' ');

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  "upgrade-insecure-requests",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://unpkg.com ${ADSENSE_SCRIPT_SRC}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' https://api.mymemory.translated.net https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://unpkg.com blob: ${ADSENSE_CONNECT_SRC}`,
  `frame-src 'self' blob: ${ADSENSE_FRAME_SRC}`,
  "worker-src 'self' blob: https://cdn.jsdelivr.net https://cdnjs.cloudflare.com",
  "child-src 'self' blob:",
  "media-src 'self' blob:",
  "manifest-src 'self'",
].join('; ');

export const CACHE_HEADERS = [
  { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
];

export const SECURITY_HEADERS = [
  { key: 'Content-Security-Policy', value: CONTENT_SECURITY_POLICY },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(self), geolocation=(), payment=(), usb=()',
  },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
];

export const CACHE_PATHS = [
  '/_astro/*',
  '/translator.js',
  '/tool-modes.js',
  '/tool-page.js',
  '/home-locale.js',
  '/sentence-case.js',
  '/speech-input.js',
  '/fonts/*',
];
