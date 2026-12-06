import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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

const PUBLIC_ROUTE_META = {
  '/': {
    title: 'DataVerity — Open-Source Data Quality & Reconciliation',
    description:
      'Profile, validate and reconcile CSV, Excel, JSON and Parquet data locally in your browser with DataVerity, an open-source data quality workbench.',
  },
  '/features': {
    title: 'Features & Capabilities — DataVerity',
    description:
      'Multi-format local ingestion, Welford profiling, 15 rule operators, exact-decimal reconciliation, schema diff, and A4 PDF reports.',
  },
  '/tools': {
    title: 'Workbench Tools — DataVerity',
    description:
      'Data Profiler, Data Quality Rules, Source-to-Target Reconciliation, and Schema Drift tools running locally in Web Workers.',
  },
  '/docs': {
    title: 'Documentation & Usage Guide — DataVerity',
    description:
      'Step-by-step guide to local profiling, null vs. blank semantics, quality score denominators, and the DataVerity CLI.',
  },
  '/privacy': {
    title: 'Privacy Architecture — DataVerity',
    description:
      'Zero server uploads, zero external CDN requests, ephemeral raw data by default, and opt-in OPFS persistence.',
  },
  '/security': {
    title: 'Security Model — DataVerity',
    description:
      'Magic-byte validation, ZIP-bomb guards, ReDoS-safe RE2 regex, OWASP CSV formula injection protection, and strict CSP.',
  },
  '/about': {
    title: 'About DataVerity — Local-First Open-Source Data Quality Platform',
    description:
      'Learn about DataVerity, its local-first engineering principles, technology stack, verification evidence, and creator Datta Sable.',
  },
  '/changelog': {
    title: 'Changelog — DataVerity',
    description: 'Release history and engineering milestones for DataVerity.',
  },
  '/roadmap': {
    title: 'Roadmap — DataVerity',
    description: 'Implemented P0/P1 features and planned roadmap for DataVerity.',
  },
  '/licenses': {
    title: 'Open-Source Licenses — DataVerity',
    description: 'MIT license and production dependency notice for DataVerity.',
  },
  '/blog': {
    title: 'Engineering Blog — Data Quality & Reconciliation | DataVerity',
    description:
      'In-depth 1,500+ word guides on local-first data quality, schema inference, decimal reconciliation, Parquet inspection, and BI data prep.',
    keywords:
      'data quality blog, local-first data profiling, financial reconciliation, schema drift, parquet browser parser, dataverity',
  },
};

const blogMetas = JSON.parse(readFileSync(resolve(process.cwd(), 'src/data/blogMeta.json'), 'utf8'));
for (const post of blogMetas) {
  PUBLIC_ROUTE_META[`/blog/${post.slug}`] = {
    title: post.seoTitle,
    description: post.description,
    keywords: post.keywords.join(', '),
    blogPost: post,
  };
}

const PUBLIC_ROUTES = Object.keys(PUBLIC_ROUTE_META);
const today = new Date().toISOString().slice(0, 10);

// 0. Pre-render initial HTML metadata for all public routes (no JS required)
const baseHtml = readFileSync(resolve(distDir, 'index.html'), 'utf8');

function buildRouteHtml(route, meta) {
  const canonical = `${SITE_ORIGIN}${route}`;
  let jsonLd = '';
  if (route === '/') {
    jsonLd = `\n    <script id="dataverity-jsonld" type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'DataVerity',
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Web Browser, Node.js',
      url: SITE_ORIGIN,
      license: 'https://opensource.org/licenses/MIT',
      description: meta.description,
    })}</script>`;
  } else if (route === '/about') {
    jsonLd = `\n    <script id="dataverity-jsonld" type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      name: meta.title,
      url: canonical,
      description: meta.description,
      mainEntity: {
        '@type': 'Person',
        name: 'Datta Sable',
        jobTitle: 'Independent BI & Automation Consultant',
        image: `${SITE_ORIGIN}/images/datta-sable.webp`,
        url: 'https://dattasable.com/',
        sameAs: [
          'https://github.com/sabledattatray',
          'https://www.linkedin.com/in/dattasable',
        ],
      },
    })}</script>`;
  } else if (route === '/blog') {
    jsonLd = `\n    <script id="dataverity-jsonld" type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: 'DataVerity Engineering Blog',
      url: canonical,
      description: meta.description,
      author: {
        '@type': 'Person',
        name: 'Datta Sable',
        image: `${SITE_ORIGIN}/images/datta-sable.webp`,
        url: 'https://dattasable.com/',
      },
    })}</script>`;
  } else if (meta.blogPost) {
    const post = meta.blogPost;
    jsonLd = `\n    <script id="dataverity-jsonld" type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.description,
      keywords: post.keywords.join(', '),
      datePublished: post.publishedAt,
      dateModified: post.publishedAt,
      wordCount: post.wordCount,
      url: canonical,
      mainEntityOfPage: canonical,
      image: `${SITE_ORIGIN}/og-image.png`,
      author: {
        '@type': 'Person',
        name: 'Datta Sable',
        image: `${SITE_ORIGIN}/images/datta-sable.webp`,
        url: 'https://dattasable.com/',
        sameAs: [
          'https://github.com/sabledattatray',
          'https://www.linkedin.com/in/dattasable',
        ],
      },
      publisher: {
        '@type': 'Organization',
        name: 'DataVerity',
        url: SITE_ORIGIN,
      },
    })}</script>`;
  }

  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${meta.title}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/,
      `<meta name="description" content="${meta.description}" />`
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/,
      `<meta property="og:title" content="${meta.title}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/,
      `<meta property="og:description" content="${meta.description}" />`
    );

  if (meta.blogPost) {
    html = html.replace(
      /<meta\s+property="og:type"\s+content="website"\s*\/>/,
      '<meta property="og:type" content="article" />'
    );
  }

  const keywordsTag = meta.keywords ? `\n    <meta name="keywords" content="${meta.keywords}" />` : '';
  const headInject = `\n    <link rel="canonical" href="${canonical}" />${keywordsTag}\n    <meta property="og:url" content="${canonical}" />${jsonLd}\n  </head>`;
  html = html.replace('</head>', headInject);
  return html;
}

for (const route of PUBLIC_ROUTES) {
  const html = buildRouteHtml(route, PUBLIC_ROUTE_META[route]);
  if (route === '/') {
    writeFileSync(resolve(distDir, 'index.html'), html, 'utf8');
  } else {
    const dir = resolve(distDir, route.slice(1));
    mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, 'index.html'), html, 'utf8');
  }
}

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

// 6. Apache / LiteSpeed host routing, custom 404 & security headers (.htaccess)
const htaccess = `ErrorDocument 404 /404.html

<IfModule mod_mime.c>
  AddType application/wasm .wasm
</IfModule>

<IfModule mod_headers.c>
  Header always set X-Content-Type-Options "nosniff"
  Header always set X-Frame-Options "DENY"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=()"
  Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"
  Header always set Content-Security-Policy "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none';"
  <If "%{REQUEST_URI} =~ m#^/(workspace|datasets)(/|$)#">
    Header always set X-Robots-Tag "noindex, nofollow"
  </If>
  <FilesMatch "\\.(js|css|wasm)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
</IfModule>

<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteRule ^workspace(/.*)?$ /index.html [L]
  RewriteRule ^datasets(/.*)?$ /index.html [L]
</IfModule>
`;
writeFileSync(resolve(distDir, '.htaccess'), htaccess, 'utf8');

console.log(
  `Pre-rendered ${PUBLIC_ROUTES.length} public SEO routes + sitemap.xml, robots.txt, 404.html, build-info.json, _headers, .htaccess`
);
