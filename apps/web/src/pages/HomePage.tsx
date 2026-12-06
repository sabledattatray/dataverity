import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Cpu,
  Database,
  ExternalLink,
  FileCheck2,
  FileText,
  GitCompare,
  Layers,
  Lock,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Zap,
} from 'lucide-react';
import { DATAVERITY_CAPABILITIES } from '@dataverity/contracts';
import rootPkg from '../../../../package.json';
import {
  ECOSYSTEM_COMPARISON_ROWS,
  ECOSYSTEM_LAST_REVIEWED,
  SYNTHETIC_WORKLOAD_OBSERVATIONS,
} from '../data/ecosystemComparison.js';

const REPO_URL = 'https://github.com/sabledattatray/dataverity';
const APP_VERSION = `v${rootPkg.version}`;

const CAPABILITIES = [
  {
    id: 'ingestion',
    icon: Database,
    name: '1. Multi-format local ingestion',
    benefit: 'Catch encoding, delimiter, and leading-zero bugs before modeling begins.',
    summary:
      'Parse CSV, TSV, XLSX, JSON, NDJSON, and Parquet directly in browser memory. Leading-zero identifiers (such as 00101) and large integers stay strings by default with explicit type overrides.',
    techDetail:
      'Magic-byte inspection rejects macro-enabled Excel (.xlsm, .xlsb, .xls), fflate inspects ZIP central directories before XLSX decompression (100:1 ratio limit), JSON caps nesting depth at 32, and pure-JS hyparquet reads UNCOMPRESSED/SNAPPY Parquet with zero external network fetches.',
    linkTo: '/docs',
    linkLabel: 'Ingestion & format docs',
  },
  {
    id: 'profiling',
    icon: FileCheck2,
    name: '2. Data profiling and exploration',
    benefit: 'Understand column distributions, nulls vs. blanks, and duplicate keys in seconds.',
    summary:
      'Full-scan EXACT profiling up to 100,000 rows and deterministic seeded sampling above that threshold. Inspect histograms, quantiles, invalid conversions, and browse rows in a virtualized grid.',
    techDetail:
      'Computes single-pass Welford mean and standard deviation, distinguishes configured null tokens from whitespace-only blanks, uses @tanstack/react-virtual for smooth scrolling, and exports formula-safe CSV.',
    linkTo: '/tools',
    linkLabel: 'Explore profiling tools',
  },
  {
    id: 'rules',
    icon: ShieldCheck,
    name: '3. Quality rules and scorecards',
    benefit: 'Enforce transparent pass/fail gates with honest denominators.',
    summary:
      `Evaluate ${DATAVERITY_CAPABILITIES.validationOperators.count} deterministic rule operators across completeness, uniqueness, validity, consistency, and timeliness. Dimensions with zero evaluated checks report N/A rather than an inflated 100%.`,
    techDetail:
      'Supports single/composite unique keys, accepted values, numeric/date bounds, linear-time regex via re2js (ReDoS-safe), cross-column comparisons, conditional required, foreign keys, and exact-decimal aggregates.',
    linkTo: '/features',
    linkLabel: `View all ${DATAVERITY_CAPABILITIES.validationOperators.count} rule operators`,
  },
  {
    id: 'reconciliation',
    icon: Scale,
    name: '4. Exact-decimal reconciliation',
    benefit: 'Compare source and target ledgers without floating-point rounding drift.',
    summary:
      'Match source and target datasets by key, pre-check duplicate and null keys, apply configurable tolerances, and verify row-count conservation checks across matched and unmatched records.',
    techDetail:
      'Powered by decimal.js exact arithmetic with 1:1 ambiguity blocking or explicit aggregate_sum / first_occurrence policies.',
    linkTo: '/tools',
    linkLabel: 'Reconciliation workflow',
  },
  {
    id: 'schema-diff',
    icon: GitCompare,
    name: '5. Schema contracts and drift detection',
    benefit: 'Spot breaking upstream column changes before dashboards or pipelines fail.',
    summary:
      'Capture a baseline schema contract from any verified dataset and deterministically classify added, removed, reordered, nullability-changed, and widened or narrowed types.',
    techDetail:
      'Outputs impacted rule IDs alongside breaking vs. non-breaking drift classifications for CI gating.',
    linkTo: '/features',
    linkLabel: 'Schema contract details',
  },
  {
    id: 'reports-cli',
    icon: FileText,
    name: '6. Reproducible reports and CLI automation',
    benefit: 'Share masked audit evidence and run identical checks in CI.',
    summary:
      'Generate client-side A4 executive PDFs, JSON, formula-safe CSV, Markdown, and HTML reports, or automate the same validation engine in Node.js pipelines using @dataverity/cli.',
    techDetail:
      'Client-side PDF generation via pdf-lib masks sample cell values by default. Portable .dataverity.json project bundles include SHA-256 integrity verification. CLI returns exit codes 0 (pass), 1 (defect), or 2 (error).',
    linkTo: '/docs',
    linkLabel: 'CLI & report reference',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Import',
    desc: 'Load CSV, TSV, XLSX, JSON, NDJSON, or Parquet from disk—or open the synthetic demo.',
    to: '/workspace',
  },
  {
    step: '02',
    title: 'Profile',
    desc: 'Inspect exact or seeded-sampled distributions, nulls vs. blanks, and duplicate keys.',
    to: '/workspace?demo=retail-orders',
  },
  {
    step: '03',
    title: 'Validate & Reconcile',
    desc: `Run ${DATAVERITY_CAPABILITIES.validationOperators.count} rule operators, check schema drift, and reconcile source-to-target totals.`,
    to: '/tools',
  },
  {
    step: '04',
    title: 'Export',
    desc: 'Download masked A4 PDF, JSON, CSV, Markdown, or HTML evidence—or automate via CLI.',
    to: '/docs',
  },
];

const WHY_DATAVERITY = [
  {
    id: 'privacy',
    icon: Lock,
    title: 'Privacy-First Data Validation',
    body: 'Validate datasets using browser-local processing without uploading raw records to a remote processing service. Imported rows stay in tab memory by default; OPFS project persistence is strictly opt-in.',
    links: [
      { to: '/privacy', label: 'Privacy Architecture' },
      { to: '/security', label: 'Security Model' },
    ],
  },
  {
    id: 'zero-install',
    icon: Zap,
    title: 'Zero Installation',
    body: 'Start using the browser workbench immediately without installing Python, Docker, Spark, database servers, or cloud infrastructure. Open a file from disk and inspect it in seconds.',
    links: [{ to: '/workspace', label: 'Open Workbench' }],
  },
  {
    id: 'oss',
    icon: ShieldCheck,
    title: 'Free and Open Source',
    body: 'DataVerity is MIT-licensed. Inspect the source code, contribute improvements, or self-host static builds and CLI checks subject to your own hosting or compute infrastructure.',
    links: [{ to: '/licenses', label: 'MIT License & Notices' }],
  },
  {
    id: 'performance',
    icon: Cpu,
    title: 'High-Performance Browser Processing',
    body: 'Dataset parsing, Welford profiling, rule evaluation, and reconciliation run off the main UI thread in browser Web Workers. Engine-only tests profiled 100k rows in ~176–208 ms (EXACT) and 1M rows in ~579–635 ms (SAMPLED) on a desktop workstation.',
    links: [{ to: '/docs', label: 'Methodology & Limits' }],
  },
  {
    id: 'unified',
    icon: Layers,
    title: 'Unified Data Quality Workbench',
    body: 'Combines dataset ingestion, schema inference, profiling, 17 validation rule operators, reusable JSON rule packs, quality scorecards, exact-decimal financial reconciliation, schema drift detection, data exploration, and PDF/JSON/CSV/HTML/Markdown exports.',
    links: [{ to: '/features', label: 'Explore All Features' }],
  },
  {
    id: 'gates',
    icon: ShieldAlert,
    title: 'Business-Critical Quality Gates',
    body: 'High composite scores do not automatically indicate release readiness. Critical rule failures explicitly block dataset release even when the overall quality score remains above 99%.',
    links: [{ to: '/compare', label: 'Compare Approaches' }],
  },
];

const WORKFLOW_ROLES = [
  {
    title: 'Data Analysts',
    desc: 'Validate unfamiliar CSV and spreadsheet datasets before performing analysis—catching nulls, blanks, and type conflicts early.',
  },
  {
    title: 'Power BI Developers',
    desc: 'Check source data quality, duplicate keys, and stripped leading zeros before creating semantic models and dashboards.',
  },
  {
    title: 'MIS Professionals',
    desc: 'Identify missing identifiers, duplicate records, and inconsistent operational reporting data with formula-safe CSV exports.',
  },
  {
    title: 'Data Engineers',
    desc: 'Verify schemas, baseline contracts, Parquet/NDJSON staging files, and dataset consistency locally or in CI via @dataverity/cli.',
  },
  {
    title: 'Finance & Banking Teams',
    desc: 'Evaluate financial balances, loan bounds, date sequences, and exact-decimal reconciliation results without floating-point drift.',
  },
  {
    title: 'Logistics Teams',
    desc: 'Validate shipment records, tracking identifiers, status enumerations, and numeric bounds using custom reusable rule packs.',
  },
  {
    title: 'BI Consultants',
    desc: 'Perform repeatable client dataset assessments using portable JSON rule packs and masked A4 PDF or HTML evidence reports.',
  },
];

const FAQS = [
  {
    q: 'What is DataVerity?',
    a: 'DataVerity is an independent, local-first, open-source data quality, profiling, reconciliation, schema-contract, and reporting workbench running in your browser and as a Node.js CLI.',
  },
  {
    q: 'Is DataVerity free?',
    a: 'Yes. DataVerity is free and open source under the permissive MIT License, with no account required.',
  },
  {
    q: 'Does DataVerity upload my files?',
    a: 'No. Dataset ingestion, Web Worker profiling, rule evaluation, reconciliation, and client-side report generation run locally in your browser. Raw files are not uploaded to any server.',
  },
  {
    q: 'Which file formats are supported?',
    a: 'CSV, TSV, XLSX (cached values only; macro-enabled .xlsm/.xlsb/.xls are rejected), JSON, NDJSON, and Parquet (UNCOMPRESSED and SNAPPY codecs via pure-JS hyparquet).',
  },
  {
    q: 'Can DataVerity process large datasets?',
    a: 'Browser tabs have finite memory. Configurable resource budgets (150 MB CSV/NDJSON/Parquet, 50 MB compressed / 250 MB uncompressed XLSX) protect tab stability, and datasets above 100,000 rows switch to deterministic seeded sampling.',
  },
  {
    q: 'What is the difference between exact and sampled profiling?',
    a: 'Datasets up to 100,000 rows undergo a full scan labeled EXACT. Larger datasets use a deterministic 100,000-row mulberry32 reservoir labeled SAMPLED with seed and limitations displayed.',
  },
  {
    q: 'Can DataVerity reconcile financial data?',
    a: 'Yes. Reconciliation uses decimal.js exact arithmetic rather than IEEE-754 floats, pre-checks duplicate and null keys, enforces 1:1 ambiguity blocking by default, and reports row-count conservation checks.',
  },
  {
    q: 'Can I automate validation in CI?',
    a: 'Yes. Install or run @dataverity/cli (dataverity profile, validate, reconcile, schema diff, report) with deterministic exit codes 0, 1, and 2.',
  },
  {
    q: 'Where is locally persisted data stored?',
    a: 'By default, imported rows live only in browser session memory and clear on tab reload or close. Saving a project stores metadata in IndexedDB (dataverity_db), while raw file persistence in OPFS (dataverity_projects) is strictly opt-in and user-deletable.',
  },
  {
    q: 'Which browsers are supported?',
    a: 'Verified in automated cross-browser Playwright E2E tests across Chromium, Firefox, and WebKit.',
  },
  {
    q: 'What are the current alpha limitations?',
    a: `DataVerity (${APP_VERSION}) is in alpha. Manual screen-reader UAT (NVDA, VoiceOver, Narrator) is pending before v1.0.0, Parquet supports UNCOMPRESSED/SNAPPY codecs only, and browser memory limits apply.`,
  },
  {
    q: 'How can I contribute?',
    a: 'Read CONTRIBUTING.md on GitHub, open issues with reproducible fixtures, or submit pull requests for rules, adapters, and accessibility improvements.',
  },
];

export function HomePage() {
  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12 space-y-16 sm:space-y-24">
      {/* 1. Hero (Precision Blue 48/52 composition) */}
      <section className="dv-hero-backdrop relative rounded-[var(--dv-radius-2xl)] border border-[var(--dv-border)] px-6 py-10 sm:px-10 sm:py-14 lg:px-12 lg:py-16 overflow-hidden shadow-[var(--dv-shadow-sm)]">
        <div className="dv-tech-grid pointer-events-none absolute inset-0 opacity-30" aria-hidden={true} />
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="inline-flex items-center gap-2 rounded-full border border-[var(--dv-primary)]/20 bg-[var(--dv-surface-brand)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--dv-primary)]">
              {APP_VERSION} (Alpha) · MIT Open Source · Browser-Local
            </p>
            <h1 className="font-sans text-4xl sm:text-5xl lg:text-[64px] font-extrabold tracking-tight leading-[1.06]">
              <span className="block text-[var(--dv-text-primary)]">Trust your data.</span>
              <span className="block text-[var(--dv-primary)]">Trust your decisions.</span>
            </h1>
            <p className="text-base sm:text-lg text-[var(--dv-text-secondary)] leading-relaxed max-w-xl">
              <strong>DataVerity</strong> is the open-source, privacy-first data quality &amp;
              reliability engineering workbench. Profile, validate, reconcile and verify datasets
              directly in your browser—without complex infrastructure or uploading raw datasets for
              remote processing.
            </p>
            <p className="text-xs sm:text-sm font-medium text-[var(--dv-text-primary)]">
              No installation. No subscription. Browser-local data processing.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/workspace"
                className="inline-flex items-center gap-2 px-6 py-3 min-h-[48px] rounded-[var(--dv-radius-md)] text-sm font-semibold bg-[var(--dv-primary)] text-[var(--dv-primary-foreground)] hover:bg-[var(--dv-primary-hover)] active:bg-[var(--dv-primary-active)] shadow-[var(--dv-shadow-sm)] transition-colors duration-[var(--dv-duration-fast)]"
              >
                <span>Open Workbench</span>
                <ArrowRight className="w-4 h-4" aria-hidden={true} />
              </Link>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[48px] rounded-[var(--dv-radius-md)] text-sm font-semibold border border-[var(--dv-border-strong)] bg-[var(--dv-surface)] text-[var(--dv-text-primary)] hover:bg-[var(--dv-surface-hover)] transition-colors duration-[var(--dv-duration-fast)]"
              >
                <span>View on GitHub</span>
                <ExternalLink className="w-4 h-4" aria-hidden={true} />
              </a>
              <Link
                to="/features"
                className="inline-flex items-center gap-1 px-3 py-2.5 rounded-[var(--dv-radius-md)] text-sm font-semibold text-[var(--dv-primary)] hover:underline"
              >
                <span>Explore Features</span>
                <ChevronRight className="w-4 h-4" aria-hidden={true} />
              </Link>
            </div>

            <ul className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs sm:text-sm text-[var(--dv-text-muted)]">
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--dv-primary)]" aria-hidden={true} />
                <span>No account required</span>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--dv-primary)]" aria-hidden={true} />
                <span>MIT licensed</span>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--dv-primary)]" aria-hidden={true} />
                <span>Browser-local processing</span>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--dv-primary)]" aria-hidden={true} />
                <span>No server-side dataset upload required</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-[var(--dv-radius-xl)] border border-[var(--dv-border)] bg-[var(--dv-surface-elevated)] overflow-hidden shadow-[var(--dv-shadow-lg)]">
              <img
                src="/images/hero-workbench.jpg"
                alt="DataVerity browser-local workbench 3D illustration showing data quality gauge, profiling distribution bars, verified dataset rows, and trust shield"
                width={1200}
                height={896}
                loading="eager"
                decoding="async"
                className="dv-hero-img-light w-full h-auto"
              />
              <img
                src="/images/hero-workbench-dark.jpg"
                alt="DataVerity dark-mode browser-local workbench 3D illustration showing data quality gauge, profiling distribution bars, verified dataset rows, and trust shield"
                width={1200}
                height={896}
                loading="eager"
                decoding="async"
                className="dv-hero-img-dark w-full h-auto"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Product Demonstration + 3. Supported Formats Strip */}
      <section aria-labelledby="demo-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 id="demo-heading" className="text-2xl font-semibold text-[var(--color-text-primary)]">
              Inspect, validate, and score datasets locally
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Live workbench view showing rule validation and transparent quality scoring.
            </p>
          </div>
          <Link
            to="/workspace?demo=retail-orders"
            className="text-sm font-medium text-[var(--color-primary)] hover:underline shrink-0"
          >
            Run this synthetic dataset in browser →
          </Link>
        </div>

        <figure className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] overflow-hidden shadow-sm">
          <img
            src="/screenshots/workspace-retail-orders.png"
            alt="DataVerity Local Workbench displaying the synthetic retail_orders_synthetic.csv dataset, composite quality score, release blocker status, and failing rule counts"
            width={1280}
            height={760}
            decoding="async"
            className="dv-hero-img-light w-full h-auto"
          />
          <img
            src="/screenshots/workspace-retail-orders-dark.png"
            alt="DataVerity Local Workbench in dark mode displaying the synthetic retail_orders_synthetic.csv dataset, composite quality score, release blocker status, and failing rule counts"
            width={1280}
            height={760}
            decoding="async"
            className="dv-hero-img-dark w-full h-auto"
          />
          <figcaption className="px-4 py-3 border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-muted)] text-xs text-[var(--color-text-secondary)]">
            <strong>Synthetic Demo Dataset:</strong> Captured from{' '}
            <code className="font-mono">retail_orders_synthetic.csv</code> in the DataVerity
            workbench—showing rule validation results, composite quality score (with explicit
            denominators), and release blocker status.
          </figcaption>
        </figure>

        {/* Supported Formats Strip */}
        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[var(--color-text-primary)]">
              Supported formats:
            </span>
            {['CSV', 'TSV', 'XLSX', 'JSON', 'NDJSON', 'Parquet'].map((fmt) => (
              <span
                key={fmt}
                className="font-mono text-xs px-2.5 py-1 rounded border border-[var(--color-border-subtle)] bg-[var(--color-bg-muted)] text-[var(--color-text-primary)]"
              >
                {fmt}
              </span>
            ))}
          </div>
          <div className="text-xs text-[var(--color-text-muted)] flex flex-wrap items-center gap-3">
            <span>XLSX cached values only; Parquet UNCOMPRESSED/SNAPPY.</span>
            <Link to="/docs" className="text-[var(--color-primary)] hover:underline font-medium">
              Format docs &amp; limits
            </Link>
          </div>
        </div>
      </section>

      {/* 3.5 Why DataVerity? (6 Core Pillars) */}
      <section aria-labelledby="why-heading" className="space-y-8">
        <div className="max-w-3xl space-y-2">
          <h2 id="why-heading" className="text-2xl sm:text-3xl font-semibold text-[var(--color-text-primary)]">
            Why DataVerity?
          </h2>
          <p className="text-sm sm:text-base text-[var(--color-text-secondary)]">
            Built for data analysts, Power BI developers, MIS professionals, data engineers, finance
            teams, and BI consultants who need practical data quality verification without
            unnecessary infrastructure.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {WHY_DATAVERITY.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.id}
                className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="inline-flex p-2 rounded-md bg-[var(--color-bg-muted)] text-[var(--color-primary)]">
                    <Icon className="w-5 h-5" aria-hidden={true} />
                  </div>
                  <h3 className="text-base font-semibold text-[var(--color-text-primary)]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    {item.body}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 pt-2 text-xs font-medium">
                  {item.links.map((lnk) => (
                    <Link
                      key={lnk.to}
                      to={lnk.to}
                      className="inline-flex items-center gap-1 text-[var(--color-primary)] hover:underline"
                    >
                      <span>{lnk.label}</span>
                      <ArrowRight className="w-3 h-3" aria-hidden={true} />
                    </Link>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3.6 Practical Product Demonstration: Why a 99.98% Quality Score Can Still Fail */}
      <section
        aria-labelledby="score-gate-heading"
        className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-6 sm:p-8 space-y-6"
      >
        <div className="max-w-3xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-danger)]">
            RELEASE GOVERNANCE DEMONSTRATION
          </p>
          <h2 id="score-gate-heading" className="text-2xl sm:text-3xl font-semibold text-[var(--color-text-primary)]">
            Why a 99.98% Quality Score Can Still Fail
          </h2>
          <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
            An aggregate quality score can conceal a small number of serious business-critical
            defects. DataVerity separates quality scoring from release governance so critical
            failures cannot be ignored simply because the overall score is high.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-muted)] p-4">
            <div className="text-xs text-[var(--color-text-muted)]">Records Validated</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[var(--color-text-primary)] mt-1">
              250,000
            </div>
          </div>
          <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-muted)] p-4">
            <div className="text-xs text-[var(--color-text-muted)]">Composite Score</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[var(--color-text-primary)] mt-1">
              99.98%
            </div>
          </div>
          <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-muted)] p-4">
            <div className="text-xs text-[var(--color-text-muted)]">Violation Events</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[var(--color-text-primary)] mt-1">
              236
            </div>
          </div>
          <div className="rounded-lg border border-[var(--color-danger)]/40 bg-[var(--color-danger-bg)] p-4">
            <div className="text-xs text-[var(--color-text-secondary)]">Critical Rules Failed</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[var(--color-danger)] mt-1">
              3
            </div>
          </div>
          <div className="rounded-lg border border-[var(--color-danger)]/40 bg-[var(--color-danger-bg)] p-4 col-span-2 sm:col-span-1">
            <div className="text-xs text-[var(--color-text-secondary)]">Release Decision</div>
            <div className="text-xl font-bold text-[var(--color-danger)] mt-1">
              Release Blocked
            </div>
          </div>
        </div>

        <p className="text-xs text-[var(--color-text-muted)]">
          Observed manual Alpha.4 validation run on synthetic{' '}
          <code className="font-mono">02_corrupted_loans_250k.csv</code> with 11 active banking
          rules (2,750,000 rule-row evaluations).
        </p>
      </section>

      {/* 4. Core Capabilities */}
      <section aria-labelledby="capabilities-heading" className="space-y-8">
        <div className="max-w-2xl space-y-1.5">
          <h2 id="capabilities-heading" className="text-2xl sm:text-3xl font-semibold text-[var(--color-text-primary)]">
            Why DataVerity was built
          </h2>
          <p className="text-sm sm:text-base text-[var(--color-text-secondary)]">
            Six integrated capabilities engineered for analysts, BI teams, and data engineers who
            need transparent validation without provisioning cloud pipelines.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <article
                key={cap.id}
                className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-md bg-[var(--color-bg-muted)] text-[var(--color-primary)] shrink-0">
                    <Icon className="w-5 h-5" aria-hidden={true} />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-[var(--color-text-primary)]">
                      {cap.name}
                    </h3>
                    <p className="text-xs font-medium text-[var(--color-primary)]">
                      {cap.benefit}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                  {cap.summary}
                </p>
                <details className="text-xs text-[var(--color-text-muted)]">
                  <summary className="cursor-pointer font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
                    Technical implementation details
                  </summary>
                  <p className="mt-2 leading-relaxed">{cap.techDetail}</p>
                </details>
                <div className="pt-1">
                  <Link
                    to={cap.linkTo}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:underline"
                  >
                    <span>{cap.linkLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden={true} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 5. Concise 4-Step Interactive Workflow */}
      <section aria-labelledby="workflow-heading" className="space-y-6">
        <div className="space-y-1">
          <h2 id="workflow-heading" className="text-2xl font-semibold text-[var(--color-text-primary)]">
            Four-step local workflow
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Go from raw file on disk to audit-ready evidence in minutes.
          </p>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {WORKFLOW_STEPS.map((w) => (
            <li
              key={w.step}
              className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-2"
            >
              <span className="text-xs font-mono font-semibold text-[var(--color-primary)]">
                STEP {w.step}
              </span>
              <h3 className="text-base font-semibold text-[var(--color-text-primary)]">
                <Link to={w.to} className="hover:text-[var(--color-primary)] hover:underline">
                  {w.title}
                </Link>
              </h3>
              <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-relaxed">
                {w.desc}
              </p>
            </li>
          ))}
        </ol>

        <details className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-5 py-3.5 text-sm text-[var(--color-text-secondary)]">
          <summary className="cursor-pointer font-medium text-[var(--color-text-primary)]">
            Expand complete 8-step walkthrough
          </summary>
          <ol className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 list-decimal pl-5 text-xs sm:text-sm">
            <li>Open Local Workbench or the synthetic Retail Orders demo.</li>
            <li>Review detected delimiter, SHA-256 fingerprint, and inferred column types; override types if needed.</li>
            <li>Confirm Schema &amp; Profile to inspect EXACT vs. SAMPLED counts, nulls, blanks, and histograms.</li>
            <li>Browse, search, sort, and toggle columns in the virtualized Data Explorer.</li>
            <li>Apply a starter rule pack or custom rules and inspect failing row samples.</li>
            <li>Reconcile source vs. target CSVs with decimal.js tolerances and duplicate/null pre-checks.</li>
            <li>Capture a schema baseline and check for breaking drift.</li>
            <li>Export masked A4 PDF, JSON, CSV, Markdown, or HTML—or automate via @dataverity/cli.</li>
          </ol>
        </details>
      </section>

      {/* 6. Privacy Architecture with Accessible SVG Diagram */}
      <section
        aria-labelledby="privacy-arch-heading"
        className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-center gap-2">
          <Lock className="w-5 h-5 text-[var(--color-primary)]" aria-hidden={true} />
          <h2 id="privacy-arch-heading" className="text-2xl font-semibold text-[var(--color-text-primary)]">
            Privacy by Design &amp; Local-First Data Processing
          </h2>
        </div>

        <p className="text-sm sm:text-base text-[var(--color-text-secondary)] max-w-[75ch] leading-relaxed">
          All dataset parsing, profiling, validation, reconciliation, and client-side report
          generation run inside your browser using self-hosted processing assets. No server-side
          dataset upload is required.
        </p>

        {/* Accessible SVG Browser Boundary Diagram */}
        <div className="overflow-x-auto">
          <svg
            viewBox="0 0 920 148"
            role="img"
            aria-labelledby="arch-diagram-title arch-diagram-desc"
            className="w-full min-w-[680px] h-auto"
          >
            <title id="arch-diagram-title">DataVerity Browser-Local Processing Architecture</title>
            <desc id="arch-diagram-desc">
              Flow from Local file on disk into the Browser Boundary: Browser ingestion, Local
              processing in Web Workers, Validation and reconciliation, and Local results and
              exports.
            </desc>

            {/* Browser Boundary Container */}
            <rect
              x="185"
              y="10"
              width="725"
              height="128"
              rx="10"
              fill="none"
              stroke="var(--color-primary)"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
            <text
              x="200"
              y="30"
              fontSize="11"
              fontWeight="600"
              fill="var(--color-primary)"
            >
              BROWSER BOUNDARY (Local Memory, Web Workers, Self-Hosted Assets)
            </text>

            {/* Step 1: Local File */}
            <rect x="10" y="48" width="145" height="68" rx="8" fill="var(--color-bg-muted)" stroke="var(--color-border)" />
            <text x="82" y="78" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--color-text-primary)">
              Local File
            </text>
            <text x="82" y="96" textAnchor="middle" fontSize="10" fill="var(--color-text-muted)">
              CSV / XLSX / Parquet
            </text>

            {/* Arrow 1 */}
            <line x1="155" y1="82" x2="198" y2="82" stroke="var(--color-text-muted)" strokeWidth="1.5" />
            <polygon points="198,78 206,82 198,86" fill="var(--color-text-muted)" />

            {/* Step 2: Browser Ingestion */}
            <rect x="208" y="48" width="150" height="68" rx="8" fill="var(--color-bg-canvas)" stroke="var(--color-border)" />
            <text x="283" y="78" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--color-text-primary)">
              Browser Ingestion
            </text>
            <text x="283" y="96" textAnchor="middle" fontSize="10" fill="var(--color-text-muted)">
              Magic-byte &amp; ZIP guards
            </text>

            <line x1="358" y1="82" x2="378" y2="82" stroke="var(--color-text-muted)" strokeWidth="1.5" />
            <polygon points="378,78 386,82 378,86" fill="var(--color-text-muted)" />

            {/* Step 3: Local Processing */}
            <rect x="388" y="48" width="150" height="68" rx="8" fill="var(--color-bg-canvas)" stroke="var(--color-border)" />
            <text x="463" y="78" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--color-text-primary)">
              Local Processing
            </text>
            <text x="463" y="96" textAnchor="middle" fontSize="10" fill="var(--color-text-muted)">
              Web Worker Profiling
            </text>

            <line x1="538" y1="82" x2="558" y2="82" stroke="var(--color-text-muted)" strokeWidth="1.5" />
            <polygon points="558,78 566,82 558,86" fill="var(--color-text-muted)" />

            {/* Step 4: Validation & Reconciliation */}
            <rect x="568" y="48" width="160" height="68" rx="8" fill="var(--color-bg-canvas)" stroke="var(--color-border)" />
            <text x="648" y="75" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--color-text-primary)">
              Validation &amp;
            </text>
            <text x="648" y="91" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--color-text-primary)">
              Reconciliation
            </text>
            <text x="648" y="106" textAnchor="middle" fontSize="10" fill="var(--color-text-muted)">
              RE2 &amp; decimal.js
            </text>

            <line x1="728" y1="82" x2="748" y2="82" stroke="var(--color-text-muted)" strokeWidth="1.5" />
            <polygon points="748,78 756,82 748,86" fill="var(--color-text-muted)" />

            {/* Step 5: Local Results & Exports */}
            <rect x="758" y="48" width="140" height="68" rx="8" fill="var(--color-bg-canvas)" stroke="var(--color-border)" />
            <text x="828" y="75" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--color-text-primary)">
              Local Results
            </text>
            <text x="828" y="91" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--color-text-primary)">
              &amp; Exports
            </text>
            <text x="828" y="106" textAnchor="middle" fontSize="10" fill="var(--color-text-muted)">
              Masked PDF / CSV / JSON
            </text>
          </svg>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm text-[var(--color-text-secondary)]">
          <ul className="space-y-2">
            <li><strong>Session-memory default:</strong> Imported rows stay in tab memory and clear on reload or close.</li>
            <li><strong>Optional local persistence:</strong> Project metadata uses IndexedDB; raw file persistence in OPFS is strictly opt-in.</li>
            <li><strong>User-controlled deletion:</strong> Deleting a project purges IndexedDB metadata, OPFS files, and worker state.</li>
          </ul>
          <ul className="space-y-2">
            <li><strong>Masked report samples:</strong> Exported PDFs and issue CSVs mask sample cell values by default.</li>
            <li><strong>Self-hosted assets:</strong> Static JS, CSS, WASM, and pure-JS parsers load from the app origin under CSP (<code className="font-mono">connect-src &apos;self&apos;</code>).</li>
            <li>
              <Link to="/privacy" className="text-[var(--color-primary)] hover:underline font-medium">
                Read full Privacy Architecture &amp; Security Model →
              </Link>
            </li>
          </ul>
        </div>
      </section>

      {/* 7. Engineering Credibility & 8. Performance Benchmarks */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Engineering Credibility */}
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
              Engineering verification
            </h2>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--color-bg-muted)] text-[var(--color-text-muted)]">
              {APP_VERSION} · 2026-12-06
            </span>
          </div>
          <ul className="space-y-2.5 text-sm text-[var(--color-text-secondary)]">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden={true} />
              <span><strong>52 passing</strong> unit &amp; integration tests across workspace packages (1 private 350k benchmark skipped).</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden={true} />
              <span><strong>45/45 passing</strong> cross-browser Playwright E2E tests (Chromium, Firefox, WebKit).</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden={true} />
              <span><strong>17 validation rule operators</strong> plus linear-time <code className="font-mono">re2js</code> regex, AST expressions, and <code className="font-mono">decimal.js</code> reconciliation.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden={true} />
              <span><strong>0 reported high or critical</strong> vulnerabilities in production and dev <code className="font-mono">pnpm audit</code>.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden={true} />
              <span>
                <strong>Accessibility:</strong> Automated <code className="font-mono">@axe-core/playwright</code> scans
                pass with 0 violations; manual screen-reader UAT (NVDA, VoiceOver, Narrator) remains pending before <code className="font-mono">v1.0.0</code>.
              </span>
            </li>
          </ul>
          <div className="pt-1 text-xs flex flex-wrap gap-4">
            <a
              href={`${REPO_URL}/blob/main/docs/audits/RELEASE-READINESS-REPORT.md`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--color-primary)] hover:underline font-medium"
            >
              Release Readiness Report
            </a>
            <a
              href={`${REPO_URL}/blob/main/docs/release/sbom.cdx.json`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--color-primary)] hover:underline font-medium"
            >
              CycloneDX 1.5 SBOM
            </a>
          </div>
        </div>

        {/* Performance Benchmarks */}
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-4">
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
            Performance benchmarks
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-border-subtle)] text-xs text-[var(--color-text-muted)]">
                  <th className="py-2 pr-4 font-semibold">Row Count</th>
                  <th className="py-2 pr-4 font-semibold">Observed Duration</th>
                  <th className="py-2 font-semibold">Execution Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
                <tr>
                  <td className="py-2.5 pr-4 font-mono">10,000</td>
                  <td className="py-2.5 pr-4 font-mono">~45–49 ms</td>
                  <td className="py-2.5 font-mono text-xs">EXACT (100% full scan)</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-mono">100,000</td>
                  <td className="py-2.5 pr-4 font-mono">~176–208 ms</td>
                  <td className="py-2.5 font-mono text-xs">EXACT (100% full scan)</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-mono">1,000,000</td>
                  <td className="py-2.5 pr-4 font-mono">~579–635 ms</td>
                  <td className="py-2.5 font-mono text-xs">SAMPLED (100k reservoir)</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
            <strong>Benchmark methodology:</strong> Engine-only (<code className="font-mono">profileDataset</code>)
            measurement on a 3-column synthetic dataset in Node.js <code className="font-mono">v24.15.0</code>{' '}
            (Windows developer workstation). File ingestion, browser DOM rendering, and report export
            are excluded. The 1,000,000-row run uses a deterministic 100,000-row{' '}
            <code className="font-mono">mulberry32</code> reservoir and is not complete exact validation.
          </p>
        </div>
      </section>

      {/* 8.5 Tested with Realistic Synthetic Data Workloads */}
      <section aria-labelledby="synthetic-evidence-heading" className="space-y-6">
        <div className="max-w-3xl space-y-1.5">
          <h2 id="synthetic-evidence-heading" className="text-2xl font-semibold text-[var(--color-text-primary)]">
            Tested with Realistic Synthetic Data Workloads
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Observed manual Alpha.4 validation results on synthetic banking datasets. These are
            observed manual test runs—not independently certified benchmarks.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {SYNTHETIC_WORKLOAD_OBSERVATIONS.map((obs) => (
            <div
              key={obs.id}
              className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-[var(--color-text-primary)]">
                    {obs.label}
                  </h3>
                  <p className="text-xs font-mono text-[var(--color-text-muted)]">{obs.dataset}</p>
                </div>
                <span
                  className={`text-xs font-mono font-semibold px-2.5 py-1 rounded ${
                    obs.runStatus === 'PASS'
                      ? 'bg-[var(--color-bg-muted)] text-[var(--color-primary)]'
                      : 'bg-[var(--color-danger-bg)] text-[var(--color-text-primary)] border border-[var(--color-danger)]/40'
                  }`}
                >
                  {obs.runStatus} · {obs.releaseDecision}
                </span>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <dt className="text-[var(--color-text-muted)]">Rows</dt>
                  <dd className="font-mono font-semibold text-[var(--color-text-primary)]">{obs.rows}</dd>
                </div>
                <div>
                  <dt className="text-[var(--color-text-muted)]">Active rules</dt>
                  <dd className="font-mono font-semibold text-[var(--color-text-primary)]">{obs.activeRules}</dd>
                </div>
                <div>
                  <dt className="text-[var(--color-text-muted)]">Rule-row evaluations</dt>
                  <dd className="font-mono font-semibold text-[var(--color-text-primary)]">{obs.ruleRowEvaluations}</dd>
                </div>
                <div>
                  <dt className="text-[var(--color-text-muted)]">Execution time</dt>
                  <dd className="font-mono font-semibold text-[var(--color-text-primary)]">{obs.executionTime}</dd>
                </div>
                <div>
                  <dt className="text-[var(--color-text-muted)]">Passed / Failed rules</dt>
                  <dd className="font-mono font-semibold text-[var(--color-text-primary)]">
                    {obs.passedRules} / {obs.failedRules}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-text-muted)]">Composite score</dt>
                  <dd className="font-mono font-semibold text-[var(--color-text-primary)]">{obs.compositeScore}</dd>
                </div>
                <div>
                  <dt className="text-[var(--color-text-muted)]">Dataset coverage</dt>
                  <dd className="font-mono font-semibold text-[var(--color-text-primary)]">{obs.datasetCoverage}</dd>
                </div>
                {obs.dimensionCoverage ? (
                  <div>
                    <dt className="text-[var(--color-text-muted)]">Dimension coverage</dt>
                    <dd className="font-mono font-semibold text-[var(--color-text-primary)]">{obs.dimensionCoverage}</dd>
                  </div>
                ) : null}
                {obs.criticalFailed ? (
                  <div>
                    <dt className="text-[var(--color-text-muted)]">Critical / Error failed</dt>
                    <dd className="font-mono font-semibold text-[var(--color-danger)]">
                      {obs.criticalFailed} critical / {obs.errorFailed} error
                    </dd>
                  </div>
                ) : null}
                {obs.distinctAffectedRows ? (
                  <div>
                    <dt className="text-[var(--color-text-muted)]">Affected rows / Events</dt>
                    <dd className="font-mono font-semibold text-[var(--color-text-primary)]">
                      {obs.distinctAffectedRows} / {obs.violationEvents}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>
          ))}
        </div>

        <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
          <strong>Methodology &amp; limitations:</strong> Execution times vary depending on
          hardware, browser, dataset characteristics, and validation complexity. Complete
          defect-detection accuracy is not claimed until compared against the original
          expected-results manifest, and these results should not be extrapolated to unlimited
          dataset sizes.
        </p>
      </section>

      {/* 8.6 Competitive Positioning: How DataVerity Fits Into the Data Quality Ecosystem */}
      <section aria-labelledby="ecosystem-fit-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="max-w-3xl space-y-1.5">
            <h2 id="ecosystem-fit-heading" className="text-2xl font-semibold text-[var(--color-text-primary)]">
              How DataVerity Fits Into the Data Quality Ecosystem
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              DataVerity complements established data quality and engineering tools. It is not
              intended to replace every enterprise data observability, governance, or orchestration
              platform. Last reviewed: {ECOSYSTEM_LAST_REVIEWED}.
            </p>
          </div>
          <Link
            to="/compare"
            className="text-sm font-medium text-[var(--color-primary)] hover:underline shrink-0"
          >
            Read full comparison guide →
          </Link>
        </div>

        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead className="bg-[var(--color-bg-muted)] border-b border-[var(--color-border)]">
              <tr>
                <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">Existing solution</th>
                <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">Primary approach</th>
                <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">DataVerity&apos;s potential advantage</th>
                <th className="px-4 py-3 font-semibold text-[var(--color-text-primary)]">Official docs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              {ECOSYSTEM_COMPARISON_ROWS.map((row) => (
                <tr key={row.tool} className="align-top">
                  <td className="px-4 py-2.5 font-semibold text-[var(--color-text-primary)] whitespace-nowrap">
                    {row.tool}
                  </td>
                  <td className="px-4 py-2.5">{row.primaryApproach}</td>
                  <td className="px-4 py-2.5 text-[var(--color-text-primary)]">{row.dataverityAdvantage}</td>
                  <td className="px-4 py-2.5 whitespace-nowrap">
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

      {/* 9. Built for Your Workflow */}
      <section aria-labelledby="use-cases-heading" className="space-y-6">
        <div className="space-y-1">
          <h2 id="use-cases-heading" className="text-2xl font-semibold text-[var(--color-text-primary)]">
            Built for Your Workflow
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Practical use cases across analytics, BI, engineering, finance, and operations using
            user-configured and reusable JSON rule packs.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {WORKFLOW_ROLES.map((u) => (
            <div
              key={u.title}
              className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 space-y-1.5"
            >
              <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">{u.title}</h3>
              <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-relaxed">
                {u.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 9b. Intelligent Rule Discovery */}
      <section
        aria-labelledby="rule-discovery-heading"
        className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
      >
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--dv-primary)]">
            Browser-Local Rule Discovery
          </p>
          <h2 id="rule-discovery-heading" className="text-xl sm:text-2xl font-semibold text-[var(--color-text-primary)]">
            Discover the Rules Your Data Needs.
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            DataVerity analyzes dataset characteristics and recommends explainable validation rules that you can review, customize and approve — entirely within your browser.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/intelligent-rule-discovery"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold border border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-surface)]"
          >
            <span>How Rule Discovery Works</span>
          </Link>
          <Link
            to="/workspace?demo=retail-orders"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold bg-[var(--dv-primary)] text-[var(--dv-primary-foreground)] hover:bg-[var(--dv-primary-hover)]"
          >
            <span>Try on Synthetic Demo</span>
            <ArrowRight className="w-4 h-4" aria-hidden={true} />
          </Link>
        </div>
      </section>

      {/* 9c. Industry Rule Packs */}
      <section
        aria-labelledby="industry-packs-heading"
        className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
      >
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--dv-primary)]">
            Industry Intelligence &amp; Smart Mapping
          </p>
          <h2 id="industry-packs-heading" className="text-xl sm:text-2xl font-semibold text-[var(--color-text-primary)]">
            Your Industry. Your Data. Your Quality Rules.
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            Use reusable validation templates for banking, logistics, retail, HR, finance and BI reporting. DataVerity helps map your dataset columns and configure rules around your business requirements.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/industry-rule-packs"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold border border-[var(--color-border)] bg-[var(--color-bg-muted)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-surface)]"
          >
            <span>Explore Industry Packs</span>
          </Link>
          <Link
            to="/workspace?demo=retail-orders"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold bg-[var(--dv-primary)] text-[var(--dv-primary-foreground)] hover:bg-[var(--dv-primary-hover)]"
          >
            <span>Launch Workbench</span>
            <ArrowRight className="w-4 h-4" aria-hidden={true} />
          </Link>
        </div>
      </section>

      {/* 10. Open-Source Transparency */}
      <section
        aria-labelledby="oss-heading"
        className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
      >
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--color-bg-muted)] text-[var(--color-text-primary)]">
              {APP_VERSION} (Alpha)
            </span>
            <span className="text-xs text-[var(--color-text-muted)]">MIT License</span>
          </div>
          <h2 id="oss-heading" className="text-xl sm:text-2xl font-semibold text-[var(--color-text-primary)]">
            Open-source transparency
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            DataVerity is an alpha-stage open-source project. All source code, known limitations,
            release artifacts, and audit notes are public so you can inspect every claim directly.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs sm:text-sm">
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[var(--color-border)] hover:bg-[var(--color-bg-muted)]">
            <span>GitHub</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden={true} />
          </a>
          <Link to="/roadmap" className="px-3 py-1.5 rounded border border-[var(--color-border)] hover:bg-[var(--color-bg-muted)]">
            Roadmap
          </Link>
          <Link to="/changelog" className="px-3 py-1.5 rounded border border-[var(--color-border)] hover:bg-[var(--color-bg-muted)]">
            Changelog
          </Link>
          <a href={`${REPO_URL}/releases`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded border border-[var(--color-border)] hover:bg-[var(--color-bg-muted)]">
            Releases
          </a>
          <a href={`${REPO_URL}/blob/main/CONTRIBUTING.md`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded border border-[var(--color-border)] hover:bg-[var(--color-bg-muted)]">
            Contributing
          </a>
          <a href={`${REPO_URL}/blob/main/SECURITY.md`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded border border-[var(--color-border)] hover:bg-[var(--color-bg-muted)]">
            Security Policy
          </a>
          <a href={`${REPO_URL}/blob/main/docs/KNOWN-LIMITATIONS.md`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded border border-[var(--color-border)] hover:bg-[var(--color-bg-muted)]">
            Known Limitations
          </a>
        </div>
      </section>

      {/* 11. Frequently Asked Questions */}
      <section aria-labelledby="faq-heading" className="space-y-6">
        <div className="space-y-1">
          <h2 id="faq-heading" className="text-2xl font-semibold text-[var(--color-text-primary)]">
            Frequently asked questions
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Direct answers verified against the current DataVerity implementation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FAQS.map((item) => (
            <details
              key={item.q}
              className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 text-sm"
            >
              <summary className="cursor-pointer font-semibold text-[var(--color-text-primary)]">
                {item.q}
              </summary>
              <p className="mt-2 text-xs sm:text-sm text-[var(--color-text-secondary)] leading-relaxed">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* 11.5 Related Engineering Projects */}
      <section aria-labelledby="ecosystem-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 id="ecosystem-heading" className="text-lg font-semibold text-[var(--color-text-primary)]">
            Related engineering projects by Datta Sable
          </h2>
          <Link to="/about" className="text-xs font-medium text-[var(--color-primary)] hover:underline">
            About the creator →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <a
            href="https://fabric.dattasable.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 hover:border-[var(--color-primary)] transition-colors space-y-1"
          >
            <div className="font-semibold text-[var(--color-text-primary)] flex items-center justify-between">
              <span>Fabric Master</span>
              <ExternalLink className="w-3.5 h-3.5 text-[var(--color-text-muted)]" aria-hidden={true} />
            </div>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Microsoft Fabric architecture, lakehouse patterns, and engineering guides.
            </p>
          </a>
          <a
            href="https://excel.dattasable.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 hover:border-[var(--color-primary)] transition-colors space-y-1"
          >
            <div className="font-semibold text-[var(--color-text-primary)] flex items-center justify-between">
              <span>Excel &amp; MIS Platform</span>
              <ExternalLink className="w-3.5 h-3.5 text-[var(--color-text-muted)]" aria-hidden={true} />
            </div>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Automated Excel dashboard generator, KPI reporting, and MIS templates.
            </p>
          </a>
          <a
            href="https://dattasable.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 hover:border-[var(--color-primary)] transition-colors space-y-1"
          >
            <div className="font-semibold text-[var(--color-text-primary)] flex items-center justify-between">
              <span>Datta Sable Portfolio</span>
              <ExternalLink className="w-3.5 h-3.5 text-[var(--color-text-muted)]" aria-hidden={true} />
            </div>
            <p className="text-xs text-[var(--color-text-secondary)]">
              BI &amp; automation consulting background, technical articles, and projects.
            </p>
          </a>
        </div>
      </section>

      {/* Final CTA */}
      <section className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
            Start validating your dataset locally
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            No sign-up, no server uploads—open the workbench or inspect the synthetic demo.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/workspace"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium bg-[var(--color-primary)] text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]"
          >
            <Terminal className="w-4 h-4" aria-hidden={true} />
            <span>Open DataVerity</span>
          </Link>
          <Link
            to="/workspace?demo=retail-orders"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-muted)]"
          >
            Explore Live Demo
          </Link>
        </div>
      </section>
    </div>
  );
}
