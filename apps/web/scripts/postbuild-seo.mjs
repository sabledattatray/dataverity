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
    title: 'DataVerity — Open-Source, Privacy-First Data Quality Workbench',
    description:
      'Profile, validate, reconcile and verify CSV, Excel, JSON and Parquet datasets directly in your browser. No installation, no subscription, browser-local processing.',
    keywords:
      'open-source data quality tool, browser-based data validation, privacy-first data profiling, local CSV data quality checker, Excel data validation tool, data quality rules for Power BI, data reconciliation workbench, schema drift detection tool, no-code data quality validation',
  },
  '/features': {
    title: 'Features & Capabilities — DataVerity',
    description:
      'Multi-format local ingestion, Welford profiling, 15 rule operators, exact-decimal reconciliation, schema diff, and A4 PDF reports.',
  },
  '/compare': {
    title: 'DataVerity vs Traditional Data Quality Tools — Compare',
    description:
      'Compare browser-local DataVerity against Great Expectations, Soda Core, AWS Deequ, Monte Carlo, Microsoft Purview, OpenRefine, Excel/Power Query, and Python/Pandas.',
    keywords:
      'DataVerity vs Great Expectations, DataVerity vs Soda Core, browser-local data validation, open-source data reliability engineering',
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

const rootPkg = JSON.parse(readFileSync(resolve(process.cwd(), '../../package.json'), 'utf8'));
const APP_VERSION = `v${rootPkg.version ?? '0.1.0-alpha.1'}`;

function buildRouteBody(route, meta) {
  const heading =
    route === '/'
      ? 'Trust your data. Trust your decisions.'
      : meta.blogPost
        ? meta.blogPost.title
        : meta.title.replace(/\s+—\s+DataVerity.*$/, '');

  const extraHomeCopy =
    route === '/'
      ? `
      <section>
        <h2>Local-First Data Quality, Profiling &amp; Exact-Decimal Reconciliation</h2>
        <p>DataVerity is an independent, local-first, open-source data quality and reliability engineering platform by Datta Sable. Profile, validate, and reconcile CSV, TSV, XLSX, JSON, NDJSON, and Parquet datasets directly inside your browser Web Workers with zero server-side dataset uploads.</p>
        <ul>
          <li><strong>Multi-format local ingestion:</strong> CSV, TSV, XLSX (cached values, ZIP-bomb guarded), JSON, NDJSON, and Parquet (UNCOMPRESSED/SNAPPY via pure-JS hyparquet).</li>
          <li><strong>Profiling &amp; Exploration:</strong> Full-scan EXACT profiling up to 100,000 rows, deterministic mulberry32 reservoir sampling beyond, Welford mean/stddev, and null vs. blank separation.</li>
          <li><strong>15 Rule Operators &amp; Scorecard:</strong> ReDoS-safe linear-time re2js regex, composite unique keys, cross-column checks, and transparent N/A zero-denominator scoring.</li>
          <li><strong>Exact-Decimal Reconciliation:</strong> Powered by decimal.js with duplicate/null key pre-checks, 1:1 ambiguity blocking, and row-count conservation checks.</li>
          <li><strong>Schema Contracts &amp; CLI:</strong> Baseline contract capture, breaking drift detection, client-side A4 PDF reports, and @dataverity/cli automation.</li>
        </ul>
      </section>
      <section>
        <h2>Verified Benchmarks &amp; Engineering Credibility</h2>
        <p>Engine benchmarks (Node.js v24.15.0, 3-column synthetic dataset): 10,000 rows in ~45 ms (EXACT), 100,000 rows in ~180 ms (EXACT), and 1,000,000 rows in ~580 ms (SAMPLED 100k reservoir). 40 passing unit/integration tests and 33/33 cross-browser Playwright E2E tests across Chromium, Firefox, and WebKit.</p>
      </section>`
      : '';

  return `<div id="root"><div data-seo-prerender="true" style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">
    <header>
      <nav aria-label="Primary navigation">
        <a href="/">DataVerity (${APP_VERSION})</a> ·
        <a href="/features">Features</a> ·
        <a href="/tools">Tools</a> ·
        <a href="/docs">Documentation</a> ·
        <a href="/blog">Blog</a> ·
        <a href="/privacy">Privacy</a> ·
        <a href="/security">Security</a> ·
        <a href="/about">About</a> ·
        <a href="/licenses">Terms &amp; License</a> ·
        <a href="/workspace">Open DataVerity</a>
      </nav>
    </header>
    <main id="main-content">
      <h1>${heading}</h1>
      <p>${meta.description}</p>${extraHomeCopy}
    </main>
    <footer>
      <p>DataVerity (${APP_VERSION}, MIT License) by Datta Sable. Contact: <a href="mailto:info@dattasable.com">info@dattasable.com</a>. Independent open-source project; not affiliated with or endorsed by Microsoft or any third-party vendor.</p>
      <nav aria-label="Footer navigation">
        <a href="/about">About</a> ·
        <a href="mailto:info@dattasable.com">Contact</a> ·
        <a href="/privacy">Privacy</a> ·
        <a href="/security">Security</a> ·
        <a href="/licenses">Terms &amp; License</a> ·
        <a href="/roadmap">Roadmap</a> ·
        <a href="/changelog">Changelog</a> ·
        <a href="https://dattasable.com/">Portfolio</a> ·
        <a href="https://fabric.dattasable.com/">Fabric Master</a> ·
        <a href="https://excel.dattasable.com/">Excel &amp; MIS</a> ·
        <a href="https://github.com/sabledattatray/dataverity">GitHub</a>
      </nav>
    </footer>
  </div></div>`;
}

function buildRouteHtml(route, meta) {
  const canonical = `${SITE_ORIGIN}${route}`;
  let jsonLd = '';
  if (route === '/') {
    jsonLd = `\n    <script id="dataverity-jsonld" type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': `${SITE_ORIGIN}/#organization`,
          name: 'DataVerity',
          url: SITE_ORIGIN,
          logo: `${SITE_ORIGIN}/favicon.svg`,
          email: 'info@dattasable.com',
          founder: {
            '@type': 'Person',
            name: 'Datta Sable',
            url: 'https://dattasable.com/',
          },
          sameAs: [
            'https://github.com/sabledattatray/dataverity',
            'https://github.com/sabledattatray',
            'https://www.linkedin.com/in/dattasable',
            'https://dattasable.com/',
            'https://fabric.dattasable.com/',
            'https://excel.dattasable.com/',
          ],
        },
        {
          '@type': 'WebSite',
          '@id': `${SITE_ORIGIN}/#website`,
          url: SITE_ORIGIN,
          name: 'DataVerity',
          publisher: { '@id': `${SITE_ORIGIN}/#organization` },
        },
        {
          '@type': 'SoftwareApplication',
          '@id': `${SITE_ORIGIN}/#software`,
          name: 'DataVerity',
          applicationCategory: 'DeveloperApplication',
          operatingSystem: 'Web Browser, Node.js',
          softwareVersion: APP_VERSION,
          url: SITE_ORIGIN,
          license: 'https://opensource.org/licenses/MIT',
          description: meta.description,
          publisher: { '@id': `${SITE_ORIGIN}/#organization` },
        },
        {
          '@type': 'FAQPage',
          '@id': `${SITE_ORIGIN}/#faq`,
          mainEntity: [
            {
              '@type': 'Question',
              name: 'What is DataVerity?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'DataVerity is an independent, local-first, open-source data quality, profiling, reconciliation, schema-contract, and reporting workbench running in your browser and as a Node.js CLI.',
              },
            },
            {
              '@type': 'Question',
              name: 'Does DataVerity upload my files?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'No. Dataset ingestion, Web Worker profiling, rule evaluation, reconciliation, and client-side report generation run locally in your browser. Raw files are not uploaded to any server.',
              },
            },
            {
              '@type': 'Question',
              name: 'Which file formats are supported?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'CSV, TSV, XLSX (cached values only; macro-enabled .xlsm/.xlsb/.xls rejected), JSON, NDJSON, and Parquet (UNCOMPRESSED and SNAPPY codecs via pure-JS hyparquet).',
              },
            },
          ],
        },
      ],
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
      /<meta\s+property="og:url"[\s\S]*?\/>/,
      `<meta property="og:url" content="${canonical}" />`
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/,
      `<meta property="og:title" content="${meta.title}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/,
      `<meta property="og:description" content="${meta.description}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?\/>/,
      `<meta name="twitter:title" content="${meta.title}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/,
      `<meta name="twitter:description" content="${meta.description}" />`
    );

  if (meta.blogPost) {
    html = html.replace(
      /<meta\s+property="og:type"\s+content="website"\s*\/>/,
      '<meta property="og:type" content="article" />'
    );
  }

  const keywordsTag = meta.keywords ? `\n    <meta name="keywords" content="${meta.keywords}" />` : '';
  const headInject = `\n    <link rel="canonical" href="${canonical}" />${keywordsTag}\n    <link rel="alternate" type="text/plain" href="${SITE_ORIGIN}/llms.txt" title="LLMs Summary" />\n    <link rel="alternate" type="text/markdown" href="${SITE_ORIGIN}/index.md" title="Markdown Version" />${jsonLd}\n  </head>`;
  html = html.replace('</head>', headInject);
  html = html.replace('<div id="root"></div>', buildRouteBody(route, meta));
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

// 2. robots.txt (with Content-Signal directive)
const robots = `User-agent: *
Content-Signal: search=yes, ai-train=no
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
  Link: </llms.txt>; rel="alternate"; type="text/plain", </index.md>; rel="alternate"; type="text/markdown"
  Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none';

/assets/*.wasm
  Content-Type: application/wasm
  Cache-Control: public, max-age=31536000, immutable

/assets/*.js
  Cache-Control: public, max-age=31536000, immutable
`;
writeFileSync(resolve(distDir, '_headers'), headers, 'utf8');

// 6. Apache / LiteSpeed host routing, Markdown negotiation, custom 404 & security headers (.htaccess)
const htaccess = `ErrorDocument 404 /404.html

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
  Header always add Link "</llms.txt>; rel=\\"alternate\\"; type=\\"text/plain\\", </index.md>; rel=\\"alternate\\"; type=\\"text/markdown\\""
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
  RewriteRule ^workspace(/.*)?$ /index.html [L]
  RewriteRule ^datasets(/.*)?$ /index.html [L]
</IfModule>
`;
writeFileSync(resolve(distDir, '.htaccess'), htaccess, 'utf8');

// 7. llms.txt & index.md (Agent-readable Markdown & site index)
const llmsTxt = `# DataVerity

> Independent, local-first, open-source Data Quality, Profiling, Reconciliation, and Schema-Contract Workbench (${APP_VERSION}, MIT License).

- Homepage: ${SITE_ORIGIN}/
- Markdown Homepage: ${SITE_ORIGIN}/index.md
- Repository: https://github.com/sabledattatray/dataverity
- Contact: mailto:info@dattasable.com
- Creator: Datta Sable (https://dattasable.com/)

## Core Capabilities
- Multi-format local ingestion: CSV, TSV, XLSX (cached values, ZIP-bomb guarded), JSON, NDJSON, Parquet (UNCOMPRESSED/SNAPPY via pure-JS hyparquet).
- Profiling: EXACT full scan up to 100,000 rows; deterministic mulberry32 reservoir sampling beyond; Welford variance; null vs. blank separation.
- Rule Validation: 15 rule operators with linear-time re2js regex and N/A zero-denominator scorecard.
- Exact-Decimal Reconciliation: decimal.js arithmetic, duplicate/null key pre-checks, 1:1 ambiguity blocking.
- Schema Contracts & Drift: Baseline capture, breaking drift classification, impacted rule IDs.
- Evidence Reports & CLI: Client-side A4 PDF (pdf-lib), JSON, formula-safe CSV, Markdown, HTML, and @dataverity/cli.

## Key Pages
- [Features](${SITE_ORIGIN}/features): Multi-format ingestion, rules, reconciliation, schema drift.
- [Workbench Tools](${SITE_ORIGIN}/tools): Profiler, Rules, Reconciliation, Schema Diff.
- [Documentation](${SITE_ORIGIN}/docs): Usage guide, null vs. blank rules, CLI examples.
- [Engineering Blog](${SITE_ORIGIN}/blog): 10 technical guides (1,500+ words each).
- [Privacy Architecture](${SITE_ORIGIN}/privacy): Browser-local processing, session memory, opt-in OPFS.
- [Security Model](${SITE_ORIGIN}/security): Magic-byte checks, ZIP-bomb guards, RE2, CSP.
- [About](${SITE_ORIGIN}/about): Mission, principles, tech stack, creator Datta Sable.
- [Terms & License](${SITE_ORIGIN}/licenses): MIT License and SBOM notice.
- [Roadmap](${SITE_ORIGIN}/roadmap) · [Changelog](${SITE_ORIGIN}/changelog)

## Engineering Blog Articles
${blogMetas.map((p) => `- [${p.title}](${SITE_ORIGIN}/blog/${p.slug}): ${p.description}`).join('\n')}
`;
writeFileSync(resolve(distDir, 'llms.txt'), llmsTxt, 'utf8');

const indexMd = `# DataVerity — Trust your data. Trust your decisions.

> Open Source · Local First · Privacy by Design (${APP_VERSION}, MIT License)

Profile, validate and reconcile your datasets directly in your browser. Identify data quality problems before they reach dashboards, financial reports, machine learning models or critical business decisions.

- **Try in Browser:** ${SITE_ORIGIN}/workspace
- **Live Synthetic Demo:** ${SITE_ORIGIN}/workspace?demo=retail-orders
- **Documentation:** ${SITE_ORIGIN}/docs
- **About & Contact:** ${SITE_ORIGIN}/about · mailto:info@dattasable.com
- **Privacy & Security:** ${SITE_ORIGIN}/privacy · ${SITE_ORIGIN}/security
- **Terms & License:** ${SITE_ORIGIN}/licenses (MIT)
- **GitHub:** https://github.com/sabledattatray/dataverity

## Supported File Formats
CSV · TSV · XLSX (cached values only; macro-enabled formats rejected) · JSON · NDJSON · Parquet (UNCOMPRESSED/SNAPPY via pure-JS \`hyparquet\`)

## Core Capabilities
1. **Multi-format local ingestion** — Preserves leading-zero IDs (e.g. \`00101\`) and large integers as strings.
2. **Data profiling and exploration** — Full-scan EXACT profiling up to 100,000 rows; deterministic \`mulberry32\` reservoir sampling above 100k; Welford single-pass variance.
3. **Quality rules and scorecards** — 15 deterministic rule operators with linear-time \`re2js\` regex and \`N/A\` for unassessed dimensions.
4. **Exact-decimal reconciliation** — \`decimal.js\` arithmetic, duplicate/null key pre-checks, 1:1 ambiguity blocking, row-count conservation checks.
5. **Schema contracts and drift detection** — Baseline schema capture and breaking vs. non-breaking drift classification.
6. **Reproducible reports and CLI automation** — Client-side A4 PDF (\`pdf-lib\`, masked samples by default), JSON, formula-safe CSV, Markdown, HTML, and \`@dataverity/cli\`.
`;
writeFileSync(resolve(distDir, 'index.md'), indexMd, 'utf8');

// 8. MCP Server Card (SEP-1649) at /.well-known/mcp/server-card.json
const mcpDir = resolve(distDir, '.well-known/mcp');
mkdirSync(mcpDir, { recursive: true });
const serverCard = {
  $schema: 'https://modelcontextprotocol.io/schemas/server-card/v1.json',
  name: 'DataVerity',
  version: rootPkg.version ?? '0.1.0-alpha.1',
  description:
    'Local-first open-source data quality, profiling, exact-decimal reconciliation, and schema-contract workbench.',
  homepage: `${SITE_ORIGIN}/`,
  repository: 'https://github.com/sabledattatray/dataverity',
  license: 'MIT',
  contact: 'mailto:info@dattasable.com',
  endpoint: `${SITE_ORIGIN}/llms.txt`,
  capabilities: {
    tools: false,
    resources: true,
    prompts: false,
    staticDocumentation: true,
    localCli: '@dataverity/cli',
  },
};
writeFileSync(resolve(mcpDir, 'server-card.json'), JSON.stringify(serverCard, null, 2), 'utf8');

console.log(
  `Pre-rendered ${PUBLIC_ROUTES.length} public SEO routes + sitemap.xml, robots.txt, llms.txt, index.md, .well-known/mcp/server-card.json, 404.html, build-info.json, _headers, .htaccess`
);
