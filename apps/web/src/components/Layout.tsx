import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Moon, ShieldCheck, Sun } from 'lucide-react';
import type { ThemeMode } from '@dataverity/ui';

const SITE_ORIGIN = 'https://dataverity.dattasable.com';

const ROUTE_SEO: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'DataVerity — Trust your data. Trust your decisions.',
    description:
      'Independent, local-first open-source Data Quality, Profiling, Reconciliation, and Schema Contract Workbench.',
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
    title: 'About — DataVerity',
    description:
      'Independent open-source data engineering workbench under the MIT license.',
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
  const location = useLocation();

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
    const seo = ROUTE_SEO[location.pathname] ?? ROUTE_SEO['/']!;
    document.title = seo.title;
    upsertMeta('meta[name="description"]', 'name', 'description', seo.description);
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', seo.title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', seo.description);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', `${SITE_ORIGIN}${location.pathname}`);

    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', `${SITE_ORIGIN}${location.pathname}`);

    if (location.pathname === '/') {
      if (!ldScript) {
        ldScript = document.createElement('script');
        ldScript.id = 'dataverity-jsonld';
        ldScript.setAttribute('type', 'application/ld+json');
        document.head.appendChild(ldScript);
      }
      ldScript.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'DataVerity',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Web Browser, Node.js',
        url: SITE_ORIGIN,
        license: 'https://opensource.org/licenses/MIT',
        description: seo.description,
      });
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

      <header className="sticky top-0 z-40 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="flex items-center gap-2 font-semibold text-base text-[var(--color-text-primary)]"
            >
              <ShieldCheck className="w-5 h-5 text-[var(--color-primary)]" aria-hidden={true} />
              <span>DataVerity</span>
              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[var(--color-bg-muted)] text-[var(--color-text-muted)]">
                v0.1.0-alpha
              </span>
            </Link>

            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-4 text-sm">
              <Link to="/features" className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
                Features
              </Link>
              <Link to="/docs" className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
                Docs
              </Link>
              <Link to="/privacy" className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
                Privacy
              </Link>
              <Link to="/security" className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
                Security
              </Link>
              <Link to="/about" className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
                About
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              className="p-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)] cursor-pointer"
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4" aria-hidden={true} />
              ) : (
                <Sun className="w-4 h-4" aria-hidden={true} />
              )}
            </button>

            <Link
              to="/workspace"
              className="px-3.5 py-1.5 rounded-md text-sm font-medium bg-[var(--color-primary)] text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]"
            >
              Open DataVerity
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] py-6 text-xs text-[var(--color-text-muted)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            DataVerity — Independent, local-first open-source data engineering workbench (MIT License).
            Not affiliated with or endorsed by Microsoft or any third-party vendor.
          </div>
          <div className="flex items-center gap-4">
            <Link to="/privacy" className="hover:underline">
              Privacy
            </Link>
            <Link to="/security" className="hover:underline">
              Security
            </Link>
            <Link to="/docs" className="hover:underline">
              Documentation
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
