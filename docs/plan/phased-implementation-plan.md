# DataVerity Phased Implementation Plan

**Baseline:** PRD §38, §40, §41  
**Approach:** Incremental feature branches, test-first golden fixtures, strict phase exit gates.

## Phase 0: Foundation, Architecture & Governance (Current)
- **Scope:** Requirements traceability matrix, ADRs (framework/static export, analytical engine/parsers, local persistence), security threat model, design tokens (`tokens.css`), monorepo workspace setup, strict TypeScript & lint config, open-source governance files, and CI pipeline.
- **Exit Gate:** All Phase 0 docs committed; `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm audit` pass cleanly; user approval of ADRs and scope before Phase 1 coding.

## Phase 1: Public Shell, Workspace, CSV/TSV Ingestion & Profiling
- **Scope:** `packages/contracts` (Dataset, Column, Profile, ErrorCode), `packages/connectors` (magic-byte detection, streaming CSV/TSV), `packages/engine` (profiling + deterministic sampling), `packages/fixtures` (synthetic retail/logistics/finance/BI datasets + golden expected outputs), `packages/ui` (core primitives + virtualized `DataGrid`), `apps/web` (public landing shell + workspace + explorer + profiler + DuckDB-Wasm worker).
- **Exit Gate:** Golden fixture tests pass; real synthetic demo works end-to-end; Playwright verifies zero external network requests in local mode.

## Phase 2: XLSX/JSON/NDJSON/Parquet Adapters, Rules & Quality Scoring
- **Scope:** `fflate` + `read-excel-file` XLSX adapter, depth-bounded JSON/NDJSON adapter, DuckDB-Wasm Parquet adapter, all 14 P0 rule types (`re2js` regex), starter rule packs, immutable run snapshots, and quality dimension/composite score engine (`N/A` on zero denominator).
- **Exit Gate:** All format golden & security fixtures pass; every rule operator passes positive/negative/null/boundary tests; score property tests pass.

## Phase 3: Reconciliation, Schema Contracts & Local Persistence
- **Scope:** Source-to-target reconciliation (`decimal.js`, duplicate/null key pre-check, count/sum conservation), baseline schema capture & deterministic diff, IndexedDB (`dataverity_db`) + opt-in OPFS persistence, portable project bundle export/import with SHA-256 checksums, and project deletion cleanup.
- **Exit Gate:** Conservation property tests pass; duplicate-key policies verified; IndexedDB migration & clean-browser import E2E tests pass.

## Phase 4: Reports, Documentation, SEO, Accessibility & Hardening
- **Scope:** Single-model exporters (`pdf-lib` A4 PDF, JSON, formula-safe CSV, Markdown, HTML), public documentation & guides, build-time static prerendering (`sitemap.xml`, `robots.txt`, real 404, `noindex` workspace), WCAG 2.2 AA audit (`axe-core` + manual keyboard/screen reader), benchmarks (10k/100k/1M rows), and security test suite.
- **Exit Gate:** Actual downloaded PDFs inspected; full CI green; accessibility & security evidence recorded.

## Phase 5: Preview, UAT & v1.0 Release Readiness
- **Scope:** `build-info.json`, SBOM generation, rollback guide, preview deployment verification (only upon explicit user approval), and v1.0 release evidence report.
- **Exit Gate:** User approval for release/deployment.

## Phase 6: P1/P2 Increments (Post-v1.0)
- CLI (`apps/cli`), local read-only DB agent (`apps/agent`), anomaly/freshness (`DT-ANO`), non-destructive remediation (`DT-FIX`), and optional P2 integrations.

## Risk Register (Active Review at Every Phase)

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Browser OOM on large files | Medium | High | Configurable row/size/cardinality budgets, streaming CSV, worker cancellation & table release. |
| SheetJS / parser CVEs | High if unvetted | Critical | Banned `xlsx@0.18.5`; using `fflate` ZIP guard + `read-excel-file` + `re2js`. |
| Misleading quality scores | Medium | High | Visible denominators, `N/A` on zero denominator, coverage % separate from score. |
| Third-party network leak | Low | Critical | Self-hosted fonts & DuckDB-Wasm assets; Playwright network-interception assertion in CI. |
| Scope creep into P1/P2 | Medium | Medium | Strict P0 phase gates; P1/P2 items explicitly deferred in traceability matrix. |
