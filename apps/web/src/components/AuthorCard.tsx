import React from 'react';
import { BookOpen, Code2, ExternalLink, Globe } from 'lucide-react';

export function AuthorCard() {
  return (
    <aside
      aria-label="About the author"
      className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 sm:p-7 space-y-4"
    >
      <div className="flex flex-col sm:flex-row gap-5 items-start">
        <img
          src="/images/datta-sable.webp"
          alt="Datta Sable"
          width={64}
          height={64}
          loading="lazy"
          decoding="async"
          className="w-16 h-16 shrink-0 rounded-full object-cover border border-[var(--color-border)]"
        />
        <div className="space-y-2.5 flex-1">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-primary)]">
              Written by
            </p>
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">Datta Sable</h2>
            <p className="text-xs sm:text-sm text-[var(--color-text-muted)]">
              Creator &amp; Lead Developer of DataVerity · Independent BI &amp; Automation Consultant ·
              Microsoft Fabric Community Blog Author
            </p>
          </div>

          <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-relaxed">
            10+ years of experience in business intelligence, reporting, analytics, and automation
            across Power BI, Microsoft Fabric, SQL, Python, Advanced Excel, and data engineering.
          </p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs sm:text-sm">
            <a
              href="https://dattasable.com/blog"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[var(--color-primary)] hover:underline font-medium"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden={true} />
              <span>dattasable.com/blog</span>
            </a>
            <a
              href="https://dattasable.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[var(--color-primary)] hover:underline font-medium"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden={true} />
              <span>Portfolio</span>
            </a>
            <a
              href="https://fabric.dattasable.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[var(--color-primary)] hover:underline font-medium"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden={true} />
              <span>Fabric Master</span>
            </a>
            <a
              href="https://excel.dattasable.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[var(--color-primary)] hover:underline font-medium"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden={true} />
              <span>Excel &amp; MIS</span>
            </a>
            <a
              href="https://github.com/sabledattatray"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[var(--color-primary)] hover:underline font-medium"
            >
              <Code2 className="w-3.5 h-3.5" aria-hidden={true} />
              <span>GitHub</span>
            </a>
            <a
              href="https://www.linkedin.com/in/dattasable"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[var(--color-primary)] hover:underline font-medium"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden={true} />
              <span>LinkedIn</span>
            </a>
          </div>
        </div>
      </div>
    </aside>
  );
}
