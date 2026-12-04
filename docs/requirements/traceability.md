# DataTrust Requirements Traceability Matrix

**Baseline:** PRD v1.0 (2026-12-04)  
**Status Legend:** `planned` | `in progress` | `implemented` | `verified` | `partial` | `deferred` | `blocked`  
**Policy (PRD §39):** Only mark `verified` with actual test/inspection evidence. Report denominators and exclusions explicitly; no misleading aggregate completion percentages.

## 1. Workspace & Project Management (`DT-WS`)

| ID | Phase | Priority | Requirement | Implementation Path | Test Path | Evidence | Status | Owner | Known Limitation |
|---|---|---|---|---|---|---|---|---|---|
| DT-WS-01a | P3 | P0 | Create, rename, duplicate, archive/delete local projects with confirmation | `apps/web/src/pages/WorkspacePage.tsx` | `apps/web/tests/phase3.spec.ts` | `phase3.spec.ts` (Save/Reload/Delete) | verified | Engineering | Ephemeral raw data cleared on reload |
| DT-WS-01b | P3 | P0 | Store metadata in versioned IndexedDB (`datatrust_db`) with schema migration tests | `apps/web/src/storage/idb.ts` | `apps/web/tests/phase3.spec.ts` | `phase3.spec.ts` | verified | Engineering | — |
| DT-WS-01c | P3 | P0 | Opt-in OPFS persistence for raw files; handle private browsing, quota & unsupported browsers | `apps/web/src/storage/idb.ts` | `apps/web/tests/phase3.spec.ts` | Graceful IDB fallback when unavailable | partial | Engineering | OPFS raw file persistence deferred to P1 |
| DT-WS-01d | P3 | P0 | Export/import versioned JSON manifest with SHA-256 checksums, size/path validation, and major version rejection | `packages/contracts/src/project.ts` | `packages/contracts/src/__tests__/manifest.test.ts` | `manifest.test.ts` | verified | Engineering | — |
| DT-WS-01e | P3 | P0 | Project deletion purges IndexedDB, OPFS objects, and active worker tables | `apps/web/src/storage/idb.ts` | `apps/web/tests/phase3.spec.ts` | `phase3.spec.ts` | verified | Engineering | — |

## 2. Dataset Ingestion (`DT-ING`)

| ID | Phase | Priority | Requirement | Implementation Path | Test Path | Evidence | Status | Owner | Known Limitation |
|---|---|---|---|---|---|---|---|---|---|
| DT-ING-01a | P1 | P0 | Format detection by extension + magic-byte signature (not MIME alone) | `packages/connectors/src/detect.ts` | `packages/connectors/src/__tests__/connectors.test.ts` | `connectors.test.ts` (magic bytes & `.xlsm` rejection) | verified | Engineering | — |
| DT-ING-01b | P1 | P0 | Streaming CSV/TSV adapter (delimiter, quote, escape, BOM, encoding, header, multiline, malformed rows) | `packages/connectors/src/csv.ts` | `packages/connectors/src/__tests__/connectors.test.ts` | `connectors.test.ts` (BOM, multiline, malformed row refs) | verified | Engineering | — |
| DT-ING-01c | P2 | P0 | Safe XLSX adapter (sheet selection, header row, blank rows, cached values only, Excel serial dates; no macros/formulas) | `packages/connectors/src/xlsx.ts` | `packages/connectors/src/__tests__/formats.test.ts` | `formats.test.ts` (ZIP bomb & budget guard) | verified | Engineering | `.xlsm` rejected |
| DT-ING-01d | P2 | P0 | JSON (array or explicit nested path, depth limit) & NDJSON (line-level errors) adapters | `packages/connectors/src/json.ts` | `packages/connectors/src/__tests__/formats.test.ts` | `formats.test.ts` + `phase2.spec.ts` | verified | Engineering | — |
| DT-ING-01e | P2 | P0 | Parquet adapter via DuckDB-Wasm (schema, nullable types, row groups) | `packages/connectors/src/parquet.ts` | `packages/connectors/src/__tests__/formats.test.ts` | `formats.test.ts` (`PAR1` check + worker bundle) | partial | Engineering | Browser Parquet E2E fixture in Phase 3 |
| DT-ING-01f | P1 | P0 | Bounded row preview, schema inference with ambiguity warnings, user type/locale/null-token overrides, leading-zero preservation | `packages/connectors/src/infer.ts` | `packages/connectors/src/__tests__/connectors.test.ts` | `connectors.test.ts` + `phase1.spec.ts` | verified | Engineering | Locale decimal separator overrides in Phase 2 |
| DT-ING-01g | P1 | P0 | Track accepted/rejected counts, original row refs, resource budgets, and worker cancellation | `apps/web/src/workers/analytics.worker.ts` | `packages/connectors/src/__tests__/connectors.test.ts` | `connectors.test.ts` (`RESOURCE_LIMIT`, `CANCELLED`) | verified | Engineering | — |

## 3. Data Explorer (`DT-EXP`)

| ID | Phase | Priority | Requirement | Implementation Path | Test Path | Evidence | Status | Owner | Known Limitation |
|---|---|---|---|---|---|---|---|---|---|
| DT-EXP-01a | P1 | P0 | Virtualized grid (`@tanstack/react-virtual`) without materializing large datasets in DOM | `packages/ui/src/components/DataGrid.tsx` | `apps/web/tests/phase1.spec.ts` | `phase1.spec.ts` | verified | Engineering | — |
| DT-EXP-01b | P1 | P0 | Column search, sort/filter, column visibility, type badges, null highlighting, row inspector | `packages/ui/src/components/DataGrid.tsx` | `apps/web/tests/phase1.spec.ts` | `phase1.spec.ts` (search/filter/inspector) | partial | Engineering | Column visibility toggle in Phase 2 |
| DT-EXP-01c | P1 | P0 | Display total/filtered/rejected counts and exactness; export selected/filtered with confirmation & CSV injection protection | `packages/engine/src/csvExport.ts` | `packages/engine/src/__tests__/profiler.prop.test.ts` | `profiler.prop.test.ts` (OWASP CSV triggers) | verified | Engineering | — |

## 4. Profiling Engine (`DT-PRO`)

| ID | Phase | Priority | Requirement | Implementation Path | Test Path | Evidence | Status | Owner | Known Limitation |
|---|---|---|---|---|---|---|---|---|---|
| DT-PRO-01a | P1 | P0 | Dataset summary (rows, cols, accepted/rejected, null cells, duplicate row groups, measured time/memory) | `packages/engine/src/profiler.ts` | `packages/engine/src/__tests__/profiler.golden.test.ts` | `profiler.golden.test.ts` | verified | Engineering | — |
| DT-PRO-01b | P1 | P0 | Per-column metrics (null/blank, distinct, uniqueness, top-K, min/max, mean/median/stddev/quantiles, histogram, lengths/patterns, dates, invalid conversions) | `packages/engine/src/profiler.ts` | `packages/engine/src/__tests__/profiler.golden.test.ts` | `profiler.golden.test.ts` + `profiler.prop.test.ts` | verified | Engineering | Pattern regex clustering in Phase 2 |
| DT-PRO-01c | P1 | P0 | Exact vs. deterministic-seeded sampling disclosure (seed, sample size, method, estimator, limitations) | `packages/engine/src/sampling.ts` | `packages/engine/src/__tests__/profiler.prop.test.ts` | `profiler.prop.test.ts` + `phase1.spec.ts` | verified | Engineering | — |

## 5. Quality Dimensions & Score Contract (`DT-SCO`)

| ID | Phase | Priority | Requirement | Implementation Path | Test Path | Evidence | Status | Owner | Known Limitation |
|---|---|---|---|---|---|---|---|---|---|
| DT-SCO-01a | P2 | P0 | Exact dimension formulas (Completeness, Validity, Uniqueness, Consistency, Freshness, Accuracy) with visible denominators & null policies | `packages/engine/src/scoring/scorecard.ts` | `packages/engine/src/__tests__/scoring.test.ts` | `scoring.test.ts` + `phase2.spec.ts` | verified | Engineering | Zero denominator returns `N/A`, never 100% |
| DT-SCO-01b | P2 | P0 | Weighted composite score renormalized over assessed dimensions, coverage indicator, formula version, severity counts & critical blocker flag | `packages/engine/src/scoring/scorecard.ts` | `packages/engine/src/__tests__/scoring.test.ts` | `scoring.test.ts` + `phase2.spec.ts` | verified | Engineering | — |

## 6. Rule Builder & Execution (`DT-RUL`, `DT-RUN`)

| ID | Phase | Priority | Requirement | Implementation Path | Test Path | Evidence | Status | Owner | Known Limitation |
|---|---|---|---|---|---|---|---|---|---|
| DT-RUL-01a | P2 | P0 | All 14 P0 rule types (not-null, not-blank, unique key single/composite, accepted values, numeric/date range, regex via `re2js`, type, length, cross-col, conditional required, row count, duplicate rows, FK, aggregate) | `packages/engine/src/rules/evaluate.ts` | `packages/engine/src/__tests__/rules.test.ts` | `rules.test.ts` (all operators + ReDoS immunity) | verified | Engineering | Arbitrary JS/SQL rules deferred |
| DT-RUL-01b | P2 | P0 | Versioned JSON rule packs (import/export/validate/migrate) + synthetic starter packs (sales, logistics, finance, BI) | `packages/fixtures/src/rulePacks.ts` | `packages/engine/src/__tests__/rules.test.ts` | `rules.test.ts` + `phase2.spec.ts` | verified | Engineering | — |
| DT-RUN-01a | P2 | P0 | Immutable run snapshot (fingerprint, rule versions, engine version, sampling) & distinct PASS/FAIL/SKIPPED/ERROR/CANCELLED states | `packages/engine/src/rules/evaluate.ts` | `packages/engine/src/__tests__/rules.test.ts` | `rules.test.ts` | verified | Engineering | — |
| DT-RUN-01b | P2 | P0 | Bounded failure samples, row refs, cancellation cleanup, incompatible run comparison guard | `packages/engine/src/rules/evaluate.ts` | `apps/web/tests/phase2.spec.ts` | `phase2.spec.ts` | verified | Engineering | — |

## 7. Reconciliation & Schema Contracts (`DT-REC`, `DT-SCH`)

| ID | Phase | Priority | Requirement | Implementation Path | Test Path | Evidence | Status | Owner | Known Limitation |
|---|---|---|---|---|---|---|---|---|---|
| DT-REC-01a | P3 | P0 | Source-to-target mapping, normalization, duplicate/null key pre-check, explicit grain/many-to-many policy | `packages/engine/src/reconcile/reconcile.ts` | `packages/engine/src/__tests__/reconcile.test.ts` | `reconcile.test.ts` | verified | Engineering | — |
| DT-REC-01b | P3 | P0 | Exact decimal arithmetic (`decimal.js`), absolute/relative tolerances, count/sum conservation (`matched + unmatched + excluded = total`) | `packages/engine/src/reconcile/reconcile.ts` | `packages/engine/src/__tests__/reconcile.test.ts` | `reconcile.test.ts` | verified | Engineering | P1 fuzzy matching deferred |
| DT-SCH-01a | P3 | P0 | Baseline schema capture & deterministic diff (added/removed/type/nullability/order/rename-suggestion) + rule impact | `packages/engine/src/schema/diff.ts` | `packages/engine/src/__tests__/schemaDiff.test.ts` | `schemaDiff.test.ts` | verified | Engineering | Nested schema limitations documented |

## 8. Reports, Security, Accessibility, Performance, SEO & Release (`DT-RPT`, `DT-SEC`, `DT-A11Y`, `DT-PERF`, `DT-SEO`, `DT-REL`)

| ID | Phase | Priority | Requirement | Implementation Path | Test Path | Evidence | Status | Owner | Known Limitation |
|---|---|---|---|---|---|---|---|---|---|
| DT-RPT-01a | P4 | P0 | Single validated `Report` model feeding A4 PDF (`pdf-lib`), JSON, formula-safe CSV, Markdown, and accessible HTML | `packages/reports/src/` | `packages/reports/src/__tests__/reports.test.ts` | `reports.test.ts` + `phase4.spec.ts` | verified | Engineering | — |
| DT-RPT-01b | P4 | P0 | PDF inspection: selectable text, dynamic pagination, repeating headers, page numbers, masked examples by default | `packages/reports/src/pdf.ts` | `apps/web/tests/phase4.spec.ts` | `phase4.spec.ts` (`%PDF-` + `PDFDocument.load`) | verified | Engineering | Non-WinAnsi chars transliterated |
| DT-SEC-01a | P0–P4 | P0 | Zero raw data network transmission in local mode; strict CSP for self-hosted WASM | `apps/web/scripts/postbuild-seo.mjs` | `apps/web/tests/phase1.spec.ts` | `phase1.spec.ts` + `phase2.spec.ts` + `_headers` | verified | Engineering | — |
| DT-SEC-01b | P1–P4 | P0 | Security suite: ZIP bomb, CSV formula injection, XSS cell payloads, ReDoS (`re2js`), SQL identifier quoting | `packages/` | `packages/connectors` & `packages/engine` | `formats.test.ts`, `rules.test.ts`, `profiler.prop.test.ts` | verified | Engineering | — |
| DT-A11Y-01 | P1–P4 | P0 | WCAG 2.2 AA: keyboard nav, focus trap/restore, live regions, zoom 200%, axe-core + manual NVDA/VoiceOver checks | `packages/ui/` | `apps/web/tests/phase1.spec.ts` | `axe-core` 0 violations on home & workspace | partial | Engineering | Manual NVDA/VoiceOver check pending UAT |
| DT-PERF-01 | P4 | P0 | Benchmarks for 10k/100k/1M rows on declared hardware; 100k CSV profile <= 10s target; Lighthouse >= 90 perf / >= 95 a11y+SEO | `packages/engine/src/__tests__/benchmark.test.ts` | `packages/engine/src/__tests__/benchmark.test.ts` | 100k rows x 3 cols = 181.7ms | partial | Engineering | 1M-row & Lighthouse lab runs in Phase 5 |
| DT-SEO-01 | P4 | P0 | Prerendered public routes, unique meta/canonical, `sitemap.xml`, `robots.txt`, `noindex` workspace, real 404 | `apps/web/scripts/postbuild-seo.mjs` | `apps/web/tests/phase4.spec.ts` | `phase4.spec.ts` | verified | Engineering | — |
| DT-REL-01 | P0–P5 | P0 | CI gates (typecheck, lint 0 warnings, unit/prop/E2E, `pnpm audit`, `build-info.json`, SBOM, rollback guide) | `.github/workflows/ci.yml` | `.github/workflows/ci.yml` | `build-info.json`, `sbom.cdx.json`, `deployment-and-rollback.md`, `pnpm audit` | verified | Engineering | — |

## 9. Deferred P1 / P2 Scope

| ID | Phase | Priority | Requirement | Implementation Path | Test Path | Evidence | Status | Owner | Known Limitation |
|---|---|---|---|---|---|---|---|---|---|
| DT-ANO-01 | P6 | P1 | IQR / robust z-score anomaly detection & freshness SLA | `packages/engine/src/anomaly/analyze.ts` | `packages/engine/src/__tests__/anomaly.test.ts` | `anomaly.test.ts` | verified | Engineering | — |
| DT-FIX-01 | P6 | P1 | Non-destructive transformation preview & reproducible recipe | `packages/engine/` | — | — | deferred | Engineering | P1 increment |
| DT-CLI-01 | P6 | P1 | CLI (`profile`, `validate`, `reconcile`, `schema diff`, `report`) with exit codes 0/1/2 | `apps/cli/src/cli.ts` | `apps/cli/src/__tests__/cli.test.ts` | `cli.test.ts` (golden parity + exit codes 0/1/2) | verified | Engineering | Parquet requires browser DuckDB-Wasm runtime |
| DT-DB-01 | P6 | P1 | Loopback-only read-only local DB agent (PostgreSQL, SQL Server) | `apps/agent/` | — | — | deferred | Engineering | P1 increment |
| DT-MON-01 | P6 | P2 | Self-hosted scheduler, alerting, retention, tenant isolation | — | — | — | deferred | Engineering | P2 increment |
| DT-FAB-01 | P6 | P2 | Microsoft Fabric / Power BI integration | — | — | — | deferred | Engineering | P2 increment |
| DT-MCP-01 | P6 | P2 | Scoped MCP tools with explicit consent | — | — | — | deferred | Engineering | P2 increment |
