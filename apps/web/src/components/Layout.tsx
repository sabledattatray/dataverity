import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUp,
  BookOpen,
  Code2,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  GitPullRequest,
  Globe,
  History,
  Info,
  Layers,
  Lock,
  Mail,
  Map,
  Menu,
  Moon,
  Scale,
  ShieldCheck,
  Sparkles,
  Sun,
  Tag,
  Terminal,
  User,
  X,
} from 'lucide-react';
import { BrandMark, type ThemeMode } from '@dataverity/ui';
import rootPkg from '../../../../package.json';
import blogMetaJson from '../data/blogMeta.json';
import type { BlogArticleMeta } from '../data/blogTypes.js';

const SITE_ORIGIN = 'https://dataverity.dattasable.com';
const REPO_URL = 'https://github.com/sabledattatray/dataverity';
const APP_VERSION = `v${rootPkg.version}`;
const BLOG_METAS = blogMetaJson as BlogArticleMeta[];

const ROUTE_SEO: Record<string, { title: string; description: string }> = {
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
  },
};

function upsertMeta(selector: string, attrName: 'name' | 'property', attrVal: string, content: string) {
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrVal);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window !== 'undefined') {
      const stored = window.localStorage.getItem('dataverity-theme');
      if (stored === 'dark' || stored === 'light') return stored;
    }
    return 'light';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 300);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('dataverity-theme', theme);
  }, [theme]);

  const isWorkspace =
    location.pathname.startsWith('/workspace') || location.pathname.startsWith('/datasets');

  useEffect(() => {
    let robotsMeta = document.querySelector('meta[name="robots"]');
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    let ldScript = document.getElementById('dataverity-jsonld');

    if (isWorkspace) {
      if (!robotsMeta) {
        robotsMeta = document.createElement('meta');
        robotsMeta.setAttribute('name', 'robots');
        document.head.appendChild(robotsMeta);
      }
      robotsMeta.setAttribute('content', 'noindex, nofollow');
      document.title = 'Local Workbench — DataVerity';
      canonicalLink?.remove();
      ldScript?.remove();
      return;
    }

    robotsMeta?.remove();
    const blogPost = location.pathname.startsWith('/blog/')
      ? BLOG_METAS.find((b) => `/blog/${b.slug}` === location.pathname)
      : undefined;
    const seo = blogPost
      ? { title: blogPost.seoTitle, description: blogPost.description }
      : (ROUTE_SEO[location.pathname] ?? ROUTE_SEO['/']!);
    document.title = seo.title;
    upsertMeta('meta[name="description"]', 'name', 'description', seo.description);
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', seo.title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', seo.description);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', `${SITE_ORIGIN}${location.pathname}`);
    upsertMeta('meta[property="og:type"]', 'property', 'og:type', blogPost ? 'article' : 'website');
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', seo.title);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', seo.description);
    upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', `${SITE_ORIGIN}/og-image.png`);
    if (blogPost) {
      upsertMeta('meta[name="keywords"]', 'name', 'keywords', blogPost.keywords.join(', '));
    } else if (location.pathname === '/blog') {
      upsertMeta(
        'meta[name="keywords"]',
        'name',
        'keywords',
        'data quality blog, local-first data profiling, financial reconciliation, schema drift, parquet browser parser, dataverity'
      );
    }

    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', `${SITE_ORIGIN}${location.pathname}`);

    if (
      location.pathname === '/' ||
      location.pathname === '/about' ||
      location.pathname === '/blog' ||
      Boolean(blogPost)
    ) {
      if (!ldScript) {
        ldScript = document.createElement('script');
        ldScript.id = 'dataverity-jsonld';
        ldScript.setAttribute('type', 'application/ld+json');
        document.head.appendChild(ldScript);
      }
      if (location.pathname === '/') {
        ldScript.textContent = JSON.stringify({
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
              description: seo.description,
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
        });
      } else if (location.pathname === '/about') {
        ldScript.textContent = JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          name: seo.title,
          url: `${SITE_ORIGIN}/about`,
          description: seo.description,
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
        });
      } else if (location.pathname === '/blog') {
        ldScript.textContent = JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Blog',
          name: 'DataVerity Engineering Blog',
          url: `${SITE_ORIGIN}/blog`,
          description: seo.description,
          author: {
            '@type': 'Person',
            name: 'Datta Sable',
            image: `${SITE_ORIGIN}/images/datta-sable.webp`,
            url: 'https://dattasable.com/',
          },
        });
      } else if (blogPost) {
        ldScript.textContent = JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: blogPost.title,
          description: blogPost.description,
          keywords: blogPost.keywords.join(', '),
          datePublished: blogPost.publishedAt,
          dateModified: blogPost.publishedAt,
          wordCount: blogPost.wordCount,
          url: `${SITE_ORIGIN}/blog/${blogPost.slug}`,
          mainEntityOfPage: `${SITE_ORIGIN}/blog/${blogPost.slug}`,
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
        });
      }
    } else {
      ldScript?.remove();
    }
  }, [isWorkspace, location.pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-bg-canvas)] text-[var(--color-text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-md focus:bg-[var(--color-primary)] focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-[var(--dv-border)] bg-[var(--dv-surface)]/90 backdrop-blur-md">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 h-16 md:h-[72px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="flex items-center gap-2.5 text-[var(--dv-text-primary)]"
            >
              <BrandMark variant="compact" size={24} />
              <span className="hidden sm:inline-block text-[11px] font-mono px-1.5 py-0.5 rounded-[var(--dv-radius-xs)] bg-[var(--dv-background-tertiary)] border border-[var(--dv-border)] text-[var(--dv-text-muted)]">
                {APP_VERSION}
              </span>
            </Link>

            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-5 text-sm">
              {[
                { to: '/features', label: 'Features' },
                { to: '/compare', label: 'Compare' },
                { to: '/docs', label: 'Docs' },
                { to: '/blog', label: 'Blog' },
                { to: '/privacy', label: 'Privacy' },
                { to: '/security', label: 'Security' },
                { to: '/about', label: 'About' },
              ].map((item) => {
                const isActive =
                  location.pathname === item.to ||
                  (item.to !== '/' && location.pathname.startsWith(`${item.to}/`));
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={isActive ? 'page' : undefined}
                    className={`transition-colors duration-[var(--dv-duration-fast)] ${
                      isActive
                        ? 'font-semibold text-[var(--dv-primary)]'
                        : 'text-[var(--dv-text-secondary)] hover:text-[var(--dv-text-primary)]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--dv-text-secondary)] hover:text-[var(--dv-text-primary)] transition-colors duration-[var(--dv-duration-fast)]"
              >
                GitHub
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              className="p-2 rounded-[var(--dv-radius-md)] border border-[var(--dv-border-strong)] bg-[var(--dv-surface)] text-[var(--dv-text-secondary)] hover:bg-[var(--dv-surface-hover)] cursor-pointer transition-colors duration-[var(--dv-duration-fast)]"
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4" aria-hidden={true} />
              ) : (
                <Sun className="w-4 h-4" aria-hidden={true} />
              )}
            </button>

            <Link
              to="/workspace"
              className="px-3.5 sm:px-4 py-2 rounded-[var(--dv-radius-md)] text-xs sm:text-sm font-semibold bg-[var(--dv-primary)] text-[var(--dv-primary-foreground)] hover:bg-[var(--dv-primary-hover)] active:bg-[var(--dv-primary-active)] shadow-[var(--dv-shadow-sm)] whitespace-nowrap transition-colors duration-[var(--dv-duration-fast)]"
            >
              Open DataVerity
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-primary-nav"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden p-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)] cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4" aria-hidden={true} />
              ) : (
                <Menu className="w-4 h-4" aria-hidden={true} />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-primary-nav"
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-4 py-3 flex flex-col gap-2 text-sm"
          >
            <Link to="/features" className="py-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
              Features
            </Link>
            <Link to="/compare" className="py-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
              Compare
            </Link>
            <Link to="/tools" className="py-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
              Tools
            </Link>
            <Link to="/docs" className="py-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
              Docs
            </Link>
            <Link to="/blog" className="py-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
              Blog
            </Link>
            <Link to="/privacy" className="py-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
              Privacy
            </Link>
            <Link to="/security" className="py-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
              Security
            </Link>
            <Link to="/about" className="py-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
              About
            </Link>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="py-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              GitHub
            </a>
          </nav>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      {isWorkspace ? (
        <footer className="border-t border-[var(--dv-border)] bg-[var(--dv-surface)] py-3 text-xs text-[var(--dv-text-muted)]">
          <div className="w-full lg:w-[95vw] max-w-[1680px] mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-[var(--dv-text-primary)]">DataVerity</span>
              <span className="font-mono text-[11px]">{APP_VERSION}</span>
              <span>·</span>
              <span>Browser-Local Workbench (MIT)</span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Link to="/docs" className="hover:text-[var(--dv-text-primary)] hover:underline">
                Docs
              </Link>
              <Link to="/privacy" className="hover:text-[var(--dv-text-primary)] hover:underline">
                Privacy
              </Link>
              <Link to="/security" className="hover:text-[var(--dv-text-primary)] hover:underline">
                Security
              </Link>
              <Link to="/licenses" className="hover:text-[var(--dv-text-primary)] hover:underline">
                License
              </Link>
            </div>
          </div>
        </footer>
      ) : (
        <footer className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] py-10 text-xs text-[var(--color-text-muted)]">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-6 border-b border-[var(--color-border-subtle)]">
            <Link
              to="/"
              className="flex items-center gap-2 font-semibold text-base text-[var(--color-text-primary)] w-fit"
            >
              <ShieldCheck className="w-5 h-5 text-[var(--color-primary)]" aria-hidden={true} />
              <span>DataVerity</span>
              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[var(--color-bg-muted)] text-[var(--color-text-muted)]">
                {APP_VERSION}
              </span>
            </Link>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Trust your data. Trust your decisions.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-primary)]">
                Product
              </h2>
              <ul className="space-y-2">
                <li>
                  <Link to="/features" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <Sparkles className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>Features</span>
                  </Link>
                </li>
                <li>
                  <Link to="/workspace" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <Terminal className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>Open DataVerity</span>
                  </Link>
                </li>
                <li>
                  <Link to="/docs" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <BookOpen className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>Documentation</span>
                  </Link>
                </li>
                <li>
                  <Link to="/blog" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <FileText className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>Blog</span>
                  </Link>
                </li>
                <li>
                  <Link to="/roadmap" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <Map className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>Roadmap</span>
                  </Link>
                </li>
                <li>
                  <Link to="/changelog" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <History className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>Changelog</span>
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-primary)]">
                Resources
              </h2>
              <ul className="space-y-2">
                <li>
                  <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <Code2 className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>GitHub</span>
                  </a>
                </li>
                <li>
                  <a href={`${REPO_URL}/releases`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <Tag className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>Releases</span>
                  </a>
                </li>
                <li>
                  <a href={`${REPO_URL}/issues`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>Report an issue</span>
                  </a>
                </li>
                <li>
                  <a href={`${REPO_URL}/blob/main/CONTRIBUTING.md`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <GitPullRequest className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>Contributing</span>
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-primary)]">
                Trust
              </h2>
              <ul className="space-y-2">
                <li>
                  <Link to="/privacy" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <Lock className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>Privacy</span>
                  </Link>
                </li>
                <li>
                  <Link to="/security" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>Security</span>
                  </Link>
                </li>
                <li>
                  <Link to="/licenses" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <Scale className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>Terms &amp; License</span>
                  </Link>
                </li>
                <li>
                  <a href={`${REPO_URL}/blob/main/docs/KNOWN-LIMITATIONS.md`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <Info className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>Known limitations</span>
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-primary)]">
                Creator
              </h2>
              <ul className="space-y-2">
                <li>
                  <Link to="/about" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <User className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>About (Datta Sable)</span>
                  </Link>
                </li>
                <li>
                  <a href="mailto:info@dattasable.com" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <Mail className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>Contact (info@dattasable.com)</span>
                  </a>
                </li>
                <li>
                  <a href="https://dattasable.com/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <Globe className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>Professional portfolio</span>
                  </a>
                </li>
                <li>
                  <a href="https://fabric.dattasable.com/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <Layers className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>Fabric Master</span>
                  </a>
                </li>
                <li>
                  <a href="https://excel.dattasable.com/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <FileSpreadsheet className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>Excel &amp; MIS Platform</span>
                  </a>
                </li>
                <li>
                  <a href="https://github.com/sabledattatray" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <Code2 className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>GitHub profile</span>
                  </a>
                </li>
                <li>
                  <a href="https://www.linkedin.com/in/dattasable" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[var(--color-text-primary)] hover:underline">
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden={true} />
                    <span>LinkedIn profile</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-[var(--color-border-subtle)] pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 leading-relaxed">
            <div>
              © 2026 Datta Sable • DataVerity (MIT License). Independent open-source project; not
              affiliated with, endorsed by, or certified by Microsoft or any third-party vendor.
            </div>
            <div className="font-mono text-[11px] text-[var(--color-text-muted)]">
              {APP_VERSION}
            </div>
          </div>
        </div>
      </footer>
      )}
      {showBackToTop && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Back to top"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-xs font-medium text-[var(--color-text-primary)] shadow-sm hover:bg-[var(--color-bg-muted)] cursor-pointer"
        >
          <ArrowUp className="w-3.5 h-3.5 text-[var(--color-primary)]" aria-hidden={true} />
          <span>Top</span>
        </button>
      )}
    </div>
  );
}
