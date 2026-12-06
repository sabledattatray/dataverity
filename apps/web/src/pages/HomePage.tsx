import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Database, FileCheck2, Lock, Scale } from 'lucide-react';
import { Status } from '@dataverity/ui';

export function HomePage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-16">
      {/* Hero */}
      <section className="max-w-3xl space-y-5">
        <Status tone="info" label="100% Browser-Local Processing • Phase 1 Alpha" />
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[var(--color-text-primary)]">
          Trust your data before trusting your dashboards.
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-secondary)] leading-relaxed">
          Dataverity is an independent, open-source data quality, profiling, and reconciliation
          workbench. Inspect CSV/TSV exports, detect nulls, duplicate keys, invalid dates, and
          schema anomalies locally in Web Workers without uploading files or creating an account.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            to="/workspace"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium bg-[var(--color-primary)] text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]"
          >
            <span>Open Dataverity</span>
            <ArrowRight className="w-4 h-4" aria-hidden={true} />
          </Link>
          <Link
            to="/workspace?demo=retail-orders"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-muted)]"
          >
            Try sample dataset
          </Link>
        </div>
      </section>

      {/* Three-step workflow */}
      <section aria-labelledby="workflow-heading" className="space-y-6">
        <h2 id="workflow-heading" className="text-xl font-semibold">
          Three-step local engineering workflow
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-2">
            <Database className="w-5 h-5 text-[var(--color-primary)]" aria-hidden={true} />
            <h3 className="font-semibold">1. Import &amp; Preview Schema</h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Parse CSV/TSV locally with magic-byte checks, leading-zero preservation, BOM stripping,
              and explicit type overrides before profiling.
            </p>
          </div>
          <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-2">
            <FileCheck2 className="w-5 h-5 text-[var(--color-accent)]" aria-hidden={true} />
            <h3 className="font-semibold">2. Profile &amp; Inspect Defects</h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Compute exact or deterministic-seeded column distributions, null vs. blank counts,
              duplicate row groups, and invalid date/numeric conversions.
            </p>
          </div>
          <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-2">
            <Scale className="w-5 h-5 text-[var(--color-primary)]" aria-hidden={true} />
            <h3 className="font-semibold">3. Explore &amp; Export Safely</h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Filter and sort rows in a virtualized grid and export CSV with OWASP formula-injection
              protection enabled by default.
            </p>
          </div>
        </div>
      </section>

      {/* Supported Formats & Honest Limitations */}
      <section
        aria-labelledby="limits-heading"
        className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Lock className="w-5 h-5 text-[var(--color-accent)]" aria-hidden={true} />
          <h2 id="limits-heading" className="text-lg font-semibold">
            Privacy Architecture &amp; Current Scope Limits
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-[var(--color-text-secondary)]">
          <div className="space-y-2">
            <h3 className="font-semibold text-[var(--color-text-primary)]">
              What works today (Phase 1)
            </h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>Local CSV &amp; TSV ingestion in a dedicated Web Worker (zero network uploads).</li>
              <li>Synthetic retail orders demo with known defects and golden test fixtures.</li>
              <li>Exact &amp; deterministic-seeded profiling with Welford numeric stability.</li>
              <li>Virtualized Data Explorer and formula-safe CSV export.</li>
            </ul>
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold text-[var(--color-text-primary)]">
              Planned &amp; Explicit Boundaries
            </h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>XLSX, JSON, NDJSON, Parquet, and rule packs arrive in Phase 2.</li>
              <li>Reconciliation, schema diff, and PDF reports arrive in Phases 3–4.</li>
              <li>Browser memory is bounded; Dataverity does not claim unlimited file sizes.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
