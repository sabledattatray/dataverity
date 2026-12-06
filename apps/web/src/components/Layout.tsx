import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Moon, ShieldCheck, Sun } from 'lucide-react';
import type { ThemeMode } from '@dataverity/ui';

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
    let meta = document.querySelector('meta[name="robots"]');
    if (isWorkspace) {
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'robots');
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', 'noindex, nofollow');
    } else if (meta) {
      meta.remove();
    }
  }, [isWorkspace]);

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
              <span>Dataverity</span>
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
              Open Dataverity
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
            Dataverity — Independent, local-first open-source data engineering workbench (MIT License).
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
