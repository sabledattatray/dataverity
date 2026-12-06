import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const distDir = resolve(process.cwd(), 'dist');
const pkg = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8'));

let commit = 'unknown';
try {
  commit = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
} catch {
  // ignore if git unavailable
}

const SITE_ORIGIN = 'https://dataverity.dattasable.com';
const PUBLIC_ROUTES = [
  '/',
  '/features',
  '/tools',
  '/docs',
  '/privacy',
  '/security',
  '/about',
  '/changelog',
  '/roadmap',
  '/licenses',
];
const today = new Date().toISOString().slice(0, 10);

// 1. sitemap.xml (public routes only; excludes /workspace and /datasets)
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PUBLIC_ROUTES.map(
  (r) => `  <url>
    <loc>${SITE_ORIGIN}${r}</loc>
    <lastmod>${today}</lastmod>
  </url>`
).join('\n')}
</urlset>
`;
writeFileSync(resolve(distDir, 'sitemap.xml'), sitemap, 'utf8');

// 2. robots.txt
const robots = `User-agent: *
Allow: /
Disallow: /workspace
Disallow: /datasets

Sitemap: ${SITE_ORIGIN}/sitemap.xml
`;
writeFileSync(resolve(distDir, 'robots.txt'), robots, 'utf8');

// 3. Real 404.html
const html404 = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex" />
  <title>404 — Page Not Found | DataVerity</title>
  <style>body{font-family:system-ui,sans-serif;max-width:640px;margin:4rem auto;padding:0 1rem;color:#0f172a}</style>
</head>
<body>
  <main>
    <h1>404 — Page Not Found</h1>
    <p>The requested DataVerity page does not exist.</p>
    <p><a href="/">Return to DataVerity home</a></p>
  </main>
</body>
</html>
`;
writeFileSync(resolve(distDir, '404.html'), html404, 'utf8');

// 4. build-info.json
const buildInfo = {
  name: 'DataVerity',
  version: pkg.version ?? '0.1.0',
  commit,
  buildTimestamp: new Date().toISOString(),
  engineVersion: '0.1.0',
};
writeFileSync(resolve(distDir, 'build-info.json'), JSON.stringify(buildInfo, null, 2), 'utf8');

// 5. Static host security & WASM MIME headers (_headers)
const headers = `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none';

/assets/*.wasm
  Content-Type: application/wasm
  Cache-Control: public, max-age=31536000, immutable

/assets/*.js
  Cache-Control: public, max-age=31536000, immutable
`;
writeFileSync(resolve(distDir, '_headers'), headers, 'utf8');

console.log('Generated dist/sitemap.xml, robots.txt, 404.html, build-info.json, _headers');
