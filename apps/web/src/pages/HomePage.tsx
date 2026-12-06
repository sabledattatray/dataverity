import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  FileCheck2,
  FileText,
  GitCompare,
  Lock,
  Scale,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { Status } from '@dataverity/ui';

export function HomePage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-16">
      {/* Hero */}
      <section className="max-w-4xl space-y-5">
        <Status tone="info" label="100% Browser-Local Processing • No Account or Server Upload Required" />
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[var(--color-text-primary)]">
          Trust your data before trusting your dashboards.
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-secondary)] leading-relaxed">
          Dataverity is an independent, open-source data quality, profiling, reconciliation, and
          schema-contract workbench. Inspect CSV, TSV, XLSX, JSON, NDJSON, and Parquet files
          directly inside your browser&apos;s Web Workers—catching nulls, duplicate keys, invalid
          dates, decimal mismatches, and schema drift before bad data reaches BI, ML, or finance
          reports.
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
          <Link
            to="/docs"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium text-[var(--color-primary)] hover:underline"
          >
            Read full documentation
          </Link>
        </div>
      </section>

      {/* Benefits by Persona */}
      <section aria-labelledby="benefits-heading" className="space-y-6">
        <div className="space-y-1">
          <h2 id="benefits-heading" className="text-2xl font-semibold">
            Why teams use Dataverity
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Built for analysts, BI developers, FinOps teams, and data engineers who need fast,
            explainable answers without provisioning cloud infrastructure.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-2">
            <h3 className="font-semibold text-[var(--color-text-primary)]">
              Zero Data Leakage Risk
            </h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Sensitive payroll, customer, or financial exports never leave your machine. All
              parsing, DuckDB-Wasm queries, and PDF generation run locally in Web Workers with zero
              external network requests.
            </p>
          </div>
          <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-2">
            <h3 className="font-semibold text-[var(--color-text-primary)]">
              Explainable Metrics, Never Guesswork
            </h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Every quality score shows its exact numerator, denominator, and null policy. Zero
              denominators return <code className="font-mono">N/A</code> instead of a misleading
              100%, and sampled runs clearly display their seed and sample size.
            </p>
          </div>
          <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-2">
            <h3 className="font-semibold text-[var(--color-text-primary)]">
              Interactive Workbench + CI Parity
            </h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Prototype rules and schema baselines interactively in the browser, export portable
              bundles, and run the exact same engine in automated pipelines via the Dataverity CLI.
            </p>
          </div>
        </div>
      </section>

      {/* Complete Capabilities */}
      <section aria-labelledby="capabilities-heading" className="space-y-6">
        <h2 id="capabilities-heading" className="text-2xl font-semibold">
          Everything included in Dataverity
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-2">
            <Database className="w-5 h-5 text-[var(--color-primary)]" aria-hidden={true} />
            <h3 className="font-semibold">1. Multi-Format Local Ingestion</h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              CSV, TSV, XLSX, JSON (root array or nested path), NDJSON, and Parquet (self-hosted
              DuckDB-Wasm). Preserves leading-zero IDs (e.g. <code className="font-mono">00101</code>)
              and large integers as strings, with explicit type overrides.
            </p>
          </div>

          <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-2">
            <FileCheck2 className="w-5 h-5 text-[var(--color-accent)]" aria-hidden={true} />
            <h3 className="font-semibold">2. Profiling &amp; Virtualized Explorer</h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Welford-stable mean/stddev, quantiles, histograms, null vs. blank counts, duplicate
              row groups, and invalid date/type counts. Browse large tables in a virtualized grid
              with column visibility toggles, search, sort, and row inspection.
            </p>
          </div>

          <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-2">
            <ShieldCheck className="w-5 h-5 text-[var(--color-primary)]" aria-hidden={true} />
            <h3 className="font-semibold">3. 15 Rule Operators &amp; Scorecard</h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Not-null, not-blank, single/composite unique keys, accepted values, numeric/date
              ranges, ReDoS-safe regex (<code className="font-mono">re2js</code>), cross-column
              comparisons, conditional required, foreign keys, and exact-decimal aggregates.
            </p>
          </div>

          <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-2">
            <Scale className="w-5 h-5 text-[var(--color-accent)]" aria-hidden={true} />
            <h3 className="font-semibold">4. Exact-Decimal Reconciliation</h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Compare source vs. target datasets using <code className="font-mono">decimal.js</code>{' '}
              arithmetic, configurable absolute/relative tolerances, duplicate/null key pre-checks,
              and 1:1 ambiguity blocking with guaranteed row-count conservation.
            </p>
          </div>

          <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-2">
            <GitCompare className="w-5 h-5 text-[var(--color-primary)]" aria-hidden={true} />
            <h3 className="font-semibold">5. Schema Contracts &amp; Drift</h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Capture a baseline schema and deterministically detect added, removed, reordered,
              nullability-changed, and widened/narrowed column types—plus impacted rule IDs.
            </p>
          </div>

          <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-2">
            <FileText className="w-5 h-5 text-[var(--color-accent)]" aria-hidden={true} />
            <h3 className="font-semibold">6. Audit-Ready Reports &amp; CLI</h3>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Export A4 executive PDFs (repeating headers, page numbers, masked samples by default),
              JSON, formula-safe CSV, Markdown, and HTML. Automate via{' '}
              <code className="font-mono">dataverity</code> CLI with exit codes 0, 1, and 2.
            </p>
          </div>
        </div>
      </section>

      {/* Detailed Step-by-Step How to Use */}
      <section
        aria-labelledby="howto-heading"
        className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-5"
      >
        <h2 id="howto-heading" className="text-2xl font-semibold">
          How to use Dataverity (Step-by-Step)
        </h2>
        <ol className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-[var(--color-text-secondary)] list-decimal pl-5">
          <li className="space-y-1">
            <strong className="text-[var(--color-text-primary)]">Open Workspace or Demo:</strong>{' '}
            Click <em>Open Dataverity</em> to import your local file (CSV, TSV, XLSX, JSON, NDJSON,
            or Parquet), or click <em>Try sample dataset</em> to load the synthetic retail orders
            fixture with known defects.
          </li>
          <li className="space-y-1">
            <strong className="text-[var(--color-text-primary)]">
              Review &amp; Override Schema:
            </strong>{' '}
            Inspect the detected delimiter, fingerprint, and inferred column types. Override any
            column type (e.g. force <code className="font-mono">order_date</code> to{' '}
            <code className="font-mono">date</code>) or toggle whitespace trimming, then click{' '}
            <em>Confirm Schema &amp; Profile</em>.
          </li>
          <li className="space-y-1">
            <strong className="text-[var(--color-text-primary)]">
              Inspect Profile &amp; Distributions:
            </strong>{' '}
            Review exact vs. sampled status, null/blank counts, duplicate row groups, invalid
            conversions, and per-column histograms (with accessible data-table alternatives).
          </li>
          <li className="space-y-1">
            <strong className="text-[var(--color-text-primary)]">
              Explore &amp; Filter Rows:
            </strong>{' '}
            Switch to <em>Data Explorer</em> to search across columns, sort, toggle column
            visibility, inspect full row details, or download a formula-injection-protected CSV.
          </li>
          <li className="space-y-1">
            <strong className="text-[var(--color-text-primary)]">
              Run Rules &amp; Check Scorecard:
            </strong>{' '}
            Open <em>Rules &amp; Quality Score</em>, apply a starter pack or add custom rules, run
            validation in the Web Worker, drill into failing row samples, and review dimension scores.
          </li>
          <li className="space-y-1">
            <strong className="text-[var(--color-text-primary)]">
              Reconcile &amp; Check Schema Drift:
            </strong>{' '}
            Use <em>Reconciliation</em> to upload a target CSV and compare keys/financial totals, or
            use <em>Schema Contract</em> to capture a baseline and detect breaking drift.
          </li>
          <li className="space-y-1">
            <strong className="text-[var(--color-text-primary)]">
              Export Reports &amp; Save Locally:
            </strong>{' '}
            Open <em>Reports &amp; Export</em> to download an A4 PDF, JSON, CSV issues list,
            Markdown, or HTML report. Optionally save project metadata to IndexedDB (or opt-in OPFS)
            and export a SHA-256-signed <code className="font-mono">.dataverity.json</code> bundle.
          </li>
          <li className="space-y-1">
            <strong className="text-[var(--color-text-primary)]">Automate in CI (CLI):</strong>{' '}
            Use <code className="font-mono">dataverity validate</code>,{' '}
            <code className="font-mono">profile</code>, <code className="font-mono">reconcile</code>
            , <code className="font-mono">schema diff</code>, or{' '}
            <code className="font-mono">report</code> locally or in GitHub Actions with exit codes{' '}
            <code className="font-mono">0</code> (pass), <code className="font-mono">1</code>{' '}
            (defect), or <code className="font-mono">2</code> (config error).
          </li>
        </ol>
      </section>

      {/* Data Security & Privacy Architecture */}
      <section
        aria-labelledby="security-heading"
        className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-5"
      >
        <div className="flex items-center gap-2">
          <Lock className="w-5 h-5 text-[var(--color-accent)]" aria-hidden={true} />
          <h2 id="security-heading" className="text-2xl font-semibold">
            Data Security &amp; User Privacy Architecture
          </h2>
        </div>
        <p className="text-sm text-[var(--color-text-secondary)]">
          Dataverity is engineered on a zero-trust local-first model: all imported files and cell
          values are treated as untrusted data, and nothing is transmitted over the network.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-[var(--color-text-secondary)]">
          <ul className="space-y-2">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-success)] shrink-0 mt-0.5" aria-hidden={true} />
              <span>
                <strong>Zero Network Exfiltration:</strong> No file uploads, no external CDN calls
                (DuckDB-Wasm is self-hosted), and no telemetry or raw cell values in URLs or logs.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-success)] shrink-0 mt-0.5" aria-hidden={true} />
              <span>
                <strong>Decompression &amp; Macro Defenses:</strong> Rejects{' '}
                <code className="font-mono">.xlsm</code>/<code className="font-mono">.xls</code>,
                inspects ZIP headers before XLSX decompression to block ZIP bombs, and caps JSON
                nesting depth at 32.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-success)] shrink-0 mt-0.5" aria-hidden={true} />
              <span>
                <strong>ReDoS &amp; Injection Protection:</strong> Regex rules execute in linear
                time via <code className="font-mono">re2js</code>, and CSV exports neutralize
                formula triggers (<code className="font-mono">=</code>,{' '}
                <code className="font-mono">+</code>, <code className="font-mono">-</code>,{' '}
                <code className="font-mono">@</code>) by default.
              </span>
            </li>
          </ul>
          <ul className="space-y-2">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-success)] shrink-0 mt-0.5" aria-hidden={true} />
              <span>
                <strong>Ephemeral Raw Data by Default:</strong> Raw dataset rows stay in session
                memory and clear on reload. Persisting raw files to OPFS requires explicit opt-in,
                and deleting a project purges IndexedDB, OPFS, and worker state.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-success)] shrink-0 mt-0.5" aria-hidden={true} />
              <span>
                <strong>Masked Reports by Default:</strong> Exported PDFs and issue CSVs mask
                sample cell values unless you explicitly opt in to raw examples.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Terminal className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden={true} />
              <span>
                <strong>Strict Browser Hardening:</strong> Ships with Content Security Policy (
                <code className="font-mono">connect-src &apos;self&apos;</code>,{' '}
                <code className="font-mono">object-src &apos;none&apos;</code>),{' '}
                <code className="font-mono">nosniff</code>, and SHA-256 manifest verification.
              </span>
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
