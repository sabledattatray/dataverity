import { DATAVERITY_CAPABILITIES } from '@dataverity/contracts';
import blogMetaJson from '../data/blogMeta.json';
import type { BlogArticleMeta } from '../data/blogTypes.js';

export const SITE_ORIGIN = DATAVERITY_CAPABILITIES.release.website;
export const REPO_URL = DATAVERITY_CAPABILITIES.release.repository;
export const APP_VERSION = DATAVERITY_CAPABILITIES.release.version;
export const BLOG_METAS = blogMetaJson as BlogArticleMeta[];

export interface RouteSeoEntry {
  title: string;
  description: string;
  keywords?: string;
  breadcrumbName: string;
  lastmod?: string;
}

const OP_COUNT = DATAVERITY_CAPABILITIES.validationOperators.count;
const FORMAT_COUNT = DATAVERITY_CAPABILITIES.supportedFormats.count;

export const ROUTE_SEO: Record<string, RouteSeoEntry> = {
  '/': {
    title: 'DataVerity — Open-Source, Privacy-First Data Quality Workbench',
    description:
      'Profile, validate, reconcile and verify CSV, Excel, JSON and Parquet datasets directly in your browser. No installation, no subscription, browser-local processing.',
    keywords:
      'open-source data quality tool, browser-based data validation, privacy-first data profiling, local CSV data quality checker, Excel data validation tool, data quality rules for Power BI, data reconciliation workbench, schema drift detection tool, no-code data quality validation',
    breadcrumbName: 'Home',
    lastmod: '2026-12-06',
  },
  '/features': {
    title: 'Features & Capabilities — DataVerity',
    description: `Multi-format local ingestion (${FORMAT_COUNT} formats), Welford profiling, ${OP_COUNT} rule operators, exact-decimal reconciliation, schema diff, and A4 PDF reports.`,
    breadcrumbName: 'Features',
    lastmod: '2026-12-06',
  },
  '/intelligent-rule-discovery': {
    title: 'Intelligent Rule Discovery — DataVerity',
    description:
      'Analyze dataset characteristics and discover explainable validation rules locally in your browser with zero external AI services.',
    breadcrumbName: 'Intelligent Rule Discovery',
    lastmod: '2026-12-06',
  },
  '/industry-rule-packs': {
    title: 'Industry Rule Packs & Smart Column Mapping — DataVerity',
    description:
      'Reusable data quality templates for Banking, Logistics, E-commerce, HR, Finance, and Power BI/MIS with smart column mapping in your browser.',
    breadcrumbName: 'Industry Rule Packs',
    lastmod: '2026-12-06',
  },
  '/compare': {
    title: 'Compare DataVerity vs Great Expectations, Soda, Pandera & Power Query',
    description:
      'Compare DataVerity against Great Expectations, Soda Core, Pandera, dbt tests, Power Query, Deequ, and OpenRefine across privacy, setup, reconciliation, and reporting.',
    keywords:
      'DataVerity vs Great Expectations, DataVerity vs Soda Core, DataVerity vs Power Query, browser-local data quality comparison, open-source data validation comparison',
    breadcrumbName: 'Compare',
    lastmod: '2026-12-06',
  },
  '/tools': {
    title: 'Workbench Tools — DataVerity',
    description:
      'Data Profiler, Data Quality Rules, Source-to-Target Reconciliation, and Schema Drift tools running locally in Web Workers.',
    breadcrumbName: 'Tools',
    lastmod: '2026-12-06',
  },
  '/docs': {
    title: 'Documentation & Usage Guide — DataVerity',
    description:
      'Step-by-step guide to local profiling, null vs. blank semantics, quality score denominators, and the DataVerity CLI.',
    breadcrumbName: 'Documentation',
    lastmod: '2026-12-06',
  },
  '/privacy': {
    title: 'Privacy Architecture — DataVerity',
    description:
      'Zero raw dataset server uploads, zero external CDN requests, ephemeral session memory by default, and opt-in OPFS persistence.',
    breadcrumbName: 'Privacy',
    lastmod: '2026-12-06',
  },
  '/security': {
    title: 'Security Model — DataVerity',
    description:
      'Magic-byte validation, ZIP-bomb guards, ReDoS-safe RE2 regex, OWASP CSV formula injection protection, and strict CSP.',
    breadcrumbName: 'Security',
    lastmod: '2026-12-06',
  },
  '/about': {
    title: 'About DataVerity — Local-First Open-Source Data Quality Platform',
    description:
      'Learn about DataVerity, its local-first engineering principles, technology stack, verification evidence, and creator Datta Sable.',
    breadcrumbName: 'About',
    lastmod: '2026-12-06',
  },
  '/changelog': {
    title: 'Changelog — DataVerity',
    description: 'Release history and engineering milestones for DataVerity.',
    breadcrumbName: 'Changelog',
    lastmod: '2026-12-06',
  },
  '/roadmap': {
    title: 'Roadmap — DataVerity',
    description: 'Implemented capabilities and planned milestones for DataVerity.',
    breadcrumbName: 'Roadmap',
    lastmod: '2026-12-06',
  },
  '/licenses': {
    title: 'Open-Source Licenses — DataVerity',
    description: 'MIT license and production dependency notice for DataVerity.',
    breadcrumbName: 'Licenses',
    lastmod: '2026-12-06',
  },
  '/blog': {
    title: 'Engineering Blog — Data Quality & Reconciliation | DataVerity',
    description:
      'In-depth guides on local-first data quality, schema inference, decimal reconciliation, Parquet inspection, and BI data prep.',
    keywords:
      'data quality blog, local-first data profiling, financial reconciliation, schema drift, parquet browser parser, dataverity',
    breadcrumbName: 'Blog',
    lastmod: '2026-12-06',
  },
};

export function normalizePath(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed || '/';
}

export function getCanonicalUrl(pathname: string): string {
  const norm = normalizePath(pathname);
  return norm === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${norm}`;
}

export function getBlogPostMeta(pathname: string): BlogArticleMeta | undefined {
  const norm = normalizePath(pathname);
  if (!norm.startsWith('/blog/')) return undefined;
  return BLOG_METAS.find((b) => `/blog/${b.slug}` === norm);
}

export function getRouteSeo(pathname: string): RouteSeoEntry {
  const norm = normalizePath(pathname);
  const blogPost = getBlogPostMeta(norm);
  if (blogPost) {
    return {
      title: blogPost.seoTitle,
      description: blogPost.description,
      keywords: blogPost.keywords.join(', '),
      breadcrumbName: blogPost.title,
      lastmod: blogPost.publishedAt,
    };
  }
  return (
    ROUTE_SEO[norm] ?? {
      title: 'Page Not Found — DataVerity',
      description: 'The requested DataVerity page could not be found.',
      breadcrumbName: 'Not Found',
    }
  );
}

const PERSON_DATTA_SABLE = {
  '@type': 'Person',
  '@id': `${SITE_ORIGIN}/#person-datta-sable`,
  name: 'Datta Sable',
  url: 'https://dattasable.com/',
  sameAs: ['https://github.com/sabledattatray', 'https://www.linkedin.com/in/dattasable'],
};

const ORGANIZATION_DATAVERITY = {
  '@type': 'Organization',
  '@id': `${SITE_ORIGIN}/#organization`,
  name: 'DataVerity',
  url: SITE_ORIGIN,
  logo: `${SITE_ORIGIN}/favicon.svg`,
  email: 'info@dattasable.com',
  founder: { '@id': `${SITE_ORIGIN}/#person-datta-sable` },
  sameAs: [REPO_URL],
};

function buildBreadcrumbList(pathname: string) {
  const norm = normalizePath(pathname);
  if (norm === '/') return null;

  const items: Array<{ '@type': string; position: number; name: string; item: string }> = [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
  ];

  const blogPost = getBlogPostMeta(norm);
  if (blogPost) {
    items.push({ '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_ORIGIN}/blog` });
    items.push({
      '@type': 'ListItem',
      position: 3,
      name: blogPost.title,
      item: getCanonicalUrl(norm),
    });
  } else {
    const entry = ROUTE_SEO[norm];
    if (!entry) return null;
    items.push({
      '@type': 'ListItem',
      position: 2,
      name: entry.breadcrumbName,
      item: getCanonicalUrl(norm),
    });
  }

  return {
    '@type': 'BreadcrumbList',
    '@id': `${getCanonicalUrl(norm)}#breadcrumb`,
    itemListElement: items,
  };
}

export function buildJsonLd(pathname: string): Record<string, unknown> | null {
  const norm = normalizePath(pathname);
  const seo = getRouteSeo(norm);
  const blogPost = getBlogPostMeta(norm);

  if (norm === '/') {
    return {
      '@context': 'https://schema.org',
      '@graph': [
        PERSON_DATTA_SABLE,
        ORGANIZATION_DATAVERITY,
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
          description: seo.description,
          author: { '@id': `${SITE_ORIGIN}/#person-datta-sable` },
          publisher: { '@id': `${SITE_ORIGIN}/#organization` },
          relatedLink: ['https://fabric.dattasable.com/', 'https://excel.dattasable.com/'],
        },
        {
          '@type': 'FAQPage',
          '@id': `${SITE_ORIGIN}/#faq`,
          mainEntity: [
            {
              '@type': 'Question',
              name: 'Does DataVerity upload my datasets to any server?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'No. Dataset ingestion, profiling, rule validation, decimal reconciliation, and PDF/HTML/JSON report generation execute locally in your browser Web Workers.',
              },
            },
            {
              '@type': 'Question',
              name: 'What happens with datasets over 100,000 rows?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Auto mode switches profiling to a deterministic 100,000-row Mulberry32 reservoir sample while rule validation continues supporting exact full-dataset evaluation, and reports label EXACT vs. SAMPLED scope.',
              },
            },
            {
              '@type': 'Question',
              name: 'How are empty cells, whitespace, and nulls handled?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'DataVerity separates null values from whitespace-only blank values and exposes both Non-Null Completeness and Non-Null & Non-Blank Completeness alongside explicit per-rule null policies.',
              },
            },
            {
              '@type': 'Question',
              name: 'Is DataVerity free and open-source?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: `Yes. DataVerity (${APP_VERSION}) is MIT-licensed open-source software with no subscription, no sign-up, and no installation required.`,
              },
            },
          ],
        },
      ],
    };
  }

  const graph: Array<Record<string, unknown>> = [];
  const breadcrumb = buildBreadcrumbList(norm);
  if (breadcrumb) graph.push(breadcrumb);

  if (norm === '/about') {
    graph.push(PERSON_DATTA_SABLE, ORGANIZATION_DATAVERITY);
  } else if (norm === '/blog') {
    graph.push({
      '@type': 'Blog',
      '@id': `${SITE_ORIGIN}/blog#blog`,
      name: 'DataVerity Engineering Blog',
      description: seo.description,
      url: `${SITE_ORIGIN}/blog`,
      author: PERSON_DATTA_SABLE,
    });
  } else if (blogPost) {
    graph.push({
      '@type': 'BlogPosting',
      '@id': `${getCanonicalUrl(norm)}#article`,
      headline: blogPost.title,
      description: blogPost.description,
      datePublished: blogPost.publishedAt,
      dateModified: blogPost.publishedAt,
      keywords: blogPost.keywords.join(', '),
      url: getCanonicalUrl(norm),
      image: `${SITE_ORIGIN}/og-image.png`,
      author: PERSON_DATTA_SABLE,
      publisher: ORGANIZATION_DATAVERITY,
    });
  } else if (ROUTE_SEO[norm]) {
    graph.push({
      '@type': 'WebPage',
      '@id': `${getCanonicalUrl(norm)}#webpage`,
      name: seo.title,
      description: seo.description,
      url: getCanonicalUrl(norm),
      isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
    });
  }

  return graph.length > 0 ? { '@context': 'https://schema.org', '@graph': graph } : null;
}
