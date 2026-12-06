import React from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  ArrowRight,
  CheckCircle2,
  Code2,
  Cpu,
  ExternalLink,
  FileCheck2,
  Gauge,
  GitBranch,
  Globe,
  Layers,
  Lock,
  Scale,
  ShieldCheck,
  Sparkles,
  Terminal,
  Users,
} from 'lucide-react';
import { DATAVERITY_CAPABILITIES } from '@dataverity/contracts';
import rootPkg from '../../../../package.json';

const REPO_URL = 'https://github.com/sabledattatray/dataverity';
const RELEASES_URL = `${REPO_URL}/releases`;
const ISSUES_URL = `${REPO_URL}/issues`;
const LINKEDIN_URL = 'https://www.linkedin.com/in/dattasable';
const PORTFOLIO_URL = 'https://dattasable.com/';

const PRINCIPLES = [
  {
    icon: Lock,
    title: 'Privacy by design',
    body: 'All file parsing, profiling, rule evaluation, reconciliation, and PDF generation run locally in browser Web Workers or the local CLI. Raw datasets never leave your machine.',
  },
  {
    icon: Scale,
    title: 'Engineering correctness',
    body: 'Leading-zero identifiers and large integers stay strings, null tokens stay distinct from whitespace blanks, and reconciliation uses exact decimal arithmetic via decimal.js.',
  },
  {
    icon: GitBranch,
    title: 'Reproducibility',
    body: 'Large-dataset sampling uses a deterministic mulberry32 PRNG seed, run snapshots record exact rule versions, and browser and CLI engines share the same core packages.',
  },
  {
    icon: Code2,
    title: 'Open-source transparency',
    body: 'Licensed under the permissive MIT License with public source code, architecture decision records, audit reports, and a CycloneDX 1.5 Software Bill of Materials.',
  },
  {
    icon: FileCheck2,
    title: 'Evidence-driven validation',
    body: 'Every quality score displays its exact numerator, denominator, and null policy. Dimensions with zero evaluated checks report N/A rather than an inflated 100%.',
  },
  {
    icon: Accessibility,
    title: 'Accessibility',
    body: 'Semantic landmarks, keyboard navigation, visible focus rings, reduced-motion support, and automated axe-core scans across Chromium, Firefox, and WebKit.',
  },
  {
    icon: Gauge,
    title: 'Performance-conscious engineering',
    body: 'Lazy-loaded workbench routes, virtualized data grids, Welford single-pass variance, and off-main-thread Web Workers keep the public shell fast and responsive.',
  },
  {
    icon: ShieldCheck,
    title: 'Honest reporting of limitations',
    body: 'Browser memory caps, unsupported Parquet compression codecs, and pending manual screen-reader UAT are documented openly instead of masked behind marketing claims.',
  },
];

const AUDIENCE = [
  {
    role: 'Data analysts',
    detail: 'Profile unfamiliar CSV, Excel, JSON, or Parquet exports in seconds before pivoting or modeling.',
  },
  {
    role: 'Data engineers',
    detail: 'Validate schema contracts, catch upstream drift, and enforce identical rules in CI via @dataverity/cli.',
  },
  {
    role: 'BI developers',
    detail: 'Catch broken joins, duplicate dimension keys, and leading-zero truncation before refreshing semantic models.',
  },
  {
    role: 'MIS professionals',
    detail: 'Inspect multi-sheet or messy operational spreadsheets safely without macro execution or formula injection.',
  },
  {
    role: 'Financial analysts',
    detail: 'Reconcile source-to-target ledgers using exact decimal arithmetic with 1:1 ambiguity blocking and tolerance controls.',
  },
  {
    role: 'Data quality teams',
    detail: 'Run 15 deterministic rule operators and generate A4 executive PDF scorecards with masked sample evidence.',
  },
  {
    role: 'Analytics engineers',
    detail: 'Compare baseline vs. current dataset contracts to spot narrowed types, nullability changes, and impacted rules.',
  },
  {
    role: 'Students and researchers',
    detail: 'Study open-source profiling, deterministic sampling, and local-first browser architecture with zero cloud cost.',
  },
];

const TECH_STACK = [
  {
    category: 'Frontend & Interface',
    items: 'React 19.3, TypeScript 5.9, Vite 8.4, Tailwind CSS 4.3, React Router 7, @tanstack/react-virtual, Lucide Icons',
  },
  {
    category: 'Local Compute & Storage',
    items: 'Dedicated Web Workers (WorkerJobCoordinator), @duckdb/duckdb-wasm, Apache Arrow, IndexedDB (dataverity_db), opt-in OPFS',
  },
  {
    category: 'Format Parsers (Zero-Network)',
    items: 'papaparse (CSV/TSV), read-excel-file + fflate (ZIP-bomb-guarded XLSX), hyparquet (pure-JS Parquet), strict JSON & NDJSON',
  },
  {
    category: 'Contracts, Math & Reports',
    items: 'Zod 4 (schema contracts), decimal.js (exact arithmetic), re2js (ReDoS-safe regex), pdf-lib (A4 PDF reports)',
  },
  {
    category: 'CLI & Verification',
    items: 'Node.js (>=22), pnpm workspaces, Vitest 5, Playwright 1.65 (Chromium/Firefox/WebKit), @axe-core/playwright, Flat ESLint',
  },
];

export function AboutPage() {
  const versionLabel = `v${rootPkg.version}`;

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-16">
      {/* 1. Hero */}
      <section className="max-w-3xl space-y-5">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-primary)]">
          ABOUT DATAVERITY
        </p>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[var(--color-text-primary)] leading-tight">
          Better decisions begin with trustworthy data.
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-secondary)] leading-relaxed">
          DataVerity is an independent, local-first, open-source data quality and reliability
          engineering platform designed to help professionals understand, validate and reconcile
          their data before it reaches critical business decisions.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            to="/workspace"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium bg-[var(--color-primary)] text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]"
          >
            <span>Open DataVerity</span>
            <ArrowRight className="w-4 h-4" aria-hidden={true} />
          </Link>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-muted)]"
          >
            <span>View on GitHub</span>
            <ExternalLink className="w-4 h-4" aria-hidden={true} />
          </a>
        </div>
      </section>

      {/* 2. Project Overview */}
      <section aria-labelledby="overview-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-t border-[var(--color-border-subtle)] pt-12">
        <div className="lg:col-span-4 space-y-2">
          <h2 id="overview-heading" className="text-2xl font-semibold text-[var(--color-text-primary)]">
            Why DataVerity exists
          </h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Local-first engineering for high-stakes datasets.
          </p>
        </div>
        <div className="lg:col-span-8 space-y-4 text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed max-w-[70ch]">
          <p>
            <strong>What DataVerity is:</strong> An integrated data profiling, rule validation,
            source-to-target reconciliation, schema contract diffing, and evidence-reporting
            workbench that runs both in your browser and as a matching Node.js CLI.
          </p>
          <p>
            <strong>Why it was created:</strong> Teams routinely discover silent data defects—stripped
            leading-zero IDs, mixed null and whitespace tokens, duplicate join keys, floating-point
            rounding drift, or unannounced schema changes—only after dashboards or financial close
            reports break.
          </p>
          <p>
            <strong>How it differs from cloud tools:</strong> Traditional SaaS data observability
            platforms require uploading sensitive exports to external servers, provisioning cloud
            warehouses, or managing credentials. DataVerity reverses that model: all computation
            executes directly inside your browser&apos;s Web Workers or your local CI runner with zero
            server uploads and zero external network requests during processing.
          </p>
        </div>
      </section>

      {/* 3. Mission & Vision */}
      <section aria-labelledby="mission-heading" className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">
            Mission
          </p>
          <h2 id="mission-heading" className="text-xl font-semibold text-[var(--color-text-primary)]">
            Accessible, privacy-conscious validation
          </h2>
          <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
            Make trustworthy data accessible through transparent, reproducible and privacy-conscious
            engineering tools.
          </p>
        </div>
        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">
            Vision
          </p>
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
            Confident data before every decision
          </h2>
          <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
            Build an accessible open-source ecosystem where data professionals can confidently
            understand, validate and reconcile their datasets before using them in analytics,
            reporting and business operations.
          </p>
        </div>
      </section>

      {/* 4. Core Engineering Principles */}
      <section aria-labelledby="principles-heading" className="space-y-6">
        <div className="max-w-2xl space-y-1.5">
          <h2 id="principles-heading" className="text-2xl font-semibold text-[var(--color-text-primary)]">
            Core engineering principles
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Every design choice in DataVerity prioritizes verifiable correctness and user data
            sovereignty over convenience shortcuts.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PRINCIPLES.map((p) => {
            const Icon = p.icon;
            return (
              <div
                key={p.title}
                className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-2.5"
              >
                <Icon className="w-5 h-5 text-[var(--color-primary)]" aria-hidden={true} />
                <h3 className="font-semibold text-sm text-[var(--color-text-primary)]">{p.title}</h3>
                <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-relaxed">
                  {p.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Who DataVerity Is For */}
      <section aria-labelledby="audience-heading" className="space-y-6">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-[var(--color-primary)]" aria-hidden={true} />
          <h2 id="audience-heading" className="text-2xl font-semibold text-[var(--color-text-primary)]">
            Who DataVerity is for
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {AUDIENCE.map((item) => (
            <div
              key={item.role}
              className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 space-y-1.5"
            >
              <h3 className="font-semibold text-sm text-[var(--color-text-primary)]">{item.role}</h3>
              <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Meet the Creator */}
      <section aria-labelledby="creator-heading" className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 sm:p-8 space-y-6">
        <h2 id="creator-heading" className="text-2xl font-semibold text-[var(--color-text-primary)]">
          Meet the creator
        </h2>
        <div className="flex flex-col md:flex-row gap-6 items-start">
          <img
            src="/images/datta-sable.webp"
            alt="Datta Sable"
            width={80}
            height={80}
            loading="lazy"
            decoding="async"
            className="w-20 h-20 shrink-0 rounded-full object-cover border border-[var(--color-border)]"
          />
          <div className="space-y-3 max-w-[72ch]">
            <div>
              <h3 className="text-xl font-semibold text-[var(--color-text-primary)]">Datta Sable</h3>
              <p className="text-sm font-medium text-[var(--color-primary)]">
                Creator &amp; Lead Developer
              </p>
              <p className="text-sm text-[var(--color-text-muted)]">
                Independent BI &amp; Automation Consultant | Microsoft Fabric Community Blog Author •
                10+ years in business intelligence, reporting, analytics and automation
              </p>
            </div>
            <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
              With over a decade of hands-on experience across Power BI, Microsoft Fabric, SQL,
              Python, Advanced Excel, and data engineering, Datta Sable created DataVerity to give
              analysts and engineering teams a fast, zero-upload workbench for catching data quality
              and reconciliation defects before they reach downstream reporting.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-sm">
              <a
                href={PORTFOLIO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[var(--color-primary)] hover:underline font-medium"
              >
                <Globe className="w-4 h-4" aria-hidden={true} />
                <span>dattasable.com</span>
              </a>
              <a
                href="https://github.com/sabledattatray"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[var(--color-primary)] hover:underline font-medium"
              >
                <Code2 className="w-4 h-4" aria-hidden={true} />
                <span>GitHub (@sabledattatray)</span>
              </a>
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[var(--color-primary)] hover:underline font-medium"
              >
                <ExternalLink className="w-4 h-4" aria-hidden={true} />
                <span>LinkedIn</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Technology Stack & 8. Engineering Verification */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[var(--color-primary)]" aria-hidden={true} />
            <h2 className="text-2xl font-semibold text-[var(--color-text-primary)]">
              Technology stack
            </h2>
          </div>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Verified directly from workspace package manifests and the CycloneDX 1.5 SBOM.
          </p>
          <dl className="divide-y divide-[var(--color-border-subtle)] rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
            {TECH_STACK.map((row) => (
              <div key={row.category} className="p-4 space-y-1">
                <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                  {row.category}
                </dt>
                <dd className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                  {row.items}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-[var(--color-primary)]" aria-hidden={true} />
            <h2 className="text-2xl font-semibold text-[var(--color-text-primary)]">
              Engineering verification ({versionLabel})
            </h2>
          </div>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Evidence-backed verification gates executed on the {versionLabel} release candidate.
          </p>
          <ul className="divide-y divide-[var(--color-border-subtle)] rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] text-sm">
            <li className="p-4 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden={true} />
              <span className="text-[var(--color-text-secondary)]">
                <strong>Unit &amp; Integration Tests:</strong> Automated Vitest suites covering
                contracts, connectors, Welford profiler, property tests, decimal reconciliation, reporting, and CLI.
              </span>
            </li>
            <li className="p-4 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden={true} />
              <span className="text-[var(--color-text-secondary)]">
                <strong>Cross-Browser E2E &amp; Accessibility:</strong> Automated Playwright E2E suites
                across Chromium, Firefox, and WebKit with <code className="font-mono">axe-core</code> accessibility checks.
              </span>
            </li>
            <li className="p-4 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden={true} />
              <span className="text-[var(--color-text-secondary)]">
                <strong>Zero-Network &amp; Security:</strong> 0 external network requests during file
                ingestion, Parquet parsing, and PDF export; 0 high/critical npm audit findings.
              </span>
            </li>
            <li className="p-4 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden={true} />
              <span className="text-[var(--color-text-secondary)]">
                <strong>Reproducible Benchmarks:</strong> 10k rows (~45 ms), 100k exact rows
                (~176 ms), and 1M sampled rows (~635 ms) in Node/engine tests.
              </span>
            </li>
            <li className="p-4 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden={true} />
              <span className="text-[var(--color-text-secondary)]">
                <strong>Lighthouse (Local vs. Production):</strong> Local production-bundle preview
                scored 100/100/100/100 (mobile &amp; desktop). Live hosting edge (<code className="font-mono">hcdn</code>)
                blocks automated Lighthouse <code className="font-mono">HeadlessChrome</code> probes
                with HTTP 403 while serving HTTP 200 to browsers and <code className="font-mono">curl</code>.
              </span>
            </li>
          </ul>
        </div>
      </section>

      {/* 9. Project Status & Roadmap + 10. Open Source & Licensing */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
              Project status &amp; roadmap
            </h2>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--color-bg-muted)] text-[var(--color-text-primary)]">
              {versionLabel}
            </span>
          </div>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            DataVerity is currently in <strong>alpha ({versionLabel})</strong>. Core P0 profiling,
            {DATAVERITY_CAPABILITIES.validationOperators.count} rule operators, exact-decimal reconciliation, schema diff, A4 PDF export, and P1
            CLI/anomaly features are implemented and verified. Manual NVDA/VoiceOver/Narrator UAT
            remains pending before <code className="font-mono">v1.0.0</code>.
          </p>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            Planned post-alpha capabilities include non-destructive transformation recipes, a local
            read-only database agent, and optional self-hosted monitoring.
          </p>
          <div className="flex flex-wrap gap-4 pt-1 text-sm">
            <Link to="/roadmap" className="text-[var(--color-primary)] hover:underline font-medium">
              Public Roadmap
            </Link>
            <Link to="/changelog" className="text-[var(--color-primary)] hover:underline font-medium">
              Changelog
            </Link>
            <a
              href={RELEASES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--color-primary)] hover:underline font-medium"
            >
              GitHub Releases
            </a>
          </div>
        </div>

        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-3">
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
            Open-source &amp; licensing
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            DataVerity is released under the <strong>MIT License</strong>. Contributions, bug
            reports, golden test fixtures, and accessibility feedback are welcome.
          </p>
          <ul className="space-y-1.5 text-sm">
            <li>
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="text-[var(--color-primary)] hover:underline">
                GitHub Repository
              </a>
            </li>
            <li>
              <Link to="/licenses" className="text-[var(--color-primary)] hover:underline">
                MIT License &amp; Dependency Notice
              </Link>
            </li>
            <li>
              <a href={`${REPO_URL}/blob/main/CONTRIBUTING.md`} target="_blank" rel="noopener noreferrer" className="text-[var(--color-primary)] hover:underline">
                Contribution Guidelines
              </a>
            </li>
            <li>
              <a href={`${REPO_URL}/blob/main/SECURITY.md`} target="_blank" rel="noopener noreferrer" className="text-[var(--color-primary)] hover:underline">
                Security Policy
              </a>
            </li>
            <li>
              <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer" className="text-[var(--color-primary)] hover:underline">
                Issue Tracker
              </a>
            </li>
          </ul>
        </div>
      </section>

      {/* 11. Related Engineering Projects */}
      <section aria-labelledby="related-heading" className="space-y-4">
        <h2 id="related-heading" className="text-xl font-semibold text-[var(--color-text-primary)]">
          Related engineering projects
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a
            href="https://fabric.dattasable.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 hover:border-[var(--color-primary)] transition-colors space-y-1"
          >
            <div className="font-semibold text-sm text-[var(--color-text-primary)] flex items-center justify-between">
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
            <div className="font-semibold text-sm text-[var(--color-text-primary)] flex items-center justify-between">
              <span>Excel &amp; MIS Platform</span>
              <ExternalLink className="w-3.5 h-3.5 text-[var(--color-text-muted)]" aria-hidden={true} />
            </div>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Practical spreadsheet automation, MIS reporting templates, and formula engineering.
            </p>
          </a>
          <a
            href={PORTFOLIO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 hover:border-[var(--color-primary)] transition-colors space-y-1"
          >
            <div className="font-semibold text-sm text-[var(--color-text-primary)] flex items-center justify-between">
              <span>Datta Sable Portfolio</span>
              <ExternalLink className="w-3.5 h-3.5 text-[var(--color-text-muted)]" aria-hidden={true} />
            </div>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Consulting background, BI architecture writing, and engineering portfolio.
            </p>
          </a>
        </div>
      </section>

      {/* 12. Independence Disclaimer & 13. Final CTA */}
      <section className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 sm:p-8 space-y-5">
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-semibold text-[var(--color-text-primary)]">
            Try DataVerity on your own data—locally
          </h2>
          <p className="text-sm sm:text-base text-[var(--color-text-secondary)] max-w-[68ch]">
            Launch the local workbench, test the synthetic retail orders dataset, or report feedback
            and feature requests on GitHub.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/workspace"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium bg-[var(--color-primary)] text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]"
          >
            <Terminal className="w-4 h-4" aria-hidden={true} />
            <span>Open DataVerity</span>
          </Link>
          <Link
            to="/workspace?demo=retail-orders"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-muted)]"
          >
            <Sparkles className="w-4 h-4" aria-hidden={true} />
            <span>Try sample dataset</span>
          </Link>
          <a
            href={ISSUES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium text-[var(--color-primary)] hover:underline"
          >
            <span>Report an issue on GitHub</span>
          </a>
        </div>
        <p className="text-xs text-[var(--color-text-muted)] border-t border-[var(--color-border-subtle)] pt-4">
          <strong>Independence Disclaimer:</strong> DataVerity is an independent open-source
          project and is not affiliated with, endorsed by, or certified by Microsoft or any
          third-party vendor.
        </p>
      </section>
    </div>
  );
}
