import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Info, Layers, Lock, Scale, ShieldAlert } from 'lucide-react';
import {
  ECOSYSTEM_COMPARISON_ROWS,
  ECOSYSTEM_LAST_REVIEWED,
} from '../data/ecosystemComparison.js';

export function ComparePage() {
  return (
    <article className="max-w-[1160px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
      <header className="max-w-3xl space-y-3 border-b border-[var(--color-border-subtle)] pb-8">
        <nav aria-label="Breadcrumb" className="text-xs text-[var(--color-text-muted)] flex items-center gap-1.5">
          <Link to="/" className="hover:text-[var(--color-primary)] hover:underline">
            Home
          </Link>
          <span aria-hidden={true}>/</span>
          <span className="text-[var(--color-text-primary)] font-medium">Compare</span>
        </nav>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-primary)]">
          ECOSYSTEM POSITIONING · LAST REVIEWED {ECOSYSTEM_LAST_REVIEWED}
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-text-primary)]">
          DataVerity vs Traditional Data Quality Tools
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-secondary)] leading-relaxed">
          DataVerity complements established data quality, observability, governance, and scripting
          tools by bringing standalone dataset profiling, rule validation, financial reconciliation,
          and schema-contract checks directly into the browser.
        </p>
      </header>

      {/* Architectural Tradeoffs */}
      <section aria-labelledby="approaches-heading" className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-2.5">
          <div className="flex items-center gap-2 text-[var(--color-primary)]">
            <Lock className="w-5 h-5" aria-hidden={true} />
            <h2 id="approaches-heading" className="text-lg font-semibold text-[var(--color-text-primary)]">
              Browser-local vs. infrastructure-based workflows
            </h2>
          </div>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            Infrastructure-based platforms excel at continuous warehouse monitoring, team-wide
            metadata cataloging, and distributed Spark jobs—but require provisioning runtimes,
            credentials, or cloud connectors. DataVerity focuses on immediate, browser-local
            inspection of CSV, TSV, XLSX, JSON, NDJSON, and Parquet files without uploading raw
            datasets for remote processing.
          </p>
        </div>

        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-2.5">
          <div className="flex items-center gap-2 text-[var(--color-primary)]">
            <Layers className="w-5 h-5" aria-hidden={true} />
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
              Visual validation vs. programmatic scripting
            </h2>
          </div>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            Programmatic libraries (such as Python/Pandas or Great Expectations) offer arbitrary
            custom code flexibility. DataVerity provides a visual rule builder, reusable JSON rule
            packs, AST cross-column expressions, functional dependency checks, and a matching{' '}
            <code className="font-mono">@dataverity/cli</code> for CI automation without writing
            boilerplate scripts for supported operators.
          </p>
        </div>
      </section>

      {/* Ecosystem Comparison Matrix */}
      <section aria-labelledby="matrix-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 id="matrix-heading" className="text-2xl font-semibold text-[var(--color-text-primary)]">
              How DataVerity Fits Into the Data Quality Ecosystem
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Neutral positioning based on official tool documentation (last reviewed{' '}
              {ECOSYSTEM_LAST_REVIEWED}). Not an independently measured performance benchmark.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead className="bg-[var(--color-bg-muted)] border-b border-[var(--color-border)]">
              <tr>
                <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">Existing solution</th>
                <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">Primary approach</th>
                <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">DataVerity&apos;s potential advantage</th>
                <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">Outside DataVerity&apos;s current scope</th>
                <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">Official docs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              {ECOSYSTEM_COMPARISON_ROWS.map((row) => (
                <tr key={row.tool} className="align-top">
                  <td className="px-4 py-3 font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                    {row.tool}
                  </td>
                  <td className="px-4 py-3 leading-relaxed">{row.primaryApproach}</td>
                  <td className="px-4 py-3 leading-relaxed text-[var(--color-text-primary)]">
                    {row.dataverityAdvantage}
                  </td>
                  <td className="px-4 py-3 leading-relaxed">{row.outsideDataverityScope}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <a
                      href={row.docsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--color-primary)] hover:underline font-mono text-xs"
                    >
                      <span>{row.docsLabel}</span>
                      <ExternalLink className="w-3 h-3" aria-hidden={true} />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* When to choose DataVerity vs another tool */}
      <section aria-labelledby="fit-heading" className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-3">
          <div className="flex items-center gap-2 text-[var(--color-primary)]">
            <Scale className="w-5 h-5" aria-hidden={true} />
            <h2 id="fit-heading" className="text-lg font-semibold text-[var(--color-text-primary)]">
              When to choose DataVerity
            </h2>
          </div>
          <ul className="list-disc pl-5 space-y-2 text-sm text-[var(--color-text-secondary)]">
            <li>You need to inspect or validate sensitive CSV, Excel, JSON, or Parquet files locally without uploading raw data.</li>
            <li>You want immediate profiling, reusable validation packs, and quality scorecards before loading Power BI, Excel, or MIS reports.</li>
            <li>You need exact-decimal financial reconciliation (<code className="font-mono">decimal.js</code>) and critical release gates rather than an unguarded average score.</li>
            <li>You want portable A4 PDF, JSON, Markdown, or HTML evidence alongside matching CLI checks in CI.</li>
          </ul>
        </div>

        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-3">
          <div className="flex items-center gap-2 text-[var(--color-warning)]">
            <ShieldAlert className="w-5 h-5" aria-hidden={true} />
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
              When another solution is more appropriate
            </h2>
          </div>
          <ul className="list-disc pl-5 space-y-2 text-sm text-[var(--color-text-secondary)]">
            <li>You need continuous 24/7 monitoring, column-level lineage, or automated ML anomaly alerting across cloud data warehouses.</li>
            <li>Your datasets exceed single-browser-tab memory budgets and require distributed Spark or SQL warehouse pushdown.</li>
            <li>You need enterprise data cataloging, RBAC access governance, or organization-wide sensitivity classification.</li>
            <li>You need interactive fuzzy clustering and multi-step GREL data cleaning transformations (consider OpenRefine or Power Query).</li>
          </ul>
        </div>
      </section>

      {/* Product Limitations */}
      <section className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-muted)] p-6 space-y-2 text-sm text-[var(--color-text-secondary)]">
        <div className="flex items-center gap-2 font-semibold text-[var(--color-text-primary)]">
          <Info className="w-4 h-4 text-[var(--color-primary)]" aria-hidden={true} />
          <span>Alpha Release &amp; Scope Notice</span>
        </div>
        <p className="leading-relaxed">
          DataVerity is currently an alpha release (MIT-licensed). Browser memory budgets apply,
          Parquet supports <code className="font-mono">UNCOMPRESSED</code> and{' '}
          <code className="font-mono">SNAPPY</code> codecs, XLSX extracts cached cell values only,
          and self-hosting or CI execution still entails normal static-hosting or compute costs.
          Review{' '}
          <Link to="/privacy" className="text-[var(--color-primary)] underline">
            Privacy Architecture
          </Link>{' '}
          and{' '}
          <Link to="/security" className="text-[var(--color-primary)] underline">
            Security Model
          </Link>{' '}
          for verified technical boundaries.
        </p>
      </section>

      {/* CTA */}
      <section className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
            Try DataVerity in your browser
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            No installation, no subscription, and browser-local data processing.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/workspace"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold bg-[var(--color-primary)] text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]"
          >
            <span>Open Workbench</span>
            <ArrowRight className="w-4 h-4" aria-hidden={true} />
          </Link>
          <Link
            to="/workspace?demo=retail-orders"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-muted)]"
          >
            Try Sample Dataset
          </Link>
        </div>
      </section>
    </article>
  );
}
