import React from 'react';
import { Link } from 'react-router-dom';

function DocShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-5">
      <h1 className="text-2xl sm:text-3xl font-bold">{title}</h1>
      <div className="space-y-4 text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
        {children}
      </div>
    </article>
  );
}

export function FeaturesPage() {
  return (
    <DocShell title="Features & Roadmap">
      <p>
        Dataverity is built incrementally in verified phases. Phase 1 delivers browser-local CSV/TSV
        ingestion, schema inference with leading-zero preservation, exact &amp; deterministic-seeded
        profiling, and a virtualized Data Explorer.
      </p>
      <p>
        Upcoming phases add XLSX/JSON/NDJSON/Parquet adapters, ReDoS-safe rule packs, exact-decimal
        reconciliation, schema drift diffs, and A4 PDF evidence reports.
      </p>
    </DocShell>
  );
}

export function DocsPage() {
  return (
    <DocShell title="Documentation">
      <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
        Null vs. Blank Semantics
      </h2>
      <p>
        Dataverity distinguishes configured null tokens (such as empty strings, <code>NULL</code>,
        <code>NA</code>, and <code>N/A</code>) from whitespace-only strings (such as{' '}
        <code>&quot;   &quot;</code>), reporting <code>nullCount</code> and{' '}
        <code>blankCount</code> separately.
      </p>
      <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
        Exact vs. Sampled Profiling
      </h2>
      <p>
        Datasets within the full-scan threshold are marked <code>EXACT</code>. Larger datasets use
        deterministic seeded reservoir sampling and prominently display the sample size, seed,
        estimator, and limitations.
      </p>
    </DocShell>
  );
}

export function PrivacyPage() {
  return (
    <DocShell title="Privacy Architecture">
      <p>
        Dataverity executes all file parsing, profiling, and exploration locally in your browser via
        Web Workers. Raw dataset files and cell values are never uploaded to a server or included in
        URLs or crash reports.
      </p>
      <p>
        By default, imported raw data is ephemeral in memory and cleared on page reload. On shared
        devices, clear your browser session after inspecting sensitive files.
      </p>
    </DocShell>
  );
}

export function SecurityPage() {
  return (
    <DocShell title="Security Model">
      <p>
        All imported files and cell values are treated strictly as untrusted data. CSV exports
        neutralize formula-injection prefixes (<code>=</code>, <code>+</code>, <code>-</code>,{' '}
        <code>@</code>, tabs, newlines, and full-width equivalents) by default.
      </p>
      <p>
        Magic-byte signature verification rejects macro-enabled Excel workbooks (<code>.xlsm</code>)
        and binary payloads masquerading as text.
      </p>
    </DocShell>
  );
}

export function AboutPage() {
  return (
    <DocShell title="About Dataverity">
      <p>
        Dataverity is an independent open-source data engineering workbench created by Datta Sable
        under the MIT license. It is not affiliated with, endorsed by, or certified by Microsoft or
        any third-party vendor.
      </p>
    </DocShell>
  );
}

export function ToolsPage() {
  return (
    <DocShell title="Dataverity Workbench Tools">
      <ul className="list-disc pl-5 space-y-2">
        <li><Link to="/workspace" className="text-[var(--color-primary)] underline">Data Profiler</Link> — Exact &amp; deterministic-seeded column distributions.</li>
        <li><Link to="/workspace" className="text-[var(--color-primary)] underline">Data Quality Rules</Link> — 15 P0 rule operators with ReDoS-safe regex.</li>
        <li><Link to="/workspace" className="text-[var(--color-primary)] underline">Data Reconciliation</Link> — Exact decimal source-to-target matching.</li>
        <li><Link to="/workspace" className="text-[var(--color-primary)] underline">Schema Diff</Link> — Baseline contract capture and drift detection.</li>
      </ul>
    </DocShell>
  );
}

export function ChangelogPage() {
  return (
    <DocShell title="Changelog">
      <p><strong>v0.1.0-alpha:</strong> Completed Phases 0–6 (local ingestion, profiling, rules, scoring, reconciliation, schema diff, A4 PDF/JSON/CSV/MD/HTML reports, SBOM, CLI, and anomaly/freshness engine).</p>
    </DocShell>
  );
}

export function RoadmapPage() {
  return (
    <DocShell title="Roadmap">
      <p><strong>Completed (P0 + P1 CLI/Anomaly):</strong> Browser workbench, CLI, anomaly/freshness.</p>
      <p><strong>Planned (P1/P2):</strong> Non-destructive transformation recipes, local read-only DB agent, optional self-hosted monitoring, and Fabric/MCP integrations.</p>
    </DocShell>
  );
}

export function LicensesPage() {
  return (
    <DocShell title="Open-Source Licenses">
      <p>Dataverity original code is licensed under the <strong>MIT License</strong>. Production dependencies use permissive MIT, Apache-2.0, and ISC licenses, tracked in <code>docs/release/sbom.cdx.json</code>.</p>
    </DocShell>
  );
}

export function NotFoundPage() {
  return (
    <DocShell title="404 — Page Not Found">
      <p>The requested page does not exist.</p>
      <Link to="/" className="text-[var(--color-primary)] underline">
        Return to Dataverity home
      </Link>
    </DocShell>
  );
}
