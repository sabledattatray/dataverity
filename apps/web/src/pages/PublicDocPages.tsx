import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Database,
  FileCheck2,
  FileText,
  GitCompare,
  Lock,
  Scale,
  ShieldCheck,
  Terminal,
} from 'lucide-react';

function DocShell({
  eyebrow,
  title,
  lead,
  children,
  showCta = true,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  children: React.ReactNode;
  showCta?: boolean;
}) {
  return (
    <article className="max-w-[1160px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
      <header className="max-w-3xl space-y-3 border-b border-[var(--color-border-subtle)] pb-8">
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-primary)]">
            {eyebrow}
          </p>
        )}
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-text-primary)]">
          {title}
        </h1>
        {lead && (
          <p className="text-base sm:text-lg text-[var(--color-text-secondary)] leading-relaxed">
            {lead}
          </p>
        )}
      </header>

      <div className="space-y-8 text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
        {children}
      </div>

      {showCta && (
        <section className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
              Ready to inspect your dataset locally?
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Runs inside your browser&apos;s Web Workers with zero server uploads.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/workspace"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-[var(--color-primary)] text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]"
            >
              <span>Open DataVerity</span>
              <ArrowRight className="w-4 h-4" aria-hidden={true} />
            </Link>
            <Link
              to="/workspace?demo=retail-orders"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-muted)]"
            >
              Try sample dataset
            </Link>
          </div>
        </section>
      )}
    </article>
  );
}

export function FeaturesPage() {
  const items = [
    {
      icon: Database,
      title: 'Multi-Format Local Ingestion',
      body: 'Import CSV, TSV, XLSX (cached values only, ZIP-bomb guarded via fflate), JSON (nested paths + depth limit 32), NDJSON (line-level error tracking), and Parquet (pure-JS hyparquet with zero external network fetches).',
    },
    {
      icon: FileCheck2,
      title: 'Profiling & Virtualized Explorer',
      body: 'Full-scan EXACT profiling up to 100k rows and deterministic mulberry32 reservoir sampling beyond. Computes Welford mean/stddev, quantiles, histograms, null vs. blank counts, duplicate row groups, and invalid type conversions.',
    },
    {
      icon: ShieldCheck,
      title: '17 Rule Operators & Scorecard',
      body: 'Evaluate not-null, not-blank, single/composite unique keys, accepted values, numeric/date ranges, ReDoS-safe regex (re2js), AST cross-column expressions, functional dependencies, conditional required, foreign keys, and exact-decimal aggregates with adaptive precision and N/A for zero-denominator dimensions.',
    },
    {
      icon: Scale,
      title: 'Exact-Decimal Reconciliation',
      body: 'Reconcile source vs. target datasets using decimal.js arithmetic, configurable tolerances, duplicate/null key pre-checks, and 1:1 ambiguity blocking with row-count conservation checks.',
    },
    {
      icon: GitCompare,
      title: 'Schema Contracts & Drift',
      body: 'Capture baseline schemas and deterministically detect added, removed, reordered, nullability-changed, and widened/narrowed column types—plus impacted rule IDs.',
    },
    {
      icon: FileText,
      title: 'Audit-Ready Reports & CLI Parity',
      body: 'Export A4 executive PDFs (pdf-lib with repeating headers, page numbers, and masked samples by default), JSON, OWASP formula-safe CSV, Markdown, and accessible HTML—or run the same engine via @dataverity/cli.',
    },
  ];

  return (
    <DocShell
      eyebrow="CAPABILITIES"
      title="Features &amp; Capabilities"
      lead="End-to-end local data quality engineering across browser Web Workers and a matching Node.js CLI."
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-2.5"
            >
              <Icon className="w-5 h-5 text-[var(--color-primary)]" aria-hidden={true} />
              <h2 className="text-base font-semibold text-[var(--color-text-primary)]">{item.title}</h2>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{item.body}</p>
            </div>
          );
        })}
      </div>
      <p className="max-w-[72ch]">
        Explore the <Link to="/docs" className="text-[var(--color-primary)] underline">Documentation</Link> for
        CLI examples and quality score contracts, or review our{' '}
        <Link to="/security" className="text-[var(--color-primary)] underline">Security Model</Link> and{' '}
        <Link to="/privacy" className="text-[var(--color-primary)] underline">Privacy Architecture</Link>.
      </p>
    </DocShell>
  );
}

export function DocsPage() {
  return (
    <DocShell
      eyebrow="DOCUMENTATION"
      title="Documentation &amp; Usage Guide"
      lead="Practical reference for browser profiling, null/blank semantics, quality score denominators, and CI automation."
    >
      <div className="max-w-[72ch] space-y-8">
        <section className="space-y-2">
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
            1. Getting Started in the Browser
          </h2>
          <p>
            Open the <Link to="/workspace" className="text-[var(--color-primary)] underline">Local Workbench</Link>{' '}
            to import a CSV, TSV, XLSX, JSON, NDJSON, or Parquet file from disk, or launch the{' '}
            <Link to="/workspace?demo=retail-orders" className="text-[var(--color-primary)] underline">
              Retail Orders Synthetic Demo
            </Link>{' '}
            to inspect duplicate keys, invalid dates, negative quantities, null/blank tokens, and
            leading-zero customer codes.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
            2. Null vs. Blank Semantics
          </h2>
          <p>
            DataVerity distinguishes configured null tokens (empty string <code className="font-mono">&quot;&quot;</code>,{' '}
            <code className="font-mono">NULL</code>, <code className="font-mono">NA</code>,{' '}
            <code className="font-mono">N/A</code>, <code className="font-mono">NaN</code>) from
            whitespace-only strings (such as <code className="font-mono">&quot;   &quot;</code>),
            reporting <code className="font-mono">nullCount</code> and{' '}
            <code className="font-mono">blankCount</code> separately. Leading-zero IDs (such as{' '}
            <code className="font-mono">00101</code>) and large integers remain strings by default.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
            3. Exact vs. Sampled Profiling
          </h2>
          <p>
            Datasets up to 100,000 rows are evaluated with a full scan and labeled{' '}
            <code className="font-mono">EXACT</code>. Larger datasets use deterministic seeded
            reservoir sampling (<code className="font-mono">mulberry32</code>) and display the sample
            size, seed, estimator, and limitations.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
            4. Quality Score Contract
          </h2>
          <p>
            Each quality dimension reports its exact numerator and denominator. When a dimension has
            zero evaluated checks, its score is <code className="font-mono">N/A</code>—never 100%.
            The composite score renormalizes equal weights over assessed dimensions only, and any
            critical rule failure sets <code className="font-mono">Release Blocked</code>.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
            5. CLI Usage (CI &amp; Automation)
          </h2>
          <pre
            aria-label="DataVerity CLI usage examples"
            className="p-4 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-muted)] font-mono text-xs whitespace-pre-wrap break-words text-[var(--color-text-primary)]"
          >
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
        </section>
      </div>
    </DocShell>
  );
}

export function PrivacyPage() {
  return (
    <DocShell
      eyebrow="PRIVACY ARCHITECTURE"
      title="Privacy Architecture"
      lead="Zero server uploads, zero external CDN requests, and ephemeral raw data by default."
    >
      <div className="max-w-[72ch] space-y-6">
        <p>
          DataVerity executes all file parsing, profiling, rule evaluation, reconciliation, and
          report generation locally inside your browser using Web Workers and pure-JS parsers
          (including <code className="font-mono">hyparquet</code> for Parquet). Raw dataset files
          and cell values are never uploaded to any server, never sent to third-party CDNs, and
          never placed in URLs or crash reports.
        </p>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
            Local Storage &amp; Shared Devices
          </h2>
          <ul className="list-disc pl-5 space-y-2.5">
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
        </section>

          <p className="text-xs text-[var(--color-text-muted)]">
            Note: Self-hosted deployments load static application assets from your hosting origin,
            and outbound documentation/GitHub links open external destinations when clicked.
            DataVerity does not claim regulatory certification; review our{' '}
            <Link to="/security" className="text-[var(--color-primary)] underline">Security Model</Link>{' '}
            for parser hardening and Content Security Policy details.
          </p>
      </div>
    </DocShell>
  );
}

export function SecurityPage() {
  const controls = [
    {
      title: 'Magic-Byte Verification',
      body: 'Rejects macro-enabled Excel files (.xlsm, .xlsb, .xls) and binary null-byte payloads masquerading as text before parsing.',
    },
    {
      title: 'ZIP Bomb Protection',
      body: 'Inspects XLSX ZIP central directory headers via fflate before decompression, enforcing size, entry count, and 100:1 compression ratio limits.',
    },
    {
      title: 'ReDoS Prevention',
      body: 'All regex rules run through re2js (linear-time RE2 engine) rather than backtracking JavaScript RegExp.',
    },
    {
      title: 'CSV Formula Injection Prevention',
      body: 'Neutralizes leading =, +, -, @, tabs, newlines, and full-width equivalents on CSV exports by default.',
    },
    {
      title: 'XSS & Manifest Integrity',
      body: 'Cell values render strictly as React text nodes (no dangerouslySetInnerHTML), strict CSP is enforced, and portable .dataverity.json bundles are verified with SHA-256 checksums.',
    },
    {
      title: 'Supply-Chain Transparency',
      body: 'Dependencies are audited via pnpm audit (0 high/critical findings) and tracked in a CycloneDX 1.5 SBOM (docs/release/sbom.cdx.json).',
    },
  ];

  return (
    <DocShell
      eyebrow="SECURITY MODEL"
      title="Security Model &amp; Threat Mitigations"
      lead="Every imported file, column header, cell value, and rule regex is treated strictly as untrusted data—never executable code."
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {controls.map((c) => (
          <div
            key={c.title}
            className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-1.5"
          >
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[var(--color-primary)]" aria-hidden={true} />
              <h2 className="text-base font-semibold text-[var(--color-text-primary)]">{c.title}</h2>
            </div>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{c.body}</p>
          </div>
        ))}
      </div>
      <p className="max-w-[72ch]">
        Review our <Link to="/privacy" className="text-[var(--color-primary)] underline">Privacy Architecture</Link>{' '}
        or inspect the security policy in{' '}
        <a
          href="https://github.com/sabledattatray/dataverity/blob/main/SECURITY.md"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--color-primary)] underline"
        >
          SECURITY.md
        </a>
        .
      </p>
    </DocShell>
  );
}

export function ToolsPage() {
  const tools = [
    {
      name: 'Data Profiler',
      href: '/workspace?demo=retail-orders',
      summary: 'Exact and deterministic-seeded column distributions, null/blank counts, quantiles, and duplicate detection.',
    },
    {
      name: 'Data Quality Rules',
      href: '/workspace?demo=retail-orders',
      summary: '15 deterministic rule operators with ReDoS-safe RE2 regex, composite keys, and transparent N/A scorecards.',
    },
    {
      name: 'Data Reconciliation',
      href: '/workspace',
      summary: 'Exact-decimal source-to-target matching via decimal.js with 1:1 ambiguity blocking and count conservation.',
    },
    {
      name: 'Schema Diff',
      href: '/workspace',
      summary: 'Baseline schema contract capture and deterministic drift classification with impacted rule tracking.',
    },
  ];

  return (
    <DocShell
      eyebrow="WORKBENCH TOOLS"
      title="DataVerity Workbench Tools"
      lead="Four integrated analytical tools running locally in dedicated Web Workers and matched in @dataverity/cli."
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {tools.map((t) => (
          <div
            key={t.name}
            className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-2"
          >
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">{t.name}</h2>
            <p className="text-sm text-[var(--color-text-secondary)]">{t.summary}</p>
            <Link to={t.href} className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-primary)] hover:underline">
              <span>Launch in Workbench</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden={true} />
            </Link>
          </div>
        ))}
      </div>
    </DocShell>
  );
}

export function ChangelogPage() {
  return (
    <DocShell
      eyebrow="RELEASE HISTORY"
      title="Changelog"
      lead="Verified milestones and stabilization updates for DataVerity."
    >
      <div className="max-w-[72ch] space-y-6">
        <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">v0.1.0-alpha.5</h2>
            <span className="text-xs font-mono text-[var(--color-text-muted)]">2026-12-06</span>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-sm">
            <li>Preserved raw profiling completeness precision in JSON exports and added adaptive percentage formatting across the workbench, PDF, HTML, and Markdown reports.</li>
            <li>Upgraded the client-side PDF evidence report with Precision Blue KPI cards, dimension &amp; violation bar charts, throughput metrics, and deterministic remediation recommendations.</li>
            <li>Launched <code className="font-mono">/compare</code>, refined homepage product positioning, and completed Alpha.5 stabilization verification.</li>
          </ul>
        </section>

        <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">v0.1.0-alpha.4</h2>
            <span className="text-xs font-mono text-[var(--color-text-muted)]">2026-12-06</span>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-sm">
            <li>Lifted rule packs, validation lifecycle state, and schema baselines to session-level <code className="font-mono">WorkspacePage</code> ownership so tab navigation and profiling mode switches never reset rules.</li>
            <li>Added stale-result protection (<code className="font-mono">validationRevisionRef</code>), duplicate-safe rule IDs (<code className="font-mono">createUniqueRuleId</code>), separate numeric min/max bounds, AST/FD validation, in-place editing, and undoable deletion.</li>
            <li>Verified across Chromium, Firefox, and WebKit with zero external network leaks.</li>
          </ul>
        </section>

        <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">v0.1.0-alpha.1</h2>
            <span className="text-xs font-mono text-[var(--color-text-muted)]">2026-12-06</span>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-sm">
            <li>Implemented flat ESLint across all 8 workspace packages with TypeScript, React Hooks, and JSX-a11y rules.</li>
            <li>Replaced external DuckDB Parquet extension fetches with pure-JS <code className="font-mono">hyparquet</code> for zero-network Parquet ingestion.</li>
            <li>Added collision-free duplicate/empty column header disambiguation in <code className="font-mono">inferSchema</code>.</li>
            <li>Extracted <code className="font-mono">WorkerJobCoordinator</code> with cancellation, stale-response, and recovery tests.</li>
            <li>Pre-rendered 10 public SEO routes, <code className="font-mono">og-image.png</code>, <code className="font-mono">sitemap.xml</code>, <code className="font-mono">404.html</code>, <code className="font-mono">_headers</code>, and <code className="font-mono">.htaccess</code>.</li>
            <li>Verified 40 unit/integration tests, 33/33 cross-browser E2E tests, and live deployment on <code className="font-mono">https://dataverity.dattasable.com/</code>.</li>
          </ul>
        </section>

        <p className="text-sm">
          Full release history is maintained in{' '}
          <a
            href="https://github.com/sabledattatray/dataverity/blob/main/CHANGELOG.md"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--color-primary)] underline"
          >
            CHANGELOG.md on GitHub
          </a>
          .
        </p>
      </div>
    </DocShell>
  );
}

export function RoadmapPage() {
  return (
    <DocShell
      eyebrow="ROADMAP"
      title="Public Roadmap"
      lead="Implemented P0/P1 capabilities and upcoming engineering milestones."
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-3">
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
            Implemented (v0.1.0-alpha.5)
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-sm">
            <li>Local CSV, TSV, XLSX, JSON, NDJSON, and Parquet ingestion</li>
            <li>Welford-stable exact &amp; seeded-sampled profiling</li>
            <li>15 P0 rule operators, quality scorecard, and run snapshots</li>
            <li>Exact-decimal reconciliation &amp; schema contract diffing</li>
            <li>A4 PDF, JSON, CSV, Markdown, and HTML evidence reports</li>
            <li><code className="font-mono">@dataverity/cli</code> and anomaly/freshness engine</li>
          </ul>
        </section>

        <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-3">
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
            Planned (Before &amp; Beyond v1.0.0)
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-sm">
            <li>Manual NVDA, VoiceOver, and Narrator accessibility UAT (gate for <code className="font-mono">v1.0.0</code>)</li>
            <li>Non-destructive transformation recipes with audit trail</li>
            <li>Local read-only database inspection agent</li>
            <li>Optional self-hosted monitoring &amp; Fabric/MCP integrations</li>
          </ul>
        </section>
      </div>
    </DocShell>
  );
}

export function LicensesPage() {
  return (
    <DocShell
      eyebrow="LICENSING"
      title="Open-Source Licenses"
      lead="Permissive MIT licensing for DataVerity and transparent tracking of production dependencies."
    >
      <div className="max-w-[72ch] space-y-4">
        <p>
          DataVerity original source code is licensed under the <strong>MIT License</strong>.
          Production dependencies use permissive MIT, Apache-2.0, and ISC licenses, tracked in our
          CycloneDX 1.5 Software Bill of Materials (<code className="font-mono">docs/release/sbom.cdx.json</code>).
        </p>
        <p>
          Inspect{' '}
          <a
            href="https://github.com/sabledattatray/dataverity/blob/main/LICENSE"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--color-primary)] underline"
          >
            LICENSE
          </a>{' '}
          and{' '}
          <a
            href="https://github.com/sabledattatray/dataverity/blob/main/docs/release/sbom.cdx.json"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--color-primary)] underline"
          >
            sbom.cdx.json
          </a>{' '}
          on GitHub.
        </p>
      </div>
    </DocShell>
  );
}

export function NotFoundPage() {
  return (
    <DocShell
      eyebrow="404"
      title="Page Not Found"
      lead="The requested DataVerity page does not exist."
      showCta={false}
    >
      <div className="flex flex-wrap items-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-[var(--color-primary)] text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]"
        >
          Return to DataVerity home
        </Link>
        <Link
          to="/workspace"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-muted)]"
        >
          <Terminal className="w-4 h-4" aria-hidden={true} />
          <span>Open Workbench</span>
        </Link>
      </div>
    </DocShell>
  );
}
