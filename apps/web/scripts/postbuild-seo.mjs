import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const distDir = resolve(process.cwd(), 'dist');
const ssrDir = resolve(process.cwd(), 'dist-ssr');
const ssrEntryUrl = pathToFileURL(resolve(ssrDir, 'entry-server.js')).href;

const {
  APP_VERSION,
  BLOG_METAS,
  DATAVERITY_CAPABILITIES,
  REPO_URL,
  ROUTE_SEO,
  SITE_ORIGIN,
  buildJsonLd,
  getCanonicalUrl,
  getRouteSeo,
  render,
} = await import(ssrEntryUrl);

const templateHtml = readFileSync(resolve(distDir, 'index.html'), 'utf8');

function escapeHtmlAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

let fullCommit = 'local';
let shortCommit = 'local';
try {
  fullCommit = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
  shortCommit = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
} catch {
  // ignore when git is unavailable
}

function buildPageHtml(route, { isNotFound = false } = {}) {
  const seo = getRouteSeo(route);
  const canonical = isNotFound ? `${SITE_ORIGIN}/404.html` : getCanonicalUrl(route);
  const isBlogPost = route.startsWith('/blog/') && route !== '/blog';
  const jsonLdObj = isNotFound ? null : buildJsonLd(route);
  const jsonLdTag = jsonLdObj
    ? `\n    <script id="dataverity-jsonld" type="application/ld+json">${JSON.stringify(jsonLdObj)}</script>`
    : '';

  let html = templateHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtmlAttr(seo.title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:title" content="${escapeHtmlAttr(seo.title)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:url" content="${escapeHtmlAttr(canonical)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:title" content="${escapeHtmlAttr(seo.title)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  if (isBlogPost) {
    html = html.replace(
      /<meta\s+property="og:type"\s+content="website"\s*\/>/,
      '<meta property="og:type" content="article" />'
    );
  }

  const robotsTag = isNotFound ? '\n    <meta name="robots" content="noindex, nofollow" />' : '';
  const keywordsTag = seo.keywords
    ? `\n    <meta name="keywords" content="${escapeHtmlAttr(seo.keywords)}" />`
    : '';
  const canonicalTag = isNotFound ? '' : `\n    <link rel="canonical" href="${escapeHtmlAttr(canonical)}" />`;

  const headInject = `${robotsTag}${canonicalTag}${keywordsTag}\n    <link rel="alternate" type="text/plain" href="${SITE_ORIGIN}/llms.txt" title="LLMs Summary" />\n    <link rel="alternate" type="text/markdown" href="${SITE_ORIGIN}/index.md" title="Markdown Version" />${jsonLdTag}\n  </head>`;
  html = html.replace('</head>', headInject);

  const ssrMarkup = render(route);
  html = html.replace('<div id="root"></div>', `<div id="root">${ssrMarkup}</div>`);
  return html;
}

// 0. Write clean SPA shell for /workspace and /datasets/* (never flashes homepage SSR HTML)
const spaHtml = templateHtml
  .replace(
    '<title>DataVerity — Open-Source Data Quality &amp; Reconciliation</title>',
    '<title>Local Quality Workbench — DataVerity</title>'
  )
  .replace('</head>', '    <meta name="robots" content="noindex, nofollow" />\n  </head>')
  .replace('<div id="root"></div>', '<div id="root" data-spa-only="true"></div>');
writeFileSync(resolve(distDir, 'spa.html'), spaHtml, 'utf8');

// 1. Pre-render all public routes using real React SSR output
const STATIC_ROUTES = Object.keys(ROUTE_SEO);
const BLOG_ROUTES = BLOG_METAS.map((b) => `/blog/${b.slug}`);
const PUBLIC_ROUTES = [...STATIC_ROUTES, ...BLOG_ROUTES];

for (const route of PUBLIC_ROUTES) {
  const html = buildPageHtml(route);
  if (route === '/') {
    writeFileSync(resolve(distDir, 'index.html'), html, 'utf8');
  } else {
    const outPath = resolve(distDir, `${route.slice(1)}.html`);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, html, 'utf8');
  }
}

// 2. Render 404.html with real React NotFoundPage SSR output
writeFileSync(resolve(distDir, '404.html'), buildPageHtml('/404-not-found', { isNotFound: true }), 'utf8');

// Clean up temporary SSR build directory
rmSync(ssrDir, { recursive: true, force: true });

// 3. sitemap.xml (public routes only, per-page lastmod, canonical URLs without trailing slash)
const sitemapEntries = PUBLIC_ROUTES.map((r) => {
  const seo = getRouteSeo(r);
  const loc = getCanonicalUrl(r);
  const lastmod = seo.lastmod ?? '2026-12-06';
  const priority = r === '/' ? '1.0' : r === '/compare' || r === '/features' || r === '/blog' ? '0.9' : '0.8';
  return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <priority>${priority}</priority>\n  </url>`;
}).join('\n');

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries}
</urlset>
`;
writeFileSync(resolve(distDir, 'sitemap.xml'), sitemap, 'utf8');

// 4. robots.txt (allow crawling /workspace so X-Robots-Tag: noindex, nofollow is processed)
const robots = `User-agent: *
Allow: /

Sitemap: ${SITE_ORIGIN}/sitemap.xml
`;
writeFileSync(resolve(distDir, 'robots.txt'), robots, 'utf8');

// 5. build-info.json (authoritative full semantic version + commit SHAs + engine/formula versions)
const buildInfo = {
  name: 'DataVerity',
  version: DATAVERITY_CAPABILITIES.appVersion,
  engineVersion: DATAVERITY_CAPABILITIES.engineVersion,
  scoringFormulaVersion: DATAVERITY_CAPABILITIES.scoringFormulaVersion,
  commit: fullCommit,
  shortCommit,
  buildTimestamp: new Date().toISOString(),
};
writeFileSync(resolve(distDir, 'build-info.json'), JSON.stringify(buildInfo, null, 2), 'utf8');

// 6. Static host security & WASM MIME headers (_headers)
const headers = `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Link: </llms.txt>; rel="alternate"; type="text/plain", </index.md>; rel="alternate"; type="text/markdown"
  Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none';

/workspace*
  X-Robots-Tag: noindex, nofollow

/datasets*
  X-Robots-Tag: noindex, nofollow

/assets/*.wasm
  Content-Type: application/wasm
  Cache-Control: public, max-age=31536000, immutable

/assets/*.js
  Cache-Control: public, max-age=31536000, immutable
`;
writeFileSync(resolve(distDir, '_headers'), headers, 'utf8');

// 7. Apache / LiteSpeed host routing, trailing-slash canonicalization, custom 404 & security headers (.htaccess)
const htaccess = `DirectorySlash Off
ErrorDocument 404 /404.html

<IfModule mod_mime.c>
  AddType application/wasm .wasm
  AddType text/markdown;charset=utf-8 .md
</IfModule>

<IfModule mod_headers.c>
  Header always set X-Content-Type-Options "nosniff"
  Header always set X-Frame-Options "DENY"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=()"
  Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"
  Header always set Content-Security-Policy "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none';"
  Header always add Link '</llms.txt>; rel="alternate"; type="text/plain", </index.md>; rel="alternate"; type="text/markdown"'
  Header append Vary Accept
  <If "%{REQUEST_URI} =~ m#^/(workspace|datasets)(/|$)#">
    Header always set X-Robots-Tag "noindex, nofollow"
  </If>
  <FilesMatch "\\.(js|css|wasm)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
</IfModule>

<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteCond %{HTTP:Accept} text/markdown [NC]
  RewriteRule ^$ /index.md [L,T=text/markdown;charset=utf-8]

  # Redirect trailing-slash subpaths (e.g. /features/ -> /features) to canonical URL
  RewriteRule ^(.+)/$ /$1 [R=301,L]

  # Route /workspace and /datasets/* to clean SPA shell (no homepage flash)
  RewriteRule ^workspace(/.*)?$ /spa.html [L]
  RewriteRule ^datasets(/.*)?$ /spa.html [L]

  # Serve extensionless pre-rendered HTML files directly with HTTP 200
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME}.html -f
  RewriteRule ^(.+)$ /$1.html [L]
</IfModule>
`;
writeFileSync(resolve(distDir, '.htaccess'), htaccess, 'utf8');

// 8. llms.txt & index.md (synchronized from DATAVERITY_CAPABILITIES)
const formatsList = DATAVERITY_CAPABILITIES.supportedFormats.details
  .map((f) => `${f.label} (${f.notes})`)
  .join('; ');
const operatorsList = DATAVERITY_CAPABILITIES.validationOperators.list.join(', ');
const exportList = DATAVERITY_CAPABILITIES.exportFormats.map((e) => `${e.label} (${e.notes})`).join('; ');
const limitationsList = DATAVERITY_CAPABILITIES.knownLimitations.map((l) => `- ${l}`).join('\n');

const llmsTxt = `# DataVerity

> Independent, local-first, open-source Data Quality, Profiling, Reconciliation, and Schema-Contract Workbench (${APP_VERSION}, ${DATAVERITY_CAPABILITIES.release.license} License).

- Homepage: ${SITE_ORIGIN}/
- Markdown Homepage: ${SITE_ORIGIN}/index.md
- Repository: ${REPO_URL}
- Build Info: ${SITE_ORIGIN}/build-info.json
- Contact: mailto:info@dattasable.com
- Creator: ${DATAVERITY_CAPABILITIES.release.author} (${DATAVERITY_CAPABILITIES.release.authorUrl})

## Supported Workflows & Capabilities
- **Multi-format Local Ingestion (${DATAVERITY_CAPABILITIES.supportedFormats.count} formats):** ${formatsList}.
- **Profiling Modes:** EXACT full scan up to ${DATAVERITY_CAPABILITIES.processingModes.exactThresholdRows.toLocaleString('en-US')} rows; deterministic ${DATAVERITY_CAPABILITIES.processingModes.prng} reservoir sampling (${DATAVERITY_CAPABILITIES.processingModes.reservoirSampleSize.toLocaleString('en-US')} rows) beyond; Welford variance; Non-Null vs. Non-Null & Non-Blank completeness separation.
- **Validation Engine (${DATAVERITY_CAPABILITIES.validationOperators.count} operators):** ${operatorsList}. Uses linear-time re2js regex and N/A zero-denominator scorecard (${DATAVERITY_CAPABILITIES.scoringFormulaVersion}).
- **Exact-Decimal Reconciliation:** decimal.js arithmetic, duplicate/null key pre-checks, 1:1 ambiguity blocking.
- **Schema Contracts & Drift:** Baseline capture, breaking drift classification, impacted rule IDs.
- **Exports & CLI:** ${exportList}; plus @dataverity/cli.

## Privacy Boundaries
- Raw datasets are ingested, profiled, validated, and reconciled locally inside browser Web Workers (or locally in Node.js via @dataverity/cli).
- No raw dataset bytes or row contents are uploaded to any DataVerity server.
- Session state is ephemeral by default; OPFS/IndexedDB persistence is opt-in and user-deletable.

## Observed Synthetic Validation Evidence
- \`RETAIL_ORDERS_CSV\` (12 rows, 8 columns, 96 cells, 3 null cells, 1 whitespace-blank cell) with \`SALES_STARTER_RULE_PACK\`: Non-Null Completeness \`96.88%\`, Non-Null & Non-Blank Completeness \`95.83%\`, Composite Score \`87.96%\`, Release Blocked: \`true\` (1 critical failure, 3 error failures).

## Known Limitations
${limitationsList}

## Official Documentation & Key Pages
- [Features](${SITE_ORIGIN}/features)
- [Compare Alternatives](${SITE_ORIGIN}/compare)
- [Workbench Tools](${SITE_ORIGIN}/tools)
- [Documentation](${SITE_ORIGIN}/docs)
- [Engineering Blog](${SITE_ORIGIN}/blog)
- [Privacy Architecture](${SITE_ORIGIN}/privacy)
- [Security Model](${SITE_ORIGIN}/security)
- [About](${SITE_ORIGIN}/about)
- [Roadmap](${SITE_ORIGIN}/roadmap) · [Changelog](${SITE_ORIGIN}/changelog) · [Licenses](${SITE_ORIGIN}/licenses)
`;
writeFileSync(resolve(distDir, 'llms.txt'), llmsTxt, 'utf8');

const indexMd = `# DataVerity (${APP_VERSION})

> Independent, local-first, open-source Data Quality, Profiling, Reconciliation, and Schema-Contract Workbench (${DATAVERITY_CAPABILITIES.release.license} License).

**Trust your data. Trust your decisions.**

## Capabilities
- **${DATAVERITY_CAPABILITIES.supportedFormats.count} Local Formats:** ${formatsList}.
- **Profiling:** EXACT full scan up to ${DATAVERITY_CAPABILITIES.processingModes.exactThresholdRows.toLocaleString('en-US')} rows; deterministic ${DATAVERITY_CAPABILITIES.processingModes.prng} reservoir sampling beyond; Non-Null vs. Non-Blank completeness separation.
- **${DATAVERITY_CAPABILITIES.validationOperators.count} Validation Operators:** ${operatorsList}.
- **Exact-Decimal Reconciliation:** \`decimal.js\` arithmetic with duplicate/null key pre-checks.
- **Exports:** ${exportList}.

## Privacy & Limitations
- Browser-local Web Worker execution; zero raw dataset uploads.
${limitationsList}

- Launch Workbench: ${SITE_ORIGIN}/workspace
- Documentation: ${SITE_ORIGIN}/docs
- Repository: ${REPO_URL}
`;
writeFileSync(resolve(distDir, 'index.md'), indexMd, 'utf8');

console.log(
  `SSR pre-rendered ${PUBLIC_ROUTES.length} public SEO routes + spa.html, 404.html, sitemap.xml, robots.txt, llms.txt, index.md, build-info.json (${DATAVERITY_CAPABILITIES.appVersion}), _headers, .htaccess`
);
