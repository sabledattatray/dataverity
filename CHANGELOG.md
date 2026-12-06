# Changelog

All notable changes to Dataverity will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added (P0 Close-Out)
- Added column visibility toggle (`Columns (X/Y)`) in `DataGrid`.
- Added opt-in OPFS raw-file persistence and deletion purge (`apps/web/src/storage/opfs.ts`).
- Added SVG favicon (`apps/web/public/favicon.svg`) and `/tools`, `/changelog`, `/roadmap`, `/licenses` public routes.
- Added 10k / 100k / 1M-row benchmarks (`38.4 ms` / `142.9 ms` / `549.0 ms`).

### Added (Phase 6 — P1 Increments)
- Added `apps/cli` (`dataverity` CLI with `profile`, `validate`, `reconcile`, `schema diff`, `report` commands, deterministic seed, JSON/human output, and stable exit codes `0`/`1`/`2`).
- Added P1 numeric anomaly detection (IQR & robust MAD z-score with zero-variance/min-sample guards) and freshness SLA evaluation (`DT-ANO-01`) in `@dataverity/engine`.

### Added (Phase 5)
- Added CycloneDX 1.5 SBOM generator (`scripts/generate-sbom.mjs`, `pnpm sbom` -> `docs/release/sbom.cdx.json`).
- Added static deployment & rollback runbook (`docs/operations/deployment-and-rollback.md`) and v1.0 release evidence report (`docs/release/v1.0-release-evidence.md`).

### Added (Phase 4)
- Added `ReportModel` contract in `@dataverity/contracts` and `@dataverity/reports` package (`generateExecutivePdf` A4 portrait via `pdf-lib` with dynamic pagination, repeating table headers, page numbers, WinAnsi safety, and masked samples by default; plus JSON, formula-safe CSV, Markdown, and accessible HTML exporters).
- Added `apps/web/scripts/postbuild-seo.mjs` generating `sitemap.xml`, `robots.txt`, `404.html`, `build-info.json`, and `_headers` (CSP + `application/wasm` MIME type).
- Added `ReportsPanel` tab in `@dataverity/web` and 100k-row profiling benchmark (`181.7 ms`).

### Added (Phase 3)
- Added `ReconcileConfig`, `ReconcileResult`, `SchemaBaseline`, `SchemaDiffResult`, `ProjectMetadata`, and SHA-256-signed `ProjectManifest` contracts in `@dataverity/contracts`.
- Added source-to-target reconciliation engine (`decimal.js` exact arithmetic, duplicate/null key pre-check, 1:1 ambiguity blocking, `aggregate_sum`/`first_occurrence`, conservation verified) and deterministic schema diff engine in `@dataverity/engine`.
- Added versioned IndexedDB persistence (`dataverity_db`), portable `.dataverity.json` bundle export/import, `ReconciliationPanel`, and `SchemaContractPanel` in `@dataverity/web` with Playwright E2E coverage.

### Added (Phase 2)
- Added `Rule`, `RulePack`, `RuleResult`, `RunSnapshot`, `DimensionScore`, and `QualityScorecard` schemas in `@dataverity/contracts`.
- Added ZIP-bomb-guarded XLSX (`fflate` + `read-excel-file`), depth/prototype-safe JSON & NDJSON, and `PAR1`-validated Parquet (self-hosted `@duckdb/duckdb-wasm`) adapters in `@dataverity/connectors`.
- Added all 15 P0 rule operators (`re2js` ReDoS-safe regex, `decimal.js` exact aggregate reconciliation, composite keys, cross-column, conditional required, FK, etc.), immutable run snapshots, and quality scorecard engine (`N/A` on zero denominator, critical release blocker) in `@dataverity/engine`.
- Added synthetic starter rule packs (`SALES_STARTER_RULE_PACK`, `FINANCE_STARTER_RULE_PACK`) in `@dataverity/fixtures`.
- Integrated multi-format upload and Rules & Quality Score workbench into `@dataverity/web` with Playwright E2E coverage.

### Added (Phase 1)
- Expanded `@dataverity/contracts` with `Dataset`, `Column`, `ImportConfig`, `Profile`, `ColumnProfile`, and `SamplingInfo` Zod schemas.
- Added `@dataverity/fixtures` with `retail_orders_synthetic.csv` and independently calculated golden expectations (`RETAIL_ORDERS_GOLDEN`).
- Added `@dataverity/connectors` with magic-byte format detection, CSV/TSV parsing (BOM, multiline, malformed row refs, `AbortSignal`, resource budgets), and schema inference (leading-zero and large-integer preservation).
- Added `@dataverity/engine` with Welford-stable profiling, deterministic reservoir sampling (`mulberry32`), and OWASP formula-injection-safe CSV export.
- Added `@dataverity/ui` accessible primitives (`Button`, `Status`, `MetricCard`, `ErrorBoundary`, `DataGrid` virtualizer, `BarChart` with table toggle).
- Added `@dataverity/web` public shell, Web Worker (`analytics.worker.ts`), and local workbench with Playwright + `axe-core` E2E verification.

### Added (Phase 0)
- Master PRD baseline and atomic requirements traceability matrix (`docs/requirements/traceability.md`).
- Technical architecture, ADRs (ADR-0001, ADR-0002, ADR-0003), threat model, design system specification, and phased implementation plan.
- Monorepo workspace (`pnpm`), strict TypeScript config, `packages/contracts` baseline error/worker schemas, `packages/ui` CSS design tokens, open-source governance files, and GitHub Actions CI workflow.
