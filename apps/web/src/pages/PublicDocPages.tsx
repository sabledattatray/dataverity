import React from 'react';
import { Link } from 'react-router-dom';

function DocShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)]">{title}</h1>
      <div className="space-y-4 text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
        {children}
      </div>
    </article>
  );
}

export function FeaturesPage() {
  return (
    <DocShell title="Features &amp; Capabilities">
      <p>
        Dataverity provides an end-to-end local data quality workbench across browser Web Workers
        and a matching Node CLI (<code className="font-mono">@dataverity/cli</code>):
      </p>
      <ul className="list-disc pl-5 space-y-2">
        <li>
          <strong>Format Adapters:</strong> CSV, TSV, XLSX (cached values only, ZIP-bomb guarded),
          JSON (nested path + depth limit), NDJSON (line-level errors), and Parquet (self-hosted
          DuckDB-Wasm).
        </li>
        <li>
          <strong>Profiling Engine:</strong> Exact vs. deterministic-seeded sampling, Welford
          mean/stddev, quantiles, histograms, null vs. blank counts, duplicate row groups, and
          invalid type conversions.
        </li>
        <li>
          <strong>Data Explorer:</strong> Virtualized grid (<code className="font-mono">@tanstack/react-virtual</code>),
          column visibility toggle, search, sort, row inspector, and formula-safe CSV export.
        </li>
        <li>
          <strong>Rule Builder &amp; Quality Scorecard:</strong> 15 rule operators including{' '}
          <code className="font-mono">re2js</code> regex, composite keys, cross-column, foreign key,
          and exact-decimal aggregates, with transparent denominators and{' '}
          <code className="font-mono">N/A</code> for unassessed dimensions.
        </li>
        <li>
          <strong>Reconciliation &amp; Schema Contracts:</strong> Exact decimal reconciliation with
          1:1 ambiguity blocking and deterministic schema diffing.
        </li>
        <li>
          <strong>Evidence Reports:</strong> Executive A4 PDF (<code className="font-mono">pdf-lib</code>),
          JSON, formula-safe CSV, Markdown, and accessible HTML.
        </li>
      </ul>
    </DocShell>
  );
}

export function DocsPage() {
  return (
    <DocShell title="Documentation &amp; Usage Guide">
      <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
        1. Getting Started in the Browser
      </h2>
      <p>
        Open <Link to="/workspace" className="text-[var(--color-primary)] underline">Local Workbench</Link>{' '}
        to import a file from disk, or open the{' '}
        <Link to="/workspace?demo=retail-orders" className="text-[var(--color-primary)] underline">
          Retail Orders Synthetic Demo
        </Link>{' '}
        to inspect a pre-built dataset containing duplicate keys, invalid dates, negative
        quantities, null/blank tokens, and leading-zero customer codes.
      </p>

      <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
        2. Null vs. Blank Semantics
      </h2>
      <p>
        Dataverity distinguishes configured null tokens (empty string <code className="font-mono">&quot;&quot;</code>,{' '}
        <code className="font-mono">NULL</code>, <code className="font-mono">NA</code>,{' '}
        <code className="font-mono">N/A</code>, <code className="font-mono">NaN</code>) from
        whitespace-only strings (such as <code className="font-mono">&quot;   &quot;</code>),
        reporting <code className="font-mono">nullCount</code> and{' '}
        <code className="font-mono">blankCount</code> separately.
      </p>

      <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
        3. Exact vs. Sampled Profiling
      </h2>
      <p>
        Datasets up to 100,000 rows are evaluated with a full scan and labeled{' '}
        <code className="font-mono">EXACT</code>. Larger datasets use deterministic seeded
        reservoir sampling (<code className="font-mono">mulberry32</code>) and display the sample
        size, seed, estimator, and limitations.
      </p>

      <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
        4. Quality Score Contract
      </h2>
      <p>
        Each quality dimension reports its exact numerator and denominator. When a dimension has zero
        evaluated checks, its score is <code className="font-mono">N/A</code>—never 100%. The
        composite score renormalizes equal weights over assessed dimensions only, and any critical
        rule failure sets <code className="font-mono">Release Blocked</code>.
      </p>

      <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
        5. CLI Usage (CI &amp; Automation)
      </h2>
      <pre className="p-4 rounded-md bg-[var(--color-bg-muted)] font-mono text-xs overflow-x-auto">
{`dataverity profile orders.csv --format json
dataverity validate orders.csv --rules sales_rules.json --format human
dataverity reconcile source.csv target.csv --source-key id --target-key id --value-col amount --policy block
dataverity schema diff baseline.json current.csv
dataverity report orders.csv --rules sales_rules.json --out report.pdf --type pdf`}
      </pre>
      <p>
        Exit codes: <code className="font-mono">0</code> = success,{' '}
        <code className="font-mono">1</code> = rule/reconciliation/breaking-drift failure,{' '}
        <code className="font-mono">2</code> = configuration or execution error.
      </p>
    </DocShell>
  );
}

export function PrivacyPage() {
  return (
    <DocShell title="Privacy Architecture">
      <p>
        Dataverity executes all file parsing, profiling, rule evaluation, reconciliation, and report
        generation locally inside your browser using Web Workers and self-hosted DuckDB-Wasm. Raw
        dataset files and cell values are never uploaded to any server, never sent to third-party
        CDNs, and never placed in URLs or crash reports.
      </p>
      <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
        Local Storage &amp; Shared Devices
      </h2>
      <ul className="list-disc pl-5 space-y-2">
        <li>
          <strong>Ephemeral Raw Data (Default):</strong> Imported dataset rows stay in browser
          session memory and are cleared when you reload or close the tab.
        </li>
        <li>
          <strong>IndexedDB Metadata:</strong> Saving a project stores project metadata in{' '}
          <code className="font-mono">dataverity_db</code>.
        </li>
        <li>
          <strong>Opt-In OPFS Persistence:</strong> You can explicitly opt in to persisting raw
          files locally in the Origin Private File System (<code className="font-mono">dataverity_projects</code>).
          Deleting a project purges IndexedDB, OPFS files, and active worker state.
        </li>
        <li>
          <strong>Shared Devices:</strong> On shared machines, avoid opting into OPFS and delete
          local projects or clear site storage when finished.
        </li>
      </ul>
    </DocShell>
  );
}

export function SecurityPage() {
  return (
    <DocShell title="Security Model &amp; Threat Mitigations">
      <p>
        Every imported file, column header, cell value, and rule regex is treated strictly as
        untrusted data—never executable code.
      </p>
      <ul className="list-disc pl-5 space-y-2">
        <li>
          <strong>Magic-Byte Verification:</strong> Rejects macro-enabled Excel files (
          <code className="font-mono">.xlsm</code>, <code className="font-mono">.xlsb</code>,{' '}
          <code className="font-mono">.xls</code>) and binary null-byte payloads masquerading as
          text.
        </li>
        <li>
          <strong>ZIP Bomb Protection:</strong> Inspects XLSX ZIP central directory headers via{' '}
          <code className="font-mono">fflate</code> before decompression, enforcing size, entry
          count, and compression ratio limits (<code className="font-mono">100:1</code>).
        </li>
        <li>
          <strong>ReDoS Prevention:</strong> All regex rules run through{' '}
          <code className="font-mono">re2js</code> (linear-time RE2 engine) rather than
          backtracking JavaScript <code className="font-mono">RegExp</code>.
        </li>
        <li>
          <strong>CSV Formula Injection Prevention:</strong> Neutralizes leading{' '}
          <code className="font-mono">=</code>, <code className="font-mono">+</code>,{' '}
          <code className="font-mono">-</code>, <code className="font-mono">@</code>, tabs,
          newlines, and full-width equivalents on CSV exports by default.
        </li>
        <li>
          <strong>XSS &amp; Manifest Integrity:</strong> Cell values render strictly as React text
          nodes (no <code className="font-mono">dangerouslySetInnerHTML</code>), strict CSP is
          enforced, and portable <code className="font-mono">.dataverity.json</code> bundles are
          verified with SHA-256 checksums.
        </li>
      </ul>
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
        <li>
          <Link to="/workspace" className="text-[var(--color-primary)] underline">
            Data Profiler
          </Link>{' '}
          — Exact &amp; deterministic-seeded column distributions.
        </li>
        <li>
          <Link to="/workspace" className="text-[var(--color-primary)] underline">
            Data Quality Rules
          </Link>{' '}
          — 15 P0 rule operators with ReDoS-safe regex.
        </li>
        <li>
          <Link to="/workspace" className="text-[var(--color-primary)] underline">
            Data Reconciliation
          </Link>{' '}
          — Exact decimal source-to-target matching.
        </li>
        <li>
          <Link to="/workspace" className="text-[var(--color-primary)] underline">
            Schema Diff
          </Link>{' '}
          — Baseline contract capture and drift detection.
        </li>
      </ul>
    </DocShell>
  );
}

export function ChangelogPage() {
  return (
    <DocShell title="Changelog">
      <p>
        <strong>v0.1.0-alpha:</strong> Completed Phases 0–6 (local ingestion, profiling, rules,
        scoring, reconciliation, schema diff, A4 PDF/JSON/CSV/MD/HTML reports, SBOM, CLI, and
        anomaly/freshness engine).
      </p>
    </DocShell>
  );
}

export function RoadmapPage() {
  return (
    <DocShell title="Roadmap">
      <p>
        <strong>Completed (P0 + P1 CLI/Anomaly):</strong> Browser workbench, CLI, anomaly/freshness.
      </p>
      <p>
        <strong>Planned (P1/P2):</strong> Non-destructive transformation recipes, local read-only DB
        agent, optional self-hosted monitoring, and Fabric/MCP integrations.
      </p>
    </DocShell>
  );
}

export function LicensesPage() {
  return (
    <DocShell title="Open-Source Licenses">
      <p>
        Dataverity original code is licensed under the <strong>MIT License</strong>. Production
        dependencies use permissive MIT, Apache-2.0, and ISC licenses, tracked in{' '}
        <code className="font-mono">docs/release/sbom.cdx.json</code>.
      </p>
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
